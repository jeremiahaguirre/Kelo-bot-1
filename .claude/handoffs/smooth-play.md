# Smooth play #1 (2026-12-29), branch fix/smooth-play (from fix/every-job3 7b089d6c9, fix/cab-skins3 ad1ac1e merged in). For update 4, NOT live, NOT READY. No PR, no AI lines
Job: no frame with over 30 ms of script in ordinary play, none worse than live, no visible loss. Steps: 1 list DONE, 2 cures PARTLY, 3 frame times NOT BEGUN, 4 BUG-677 NOT BEGUN, 5 closing NOT DONE.

## 1. The list: frames with over 30 ms of script
`node scripts/hitches.cjs --sites <name>=<site>[,..] --scene town|farm|haul|walks|la|life --min 21 --out <dir>` (seed 7, High, drawing left out, 4 to 5 min for 21 min of play; nothing beside it). One run each. "Before" is this branch without cures, "after" is commit 01709a0.
| scene | live | before | after | longest: live / before / after |
|---|---|---|---|---|
| town, 1275 s | 163 | 160 | 108 | 1073 / 1089 / 191 ms |
| farm, 1275 s | 514 | 421 | 190 | after: one frame over 100 |
| hauling, 1275 s | 686 | 206 | 83 | 1863 / 7706 / 208 |
| walks (every-job/walks.js) | 387 in 436 s | 334 in 246 s | 52 in 221 s | after: none over 100 |
| LA day with the train, 1575 s | 137 | 146 | not run | |
The plays are not the same frame by frame: on live the excavator's and the low-loader's rounds and two walks fail, so live's hauling and walks are other play. On ours the excavator's round was still at it when the time was up. `life` (his own choices) was never run.

## 2. Cured (all: same result, a few ms a frame)
1. A way on foot (js/scene.js pathLater, pathSoon, pathGridSteps, nextPathDirection; js/farmland.js farmGridSteps; js/motion.js): findPath asked by his own steps goes on 6 ms a frame. A search not done yet throws PATH_LATER, the question is asked again next frame with the done searches at hand (as DRV_LATER in js/driving.js). Same goal, things moved: he walks on by the old way; new goal: he brakes and stands. After 2.5 s the rest at once. Everybody else gets findPath at once, as before; at the wheel nothing changed. The lake's depths are worked out ahead (footLakeFrame).
2. The grass round the camera (js/scatter.js scatGrassLay, 2 ms a frame, shown when whole; js/realism.js grassNearAt by squares). At once only for the first patch and a cut to another place.
3. The low-loader's place to load (js/lowloader.js: obstacleSquares, a frame between places, finer slices in articWayJob; llDropsSteps).
4. Ways inside the garage hall, north building, to a piece on a bench, additive's doors: wsRouteInside over frames.
Proof: `node scripts/same-ways.cjs _site <other site> 200 ['' or farm]`: 200 town and valley ways and 120 farm ways, 0 differ at once against over frames and against "before"; 12 patches of grass in each of the two games tuft for tuft the same (few tufts on them, up to 93: a weak check). Trap: compare only with the same number of obstacles (it now waits till that stands still).
5. After 01709a0, NOT measured: js/machines.js renderWorkshopBrain looks each supply up once, js/shopmaker.js cheap test first; js/skills.js skillCandidates(only) (a 70 ms trip plan at the end of every drive); js/perf.js perfMayBuild: one new model a frame for Workshop and Storehouse together.

## What is left (after 01709a0)
- exploreArm (js/explore.js), 15 to 35 ms when he comes to a new place: rays against every mesh near. Idea: throw out by its ball before three.js's raycast. exploreRoofScan 17 to 27 and exploreRoofChanged 22 ms now and then.
- One model built: 30 to 80 ms (wsBuildModel: machineLook, surfaceUVs; buildItemModel3D: softSheetGeometry). Cannot be cut by the queue any more.
- fcamFadeStart: renderer.compileAsync walks the scene, traverseVisible 20 to 28 ms: js/followcam.js, Camera #12's.
- takeTrip / planTrip 208 ms as a trip begins (tripIndoors 39, tripGridNow 30, llUnloadRoom).
- farmToolRouteBy, farmGuide, farmPathClear 30 to 50 ms, farmShedWay once 31; drvSpotBlocked up to 57, articWholeWay's findPath 83 (Driving's file for the first).
- interiorShow (mergeStaticMeshes) up to 101, houseMirrorFrame up to 103 the first time, shader links 40 to 88 (graphics calls), garbage 40 to 80.
- LA: only while the train is under way (building the world, first pictures sent, 30 to 75 ms), live the same.

## For Driving #75 (js/scene.js)
pathOffGridLeg itself is unchanged. Changed round it: pathLegSearch goes through pathLater, pathLegSteps has more yields, findPathNow's grid part is now pathGridSteps, pathBuf is pathBufs. A function called inside findPath must not swallow exceptions (PATH_LATER) nor leave a global changed without finally.

## Tests
Affected set (base f9231aa, 540 files) on 2e3bb91: 5115 dots, 6 X from three causes. Two were mine and are cured (pathLegSearch alone in tests/fuel-depot, levelOf in hitches.cjs); those files, bundle-load and guard-names pass now; the whole set was not run again. The third, tests/climb-check.test.js, still FAILS here: it came with ad1ac1e; with the test's text from fix/cab-skins3 75c28d6 it passes, so merging trial should bring the cure. Smoke 172 models, 0 page errors, 0 local 4xx; same-ways 120 ways, 0 differ. NOT run: full npm test, find-a-way's ten plays, an old save, build:web, a browser play of cure 5.

## Next
1. Measure the build with cure 5 again (all five scenes, LA too), then the list above from the top. 2. find-a-way's ten plays: he may stand a moment where he used to go at once. 3. LOOK at it once: does his short stand as he sets off show, does the grass come late at driving speed (nobody has looked). 4. Step 3 of the job (frame times), step 4 (BUG-677), closing, GEMINI.md and tasks.md.
Coordinator's wishes of 15:07 UTC, none begun: (a) merge trial (e2a656adc) before the last measurements; look at fix/whole-roads2 for ways over open ground; (b) grass: pictures before and after at the same spot, walking and turning quickly, High and Low, no patch may grow in late in view; (c) low-loader: the same loading place as before, and a round of the KX308 and of the grader by low-loader to the end (the KX308's round was still under way when the 21 minutes were up; the place was NOT compared); (d) class 5, worst first: the panel and the trip planning (first cures in, not measured).
