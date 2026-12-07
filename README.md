# Harbor Lights Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aryatrifebrian423/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aryatrifebrian423/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Built for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

A complete pocket soccer match that runs offline in a desktop browser from
static files: **Ember Coast FC** against **Harbor Lights**, three minutes,
first to three goals, on a marked pitch with two goals, two teams of five,
a ball that rises when you shoot, a scoreboard, a clock, and a crowd that
erupts when the ball crosses the line.

## Play it

Serve `game/` with any static server and open `game/index.html`, for
example:

```sh
node serve.ts   # or: python3 -m http.server --directory game 8080
```

No network request, no build step, no dependencies — every script, style
and sound is a file under `game/` (sounds are synthesised with Web Audio).

## Controls

- **WASD / arrows** — move the highlighted player
- **Space** — pass (or tackle when defending)
- **Z** — shoot; hold to charge a harder, higher shot
- **Shift** — sprint (drains stamina; a tired player slows down)
- **Tab** — switch to another player
- **Click** — pass or shoot toward the mouse
- **1 / 2 / 3** — difficulty: Friendly / Cup Tie / Derby
- **P** — pause · **R** — restart · **M** — mute · **Enter** — kick off

## What is in the game

- `game/src/config.js` — pitch, teams, squads, tuning
- `game/src/match.js` — the match state machine: menu, kickoff, play, goal, full time
- `game/src/players.js` — the players, stamina, kickoff line-ups
- `game/src/physics.js` — the ball: friction, bounce, rising shots
- `game/src/ai.js` — teammates holding shape, opponents pressing, keepers
- `game/src/crowd.js` — the stands, the goal celebration, the confetti
- `game/src/render.js` — the pitch, the kits, the ball, the scoreboard
- `game/src/audio.js` — whistle, kick, crowd roar and goal horn, all synthesised
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — screenshot staging (`?shot=cover|kickoff|play|fulltime`)
- `game/src/main.js` — the game loop and the human player's controls

## The match

Kick off, build a move with passes, and shoot before the defence closes
you down. Teammates offer lanes ahead of the ball; opponents press the
carrier and track back when beaten; keepers shuffle their line and dive at
close shots. A goal brings a banner, a horn, a roaring crowd and confetti.
The match ends at full time or when one side reaches three goals, and the
full-time screen shows the score and the match stats: shots, passes,
tackles, saves and possession.

## Screenshots

The cover is the goal itself: the striker has just buried the ball in the
top corner, the crowd is on its feet, and the scoreboard reads the new
score. The other shots show the kickoff line-up, a live attack, and the
full-time screen.

## License

MIT — see [LICENSE](LICENSE).
