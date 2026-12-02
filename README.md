# VERDANT VALE — A Garden Through the Seasons

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/syamscelot1/verdant-vale/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/syamscelot1/verdant-vale/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

Built for the make.fun bounty [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

A cozy 3D gardening game — grow a garden through all four seasons. Built with
Three.js (vendored, no network needed), fully offline, keyboard + mouse on
desktop Chrome.

## The garden

- **12 garden beds** (3×4 grid) in a fenced yard with trees, bushes, wild
  flowers and a shed.
- **8 plants, each with its own harvest schedule:** Radish 3 days, Lettuce 4,
  Carrot 5, Sunflower 6, Tomato 7, Corn 8, Pumpkin 10, Moonberry 12 — with
  different seed and sell prices.
- **4 seasons × 7 days** (Spring / Summer / Autumn / Winter) with an on-screen
  season calendar: a 7-day strip, weather forecast and a tab for each season.
  In-season plants grow 2× and sell for +50%; out-of-season plants grow 0.5×.
  In winter only cold-hardy plants (Radish, Carrot, Moonberry) survive — the
  rest wither.
- **Water and soil carry over between days:** per-plot moisture (0–100) drops
  daily, rain/snow waters everything for free (100%), dry soil stops growth;
  fertility drops −12 per harvest and is restored with compost (+50). Liquid
  fertilizer gives an instant +35% growth boost.
- **Weather:** sunny / cloudy / rain / snow, with a forecast on the calendar.
  Rain waters for free, snow drifts down, and the sky and light follow the
  season and weather.
- **A 3D low-poly gardener holding a watering can** (straw hat, overalls, blue
  can) — walk with WASD, orbit the camera by dragging the mouse, zoom with the
  wheel. Watering tips the can and drops particles.
- **Shop + 7 chained quests:** coins, a seed shop (buy 1× / 5×) plus compost
  and fertilizer, sell your harvest (season price +50%), and a quest chain —
  First Seed → First Harvest → 300 Coins → Pumpkin King → Summer Harvest →
  Survive the Winter → Master Gardener (with a Master Gardener screen and a
  coin reward for every quest).
- Plants grow through **4 visible stages** (seed → sprout → growing → ready),
  with a pulsing gold ring on ready plants, sparkles on stage-up, and withered
  plants turning grey and drooping. No harsh fail state — cozy by design, and
  the win goal is Master Gardener.

## How to play

| Action | Control |
|---|---|
| Walk | W A S D |
| Use the active tool on a plot | Click the plot |
| End the day (night summary → next day) | N (or the End Day button) |
| Pause / resume | Esc or P |
| Mute / unmute | M |
| Orbit camera | Drag the mouse |
| Zoom | Mouse wheel |

Pick a tool from the toolbelt at the bottom (Water / Harvest / Shovel / Compost /
Fertilizer / Shop / End Day), plant seeds, keep the soil moist, and harvest
before the season turns. The HUD shows coins, day, season, weather and the day
count at the top; your seed inventory (left, ★ = in season) and harvested
inventory with Sell All + quest tracker (right); and a plot tooltip with the
plant, growth stage, moisture 💧 and fertility 🌱. Sound is synthesized WebAudio
(plant / water / harvest / coin / quest / day jingle / rain loop) — it starts on
your first interaction, as browsers require.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Then open http://localhost:8080 in Chrome. Everything is static files — no
build step, no network.

## Screenshots

The 4 images in `screenshots/` are real renders from the game code itself
(staging with `?shot=`, seed 1337), not edits:

- `1-cover.jpg` — Summer, day 3: beds in all 4 growth stages, the gardener
  with the watering can in the middle of the garden, full HUD.
- `2-plant.jpg` — Spring, day 1: freshly planted seeds, the gardener facing
  the camera.
- `3-harvest.jpg` — Autumn, day 5: pumpkin and carrots ready to harvest, a
  full basket.
- `4-winter.jpg` — Winter, day 5: snow, glowing Moonberry, cold-hardy carrots.

## Structure

```
main.ts          hand-in program (copies game/ + screenshots/, writes dossier.json)
serve.ts         static dev server
game/            the game — index.html + src/ (14 modules) + vendor/three.module.min.js
screenshots/     1-cover.jpg … 4-winter.jpg
vendor/          make.fun kit library (unmodified)
LICENSE
```

## License

MIT — see `LICENSE`.
