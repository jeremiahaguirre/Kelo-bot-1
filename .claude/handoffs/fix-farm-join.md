# Handoff: Farm join #1 (2026-12-25), branch fix/farm-join, for update 4, NOT live
= fix/farm-houses8 71798bf4 + main dced52f8 + fix/farm-sheds3 643201e3 + fix/farm-check c1ed311f + fix/farm-sheds4 53bd942f (milk house) + main c869832b. No AI lines in commits, no pull request (the coordinator's order, GEMINI.md). N = .claude/handoffs/fix-farm-join
## Done
1. THE JOIN: pump house and machine shed side by side in dress, way, floor and models (js/farm.js, farmland.js, farmmodels.js), all check parts kept (scripts/solid-parts-out.cjs, perf-same.cjs).
2. A STANDSTILL CURED: farmFieldsInTurn (BUG-563, fix/farm-check) began a field again and again without a pause when its work did not count. tests/audit-life.test.js never ended on fix/farm-check and on the join (passes on main, houses8, sheds3). Each field once in one go now (farmImplState.did, js/farm.js). fix/farm-check itself still has the fault.
3. TREE-1: js/farmtrees.js, tools/blender/nature/farmtrees.py -> assets/models/nature/farmtrees.glb (238 KB), tests/farm-trees.test.js. Spruce and birch, two shapes each, near (46 / 34 / 24 u on High / Balanced / Low), a light one beyond, one log with its root plate that stays when the limbs are sawn off; the same model stands, leans, falls and lies in the heap; bare birches in winter, yellow in autumn. Bough and leaf pictures are the valley trees' own (js/scatter.js).
   Sheet N/trees.jpg (before and now), made with N/trees.play.js; looked at: High all views, Low one view (in that one picture the crown's shadow is missing; in an earlier Low run it was there; why was not looked into), winter, autumn. Found on the way: a small moving mesh in the farm's group is taken for a thing of one place by js/chunks.js and hidden: chunkDynamic.add.
4. farmday1 to 5 (scripts/solid-check.cjs; SECS= shorter): his own will on the finished farm from 6, 10, 15, 20 h and a winter day, with the year's plan, know-how and stock.
## Measured
- FRAME TIME beside main dced52f8, 12 h, 160 frames, 2 copies, alone on the machine (perf-same.cjs):
  | spot | High | Balanced | Low |
  | barnyard | -1.9 % (+/- 0.1) | +5.7 % (+/- 2.2) OVER | +6.6 % (+/- 2.4) OVER |
  | barnside | -1.6 % | +1.4 % | +1.9 % |
  Draws are fewer (Low 661 -> 628), triangles 10 % more (413k -> 457k), js/solid.js 0.27 -> 0.40 ms: look there first, with PROF=1. Limit is 2 %.
- Farm day, 900 s each from 6, 10, 15 h and in winter: 0 page errors; he feeds the cows (481 to 574 s), then goes to town, comes back, lets the herd out. TOUCHES over 3 cm: see Open 1.
- Tests on the final code 0eacde66: the 416 affected files, 4158 tests, 4152 pass, 0 fail, 6 skipped; smoke 168 models, 0 page errors, 0 local 4xx; build:site, build:web, syntax and duplicate names good.
- Milk house on the join (solid-check milkbottle, milkcheck, milkwash, TOL=2, LOG=1): all three done, 0 touches in 101 m, 0 page errors.
- The farm days and frame times below and above were measured BEFORE the milk house and the last fix/farm-check commit (cattle out of the pen) came in: both to be run again.
## Open, in this order
1. He brushes 7.5 cm into the parked mower's wheel at (336.7,-67.0), 0.3 s, in all four farm days, on his way to the 180 hp tractor. Cause: findPath knows none of the parked tools (worldObstacles has none there; only js/solid.js holds him off). Idea, not tried: farmImplParked's boxes as obstacles for him on foot only (the reverse of o.machines, js/scene.js 2465 and 2739, js/driving.js 1157), without the tool he is coupling. Whether main has it too was not measured.
   Also: a delivered 3D printer stands outdoors at (331.2,-91.1), just where he gets down from the tractor (8 cm and more); the farm fence's gate leaf 3.2 cm for one frame at (322.9,-18.6); a seat in town 11 cm for 4.9 s at (-4.6,2.9) while seated (not the farm).
2. The barnyard's frame time on Balanced and Low.
3. Not started: the known touches (farmhouse porch corner 4.7 cm, (355.2,-36.6) 4.3 cm, a hen 2.4 cm, the machine shed's floor edge 2.6 to 3.2 cm).
4. Not measured: meadow, coop, shed, house, 22 h (perf-same's houseyard and kitchen, and the coop and shed areas, do not run on main: farmInFlip is missing there; compare with f6823727 as Farm houses #8 did); frame time of the uncleared land with the new trees beside the old ones.
5. Not run on the join: clearing the land with the new trees played through (N of fix-farm-check/clear.cjs), an old farm save and a farm half built, the farm day looked at in pictures (scripts/play-check.cjs --part farmday2), solid-check of coop, shed, house and pump jobs, the full npm test.
6. Merge fix/farm-check again when Farm check #1 is done; packing shed and hay shed follow on fix/farm-sheds5.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported)
- blender needs python3-numpy (apt-get install python3-numpy); git fetch --unshallow first, or affected-tests finds no merge base.
- S=$S OUT=$S/t W=640 HH=400 LEVEL=high node .claude/handoffs/fix-farm-sheds3/play.cjs _site N/trees.play.js '{"doy":15,"only":["stand"]}'
- JOBS=4 TOL=2 node scripts/solid-check.cjs farmday1,farmday2,farmday3,farmday5 out.json : 4 minutes; SAVE=$S/farm.json node scripts/perf-same.cjs <main>/_site _site fast barnyard,barnside 160 2 : 2 minutes, nothing else running.
