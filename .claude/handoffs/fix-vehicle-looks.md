Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/vehicle-looks (Vehicle looks #1 to #3), trial/seventyninth b335b06 merged. READY: the first six, BUG-255 and the budget at dfbb93fe, full gates there on a clean checkout: 3642 pass, 0 fail, both builds, smoke and old save 0 page errors. LOOK-6, BUG-254 (vehicles' part).
Jeremiah 2026-12-23: "I want the same attention to detail you are giving the skins to all machines and vehicles".
## How it works
- tools/blender/vehicles/look.py is the detail kit on top of vkit.py: shapes (box, prism, loft, lathe, rail, hose...), what machines have (door, louvre, lamp, seat, steering, lever, ram, crawler, belt, conveyor, grating, railing, wheel with tread, sign, text), boat hulls. `begin()`, `on(empty)`, `at(...)`, `both()` (left side mirrored, lettering still reads right), `finish(name)`.
- Small coloured things (decal_, knob_, lever_, lamp_, bit_, screen) become one mesh a part, `bits`, coloured at its corners: one draw, no shadow. Metals that look alike are one material (SAME); `same(steel='frame_dark')` for a small part. A lone flat face: flat() / quad().
- Files: normals as signed bytes (pack; js/vehiclesurfaces.js makes them floats again on loading). finish() refuses 560 KB and more. Budget about 15,000 to 17,000 triangles; it prints which script lines cost most.
- Needs `apt-get install -y python3-numpy`. Build: blender -b --python tools/blender/vehicles/<name>.py
- Pictures: NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:share[:x:y:z],... CELL=900x600 COLS=2 node scripts/vehicle-sides.cjs <site> <out> <name>. Rebuild the site when js/ changed; a new .glb can be copied into it.
- Outline: node scripts/vehicle-outline.cjs <old.glb|dir> <new.glb|dir> <name> (the slices of js/vehiclesolid.js). A long triangle counts in every band of height it spans.
- Held together: node tests/machine-attach.js <files> (copied from fix/machine-looks, plus one line for `bits`: expect a merge conflict, keep this one). tests/vehicle-holds.test.js: DONE = none loose; tests/vehicle-holds.json = how many the others had, may not rise. Take a finished one out of the json and add it to DONE.
- The seat must be the only thing in material `seat` (it slides for him). Marks, ctl_ pivots and node names stay as in the old script.
## Done (sheet 1: .claude/handoffs/fix-vehicle-looks/sheet-1-before-after.jpg, its look approved, see above)
- Paver, crusher, screening plant, kayak, canoe, balloon (wicker is a new surface in js/surfaces.js).
- BUG-255: js/heavykit.js hvRimGeos, disc and barrel faced inward; every code-drawn wheel had a hole.
## The budget (every further vehicle follows it)
- scripts/vehicle-budget.mjs <file.glb>, run by look.py finish() (about a minute): 1 faces nobody can see go out (joints that need them keep them, tests/vehicle-holds.test.js); 2 only fronts are drawn: backs that can be seen get faces of their own; 3 three plainer lists over the same corners from 36, 16 and 7 dots a metre, at most 0.4 dot off; 4 which shapes throw a shadow. js/vehiclebudget.js reads it: the list is chosen at every draw by the camera that draws; one shadow shape a part, only in the shadow pass. o.geometry is always the near shape: colliders, rays and outlines do not depend on the lens.
- Limits: 19,000 triangles near (aim at 15,000), 560 KB, middle list at most 0.7 of near (tests/vehicle-budget.test.js). Skins with something a few mm on or behind them: name in WHOLE or THIN in the script. What moves against the body is a node of its own.
- Not gone through (their owners): forklift, ultralight. LA vehicles: another loader, no lists read yet.
- Proof of the look: scripts/vehicle-same.cjs <old site> <new site> <out> <names>. Cost: scripts/vehicle-views-cost.cjs high|fast <site>... (his parked vehicles, whole pictures).
- Measured 2026-12-23, software drawing, 960x540, against the trial without this work (same places): High yard +0.1 %, heavy yard +0.2 %, quarry +2.9 %, boathouse -0.6 %, balloon +0.3 %; Low yard -2.2 %, heavy +0.3 %, quarry -1.3 %, boathouse +2.3 %, balloon -1.1 %. Against live: quarry, boathouse, balloon -6.3 to +2.2 % on High and Low; in the yards live parks other vehicles in the picture, so no fair number. The six filling the view: High +7 %, Low +4 % (was +49 %).
- Changed to the eye: the sun now comes in through cab glass (glass threw a black shadow).
## Sheet 2, begun (the coordinator's order; ONE sheet of all of these, before and after, front, side, back, close)
- DONE: low-loader, 3b6e40b (18,928 triangles, 530 KB, nothing loose). The tractor is in the file now (body, door, wheel_FL/FR/R1/R2, controls and marks), so are the trailer's wheels (wheel_T1 to T3). Its two drive axles moved to x -0.2 and -1.5 (js/lowloader.js too): at -1.2 and -2.55 the last tyres stood inside the trailer's neck and deck. The neck's front corners are cut off so it clears the cab folded 60 degrees (test). The fenders on the rear deck are gone: a tracked machine drives through there.
- tools/blender/vehicles/truckkit.py, for every road truck: K (cab sizes), steer_wheel, dual, cab, door_side, door_node, inside (seats, dash, gauges, column, pedals, marks; shift='pad' or 'lever', hoist=(name, x, y, z)), west_coast_mirror, tank, steps_on (treads on hangers that reach the tank or the frame: BUG-254), stack, fender, mudflap, axle_beam, leaf_springs. Dump truck, mixer and grain truck next: each its own hood, chassis and body on it, their old numbers for K stand in their scripts. Axle beams must reach the wheel's disc (about its z), the cab needs mounts on the frame, or the checker calls them loose.
- Triangles go fast on trucks: a dual costs about 440, a steer wheel 650, cab and inside 2,800, a door 330. b=0 on what is small or hidden. The printed lines are the script's own, the kits are skipped.
- scripts/vehicle-budget.mjs writes the same bytes once (wheels of two axles): with share=True in finish(), 660 KB became 532.
- Low-loader live (built site, twice): he boards, drives, gets out; hands at most 1.9 cm off the wheel, hip 1.6, feet 0.0, 0 page errors. Not seen: a haul with a machine on its deck, or the well opened out, in the running game; old save; frame time (at the sheet).
- Live hands and feet: node scripts/live-cabs.cjs "<name>" (3 minutes a vehicle, in the background, build:site first). Dump truck (old model) for comparison: hands 0.2 / 1.7 cm, hip 0.2 / 1.4, feet 0.
- Shallow clone: test:affected finds no merge base; run the test files that name the vehicle (22 files, 519 of 519 at 3b6e40b).
## Next
1. Look once: the row-crop tractor touches something 5.9 cm deep for 0.13 s leaving the yard at (32, -5) (checker part v4); at the tractor's turn. Do not touch js/roads.js; merge no trial until one is named.
2. Roller, tandem roller; helicopter; pickup; dump truck, mixer, grain truck (BUG-254, each its own cab). Then sheet 2 and its frame time, once. Then combine, snowmobile, grader, tractors, dozer, excavator, bike, rowboat (sheet 3).
3. The rest: tractors, dozer, excavator (loose grousers), bike (reflector and cranks loose), rowboat (stern and rim thin), LA: sedans, bus, food truck (flat black windows, boxes; the wheels come from code), car carrier, e-bike, scooter. Chore mower and snow blower (assets/models/buildings/chore-*.glb) not looked at yet.
4. LA vehicles: let their loader read the budget's lists.
## Checked
- Checker old and new alike: quarry, boardwork1 (new part: paver, rollers, grader), board1, board2: 0 touches from these models. boardwork2 (combine, grain truck, snowmobile, helicopter, tractor) never run.
- Seats, grips, marks and sizes: the vehicle files' tests, 160 of 160.

- Paddles rest on the boats (tests/vehicle-rest.test.js); flames from both coils, climbing and in bursts, none parked (tests/balloon-flame.test.js).
- With trial/seventyninth: paver driven once round its yard (checker part `paver`), 107 u, 0 touches; old save of live loads, 0 page errors; smoke 0 page errors; Low at phone size by eye.
## Not verified
- A real graphics card, a real phone; paving with the paver; his hands on the new levers seen live; the flame in a live flight (seen on the model alone).
- Details beyond the data sheets are estimated (said at the top of each script).
