// Harbor Lights Cup — the crowd. Four stands of individual supporters around
// the pitch, each with a shirt colour, a home or away block, and a mood.
// They bounce gently all match, leap and wave flags when their side scores,
// and throw confetti from the stands on a goal. All of it is drawn, nothing
// is an image.

import { CROWD, PITCH } from './config.js';

const SHIRTS = [
  '#e8483f', '#1fa8a0', '#ffd166', '#f4f1de', '#7fb3d5', '#f1948a',
  '#58d68d', '#af7ac5', '#f9e79f', '#ec7063', '#5dade2', '#f5cba7',
];

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCrowd() {
  const rand = mulberry(20261207);
  const fans = [];
  const stands = [
    { side: 'top', x0: 30, x1: 1250, y0: 18, y1: 100 },
    { side: 'bottom', x0: 30, x1: 1250, y0: 700, y1: 782 },
    { side: 'left', x0: 14, x1: 140, y0: 120, y1: 680 },
    { side: 'right', x0: 1140, x1: 1266, y0: 120, y1: 680 },
  ];
  for (const stand of stands) {
    for (let r = 0; r < CROWD.rows; r++) {
      const count = stand.side === 'top' || stand.side === 'bottom'
        ? CROWD.seatsPerRow
        : Math.floor(CROWD.seatsPerRow * 0.42);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const rowT = (r + 0.5) / CROWD.rows;
        const x = stand.x0 + (stand.x1 - stand.x0) * t + (rand() - 0.5) * 6;
        const y = stand.y0 + (stand.y1 - stand.y0) * rowT + (rand() - 0.5) * 4;
        const across = stand.side === 'top' || stand.side === 'bottom'
          ? t
          : (y - 120) / 560;
        const home = across >= CROWD.homeBlock.from && across <= CROWD.homeBlock.to;
        const away = across >= CROWD.awayBlock.from && across <= CROWD.awayBlock.to;
        fans.push({
          x, y,
          baseY: y,
          shirt: home ? '#e8483f' : away ? '#1fa8a0' : SHIRTS[Math.floor(rand() * SHIRTS.length)],
          skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#e8b88a'][Math.floor(rand() * 4)],
          phase: rand() * Math.PI * 2,
          excitement: 0,
          flag: rand() < 0.06,
          side: home ? 0 : away ? 1 : -1,
          scale: 0.85 + rand() * 0.35,
        });
      }
    }
  }
  return {
    fans,
    confetti: [],
    excitement: 0,
    celebratingTeam: -1,
    wave: 0,
  };
}

/** Set the crowd alight: the scoring side's block leaps, confetti falls. */
export function crowdCelebrate(crowd, teamIndex) {
  crowd.celebratingTeam = teamIndex;
  crowd.excitement = 1;
  crowd.wave = 0;
  for (let i = 0; i < 240; i++) {
    crowd.confetti.push({
      x: 120 + Math.random() * 1040,
      y: -10 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 40,
      vy: 60 + Math.random() * 90,
      size: 3 + Math.random() * 4,
      color: SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() - 0.5) * 8,
      life: 3 + Math.random() * 2,
    });
  }
}

export function updateCrowd(crowd, dt, now) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.25);
  crowd.wave += dt;
  for (const fan of crowd.fans) {
    const isCelebrating = crowd.excitement > 0.25 && fan.side === crowd.celebratingTeam;
    const target = isCelebrating ? 1 : 0.12;
    fan.excitement += (target - fan.excitement) * Math.min(1, dt * 6);
  }
  for (const piece of crowd.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.spin += piece.spinSpeed * dt;
    piece.life -= dt;
  }
  crowd.confetti = crowd.confetti.filter((p) => p.life > 0 && p.y < 820);
}

/** Draw the stands: a dark bowl, then every fan as a head, shoulders and,
 *  when excited, raised arms and a flag. */
export function drawCrowd(ctx, crowd, now) {
  ctx.save();
  ctx.fillStyle = '#0d1f18';
  ctx.fillRect(0, 0, 1280, 112);
  ctx.fillRect(0, 688, 1280, 112);
  ctx.fillRect(0, 112, 148, 576);
  ctx.fillRect(1132, 112, 148, 576);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0, 108, 1280, 4);
  ctx.fillRect(0, 688, 1280, 4);

  for (const fan of crowd.fans) {
    const bounce = Math.sin(now * 2.2 + fan.phase) * 1.2
      + fan.excitement * Math.abs(Math.sin(now * 9 + fan.phase)) * -7;
    const y = fan.baseY + bounce;
    const s = fan.scale;
    // Shoulders.
    ctx.fillStyle = fan.shirt;
    ctx.beginPath();
    ctx.arc(fan.x, y + 4 * s, 6.5 * s, Math.PI, 0);
    ctx.fill();
    // Head.
    ctx.fillStyle = fan.skin;
    ctx.beginPath();
    ctx.arc(fan.x, y - 2 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    // Raised arms and a flag when the crowd erupts.
    if (fan.excitement > 0.4) {
      ctx.strokeStyle = fan.skin;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fan.x - 5 * s, y + 2 * s);
      ctx.lineTo(fan.x - 9 * s, y - 9 * s);
      ctx.moveTo(fan.x + 5 * s, y + 2 * s);
      ctx.lineTo(fan.x + 9 * s, y - 9 * s);
      ctx.stroke();
    }
    if (fan.flag) {
      const wave = Math.sin(now * 6 + fan.phase) * 3;
      ctx.strokeStyle = '#d8c9a3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fan.x, y - 4 * s);
      ctx.lineTo(fan.x, y - 16 * s);
      ctx.stroke();
      ctx.fillStyle = fan.side === 0 ? '#e8483f' : fan.side === 1 ? '#1fa8a0' : '#ffd166';
      ctx.beginPath();
      ctx.moveTo(fan.x, y - 16 * s);
      ctx.lineTo(fan.x + 11 * s, y - 13 * s + wave);
      ctx.lineTo(fan.x, y - 10 * s);
      ctx.closePath();
      ctx.fill();
    }
  }

  for (const piece of crowd.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.spin);
    ctx.globalAlpha = Math.min(1, piece.life);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  ctx.restore();
}
