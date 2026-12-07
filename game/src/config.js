// Harbor Lights Cup — every tunable number and every name in one place.
// The pitch is 960 by 560 logical units; the canvas is 1280 by 800 and the
// stands, the scoreboard and the touchline boards fill the margin around it.

export const PITCH = {
  width: 960,
  height: 560,
  marginX: 160,
  marginY: 120,
  goalWidth: 150,
  goalDepth: 26,
  centerCircle: 78,
  penaltyDepth: 118,
  penaltyWidth: 300,
  sixYardDepth: 52,
  sixYardWidth: 170,
};

export const MATCH = {
  // A full match lasts three minutes of play, or ends early at three goals
  // for one side, whichever comes first. The clock only runs while the ball
  // is live, so stoppages never steal playing time.
  durationSeconds: 180,
  winningGoals: 3,
  goalCelebrationSeconds: 3.2,
  kickoffPauseSeconds: 1.1,
  playerRadius: 13,
  ballRadius: 8,
};

export const TEAMS = [
  {
    id: 'ember',
    name: 'Ember Coast',
    short: 'EMB',
    kit: '#e8483f',
    kitTrim: '#ffd166',
    shorts: '#7a1d18',
    skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f0b98a'],
    attackRight: true,
  },
  {
    id: 'harbor',
    name: 'Harbor Lights',
    short: 'HAR',
    kit: '#1fa8a0',
    kitTrim: '#ffffff',
    shorts: '#0d3b46',
    skin: ['#e8b88a', '#a06a42', '#f2c89b', '#6e4526'],
    attackRight: false,
  },
];

// Eleven names a side would carry; we field five a side (four outfield plus a
// keeper), so the first five start and the rest wait on the bench line.
export const SQUADS = {
  ember: [
    { name: 'R. Solano', number: 9, role: 'striker' },
    { name: 'K. Marlow', number: 10, role: 'playmaker' },
    { name: 'D. Okafor', number: 7, role: 'winger' },
    { name: 'T. Ashford', number: 4, role: 'defender' },
    { name: 'J. Petrak', number: 1, role: 'keeper' },
    { name: 'L. Fontaine', number: 11, role: 'winger' },
    { name: 'M. Ibarra', number: 8, role: 'midfield' },
  ],
  harbor: [
    { name: 'A. Voss', number: 9, role: 'striker' },
    { name: 'S. Lindt', number: 10, role: 'playmaker' },
    { name: 'P. Duarte', number: 7, role: 'winger' },
    { name: 'N. Kessler', number: 5, role: 'defender' },
    { name: 'O. Brandt', number: 1, role: 'keeper' },
    { name: 'C. Hale', number: 11, role: 'winger' },
    { name: 'E. Moreau', number: 6, role: 'midfield' },
  ],
};

export const TUNING = {
  walkSpeed: 178,
  sprintSpeed: 262,
  sprintDrainPerSecond: 34,
  staminaRegenPerSecond: 16,
  staminaRegenIdlePerSecond: 26,
  exhaustedSpeedFactor: 0.62,
  passSpeed: 430,
  passLeadSeconds: 0.35,
  shootSpeed: 640,
  shootMaxChargeSeconds: 0.9,
  ballFriction: 0.55,
  ballStopSpeed: 8,
  ballMaxSpeed: 900,
  tackleRadius: 26,
  tackleCooldownSeconds: 0.8,
  interceptRadius: 20,
  controlRadius: 24,
  keeperReach: 34,
  aiReactionSeconds: 0.35,
  difficulty: {
    friendly: { aiSpeed: 0.82, aiError: 46, pressChance: 0.45 },
    cup: { aiSpeed: 0.95, aiError: 26, pressChance: 0.7 },
    derby: { aiSpeed: 1.05, aiError: 12, pressChance: 0.9 },
  },
};

export const CROWD = {
  rows: 5,
  seatsPerRow: 46,
  // Two supporter blocks wave flags for their side; the rest are neutrals.
  homeBlock: { from: 0.08, to: 0.3 },
  awayBlock: { from: 0.7, to: 0.92 },
};
