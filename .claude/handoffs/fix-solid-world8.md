# fix/solid-world8 (Solid world #10, 2026-12-23), from trial/eightythird

## The last count on part 1's final sha: how
1. The checker is dcf40575 (50144421 with the trial's new part joined; scripts/solid-*.cjs, solid-page.js, solid-page-out.js). If the trial has an older one: `mkdir /tmp/chk && git archive dcf40575 scripts | tar x -C /tmp/chk && cp package.json /tmp/chk/` and run it from there. Never change it between two sides of a comparison: the first line of the output prints its version.
2. In a worktree of the final sha: npm ci, npm run build:site, copy _site away (a build under a running checker breaks it).
3. Whole: `SITE=<copy> MAX=240 JOBS=3 TOP=40 LOG=1 NODE_PATH=$(npm root -g) node scripts/solid-check.cjs all out.json > out.log`, about 35 min with nothing beside it. "cut short by the clock" must say none; play a part that was cut again alone with MAX=900.
4. `all` leaves out the parts named v, l and m. So also, MAX=900: v7,v10,v9,v5a,v5b,v6,v8,v1a,v1b,v2a,v2b,v3a,v3b,v3c,v4a,v4b,v4c,v4d,v11,v12,v13,v14,v15,v16,v17,v18,m5a,m5b,m6a,m6b,m7a,m7b,m7c and l1 to l17.
5. Read "steps not done" before the seconds: all three lost jobs of today stood there. Beat: whole count 1.6 s he, 0.23 s others (without the boat trip, and before the head number). Known, not lost: drive2 Excavator twice and Mountain bike, farmspring / farmsummer / farmautumn (he must learn the machine first), farmwest10 time up; among the v parts v1a, v1b, v4d home, v4b, v2b, v5b.
6. Anything new: play that part on main too (a worktree of origin/main) with the same checker. `--compare a.json b.json` puts two results side by side.

7. New since my counts: the garage hall's back door on bay 2 (Driving #36, c8295b33: x 82.5 to 89.5, z -140, column lifts and cabinets moved): play hall, m4a to m4j, v10, yard1 to yard4. Part 2 #1 saw boattrip lost once with my first eight shas alone ("I can't get back up the beach"); it finishes on the newest head: play it with two or three SEEDs.

What the count does not see: lower than 0.35 u over his soles, his feet, what he carries, a vehicle that stands still in something, seated / lying / boarding (listed as not counted), soft plants, sheets under 6 cm, wheels and forks of pushed things below 0.4 u. ARMS and HEAD are numbers of their own.

## What was done
Part 1 of the big update: every sha of it is on the trial (ffbfb27 boat place, f3a66ffb + 1d18006d porch, 9c2e1ef7 hauler's gate).
Counts, checker as on the trial (cddb0a0 + 6f9d772), MAX=240 or 900, JOBS=3, none cut short, 0 page errors:
- Whole, 0840241, 140 parts: he 5.1 s in 20 things, others 13.8 s in 8; without the boat trip (cured after) 1.6 s and 0.2 s. 216e4db8 had 12.1 s, main 1015 s and 3348 s.
- 1d18006d, 74 parts (farm, drive, trip, yard, winter): he 0.7 s (0.3 his glove, no longer counted), vehicles 0.03 s.
- 9c2e1ef7, 40 parts (fleet, hauls, farm work): he 0.2 s, vehicles 2.0 s, the same as before the haul shas; v7, l13, l14 0.0 s.

Lost jobs the count found, cured: the boat trip (Ogopogo's water had moved on to the trip's place on the lake), do:clearTheSnow (the porch rail and the upper step were in no list), the cattle hauler at the west farm (he stood in its way at the gate it waited for). m7c was lost too and came back with 73e6eb32.

PART 2, on this branch, not on the trial (before / after, each part alone):
- LA: la1 0.3 / 0.0, la2 0.3 / 0.0, lawalk4 0.1 / 0.0: js/lacity.js, the walking map keeps off signal poles, benches, bins, hydrants, shelters; no bench right before a shop's or the showroom's door. js/lacoast.js: the observation deck's sign hangs from a beam, 2.16 m clear.
- shop1, shop1mix 0.2 / 0.0: stand spots at the LOM printer and the waterjet (js/additive.js).
- town2, yard4 0.1 / 0.0: js/solid.js solidDoorSwings, a staff door's leaf where it will stand open is in his outdoor map.
- dug1 0.1 / 0.0: the weighbridge is a floor he steps up on to (js/quarry.js quarryFloorAt).
- js/solid.js solidTileSteps: every floor's edge more than a step (SOLID.FOOT) high is in his outdoor map by itself. Left of the porch 0.77 / 0.07 s.
- The valley's wild flowers are soft plants like the others (js/scatter.js): a change in what counts, no move (drive1's pickup, "43 cm").
- Whole count of part 2 (c9af7a6 merged, 140 parts): he 0.4 s in 6 things, vehicles 0.0 s. It had lost bridge4 (my edge search took the top of the rail bridge's ramp for a drop); cured in 888574fd, bridge1 to 4, bridgeoff, dug1, dock, shore, yard4, town2, indoors, quarry played again: nothing lost.
- FRAME TIME: town on High 3.0 and 4.5 % over the trial (perf-walk.cjs, two runs), yard equal. 0d75e308 makes the edge search cheaper; NOT measured since. Part 2 #1 measures it.
Affected tests on c02c99d: 280 files passed. No pictures were looked at.

Comparison trial 27fc3ba8 / main edce313, pushed and lifted loads (l1 to l17, jobs1 to 3): he 4.3 / 403.0 s, loads and vehicles 0.0 / 101.2 s, head 20.6 / 64.5 s, 35 / 35 jobs done, nothing worse. Heads indoors: 67 parts, trial 31.3 s, main 186.9 s (he 0.9 / 351.3 s, vehicles 0.2 / 2692.8 s in the same parts). Worse in one: yard1 0.47 / 0 s: a box over him at (78.0, 3.8, -140.1), by its place the garage hall's front door (not looked at closer), and the staff door's leaf at (48.3,-110.4), cured in part 2. Most of the rest: the stair flight over him at (46.3, 9.2, -4.8), 13.6 s in shop23 and stairs; the freight lift's gate on floor 2 (BUG-396).

Checker, still to add (coordinator, part 2), each a number of its own: a vehicle that STANDS in something after he parked it; what he carries against walls and doors, big goods first; feet and shins where the thing is higher than 0.2 u. Pallet truck, barrow and bin were pushed in no part: write one. Tug and skates count once their groups say userData.solidPushed (Electronics #17 knows).

Left, largest first
1. m7b: the hauler's rig in the lane and fence of the west farm on its old mountain place, 28.5 s (main 186.9 s).
2. v5b: the concrete mixer to (30,-8), 1.0 s, up to 1.2 u, and it does not arrive; v2b's wrecker does not arrive there either. Driving's.
3. Clearing snow with the blower 0.8 s: its handle at (3.7,-13.6), 12.5 cm; the battery he carries.
4. Welding (l10 2.2 s, l16 2.0 s): the MIG gun in his chest as he plugs in its lead, thighs in the welding pallet; Workshop #28 knows. His head: glass job on floor 3 up to 19 cm, the freight lift gate on floor 2 (BUG-396, #17).
5. The west sawhorse in the hangar (27.1,-10.2), seen by Solid LA #11: not reproduced in two walks past it (hangar-parts.cjs).
6. m6a e-scooter dock 0.5 s; v9 fuel trailer 0.2 s; board2 the excavator's cab door swings into him (55.5,-160.7) 0.1 s; quarry's weldPallet, north34's assembly table, shop23's stairs, one frame each.
7. "cannot reach the snow blower" (seen once, on main, by Play check #5): 10 of 10 grips and 3 of 3 clearings worked on the trial.

Tools (fix-solid-world8/, with ../fix-solid-world7/hooked.sh): porch-parts.cjs, porch3-parts.cjs 27 walks to the porch; blow2-parts.cjs the snow blower; hook-near.js his way and what he touches, frame by frame; hook-m7b.js what the hauler waits for; hook-who.js which mesh a vehicle hit; hook-path.js his LA path with the map's kinds.

Traps: a vehicle left standing in something is not counted (only while it moves). A job that ends "false" in a part: play the same part on main and on 216e4db8 before calling it old. Parts with names v, l, m are not in `all`.
