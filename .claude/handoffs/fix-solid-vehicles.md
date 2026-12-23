Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Part A by Driving #31 (2026-12-23), code head 4144a5a4: READY for the update
- E on main 54cfb98c and here, checker e7d53fbd18, one run each: main 32 of 54, here 44; no trip main finishes is lost. In things: vehicles 327.9 s > 3.7 s, he 27.4 s > 7.4 s, 0 page errors. Not finished, on main neither: v5b mixer to (30,-8), v1b dump home, v1a pickup home, v2b wrecker to (30,-8), v4b paver twice, v4d bike home, drive2 excavator twice and bike to (-20,6).
- The bar at (39.3, 0.15, 0.24): the apron's edge beam, driven over is right. Four-wheelers leaned INTO turns by up to 11 degrees, wheels and all: now out of it, 1 degree at most (js/motion.js `most`, tests/vehicle-lean.test.js).
- Mixer on High: longest frame setting off 73, 89, 74 ms (main 84 in one run); one of 97 to 111 ms in mid drive (a turn planned while rolling) is gone (js/manoeuvre.js manStart over three frames, js/rigplan.js rigFit asks only machines within reach), longest there 75 and 79 (main 67).
- BUG-277: main cuts that corner too, longer (7.9 s with a wheel off the road there, here 5.3 s): after the update. The scene's goal (72, -100) lies on the verge; with (90, -103.5) the same.
- Clips uncut at true speed (probes/clip.cjs with "all": true; a step is 133 ms, so 7.5 pictures a second; the old ones ran a third too fast). Longest stand on the way 0.7 s, 3.2 s before setting off (main 3.1). In clip-meet he comes up behind the grader, backs 4 u and goes round: 8 s (27 to 35 s). Why he does not go round at once: not looked at.
- Frame time, code head a3ac93f (dump truck, Low, profile, ms a frame, main > here): keloLocomote 1.08 > 1.10 (before 1.0 > 1.6), vsAheadCap 0.27 > 0.20 before the box test (vsBoxClear), after it below what the list showed (under 0.10); vsMapFrame NOT less, 0.20 to 0.24: about nine tiles are made anew in a drive because things there changed, the rest is looking. Two trials that cost a trip or gave nothing: skipping what was clear without air all round (bike to (-10, 6) lost), the tile's sign in whole numbers (kept, changed nothing here). Whole frame, main/here/here/main: Low +3.3 and +3.7 % (copies of one build 2 to 5 % apart), High -2.9 and +1.2 %. Standing it is +4.4 % on Low too: not the driving.
- Proof: E on aff3457 44 of 54, 0 lost; on a3ac93f v2a, v5b, v1b, v4a, v4d, v1a, v3b the same ends; 8 of 8 scene trips on aff3457, 0.0 s in things; vsPoseHits the same in 30,000 poses.
- BUG-289: the e-scooter from its dock was held at the Workshop's corner (20.9, -7.1) in 6 of 10 different rides: the straight line of its way passed the corner by 6 cm. Cured (js/driving.js drvFindPathSteps `air`, only machines under 4 u long: 0.3 u of air round the body, else 0.15, else as before): 10 rides out and 10 home, no stop. SEED changes nothing in scene.cjs: vary the places, and keep its battery at 100 (two rides there and back empty it, then it stays at the dock).
- An empty body (measured before anything was drawn) is measured again (vsBoxes): from Solid LA and farm #5, the grain truck.
- E on trial 83 joined and these two: 44 of 54, none lost.
- Next: BUG-277, that backing, then B: BUG-266, 267, 263, then fix/driving-next3.
# Handoff: Driving #30 (2026-12-23), branch fix/solid-vehicles, code head 0e951b00. READY but for the frame-time verdict (below)
Holds trial/seventyeighth and all of #29's work. No AI lines, no force-push, only this branch. Main compared with: 54cfb98c.
## State
- E, checker b4eac06880, one run on 8293e08f: 44 of 54 trips finished, vehicles 3.9 s in things, he 7.6 s (7.3 of it the boat trip, which now goes to its end), 0 page errors. #29 on an older checker: 42 of 54, 4.1 s. After it only machinepark.js (old saves) and plantsite.js (weighbridge) changed; v2a run again on them: the same. Main was NOT run on this checker.
- Jeremiah's scenes (.claude/handoffs/fix-solid-vehicles-scenes: strips and clip-meet.mp4, clip-lane.mp4): 8 of 8 trips, 0.0 s in things, least gap 14 cm; main in the same scenes 78.6 s in things. The clips leave out the moments he stands. Only Kelo drives, so two moving at once cannot be played.
- Old save (scripts/live-old-save-park.cjs, one run): 0 u moved after the first picture, all clear, nothing lost, 0 page errors.
- Pictures looked at: depot, pump, barrier down and up, batch plant, mast, weighbridge, park.
- Frame time while driving is measured by Performance #9 on 8293e08f (limit +3 % of the whole frame, High and Low). Mine before the last cures (4d31abf, 3 browsers each): Low -0.6 % (hardly any of the dump truck), High +4.5 %. Theirs before the cures: dump truck Low +3.8 and +9.9 %. Longest frame at setting off, High, 4d31abf: pickup 147/126/105 (main 146/126/121), dump 134/133/119 (109/155/102), mixer 117/199/105 (112/102/91): about main's, not under it.
## Done by #30 (causes)
- The map of what is drawn (vsMapFrame) went round the land in every frame for good, 0.5 ms: rests when whole and nothing drives. Driving: near and on the way first. vsBoxes compared its parts as text; what stands round him is kept up to 5 steps (vsAroundDrive); the grid of distances is asked first (vsPoseClear).
- Setting off: the first search for the way in slices while he stands (js/driving.js drvAskAhead, drvFindPathSteps; js/motion.js stands meanwhile). A cab is built as he walks up (js/cabs.js).
- He stops with air before another vehicle (VS_NOSE 0.5 u), and that counts as there (vsStopped).
- BUG-272: manHalfway for short vehicles too; tests/plan-and-check-agree.test.js. Forklift #8 plays the lighthouse on both cures.
- Old saves moved from a timer, 8 s late on a busy start: now right behind loadPersistentBrainState.
- pathSnowLook every 8th frame while he rides (js/scene.js).
- F: the longer ways of #29's list: bike to (-10, 6) is short again; grader home cannot be compared (main never got to the place before it); mixer to (20, -30) about 130 m against 102, main touches things there; not looked at in pictures.
## Next
1. Performance #9's verdict; over 3 %: their profile, cure by the same result for less work.
2. The bar at (39.3, 0.15, 0.24), 19.4 x 0.3 x 0.3 at the hangar: the pickup's wheel is over it 0.2 to 0.3 s (drive1, v5a). A kerb (tell the checker) or to be gone round? Not looked at.
3. BUG-266 (4WD tractor 7.15 u wide fits no bay of the garage hall), BUG-267 (low-loader's telescope, js/lowloader.js; excavator's boom swing, js/earthworks.js excavatorCycle: do not ask the last check), BUG-263 (canDriveThere, js/trips.js, judges the straight line home; idea: a flood over drvTerrainWide and the listed things from where it stands to its bay, the excavator's reach kept).
4. fix/driving-next3: BUG-128, 195, 212, 213, 20, 239, 251.
## Commands
- Scenes: ARG='{"put":[[name,x,z,rotY]],"trips":[[name,[x,z]]]}' node .claude/handoffs/fix-solid-vehicles-probes/scene.cjs <site> <out prefix> <every ms> <longest s> [ox,oy,oz]; CLIP=from,to for pictures only then. scenes.sh there plays all four.
- Frame time: node scripts/perf-drive.cjs <main>,<mine>,<mine>,<main> high|fast pickup,dump,mixer (PROF=1 by function; one pair swings by 10 %). Nothing else may run.
- E: LOG=1 JOBS=3 MAX=600 GAME=900 SITE=<site> node scripts/solid-check.cjs v7,v10,v9,v5b,v2a,v2b,v5a,v6,v8,v1a,v1b,v3a,v3b,v3c,v4a,v4b,v4c,v4d,drive1,drive2 out.json (about 14 min).
