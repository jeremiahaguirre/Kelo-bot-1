Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze2 (Performance #4, 2026-12-22), main 67190409 merged in (4572ab32)
Freezes WHILE PLAYING, second set. Headless, software drawing, High, 1280x720, drawing skipped (JS and shader time): a real graphics card and Windows are NOT measured.
## Game frames over 100 ms, count (worst); frames the probe itself causes left out
| | before (play-freeze + driving-next2) | after |
|---|---|---|
| 10 min of free will | 3 (150) | 0 of 32698 frames, on the final build |
| First weld (MIG) | 0, but the job was cut off early | 0, seen as far as "Tacking and MIG welding"; not to the end of the job |
| First 3D print | 10 (1267) | 0, whole job |
| Vehicle trip | 2 (117) | 0 |
| Basements | 4 (133) | 0 during the visits in the last run, 1 (117, camera rays) the run before; main 0 |
| Train to LA: walk to the station | main 8 (167) | 6 (217) |
| Train: tunnel, behind the black | main 14 (300) | 7 (267) |
| LA unlocked (once a save) | main 2 (350) | 2 (233) |
| 8 lamps more at once (scripts/live-lamps.cjs) | 1033 to 1467 | 117 to 150 |
LA there and back on Low (la-entry-probe): longest block arriving 850 -> 331 ms.
## Average / worst frame ms, two runs each (scripts/perf-areas.cjs, JS only, runs differ by up to a third): no clear difference
| | main | new |
|---|---|---|
| Low town, Workshop, LA | 17/126 17/30, 53/77 55/70, 70/244 76/134 | 16/27 18/117, 57/79 53/74, 77/200 74/150 |
| Medium | 19/38 16/27, 56/120 48/74, 76/138 62/105 | 18/84 16/36, 45/78 45/78, 61/133 70/129 |
| High | 16/77 20/122, 45/67 50/93, 66/136 80/197 | 20/31 18/30, 53/85 52/75, 72/177 66/132 |
## Done
1. js/manoeuvre.js: the turn planner's preparation runs over frames; asking frame 42-48 -> 4-6 ms. 147 random turns with the final version, 0 differ (scripts/live-plan-same.cjs). Now Driving #23's file (BUG-124, distance map stops at 25 u).
2. js/basements.js: the cut's soil faces made ahead, each height asked for once; same faces (tests/basement-trench.test.js).
3. js/scene.js pathCellsOf: an obstacle's blocked cells kept while it stands still, 5.3 -> 0.3 ms a search; 120 grids, 0 differ.
4. js/shaderwarm.js: every lit shader counts the lamps. More lamps than ever: shaders first, over frames, then the lamps (held lamps answer no to layers.test; at most 12 s). Home and LA each hold their own count (home's stand-ins were never seen by LA's camera). New shaders are kept 60 s: deleting one made the driver finish all others, 0.7 to 5.7 s. Pictures: 0 values differ with the clock stopped.
5. js/roads.js roadWithin: roads laid anew without measuring far ones (324 -> 76 ms). js/latrip.js: the train's shaders asked for as the driver keeps up (at most 20 s).
## Gates
npm test on 4572ab32: 2802, 2801 pass, 1 fail: tests/fuel-depot.test.js copies single functions out of js/scene.js and lacked two new helpers; only that test changed, passes 14/14, the whole suite not run again. Syntax, no duplicate names, both builds, smoke 148 models / 0 errors, a save from main loads with 0 errors. Weld, print, trip, basement and train runs were made on builds up to five commits earlier.
## Open
- The extra lamps come on late, after about 4 s here with software shaders; not measured on a graphics card.
- LA unlocked: six bridge pictures sent in one frame, 136 ms (software). Walk to the station still up to 217 ms.
- fix/floors: `photo` in js/floors.js must do shaderWarmPictures.seen.delete(mat) (read in the code, not measured).
## Commands (nothing else running)
PLAY_SET=print|jobs|trip|train|basement SETTLE_MS=15000 ONLY=play PLAY_SCRIPT=scripts/play-events.js node scripts/perf-probe.cjs _site <out> 290000 high   ("did:" in log.txt says whether each step ran; LAMPS says when the lamp count grew)
node scripts/live-lamps.cjs _site 8 high ; node scripts/live-plan-same.cjs _site origin/main 60 5
