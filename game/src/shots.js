// Harbor Lights Cup — screenshot staging. The maker takes the entry's
// screenshots by opening the game with `?shot=<scene>`: each scene sets the
// match to a fixed, readable moment and freezes it there, so the screenshots
// are real renders of the game's own code. Nothing here changes how the game
// plays; a normal visit with no query string just opens the menu.

import { MATCH, PITCH } from './config.js';
import { crowdCelebrate } from './crowd.js';
import { goalScored, startMatch } from './match.js';
import { nearestOutfield } from './players.js';

export const SHOT_SCENES = ['cover', 'kickoff', 'play', 'fulltime'];

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  return SHOT_SCENES.includes(shot) ? shot : null;
}

/** Put the match into the named scene and freeze it. Returns true when a
 *  scene was staged. */
export function stageShot(scene, game) {
  const { match, crowd } = game;
  if (scene === 'kickoff') {
    startMatch(match, match.difficultyKey);
    // Kickoff line-up, ball at the centre spot, clock untouched.
    match.phase = 'kickoff';
    match.phaseTimer = 999;
    return true;
  }
  if (scene === 'play') {
    startMatch(match, match.difficultyKey);
    match.phase = 'play';
    match.clock = 118;
    // A live attack: the playmaker carries the ball toward goal with the
    // winger making a run and the striker peeling off the defender.
    const carrier = match.teams[0].players[1];
    const winger = match.teams[0].players[2];
    const striker = match.teams[0].players[0];
    const defender = match.teams[1].players[3];
    const keeper = match.teams[1].players[4];
    carrier.x = PITCH.marginX + 640;
    carrier.y = PITCH.marginY + 300;
    carrier.facing = 0.3;
    winger.x = PITCH.marginX + 700;
    winger.y = PITCH.marginY + 120;
    striker.x = PITCH.marginX + 830;
    striker.y = PITCH.marginY + 380;
    defender.x = PITCH.marginX + 780;
    defender.y = PITCH.marginY + 330;
    keeper.x = PITCH.marginX + PITCH.width - 34;
    keeper.y = PITCH.marginY + PITCH.height / 2 - 40;
    match.ball.x = carrier.x + 20;
    match.ball.y = carrier.y + 8;
    match.ball.vx = 260;
    match.ball.vy = 40;
    match.ball.trail = [
      { x: carrier.x - 60, y: carrier.y - 20, z: 0 },
      { x: carrier.x - 40, y: carrier.y - 12, z: 0 },
      { x: carrier.x - 20, y: carrier.y - 4, z: 0 },
    ];
    match.carrier = carrier;
    carrier.hasBall = false;
    game.controlled = carrier;
    match.stats.shots = [3, 1];
    match.stats.passes = [14, 9];
    match.score = [1, 0];
    return true;
  }
  if (scene === 'cover') {
    startMatch(match, match.difficultyKey);
    match.phase = 'play';
    match.clock = 96;
    match.score = [0, 0];
    // The climax: the striker has just buried the ball in the top corner.
    // He stands below the GOAL banner so the celebration stays visible.
    const striker = match.teams[0].players[0];
    const keeper = match.teams[1].players[4];
    striker.x = PITCH.marginX + PITCH.width - 190;
    striker.y = PITCH.marginY + PITCH.height / 2 + 130;
    striker.facing = 0;
    keeper.x = PITCH.marginX + PITCH.width - 40;
    keeper.y = PITCH.marginY + PITCH.height / 2 + 70;
    match.ball.x = PITCH.marginX + PITCH.width + 12;
    match.ball.y = PITCH.marginY + (PITCH.height - PITCH.goalWidth) / 2 + 26;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.lastTouch = striker;
    match.stats.shots = [5, 2];
    match.stats.passes = [18, 11];
    goalScored(match, 1);
    match.phaseTimer = 999;
    crowdCelebrate(crowd, 0);
    game.controlled = striker;
    return true;
  }
  if (scene === 'fulltime') {
    startMatch(match, match.difficultyKey);
    match.phase = 'play';
    match.clock = 0;
    match.score = [3, 2];
    match.stats.shots = [11, 8];
    match.stats.passes = [42, 35];
    match.stats.tackles = [9, 12];
    match.stats.saves = [3, 5];
    match.stats.possession = [54, 46];
    match.phase = 'fulltime';
    match.message = 'Ember Coast take the Harbor Lights Cup';
    return true;
  }
  return false;
}
