Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #29 (2026-12-23), branch fix/solid-vehicles. BUG-233 trips cured; NOT READY yet: see Next
Holds main 54cfb98c, trial/sixtyfifth, fix/solid-world2 d3618eb (with trial/sixtysixth), af6da38 (solidArrival, agreed with Solid world #2). Code measured below: bf7ea659. No AI lines, no force-push, only this branch.
## Numbers (checker 3479c71ac8, same version and parts, one run each, table: .claude/handoffs/fix-solid-vehicles-numbers.txt)
- main 54cfb98c: 29 of 54 steps finished (v10's second visit not reached in 900 game s), vehicles 349.6 s in things, he 27.4 s. This branch: 42 of 54, 4.1 s, he 0.6 s. No step that main finishes is unfinished here.
- The 4.1 s: 2.0 s the grader sent into the hangar (20, -140; main fails it too), the rest thin slabs on the ground (0.06 to 0.14 high) and v10 0.9 s; not all looked at.
- Longer than main by more than 10 percent: bike to (-10, 6) 110 m against 74, mixer to (20, -30) 130 against 102, mixer v5b 331 against 296, pickup v5a to (21, 0) 123 against 107, tow 223 against 189 (quicker: 138 s against 152), tandem roller (its new place, confirmed), grader home 42 against 10. Main touches things on most of these. Dump truck by the pass 97 against 125.
- Unfinished on both: excavator over 67 u without a low-loader, paver, bike in drive2, wrecker to (30, -8), mixer v5b to (30, -8) (finishes in drive2, seeds 1, 2, 3, 7), boat trip, "home" of pickup, dump truck, bike.
- v10 returns [true] here and [true,true,true] on main: the oil job's steps moved to js/oilchange.js with fix/workshop-oil; the visit itself drives in and out.
## Done (causes)
- Kelo on foot: outline of truck and pickup stays till he is seated (maintTowRig seated); low-loader ramps are part of its outline; grass and flowers are not solid.
- Crawler near its place off the grid: js/manoeuvre.js manCrawl. Bike or crawler that backs off finishes that first (js/driving.js drvStep). Turning place only where it stands (drvFindPath `here`).
- Plans ask what the last check asks: other vehicles by 2 cm (MAN_VEH_FINE), each third and half way (manHalfway), near the start by depth (vsDeeper). A long vehicle is there when its nose is (vsStopped).
- Roll-up doors: vsLowEdge and opensForVehicles, opts.drawn in vsTry (as Forklift #7 and Solid moves #2 asked; both have the same change on their branches).
- Old saves: js/machinepark.js parkMoveOld, machineParkV 5. Start of a drive: vsReadyFrame, vsNearGrid in bits, plan begins a frame later.
- Tests new: machine-park, vehicle-solid-plan, drive-back-off. The updateMatrixWorld failures were cured in 12cf1b7.
## Next, in this order, then READY
1. Gates on a clean checkout of bf7ea659 (only notes and probes came after it): npm test 3409 of 3409; syntax, duplicate names, build:site, build:web and smoke run too, their result is in the report to the coordinator. Run them again only if code changes.
2. Frame time in turns with main on Low and High, nothing else running: the start of a drive (start.play) and driving. Last good measure (loaded machine, one run): pickup 56 to 41 ms, dump truck 55 to 34 ms, main 35 ms for the dump truck. After manHalfway NOT measured; a plan now asks about a third more poses.
3. Old save in the browser: a save made on main with heavy machines at x 54.2 to 79.8, z -161, loaded here: each clear, 0 page errors, nothing moves after the picture is there. Only the unit test ran.
4. Pictures: node .claude/handoffs/fix-solid-vehicles-probes/pics.cjs <site> <outdir> pump barrier barrierUp batch mast weigh park; the depot view stands inside a building, move its camera. None looked at. Not beside other browsers (the container restarted with five).
5. Coordinator asked: the pickup at the Workshop's corner (62, 2) and something at (32, 3.8) from Airplane #2's replay: not checked with that replay.
6. After READY, fix/driving-next3: BUG-128, 195, 212, 213, 20, 239, 251 (he moves 0.26 to 0.29 u in a frame climbing out of tow truck and dozer). New finding, on main too: canDriveThere (js/trips.js) judges the straight line home, so many vehicles are never driven home and stay in the road.
## Commands
- npm run build:site, copy _site; LOG=1 JOBS=1 MAX=600 GAME=900 SITE=<it> node scripts/solid-check.cjs v7 out.json (SEED=n for another run). At most three at a time. Two builds: sum.cjs (paths inside).
- ARG="$(node probes/arg.cjs v2b '{"name":"...","pose":[x,z,rotY],"trips":[[x,z]],"secs":60}')" node probes/probe.cjs <site> probes/poses.play 200: the planned poses, the plan's and the check's answer at each. Also tow, haul, bike, board, clear, start.
