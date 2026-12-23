# fix/solid-world8 (Solid world #10, 2026-12-23), from trial/eightythird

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
Affected tests on c02c99d: 280 files passed. No pictures were looked at.

Left, largest first
1. m7b: the hauler's rig in the lane and fence of the west farm on its old mountain place, 28.5 s (main 186.9 s).
2. v5b: the concrete mixer to (30,-8), 1.0 s, up to 1.2 u, and it does not arrive; v2b's wrecker does not arrive there either. Driving's.
3. Clearing snow with the blower 0.8 s: its handle at (3.7,-13.6), 12.5 cm; the battery he carries.
4. m6a e-scooter dock 0.5 s; v9 fuel trailer 0.2 s; board2 the excavator's cab door swings into him (55.5,-160.7) 0.1 s; quarry's weldPallet, north34's assembly table, shop23's stairs, one frame each.
5. "cannot reach the snow blower" (seen once, on main, by Play check #5): 10 of 10 grips and 3 of 3 clearings worked on the trial.

Tools (fix-solid-world8/, with ../fix-solid-world7/hooked.sh): porch-parts.cjs, porch3-parts.cjs 27 walks to the porch; blow2-parts.cjs the snow blower; hook-near.js his way and what he touches, frame by frame; hook-m7b.js what the hauler waits for; hook-who.js which mesh a vehicle hit; hook-path.js his LA path with the map's kinds.

Traps: a vehicle left standing in something is not counted (only while it moves). A job that ends "false" in a part: play the same part on main and on 216e4db8 before calling it old. Parts with names v, l, m are not in `all`.
