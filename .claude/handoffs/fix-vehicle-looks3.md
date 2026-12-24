Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/vehicle-looks3 (Vehicle looks #8), from fix/vehicle-looks2 300dbb0. How the models are made, the budget, the traps and all earlier numbers: `.claude/handoffs/fix-vehicle-looks.md` (still true). NOT live: it waits for a yes of its own after the big update.
## Joined with the trial
- trial/eightythird de7134f9 merged without a clash. Every line of js/, tests/, scripts/ that differs from the trial was read: all of them belong to the looks.
- tests/machine-attach.js is this branch's (one line for `bits`), tests/solid.test.js is the trial's.
## BUG-346, loose parts (looked at from close up, before and after)
- Forklift (same size, same marks, same outline; its .glb has no budget lists yet): housings behind the amber lamps, feet behind the red ones, a box under the three levers, feet under the two pedals, rails under the seat and a hinge to its back, and a foot under the beacon (js/forklift.js draws the beacon; it stood 6 cm over the roof, which no check of the file could see).
- Combine, mixer, helicopter: the finds were letters, flat on round tubes. look.py text(r=radius) bends them round the tube.
- Snowmobile: the rear axle reaches into its hubs.
- New find: LA's car carrier had PACIFIC AUTO inside the cab's skin and in the air behind it; now on the sleeper's side.
- Ultralight: NOT touched. fix/airplane-trailer2 d325f58d has already cured all of it (the same check finds 0 loose there; here 6 of 8 mm and more). When that branch is joined: take its ultralight.glb and ultralight.py, THIS branch's look.py (its copy is an old one), and in tests/vehicle-holds.test.js move `vehicles/ultralight` from the json to DONE.
- tests/vehicle-holds.test.js: nothing in the finished files, signs and letters too, stands 8 mm or more off what it belongs to; the beacon's foot. It fails on the old files.
## Trips (what a few centimetres do)
- scripts/solid-check.cjs, 18 driving parts on trial de7134f9 and here, one run each: 42 of 42 steps the trial finishes, none lost; vehicles 0.3 against 0.1 s in things, he 0.0.
- Two were lost at first, through reach: the excavator's bucket ears (the box the game puts round the tilted bucket grew 5.6 cm) and the tractor's drawbar (3 cm). Both trimmed. Before any other change of a model run `node scripts/vehicle-outline-live.cjs <site> <out.json>` on both builds and `--diff`: it measures drawn parts and file together, as the game does; keep the reach ahead and back.
- The goals (30,-8) and (30,-4) lay against and in the parked row-crop tractor: moved to (30,-12) and (30,1) in scripts/solid-parts-vehicles.cjs.
- scripts/solid-shifted.cjs plays a part five times with goals or starts 1 u apart. The low-loader's haul (v7) finishes 2 of 5 on the trial and here, the same two: Driving #36 has it.
## Seen
- Combine (scripts/live-vehicle-looks.cjs combine): gets in, drives 28 m, gets out; hands 0.8 cm off the wheel, at most 5.4; hip 4.6. Rowboat: `rowboat` of that script does not work in a fresh game (his errands come first); seen with `scripts/solid-film.cjs <site> <out> v14 "4,2.5,3" 8000 12 90`: from the dock, both hands on the oars in all eight pictures of him rowing, 44 m, 0 touches.
## Gates and cost: code 33425911 (after it only this file and GEMINI.md), against trial de7134f9
- Clean checkout: 3889 of 3889, syntax, no duplicate names, both builds, smoke 161 models 0 page errors, an old save of main loads (one vehicle, no projects in it: a light one).
- Frame time, software drawing, nothing beside it. Home, whole pictures, two orders: High within 2.5 % but one reading of the heavy yard (+5.9, the other order -0.1), Low within 2.5 % but for scattered readings of one order (yard, quarry), which the vehicles alone do not show: -0.6 to +0.5 %. perf-same: yard High -0.3 and -2.4 % (one build against itself 1.0), a first shorter run +6.0 (+/- 5.4); yard Low -2.2, town -0.9 High, -2.3 Low. LA, vehicles alone: High +0.6 to +2.5 % (12 rounds, both orders), Low +0.1 to +1.1 % (one order).
- Triangles drawn, whole pictures: home -5 to +11 % (balloon's meadow most); draws mostly fewer. LA's vehicles alone about 3 times (High, lot 130k to 430k), Low 1.5 to 2.6 times.
- Memory, 15 vehicles, one run each: heap High 78 to 80 MB, Low 79 to 85; array buffers 62 to 67, 62 to 65.
## Open
- The trial has gone on past de7134f9 (51821b97, driving and low-loader): merges without a clash, not played.
- Not seen: a real graphics card, a phone; the forklift at work with its new mounts (its tests pass, outline and marks unchanged); a Kuber's arrival, the scooter's bars in a sharp bend.
