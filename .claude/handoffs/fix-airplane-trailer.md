Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-trailer (Airplane #4), from trial/seventyfifth e2f11e4, main a6d9b44 merged. Job: PLANE-1 (.claude/tasks.md). Older notes: fix-airplane-north.md, fix-airplane-north-plan.md.

## Done
- A. Out of bay 1 by hand (4045a73 and after): scripts/solid-check.cjs planebay and planebayfull (pickup and tractor before the door): out, swung round twice, back in; 0 touches, 0 steps undone.
  Cured on the way: the solid check took the airplane for twice its size (js/vehicleglb.js, holders of a staged build decomposed); cylinder cart, trestles, sawhorses, yard bollards, wild flowers out of
  the way; planeClearWay drives parked vehicles aside (js/assembly.js); he holds it from behind its tail (PLANE_HOLDS). tests/airplane-bay.test.js.
- B. Trailer: tools/blender/vehicles/planetrailer.py (418 KB, limit 420), js/planetrailer.js (PLANE_TRAILER sizes, planeTrailerSet(m, { ramp, racks, jack, lid, chocks, straps, hook, ground })), kind
  'aircraft trailer' in js/trips.js, tests/planetrailer.test.js (every part held). Pictures: fix-airplane-trailer/planetrailer-*.jpg, sent to the coordinator; Jeremiah has not answered yet.
- From origin/fix/vehicle-looks, unchanged: look.py, machine-attach.js, js/vehiclesurfaces.js, js/surfaces.js, the OWN line of tests/vehicle-surfaces.test.js (a merge with it stays clean).
- Affected tests: one failure (that missing surface), cured; its test files, the airplane's and the vehicles' then 149 of 149; smoke 161 models, 0 errors. The whole affected run was not repeated after the cure and the reeds.
- 0. Only this: the lakeside reeds follow the new shore and stay off the gravel (js/realism.js).

## Next
B2. The coordinator's points on the trailer, not done: a strap with nothing in it must not stand up as a hoop (planeTrailerSet hides them unless asked, only the pictures showed them empty; wanted: rolled up on the post
  or flat over the cradle, he puts them on himself); the O of KELO is a diamond (look.py text() has resolution_u = 1); the spare's tyre is angular close up (tyre_on(..., 0, 14)). The file has 2 KB left of its 420.
  In D: the whole chain once live, 12 to 16 pictures of it for Jeremiah, looked at first. Order: C, D, 0, E. Join base: ask the coordinator (not trial/seventysixth). Performance #9 changes the end of roadSurfaceSteps in js/roads.js.
0. Shore, still open: hard dark edge gravel to snow; thin dark line from the gravel's west corner over the ice; ice on Low against main (at most +3 %). Also seen: foamA/foamB (js/realism.js) lie at the old z 8.6.
C. Wings that come off (nothing written yet). Pieces of a wing in js/buildmodels.js ultralightModel, left and right in turn (even = left, z negative): all of `wings`; `covering` 12 to 15; `fuel` 0, 1
  (tanks; the lines 2, 3 stay on the body); `electrical` 2 (left), 3 (right); the last of `instruments` (pitot, left). Put them into userData.wings.L / .R, groups at the origin, so the lists, the paint and
  half-built saves stay as they are. vglbApplyStaged needs them at rest while the file goes on: set them back first, then out again.
  Root: detail goes into existing nodes in tools/blender/vehicles/ultralight.py (centre may move 5 cm at most): lugs and pins on wings_0 to wings_3 (spars, z 0.38, y 1.635), brackets and a carry-through
  tube on the two cabin cross tubes (x 0.62 and -0.20, y 1.566), forks on the struts, a closed root rib with the fuel fitting on covering_12, 13. Pins as ctl_ nodes. Over the cabin the wings do not meet: a skylight as last covering piece.
D. The trip, new file js/planetrip.js. Worked out, not tried:
  - wing on the trailer: leading edge down, PLANE_TRAILER.wingX/Y/Z, underside outwards, struts folded along it at 0.18 and 1.0 m of the chord (the racks' pads sit between), propeller upright (blades level hit the wings);
  - stands in the hangar: along z at 5.5 u each side of bay 1's middle (the trestles are there now); the wing is lifted to y 4.5 u, turned over the body, let down; a tag line in his hand while it is up;
  - order: posts folded, ramp down, hook on, winch, chocks, straps, posts swung in, back in under the crane, wings, straps; the shore has a free circle for the whole airplane at x 30 to 38, z 6 to 18;
  - after posing racks or ramp `delete vsShapes[v.id]`, or js/vehiclesolid.js keeps the old shape (only `ramp` is a part it follows); its measured width is needed under the bridge;
  - the trailer needs its own parking place (8.6 m long, nothing chosen) and he asks Jeremiah for it (TRAILER_KINDS ask) and for a pickup.
E. Full gates, old saves (parked, half taken apart).

## Unverified
The trailer in the running game (only alone on a plate); frame times; old saves; the cylinder cart's new place (22.6, -20.8) pushed there live (its route tests pass).

## Commands
- export NODE_PATH=$(npm root -g); apt-get install -y python3-numpy; blender -b --python tools/blender/vehicles/planetrailer.py; node tests/machine-attach.js assets/models/vehicles/planetrailer.glb
- npm run build:site; LOG=1 JOBS=2 node scripts/solid-check.cjs planebay,planebayfull out.json (25 s)
- TAG=x CELL=800x520 COLS=2 HOW='{"racks":1,"ramp":1}' CAMS='back:215:20:0.8' node scripts/planetrailer-sides.cjs _site <dir> planetrailer
- OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs .claude/handoffs/fix-airplane-trailer/winter-shore.js 8954
- npm run test:affected prints dots only: an X is a failure (about 10 min)
