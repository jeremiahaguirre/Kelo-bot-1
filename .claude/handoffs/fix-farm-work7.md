# Handoff: Solid LA and farm #13 (2026-12-23), branch fix/farm-work7 (trial/eightyfourth 7b0c0fbf and trial/eightythird 0c64b632 merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, skills kelo-test-gates and kelo-live-check. Push only to fix/farm-work7; no AI lines in commits. js/farm.js and the tools' room are this machine's (the coordinator, 22:30 UTC). Full gates: never run on this branch.
## Done (High, normal speed, one run each)
- BUG-441 e5b84bb8: the grain truck was drawn 0.9 u long beside a folded tarp (its name was split at "and roll tarp"), driven as 3.75 u; it is 14.4 u. On main too.
- BUG-440 3c2828fc, 9a6ade0d: the truck gets through the farm's gate (one curve on to its middle line, js/farmland.js farmGateWay; at a slant to and fro first, js/farmshunt.js). It stops on the shore gravel beside the yard (no vehicle drives in the town), he carries six pieces from the counter to its box, the end gate opens (graintruck.glb, node ctl_endgate, tools/blender/vehicles/graintruck.py), home by Farm Road, square into its bay, into the shed, then on the books. From home 483 s, from the road 437 s (parked crosswise then, cured after), from the town on foot with three vehicles parked about the stop 621 s. By the game's own tick 503 s (seed-short). A truck that does not get there comes home, next trip on foot (farm.haulOnFoot). He brushes its front wheel by up to 5 cm at the stop.
- BUG-446 9549d4ad and the one after the porch: a big machine he ordered is set down only while the camera does not see its place and he is 45 u off (js/farmhaul.js vehicleArrives, state.arrivals).
- BUG-447: the porch has a step, porch and step are a floor (js/farmmodels.js farmPorchFloorAt). All five spots reached to 0.2 u, 0 touches.
- BUG-405 with the wire solid, all field jobs true: seed 431, spray 484, fertilize 497, disc 499, plough 605, plant 678, cultivate 631, dig 663, till 842, ted 500, rake 501, mow 470, bale 582, balesq 541, harvest 1084 s. Main, same checker: ted 461, rake 437; plant, cultivate and spray apple give up there after 22 s (the compact tractor's bay lies in the grain bin); the others not run on main here.
- BUG-380, 308, 373, 420: Farm tools #1's row and bay, hay tools nearer the shed, farmAtCoupling takes only a square stand. No tool jumps (over 0.6 u or 0.3 rad in a frame) in: seed, spray (6.2 u before), fertilize, disc, plough, plant, cultivate, till, dig, ted (5.8 u before), rake, mow, harvest.
- BUG-438: asks, fetches the parcel, hauls it by himself, sows: true. BUG-294: the feed bag and the egg flat are in his hands all through. BUG-286: 6091 m3 cut, 5127 filled. BUG-285: no wild grass in the yard; the lane starts along the road's end and narrows (looked at).
## Next
1. See "Last plays" below: balers and mixer in the new places, feed cattle to its end.
2. Spray apple does not end. Its lanes lay on the tree rows, now they are the alleys (clear, orchard-exp.js), but tractor and sprayer turn as one rigid piece, 11 u from its middle to its tail, in a 5 m headland beside the ditch: 14,000 places looked at, no way in from the field's corner; one from (4.5, 98) heading north after 11,936. Ideas: the trailed sprayer follows on its drawbar instead of rigidly, or he takes every third alley. More than an hour in it.
3. BUG-377 (js/rigplan.js, a machine stands 12 to 31 s while a turn is searched): not looked at. BUG-412, 436: not measured again.
4. Land clearing (fix-farm-work6.md) and the farm's second year: not begun. Frame time against the trial, full gates: not run.
## Pitfalls
- A play that calls farmHaulSupplies itself must hold him as the game does (state.isPracticing, farmBusy), or his free time or the game's own tick takes him.
- The checker's search costs no game time; live 14,000 places are about 2.5 s of computing, spread over frames at 8 ms each.
- Blender's exporter needs numpy for its own Python: pip install --target <dir> "numpy<2", PYTHONPATH=<dir>.
## Commands (H = .claude/handoffs/fix-farm-work7, D = .claude/handoffs/fix-solid-la; farm.json: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz)
- node $H/trace-job.cjs --site <_site> --out <new dir> --jobs 1 --group 1 --cap 1500 --cap2 1500 --only '^farm:field ted$'   (JUMP: a tool moved by itself; LOG: what held him). At most three at once on 4 cores.
- SAVE=farm.json GAME=1300 MAX=1500 node $D/dbg.cjs <_site> $H/<play>: haul (put START and PARKED in), arrive2, gate2, porch; fix-farm-work6/seed-short.
- TRACE=$H/farm-map.js: a map of the yard with every tool. TRACE=$H/orchard-exp.js: the orchard's corner.
