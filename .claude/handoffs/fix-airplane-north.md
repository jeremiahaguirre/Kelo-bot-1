Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-north, code at ae17d0e, origin/trial/sixtyfifth merged (35aad33). Job: PLANE-1 (.claude/tasks.md on main). Sizes and plan: fix-airplane-north-plan.md.

## Done
- Dock pocket (js/scene.js segmentInLake): the ice-edge limit was measured from the wrong end of the walk. The depth rule is not loosened.
- The shore on Jeremiah's red line: SITE.southShore.line (js/sitedata.js), siteShoreZ / siteLakeZ there; siteNewBeach, siteSnowHolds,
  siteShoreGlsl (js/siteterrain.js); land and distance grid (js/plants.js); SHORE_PATCH, fine ground x 90 to 144 (js/scene.js); sea depth map wider.
- Gravel: shore_apron (circle at 53.5, 11.8, radius about 14) and boat_lane (x 24) in js/roads.js, flag `apron`. Moved out: dock, berths,
  BOAT_LAUNCH, lake trips, swimming, land fill. Trailer place (46.5, 10.8) is now (77, 16.6).
- Measured on ae17d0e (solid-check): 12 of 12 walks, 0 touches; a rig as long as pickup + trailer once round forwards, 0 touches, z 2.5 to 24.1.
- Before the last smoothing: old save with boats, trailer, fill in the old water: all on fitting places, 0 page errors.
- Bridge, drawn, LA on: lowest face 8.66 u over the road, ramp walls 17.6 u apart (53.2 to 70.8).
- Pictures, same camera and hour: fix-airplane-north/shore-red-line.jpg, after-summer-above.jpg, after-line.jpg. The coordinator shows them to Jeremiah.

## Next: the shore
1. Tests: full run on ae17d0e, clean checkout: 3254 of 3256. haul-no-jump (a fill in the old water) mended in c03a059, 4 of 4. OPEN:
   tests/yard-slots.test.js:103, "the spot an old save's third pickup took live". Cause not looked for; perhaps the gravel or boat lane counting as road.
2. Dark band with a hard edge on the land, upper right of after-summer-above.jpg (1200..1430, 30..220): NOT on trial/sixtyfifth at the same hour,
   but there on 35aad33 (this branch with the first shore), so it came with this branch. Shadow or ground: not found.
3. Hard edges in the lake, lower right (1410,810 and 900,790): probably the ends of SEA_DEPTH_BOX (js/realism.js, z 42 and x 140), not checked.
4. The asphalt (east_road, starts 65, 5.2) ends in a slanted edge on the gravel: a straight cut with a kerb or feathered gravel (js/roads.js roadJoined).
5. Boat trip: home in 1 of 4 runs, must be every time. After winching he stands at (26.3, 19.3), door at (21.6, 16.4); findPath goes straight
   through the parked pickup, which is not in worldObstacles. With Solid world #2; that the last check stops him
   is not traced. FIRST try it with af6da38 (fix/solid-vehicles, Driving #29: he counted as arrived 0.9 u early, solidArrival).
   On trial/sixtyfifth it failed too, earlier, in the 1 run I made ("can't get over to the Rowboat").
6. 0.2 s touch at (-4, 3), 7.6 cm, in one of the shore runs; 0 in the run on ae17d0e.
7. Not done: frame time against main (High, Low), smoke and old save on ae17d0e, build:web, ice edge and swimming live, take-off run
   (js/assembly.js planeCircuitFor starts over land now), GEMINI.md status.
- Winter ice as a checkerboard from above: the same on trial/sixtyfifth, so a bug of its own.
- Pickup at (62, 2) and (32, 3.8): on trial/sixtyfifth too, with Driving #29.

## Next: the airplane (order of the coordinator's brief, none begun)
A. Out of the bay by hand: js/scriptmoves.js and fix-solid-moves-airplane.patch on origin/fix/solid-moves; it needs js/vehiclesolid.js, not on this branch.
B. Trailer in Blender (7.0 m deck, 1.6 m tongue, 2.55 m wide; winch, ramp, straps, chocks, padded wing racks), colliders, measuring test.
C. Wings that come off the one model: split covering, electrical, instruments at the root (tools/blender/vehicles/ultralight.py, js/buildmodels.js).
D. The trip: hangar20T, stands, winch, back in, bridge, north20T, field, landing, his choice of hangar, home; saved at every stage.
   Pallet places (31.4 to 36.2, 10) lie in front of bay 1: check them against the trailer's way in. Then the brief's point 6.

## Commands
- export NODE_PATH=$(npm root -g); JOBS=2 node scripts/solid-check.cjs shore,shoredrive,rigturn,boattrip out.json   (SITE=<other _site>)
- OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs <script.js> <port>; shots.js: pictures (replace TAG)
- SHORE=1 node scripts/live-old-save.cjs <old _site> _site; VIEWS=shore,shoreside node scripts/perf-two-builds.cjs <old _site> _site high 8
