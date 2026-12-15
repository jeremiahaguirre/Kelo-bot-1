Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/world-integrity (draft PR #153), head after this commit; main 97f718d merged (590c3b4)
Also merged in: fix/std-blender-buildings 3df0c6e (b7aea76; farmland.js kept main's, LICENSES union, fence test
fixed 1d7488c) and fix/std-blender-kelo 35a2e8f (94511a6: roadSurfaceTopAt, siteTileHeightAt, keloFloorAt).
## Done (pushed)
- 9030fc1 snow on hills; 8eb255e soak test `npm run soak` (see scripts/soak/soak-world.cjs header).
- 616cc3e Door grid (item 3): js/scene.js pathDoorways/addPathDoorway/removePathDoorways/pathCarveDoorways; findPath
  opens cells along each doorway line clear by KELO_RADIUS, snaps waypoints to the door middle, steps in/out of door
  cells must be segmentClear. Vehicles' pathBlockedGrid untouched. js/buildingmodels.js BUILDING_MODEL_DOORS (metres,
  front doors) -> doorway from front+0.9 m to front-1.6 m; BUILDING_FOOTPRINT_GRID_LATER removed (house+Storehouse
  footprints on). tests/door-grid.test.js 50/50; without doorways 19-30/40 angled walks end outside.
  Live (built site, free will held via isBusy while idle): outside -> bed through the house door, 0.18 u from bed,
  min gap to house footprint 0.67 u, max 100 ms step 0.84 u, 0 page errors; bed route 13.5 ms (31.9 ms without, partial).
- df61e9c + c6f31d6 Colliders from bounds (item 3): modelFootprintBoxes/modelFootprintObstacles (buildingmodels.js),
  BUILDING_FOOTPRINTS format, 0.35-2.0 m over ground. Café street umbrellas: table+pole solid (canopy closed the café
  door spot). Live: door spot clear 0.99 u, café walk whole, 0 page errors. tests/model-footprint.test.js 2/2.
- Valley scan (scratchpad script, centre-sample): only real uncovered solid was that umbrella table. Parked machines
  already use model bounds (machinepark.js parkBody). Platform collider = drawn deck (kelo machine did the off-grid walk).
- test:affected 83/83 files (all picked) on 1d7488c+door code; build:site OK (55.6 MB).
## Next (in order)
1. Item 4 ground-as-drawn: make one `groundDrawnAt(x,z)` (keloFloorAt minus ice) in js/scene.js and point Kelo, wheels,
   bases, trees, snow at it; measure drawn-vs-used gap (raycast vs function). Spots probed live: (26.75,-68.6) a plate
   0.20 above his floor under a ~20 u structure (Workshop north yard; make it a walk surface or flush); (-1.8,5.61):
   the 24 cm step is NOT in the first 3 downward hits now (NetNode awning at 4.96, street light) - recheck with all
   hits; crane rail: no mesh named/labelled "rail" low on the ground - find it by geometry. Workshop floors: indoorTrip
   raycasts real floors (unverified live).
2. Item 5 light jitter on top of fix/perf-camera's steady light count. NOTE: 121f7c3 is "Straightening Kelo's long
   routes"; the light-count commit was not found under that id (5ea44be "Sky lighting refresh" is a candidate) - ask.
3. Seams/edges whole-map scan (criterion 10), then black-block note (fix/std-black-block fe00e57).
4. No-snap soak ONCE on a local trial merge (do not push): main + fix/std-vehicles2 a19e8eb + fix/std-no-snap 5b49a2a.
   Report teleport count + max jump in <=5 lines to session_014qc4kKzQXFKHik55Z8pNjP.
## Commands
- Door test: `node --test tests/door-grid.test.js tests/model-footprint.test.js`
- Live scripts: built on scripts/soak/boot.cjs (boot({root:'_site',port})); hold free will with state.isBusy=true once idle.
- Soak: `ROOT=<dir> PORT=8970 SEED=42 REAL_MIN=60 HIDE_EVERY_MIN=12 HIDE_MIN=3 OUT=x.json npm run soak`
- Bundle tests need `npm ci` (three 0.187) first.
## Note
- A stop hook asks to re-author commits as "Claude"; GEMINI.md 3 says commit as jeremiahaguirre - not rewritten.
