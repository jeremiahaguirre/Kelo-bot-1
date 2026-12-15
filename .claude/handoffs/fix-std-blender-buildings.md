Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/std-blender-buildings (draft PR #143), head b6974127 (+ this file); main merged at the start of round 4 (2026-12-15).
Done (round 4, 2026-12-15):
- Yard option B, 2e862fb2: VEHICLE_YARD keeps its box + south strip to x 35.5 (inVehicleYard); YARD_SLOTS (24.2,-4.6),(31.95,-4.6), pickups 0.28 u apart, 0.30 off Main St/bypass, off Workshop Rd; aisle z -2.9..3.1; turn circle (37,0.1). YARD_OLD_SLOTS re-park; overflow spots need a whole pickup's room (overflowBoxClear). Live from a main save with 6 pickups on its bays: 2 in bays, 4 in overflow, no obstacle in their boxes, 0 errors. The 2 todo tests are plain tests now.
- Cafe, a2af5b70: east patio set x cx+1.6*S (was 1.5); door spot room 0.96 -> 1.20 u measured live. tests/shop-exteriors.test.js fails on a 2nd collider per table. On merging fix/world-integrity (c6f31d6 adds modelFootprintObstacles([pole, tbl])): keep only buildingPropObstacles, and change its tests/model-footprint.test.js umbrella case to match.
- Handoff fix: 074d3a9d's commit message says the south pass pad is 1.3 u off the pond; measured 1.22 u (pushed message not rewritten).
- Rail bridge, b6974127 (LA on only): js/railbridge.js, SITE.railBridge + laOnly/laOff roads (js/sitedata.js), keloRoadActive/refreshRoadSurfaces3D (js/roads.js), getIslandGroundHeight reads railBridgeSurfaceAt (js/scene.js), crossing(116,-112) removed (js/railway.js). Model tools/blender/buildings/rail_bridge.py -> rail-bridge.glb (26.25 x 7.5 m, deck 1.0 m, parapets 0.8 m + 1.1 m rail = the 2 collider boxes). Road top 13.6 u; clearance >= 6.2 m (test). West ramp z -178 x 102 -> -70 (8% needs -70, not -50), Bridge Lane along z -158; east ramp curves NE to foot (265.4,-248.9), Helipad link south to (213,-183). tests/rail-bridge.test.js 6/6.
- Live (scripted pickup moved along the roads' centre lines, not Kelo driving): 2661 steps, mesh y = surface exactly, deck y 13.6, worst step 0.031 u (helipad pad bank); 110 bridge colliders on, 0 off; LA off -> Helipad Lane back; 0 page errors.
- npm run test:affected: 82/82 files.
Next:
1. Wait for Jeremiah's answer (sent to coordinator): west ramp + deck corner lie on the RUNWAY FIELD (x -110..130, z <= -172) and Bridge Lane crosses the taxiway (x 14..50, z -172..-150). Options A (shorten field south end ~14 u) / B (keep strip off-limits) / C (other site). Then adjust SITE.railBridge/roads and add a runway-overlap assertion to tests/rail-bridge.test.js.
2. Confirm rail-bridge.glb loads live (in the 6 s after LA on, the drawn deck was still shown: model count 0; not checked longer).
3. Old-save load after the bridge (scratchpad script oldsave.cjs, not in repo) not rerun since b6974127.
Waits on: driving machine for a real drive (the drive grid ends at x 88, z -172; no route reaches the bridge) and a pickup in both yard bays.
Open findings:
- When LA turns on, the old Helipad Lane ground paint inside NORTH_PATCH (x 106..124) is not repainted (valley tiles are); unchecked visually.
- Yard NE corner bollard (32.2,3.8) stands on Workshop Road's start (pre-existing).
- Town lamppost at (-18,5.2) is 0.92 u from the cafe door spot (main: 0.95).
- Earlier: Pass Road north cap 0.8 u from a wall at (62,-128); stash "wip barn staged model" gone.
Commands: node --test tests/yard-slots.test.js tests/parking.test.js tests/po-crate-pad.test.js tests/shop-exteriors.test.js tests/rail-bridge.test.js tests/la-train-size.test.js tests/building-footprints.test.js tests/wildlife.test.js; npm run test:affected; blender -b --python tools/blender/buildings/rail_bridge.py && node scripts/building-footprints.mjs; npm run build:site && npm run smoke.
