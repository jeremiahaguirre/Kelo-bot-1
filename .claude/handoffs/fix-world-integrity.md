# Handoff: fix/world-integrity (branch from main d9d0ef6)

## Done (pushed)
- 9030fc1 Snow on the hills: `applySeasonToGround` in js/seasons.js for northPatch, farLands, every valley tile
  (scene.js siteValleyBuildLevel applies it to late-built tiles; quarry.js siteRefreshValley keeps the snow-free base).
  Re-applies when the lake freezes/thaws. Winter white share: tiles 0% -> 96-100%, northPatch 0% -> 94%, island 93% same;
  repaint 10-14 ms. tests/snow-hills.test.js 4/4 (3 fail without the fix). Full npm test 796/796.
- 8eb255e Soak test `npm run soak` (scripts/soak/soak-world.cjs, boot.cjs, world-page.js); header documents command and rules.
  Warp x10 is the max at which the fixed-step sim keeps up (KELO_SIM_MAX_STEPS 10, dt cap 0.25); 1 game day = 72 real min.

## Soak results on main d9d0ef6 (seed 42, 60 real min, 0.84 game day, 161,518 frames, 0 page errors)
- 29 Kelo teleports, all driveVehicle (vehicles.js:888): mount snap `state.botPos = {x: v.x, z: v.z}` after an unchecked
  waitForArrival (largest 376.9 u, walk to the scooter timed out far away) and 5.4 u exit jump to boardingSpot; goBoating
  snaps the rowboat back to the dock (11-25 u). Owner: driving machine (fix/std-no-snap).
- fix/std-no-snap head 1380e6a does not build: duplicate `arrivedAt` (postoffice.js:49, landscape.js:403). A no-snap soak
  (local rename only) was killed by the usage-limit restart at 19.5 min: 16 kelo-set-jumps by then. Rerun it.
- Driving in town: tripOnRoad (trips.js:160) treats the whole TOWN rect as road. 9 in-town drives (scooter, bike, pickup).
  Owner: driving machine. Town zone/scooter dock: buildings machine (rule 58fb502 inTownNoVehicles(x,z,pad,small)).
- Trees: 0 moved, 0 duplicated, 0 NaN; tree meshes stable. Geometries/textures flat 883/99; objects bounded 3.4k-4.7k;
  heap 111 -> 290 MB in steps (performance.memory is bucketed; no geometry/texture growth). Not proven a leak.
- "Machine in the Post Office": NOT reproduced. Parked vehicles' real bodies clear every building (probe). The chunk LOD
  proxy (chunks.js, name chunkProxies) sits over the Post Office chunk and is excluded from the scan. Untested idea: a
  merged proxy can keep a copy of a removed/hidden machine until the rolling check dirties that chunk.
- Stuck rule fired once (to NetNode, routine "NetNode Internet Cafe"), rowboat drawn jump 51.6 u on mount.
- Mountain bike measures 7.3 u long (4.5 m) in parkprobe: vehicles-models machine.

## Next (coordinator's list, in order)
1. Rebase/merge a main that has 58fb502 (inTownNoVehicles); world-page.js already calls it when defined.
2. Rerun soaks: before (main) vs after, 2+ seeds, 120 min, HIDE_EVERY_MIN=20 HIDE_MIN=4. Report counts.
3. Item 3: bounds->collider path for NON-building models (props, platform at x~122, standing/parked machines) in the
   BUILDING_FOOTPRINTS format (fix/std-blender-buildings 0d8a902); house/Storehouse door grid (61c57dc): real doors
   passable, test Kelo walks through each door. Push early, send commit to coordinator (kelo + perf-camera need it).
4. Item 4 ground-as-drawn: build on fix/std-blender-kelo 35a2e8f (roadSurfaceTopAt, siteTileHeightAt, keloFloorAt);
   one shared function for feet/wheels/bases/trees/snow; measure drawn-vs-used gap; spots (-1.8,5.61) 24 cm,
   (26.75,-68.6) 20 cm, crane rail, Workshop floors.
5. Item 5 light jitter: start from fix/perf-camera's steady light count (never add/remove/hide lights).
6. Seams/edges scan (AAA criterion 10), then the black-block note (fix/std-black-block fe00e57).

## Commands
- Build to a side dir while soaks serve _site: `KELO_SITE_DIR=<dir> node scripts/build-site.mjs`
- Soak: `ROOT=<dir> PORT=8970 SEED=42 REAL_MIN=60 HIDE_EVERY_MIN=12 HIDE_MIN=3 OUT=x.json npm run soak`
- Snow screenshots used a preset camera: `CAMERA_PRESET_VIEWS.__snow=[tx,ty,tz,px,py,pz]; state.cameraMode='__snow'`.
