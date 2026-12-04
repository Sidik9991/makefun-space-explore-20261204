# STARLIGHT SURVEY — 12 worlds, 48 anomalies, 9 refits, 24 feats

[![make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![make.fun rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Sidik9991/makefun-space-explore-20261204/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![make.fun reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Sidik9991/makefun-space-explore-20261204/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A space exploration game built for the [make.fun "best space exploration game" bounty](https://make.fun/c/best-space-exploration-game-20261204-1200). Pilot the survey skiff Kestrel across the Vesper Reach — a 12-world star system — scan every world, log every anomaly, and let gravity slingshots pay your fuel bill.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open http://localhost:8080). No build step, no network requests: every file is local.

- **Fly**: `WASD` / arrows thrust, `Space` brakes. Click anywhere to fly there; click a world to target it and auto-scan on arrival.
- **Scan**: hold `E` in range (or let the autopilot scan a targeted world). Each finished scan reveals one of the world's 4 anomalies, pays credits + resources, and writes to the discovery log.
- **Fuel**: thrust burns it; coasting and gravity slingshots are free. Refuel at any of the 3 depots by docking slow — and buy refits there with `U` (9 upgrades: bigger tank, efficient thrusters, long-range scanner, flare plating, survey drone…).
- **Hazards**: solar flares burn an unsheltered hull (shelter within 320 of a world), the asteroid belt punishes speed, and the star itself is not your friend.
- **Win**: log all 48 anomalies before Sol 12 ends. Score = anomalies × 25 + completed worlds × 100 + feats × 15.

## Systems

- 12 worlds (molten Pyra, ocean Aqualis, ringed giant Halcyon, distant dwarf Terminus…), 48 named anomalies, 4 resources, 24 feats, 3 depots, an asteroid belt, and a flare cycle.
- Gravity from the star and every world: a close pass bends your course for free — the slingshot is the whole fuel economy.
- A fuel-aware autopilot with star/world/asteroid avoidance and flare sheltering, so click-to-fly never flies you into Vesper.

## How it works

- `game/src/config.js` — constants and all content data: the 12 worlds, 48 anomalies, 9 upgrades, 24 feats.
- `game/src/physics.js` — ship motion: thrust, drag, star + planet gravity, collisions.
- `game/src/world.js` — game state and rules: scanning, discoveries, log, feats, upgrades, flares, docking, autopilot.
- `game/src/render.js` — canvas renderer: starfield, worlds, ship, HUD, discovery log, system map.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — WebAudio synth effects (no audio files).
- `game/src/shots.js` — deterministic staged scenes for the screenshots.
- `game/src/main.js` — boot + fixed-step game loop.

## License

MIT — see [LICENSE](LICENSE).
