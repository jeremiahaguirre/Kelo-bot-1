Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line3, Electronics floor #9 (after #8). trial/eightythird dbf6873a and fix/item-models11 cbee879 (Item models #14's unfinished BUG-244 work, js/realplaces.js) are merged in, so its checks cover both. No PR, no AI attribution.

## Part A, what is in it and what was seen
- Real factory line on floor 2 (layout A), BUG-203 (pallet at the shelf's height), BUG-238 (a reload no longer does a step twice), the board and the front panel no longer vanish from the bench, the laser's cut is a thin line: see the commits up to cb2d296.
- BUG-228: the deck under his feet is solid (opacity 1, was 0.98). With floor 1 hidden 3937 pixels changed faintly before, 0 after.
- The 3 m in one frame after a reload: he was saved where he stood INSIDE the Workshop, and his next walk outdoors put him out through the wall (3.16 m in one frame, reproduced). Saved inside the Workshop, the north building or the garage hall he now starts at its staff door, on free ground (js/basements.js indoorTripSaveSpot, js/workshopbuilding.js workshopAfterLoad); older saves too. From the big hangar he walked out after a reload without a jump, nothing changed there. On a vehicle he stays where he is. Not covered: an old save from the VS-3 bay behind the north building (outside its box).
- Frame time: a plain material many parts share is looked over once a picture (js/picturebatch.js 211c30f, agreed with the coordinator, the same commit for Performance #8).
- Old saves from main made by playing the board job to "Milling the traces" and to "Placing the components": both finish, one weather station each, 0 jumps, 0 page errors. A tire job in the garage hall, saved half way: finished, 0 page errors.
- In those runs the line is shortened to 6 s, so its board moves in big steps when he leaves (up to 2.5 m in a frame); at the real pace it was at most 1.27 m/s (Electronics floor #8).

- BUG-260 (js/machines.js): a heavy part collected well was taken for failed; check in tests/north-heavy-down.test.js.
- liftPartsTrip is held busy (js/holds.js); a forklift stopped on its way home from the lift (js/liftpallets.js liftPalletHome) stays where it is, the empty pallet on its forks if it is not down yet. The stop itself was not played live.
- Frame time, floor 2, processor only, scripts/perf-same.cjs, three browsers of each build, against trial/seventysixth: High seat 1 2.3 % slower, seat 2 1.5 % faster, seat 3 2.0 % slower, seat 4 1.8 % slower; Low seat 1 1.9 % faster, seat 2 level, seat 3 0.4 % faster, seat 4 0.6 % faster. The trial against itself (High) read 2.1, 3.6, 0.3 and 0.8 % slower. Same or fewer draws, 3 to 5 % more triangles; the graphics card is not measured. The older perf-seats-abba.cjs swings by up to 15 %: do not use it for a 3 % limit.

- Frame time, floor 2, against the live game (main 54cfb98c, branch 27f1eaed, same script, processor only): High seat 1 2.1 % faster, seat 2 6.4 %, seat 3 7.5 %, seat 4 4.3 % faster; Low 2.0, 3.5, 5.7 and 2.0 % faster. 12 to 24 % more triangles. Worst single frame longer at some seats (High seat 4 38 against 26 ms, Low seat 1 57 against 38 ms), one frame each, cause not looked for.
- Whole new board job with a reload on 27f1eaed: 0 jumps, board at most 1.33 m/s, 0 page errors.
- Where the truck stands after a job, main / trial 83: l4 on its charger on both; l13 (observatory) 76 / 70 u away and l14 (lighthouse) 102 / 108 u away at the site on both.

- BUG-276, the forklift's way home, four causes, cured in b88832cf, 25c8bdab, 8cedd0cb and 1c6a337f (joinable without the line): the route's first bend was dropped; facing away it got a turning spot and took that for no road; the circles for Kelo's walk counted as walls for the truck; where the road route has no room to swing it uses its own planner (js/liftpallets.js); and after a Post Office crate the reverse knows that crate. Tests in tests/lift-pallets.test.js; scripts/solid-parts-lifts.cjs counts a job done only with the truck on its charger. l14 (mega lighthouse) belongs to Forklift #8.
- Open, on 86ebcde too: he moves 0.71 m in one frame (50 to 70 ms) at "The pallet is empty: down with it" (scripts/live-lift-pallet.cjs LEFT=2), cause not looked for.

## Close pictures of the six line machines (.claude/handoffs/factory-line-views/, four views each), flaws seen, not cured
- Laser: the exhaust hose behind it is in two pieces with a gap between them. PCB mill: an open slit up the back corner of the hood, its hose goes into the table's underside.
- Paste printer, pick-and-place, oven: under each screen's keyboard shelf a short stub ends in the air, no arm to the machine to be seen; the screens are plain blue.
- Oven: a dark open slit under the lid with it shut; the exhaust stacks end in the air. (what is above them in the room is not on these pictures)
- All six: bare backs, no maker's plate, no mains lead, no air line, no door hinges or locks; the black box under the AOI has no cable. These are the Blender models (assets/models/workshop/smt-*.glb), so cure them in tools/blender/workshop/smt_line.py.

## Then part B, the delivery of the line for new games only (old saves own it), on fix/factory-line4
Step 4 of fix-factory-line2.md (plan, read in the code). The Juki's way, as the coordinator decided: its skid inside the hangar door, then machinery skates, toe jacks, tugger, freight lift. js/electronicsmove.js has the weights, order, record and ways; lineNewGame() is switched on LAST. Skates, toe jacks and tugger have no models yet (skill kelo-blender-model). Room for the tugger and him beside the machine on the ways is not checked. Forklift #6 (session_014qc4kH4m8KEAzhiarWdB6Y) owns the forklift moves, flRoadRoute's change is ours. Workshop #24 changes js/machines.js runMachineJob (BUG-249).

## Commands (npm run build:site first)
- MAX_S=900 RELOAD='The line runs' node scripts/live-smt-line.cjs     (whole job with a reload, about 7 min, alone on the machine; STORE=a saved localStorage as JSON)
- node scripts/live-reload-inside.cjs [site]     (a reload in the middle of a job inside; SPOT=x,z saves him there by hand; OLD=1 as an older save)
- FROM='[1,"pcbmill","Milling the traces"]' CYCLE_MS=570000 MAX_S=170 node scripts/live-smt-line.cjs     (the line at its real pace)
- LEFT=2 node scripts/live-lift-pallet.cjs     (cartons off the shelf, the empty pallet home; RELOAD=regex)
- LOG=1 node scripts/perf-same.cjs <trial _site> <branch _site> high|fast seat1,seat2,seat3,seat4     (about 20 min, nothing beside it)
- ONLY=paste,pnp,reflow,aoi,pcbmill,laser FOUR=1 node scripts/machine-views.cjs _site <outDir> 0 1     (four large pictures of each line machine)
