# Step (a): the shop forklift takes the haul road to the big hangar (2026-12-08)

Live run on the repo checkout, `haulrun.js`, log `log.txt`. The setup: a fresh world, the forklift at its charger (80%), and an ultralight build placed by the game in big-hangar bay 3. The call was `forkliftCarryBuildParts(p, wings, forkliftHaulPlan)`, the same call the build loop makes for a heavy part in bay 3 or 4.

## The run

**Route:** charger → door 4 → the wing-parts pallet in the shop's east aisle → over the car elevator → out of door 1 → up the haul road and the pass → in at the big hangar's back door (4.4 units wide) → set down beside the build (world 48.5, −122.25) → back out → home the same way → charger.

**Legs and poses:** 10 legs. The pose counts are 79 / 64 / 640 / 141 / 9 / 140 / 622 / 141. Every pose was checked before the truck moved:
- in the Workshop: the floor plan, its walls and machines;
- outside and in the big hangar: the world's obstacles (walls, buildings, trees, parked vehicles, builds), paved ground only, and at most a 12% grade under the body.

**Planning took about 33 s** of game time. The planner pauses now and then so the page keeps drawing frames.

**Driving and battery:**
- 271 s of driving at 1 m/s.
- It used 1.37% of the battery, counted against 5.5 hours of driving on a full charge (a 2 t electric counterbalance truck runs about a shift on a charge).
- It recharged while the run went on and ended at 94.63%.

**Frame-by-frame check:**
- 354 drawn frames had a forklift pose: 27 in the Workshop, 204 on the road and 123 in the big hangar, 156 of them with the pallet on the forks.
- Each was checked against what its leg was planned against: **0 hits**.
- This renderer runs at about 1 fps, so it moves up to 8.7 units between frames, along the planned poses.
- 0 page errors. It ended at the charger's park box (50.83, −17.85, facing west).

**Pictures:**
- `haul-road-with-the-pallet.png`: half way up the haul road, held there for the picture by the look-only hold `__wsHold = 'forklift:haul road'`.
- `big-hangar-pallet-by-the-build.png`: the pallet by the bay-3 build stands.

## What did not fit, and why the route is what it is

**The hangar's big door is not a way out.** The ground just outside it dips under the lake's level (−0.22 at z −3, with water at −0.18). The game's own route planner will not take a vehicle there.

**Door 4 only works one way round.** To line up with door 4, the truck has to turn on the spot about 2 units from the wing's east wall:
- empty, its swing is 2.52 units and clears the wall (5 cm);
- with a pallet the swing is 2.66 units, and it would not.

So the pallet waits in the shop's east aisle, on the line through doors 4 and 1 at x 5.25, 0.07 units clear of the router and the plasma table. The truck comes in empty and drives out loaded, with no loaded turn.

**Door 4's jambs are checked as they really are** (the floor plan), not with the walking route's padded wall circles.

**The game's road route hugs walls**, because it keeps vehicles off buildings by grid cell, not by this truck's width. Where a pose touches something, a waypoint is put in 1.5 units out from it and the route is planned again. Home is driven along the same corridor, which was already checked with the wider, loaded footprint.

**Tests:** `tests/forklift-hangar.test.js`, which now also covers the outdoor pose check (boxes, circles, a 12% bank) and backing along a route.
