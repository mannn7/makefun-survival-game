# Emberfall Keep — 7 Nights on Cinder Isle

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-ff7a1a)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Play offline](https://img.shields.io/badge/play-offline%20in%20browser-2e5d2a)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A complete, original survival game that runs offline in a desktop browser.
Built for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).

## The game

You are **Warden Asha**, keeper of the little lighthouse on **Cinder Isle**.
Hold the keep for **7 nights**.

- **Day** — gather wood, stone and berries in the island forest. Hunger ticks
  down the whole time.
- **Dusk** — get back inside the palisade. The light is the only safe ground.
- **Night** — ember wolves come out of the dark and chew through the wall —
  or through you. Each night is darker and brings more wolves.
- **Craft** — wood is spent three ways, and every craft is a choice:
  repair the wall (`1`, 2 wood, +15 HP), stoke the torch (`2`, 1 wood, +25s
  of light), or cook ember stew (`3`, 2 berries + 1 wood, +30 hunger, +12 HP).
  Feed one, starve the others.

Win by surviving all 7 nights. Lose when Asha's HP hits 0 — or when the wall
is gone and the wolves are inside.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```
node serve.ts
# open http://localhost:8123/game/
```

- **WASD / arrows** — move
- **Click** — chop a tree, crack a rock, pick berries, swing the axe at a wolf
- **C** — crafting panel, **1 / 2 / 3** — craft, **E** — eat a stew,
  **Space** — swing the axe, **R** — play again after the end screen

No network requests, no external assets: all art is drawn in code, all sound
is synthesized with WebAudio.

## Screenshots

Deterministic staged renders (`?shot=<name>&seed=7`), see `shots.json`:

1. `1-cover-night.jpg` — night defence of the keep
2. `2-day-gather.jpg` — gathering by day
3. `3-craft-night.jpg` — crafting while the wolves close in
4. `4-results.jpg` — the end screen, full of numbers

## Structure

- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier
- `vendor/makefun-game.ts` — the make.fun dossier library (kit copy)
- `serve.ts` — local static server for playtesting
- `game/index.html` — the page (classic scripts, no modules, no network)
- `game/src/` — one job per file:
  `config.js` tuning, `random.js` seeded RNG, `world.js` island generation,
  `daynight.js` the day/night clock, `player.js` Asha, `enemies.js` ember
  wolves, `craft.js` recipes, `audio.js` WebAudio synth, `input.js`
  keyboard+mouse, `hud.js` bars/dial/pack, `render.js` canvas drawing,
  `main.js` loop, state and screenshot staging

## License

MIT — see [LICENSE](LICENSE).
