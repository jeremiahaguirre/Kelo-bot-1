Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 9; main merged at 63decd9 = main 37724074; head c2ce968 + this file)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs -> qa-results-workshop qa/workshop-audit/casting-r9-2026-12-15 (c4d3920, 766c169; README has the numbers).

## Done (round 9)
- 2a36395 live: GM-2-5AX job, casting off the AS/RS (BAY A-07) -> bay 1 -> forklift -> P/D A1 (pallet 38.1,-39.1)
  -> Clamping, Milling, left running. 0 forklift hits / 56 drawn poses (recheck.cjs, fresh load), 0 page errors.
- 593db29 js/forklift.js flWaitingPallet/flStagePallet: the pallet is drawn in bay 1 when he loads it, and the
  forklift lifts that same one; "down at P/D A1" wording. tests/forklift-supply-pallet.test.js (0/1 before). NOT live.
- 4a3b41c js/machines.js wsMigrateDownWait: old downWait entries -> kept+upstairs, off unstoredItems; stale ones
  dropped. tests/north-heavy-oldsave.test.js (failed before). downWait never reached main.
- c2ce968 jib (coordinator "jib ok"): tools/blender/workshop/pillar_jib.py -> assets/models/workshop/pillar_jib.glb
  (+ pillar_jib.json; CC0 in assets/LICENSES.md). Sourced: ABUS VS example 3.2 t, 5 m jib, 3 m lift, 360 slew (web
  search text; abuscranes.com is a proxy 403, not read). Rest est. Arm underside 3.62 m, top 3.92 m (GM-2-5AX 3.48 m,
  deck 2 underside 4.24 m). Named: base__pillar_solid, jib_arm, jib_trolley, jib_hook. js/workshopnorth.js NORTH_JIB
  { x 0.3, z 10.4 local, tableSpot (-3.376, 15.096) }. tests/north-jib-glb.test.js 4/4 (2 failed before NORTH_JIB).
  Pillar spot: forklift runs to A1 and A2 plan ok with it (pillarspot.cjs). test:affected 33 files passed.

## Next (coordinator conditions, all binding)
1. Draw the jib in the north building: load NORTH_JIB.file like NORTH_GLB_FILE (js/workshopnorth.js:625), place at
   NORTH_JIB on floor 1, parked arm pointing south (+z, over the P/D strip, no machine under it). Collider from
   base__pillar_solid bounds into northFloorObstacles(1) and flWorldObstacles (the forklift must see it); re-run
   pillarspot-style planning of A1/A2 with the real collider. Procedural fallback if the GLB fails.
2. Rig: like wsCraneRigs/wsCraneLift (js/workshopbuilding.js after wsFrameTick): moves only while Kelo holds its
   radio remote (holder on the pillar, base remote_holder at 1.25 m), slew/trolley/hook speeds est., end stops
   trolley 0.75-4.75 m. Test it stays parked under build/job flags (copy tests/workshop-cranes.test.js loadReal).
3. Casting: give bigCasting a weight below 3 t and the table's 2,722 kg (DirectIndustry text, unverified on haas)
   with the source in a comment. NO published weight found for a ~1.5 m bronze propeller casting (searched): mark est.
   Carry it on a skid sized to its footprint (drawn 1.49 x 1.62 m: model work box js/machinemodels.js:1491) instead
   of the 1.2 x 1.0 pallet; the forklift's 2 t (est. derating at a 0.81 m load centre ~1.2 t) must cover it.
4. Clamping step (js/cnc.js:391): Kelo walks to the jib, takes the remote, slews/runs the trolley over P/D A1, hook
   down, slings the casting (he rigs it physically), lifts, slews to tableSpot, sets down, unhooks, parks, returns
   the remote. Gantry must be parked at the back (u.gantry) first. Measure: hook/load never inside the machine's
   meshes except the table, nothing clips deck 2. Fail-first test, then ONE live run that also re-proves 593db29
   (start from qa casting-r9 castrun.cjs; fix its cameras: y < 6 inside the north building, roof cut).
5. Item 2 (walk surfaces): coordinator: leave it until fix/world-integrity (addWalkSurface) is on main; don't copy.
## Open: 10 t Workshop crane lift unseen live; live shots 02/03 of round 9 missed (camera inside walls).
## Commands
npm ci; node --test tests/north-jib-glb.test.js tests/forklift-supply-pallet.test.js; npm run test:affected
PYTHONPATH=<numpy for py3.12: pip --target> blender -b --python tools/blender/workshop/pillar_jib.py
live: KELO_ROOT=$PWD/_site node <qa>/casting-r9-2026-12-15/castrun.cjs <outdir> (needs lib.cjs next to it)
