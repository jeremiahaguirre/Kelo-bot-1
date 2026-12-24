Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving trips #1 (2026-12-24), branch fix/driving-trips. For update 4. No PR, no AI lines
## Done
1. Base of update 4: 57e61800 = fad2f106 + fix/new-game3 3e88cfd6 + fix/solid-vehicles19 6593b989. new-game3's animal rule whole; its BUG-540 is BUG-544. test:affected --base fad2f106: 435 files pass; smoke 168 models, 0 page errors.
2. BUG-545 (be31f413 and the commit before it).
   - Cause: his skis. He had laid them on the low-loader's deck, and it was held by them ("held by pole_L_1, ski_L_2"). Not the snow, not the plan. Now what is on a vehicle or on him is in no vehicle's way, and none is laid on that deck (js/snowgear.js).
   - Older and live too: held 1 cm in at a corner it planned the same way every second and gave up for good (hall corner (73.9,-112.9)). Now it backs out along its own tracks, trailer too, 8, 16, 30 u, and plans the whole way anew (js/driving.js drvArticTrail, drvArticHeld; js/lowloader.js articBackOut; js/vehicles.js driveVehicleRun, ARTIC_OUTS).
   - Its ways keep its sides off the lake's bank (articRoom RIM): it stopped for good at (54.9,26.4).
   - Played: winter save from (10.7,-85.5) to its bay 91 s; winter, the roller at the pump taken away: pump 96 s, home 34 s; summer pump 142 s, home 33 s, with LA 56 s and 49 s, the same as fad2f106. No touch but 120.9 cm for 0.07 s at (116.8,-118.6), an unnamed shape, fad2f106 too: not looked into.
   - Winter with the roller still standing at the pump: it does not get there, then gets home (90 s). In the game what stands at the pump goes home first (BUG-544); not played together.
   - Corner (66,-0.6): the dump truck parked in that road at (68.5,-20) shuts it for a rig 26 u long; "the way is blocked" is true. Road free: it passes.
3. The tow played again on the joined code, dump truck with LA, High: towed 150 s, whole garage job 881 s, wrecker and truck home, no vehicle touches anything. (Needs extra.cjs of fix-solid-vehicles16; with 11's the job dies in wsFetchSupplies: the script's fault.) Grain truck and mixer not again.
4. Busy watchdog (js/agent.js): it did not know a drive before he sits in it (walk up to it, way being planned) and could clear its caller's flags after 45 s. Closed, tests/haul-hold.test.js. Whether that was what fired on the low-loader trips: see NUMBERS.
## Next
1. BUG-522, all with LA, seen but not cured:
   - pickup (20,-30) and mixer (40,-28), heading 0: the wrecker goes for the spot in FRONT first (33.8,-30 / 56.1,-28), in the lane between the Workshops, 6.7 u wide, cannot line up, stops at (32.3,-16.2) / (61.7,-39.2); from there the spot BEHIND (5.7,-30 / 20.1,-28) has no way ("no-path"). Try: ask for the way to each spot before it sets off (js/rigplan.js rigRouteAs) and take the one it reaches.
   - pickup (66,-90) heading 1.57: lifted, then no way for both (maintTowWhole n 0 for every goal, artic-way-none in 131 ms: shut in at the start; the wrecker stands nose to -z at (66,-103.8), the hangar's wall at z -110.9). Try: straight back first, or lift it from the other end.
   - grader and combine cannot be hooked up (whl.cjs of 17): not started.
2. BUG-507 (e-bike at (83.7,27.0), bank too steep), BUG-511 (bike and the 1.5 u passage), the bike 20 u short of (-10,6), "no-path at 20.5,4.1" with the e-scooter, BUG-515 (LA, hall corner (74,-140), 3 to 13 cm; not its lean): not started. BUG-540 is Surf #5's, BUG-546 Update 3 #7's.
3. Low-loader (72,-100) to (30,-12): arrives now (live and fad2f106 do not), but its low deck goes through the edge of the slab at (30.8,-10), up to 1.6 m, 0.6 s, and there is no way home from there.
4. Seed 11 of the new table, frame time beside fad2f106, an old save, build:web: not run.
NUMBERS: the table (seed 7), all-jobs and test:affected are still running; they follow in the next commit.
## Tools (folder; paths are this session's)
sc/ = scripts/ + solid-high.cjs (solid-check.cjs + trial-eightysixth/last-round/solid-high.diff), pc-*.cjs and lib.js of 8, extra.cjs, nb.cjs of 18. run.sh; ll.cjs any trip of any machine from any place (PUT, TRIPS='x,z;home;pump', SAVE, DAY, DROP, PROBE what stands there), many.sh several, brief.py short results; base.txt, new.txt the table's runs, tab.py <folder> live / fad2f106 / new. results/ = the table's runs in short.
