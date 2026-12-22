Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line3, Electronics floor #9 (after #8). trial/sixtyfourth 41d2b2e3 and fix/item-models11 cbee879 (Item models #14's unfinished BUG-244 work, js/realplaces.js) are merged in. No PR, no AI attribution.

## Part A, what is in it and what was seen
- Real factory line on floor 2 (layout A), BUG-203 (pallet at the shelf's height), BUG-238 (a reload no longer does a step twice), the board and the front panel no longer vanish from the bench, the laser's cut is a thin line: see the commits up to cb2d296.
- BUG-228: the deck under his feet is solid (opacity 1, was 0.98). With floor 1 hidden 3937 pixels changed faintly before, 0 after.
- The 3 m in one frame after a reload: he was saved where he stood INSIDE the Workshop, and his next walk outdoors put him out through the wall (3.16 m in one frame, reproduced). Saved inside the Workshop, the north building or the garage hall he now starts at its staff door, on free ground (js/basements.js indoorTripSaveSpot, js/workshopbuilding.js workshopAfterLoad); older saves too. From the big hangar he walked out after a reload without a jump, nothing changed there. On a vehicle he stays where he is. Not covered: an old save from the VS-3 bay behind the north building (outside its box).
- Frame time: a plain material many parts share is looked over once a picture (js/picturebatch.js 211c30f, agreed with the coordinator, the same commit for Performance #8).
- Old saves from main made by playing the board job to "Milling the traces" and to "Placing the components": both finish, one weather station each, 0 jumps, 0 page errors. A tire job in the garage hall, saved half way: finished, 0 page errors.
- In those runs the line is shortened to 6 s, so its board moves in big steps when he leaves (up to 2.5 m in a frame); at the real pace it was at most 1.27 m/s (Electronics floor #8).

## Then part B, the delivery of the line for new games only (old saves own it), on fix/factory-line4
Step 4 of fix-factory-line2.md (plan, read in the code). The Juki's way, as the coordinator decided: its skid inside the hangar door, then machinery skates, toe jacks, tugger, freight lift. js/electronicsmove.js has the weights, order, record and ways; lineNewGame() is switched on LAST. Skates, toe jacks and tugger have no models yet (skill kelo-blender-model). Room for the tugger and him beside the machine on the ways is not checked. Forklift #6 (session_014qc4kH4m8KEAzhiarWdB6Y) owns the forklift moves, flRoadRoute's change is ours. Workshop #24 changes js/machines.js runMachineJob (BUG-249).

## Commands (npm run build:site first)
- MAX_S=900 RELOAD='The line runs' node scripts/live-smt-line.cjs     (whole job with a reload, about 7 min, alone on the machine; STORE=a saved localStorage as JSON)
- node scripts/live-reload-inside.cjs [site]     (a reload in the middle of a job inside; SPOT=x,z saves him there by hand; OLD=1 as an older save)
- FROM='[1,"pcbmill","Milling the traces"]' CYCLE_MS=570000 MAX_S=170 node scripts/live-smt-line.cjs     (the line at its real pace)
- LEFT=2 node scripts/live-lift-pallet.cjs     (cartons off the shelf, the empty pallet home; RELOAD=regex)
- node scripts/perf-seats-alone.cjs <main _site> <branch _site> high|fast     (four seats, about 5 min; SEATS=3; run it both ways round, nothing beside it)
