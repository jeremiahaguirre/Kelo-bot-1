# Handoff: Farm inside #4 (2026-12-24), branch fix/farm-inside4 (from fix/farm-inside3 44b2ea1; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main, the coordinator's order (points 1 to 3). No AI lines in commits; no pull request. Read fix-farm-inside3.md (then 2, 1) too. The cows' bodies are on fix/cattle2, not ours.
## Done
1. The cattle's three wishes (12ab081): FARM_BARN.feed 3.25 m, each cow at the headlock nearest her stall (farmBarnFeedZ), neck rail 1.5 m over the slab on risers, stall bed 0.29 m (farmInFloor). New: the headlock's pivot bar crossed the neck's opening, now 0.22 m clear below and 0.43 above; a cow sent out from the feed backs out of the headlock before she turns.
   - cattle-ways.cjs, both sites: no cow in another in the barn, no post, wall, stall or door touched. It still counts the headlock at the feed ("ffffff", up to 0.16 m): it takes her neck as thick as her body. The neck's own room is in tests/farm-barn-inside.test.js.
2. Point 2, first part (9a85b70): he walks into the barn.
   - tools/blender/farm/inkit.py writes `solids` into each file (scenes[0].extras): the bounds of the parts 0.23 to 1.05 m over the floor, joined where next to each other, without loose straw and moving doors. farmBarnSolids (js/farminside.js) puts them into worldObstacles, 174 pieces, with his straw in the north bay as far as it reaches. Not loaded or not finished: one closed box as before; farmBarnOpen() says which.
   - The whole box stays in the list with `machines: true`: obstacleProbe (js/scene.js) counts it only while he rides, drvGrown (js/driving.js) always.
   - Slab and stall beds are his floor (farmBarnFloorAt in keloFloorAt). Barn doors and pen gates are solidDoor; a pen's gate opens for him when he goes in or out of that pen. Camera: only the barn's walls hold it (`low` pieces are left out in exploreWallBoxes).
   - barn-walk.cjs, by the game's own walking, 0 page errors. East: feed alley, cow alley, stall, calving pen, north bay, out by the north door. West: feed alley, cow alley, calving pen, north bay (not the stall and the north door). A machine's way from door to door: outside, east and west.
## Not checked, open
- No job goes inside yet: every farm job still works at its old spot outside. Pictures of him inside, the camera going in (Explore, Follow), a visit from the page: not looked at.
- Out by the north door once ran out of its 14 s with two browsers running; alone it took 8.5 s. North of the barn his body was once 0.46 u under the ground while he walked, with very few frames; standing at the same spots it is as on live. Not explained further.
- Frame time with 174 more obstacles; machines beside the barn; companions in it (obstacleProbe lets them in while he is on foot); placing things (an open barn floor now counts as free ground for code that asks worldObstacles only).
- The hauler's and the milk herd's ways, an old save made on today's main, solid-check.cjs, all-jobs.cjs '^farm', smoke, build:web.
- GEMINI.md is not updated.
## Next (point 2, the rest)
1. farm2Beside (js/farm2year.js): a sick one in the barn is brought out to the pen. With farmBarnOpen(): send her to her headlock (as farmBarnNext does for the feed), then farm2BesideHer in the cow alley: in the stall there is only 0.27 m beside her. Calves and the calving pen: go in to them. Cards say so.
2. farm2HealthCheck: through the feed alley when the herd is in the barn. farm2CalvingPen and bedding: fork straw in the real calving pen (x -5.7, z -3.7) and stalls. farm2FeedCattle by hand: hay from the loft or north bay to the feed line.
3. farm2HaulBales: the squares get a stop of their own at the barn, the card names the loft. Loft: the ladder is at x 2.84 to 3.36, z 11.98, deck 3.3 m; no floor for him up there yet (farmBarnFloorAt has one height a place), solarOnLadder (js/solarwork.js) is a ladder climb to look at.
4. Then the checks above, then point 3 (coop first), a sheet for each.
## Commands (N = .claude/handoffs/fix-farm-inside; S=<scratch with farm.json>, exported or on the same line; apt-get install python3-numpy, or Blender writes no file and says so only in its log)
- S=... [SITEID=west] [LEGS=0,1,2] node $N/barn-walk.cjs _site (25 s alone; at most two browsers at once). S=... [SITEID=west] node $N/cattle-ways.cjs _site (45 s, both sites side by side).
- blender -b --python tools/blender/farm/stalls.py and barn.py (writes barn and barn_in).
- Live to compare with: git worktree of origin/main, npm run build:site there.
## Gates
npm run test:affected --base 44b2ea1 on the code of 9a85b70: 301 of 528 files run, all passed. tests/farm-barn-walk.test.js (new, written after it): 2 passed. build:site ready. Not run: build:web, smoke, the full npm test.
