// Harbor Lights Cup — the players. Five a side: four outfielders and a
// keeper. Each player carries stamina: sprinting drains it, standing still
// refills it fastest, and an exhausted player runs slower until it recovers.
// A player with the ball dribbles a touch slower; a player without it can
// press and tackle, but a mistimed tackle costs a short stumble.

import { MATCH, PITCH, SQUADS, TEAMS, TUNING } from './config.js';

export function makePlayers() {
  const teams = [];
  for (let t = 0; t < 2; t++) {
    const team = TEAMS[t];
    const squad = SQUADS[team.id];
    const players = [];
    const home = team.attackRight;
    const baseX = home ? PITCH.marginX + 70 : PITCH.marginX + PITCH.width - 70;
    const spots = [
      { x: 0.5, y: 0.5, role: 'striker' },
      { x: 0.36, y: 0.3, role: 'playmaker' },
      { x: 0.36, y: 0.7, role: 'winger' },
      { x: 0.2, y: 0.5, role: 'defender' },
      { x: 0.06, y: 0.5, role: 'keeper' },
    ];
    for (let i = 0; i < 5; i++) {
      const info = squad[i];
      const spot = spots[i];
      const x = home
        ? PITCH.marginX + PITCH.width * spot.x
        : PITCH.marginX + PITCH.width * (1 - spot.x);
      const y = PITCH.marginY + PITCH.height * spot.y;
      players.push({
        id: `${team.id}-${i}`,
        team: t,
        name: info.name,
        number: info.number,
        role: info.role,
        x,
        y,
        homeX: x,
        homeY: y,
        vx: 0,
        vy: 0,
        facing: home ? 0 : Math.PI,
        stamina: 100,
        speed: 0,
        hasBall: false,
        tackleAt: -10,
        stumbleUntil: 0,
        controlled: false,
        targetX: x,
        targetY: y,
        arriveAt: 0,
        skin: team.skin[i % team.skin.length],
      });
    }
    teams.push({ ...team, players });
  }
  return teams;
}

export function playerDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Move a player toward a point at up to `speed`, with a soft arrive. */
export function movePlayerToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx = 0;
    player.vy = 0;
    player.speed = 0;
    return true;
  }
  const step = Math.min(speed * dt, dist);
  player.vx = (dx / dist) * step / dt;
  player.vy = (dy / dist) * step / dt;
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.facing = Math.atan2(dy, dx);
  player.speed = speed;
  return step >= dist;
}

/** Clamp a player inside the pitch (keepers may step into their goal mouth). */
export function clampPlayer(player) {
  const left = PITCH.marginX - PITCH.goalDepth;
  const right = PITCH.marginX + PITCH.width + PITCH.goalDepth;
  const top = PITCH.marginY;
  const bottom = PITCH.marginY + PITCH.height;
  const r = MATCH.playerRadius;
  if (player.role === 'keeper') {
    player.x = Math.max(left + r, Math.min(right - r, player.x));
  } else {
    player.x = Math.max(PITCH.marginX + r, Math.min(PITCH.marginX + PITCH.width - r, player.x));
  }
  player.y = Math.max(top + r, Math.min(bottom - r, player.y));
}

/** Sprinting drains stamina; walking restores a little, standing restores more.
 *  Returns the speed multiplier for this tick. */
export function updateStamina(player, sprinting, moving, dt) {
  if (sprinting && moving && player.stamina > 1) {
    player.stamina = Math.max(0, player.stamina - TUNING.sprintDrainPerSecond * dt);
  } else if (moving) {
    player.stamina = Math.min(100, player.stamina + TUNING.staminaRegenPerSecond * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + TUNING.staminaRegenIdlePerSecond * dt);
  }
  if (player.stamina <= 0) return TUNING.exhaustedSpeedFactor;
  if (player.stamina < 25) return 0.85;
  return 1;
}

/** The nearest outfield player of a team to a point (never the keeper). */
export function nearestOutfield(team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of team.players) {
    if (p.role === 'keeper') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** The nearest player of a team to a point, keeper included. */
export function nearestPlayer(team, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of team.players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** Line every player up for a kickoff: the conceding side takes the ball. */
export function resetForKickoff(teams, kickingTeam) {
  for (let t = 0; t < 2; t++) {
    for (const p of teams[t].players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.hasBall = false;
      p.stumbleUntil = 0;
      p.facing = TEAMS[t].attackRight ? 0 : Math.PI;
    }
  }
  const striker = teams[kickingTeam].players[0];
  striker.x = PITCH.marginX + PITCH.width / 2 - (TEAMS[kickingTeam].attackRight ? 26 : -26);
  striker.y = PITCH.marginY + PITCH.height / 2;
  return striker;
}
