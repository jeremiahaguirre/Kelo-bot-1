Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/farm-meadow (from fix/solid-la 4699e98, base trial/seventyeighth 0c28960b; trial/seventyninth is NOT in it: its road part made every frame slower and was taken back). Main measured at 54cfb98c.
## BUG-265, the farm on flat meadow (Jeremiah, 2026-12-23: "The whole farm should be on flat meadow", "And just make the current location of the farm flat")
A and B BUILT (new farms, farms already in the east); C (old farms on the mountain) WAITS for his word through the coordinator: move them, or dig the mountain flat.
- js/farmland.js: the plants' pad stays level up to x 304, so the level is the highest the lane reaches from there at 1 in 8 (farmTopLevel 1.3; the old 2.9 left a 1 m cliff across the lane), farmSiteY caps farms saved at 2.9, farmRampAt is the ramp, no swell, the bank ends at the shore. The survey refuses the west by the same 1 in 8. Gate swing past square, culvert 9 u, gravel 0.015 on the ground, in fine strips up the ramp.
- js/farmhaul.js: the rig stands on its axles; the gate waits for the trailer's tail. js/farm.js: farmStrayHome (a vehicle left on the meadow goes home before the land is worked), barn as wide as drawn. js/plantsite.js: the plant's barrier goes up for him on foot.
- On the meadow in saves without a farm: own builds, plantings, digs end at x 86 (WORLD_MAX_X; read in the code), no snow turn-back past x 146 (snowOffHomeMap), siteMeadowTreeSpots keeps off the site; only vehicles can stand there.
- C ready, nothing calls it: farmWestToEast({ x, z, rotY, face }) in js/farmland.js, tested. Saves: node farm-saves.cjs <main _site> <out> (none, easthalf, east, westsurvey, westhalf, west, westhe, westtrip), then node farm-load.cjs <new _site> <out>. Not looked at: the west site's buildings are turned by 180 degrees, not mirrored (js/farm.js:492), so a thing beside a door may land in a wall.
- Numbers: farm year and farm work (8 parts) main / branch 117.4 / 0.5 s (the 0.5 cured after), steps 114 / 115 of 118; m7a, m7c 45 and 126 / 0 s; combine, forklift in and out 0 touches; frame time at the finished east farm +2.5 % High, +2.5 % Low (both orders averaged, +/- about 1).
- Commands: farm-shots.cjs (pictures), perf-same-farm.cjs, lane-drive, stray, new-farm .play.js with dbg.cjs.
- Open, not ours: the dark seam at the valley's east edge x 680 and the pickup that circles a spot behind it off the road map (both on main too; reported).
## After it
5. yardWalk (scripts/solid-parts-out.cjs) sets him down in door frames of the yard's halls (48.6,-112; 92.3,-114): 5.3 of the 8.8 s at home. 6. Last touches: orchard post 376.8,-220 (7.5 cm), barn corners 415,-94.5 and 385,-98/-107, station steps 121.7,-28, coaster ramp (5 cm).
## Done, main / branch, one checker version each time
- LA, 50 parts (64c809f): finished 99 / 99 of 101, he 172.6 / 5.0 s in things, people standing 3253 / 0 s. Farm, yard, quarry, built, boarding, winter, 53 parts: finished 600 of 618 / 618 of 637, he 146.6 / 8.8 s.
- e17f11b, 10 parts (hauler west, boarding, farm chores, winter day, pier, one LA walk): he 79.2 / 1.3 s, vehicles 186.2 / 8.8 s, all of the 8.8 in m7b; 0 page errors. m7b: main delivers 2, here 0.
- Pier: floors under his feet, out of the gondola by its opening, round the wheel: 0 s there. BUG-264: 26 of 26 ways by the east gate. The scooter's dock: cured by Driving.
- BUG-257: herd out 228 s, in 215 s; main gives up after 312 s, WITHOUT a calf in the herd too. The calf's pace (test) is one cause; what else held main's herd is not isolated.
- Frame time against trial/seventythird, High: LA about +1 % (order swapped; +2.3 % as second build, +0.3 % as first), town -0.6 %. Low, LA: -2.4 %, one run. Medium not measured.
- Gates on 34b52e4, clean checkout: 3494 of 3494, both builds, smoke, old saves at home and in LA. On trial/seventyninth the coordinator runs them. Three farm stops inside the barn and the shed taken out of the checker; the kelo-cab wait on a still clock (162 of 162).
## Commands (.claude/handoffs/fix-solid-la/)
- One spot: node dbg.cjs <_site> <play.js> [la|east|west] (names step, wait, F, site, X are taken)
- Main and branch: S=<scratch> bash both.sh <tag> <list, a part a line> <site> 4; cmp.cjs <main> <branch>; places.cjs <folder>. A run stopped half way leaves cut-off json files: delete them.
- Frame time with LA: perf-same-la.cjs beside the scripts of fix/solid-world2; four browsers at most, draws alike, order swapped
