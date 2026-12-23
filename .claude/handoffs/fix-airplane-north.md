Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-north, trial/sixtyeighth 0d5b6863 merged. Job: PLANE-1 (.claude/tasks.md on main), Airplane #3. Sizes and plan of the airplane: fix-airplane-north-plan.md.

## The shore: done
- Shape: Jeremiah's red line (SITE.southShore.line, siteShoreZ, siteLakeZ), approved 2026-12-23. All gravel inside their second line: js/roads.js SHORE_GROUND
  (outline, ruts, notch between hangar and Workshop), SHORE_GROUND_GRID, shoreGroundEdge, one road `shore_ground` of kind `area`, last in KELO_ROADS. SHORE_WAYS / onShoreWay: nothing parks there.
- Dark band: a trench up to 6 u deep where 12 and 24-unit ground tiles met the finer ground (js/scene.js siteTileGround; js/quarry.js uses it too).
- Straight lake edges: depth map fades to 8 at its south end, deep water lets nothing through (js/realism.js waterDeepA).
- Asphalt: flush concrete beam across an end that meets gravel, last row comes down onto it (js/roads.js).
- BUG-253: js/weather.js iceMaterial (two maps mixed by place). The water is not drawn once the ice is 15 cm (lakeWaterMesh).
- Ice test, walk on the ice, rowing: as far out as before from where the lake begins now.
- Boat trip: it failed when he left his scooter at the head of the lane; the rig now comes round facing north and also stops short of the road (js/trips.js).
- Pictures: fix-airplane-north/gravel-*.jpg.

## Numbers (final build, against main)
- Boat trip home 5 of 5 (seeds 1, 2, 3, 4, 7); walks 12 of 12, 0 touches; rig round 0 touches; swim, ice outing from two places, one flight: done, 0 page errors.
- Drawing the picture (software GL): shore High -6 %, Low 0 %; ice High -9 %, Low +11 % (62 against 57 ms, before the roads were drawn first); town High -7 %. Script time of a frame -6 to +16 % (at most 1.2 ms).
- Smoke 161 models, 0 errors; old save from main: boats, trailer, fill on fitting places, 0 errors. build:site, build:web ok. Full tests 3301 of 3302 on 8126a50a; the one (wading, old shore at z 8.3) mended in 2c33f38f, 24 of 24.
- Open: pickup touches at (62, 2) and (32, 3.8), on trial/sixtyfifth too (Driving #29). No graphics card measured.

## Next: the airplane, new branch fix/airplane-trailer from here
A. Out of the bay by hand: js/scriptmoves.js and fix-solid-moves-airplane.patch on origin/fix/solid-moves; it needs js/vehiclesolid.js (fix/solid-vehicles).
   2026-12-23: fix/solid-moves 3fed2a2b says ready. Start by merging the newest trial that holds it, then apply the patch, then prove it live out of bay 1.
B. Trailer in Blender (7.0 m deck, 1.6 m tongue, 2.55 m wide; winch, ramp, straps, chocks, padded wing racks), colliders, measuring test. Jeremiah 2026-12-23: the same
   attention to detail as the skins: real parts and proportions, wing roots and struts joined, a test that every part touches the next, close-up pictures before it goes live.
C. Wings that come off the one model: split covering, electrical, instruments at the root (tools/blender/vehicles/ultralight.py, js/buildmodels.js).
D. The trip: hangar20T, stands, winch, back in, bridge, north20T, field, landing, his choice of hangar, home; saved at every stage.
   Pallet places (31.4 to 36.2, 10) lie in front of bay 1; HEAVY_POST_PALLETS (43.5, -2) beside the hangar.

## Commands
- export NODE_PATH=$(npm root -g); JOBS=4 node scripts/solid-check.cjs shore,shoredrive,rigturn,boattrip,swim,onice,onice2,flight out.json   (SITE=<other _site>, SEED=n; his own tasks inside `own`)
- OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs <script.js> <port>; shots.js: pictures (replace TAG)
- PIXELS=1 [WINTER=1] node scripts/perf-two.cjs <old _site> <_site> high shore,lake,ice 7 (45 s to settle); SHORE=1 node scripts/live-old-save.cjs <old _site> <_site>
