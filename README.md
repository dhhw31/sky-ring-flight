# Sky Ring Flight

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/dhhw31/sky-ring-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/dhhw31/sky-ring-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A chase-view arcade flight game built for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

Pilot a red-and-cream prop plane down a snow-mountain canyon: thread 12
glowing target rings for score and combos, manage throttle and boost, then
grease the landing on the valley runway. Canvas 2D pseudo-3D with parallax
snow peaks, a winding river, pine forest, clouds, a lit instrument panel
(attitude ball, altimeter, airspeed gauge), compass, course minimap and
procedural WebAudio engine/wind/chime sounds. No libraries, no network —
plain static files under `game/`.

## Controls

| Input | Action |
| --- | --- |
| ← → / A D | bank & turn |
| ↑ ↓ / W S | climb & dive |
| Shift / Ctrl (or + / −) | throttle |
| Space | boost |
| Mouse (hold & move) | steer |
| Enter / click | start |
| P | pause |
| R | restart |
| M | mute |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

`main.ts` is the make.fun entry program: it copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`.

Screenshot scenes are staged deterministically with
`?shot=cover|rings|runway|peaks`.
