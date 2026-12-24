Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Farm inside #8 (2026-12-24), branch fix/farm-inside8 (from fix/farm-inside7 a2faceb; main not merged in)
Rules: the coordinator's order (points 1 to 6), CLAUDE.md. No AI lines in commits; no pull request; author jeremiahaguirre. Farm houses #6 (fix/farm-houses6) merges this branch: that is the farm's join. Keep js/cattle.js and js/farmmodels.js small and tell the coordinator of each change there.
## Done
1. His walk (#7's search among near things only): the same as the old search. all-jobs, 169 jobs (do, walk, farm, farm2, farmland, garage) on two builds with only that changed: 147 exactly the same at once (result, seconds, place); the other 22 differed only because the run was cut off and grouped anew, each alone: 16 of 16 walks, 8 of 8 field jobs, field dig and Prune apple exactly the same. solid-check town1, town2, north, north12, north34, shore, shoredrive, farm: every place and every roll of the dice the same. (north12: the FIRST run of the old build was the odd one, off from the loading on; the old build again is the same as the new. Always play a part twice before believing a difference.)
   js/scene.js and js/motion.js are #7's again to the letter. In between (5c84f459 to 334d0bbd) the whole obstacle list was added up at every asking: it cured nothing and cost about 3 % (yard and barn, High).
2. The cattle touch nothing: 0 over 2 cm by the drawn skin (before: jaw 10.3 and head 10.4 cm in the curb, cow in cow 12, neck rail 7, waterer 8). tests/cattle-touch.test.js, tests/cattle-herd-kit.js: the herd lives by the game's own frames in node, no browser, 20 s a run: `node tests/cattle-herd-kit.js barn|moves|pen|pasture east|west <seconds> <seed>`.
   - tools/blender/farm/stalls.py: curb 0.38 m, headlock 0.47 to 0.62 m wide, neck rail 1.72, feed heaped 0.30 m, an open tank 0.625 m high (also in the calving pen) for the ball waterer.
   - js/farminside.js, js/cattle.js: head over the curb and the tank and up again before she goes; up to three a side at the feed; one at the tank; in and out one after another. js/farm2view.js: every cow has an outline of seven rounds (COW_ROUNDS) and does not step, turn or lie down into another or into him (cowMay); 90 s on one spot and she goes through (counted in s.passed, 0 in all runs).
   - The old ruler (nearest point's normal) called places beside a thin ear "inside": the old ear numbers were partly wrong. The kit adds a true inside test.
3. The clip: fix-farm-inside8/herd.mp4 (38 s, 1280 x 720) and herd-sheet.jpg, 3b3406df. Made by clip.cjs, scene by scene.
4. Rain in the barn: 0, 6, 0, 0 changed pixels from four spots; with the roof's cut taken off 544, 261, 790, 419 (rain.cjs, NOCUT=1).
5. farm2StandAt and solidWhole from fix/farm-houses4 (same text). In the barn he goes by farmBarnSpot (js/farmbarnwork.js): stops, steps over, turns, and only if he does not stand there farm2StandAt.
6. Farm jobs. On foot, 27 stops, four seasons beside live: all reached; touches 0 / 0 / 0 in spring, summer, autumn as live; winter 2 of one frame (4.3, 4.7 cm), live 1 of three frames (3.7): the farmhouse's porch deck (fix/farm-houses4 has the first too).
   Barn jobs (feed, bed, push, calve, look, treat, calf, out, in) on both farms: all end, 0 touches, hands 19 cm at most. Bedding waits till nobody of that side is at the feed or the tank.
   The whole haul of squares from the field, east, two squares: 499 s, wagon back in its place, 0 touches.
   Beside live, seconds live / here: FeedHens 111 / 109, CollectEggs 300 / 299, FeedCattle 528 / 457, HealthCheck 133 / 135, SellSurplus 357 / 359, FeedReview 111 / 111, MoveHerd out 213 / 191.
   BUG-551 at normal pace: mixer then plough, first try, 694 (live 689); hens then plough, first try, 712 (live two tries, 1235). "86 tries" did not happen; a whole free day was not played.
## Gates
test:affected --base a2faceb: 312 of 534 files picked, 312 passed (on 334d0bbd; js/scene.js put back to #7's after it, tests/farm-yard-frame.test.js 4 of 4 again). build:web ready. smoke: 168 real models, 0 page errors, 0 local 4xx. Old save of live: all the same, 0 page errors (these three on 334d0bbd). Frame against #7, High, 4 browsers each, final code: front yard -0.6 %, in the barn -0.4 %. The full npm test was not run.
## Open, in order
1. Field jobs beside live: stopped at 8 of 29 to free the machine for the frame time (hay, field machines, pick, spray left): all-jobs --main <live> --only '^(farm:field |farm2:Pick|farm2:Spray)'. They are the same as #7's build, which was not compared with live either.
2. The haul on the WEST farm: not proven. With farm.json (an east save) the lane and fields are not laid out there, he and the tractor get stuck in the hill (18 touches, never at the bales). Needs a true west start: see prepare() in scripts/all-jobs-list.cjs of origin/trial/eightysixth, or the farmwest parts of scripts/solid-parts-out.cjs.
3. The wagon stuck behind the barn when sent straight from the field road at the barn's height to the hay shed (#6, point 7): not looked at; the haul goes round it.
4. Frame time of the final code on Balanced and Low, and beside the barn: not measured. Against live itself: not measured by #8 (#7: level within noise).
5. The two winter touches at the farmhouse's porch deck (Farm houses' file).
6. barn-jobs.cjs `haulin` gives 0 since #6 (the probe, not the game): use `haul`.
7. The cattle by eye on Balanced, Low, at night, and on the west farm: not looked at. BottleMilk and harvest do not end in 900 s on #7's build either.
8. After the join with fix/farm-houses4: play farmwinter again. That branch by itself has 15 touches at the big barn's north door (it forks off at #5, before #6's doors).
## Commands (N = .claude/handoffs/fix-farm-inside8; S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported)
- node tests/cattle-herd-kit.js moves west 30 5 ; [NOCUT=1] node $N/rain.cjs <site> <out>
- N=144 [SIDE=1 CAM=1] node $N/clip.cjs <site> <out> feed|drink|kelo|lie|walk (7 to 16 minutes a scene at 1280)
- [SITEID=west] [DAY=20 for out] SQ=3 node .claude/handoffs/fix-farm-inside5/barn-jobs.cjs <site> feed|bed|push|calve|look|treat|calf|out|in|haul
- Two builds with one thing different: git worktrees with their own _site, all-jobs.cjs --main <one> --site <other> --group 1 (groups start where the last job ended). Four pages at once at most: more, and jobs are cut off by real time.
