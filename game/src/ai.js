// Harbor Lights Cup — the brains. Teammates hold a shape around the ball
// carrier and offer passing lanes; opponents press the carrier, track back
// when beaten, and shoot when a lane opens; keepers shuffle along their line
// and dive at close shots. Difficulty only tunes speed, error and how often
// the press commits — the same decisions run at every level.

import { MATCH, PITCH, TEAMS, TUNING } from './config.js';
import { clampPlayer, movePlayerToward, nearestOutfield, playerDistance, updateStamina } from './players.js';
import { aimAt, ballSpeed, kickBall } from './physics.js';

function attackDirection(teamIndex) {
  return TEAMS[teamIndex].attackRight ? 1 : -1;
}

function goalCentreX(teamIndex) {
  // The goal this team attacks.
  return TEAMS[teamIndex].attackRight
    ? PITCH.marginX + PITCH.width
    : PITCH.marginX;
}

function ownGoalX(teamIndex) {
  return TEAMS[teamIndex].attackRight
    ? PITCH.marginX
    : PITCH.marginX + PITCH.width;
}

function clampToPitch(x, y) {
  return {
    x: Math.max(PITCH.marginX + 20, Math.min(PITCH.marginX + PITCH.width - 20, x)),
    y: Math.max(PITCH.marginY + 20, Math.min(PITCH.marginY + PITCH.height - 20, y)),
  };
}

/** Where an outfield player should stand when their team has the ball: a
 *  loose shape stretched toward the attack, pulled toward the ball. */
export function attackingSpot(player, ball, teamIndex) {
  const dir = attackDirection(teamIndex);
  const anchor = player.homeX + dir * 70;
  const pull = 0.35;
  const spot = clampToPitch(
    anchor + (ball.x - anchor) * pull,
    player.homeY + (ball.y - player.homeY) * 0.3,
  );
  return spot;
}

/** Where an outfield player should stand when defending: between the ball and
 *  their own goal, goal-side of their man. */
export function defendingSpot(player, ball, teamIndex) {
  const gx = ownGoalX(teamIndex);
  const midX = (ball.x + gx) / 2;
  const spot = clampToPitch(
    player.homeX * 0.55 + midX * 0.45,
    player.homeY * 0.6 + ball.y * 0.4,
  );
  return spot;
}

/** Pick the best teammate to pass to: open, ahead of the ball, and with a
 *  lane the defence is not standing in. Returns null when nobody is open. */
export function pickPassTarget(passer, teammates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.role === 'keeper') continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 60 || dist > 520) continue;
    let score = 0;
    // Ahead of the ball is worth more than behind it.
    const dir = attackDirection(passer.team);
    score += (dx * dir) / 4;
    // Openness: how far the nearest opponent is from the passing lane.
    let laneBlocked = 0;
    for (const opp of opponents) {
      const t = Math.max(0, Math.min(1, ((opp.x - passer.x) * dx + (opp.y - passer.y) * dy) / (dist * dist)));
      const px = passer.x + dx * t;
      const py = passer.y + dy * t;
      const gap = Math.hypot(opp.x - px, opp.y - py);
      if (gap < 34) laneBlocked += 1;
      if (gap < 60) laneBlocked += 0.4;
    }
    score -= laneBlocked * 90;
    score -= dist * 0.12;
    // A teammate with space around them receives cleanly.
    let nearestOpp = Infinity;
    for (const opp of opponents) nearestOpp = Math.min(nearestOpp, playerDistance(mate, opp));
    score += Math.min(120, nearestOpp) * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return bestScore > -40 ? best : null;
}

/** Should this AI player shoot? Only with a sight of goal and inside range. */
export function shouldShoot(player, opponents, teamIndex) {
  const gx = goalCentreX(teamIndex);
  const gy = PITCH.marginY + PITCH.height / 2;
  const dist = Math.hypot(gx - player.x, gy - player.y);
  if (dist > 330) return false;
  let blockers = 0;
  for (const opp of opponents) {
    const t = Math.max(0, Math.min(1, ((opp.x - player.x) * (gx - player.x) + (opp.y - player.y) * (gy - player.y)) / (dist * dist)));
    const px = player.x + (gx - player.x) * t;
    const py = player.y + (gy - player.y) * t;
    if (Math.hypot(opp.x - px, opp.y - py) < 30) blockers++;
  }
  return blockers === 0 || (dist < 170 && blockers <= 1);
}

/** One AI tick for a single player. `ball` is the shared ball, `carrier` is
 *  whoever has it (or null), `difficulty` is the tuned profile. */
export function updateAiPlayer(player, world, dt) {
  const { ball, teams, difficulty, now } = world;
  const team = teams[player.team];
  const foes = teams[1 - player.team].players;
  const dir = attackDirection(player.team);
  const myGoalX = ownGoalX(player.team);
  const theirGoalX = goalCentreX(player.team);
  const goalY = PITCH.marginY + PITCH.height / 2;

  if (player.stumbleUntil > now) {
    player.vx = 0;
    player.vy = 0;
    player.speed = 0;
    return;
  }

  const speedBase = TUNING.walkSpeed * difficulty.aiSpeed;
  let target = null;
  let speed = speedBase;

  if (player.role === 'keeper') {
    // Shuffle along the line with the ball, rush out only at a close loose ball.
    const ballDist = Math.hypot(ball.x - myGoalX, ball.y - goalY);
    const lineX = myGoalX + (TEAMS[player.team].attackRight ? 26 : -26);
    if (ballDist < 150 && ballSpeed(ball) < 260 && world.carrier === null) {
      target = { x: ball.x, y: ball.y };
      speed = speedBase * 1.1;
    } else {
      const track = Math.max(-1, Math.min(1, (ball.y - goalY) / (PITCH.goalWidth / 2)));
      target = { x: lineX, y: goalY + track * (PITCH.goalWidth / 2 - 16) };
      speed = speedBase * 0.8;
    }
    movePlayerToward(player, target.x, target.y, speed, dt);
    clampPlayer(player);
    return;
  }

  const hasBall = world.carrier === player;
  const ourBall = world.carrier && world.carrier.team === player.team;

  if (hasBall) {
    // Dribble toward goal, veering away from the nearest presser.
    let nearestFoe = null;
    let nearestDist = Infinity;
    for (const foe of foes) {
      const d = playerDistance(player, foe);
      if (d < nearestDist) { nearestDist = d; nearestFoe = foe; }
    }
    let ax = theirGoalX - player.x;
    let ay = goalY - player.y;
    const len = Math.hypot(ax, ay) || 1;
    ax /= len;
    ay /= len;
    if (nearestFoe && nearestDist < 90) {
      // Step away from the presser instead of running into them.
      const fx = (player.x - nearestFoe.x) / nearestDist;
      const fy = (player.y - nearestFoe.y) / nearestDist;
      ax = ax * 0.6 + fx * 0.9;
      ay = ay * 0.6 + fy * 0.9;
    }
    const step = Math.hypot(ax, ay) || 1;
    target = { x: player.x + (ax / step) * 60, y: player.y + (ay / step) * 60 };
    speed = speedBase * (player.stamina > 20 ? 1.12 : 0.9);
    movePlayerToward(player, target.x, target.y, speed, dt);
    clampPlayer(player);
    updateStamina(player, speed > TUNING.walkSpeed, true, dt);

    // Decide: shoot, pass, or keep carrying.
    const distToGoal = Math.hypot(theirGoalX - player.x, goalY - player.y);
    if (shouldShoot(player, foes, player.team)) {
      const error = (Math.random() - 0.5) * difficulty.aiError;
      const angle = aimAt(player.x, player.y, theirGoalX, goalY + error);
      const power = Math.min(1, 0.55 + distToGoal / 500);
      kickBall(ball, angle, TUNING.shootSpeed * power, 130 + power * 90, player);
      player.hasBall = false;
      world.carrier = null;
      world.onKick('shoot', power, player);
      return;
    }
    if (nearestDist < 70 || distToGoal > 420) {
      const mate = pickPassTarget(player, team.players, foes);
      if (mate) {
        const leadX = mate.x + (mate.vx || 0) * TUNING.passLeadSeconds;
        const leadY = mate.y + (mate.vy || 0) * TUNING.passLeadSeconds;
        const angle = aimAt(player.x, player.y, leadX, leadY);
        const dist = Math.hypot(leadX - player.x, leadY - player.y);
        kickBall(ball, angle, Math.min(TUNING.passSpeed + dist * 0.55, 620), 0, player);
        player.hasBall = false;
        world.carrier = null;
        world.onKick('pass', 0.5, player);
        return;
      }
    }
    return;
  }

  if (ourBall) {
    const spot = attackingSpot(player, ball, player.team);
    movePlayerToward(player, spot.x, spot.y, speedBase * 0.9, dt);
  } else if (world.carrier) {
    // Defending: the closest outfielder presses, the rest hold a goal-side shape.
    const presser = nearestOutfield(team, world.carrier.x, world.carrier.y);
    if (presser === player && Math.random() < difficulty.pressChance) {
      const intercept = {
        x: world.carrier.x + (world.carrier.vx || 0) * 0.25,
        y: world.carrier.y + (world.carrier.vy || 0) * 0.25,
      };
      movePlayerToward(player, intercept.x, intercept.y, speedBase * 1.18, dt);
      updateStamina(player, true, true, dt);
    } else {
      const spot = defendingSpot(player, ball, player.team);
      movePlayerToward(player, spot.x, spot.y, speedBase * 0.85, dt);
      updateStamina(player, false, player.speed > 10, dt);
    }
  } else {
    // Loose ball: the nearest outfielder chases it, the rest shape up.
    const chaser = nearestOutfield(team, ball.x, ball.y);
    if (chaser === player) {
      movePlayerToward(player, ball.x, ball.y, speedBase * 1.15, dt);
      updateStamina(player, true, true, dt);
    } else {
      const spot = ourBall ? attackingSpot(player, ball, player.team) : defendingSpot(player, ball, player.team);
      movePlayerToward(player, spot.x, spot.y, speedBase * 0.85, dt);
      updateStamina(player, false, player.speed > 10, dt);
    }
  }
  clampPlayer(player);
}

/** A tackle attempt: the defender lunges at the carrier. Returns true when
 *  the ball is won. A mistimed lunge leaves the tackler stumbling. */
export function tryTackle(tackler, carrier, ball, now) {
  if (now - tackler.tackleAt < TUNING.tackleCooldownSeconds) return false;
  tackler.tackleAt = now;
  const dist = playerDistance(tackler, carrier);
  if (dist > TUNING.tackleRadius + 6) {
    tackler.stumbleUntil = now + 0.35;
    return false;
  }
  // A clean tackle knocks the ball loose toward the tackler's team.
  const angle = Math.atan2(tackler.y - carrier.y, tackler.x - carrier.x) + (Math.random() - 0.5) * 0.9;
  kickBall(ball, angle, 240, 30, tackler);
  carrier.hasBall = false;
  return true;
}
