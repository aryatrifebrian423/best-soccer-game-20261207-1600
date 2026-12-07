// Harbor Lights Cup — the ball. It rolls on the pitch with friction, bounces
// off the touchlines and the goal frame, and carries a height `z` so a shot
// can rise over a defender and dip into the net. Only the ball's shadow sits
// on the grass; the ball itself draws above it by its height.

import { MATCH, PITCH, TUNING } from './config.js';

export function makeBall() {
  return {
    x: PITCH.marginX + PITCH.width / 2,
    y: PITCH.marginY + PITCH.height / 2,
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    trail: [],
    lastTouch: null,
    lastKickAt: -10,
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function placeBallAtCentre(ball) {
  ball.x = PITCH.marginX + PITCH.width / 2;
  ball.y = PITCH.marginY + PITCH.height / 2;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail.length = 0;
}

export function kickBall(ball, angle, speed, lift, kicker) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift;
  ball.lastTouch = kicker;
  ball.lastKickAt = performance.now() / 1000;
  ball.spin = (Math.random() - 0.5) * 6;
}

/** Advance the ball one tick: friction, gravity for the rising shot, the
 *  touchlines, the goal frame, and the goal mouth itself. Returns 'goal-left',
 *  'goal-right' or null when the ball crosses a line into a goal. */
export function updateBall(ball, dt, onBounce) {
  const left = PITCH.marginX;
  const top = PITCH.marginY;
  const right = left + PITCH.width;
  const bottom = top + PITCH.height;
  const goalTop = top + (PITCH.height - PITCH.goalWidth) / 2;
  const goalBottom = goalTop + PITCH.goalWidth;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 120) {
        ball.vz = -ball.vz * 0.42;
        if (onBounce) onBounce();
      } else {
        ball.vz = 0;
      }
    }
  }
  const friction = Math.max(0, 1 - TUNING.ballFriction * dt);
  ball.vx *= friction;
  ball.vy *= friction;
  if (ballSpeed(ball) < MATCH.ballStopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Remember a short trail so a fast ball reads at speed.
  ball.trail.unshift({ x: ball.x, y: ball.y - ball.z * 0.55, z: ball.z });
  if (ball.trail.length > 9) ball.trail.pop();

  const r = MATCH.ballRadius;
  const inMouth = ball.y > goalTop + 2 && ball.y < goalBottom - 2;

  // Goal mouths: the ball may cross the line only between the posts.
  if (ball.x - r < left && inMouth && ball.z < 26) return 'goal-left';
  if (ball.x + r > right && inMouth && ball.z < 26) return 'goal-right';

  // The goal frame and the touchlines bounce the ball back.
  if (ball.x - r < left) {
    if (inMouth && ball.z < 26) {
      // Inside the goal depth the net catches it; stop at the back of the net.
      if (ball.x < left - PITCH.goalDepth) { ball.x = left - PITCH.goalDepth; ball.vx = 0; }
    } else {
      ball.x = left + r;
      ball.vx = Math.abs(ball.vx) * 0.55;
      if (onBounce) onBounce();
    }
  }
  if (ball.x + r > right) {
    if (inMouth && ball.z < 26) {
      if (ball.x > right + PITCH.goalDepth) { ball.x = right + PITCH.goalDepth; ball.vx = 0; }
    } else {
      ball.x = right - r;
      ball.vx = -Math.abs(ball.vx) * 0.55;
      if (onBounce) onBounce();
    }
  }
  if (ball.y - r < top) { ball.y = top + r; ball.vy = Math.abs(ball.vy) * 0.55; if (onBounce) onBounce(); }
  if (ball.y + r > bottom) { ball.y = bottom - r; ball.vy = -Math.abs(ball.vy) * 0.55; if (onBounce) onBounce(); }
  return null;
}

/** Where a shot aimed at `target` should leave the foot: lead the runner. */
export function aimAt(fromX, fromY, targetX, targetY) {
  return Math.atan2(targetY - fromY, targetX - fromX);
}
