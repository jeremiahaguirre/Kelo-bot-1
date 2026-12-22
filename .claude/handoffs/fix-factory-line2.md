Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line2 (from fix/factory-line b580b2e, trial/fortieth 6fa7e53 merged; origin/main not merged again). Electronics floor #6. No PR, no AI attribution. NOT ready for trial: steps 4 to 7 of the order are open.

## Done
- BUG-177 (d9d985f): floor 2's pallet goes on a shelf 2.1 m up over the way in front of the oven (js/liftpallets.js LIFT_SHELF; posts in the railing's line, 0.94 m way unchanged). A save with the pallet on the old spot: moved onto the shelf by liftPalletsRestore before it is drawn. tests/lift-pallets.test.js (nothing loosened; its lift-beam test now measures the truck at full size, it measured a miniature). Unit-tested only, NOT seen live.
- trial/fortieth merged without conflicts; npm run test:affected after it: 355 files, all pass.
- A stray folder `--no-build/` (Blender output, unused) removed in its own commit.
- The board on the running line moves every frame while floor 2 shows (was once a second) and no longer goes back when he leaves (js/electronics.js elLineFrame, lineK).
- Whole board job in ONE run: first run (before the two board fixes above) to its end: weather station made, 0 page errors, 0 jumps by him, palms at most 20 cm from their target in all 30 measured steps. A second run on the fixed code was still going when this was written: result not in yet.
- Step 4, foundation only (js/electronicsmove.js, tests/line-ways.test.js), NOT SWITCHED ON: weights, fork ratings, order, the record state.workshop.line (no record = all owned, nothing asked), LINE_WAYS: each machine's way on skates from the lift to its place, 3 cm or more to spare all round (planned at 8 cm oven and side row, 5 cm Juki and DEK).

## Figures
- Truck rating at the load centre (flRatedKgAt): oven 1,300 kg at 0.70 m, may 1,429; DEK 800 at 0.75, may 1,333; Juki 1,700 at 0.75, may 1,333: never on the forks. Lift sign 4,500 kg, so the Juki, skates, tugger and Kelo fit (the tugger's own weight is not looked up).

## Conflict to expect
- fix/forklift-real 58b3e12 (Forklift #1, not on main) conflicts in js/liftpallets.js, GEMINI.md and tasks.md (test merge). Keep its flSetDown (called with the shelf's height on floor 2) and its record handling, plus this branch's raise on the platform, shelf, liftPalletSpot and restore. Its FL_SIZE.load is 2.72 and the pallet a real 1200 x 1000 mm: work from FL_SIZE, then check the mast's reach (3.42 + 0.12 units) and the fork ratings again. Its wsAnimate goes by keloClock. They know (message sent).

## Next
1. Step 4, the trips. Plan, read in the code, nothing run:
   - New-game flag: lineNewGame() in loadPersistentBrainState's `if (!raw)` branch (js/agent.js); after a real save is loaded, delete state.workshop.line when saved.workshop has none (a save without `workshop` would keep the default's). Switch it on LAST, when the whole way works live.
   - Not placed: leave it out of workshopMachinesOn(2) (building, obstacles, shop visit all read it); machineReady returns false for LINE_JOBS while lineMissingFor(job) is not empty, and asks for lineNext() with addItemRequest, one at a time.
   - Post Office to hangar: receiveItem wrapper as in js/cratepad.js poCrateDeliver; forkliftFetchPoCrate reads FL_SIZE, so FL_SKID_LOADS.push (a const array, no edit of forklift.js) and flUseLoad round the call; palletModel draws the load. The pad is made for a 1.2 x 1.0 m crate.
   - Onto the lift: goIntoWorkshop({ vehicle, vehicleTour: [1], atLanding, goHome: liftPalletHome }): atLanding sets it down on the platform, the truck backs out, floor 1's gate stays free. Then a second visit on foot: skates under it with the toe jacks, tugger, wsRideLift(2, riders), along lineWay(key), jacks down.
   - Skates, toe jacks, tugger: no models yet (kelo-blender-model), asked for by request too. Room for tugger and Kelo beside the machine along the ways is NOT checked, only the machine itself.
   - liftPalletRoom is independent of it: the shelf is over the way.
   - Question to @parent: how the Juki gets from the Post Office to the hangar (skates are for smooth floors).
2. Steps 5, 6, 7 of the order as given (forklift trip live with a reload, saves, frame times in one game, noon picture, merge main, full gates).

## Commands (npm run build:site first)
- MAX_S=600 node scripts/live-smt-line.cjs     (whole job, about 7 min, alone on the machine: another run beside it stalls frames)
- FROM='[1,"pcbmill","Milling the traces"]' CYCLE_MS=570000 MAX_S=100 node scripts/live-smt-line.cjs     (the line at its real pace)
- node --test tests/lift-pallets.test.js tests/line-ways.test.js tests/smt-line.test.js
