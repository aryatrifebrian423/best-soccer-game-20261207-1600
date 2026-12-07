// Harbor Lights Cup — everything the eye sees: the striped pitch with its
// marked areas, the goals with nets, the players in readable kits, the ball
// with its shadow and trail, the scoreboard and clock, the goal banner, the
// menu and the full-time screen. All of it is drawn on one canvas.

import { MATCH, PITCH, TEAMS } from './config.js';
import { formatClock, PHASE } from './match.js';

const CANVAS_W = 1280;
const CANVAS_H = 800;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx) {
  const { marginX: x, marginY: y, width: w, height: h } = PITCH;
  // The grass: mown stripes, lighter toward the touchline boards.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(x + (w / 12) * i, y, w / 12 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, PITCH.centerCircle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      side === 0 ? x : x + w - PITCH.penaltyDepth,
      y + (h - PITCH.penaltyWidth) / 2,
      PITCH.penaltyDepth,
      PITCH.penaltyWidth,
    );
    ctx.strokeRect(
      side === 0 ? x : x + w - PITCH.sixYardDepth,
      y + (h - PITCH.sixYardWidth) / 2,
      PITCH.sixYardDepth,
      PITCH.sixYardWidth,
    );
    ctx.beginPath();
    ctx.arc(gx + dir * (PITCH.penaltyDepth - 36), y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // The penalty arc.
    ctx.beginPath();
    ctx.arc(gx + dir * (PITCH.penaltyDepth - 36), y + h / 2, 62,
      side === 0 ? -0.93 : Math.PI - 0.93,
      side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 14,
        side === 0 ? (cy === y ? 0 : -Math.PI / 2) : (cy === y ? Math.PI / 2 : Math.PI),
        side === 0 ? (cy === y ? Math.PI / 2 : 0) : (cy === y ? Math.PI : Math.PI * 1.5));
      ctx.stroke();
    }
  }
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
}

function drawGoal(ctx, side) {
  const { marginX: x, marginY: y, width: w, height: h } = PITCH;
  const goalTop = y + (h - PITCH.goalWidth) / 2;
  const goalX = side === 0 ? x : x + w;
  const depth = side === 0 ? -PITCH.goalDepth : PITCH.goalDepth;
  // Net.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(Math.min(goalX, goalX + depth), goalTop, PITCH.goalDepth, PITCH.goalWidth);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const ny = goalTop + (PITCH.goalWidth / 5) * i;
    ctx.beginPath();
    ctx.moveTo(goalX, ny);
    ctx.lineTo(goalX + depth, ny);
    ctx.stroke();
  }
  for (let i = 1; i < 3; i++) {
    const nx = goalX + (depth / 3) * i;
    ctx.beginPath();
    ctx.moveTo(nx, goalTop);
    ctx.lineTo(nx, goalTop + PITCH.goalWidth);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(goalX, goalTop);
  ctx.lineTo(goalX + depth, goalTop);
  ctx.lineTo(goalX + depth, goalTop + PITCH.goalWidth);
  ctx.lineTo(goalX, goalTop + PITCH.goalWidth);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(goalX, goalTop, 4, 0, Math.PI * 2);
  ctx.arc(goalX, goalTop + PITCH.goalWidth, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, team, isControlled, now) {
  const r = MATCH.playerRadius;
  // Drop shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + r * 0.75, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stumble wobble.
  const wobble = player.stumbleUntil > now ? Math.sin(now * 30) * 3 : 0;
  const cx = player.x + wobble;
  const cy = player.y;
  // Kit body.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.55, r * 0.62, 0, Math.PI);
  ctx.fill();
  // Trim ring and number.
  ctx.strokeStyle = team.kitTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${player.role === 'keeper' ? 12 : 13}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), cx, cy + 0.5);
  // Facing tick: the direction the player runs.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(player.facing) * (r - 3), cy + Math.sin(player.facing) * (r - 3));
  ctx.lineTo(cx + Math.cos(player.facing) * (r + 5), cy + Math.sin(player.facing) * (r + 5));
  ctx.stroke();
  // Keeper gloves.
  if (player.role === 'keeper') {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx - r * 0.7, cy - r * 0.4, 3.4, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.7, cy - r * 0.4, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Controlled-player ring and stamina bar.
  if (isControlled) {
    const pulse = 1 + Math.sin(now * 5) * 0.08;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, (r + 7) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Name tag.
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    const nameWidth = ctx.measureText(player.name).width + 12;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, cx - nameWidth / 2, cy - r - 26, nameWidth, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(player.name, cx, cy - r - 17);
  }
  // Stamina bar under tired players.
  if (player.stamina < 45) {
    const bw = 30;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(cx - bw / 2, cy + r + 6, bw, 5);
    ctx.fillStyle = player.stamina < 20 ? '#ff5a4e' : '#ffd166';
    ctx.fillRect(cx - bw / 2, cy + r + 6, (bw * player.stamina) / 100, 5);
  }
}

export function drawBall(ctx, ball) {
  // Trail: the ball reads at speed.
  for (let i = ball.trail.length - 1; i >= 1; i--) {
    const p = ball.trail[i];
    const alpha = (1 - i / ball.trail.length) * 0.28;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, MATCH.ballRadius * (1 - i / (ball.trail.length + 2)), 0, Math.PI * 2);
    ctx.fill();
  }
  const lift = ball.z * 0.55;
  const bx = ball.x;
  const by = ball.y - lift;
  // Shadow stays on the grass and shrinks as the ball rises.
  const shadowScale = Math.max(0.45, 1 - ball.z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, MATCH.ballRadius * shadowScale, MATCH.ballRadius * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with black patches, spinning as it rolls.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, MATCH.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const spin = ball.spin || 0;
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(bx + Math.cos(spin) * 3, by + Math.sin(spin) * 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx - Math.cos(spin * 0.7) * 4, by - Math.sin(spin * 0.7) * 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + Math.sin(spin) * 4, by - Math.cos(spin) * 3, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawScoreboard(ctx, match) {
  const cx = CANVAS_W / 2;
  const w = 460;
  const h = 56;
  const x = cx - w / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(6,18,12,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
  ctx.fillStyle = TEAMS[0].kit;
  ctx.textAlign = 'right';
  ctx.fillText('EMBER COAST', cx - 78, y + h / 2 - 1);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.textAlign = 'left';
  ctx.fillText('HARBOR LIGHTS', cx + 78, y + h / 2 - 1);
  // Score in the middle, on a light chip so it reads at a glance.
  ctx.fillStyle = '#f4f1de';
  roundRect(ctx, cx - 62, y + 8, 124, h - 16, 8);
  ctx.fill();
  ctx.fillStyle = '#101010';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score[0]}  -  ${match.score[1]}`, cx, y + h / 2 + 1);
  // Clock chip on the right of the board.
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, x + w + 10, y + 6, 92, h - 12, 8);
  ctx.fill();
  ctx.fillStyle = '#101010';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(formatClock(match.clock), x + w + 56, y + h / 2 + 1);
  // Match label on the left and the target on the right, each on its own
  // dark pill so the crowd behind them never shows through the text.
  ctx.fillStyle = 'rgba(6,18,12,0.88)';
  roundRect(ctx, x - 214, y + 10, 200, h - 20, 8);
  ctx.fill();
  roundRect(ctx, x + w + 112, y + 10, 116, h - 20, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOR LIGHTS CUP · 3 MIN', x - 114, y + h / 2 + 1);
  ctx.fillText('FIRST TO 3', x + w + 170, y + h / 2 + 1);
}

function drawBanner(ctx, title, subtitle, color) {
  const cx = CANVAS_W / 2;
  const cy = 300;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(6,18,12,0.92)';
  roundRect(ctx, cx - 330, cy - 62, 660, 124, 18);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ctx, cx - 330, cy - 62, 660, 124, 18);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, cx, cy - 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText(subtitle, cx, cy + 34);
}

export function drawWorld(ctx, match, controlled, now) {
  // The caller already filled the canvas and drew the crowd; this only paints
  // the pitch, the players, the ball and the scoreboard over it.
  drawPitch(ctx);
  // Players, ball on top.
  for (let t = 0; t < 2; t++) {
    for (const player of match.teams[t].players) {
      drawPlayer(ctx, player, TEAMS[t], player === controlled, now);
    }
  }
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);

  if (match.phase === PHASE.GOAL) {
    const team = TEAMS[match.lastScorer];
    drawBanner(ctx, 'GOAL!', `${match.goalScorerName} scores for ${team.name}  ·  ${match.score[0]} - ${match.score[1]}`, team.kit);
  }
  if (match.phase === PHASE.KICKOFF) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(match.message, CANVAS_W / 2, 700);
  }
  if (match.phase === PHASE.PAUSED) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    drawBanner(ctx, 'PAUSED', 'Press P to carry on · R to restart', '#ffe9a8');
  }
}

export function drawMenu(ctx, match, now) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#0d1f18';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawPitch(ctx);
  // Idle players standing on the pitch behind the panel.
  for (let t = 0; t < 2; t++) {
    for (const player of match.teams[t].players) {
      drawPlayer(ctx, player, TEAMS[t], false, now);
    }
  }
  ctx.fillStyle = 'rgba(4,12,8,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const cx = CANVAS_W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('· THE POCKET CUP ·', cx, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px "Trebuchet MS", sans-serif';
  ctx.fillText('HARBOR LIGHTS CUP', cx, 232);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('Ember Coast  vs  Harbor Lights', cx, 292);
  ctx.fillStyle = '#d8e8dc';
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillText('Three minutes. First to three goals. Pass, press, shoot — shape the move,', cx, 348);
  ctx.fillText('don\u2019t just chase the ball. Sprinting drains stamina; a tired player slows down.', cx, 376);
  // Difficulty buttons.
  const options = [
    { key: 'friendly', label: 'FRIENDLY', note: 'a gentle kickabout' },
    { key: 'cup', label: 'CUP TIE', note: 'a proper contest' },
    { key: 'derby', label: 'DERBY', note: 'no mercy' },
  ];
  options.forEach((opt, i) => {
    const bx = cx - 330 + i * 220;
    const by = 430;
    const selected = match.difficultyKey === opt.key;
    ctx.fillStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, bx, by, 200, 74, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, 200, 74, 12);
    ctx.stroke();
    ctx.fillStyle = selected ? '#101010' : '#ffffff';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText(opt.label, bx + 100, by + 26);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText(opt.note, bx + 100, by + 54);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('Press ENTER or click to kick off', cx, 560);
  ctx.fillStyle = '#b9d6c6';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('WASD / arrows to move · Space pass · Z shoot (hold to charge) · Shift sprint · Tab switch player', cx, 606);
  ctx.fillText('Click to pass or shoot toward the mouse · P pause · R restart · M mute · 1 / 2 / 3 picks a difficulty', cx, 632);
}

export function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(4,12,8,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const cx = CANVAS_W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('· FULL TIME ·', cx, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px "Trebuchet MS", sans-serif';
  ctx.fillText(match.message, cx, 232);
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f4f1de';
  ctx.fillText(`${TEAMS[0].short}  ${match.score[0]}  -  ${match.score[1]}  ${TEAMS[1].short}`, cx, 316);
  // Match stats.
  const s = match.stats;
  const rows = [
    ['Shots', s.shots[0], s.shots[1]],
    ['Passes', s.passes[0], s.passes[1]],
    ['Tackles', s.tackles[0], s.tackles[1]],
    ['Saves', s.saves[0], s.saves[1]],
    ['Possession %', `${s.possession[0]}%`, `${s.possession[1]}%`],
  ];
  ctx.font = '18px "Trebuchet MS", sans-serif';
  rows.forEach((row, i) => {
    const y = 392 + i * 34;
    ctx.fillStyle = '#d8e8dc';
    ctx.textAlign = 'right';
    ctx.fillText(String(row[1]), cx - 120, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(row[0], cx, y);
    ctx.fillStyle = '#d8e8dc';
    ctx.textAlign = 'left';
    ctx.fillText(String(row[2]), cx + 120, y);
  });
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER COAST', cx - 190, 392 - 34);
  ctx.fillText('HARBOR LIGHTS', cx + 190, 392 - 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Press R to play again · ENTER for another kickoff', cx, 600);
}
