Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line3, Electronics floor #8 (after #7). origin/main ac1d921 merged. No PR, no AI attribution.

## Part A: done since #7, with what was seen
- Main's two-stage mast merged. js/liftpallets.js uses its helpers (flSetDown, flTake, flFollow, flMastTo). BUG-203: the pallet stands at the shelf's own height, 3.420, seen live.
- The empty pallet: set down in parking bay 1 as one of the stack's own (js/emptypallets.js), or in the hangar's place. Live 3 of 3. Why the truck stayed outside: flRoadRoute (js/forklift.js, changed with Forklift #4's yes) took the planner's turn spot for "no route". The old code's own failure (1 of 3) was not reproduced; that code is gone.
- The board at its real pace, from the line's start until he is off the floor: at most 1.27 m/s, 0 leaps, 0 page errors.
- BUG-238 (js/machines.js, the coordinator's yes): a reload just after a job's next machine starts did the step before it again. Test on all seven chains; old saves with both cycles are put right (wsCyclesTidy).
- The board and the front panel vanished from the bench while the enclosure printed (on main too): laid there again (elBenchLaid, js/electronics.js), and they go into the enclosure.
@@RESULTS@@
## Next: part B, the delivery of the line for new games only (old saves own it)
Step 4 of fix-factory-line2.md (plan, read in the code). The Juki's way, as the coordinator decided: its skid inside the hangar door, then machinery skates, toe jacks, tugger, freight lift. js/electronicsmove.js has the weights, order, record and ways; lineNewGame() is switched on LAST. Skates, toe jacks and tugger have no models yet (skill kelo-blender-model). Room for the tugger and him beside the machine on the ways is not checked.

## Commands (npm run build:site first)
- MAX_S=900 RELOAD='The line runs' node scripts/live-smt-line.cjs     (whole job with a reload, about 7 min, alone on the machine)
- FROM='[1,"pcbmill","Milling the traces"]' CYCLE_MS=570000 MAX_S=170 node scripts/live-smt-line.cjs     (the line at its real pace)
- LEFT=2 node scripts/live-lift-pallet.cjs     (cartons off the shelf, the empty pallet home; RELOAD=regex)
- node scripts/perf-seats-alone.cjs <main _site> <branch _site> high|fast     (floor 2's four seats, each build alone, about a minute a turn)
