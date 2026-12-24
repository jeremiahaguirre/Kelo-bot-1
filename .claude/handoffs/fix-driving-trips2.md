Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving trips #2 (2026-12-24), branch fix/driving-trips2. No PR, no AI lines
Part A fd3d11a0, one commit on trial/eightysixth ef58a3c8, for update 3. ec7bde9 = that + fix/driving-trips ac12466e, for update 4.
## Done: part A, the e-scooter
1. Cause: his planner looks round the yard every 4 s; a look begun as he got off kept the scooter where it had stood. He wheeled it round that bare spot, came to the dock slanting, its wheel met the post, it rolled back 1 u past him: bar 12.5 cm in his trunk. Cured: js/solid.js solidYardFrame (what he has in hand stands nowhere), js/escooter.js scooterStraighten, scooterTakeHold (his shin was in its deck, live too).
2. The door: he rode to the very spot before the staff door and parked there. Now 2.3 u to one side (js/vehicles.js rideDoorSpot, travelTo's `door`), Workshop and north building only.
3. Played, High, seed 7, no LA. 48 homecomings from 24 sides, live / b25591f0 / cured, all docked: touches 0.42 / 4.72 / 0.17 s, mean 24.8 / 25.0 / 25.2 s; two bikes and the pallet truck by it 0.36 / 0.94 / 0.14 s, mean 26.2 / 26.1 / 26.9 s. (b25591f0 measured with my script's first form, which also counted being set down for the next start: slightly high.) Door, 12 trips: walk given up 3, now 0. BUG-499's corner 1.6 s, now 0; the flat scooter 0.5 s, now 0 (both on the build before the last small change, the arrival check). Hour 13, seed 582 (same build): no scooter touch in his trunk; as he wheels it OFF the dock his hand or forearm is up to 4.7 cm in its bar, as before.
4. Not done: LA, frame times, old save, build:web; it is not folded (nor in live); door not played on live.
## Part B
Only begun: merged, tools set up, the tow code read. No bug of part B cured.
RESULTS
## Next, in the coordinator's order
1. BUG-522. Read, not tried: js/maintenance.js maintTowEnds scores an end by the way from it to the SHOP, never by whether the wrecker gets TO it. So ask rigRouteAs(tow, where it stands, spot) for each end and add to the score when there is none; for (20,-30) and (40,-28) that should try the spot behind first, while there is still a way to it. (66,-90): maintTowWhole starts shut in; #1's idea: straight back first, or the other end. Then the grader's and combine's hook (whl.cjs of fix-solid-vehicles17: the grader's second front wheel, the combine's header).
2. The paver's haul by low-loader: stops short on both builds, update 3 arrives: find which commit.
3. BUG-547 quarry:shift and quarry:from the start end with "machine out of reach". BUG-548 farmland:lane never gets past "reaching the lane".
4. BUG-549 with LA the mixer's way home from the farm road is refused, both builds (the place: Update 3 #8's handoff).
5. Bikes BUG-507, 511; BUG-515; what is open in fix-driving-trips.md.
6. At the end the 20-part table, with and without LA, beside live and 57e61800.
## Tools (folder fix-driving-trips2; paths are this session's scratchpad)
Setup: trial-eightysixth/last-round/setup.sh with R set to the worktree. home.cjs (h0 to h7 clear, b0 to b7 with things by it; ONLY=47 TRACE=1 one of them with his way), door.cjs (d0 to d3), wedge.cjs, hs.py "hb" site,site 12. The table: tb.l (seed name site la part) through run.sh, 3 at a time, then fix-driving-trips/tab.py <folder>; about 1.5 min a play. `cat > file` with no input waits for ever in this shell.
