Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). main b173560 merged at the "Merge" commit before 47d8841. Head: 94b1e0b + this handoff (#7 -> #8).
Jeremiah: hands on what he works with (<20 cm), heavy by forklift, small Kelo (arm 0.44 m), short game times, unattended machines = start, leave, come back to unload.

Done (#7)
- dd8c867 wsCollectCycle: plan.collect(ctx, title, rec) hook; plan.cleanup once per collecting visit. tests/workshop-fixes +1.
- a1f650f/b4bb9f9 picnic forklift LIVE result true (set down (28.2, 4.3), 0 page errors): projectForkliftSpot (open ground <=20 u of the hangar door, straight run clear 1.8 u; yard is off-limits) + via the door; drive to piece retried when not square; placing reach max 2358 -> 108 cm (no target before first part / walking back). tests/project-heavy-forklift 3/3.
- Garage tires/dirt bike LIVE to the end (CYCLE_MS=20000 now shortens WS_CYCLES.garage.steps): result true.
- Full gates at 47d8841: npm test 1767/1775 pass 0 fail 8 skip; build:site; build:web; smoke 0 errors; old save from main 0 errors.
- d7b5268 kelo-ik:487 held reach share 1 standing too (tests/kelo-held-reach 3/3, standing-held fails on old line).
- 1e8bff9 CNC routers alone + collect (hours untouched: Glass+CNC owns them).
- daa9bdf forkliftPalletPickPlan(site, v, spot, { pallet, ry, out }) (js/forklift.js, before forkliftNorthUpperPlan): pick at a floor-1 spot, out of the hangar door, stops loaded (plan.keepLoaded; plan.pallet attached as it stands). projectForkliftCarryTo(v, load, to, name, stopped) split out of projectForkliftOut. tests/forklift-pallet-pick 1/1 (122 poses in, 48 loaded out to (33.0,-5.42), 0 hits).
- 94b1e0b job times: sanding 5 min, laser/plasma 4, hitch MIG 60, Taurus 30, DED alone+collect, calipers 15, engine 3 h (0.7/1.4/0.9), frame weld 15, seals 30, battery 10. Test in workshop-fixes. Affected 76 files pass.

Next (coordinator's list, in order)
1. Item 4 forkliftSheetToBed(pdKey, bedY) in js/forklift.js: pallet left at a router's P/D (floor 4 north, js/machines.js:374 wsLiftHeavySupplies -> forkliftSupplyDelivery). Build from forkliftNorthUpperPlan (js/forklift.js ~1290): up in the freight lift, pick at the P/D, forks to the bed's loading end, mast to bed 0.88 m (projectMastFor-style), wait while Kelo slides the sheet on, back to P/D, lower, down, home. Test like tests/forklift-hangar.test.js.
2. Job times left: mill parts 15, project step 15, furniture 1 h / heavy 2.5 h. No game-time constant exists (projectBenchWork js/projects.js ~500 is fixed real ms): ask the coordinator how (a WS_CYCLES-like hands-on cycle?). Hydraulics: only the seals step set to 30 (refill 0.5 h unchanged): confirm. Routers 20 min NOT set (Glass+CNC owns those hours).
3. Item 6 hand gaps (<20 cm): placing 108 cm = 2 frames per pickup reaching a floor stack (target y 0.29, hand 1.14: he does not crouch; js/projects.js projectBenchWork near(stackAt.x)); far-side table parts ~1 m from his shoulder (handsOn clamps to the box; step round to the far side); garage carried wheel 54-75 cm from the nearer hand at pickup (scripts/live-workshop-work.cjs CARRY line, js/garage.js ~237-273).
4. Rerun picnic live once (projectForkliftCarryTo refactor not run live since daa9bdf).
5. Ask coordinator: the unattended-cycle mechanism (msgs 2/3: free while away, queued collect, save/load tests) was dropped from the final list; asked, no answer yet.
6. Full gates, report "ready for trial".

Waits on: weld-table spot for forkliftPalletPickPlan (WS welding); router plan.collect (Glass+CNC #3).

Open findings
- One picnic run (#6) went to a buildSpot fallback (-40, 1.3); not reproduced, picker traced since (scripts/live-bench-build.cjs "spots").
- Snow status "Wading through snow again" replaces "Walking to the electric forklift" outside; snow look-up still busy at script start.

Commands
- `npm run test:affected`; `node --test tests/forklift-pallet-pick.test.js tests/project-heavy-forklift.test.js tests/kelo-held-reach.test.js tests/workshop-fixes.test.js`
- `npm run build:site && PORT=8957 MAX_S=900 node scripts/live-bench-build.cjs picnic` (lines: drives, spots, far reach frames)
- `CYCLE_MS=20000 MAX_MS=900000 JOB_OPTS='{"service":"tires","vehicle":"A dirt bike"}' node scripts/live-workshop-work.cjs garage`
