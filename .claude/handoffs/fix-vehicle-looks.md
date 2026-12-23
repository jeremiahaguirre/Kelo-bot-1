Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/vehicle-looks (Vehicle looks #1), from trial/seventyfirst 2ad2422. LOOK-6, BUG-254 (vehicles' part), BUG-255.
Jeremiah 2026-12-23: "I want the same attention to detail you are giving the skins to all machines and vehicles".

## How it works
- tools/blender/vehicles/look.py is the detail kit on top of vkit.py: shapes (box, prism, loft, lathe, rail, hose...), what machines have (door, louvre, lamp, seat, steering, lever, ram, crawler, belt, conveyor, grating, railing, wheel with tread, sign, text), boat hulls. `begin()`, `on(empty)`, `at(...)`, `both()` (left side mirrored, lettering still reads right), `finish(name)`.
- Small coloured things (decal_, knob_, lever_, lamp_, bit_, screen) become one mesh a part, `bits`, coloured at its corners: one draw, no shadow. Metals that look alike are one material (SAME); `same(steel='frame_dark')` for a small part. A lone flat face: flat() / quad().
- Files: normals as signed bytes (pack; js/vehiclesurfaces.js makes them floats again on loading). finish() refuses 420 KB and more. Budget about 15,000 to 17,000 triangles; it prints which script lines cost most.
- Needs `apt-get install -y python3-numpy`. Build: blender -b --python tools/blender/vehicles/<name>.py
- Pictures: NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:share[:x:y:z],... CELL=900x600 COLS=2 node scripts/vehicle-sides.cjs <site> <out> <name>. Rebuild the site when js/ changed; a new .glb can be copied into it.
- Outline: node scripts/vehicle-outline.cjs <old.glb|dir> <new.glb|dir> <name> (the slices of js/vehiclesolid.js). A long triangle counts in every band of height it spans.
- Held together: node tests/machine-attach.js <files> (copied from fix/machine-looks, plus one line for `bits`: expect a merge conflict, keep this one). tests/vehicle-holds.test.js: DONE = none loose; tests/vehicle-holds.json = how many the others had, may not rise. Take a finished one out of the json and add it to DONE.
- The seat must be the only thing in material `seat` (it slides for him). Marks, ctl_ pivots and node names stay as in the old script.

## Done (sheet 1: .claude/handoffs/fix-vehicle-looks/sheet-1-before-after.jpg, its look approved, see above)
- Paver, crusher, screening plant, kayak, canoe, balloon (wicker is a new surface in js/surfaces.js).
- BUG-255: js/heavykit.js hvRimGeos, disc and barrel faced inward; every code-drawn wheel had a hole.

## Asked by the coordinator on sheet 1 (2026-12-23, none of it started)
Jeremiah through the coordinator: "Yes, this is the level for all vehicles" (the look, LA ones too; not going live). A sheet after about every six.
1. Kayak: parked, the paddle hangs in the air. Shaft on the coaming or a blade under the deck cord (the parked pose is js/gearmodels.js rowboatOarPose, not the file); the canoe's the same way. tests/vehicle-holds.test.js lets it pass through HELD ('vehicles/kayak': /^paddle/): test the parked pose, a loose thing rests at two places.
2. Balloon: the flame is a flat cone off the middle (drawn in js/gearmodels.js hotAirBalloonModel, scaled by js/flight.js). A real flame from both burners' middles (the file has them at x -0.15 and 0.15): narrow, blue at the coil, yellow above, soft, see-through, only while it burns, no new lamp.
3. Merge trial/seventyfifth e2f11e41 before measuring. Frame time Low and High at the yard, quarry and boathouse, at most 3 % over the live game; the six on Low; the paver driven once in the checker.

## FIRST: the 3 % limit is at risk
- scripts/vehicle-frame.cjs, the six remade ones filling the view and nothing else drawn (software GL, 2026-12-23, medians of 40 frames, old and new in turns): High 116.7 -> 173.8 ms, Low 103.5 -> 153.9 ms; calls 145 -> 164, triangles with shadows 41,094 -> 145,224. No normal view of the game measured yet: do that first (scripts/perf-areas.cjs leaves drawing out, so not with that one).
- Not tried yet: fewer casters (only the big shapes of a part throw a shadow), a plain far version past some 25 m (the drawn model is still there, hidden), fewer triangles on Low. Then the next vehicles.

## Next
1. Low-loader: its tractor is drawn in code (js/lowloader.js, 42,764 triangles with the trailer, 91 draws). Idea, not tried: a `body` node with its own real tractor in lowloader.glb. Trailer plain, winch and ramps thin.
2. Roller, tandem roller, helicopter, pickup, dump truck / mixer / grain truck (BUG-254: the cab step hangs in the air; each its own cab), combine, snowmobile, grader. Then a sheet.
3. The rest: tractors, dozer, excavator (loose grousers), bike (reflector and cranks loose), rowboat (stern and rim thin), LA: sedans, bus, food truck (flat black windows, boxes; the wheels come from code), car carrier, e-bike, scooter. Chore mower and snow blower (assets/models/buildings/chore-*.glb) not looked at yet.
4. Before READY: Low, merge main, full gates, old save, build:web, smoke.

## Checked
- Checker old and new alike: quarry, boardwork1 (new part: paver, rollers, grader), board1, board2: 0 touches from these models. boardwork2 (combine, grain truck, snowmobile, helicopter, tractor) never run.
- Seats, grips, marks and sizes: the vehicle files' tests, 160 of 160.

## Not verified
- Frame time in a normal view of the game; Low by eye; any of them in the running game by eye (pictures are of the model alone on a plate); a real graphics card; phone; old save; full gates; paving with the paver; his hands on the new levers seen live.
- Details beyond the data sheets are estimated (said at the top of each script).
