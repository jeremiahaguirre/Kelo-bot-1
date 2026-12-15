Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/std-blender-buildings (draft PR #143), head = the commit with this file; origin/main merged at eacb085 (merge it again first).
Blender export needs numpy for Blender's Python 3.12: `apt-get install -y python3-numpy` on a fresh machine.
Done (this machine):
- Main merged clean (eacb085); test:affected 65 files, smoke: 103 real models, 0 page errors.
- Bikes/e-scooter on town footpaths, 58fb502: SITE.townNoVehicles.smallVehicles=false; inTownNoVehicles(x,z,pad,small) false on townFootpathAt (main_street + paths); tests/town-no-vehicles.test.js 4/4. Routers don't call it yet (driving machine).
- PO crate pad, 3df0c6e: po_crate_pad.py, shipping_crate.py -> GLBs + footprints; js/cratepad.js (poCratePadSpot/Put/Take, state.poCrate); SITE.poCratePad slab (18.03,-1.2), spot (18.11,-1.2) ry PI; yard middle row = forklift aisle (YARD_SLOTS now 4), turning circle (37,-1.2) r 3.2; onCratePadWay in js/vehicles.js (repark + overflow skip). Live: slab top 0.048-0.094 u over ground, 0 obstacles on the way, 0 page errors. tests/po-crate-pad.test.js 4/4.
- Loading bays + trolley, 5d231c5: loading_bay.py, trolley.py; js/loadingbays.js (loadingBayRun(shopKey, what), state.trolleyAt); SITE.loadingBays west (-40.10,-1.22, ry -0.0615; cafe, museum), east (12.6,-4.1; cyber, post_office). Wind sock moved to (-37.5,3.9). Live run to the cafe (free will paused): true in 254-328 s, trolley never in a building or near an obstacle, parked home, 0 page errors; headless 0.47 fps so per-frame smoothness unproven. tests/loading-bays.test.js 3/3; building-footprints test allows 1-box props.
- Bridge site measured and reported (no build): rail top 1.93 u at z -180; ramps need 167 u (8%) each side; reroute leaves 33/50 u; proposal sent (cross E-W at z -178, ramps to x -50 and NE to ~(250,-240)).
Next:
1. Wait for the coordinator's bridge answer (session_014qc4kKzQXFKHik55Z8pNjP); then Blender bridge (LA on only), test failing on any overlap with platforms/plant/plant_loop/plant_exit.
2. Shop exteriors and light fixtures as Blender models (Jeremiah's rule). Lights: change intensity only, never add/remove/hide a light (light count is in the shaders). Wait for the perf-camera machine's commit (fix/perf-camera) holding the light count; the coordinator sends it. Start from js/scene.js build functions of cafe/cyber/post_office and tools/blender/buildings/kb.py lamp().
3. Pass Road: 6.5 m section from (66,-32), extend haul_road to it (Workshop wing corner 3.6 u from (65.5,-26)), widen pass_road to 10.4.
Waits on: forklift run to the crate pad and anything calling loadingBayRun (driving / behaviour machines); house + Storehouse door grid (world-integrity).
Open findings:
- A pickup in yard slot (21.4,2.2) spans x 17.45-26.85 and would overlap the scooter dock (18.2,3); pickups in column 2 reach x 33.85, past the yard (32.2). Not fixed.
- walkTo (js/landscape.js) returns true when he reaches any targetPos another routine set meanwhile; loadingBays uses its own check.
- pass_pad_south overlaps the Workshop wing wall and the forklift rack (from the last handoff, unchanged).
- Barn stash was lost (coordinator: leave the barn).
Commands: node --test tests/po-crate-pad.test.js tests/loading-bays.test.js tests/town-no-vehicles.test.js tests/building-footprints.test.js tests/parking.test.js; node scripts/building-footprints.mjs --check; blender -b --python tools/blender/buildings/<name>.py then node scripts/building-footprints.mjs; live harness pattern: serve _site, cache off, pause free will by stubbing decideNextAction/runFamiliarRoutineTick, wait for !isBusy && !isPracticing && !riding.
