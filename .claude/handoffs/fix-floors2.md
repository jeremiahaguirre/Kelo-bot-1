# fix/floors2: the ground itself, the floors nobody had looked at, and what his steps do (Floors and ground #2, 2026-12-22)

On fix/floors 50e6a1c + main fb3d9be. Pictures: `fix-floors2/day.jpg` (High, 12:30; the snow at 10:00), `fix-floors2/night.jpg` (High, 20:18, evening light; the last row Low). Same spot, same light, before | after.

## Floors
- Pier, boathouse, footbridge had lost their boards: `hvGrime` (js/heavykit.js) put its shader in place of the floor's. It now leaves floors alone.
- LA footbridge (deck, stairs, mezzanine), tower plinths, car park levels, kerbs of the medians, beach walk, station strips: wall concrete with mud blotches -> `laFloor`. Playground: sand. Train floor: speckled vinyl. Sound stages: a lighter dark grey, still dim even with the lights on.
- House steps and stepping stones: concrete and stone. Rail bridge and ramps: asphalt. North freight lift: checker plate (new floors `treadplate`, `sand`).
- Wood at Low: its own drawn picture (`boards`, js/surfaces.js), no wide dark waves.
- Looked at and left as they were: both basements, valley station, track, tower lift, casting, costume, arcade. Farm buildings stand on his concrete pour (plantmodels.js, already a floor): read in the code, not photographed.

## Natural ground (terrain shader: js/realism.js, js/look.js)
- The blotches had three causes: slow light and dark inside the pictures, a second look at them 3.7 times larger, and the meadow's wide patches laid over sand. New pictures without any: `scripts/ground-textures.py` (sand, its dents, soil, broken stone, needles, snow; own work, CC0).
- "Sand by height" made every low place green sand (the runway): now only by the lake (`kLake`; LA: 1).
- Forests (`SITE.forests`): needles and moss, no meadow grass. Quarry and flat rock: broken stone.
- The per-pixel bump is gone (speckle close up; one far sliver could turn the whole picture white through the bloom).
- A picture is looked up only where its ground lies. Ordinary `texture2D` inside the branches: `textureGrad` there nearly doubled forest and quarry frames.
- Snow sheet: crystals, dents, a crumbled edge (`snowSheetShader`, js/snowwork.js).

## Behaviour (js/groundmarks.js)
- `keloFootDown` is called by js/kelo-ik.js as a foot lands in a walk. `groundKindAt(x, z)`: what a place is made of.
- Prints in sand (90 s), snow (240 s), soil (70 s), 9 s at LA's waterline: one mesh, 128 prints, hidden while there are none.
- Step sounds: `WSFX_STEPS` (js/worldsfx.js), 11 grounds, synthesised. The recorded steps on assets/sfx-elevenlabs are NOT used: their own notes call the licence unverified.
- Dust behind vehicles: from dry gravel, soil and sand, gravel roads too; none from grass or asphalt. The puffs are soft clouds, no longer balls.

## Left out
The room mirrored in marble: it needs the room drawn a second time. Measured in the museum on Fast: 60 ms more on a 131 ms frame, at half size.

## Ground alone, ms (`scripts/ground-cost.cjs`, software GL, least of 25 frames), before -> after
| | meadow | forest | quarry | shore | runway |
|---|---|---|---|---|---|
| High | 173 -> 80 | 375 -> 264 | 184 -> 141 | 262 -> 130 | 168 -> 75 |
| Fast | 80 -> 53 | 152 -> 131 | 80 -> 67 | 121 -> 90 | 74 -> 51 |

Balanced and a real graphics card: not measured. Whole frames (`floor-cost.cjs`): two runs each, before / after in ms. One build differs from itself by up to 48 % between runs, so read them only as: no place is slower in both runs on either level.
- High: wing 617 586 / 412 418, road 413 424 / 386 479, hangar 485 452 / 435 399, museum 380 368 / 373 326, meadow 239 241 / 273 190, forest 503 523 / 416 367, quarry 289 428 / 374 313, shore 396 471 / 404 374
- Fast: wing 208 201 / 174 176, road 172 138 / 150 119, hangar 153 135 / 129 131, museum 131 126 / 120 152, meadow 69 72 / 74 64, forest 102 107 / 85 102, quarry 71 86 / 79 85, shore 151 137 / 89 87

## Gates (on 44fca6a)
npm test 2808 pass, 0 fail, 0 skipped; syntax and duplicate names clean; build:site, build:web; smoke 148 models, 0 page errors, 0 local 4xx; a save made on main fb3d9be loads with 0 page errors, progress kept.

## Open
- BUG (not ours, not fixed): js/worldsfx.js line 198 keeps the GainNode where line 311 wants its `gain` parameter, so the world-sound update throws on its first line and stops.
- Winter: past the town the meadow stays green while the town is white (same before). Seen in pictures with the season forced, not in a real winter.
- Sounds were not listened to (no speakers here): counted as played, 704 pieces in 179 steps.
