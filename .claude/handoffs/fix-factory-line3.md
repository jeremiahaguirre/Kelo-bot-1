Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line3, Electronics floor #8 (after #7). origin/main ac1d921 merged. No PR, no AI attribution.

## Part A: done since #7, with what was seen
- Main's two-stage mast merged. js/liftpallets.js uses its helpers (flSetDown, flTake, flFollow, flMastTo). BUG-203: the pallet stands at the shelf's own height, 3.420, seen live.
- The empty pallet: set down in parking bay 1 as one of the stack's own (js/emptypallets.js), or in the hangar's place. Live 3 of 3. Why the truck stayed outside: flRoadRoute (js/forklift.js, changed with Forklift #4's yes) took the planner's turn spot for "no route". The old code's own failure (1 of 3) was not reproduced; that code is gone.
- The board at its real pace, from the line's start until he is off the floor: at most 1.27 m/s, 0 leaps, 0 page errors.
- BUG-238 (js/machines.js, the coordinator's yes): a reload just after a job's next machine starts did the step before it again. Test on all seven chains; old saves with both cycles are put right (wsCyclesTidy).
- The board and the front panel vanished from the bench while the enclosure printed (on main too): laid there again (elBenchLaid, js/electronics.js), and they go into the enclosure.
- Whole new board job, start to end, with a reload while the line runs: one weather station made, hands within 20 cm in all 31 steps measured, 0 jumps, board at most 1.12 m/s, 0 page errors. Waits shortened (the line's real pace was seen on its own, above). In an earlier run he moved 3 m in one frame just after the reload, inside the building; not seen again in the next one, cause not found.
- The laser's cut is a thin line, not a black block of 63 cm (found by Solid world #1).
- 1287 affected tests pass, 0 fail (on d48cc8e). FULL GATES NOT RUN, old save with a half-done board job not loaded on this code.

## Frame time, floor 2, two builds taking turns in browsers of their own, both orders averaged (the one opened second reads up to 6 % slower)
- Seat 4 (east) settled: it was 4.7 % dearer; unlit lamps, cold zones and the line's two metals now join the rest: High -0.4 %, Low +0.2 %. Seat 2 High -0.4 %. Seat 1 measured one way only: High +2.6 %, Low +5.2 %; seat 2 Low +0.2 % one way.
- Seat 3 (west) STILL DEARER: High about +4 %, Low about +6 % (0.6 ms), 312 draws against 299. The side row and the enclosure bench now stand in that view.
- Pictures before and after the joining: the same to the eye (0.7 % of the pixels over 16 of 255, shadow edges).

## Next, to finish part A
1. Seat 3: what is drawn on its own there: the smoked panes of paste (2), pnp, aoi, pcbmill and laser (one material, see-through, js/picturebatch.js leaves those out), the amber lids, 2 screens and 2 brass-coloured parts of the enclosure bench, and more chunk proxies. Idea, not tried: one joined pane shape for all hoods while they are shut. Then seats 1 and 3 both ways round, High and Low.
2. Merge origin/main, full gates on a clean checkout, an old save with a half-done board job, then READY with the sha.

## Then part B, the delivery of the line for new games only (old saves own it)
Step 4 of fix-factory-line2.md (plan, read in the code). The Juki's way, as the coordinator decided: its skid inside the hangar door, then machinery skates, toe jacks, tugger, freight lift. js/electronicsmove.js has the weights, order, record and ways; lineNewGame() is switched on LAST. Skates, toe jacks and tugger have no models yet (skill kelo-blender-model). Room for the tugger and him beside the machine on the ways is not checked.

## Commands (npm run build:site first)
- MAX_S=900 RELOAD='The line runs' node scripts/live-smt-line.cjs     (whole job with a reload, about 7 min, alone on the machine)
- FROM='[1,"pcbmill","Milling the traces"]' CYCLE_MS=570000 MAX_S=170 node scripts/live-smt-line.cjs     (the line at its real pace)
- LEFT=2 node scripts/live-lift-pallet.cjs     (cartons off the shelf, the empty pallet home; RELOAD=regex)
- node scripts/perf-seats-alone.cjs <main _site> <branch _site> high|fast     (four seats, about 5 min; SEATS=3; run it both ways round, nothing beside it)
