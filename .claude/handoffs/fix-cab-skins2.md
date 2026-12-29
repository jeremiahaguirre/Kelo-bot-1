# Cab skins #5 (BUG-666, BUG-667), branch fix/cab-skins2 from fix/cab-skins 3d6bde83e. Not live, no PR.
## BUG-666: on and off on the side his steps are on
- Measured, Classic forced to the other side: 19 of the 20 cabs 14 to 27 cm (trunk or legs), not the helicopter. In play on the old code: 41 jobs, 172 in, 168 out, 1 wrong (excavator on the low-loader's deck, every time that round is played).
- js/boarding.js chose the place without looking where the steps are (it is loaded after js/kelo-cab.js, whose own turning to the steps' side it undoes). js/ownside.js, last in line: a place on his own side (the door's own stand, beside the door, up to 1.2 u along); only then the other side.
- Shut in as he is about to get out: `ownSideRoll`, straight on or back, 6 u at most, over ground the machine has room on (the ground, the town and what is drawn by the planner's squares, what is in the lists by its own outline), only on with something behind it. Called at the end of driveVehicleRun (not when he stays in his seat), by farmUnboard, wnPark, gradeGetOff.
- A door he works by hand has one place to stand (KELO_DOORS way[0]); from further along it opens and shuts by itself, 20 cm through his legs: so then it rolls as well.
- js/lowloader.js: into a machine on the deck on ITS steps' side (loaded backwards they are on the rig's other side).
- Not done: choosing the stop beforehand. Left: getting IN where the machine is shut in and no place along it is free.
- Test: tests/own-side.test.js.
## BUG-667
- THE NUMBERS WAVERED BECAUSE HE LOOKED ABOUT AT RANDOM while he climbed in (js/animations.js: the idle looks also run while riding, half a radian aside): the same bow gave 0 or 15 cm. At rest while he climbs (vehClimb): the same bow gives the same number to about 1 cm. Every bow kept before was found on that noise.
- All 18 cabs, 30 skins on the final tables (all.sh, 13 min; tests/cab-skins.json; Aegis at 8 cabs measured once more after its step): 3 ways over 10 cm, 27 before. Mean in 2.1, out 1.7.
- LEFT, two searches each: combine Spark in 12.6, Nebula in 10.8; dozer Nebula in 11.5 (live 39, 27, 33). Worse than live and over 6: grader Spark out 6.4, Okanagan Pine in 8, Aurora in 8.7; big tractor Nebula in 6.9, Okanagan Pine in 6.9 (live 0 to 5.3: there was no door worked by hand there). Paver Solar Flare in is 2 to 14 from run to run: the wheel's rim grazes his rays for some frames, whatever the bow or the lean.
- SOFT=4 of cs.cjs: every frame, and with 4 cm more head as well, so that a tip that just misses an edge counts. KEEP=1: the cab is not built anew for each try (the paver and the excavator need it).
- The first `in` key and the last `out` key hold while he is at the door (u 0 and 1). KELO_DOOR_OFF: the door shut, everyone steps 0.35 u clear before he turns to go; KELO_DOOR_FAR: further, and also where he comes to it (antlers, plume, two wide hats).
- Paver: the wheel swings over when he already sits (u 1), no bow reaches that: KELO_CAB_FOLD.paver.lean.
- The container's clock stands still between turns, and `sleep` is not real time: wait on a process (tail --pid).
## Tools (.claude/handoffs/fix-cab-skins2/; the paths in them name a scratchpad)
wall.js/.sh: a wall beside his door as he gets out. probe-full.js + site.sh: a copy of the site that logs which side, for all-jobs.cjs --skin; sum.cjs reads it. spot.cjs: he gets out at a given place. cs.cjs: cab-skins.cjs with SOFT and several pages in one browser. own2.cjs: the search, in and out judged apart (own.cjs put <dir> writes the winners). list.cjs: what is over 10 or worse than live. all.sh: everything. when.cjs: at what moment.
roll.cjs: he gets out at real places where his side is shut in, and in again.
## Checks (code of commit "The roll: each thing by its own outline", joined with trial/update4c 6296e19)
- Affected tests --base 6296e19: 303 of 303 files; bundle-load and guard-names 6 of 6; own-side 6 of 6. Smoke 0 page errors; build:site, build:web good.
- Live's saves (main dea2baa: plain, in LA, farm whole and half, quarry, 30 skins): all load, nothing lost, 0 page errors.
- Played with LA, Classic, beside trial/update4c: 11 jobs (forklift, helicopter, pickup, oil at the truck, field plough, grain truck, paver, bulldozer, grader, mixer, tow truck) end true on both, as far off the bay as before, no vehicle touches; on the code just before the last change of js/ownside.js. On the last code: grain truck and low-loader rounds true on both; excavator home false on both; returnVehicleHome false on both.
- Without LA the excavator round is true, 903 s, 0 wrong sides (1 before; before the last change of js/ownside.js).
- The roll at real places (20 where the machine began clear; pickup, dump truck, tow truck, bulldozer): 17 rolled, 0.4 to 6 u, 16 touch nothing; 3 have no way and he takes the other side; in again 20 of 20.
- Frame time not measured.
## New finds, no number
- Two thin lamp posts by the post office, (17.4, -2.2) and (17.4, 3.9), are in no list of obstacles and js/vehiclesolid.js calls the place free: a vehicle goes over them.
- The oil change at the truck: he stands 8 to 12 cm in something nameless at (74.8,-119.5), on trial/update4c too.
