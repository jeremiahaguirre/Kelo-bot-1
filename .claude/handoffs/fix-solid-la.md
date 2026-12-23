Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/solid-la (Solid LA and farm #3). In it: trial/seventythird 09ea754d. Main measured at 54cfb98c.

Done (code 34b52e4)
- Merged sixtyeighth, seventyfirst, seventythird. js/solid.js: theirs, with our living bodies, ways round (solidWay), solidPutIn (in place of solid.loose) and solidOwn (indoorTrip.into and its userData.solidWith).
- BUG-257: a calf keeps up with the herd on the way (js/farm2view.js). With a calf main gives up after 312 s, here out 229 s, in 216 s. The checker's farm chores run under farm2Locked, as in the game.
- BUG-264: 26 of 26 ways in and out by the east gate, 13 starting places, with farmGo (east-gate.play.js). Raw waitForArrival ends at the gate: do not measure with it.
- Pier: floors under his feet on the carousel and the wheel's platform (he waded 0.4 u deep), out of the gondola by its opening, clear of its bar, round the wheel to the pier's end. 0 touches there.
- The e-scooter's dock: cured by Driving, 0 vehicle seconds in the winter day.

Measured, main / branch, one checker version each time
- LA, 50 parts (64c809f, before the pier): finished 99 / 99 of 101, he 172.6 / 5.0 s, people standing 3253 / 0 s.
- Farm, yard, quarry, built, boarding, winter, 53 parts (64c809f): finished 600 of 618 / 618 of 637, he 146.6 / 8.8 s (5.3 of them: the checker sets him down in a door frame of the yard's halls before the first step), vehicles 0.6 / 1.0 s.
- "Feed the cattle" ended early once on 64c809f; on the merged build it finishes, 299 s, main 305 s. Cause of the miss not isolated.
- Frame time against trial/seventythird, High: LA about +1 % (6 runs as second build +2.3 % on average, 2 runs as first +0.3 %: the build loaded second always looks slower, so swap them), town -0.6 %. Low, LA: -2.4 %, one run. Medium not measured. Four browsers at most; look that the draws are alike.

Next, in order (coordinator)
1. BUG-265, asked of the coordinator (Jeremiah decides), nothing built: .claude/tasks.md has the figures. Proposal: a) the east level lowered until its lane can climb (about 2.1, not 2.9), so new farms go to the meadows; b) the west lane graded over its whole length (z window in farmLandAt, js/farmland.js), or a longer one with bends; c) m7b at the surveyed level (done, scripts/solid-parts-moves.cjs).
2. The checker's start spots in the yard halls' door frames (yardWalk, roomAt in scripts/solid-parts-out.cjs).
3. The last small ones: orchard post 376.8,-220 (7.5 cm), barn corners 415,-94.5 and 385,-98/-107 (5 cm), station steps 121.7,-28 and the coaster's ramp (5 cm).

Open
- tests/kelo-cab.test.js "the vehicle waits, still, while he climbs in" has 1 ms of room on the real clock and fails now and then on a busy machine (not ours).
- The game's own view in the LA lift looks at the shut doors from outside the car (lift-shots.cjs).

Commands (.claude/handoffs/fix-solid-la/)
- One spot, a few lines of play: node dbg.cjs <_site> <play.js> [la|east|west]
- Main and branch, every part, 4 at once: S=<scratch> bash both.sh <tag> <list, one part a line> <site> 4; then cmp.cjs <main> <branch>, places.cjs <folder> for the largest places
- Frame time with LA: perf-same-la.cjs, copied beside the scripts of fix/solid-world2
