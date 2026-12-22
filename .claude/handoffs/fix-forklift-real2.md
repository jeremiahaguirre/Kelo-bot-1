Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/forklift-real2 (Forklift #2, 2026-12-22), started from trial/fortyfirst a4af4393

## Done
- Route planner (forkliftLeg): yields every 5 ms (flBreath). It held the picture at the start of a delivery: 2.1 s in one frame before fix/forklift-real, 72 ms now (both with timers on, which inflate it). Same search, same routes.
- Frame times, main d288ecc against the branch (JS ms; GL draws only counted, GPU time not measured; two whole games in one browser in turns, both orders; scripts/perf-forklift-ab.cjs): no view or trip is slower beyond the noise, High and Low. High, main first: hangar 17.3/17.3, road 26.9/27.0, north 15.3/15.8, trip 16.2/16.3, 17.2/16.9, 16.5/15.0. The other order had main slower by 13 to 44% (other work ran beside it). Low, main second: branch/main 16.4/17.2, 12.9/13.0, 11.9/12.1, trip 13.7/14.0, 14.4/14.2, 11.3/12.3. Low's road was +29% on the branch once in a disturbed run; repeated alone with the new mast 13.2/13.1, 293/296 draws. One launch proves nothing: up to 17% between launches of the same pair. The forklift's own functions: 0 ms median, 0.1 ms p95 a frame (scripts/perf-forklift-own.cjs). Only Low's standing road view was measured with the new mast.
- flUsedUp took the oldest pallet by age alone: a paid crate vanished, its goods still in workshop.kept. Now flGoodsLeft: only a crate whose goods are used up goes; else the delivery waits on the pad, and after three askings he unpacks it by hand (poCrateCarryByHand). Crate records carry `name`. flPalletsTrim keeps castings and named crates. The test fails on the old code.
- Two-stage mast 5b10df86 (forklift.py, forklift.glb, drawn model; userData.mastInner): FL_STAGE 1.77, FL_MAST_MAX 2.65, forks' top 4.12 u; 5.72 u tall raised, 6.74 u free on floor 2. Floor #7 told; its shelf not seen live.
- Live, once each, free will paused, every frame: north floor 3 (E5), the haul road, the big hangar's own forklift: 0 jumps over 20 cm, forks 0 cm into a load, 0 page errors. Loads against walls NOT measured frame by frame (planner's poses only).

- npm run test:affected at the head: 308 test files passed. Full gates, npm run smoke, the old save: not run on this branch.

## Next
1. BUG-180, not started in code. Surveyed with the planner (survey.js): no spot in the hangar takes a standing stack of empties; at x -10.5 to -11, z -3.5 to -4.5 (local) it blocks the row to flHangarPlace, and a sheet does not back out. Bay 1 itself is the airplane's way out and js/projects.js's assembly place. Two places left to try: the floor level under the wing's racking beside WELD_SPARES (js/weldcrane.js), or the dead west end of the forklift road (WORKSHOP_LAND.road, x 20.6 to about 30, z -33.6 to -25.9). Idea: a stack of N empties always stands there; a run takes the top one to bay 1 first, he loads it there, and an empty one is brought back (forkliftNorthDownPlan does it from a P/D). Code that makes or removes pallets now: flStagePallet, flWaitingPallet, flRetire (js/forklift.js); forkliftPartsSpots gives every plan its source.
2. Building goods on a pallet live (js/projects.js megaHaul): not run.
3. BUG-151 hand-over: forkliftCarryHeavy(obj, from, to, what) and one free place in the hangar for it. Place to propose to Item models #10: the west end of the forklift road, its pallet yard is at x -6.4 and west, z -45 and north (HEAVY_PALLETS). The road is 7.7 u wide, a 3.0 m stack taken from its long side 4.8 u. Not planned or agreed yet; no message sent to it.
4. The load against walls frame by frame in the live probe (jobs2.js has no wall check).
5. Merge origin/main, full gates once, send the sha.

## Commands (npm run build:site first)
- node scripts/perf-forklift-ab.cjs <siteA> <siteB> high|fast ; STILL=0 node scripts/perf-forklift-own.cjs _site high
- MODE=f3|own|haul PORT=89xx node .claude/handoffs/fix-ws-plasma-probes/look.cjs .claude/handoffs/fix-forklift-real-probes/jobs2.js <shots>
- C='[[x,z]]' node --test --test-reporter=spec .claude/handoffs/fix-forklift-real-probes/survey.js
- Blender: pip install --target D --python-version 3.12 --only-binary=:all: 'numpy<2'; PYTHONPATH=D blender -b --python-use-system-env --python tools/blender/vehicles/forklift.py
