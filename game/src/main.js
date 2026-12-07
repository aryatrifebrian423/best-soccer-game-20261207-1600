// Harbor Lights Cup — the wiring: the game loop, the human player's controls,
// and the glue between the match, the AI, the crowd and the renderer. The
// human plays for Ember Coast (red, attacking right); Harbor Lights is run
// entirely by the AI, and so are Ember's other four players.

import { MATCH, PITCH, TEAMS, TUNING } from './config.js';
import { SoundBoard } from './audio.js';
import { Input } from './input.js';
import { aimAt, ballSpeed, kickBall } from './physics.js';
import { clampPlayer, movePlayerToward, nearestOutfield, nearestPlayer, playerDistance, updateStamina } from './players.js';
import { tryTackle, updateAiPlayer } from './ai.js';
import { crowdCelebrate, drawCrowd, makeCrowd, updateCrowd } from './crowd.js';
import { drawFullTime, drawMenu, drawWorld } from './render.js';
import { attachBallToCarrier, makeMatch, PHASE, startMatch, updateMatch } from './match.js';
import { shotFromUrl, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const sound = new SoundBoard();
const input = new Input(canvas);
input.onFirstGesture = () => sound.unlock();

const match = makeMatch('cup');
const crowd = makeCrowd();

const game = {
  match,
  crowd,
  controlled: null,
  shotCharge: 0,
  charging: false,
  paused: false,
  stagedShot: null,
  now: 0,
  lastFrame: performance.now(),
};

function setStatus(text) {
  statusLine.textContent = text;
}

/** The human always controls an Ember Coast outfielder. */
function takeControl(player) {
  if (game.controlled) game.controlled.controlled = false;
  game.controlled = player;
  player.controlled = true;
}

/** Switch control to the Ember outfielder best placed to receive the ball. */
function switchPlayer() {
  const ember = match.teams[0];
  let best = null;
  let bestScore = -Infinity;
  for (const p of ember.players) {
    if (p.role === 'keeper' || p === game.controlled) continue;
    const dBall = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    const dGoal = Math.hypot(p.x - (PITCH.marginX + PITCH.width), p.y - (PITCH.marginY + PITCH.height / 2));
    const score = -dBall * 1.4 - dGoal * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  if (best) takeControl(best);
}

function passBall(passer) {
  const ember = match.teams[0];
  const foes = match.teams[1].players;
  // The best lane: the most open teammate ahead of the ball.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of ember.players) {
    if (mate === passer || mate.role === 'keeper') continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 50 || dist > 540) continue;
    let score = (dx / 4) - dist * 0.1;
    let nearestOpp = Infinity;
    for (const opp of foes) nearestOpp = Math.min(nearestOpp, playerDistance(mate, opp));
    score += Math.min(120, nearestOpp) * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return;
  const leadX = best.x + (best.vx || 0) * TUNING.passLeadSeconds;
  const leadY = best.y + (best.vy || 0) * TUNING.passLeadSeconds;
  const angle = aimAt(passer.x, passer.y, leadX, leadY);
  const dist = Math.hypot(leadX - passer.x, leadY - passer.y);
  kickBall(match.ball, angle, Math.min(TUNING.passSpeed + dist * 0.5, 600), 0, passer);
  passer.hasBall = false;
  match.carrier = null;
  match.stats.passes[0] += 1;
  sound.passTap();
  setStatus(`${passer.name} passes to ${best.name}`);
}

function shootBall(shooter, charge) {
  const goalX = PITCH.marginX + PITCH.width;
  const goalY = PITCH.marginY + PITCH.height / 2;
  const dist = Math.hypot(goalX - shooter.x, goalY - shooter.y);
  const power = 0.55 + Math.min(1, charge / TUNING.shootMaxChargeSeconds) * 0.45;
  // Aim for a corner: the further the shot, the wider the pick.
  const corner = goalY + (Math.random() < 0.5 ? -1 : 1) * (PITCH.goalWidth / 2 - 18);
  const angle = aimAt(shooter.x, shooter.y, goalX, corner);
  kickBall(match.ball, angle, TUNING.shootSpeed * power, 120 + power * 110, shooter);
  shooter.hasBall = false;
  match.carrier = null;
  match.stats.shots[0] += 1;
  sound.kick(power);
  setStatus(`${shooter.name} shoots from ${Math.round(dist)} yards out`);
}

function handleMouseClick() {
  if (!input.clicked) return;
  const click = input.clicked;
  const px = click.x;
  const py = click.y;
  const targetX = px - PITCH.marginX;
  const targetY = py - PITCH.marginY;
  // Clicks on the menu start the match.
  if (match.phase === PHASE.MENU) {
    startMatch(match, match.difficultyKey);
    takeControl(match.teams[0].players[1]);
    sound.drum();
    sound.whistle(1);
    return;
  }
  if (match.phase === PHASE.FULLTIME) {
    startMatch(match, match.difficultyKey);
    takeControl(match.teams[0].players[1]);
    return;
  }
  if (match.phase !== PHASE.PLAY || !game.controlled) return;
  const player = game.controlled;
  const inPitch = targetX >= 0 && targetX <= PITCH.width && targetY >= 0 && targetY <= PITCH.height;
  if (!inPitch) return;
  if (match.carrier === player) {
    // Clicking near your own goal side passes; clicking toward the attack shoots.
    const towardGoal = px > player.x + 60;
    if (towardGoal) shootBall(player, 0.6);
    else passBall(player);
  }
}

function updateHuman(dt) {
  const player = game.controlled;
  if (!player || match.phase !== PHASE.PLAY) return;

  if (input.wasPressed('Tab')) switchPlayer();

  const move = input.moveVector();
  const moving = move.x !== 0 || move.y !== 0;
  const sprinting = input.sprinting && player.stamina > 1;
  const staminaFactor = updateStamina(player, sprinting, moving, dt);
  const speed = (sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed)
    * staminaFactor
    * (match.carrier === player ? 0.92 : 1);
  if (moving) {
    player.x += move.x * speed * dt;
    player.y += move.y * speed * dt;
    player.facing = Math.atan2(move.y, move.x);
    player.speed = speed;
  } else {
    player.speed = 0;
  }
  clampPlayer(player);

  // Tackle: Space when defending, pass when carrying.
  if (input.wasPressed('Space')) {
    if (match.carrier === player) {
      passBall(player);
    } else if (match.carrier && match.carrier.team === 1) {
      const won = tryTackle(player, match.carrier, match.ball, game.now);
      if (won) {
        match.stats.tackles[0] += 1;
        match.carrier = null;
        sound.passTap();
        setStatus(`${player.name} wins the ball back`);
      }
    }
  }

  // Shoot: hold Z to charge, release to strike. Mouse click shoots too.
  if (input.down('KeyZ')) {
    if (match.carrier === player && !game.charging) {
      game.charging = true;
      game.shotCharge = 0;
    }
    if (game.charging) game.shotCharge = Math.min(TUNING.shootMaxChargeSeconds, game.shotCharge + dt);
  } else if (game.charging) {
    if (match.carrier === player) shootBall(player, game.shotCharge);
    game.charging = false;
    game.shotCharge = 0;
  }

  // The ball carrier drags the ball with them.
  if (match.carrier === player) attachBallToCarrier(match);
}

/** Whoever is closest to a loose ball claims it. */
function resolveBallPickup() {
  if (match.carrier || match.phase !== PHASE.PLAY) return;
  if (ballSpeed(match.ball) > 320) return;
  if (match.ball.z > 26) return;
  for (let t = 0; t < 2; t++) {
    for (const player of match.teams[t].players) {
      const d = Math.hypot(player.x - match.ball.x, player.y - match.ball.y);
      if (d < TUNING.controlRadius) {
        match.carrier = player;
        player.hasBall = true;
        match.ball.vx = 0;
        match.ball.vy = 0;
        if (t === 0 && player.role !== 'keeper') takeControl(player);
        return;
      }
    }
  }
}

/** A keeper that smothers a shot gets the save, and the ball is cleared. */
function resolveKeeperSave() {
  if (match.carrier || match.phase !== PHASE.PLAY) return;
  if (ballSpeed(match.ball) < 300) return;
  for (let t = 0; t < 2; t++) {
    const keeper = match.teams[t].players[4];
    const d = Math.hypot(keeper.x - match.ball.x, keeper.y - match.ball.y);
    if (d < TUNING.keeperReach && match.ball.z < 40) {
      const lastTouch = match.ball.lastTouch;
      if (lastTouch && lastTouch.team !== t) {
        match.stats.saves[t] += 1;
        match.ball.vx = 0;
        match.ball.vy = 0;
        match.ball.vz = 0;
        match.carrier = keeper;
        keeper.hasBall = true;
        sound.save();
        setStatus(`${keeper.name} saves it`);
        // The keeper clears upfield after a beat.
        setTimeout(() => {
          if (match.carrier === keeper && match.phase === PHASE.PLAY) {
            const dir = TEAMS[t].attackRight ? 0 : Math.PI;
            kickBall(match.ball, dir + (Math.random() - 0.5) * 0.5, 420, 60, keeper);
            keeper.hasBall = false;
            match.carrier = null;
          }
        }, 700);
        return;
      }
    }
  }
}

function updateAi(dt) {
  const difficulty = TUNING.difficulty[match.difficultyKey];
  const world = {
    ball: match.ball,
    teams: match.teams,
    difficulty,
    now: game.now,
    carrier: match.carrier,
    onKick(kind, power, player) {
      // The AI's kicks land here: count them in the match stats.
      if (kind === 'shoot') {
        match.stats.shots[player.team] += 1;
        sound.kick(power);
      } else {
        match.stats.passes[player.team] += 1;
        sound.passTap();
      }
    },
  };
  for (let t = 0; t < 2; t++) {
    for (const player of match.teams[t].players) {
      if (player === game.controlled) continue;
      world.carrier = match.carrier;
      updateAiPlayer(player, world, dt);
      // The AI writes its kicks to world.carrier; carry that back to the match.
      match.carrier = world.carrier;
    }
  }
}

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - game.lastFrame) / 1000);
  game.lastFrame = nowMs;
  game.now = nowMs / 1000;

  // Menu keys and the pause key work in every phase.
  if (input.wasPressed('Digit1')) match.difficultyKey = 'friendly';
  if (input.wasPressed('Digit2')) match.difficultyKey = 'cup';
  if (input.wasPressed('Digit3')) match.difficultyKey = 'derby';
  if (input.wasPressed('KeyM')) sound.toggleMute();
  if (input.wasPressed('KeyR') && match.phase !== PHASE.MENU) {
    startMatch(match, match.difficultyKey);
    takeControl(match.teams[0].players[1]);
  }
  if (input.wasPressed('KeyP') && (match.phase === PHASE.PLAY || match.phase === PHASE.PAUSED)) {
    if (match.phase === PHASE.PLAY) {
      match.previousPhase = PHASE.PLAY;
      match.phase = PHASE.PAUSED;
    } else {
      match.phase = match.previousPhase;
    }
  }
  if (input.wasPressed('Enter') && match.phase === PHASE.MENU) {
    startMatch(match, match.difficultyKey);
    takeControl(match.teams[0].players[1]);
    sound.unlock();
    sound.drum();
    sound.whistle(1);
  }
  if (input.wasPressed('Enter') && match.phase === PHASE.FULLTIME) {
    startMatch(match, match.difficultyKey);
    takeControl(match.teams[0].players[1]);
  }

  handleMouseClick();

  const frozen = game.stagedShot !== null;
  if (!frozen && match.phase !== PHASE.PAUSED && match.phase !== PHASE.MENU) {
    const hooks = {
      whistle: () => sound.whistle(1),
      goal: (scoringTeam) => {
        sound.crowdRoar();
        sound.goalHorn();
        crowdCelebrate(crowd, scoringTeam);
        setStatus(`GOAL — ${match.goalScorerName} scores for ${TEAMS[scoringTeam].name}`);
      },
      fulltime: () => sound.whistle(3),
      bounce: () => sound.bounce(),
    };
    updateMatch(match, dt, hooks);
    if (match.phase === PHASE.PLAY) {
      updateHuman(dt);
      updateAi(dt);
      resolveBallPickup();
      resolveKeeperSave();
      if (match.carrier) attachBallToCarrier(match);
    }
  } else if (match.phase === PHASE.MENU) {
    // The menu idles behind the panel: players mill about the centre.
    for (let t = 0; t < 2; t++) {
      for (const player of match.teams[t].players) {
        player.x = player.homeX + Math.sin(game.now * 0.5 + player.number) * 6;
      }
    }
  }

  updateCrowd(crowd, dt, game.now);

  // Draw: a dark base, the crowd in the stands, then the pitch, players and
  // scoreboard over them, so the stands frame the game.
  ctx.fillStyle = '#0d1f18';
  ctx.fillRect(0, 0, 1280, 800);
  if (match.phase === PHASE.MENU) {
    drawMenu(ctx, match, game.now);
  } else {
    drawCrowd(ctx, crowd, game.now);
    drawWorld(ctx, match, game.controlled, game.now);
    if (match.phase === PHASE.FULLTIME) drawFullTime(ctx, match);
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

// A staged screenshot scene freezes the match where the shot wants it.
const staged = shotFromUrl();
if (staged) {
  game.stagedShot = staged;
  stageShot(staged, game);
  // The crowd keeps its celebration pose; the match clock does not run.
}

// Expose the live state so a play-test can drive the game and read it back.
window.__game = game;
window.__match = match;

requestAnimationFrame(frame);
