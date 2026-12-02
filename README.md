[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/andikusumah78/best-gardening-game-01/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/andikusumah78/best-gardening-game-01/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Marigold Hollow — a pocket gardening game

An original 2D canvas gardening game, built for the
[make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200).
No build step, no network requests: plain static files under `game/`.

## Play

Open `game/index.html` from any static server, or run `node serve.ts` and
visit http://localhost:8080.

- **Till** beds with the hoe, **sow** one of four invented crops
  (Sunpetal, Cloudcarrot, Moonmelon, Emberpepper), **water** them daily with
  the watering can, and **harvest** when ripe.
- Crops pay off on different schedules and each loves one season: a crop in
  its favoured season grows half a day faster. Rain waters every bed for free.
- Sell the harvest from the basket, buy more seeds from the shelf, and try to
  earn 150 coins before Summer ends.
- A 28-day year with a season calendar on screen, weather, a pond to refill
  the can, and original WebAudio blips for every action.

Controls: WASD / arrows to walk, Space to use the held tool, Q to cycle
tools, 1–4 to pick a seed, B to buy a seed, S to sell the harvest, Enter to
sleep to the next day, M to mute. Everything is clickable too.

## Layout

- `game/` — the game: `index.html` plus `src/` (one clear job per file:
  `config.js` crops and seasons, `state.js` rules, `input.js` keyboard and
  mouse, `render.js` all drawing, `audio.js` synthesized sounds,
  `shots.js` screenshot scenes, `main.js` the loop).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json`.
- `screenshots/` — four real renders of the game in a browser.
- `shots.json` — the `?shot=` scenes each screenshot was taken from.
