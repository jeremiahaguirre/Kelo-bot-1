Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/std-blender-buildings (draft PR #143), head 074d3a9d (+ this file); main merged at f6379602 (5e108b96).
Done (round 3, 2026-12-15):
- Merge: farmland.js taken from main (same fence sizes as constants); building-models test reads FARM_FENCE_WIRE_H/FARM_GATE_TOP (05fa3086).
- Yard, 85ba748e: scooter dock off the NW bay to SITE.scooterDock (21.4, 5.0); inParkingArea/overflow keep off it; old save's scooter on an old dock spot moves there (live: from main's save, balance kept, 0 errors). Pickup measured live: x -3.95..+3.52 of its bay, z +-1.40 (a hidden mesh reached +5.45; column 2 ends 31.92, inside x 32.2). tests/yard-slots.test.js: bays vs dock/pad/aisle/circle/edge pass; 2 todo tests: nose-to-tail overlap 0.47 u, SW bay on Main St end + bypass start, NE bay on Workshop Rd start.
- Light nodes, a64eaa99: kb.light(part, name, ...) / kb.lamp(..., name=) -> empty light_<name> under the part. 13 in cafe/NetNode/PO; footprints unchanged. tests/shop-lights.test.js.
- Town lampposts, f4c271e9: town_lamppost.py (3.66 m post est., 4.54 m to finial), buildingPropModel/buildingPropObstacles in js/buildingmodels.js; globe wears lampBulbMat + same dusk hook. Live: 7 in, 0 ground gap. tests/town-lamppost.test.js.
- Shop props, 02bc1876: cafe_patio_set.py (0.6 m table 0.74 m, 2.74 m umbrella, 2.0 m head room) x2; the drawn cafe patio table doubled the first set, now its stand-in. Cafe roof cup in cafe.glb; PO 6.3 m flagpole + 2 drop boxes (1.25 m, est.) in post-office.glb (footprint 109->116). Flag, NetNode dish, doors stay drawn (they move). Live: walks to cafe/PO doors complete from 3 sides. tests/shop-exteriors.test.js.
- Pass Road, 074d3a9d: pass_road w 10.4 from (66,-32); haul_road extended to (66,-32); pass_pad_north -> [[68,-58],[75,-58]], pass_pad_south -> [[68.5,-19],[75,-19]] (were in the north building / the Workshop). Live: no road cell wet or in the Workshop zone; Pass Road 6.6 u off the north building; south pad 1.22 u off the pond at ~(79.5,-22) (commit message says 1.3: wrong, 1.22 measured), grade up to 7.8 %; valley lamps 12 before and after (3 on Pass Road). tests/pass-road.test.js.
- npm run test:affected: 80/80 files pass (the 2 todo tests show as todo).
Next:
1. Yard layout once the coordinator sends Jeremiah's choice: (A) yard x 20.3..36.0, z -7.9..4.2, 2x2 bays 7.72 apart, aisle z -4.85..1.15, Workshop Rd start ~5 u east, forklift circle to (39.5,-1.2), dock back to (18.2,3); (B) footprint kept, aisle z -2.9..3.1, 1 bay at (24.3,-4.6) (2 if the south strip grows to x 35.5). js/vehicles.js:22 VEHICLE_YARD/YARD_SLOTS, js/sitedata.js poCratePad + scooterDock, js/roads.js workshop_road. Then turn the 2 todo tests in tests/yard-slots.test.js into plain tests.
2. Station bridge: wait for Jeremiah's answer via the coordinator; earlier measurements are in the previous handoff (git show a5dcd4a:.claude/handoffs/fix-std-blender-buildings.md).
Waits on: driving machine for live drives on the new Pass Road/pads and the yard (only walk paths checked); world-integrity #3 for light intensity/jitter.
Open findings:
- Pass Road's north cap is 0.8 u from a wall at (62,-128) (hw 0.3, hd 16.3) where it meets Yard Street; not changed.
- Drive grid / vehicle routes over the widened Pass Road and the moved pads not run live.
- Blender workbench render (KELO_RENDER) wrote no file for town_lamppost; looks checked live only via numbers, no screenshot taken.
- Stash "wip barn staged model" still holds the barn GLB work.
Commands: node --test tests/yard-slots.test.js tests/shop-lights.test.js tests/town-lamppost.test.js tests/shop-exteriors.test.js tests/pass-road.test.js tests/road-widths.test.js tests/building-footprints.test.js tests/building-models.test.js tests/po-crate-pad.test.js; blender -b --python tools/blender/buildings/<name>.py then node scripts/building-footprints.mjs; npm run build:site && npm run smoke.
