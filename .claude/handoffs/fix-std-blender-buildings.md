Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/std-blender-buildings (draft PR #143), head 9f597c0 (+ this file); main merged at f5c2c00 (origin/main is now d96a912: merge it first).
Done:
- 6 building GLBs (PO, cafe, NetNode, house, Storehouse, Museum) with proportions fixed; tests/building-models.test.js.
- Roads at real width, 18b88cb: two-lane 6.5 m, single 3.5 m, Farm Rd 5 m. Live: no obstacle inside, 0 page errors. tests/road-widths.test.js. Workshop Rd clears yard slot (28.4,2.2), f96872d.
- Footprints, 0d8a902: kb.finish writes assets/models/buildings/<name>.footprint.json (pieces under 2 m; door leaves/thresholds marked kb.walk_through). scripts/building-footprints.mjs -> js/buildingfootprints.js (BUILDING_FOOTPRINTS, model metres). js/buildingmodels.js buildingFootprintObstacles adds them as obstacles. tests/building-footprints.test.js.
- House and Storehouse footprints are NOT obstacles yet (61c57dc): the 1.125 m door less KELO_RADIUS+PATH_MARGIN (0.73 u a side) leaves no path cell; the walk to the bed went partial. The world-integrity machine owns how the grids take them.
- No vehicles in town, b1f4261: main_street walkOnly; town_bypass (3.5 m) pts (17,-5.6),(17,-28),(-40,-28),(-46,-8.14). SITE.townNoVehicles / TOWN_NO_VEHICLES / inTownNoVehicles(x,z,pad,small), smallVehicles flag (strict; Jeremiah to decide). Pit -> (0,-35); scooter dock -> (18.2,3); ambient town car removed; reparkOldVehicles moves in-town vehicles to the yard. tests/town-no-vehicles.test.js. Live: bypass obstacle-free, 0 page errors, no vehicle in town after load.
Next:
1. Merge origin/main; npm run test:affected; npm run build:site && npm run smoke (stop any server on :8931 first).
2. Post Office crate staging pad beside the PO on the yard side (x > 16.5, z about -1..3, keep the scooter dock at (18.2,3) and the bypass start clear): Blender crates + pad (tools/blender/buildings/), collider from its footprint, room for the real forklift to approach and turn. Tell the coordinator the commit (the driving machine rewires the forklift run).
3. Loading bays at each end of Main Street (west: near (-34,-5); east: the yard) and a Blender trolley; Kelo walks goods in (cafe, NetNode, Museum). No vehicle parks on the street.
4. Pass Road: start its 6.5 m section at (66,-32) and extend haul_road to it. The Workshop wing corner is 3.6 u from (65.5,-26). Then widen pass_road to 10.4 and run scratchpad roads2-style checks.
5. Station bridge (LA on only; old road without LA): Jeremiah wants a BRIDGE, 6.2 m clearance, real-grade ramps.
   - Measured: the east platforms run unbroken z -18..-163 at x 118.2..124.6, and the track top is 1.22 u.
   - Find a site near the reroute (84,-150)->(90,-180)->(130,-180)->(182,-172) with about 100 m ramps.
   - Measure clearance (>= 1 m, 0 overlaps) to the asphalt plant footprint, its working/turning area, its access road (plant_loop, plant_exit) and the platforms.
   - Send max 5 lines to the coordinator before building; add a test that fails on any overlap.
Waits on: the LA kerb (LA_CURB 0.15->0.30) until the coast and Hollywood branches merge; benches (workbench/weldstudio/assembly heights) and step-by-step interior climbing until no-snap and vehicles2 merge; router one-way/no-town logic and live drives (driving machine).
Open findings:
- pass_pad_south already overlaps the Workshop wing wall and the forklift rack.
- The Helipad Lane level crossing runs through North Yard Station's platform (LA on).
- walkin3 checker flags front-line crossings outside the house width (false positives); a real walk to the bed after 61c57dc was not rerun; only the planner path was checked (complete).
- Stash "wip barn staged model" holds the barn GLB, staged-piece code and the quantize plan.
Commands: node scripts/building-footprints.mjs --check; node --test tests/building-footprints.test.js tests/town-no-vehicles.test.js tests/road-widths.test.js tests/building-models.test.js; rebuild a model: blender -b --python tools/blender/buildings/<name>.py then node scripts/building-footprints.mjs.
