# Handoff: Farm inside #3 (2026-12-24), branch fix/farm-inside3 (from fix/farm-inside2 bce957a; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main, the coordinator's order (his points 1 to 5). Push only to this branch's successor; no AI lines in commits; no pull request. Read fix-farm-inside2.md and fix-farm-inside.md too. The cattle's bodies belong to Cattle #1 (fix/cattle).
## Done
1. West site. The inside "never loaded" by the probe's fault: the orbit controls drew its camera back to the east farm. Behind it a real fault: the barn stood turned round there while the site mirrors left and right only, so the herd came in at the north door and walked through fittings and each other. farmTurned(key) (js/farm.js): barn and stalls no longer turned. Two runs after it: nothing touched. (Old west farms move to the meadow on loading, js/sitemigrate.js.)
2. The barn's rest:
   - Files 10.2 -> 4.3 MB (barn 1.83, barn_in 0.70, stalls 1.75): inkit.py pack() (16-bit places, byte normals, short indexes), farmGlbFloats (js/farmmodels.js) makes them plain numbers on loading. Looked at inside by day: no loss seen (not compared pixel by pixel).
   - Timber frame, loft and inner boards are drawn with the inside only (farmInSplit), still solid for him while hidden; only walls, roof and door leaves throw shadows (farmInShadows).
   - Frame time, High, Medium and Low, live e86800a beside this: field and town level; in the yard the barn itself about 20 draws and 17,000 triangles over live's plain box, JS of a frame within the noise of the runs (about 20%). Inside: 540,000 to 580,000 triangles against 300,000.
   - Building stages part by part, and the finished barn, on Low and Medium: right, 0 page errors.
   - The herd: barn to pasture, turned back under way, home: found and cured (they went straight in at the shut north door), then nothing in the barn touched. In the pen they overlap as on live (3% of the pairs, up to 0.6 m on both).
   - tests/farm-barn-herd.test.js (new): queue, nose to nose, ways out and back, both sites, bales.
3. Bales: small squares of hay (hay.square) lie in the loft, no longer in the hay shed once the barn is up; straw (stock "bedding", 0.149 m3 a bale) in the north bay (FARM_BALES, js/farminside.js). The bedding he asks for is now "Straw bales for bedding (10 m³ load)" with a model of its own; it was wood shavings, the stalls have straw.
## Not checked, open
- The hauler taking one out of the barn; the milk herd from barn to milk house and back.
- TEXT NOT YET TRUE: farm2HaulBales (js/farm2year.js) still unloads the small squares at the hay shed and says so, but they then lie in the barn's loft. Give the square load its own stop at the barn with point 4.
- The camera going in (Explore, Follow): js/explore.js takes the barn as one closed box (exploreBoxes).
- Old save: every probe loads the built save of fix-farm-work5 with 0 page errors; a save made on today's main was not tried. An open request with the old bedding name was not tried either.
- solid-check.cjs, all-jobs.cjs '^farm'.
## Next
0. From the cattle's machine (fix/cattle f2d0686, .claude/handoffs/fix-cattle.md; message of 2026-12-24 12:08, read after the work above, nothing of it done or checked here), for the new real-size Jersey:
   - FARM_BARN.feed 4.4 -> 3.25 m (she eats 1 m short of the headlocks), each cow at the nearest headlock opening: z 10.795, 10.085, 9.375, 8.665, 7.955, 7.045, 6.335, 5.625, 4.915, 4.205.
   - The stalls' neck rail cuts a standing cow's neck (rail 1.03 m over the bed, neck 1.16): rail up to about 1.5 m over the slab (tools/blender/farm/stalls.py), or she stands 0.3 m further back.
   - The stall bed in farmInFloor 0.24 -> 0.29 m, the same number as theirs. Then cattle-ways.cjs on both sites and tests/farm-barn-*.test.js again.
1. Point 4, not begun, only read: farmBuildingObstacles (js/farm.js) puts the barn in as one box; walking, driving and the camera all read worldObstacles. Machines must stay out (else they drive through as a short cut), he must get in. js/solid.js already stops him at every drawn face. farm2Beside brings a sick cow out to the pen because he cannot go in: do it at her stall.
2. Then point 5: coop, farmhouse, pump house, machine shed and workshop corner, milk house, packing shed, hay shed, each with a sheet. On the west site ask for each which way it faces (farmTurned).
## Commands (N = .claude/handoffs/fix-farm-inside; S=<scratch with farm.json>, given on the same line; apt-get install python3-numpy)
- S=... [SITEID=west] [PASTURE=1] node $N/cattle-ways.cjs _site ; S=... node $N/pen-overlap.cjs _site
- S=... [LEVELS=fast] node $N/farm-frame.cjs _site (alone on the machine, 70 s) ; S=... node $N/farm-count.cjs _site (what each thing costs)
- S=... LEVEL=balanced node $N/barn-stages.cjs _site <out.jpg> ; S=... SQ=140 W=800 SHOTS=hay,straw node $N/inside-shots.cjs _site <out> barn day
## Gates
On this code: npm run test:affected --base 1128915b: 97 of 528 files run, all passed (1679 passes, 0 failures). build:site and build:web ready; smoke: 168 real models, 0 page errors, 0 local 4xx. The full npm test was not run.
