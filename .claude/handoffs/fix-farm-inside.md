# Handoff: Farm inside #1 (2026-12-24), branch fix/farm-inside (from fix/farm-work10 1128915b; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main. Push only to fix/farm-inside; no AI lines in commits; no pull request. STEP 1's pictures wait for the coordinator's word (Jeremiah sees them); STEP 2 only after it.
## Done
- Tractor picture: fix-farm-inside/tractor.jpg (live 8c6d6d21 beside this branch).
- Every inside looked at, day and evening, High. Worst first: 1 barn (closed box, no way in, no light), 2 coop (red boxes, no nests or roosts, grass floor, gap under the walls), 3 farmhouse (empty, studs over the siding), 4 pump house (two cylinders), 5 machine shed and workshop corner (plain boxes, no lamp), 6 milk house (a post stands in the door, boxes), 7 packing shed (boxes, lamps glow), 8 hay shed (open, bales good, plain posts).
- STEP 1, the big barn: tools/blender/farm/inkit.py (kit: many parts, texture sizes in metres, materials named "<surface>.<tag>"), barn.py + barn_in.py -> barn.glb (shell, always drawn, staged piece by piece), barn_in.glb (fittings), stalls.py -> stalls.glb. Needs python3-numpy for Blender.
- js/farmmodels.js: farmGlbMat (shared surfaces), nodes "door__*" are groups of their own (userData.doors). js/surfaces.js: new surface "straw". js/farminside.js (new): inside fetched within 70 m, drawn within 14 m of the walls (45 with a door open); doors slide, pen gates swing for whoever comes; one real light plus the drawn lamps; every cow has her own stall, backs out of it, eats at the feed line (js/farm2view.js, js/farmhaul.js call it).
- The barn is still one solid box to walking and driving, as before: he does not go in yet. That comes with his work in there (STEP 2).
## Measured
- tests/farm-barn-inside.test.js: 10,808 parts, 0 floating to 15 mm (by the parts' bounds, so lenient for slanted ones), door way free, over 2.95 m under the loft, a cow's body free of rails in all 12 stalls and the alleys.
- All farm and surface tests: 198 passed, 0 failed. Page errors in every picture run: 0. In the pictures six grown cattle lie or stand in their stalls.
## Not checked
- The cattle walking in and out through the door, to the feed and into the pens; the doors and gates moving; the building stages of the new barn; an old save; the west site; Low and Medium; the Explore and Follow camera going in; frame time in yard, field and town; scripts/solid-check.cjs and all-jobs.cjs '^farm'; npm run test:affected as a whole; build:web; smoke.
- Seen, open: the loft's and north bay's bales are fixed, not his real stock; files are big (barn 3, barn_in 7, stalls 3 MB); parts list says 3 headlock panels and 4 gates, the model has those numbers of headlocks (3) and gates (4).
## Next
1. The list above, worst risk first (cattle's ways, frame time, saves, farm jobs). 2. After the word: the others, in the order of the list; insides as areas of a visit (js/shopvisit.js SV_AREAS) and his trips in as in the Workshop.
## Commands (N = .claude/handoffs/fix-farm-inside; S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz)
- S=... WAIT=1000 W=960 SHOTS=in,lie,loft node $N/inside-shots.cjs <_site> <out> barn evening: pictures and where the cattle are. (W=2560: one view a run, about 60 s.)
- S=... node $N/tractor-game.cjs <_site> <out prefix>. blender -b --python tools/blender/farm/barn.py (writes barn and barn_in), stalls.py.
