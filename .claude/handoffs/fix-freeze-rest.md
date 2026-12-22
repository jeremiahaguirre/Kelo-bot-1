Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/freeze-rest (Performance render #2). origin/main da29600a merged in. Headless, software GL, JS time only: a real graphics card and Windows are NOT measured.

Done:
1. Driving grid (js/driving.js drvTerrain, drvGround*, 5ba8a0ab): one height a cell is kept (was five asked a cell) and a ground change works out only the cells under it. Everything that shapes the ground is listed in drvGroundParts with its box and a signature: ADD ANY NEW GROUND INPUT THERE, or the grid stays stale round it. After an edit: 397 ms median (whole rebuild) -> 2.7, worst 10.7. First build and the road grid: 2 ms a frame, ahead of the first drive.
2. Route searches (js/scene.js segmentTouches, segmentClear, pathLegSearch): an obstacle is only asked where the leg comes near it. Worst 518 -> 80 ms, median 7 -> 5.2 over 400 random routes. Same routes as main, point for point.
3. Load (js/shaderwarm.js shaderWarmHold/Start/Link, js/scene.js fadeInWorldWhenReady, 0587a8dd): shaders were made once with the lamps off and again on the first frames, after the fade-in. Now the first frames run undrawn, shaders are made once as they will be drawn, and the fade waits for an even pace. Longest frame after the world appears, High, against main: 600/567 -> 217/183 ms (about 140 of it outside the game's code in this browser). COST: the world appears about 0.9 s later (3.0 -> 3.9 s here). At most 6 s of holding back.
4. Turn planning (js/manoeuvre.js manPose, 29b0330e): one 12 ms slice a frame, not one per owed step (4 frames of 117-133 ms in a drive session, none after).

10 minutes of his own play (before the merge of main, High): 0 frames over 100 ms from the game's code. 13 busy minutes on the merged build (Workshop floors 1 and 2, drives, earth moved, a gravel road, a shed's first part): 0. The 34-35 frames of 100-200 ms listed are the probe stopping its profiler each minute (game work in them at most 23 ms).

Gates on the merge with da29600a: npm test 2106 (2098 pass, 0 fail, 8 skipped), syntax, no duplicate names, build:site, build:web, smoke 142 models / 0 errors / 0 4xx, old save from main loads (vehicle, edit, LA kept). Pictures with shaders prepared ahead against made on first draw: 0 of 256,000 px differ (High, town and Workshop, day and night).

Open findings:
- In the busy session's second round the pickup's drive ran out of time and the next one failed (drvLog: turn-gave-up seen earlier at (12,-23), "right next to Town bypass"). Not looked into, and not compared with main: Driving's.
- LA was not in these sessions (LA #1).
- shaders in the background (KHR_parallel_shader_compile) can't be measured here.
Next: Jeremiah's PC: F8, load, a drive and a road job on High, Copy, send.

Commands (npm ci; npm run build:site first; nothing else running):
- node scripts/live-drive-grid.cjs _site origin/main 60 200 <seed>   (use a ref from before this branch once it is merged)
- ONLY=load node scripts/perf-probe.cjs _site <out> 0 high   (LOAD_MS=12000 for a short one)
- ONLY=play node scripts/perf-probe.cjs _site <out> 600000 high   (PLAY_SCRIPT=scripts/perf-busy-session.js for the busy session; play.json longFrames, probe:true = the probe's own)
Older notes: .claude/handoffs/fix-perf-render.md.
