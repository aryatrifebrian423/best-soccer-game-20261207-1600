// Harbor Lights Cup — the match itself: the state machine that takes a game
// from the menu through kickoff, play, goals and full time, and the score,
// clock and stats it keeps. The clock only runs while the ball is live.

import { MATCH, PITCH, TEAMS } from './config.js';
import { makeBall, placeBallAtCentre, updateBall } from './physics.js';
import { makePlayers, resetForKickoff } from './players.js';

export const PHASE = {
  MENU: 'menu',
  KICKOFF: 'kickoff',
  PLAY: 'play',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
  PAUSED: 'paused',
};

export function makeMatch(difficultyKey = 'cup') {
  return {
    phase: PHASE.MENU,
    previousPhase: PHASE.PLAY,
    teams: makePlayers(),
    ball: makeBall(),
    carrier: null,
    score: [0, 0],
    clock: MATCH.durationSeconds,
    phaseTimer: 0,
    difficultyKey,
    lastScorer: null,
    goalScorerName: '',
    kickoffTeam: 0,
    message: '',
    stats: {
      shots: [0, 0],
      passes: [0, 0],
      tackles: [0, 0],
      saves: [0, 0],
      possession: [0, 0],
    },
    possessionFrames: [0, 0],
    events: [],
  };
}

export function startMatch(match, difficultyKey) {
  if (difficultyKey) match.difficultyKey = difficultyKey;
  match.score = [0, 0];
  match.clock = MATCH.durationSeconds;
  match.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0], saves: [0, 0], possession: [0, 0] };
  match.possessionFrames = [0, 0];
  match.events = [];
  match.kickoffTeam = 0;
  match.lastScorer = null;
  match.goalScorerName = '';
  beginKickoff(match);
}

function beginKickoff(match) {
  const striker = resetForKickoff(match.teams, match.kickoffTeam);
  placeBallAtCentre(match.ball);
  match.ball.lastTouch = striker;
  match.carrier = striker;
  striker.hasBall = true;
  match.phase = PHASE.KICKOFF;
  match.phaseTimer = MATCH.kickoffPauseSeconds;
  match.message = match.kickoffTeam === 0 ? 'Ember Coast to kick off' : 'Harbor Lights to kick off';
}

export function goalScored(match, side) {
  // `side` is the goal the ball entered: 0 = the left goal (Harbor's), so
  // Ember, who attack right, score into the right goal and vice versa.
  const scoringTeam = side === 1 ? 0 : 1;
  match.score[scoringTeam] += 1;
  match.lastScorer = scoringTeam;
  const scorer = match.ball.lastTouch;
  match.goalScorerName = scorer && scorer.team === scoringTeam
    ? scorer.name
    : match.teams[scoringTeam].players[0].name;
  match.phase = PHASE.GOAL;
  match.phaseTimer = MATCH.goalCelebrationSeconds;
  match.events.push({
    type: 'goal',
    team: scoringTeam,
    scorer: match.goalScorerName,
    clock: match.clock,
    score: [...match.score],
  });
  match.kickoffTeam = 1 - scoringTeam;
}

export function endMatch(match) {
  match.phase = PHASE.FULLTIME;
  match.phaseTimer = 0;
  const [a, b] = match.score;
  match.message = a === b
    ? 'Full time — honours even'
    : `${TEAMS[a > b ? 0 : 1].name} take the Harbor Lights Cup`;
  match.events.push({ type: 'fulltime', score: [...match.score] });
}

/** Advance the clock and the phase machine one tick. `hooks` carries the
 *  sound and crowd callbacks the match triggers (whistle, roar, horn). */
export function updateMatch(match, dt, hooks) {
  if (match.phase === PHASE.KICKOFF) {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      match.phase = PHASE.PLAY;
      if (hooks && hooks.whistle) hooks.whistle();
    }
    return;
  }
  if (match.phase === PHASE.GOAL) {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      if (match.score[0] >= MATCH.winningGoals || match.score[1] >= MATCH.winningGoals) {
        endMatch(match);
        if (hooks && hooks.fulltime) hooks.fulltime();
      } else {
        beginKickoff(match);
      }
    }
    return;
  }
  if (match.phase !== PHASE.PLAY) return;

  // Possession is counted in frames while the ball is live.
  if (match.carrier) {
    match.possessionFrames[match.carrier.team] += 1;
    const total = match.possessionFrames[0] + match.possessionFrames[1];
    if (total > 0) {
      match.stats.possession[0] = Math.round((match.possessionFrames[0] / total) * 100);
      match.stats.possession[1] = 100 - match.stats.possession[0];
    }
  }

  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    endMatch(match);
    if (hooks && hooks.fulltime) hooks.fulltime();
    return;
  }

  const result = updateBall(match.ball, dt, hooks && hooks.bounce ? () => hooks.bounce() : null);
  if (result === 'goal-left') {
    goalScored(match, 0);
    if (hooks && hooks.goal) hooks.goal(1);
  } else if (result === 'goal-right') {
    goalScored(match, 1);
    if (hooks && hooks.goal) hooks.goal(0);
  }
}

/** The ball sticks to its carrier's feet while dribbled. */
export function attachBallToCarrier(match) {
  if (!match.carrier) return;
  const carrier = match.carrier;
  const angle = carrier.facing;
  match.ball.x = carrier.x + Math.cos(angle) * (MATCH.playerRadius + 6);
  match.ball.y = carrier.y + Math.sin(angle) * (MATCH.playerRadius + 6);
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function matchSummary(match) {
  const [a, b] = match.score;
  return `${TEAMS[0].short} ${a} - ${b} ${TEAMS[1].short} · ${formatClock(match.clock)}`;
}

export function pitchBounds() {
  return {
    left: PITCH.marginX,
    top: PITCH.marginY,
    right: PITCH.marginX + PITCH.width,
    bottom: PITCH.marginY + PITCH.height,
  };
}
