Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-16, round 11; main merged at fd11ab2)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs: qa-results-workshop bce5af4 qa/workshop-audit/r11-2026-12-15 (README, castrun3.cjs, probe.cjs, shots, log).
## Done (round 11)
- ba34053 item 2: js/workshopnorth.js northJibUnloadPart (jib lifts the part off the table onto the empty skid at A1,
  gmTable cleared, skid record .part, redrawn after reload; clamp refuses while gmTable set); js/machines.js wsSkidJob,
  wsHeavyMade/wsPalletAtEnd/wsBringHeavyDown for floor-1 skid jobs; js/forklift.js flNorthDownFloor1 (A1 -> hangar
  bay 1), FL_SKID_LOADS 'taurus-machined', forkliftNorthPartDown uses flUseLoad. tests/north-jib-unload 4/4 (0 before).
- cf6bfd3 item 3: wnForkliftLampTick (lamp over the forklift inside the north building). tests/north-forklift-lights 1/1.
- 7caf65c item 1 (coordinator: option A): WS_SKID_BAY (18.11, 1.75) by the PO crate pad; wsSkidSweep books skid supplies
  (unstoredItems -> 'pad', storeCopies -> 'bay', kept++), runs at load + perfEvery 1 s; wsSkidDraw; wsSkidRun/wsSkidPlan
  (forkliftCarryBuildParts with forkliftLeg+flSiteHit from spot to spot); wsLiftHeavySupplies uses it.
  tests/workshop-skid-bay 4/4 (0 before). b6ccc21: "skid/hangar" wording for A1.
- test:affected 37/37 files at cf6bfd3 (not re-run after 7caf65c/merge: run it).
- Live (castrun3, cf6bfd3 build): jib unload 111 frames, remote 111/111, 0 hits, table cleared; 0 page errors.
## Open (next, in order)
1. Item 2 forklift A1 -> bay 1 failed to PLAN live (reason not logged: log state.speechBubble after "working out the
   way"). Debug flNorthDownFloor1 in the browser (probe: set a skid rec at A1, call forkliftNorthDownPlan(null, theForklift(), 'A1', ...)).
2. Item 1 live: wsSkidPlan routes (hangar -> crate pad/bay -> north building) never run live; probe planning first;
   the crate pad slab/bollards may count as obstacles at the pick. Then one run: casting on shelf (old save) -> bay ->
   job -> A1. Also: arrival-on-pad visible pop-in? (sweep books it on the pad when the item arrives).
3. Item 3 shots: cameraMode 'none' held but camera.position moved during his north-building visit (y 3.5 -> 10.9):
   find what writes camera during wnJobTrip (wnUpdateView? trip camera) and hold it for shots; retake lit shots.
4. Delivery-leg forklift hits 10: 'the parked electric forklift at (-7.0,-10.8)' (second forklift?), and Kelo max frame
   move 3.16 u 'Heading to the north building' (scooter?): trace both.
5. Old-save check (main save -> branch; casting on shelf -> bay), full report "ready".
6. Item 4 (coordinator 2026-12-15 22:54): welding studio + work bench: verify audit qa-results-workshop 3cdc5a7 findings
   (bench 0.61 m, weld table 0.575 m, welding indoor-queue deadlock, failed weld still places sculpture) with file:line,
   findings table to coordinator BEFORE fixing; then routes test over WORKSHOP_STATIONS.weld/.bench + town Weld Studio
   (js/workbench.js WORK_BENCH.top 0.8 u, js/weldstudio.js, js/welding.js editable), one live visit at 100 ms, lit shots.
- Skid/skid bay are procedural (castingSkidModel), not Blender yet.
## Commands
npm ci; npm run test:affected; npm run build:site; KELO_ROOT=$PWD/_site node <qa>/r11-2026-12-15/castrun3.cjs <out>
