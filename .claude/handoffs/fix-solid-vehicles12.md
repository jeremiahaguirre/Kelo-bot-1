Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #42 (2026-12-24), branch fix/solid-vehicles12 (from fix/solid-vehicles11 558279a)
Played on High, day 200, seed 7, one run each, live main c7fcce53 beside it.
## Done
1. BUG-494. The excavator stood 3.4 u from the pile's middle; its bucket's teeth come down 5.6 to 7.1 u off (measured on the model). Now 6.3 to 7 u, nothing of it over the stones, the truck's tray under its swing (js/vehicles.js digClearOfPile, digTruckSpots). The drives did not know of new piles and holes: the ground's key left digSites out (js/driving.js drvTerrainKeyNow); a pile is now shut out to its toe. Three starts: 0.0 s, 4 loads tipped each (was 3.3 s).
2. BUG-496. No room or no way to let it down at the dig: at the nearest place there is (LL_DROP.KNOWN first), then on its own tracks; none: not loaded, and he picks no dig there again. Of himself he picks only within 30 u of the known places. A run-in inside the town's strip is no longer offered: the drive moved such a goal off. (-20,-35), where it stayed chained after 6 minutes: 772 s, 4 loads, rig home, 0.0 s in things. (60,-30): 713 s, 4 loads.
3. Wide trucks (half 2.2 u or more) pay ten times for the gap behind the Workshop, x 44 to 56, z -34 to -26, where there is a way round (js/driving.js DRV_GAP).
4. BUG-499. The drive gives up after 10 s; now he wheels the scooter to open ground by hand and rides on, twice at most (js/escooter.js scooterWheelFree). 4 poses of 4 arrive; his hand or arm 0.1 s in its handlebar once, 12 cm.
## Table, steps finished here / live, vehicles in things here / live
no LA: drive1 5/5, 0.0/0.0; drive2 3/3, 0.0/0.2; v5b 2/2, 0.0/0.7; v7 1/1, 0.0/0.0; v9 2/2, 0.0/0.0; v10 2/2, 0.9/0.8; v12 0/1 (he asks for a low-loader, as meant since BUG-337). LA: drive1 5/5, drive2 3/3 0.0/0.2, v6 2/1. 0 page errors. Played before BUG-499's cure and before DIG_GAP.x (a constant moved).
## Open
1. BUG-495, not cured: v7 with LA, 5.3 cm, 0.4 s at (103.7,-106.6), as it turns out of the lane by the abutment. More room for tracked turns would touch every tracked trip: not tried.
2. LA, digs east of x 60: the loaded truck's only way to the pit is that gap, 5.9 u for a truck of 5 u. It lines up first (digTruckDrive). Of three staged hauls two end, brushing the wall 12 to 28 cm for 1.6 to 2 s; from (60,-30) it sticks in the gap, load aboard. Live never gets that far. Shorter legs on the middle lost one of the two: taken back. A tipping place east of the railway with LA would end it.
3. (25,-28), close behind the houses, asked for by hand: the excavator gets there, the truck does not. He no longer picks it himself.
4. The search for a place to let down holds him 13 to 47 s of game time (sliced per frame). Frame times NOT measured. No old save played, no smoke, no build:web.
## Tests
188 test files are in reach of the changes (npm run test:affected, base 558279a). After the last code change all passed but tests/driving-grid.test.js, whose reference grid knew only slopes: it now closes a pile whole, as the game does, and passes; it was run by itself, the other files not again.
## Tools (folder fix-solid-vehicles12)
hl.cjs whole hauls, tr.cjs LA truck, ex2.cjs pile starts, sc.cjs scooter, map.cjs where the rig gets, sum.py, cmp2.py. They need extra.cjs and run.sh of fix-solid-vehicles11. A rig staged as loaded by hand does not drive: play the whole haul.
