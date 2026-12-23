Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/solid-world3 (Solid world #5, 2026-12-23), merged with trial/eightythird 5e533c59
Joined by the coordinator so far: up to 8060441. Reported READY since: e54145e (BUG-298, 301). New after it: the door leaf (last commit before the merge).

Done, measured (cm: 1 u = 62.5 cm)
- BUG-280, the look: the old fold put his forearm 3 to 12 cm into his chest on 29 of 30 skins. New pose KELO_FOLD, elbow drawn back on the way (KELO_FOLD_BACK), broad skins further out (KELO_FOLD_SKIN; new broad skin: measure with scripts/arm-body.cjs). Folded at most 1.8 cm on all 30. Workshop floor 1: 77 to 67 of 3785 frames with a hand in a thing. Seen from the follow camera on 4 skins (shop) and Classic (north stairs, cafe, town, house).
- Out of bed he faces the room (wakeBed, js/kelo-clips.js); fix/bed-up did it too, the coordinator joined both.
- BUG-268: the held foot was let go in one frame as a turn ran into a walk (js/kelo-ik.js F.rel): biggest foot move 34.9 to 18.9 walking, 22.5 to 17.3 stopping (arm-jumps.cjs units).
- Walks: beyond the north yard's fence (pathGridEdge). "map weld" is covered by drawn things; the weld stand itself is reached.
- Boat trip: he gave up at the shore in the new game (keloAtVehicle, boats); out over the shallower side, winches from further off (js/trips.js tripWinchSide). He 7.3 to 0.0 s, main 21.3. The boat still slides through the pickup, 1.7 s: the trailer stands turned at the launch, told the coordinator for Driving #31.
- BUG-298, 301: the railway's bank is his floor (js/railway.js railFloorAt). Checker part "railway", LA=1.
- Door leaf: the staff door stays shut when he only walks past (wsDoorPassedBy); an open leaf is known to his planner after 0.12 s. town2 arms 0.7 to 0.1 s, built3 0.8 to 0.4 s (starts right beside the door). shop1 all 15 stops, 0.1 s.
- Checker 410a7ab1e8: ripples on the lake out, arms on a line of their own ("ARMS"), LA=1. Body and vehicle totals as in 2de756990d.

Orders of the coordinator, 2026-12-23 08:34 UTC, NOT begun; they come before the list below and decide the update
A. The count with LA=1 (checker 410a7ab1e8), live main 58f2e90c against the trial with e54145e: town1 to 4, yard1 to 4, north, quarry, built1 to 3, railway, and rides of the scooter and the bike over the crossing (no such part yet). Every line where the trial is worse or does not arrive is cured first; a short table to the coordinator.
B. The pockets at the aggregate plant, (196,-83), (196,-68), (142,-16), (134,-12): a free start in each and one walk home: does he get out?
C. Once live: the first walk over the platform to the train, and home from it.
D. A new clip for Jeremiah, 6 to 8 s, closer, the same walk at the same moment, his hand through the bench live and not in the new (the 18 s clip shows neither: judged too far off and not in step).
Also asked at 07:50, not run: Play check's replay (play-check.cjs --hour 9 --day 200 --seed 5 --game 90, laExpansion on), and the Forklift over the crossings.
Performance #9 changes solidFrame and solidScanFrame while he rides, a commit of its own; leave those two to it.

Next, in order
1. Stairs: shop23 2.8 s (x 46.15, the wall beside the flight, 6.9 cm; z -0.05, 5.4 up) and north12 0.7 s (5 cm at the flights x 24.98 and 26.92). Hands there too: shop23 had 15.1 s of 557 with a hand in a thing on 584c420; look at KELO fold on stairs first.
2. Arms on the way into the fold: Twirl 6.3 cm (her skirt), Marshmallow 4.5, Explorer 3.5; plain swinging arms go 9 to 14 cm into those three (tell Skins).
3. solidFrame 0.24 to 0.31 ms a frame while he drives (Performance #9 may propose). Hands at the annealer after stepping back 11 cm (limit 20).
4. far-walls.js for a save with farm, quarry and his own buildings.
Unverified: frame time of this branch, an old save, the full gates, play-check.cjs replays with LA on, the house and town on other skins than Classic.

Commands: scripts/solid-film.cjs <site> <out> <part> follow <ms> <from> <to> (SKIN=<id>, FOLDS=1 only while an arm is folded, WIDTH=960); arm-body.cjs <site> [skins]; in fix-solid-world3/: probe.cjs <site> <play.js> (GAME=s, SEED) runs a play on the checker's clock: rail.js, boat2.js, door.js, foot.js, far-walls.js (put const LA = 1; first).
Traps: far-walls and anything that asks the index: wait three rounds (solid.pass) after a thing was built. Exit 1 of solid-check.cjs only means touches.
Clip for Jeremiah: fix-solid-world3/arms-live-left-new-right.mp4 (before the last foot cure).
