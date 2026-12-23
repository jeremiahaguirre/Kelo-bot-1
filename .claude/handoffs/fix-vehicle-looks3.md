Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/vehicle-looks3 (Vehicle looks #8), from fix/vehicle-looks2 300dbb0. How the models are made, the budget, the traps and all earlier numbers: `.claude/handoffs/fix-vehicle-looks.md` (still true). NOT live: it waits for a yes of its own after the big update.
## Joined with the trial
- trial/eightythird f550063 merged without a clash. Every line of js/, tests/, scripts/ that differs from the trial was read: all of them belong to the looks.
- tests/machine-attach.js is this branch's (one line for `bits`), tests/solid.test.js is the trial's.
## BUG-346, loose parts (looked at from close up, before and after)
- Forklift (same size, same marks, same outline; its .glb has no budget lists yet): housings behind the amber lamps, feet behind the red ones, a box under the three levers, feet under the two pedals, rails under the seat and a hinge to its back, and a foot under the beacon (js/forklift.js draws the beacon; it stood 6 cm over the roof, which no check of the file could see).
- Combine, mixer, helicopter: the finds were letters, flat on round tubes. look.py text(r=radius) bends them round the tube.
- Snowmobile: the rear axle reaches into its hubs.
- New find: LA's car carrier had PACIFIC AUTO inside the cab's skin and in the air behind it; now on the sleeper's side.
- Ultralight: NOT touched. fix/airplane-trailer2 d325f58d has already cured all of it (the same check finds 0 loose there; here 6 of 8 mm and more). When that branch is joined: take its ultralight.glb and ultralight.py, THIS branch's look.py (its copy is an old one), and in tests/vehicle-holds.test.js move `vehicles/ultralight` from the json to DONE.
- tests/vehicle-holds.test.js: nothing in the finished files, signs and letters too, stands 8 mm or more off what it belongs to; the beacon's foot. It fails on the old files.
