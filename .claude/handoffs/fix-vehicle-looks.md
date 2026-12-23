Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/vehicle-looks (Vehicle looks #1 to #5), trial/seventyninth b335b06 merged. READY: the first six, BUG-255 and the budget at dfbb93fe, full gates there on a clean checkout: 3642 pass, 0 fail, both builds, smoke and old save 0 page errors. LOOK-6, BUG-254 (vehicles' part).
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
## Sheet 2: .claude/handoffs/fix-vehicle-looks/sheet-2-before-after.jpg (Jeremiah's answer open)
- Low-loader, soil roller, tandem roller, helicopter, pickup, dump truck, grain truck, concrete mixer: DONE, all held, their tests pass.
- Low-loader: its two drive axles at x -0.2 and -1.5 (js/lowloader.js too), the neck's corners cut so it clears the cab folded 60 degrees (test), no fenders on the rear deck (a tracked machine drives through there).
- Put right on the way: the helicopter's stabiliser stood in the tail rotor's disc (now on the left); the grain truck's stack stood in the box's front wall; the dump truck's air cleaner stood in the box; the mixer's hopper is a mark now (mark_hopper, tests/plant-loading-bay.test.js).
- Kits: truckkit.py (road trucks; K may set SX, pad, BRX, TX, cap for a short cab), rollerkit.py (drum, station), farmkit.py (ag_wheel), look.py cells() (a skin over a grid of points, each cell its material: panels, joints and windows in one; see helicopter, pickup, combine).
- Traps: `ry` on the right side is positive when the wall narrows toward the nose (else lettering sinks in); inside() already makes the `seat` empty, a second one stops the whole file from loading; belts not in `seat_passenger` near the driver's hips; a .glb.was.glb beside a file means the budget still runs: no tests then.
- Triangles: a dual 440, a steer wheel 650, cab and inside 2,800, a door 330, an ag_wheel 700 to 800. b=0 on what is small or hidden.
- Frame time, built site before (d0fecdb) and after, all eight parked, software drawing 960x540: High yard +0.2 %, heavy yard -1.3 %; Low heavy yard +0.3 %, Low yard three runs +25.2, +7.2 and +0.3 % (the picture hardly differs, 3 to 23 draws: the runs scatter that much, so no fair number for Low yard).
- Live (scripts/live-cabs.cjs, built site, one run each, 0 page errors): he boards, drives, gets out. Hands off the wheel at most: dump truck 1.5 cm, grain truck 1.8, pickup 0.7, soil roller 1.6, tandem roller 1.4, mixer 3.7; hip at most 2.8; feet 0.0. Low-loader 1.9 (its earlier model). Helicopter: hands 1.5, hip 1.1, feet 0.0 (old model, same script: 1.8, 1.4, 0.0); in an earlier run he walked off to the scooter and never boarded, cause not looked into, two runs after it went well.
- Outlines that grew (node scripts/vehicle-outline.cjs; js/vehiclesolid.js is Driving's): trucks' mirrors at x 1.9 (grain 3.0) 23 to 33 cm; mixer 1.57 m to the left at x -4.9 (tandem flaps) and its hopper's ladder; grain truck 10 cm behind its box and the stack beside the cab 23 cm; combine's grain tank flaps and engine hood; snowmobile 6 cm.
## Sheet 3: .claude/handoffs/fix-vehicle-looks/sheet-3-before-after.jpg (nine vehicles)
- DONE, all held, within the budget: combine, snowmobile, grader, both tractors, dozer, excavator, bike, rowboat.
- Lettering: look.py text() draws its own letters (_letters: one stroke width, round letters round; capitals, digits, `.`, `-`). The 13 finished vehicles with words were rebuilt with it.
- Put right on the way: the grader's beam stood in its cab's front glass (now it passes under the floor); the dozer's sprocket and track stood in the fenders (sprocket 0.72 m across); the excavator's blade rests on the ground (it was 19 cm in it); the seat stays, reflector and cranks of the bike are joined and its chainring turns with the cranks.
- Drawn rams stay (js/heavymodels.js hvRam): dozer blade, excavator boom, stick, bucket, blade, grader lift: the models have lugs where they end.
- farmkit.py: ag_wheel(plain, straight), arc_fender, linkage.
- Outlines that grew: outlines-sheet-3.txt beside the sheet; told to Driving #31 once.
- RESULTS
## Next
1. LA (assets/models/la-vehicles, scripts in tools/blender/la-vehicles): sedan, parked-sedan, pickup, city-bus, food-truck, car-carrier, ebike, escooter. Not begun; read: js/lamotors.js. Its loader laCloneVehicleGlb clones the node `Body` and binds by material name (CarPaint, BusPaint, BusStripe, TruckPaint, TruckCab, ServingGlow: keep those names); wheels and lamps are code (laCarWheels: plain drums; laCarLamps at the sizes of LA_CAR_SPECS), the parked cars are instanced (laGlbNodeToSingleGeo: Body and Cabin only, no lists). tests/blender-la-vehicles.test.js: file limits of 60 to 140 KB, sizes, lowest points. To do there: the loader reads the budget's lists (js/vehiclebudget.js vehicleBudgetOpen, Close, Dress) and packed normals (js/vehiclesurfaces.js); wheels with rims; look.py finish() writes to assets/models/vehicles, give it a folder.
2. Chore mower and snow blower: tools/blender/buildings/chore_tools.py, assets/models/buildings/chore-*.glb, with footprint files. Then the last sheet.
- DRAFT=1 blender -b --python <script>: 2 seconds, no budget; look and test with that, then the whole build (one to two minutes each, at most three at once). Never commit a draft: tests/vehicle-budget.test.js fails on it.
- Triangles printed by a draft: about 93 % remain; aim at 20,000 printed at most. A bevel under 8 mm on a small part costs 32 triangles nobody sees: b=0.
- Way of working that was quick: script in one go from the old one's numbers; build two at once in the background, holds, one picture of four sides (450x300 each), cure, tests that name the .glb (about 45 s). Pictures before: a built site of the old files kept aside.
## Checked
- Checker old and new alike: quarry, boardwork1 (new part: paver, rollers, grader), board1, board2: 0 touches from these models. boardwork2 (combine, grain truck, snowmobile, helicopter, tractor) never run.
- Seats, grips, marks and sizes: the vehicle files' tests, 160 of 160.

- Paddles rest on the boats (tests/vehicle-rest.test.js); flames from both coils, climbing and in bursts, none parked (tests/balloon-flame.test.js).
- With trial/seventyninth: paver driven once round its yard (checker part `paver`), 107 u, 0 touches; old save of live loads, 0 page errors; smoke 0 page errors; Low at phone size by eye.
## Not verified
- A real graphics card, a real phone; paving with the paver; his hands on the new levers seen live; the flame in a live flight (seen on the model alone).
- Details beyond the data sheets are estimated (said at the top of each script).
