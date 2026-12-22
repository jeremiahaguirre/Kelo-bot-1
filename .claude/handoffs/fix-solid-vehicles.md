Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #27 (2026-12-22), branch fix/solid-vehicles. Part 1 (BUG-233) NOT ready: no full gates, some trips still stop short
On fix/driving-hands2 f01c5426 + fix/solid-world cc18e7a1. NOT in it: trial/fiftyfifth, origin/main (merge before the gates). Commit as jeremiahaguirre, no AI lines, no force-push, only this branch, never main/tags/PR.
## Done
- js/vehiclesolid.js, the one last check: keloLocomote is wrapped (plain driving and planned manoeuvres both). Whole drawn body in slices of 0.6 u and three heights (vsBoxes), parts that move at their angle now, with load, trailer, towed one (vsPieces, vsMoved), swept (vsTry). Still things: squares of 0.25 u made from js/solid.js's index (vsMap), no list of our own. Refused: vsStopped waits for what moves (8 s), else drops the manoeuvre, backs off, plans anew.
- The planners take the drawn width (drvSize), every vehicle, aircraft, boat and the fuel trailer (drvOtherVehicles), and the drawn squares (vsPathGrid in drvFindPath and manHardGrid, vsDrawnNear in rigGround).
- Scripts wait too (vsClock): tripReverse, tripTurnTo, gradeBackUp, forkliftCreepTo, lowloaderMove (goes back the way it came), pushPlane. After 15 s he says what is in the way; the callers in js/trips.js and js/lowloader.js undo the loading.
- Homes by real size (js/vehicles.js parkingSlotOccupied, PARK_ROOM). Dump truck's home: Machine Park (coordinator's yes). Lamp out of the yard's mouth (js/roads.js lampInYardMouth; Signs and roads #1 told).
- 17a0d7d5, by itself on f01c5426: 'deeper is not defined' cured + a test that every name used exists. For fix/driving-hands2.
- Three pours on f01c5426: 3 of 3, 0 give-ups, 0 jumps, 0 in the town.
## Numbers (scripts/solid-check.cjs, vehicles only; parts cut at 110 s real time, so distances differ)
- v1 to v10: main 259 s in things in 2,031 game s, vehicle in vehicle 44 s; f01c5426 408 s in 2,625, 116 s. fix/driving-hands2 (17a0d7d5) goes live only with this branch (coordinator).
- This branch (3f84faf3): v1 0 s, v2 0.3, v3 0, v4 0.1, v5 0.4, v6, v7, v9 0, v8 7 touches of at most 7 cm; vehicle in vehicle 0. v10 not finished. NOT a fair win: much was not driven, see Next 1.
- Unit tests: 62 of 62 and 274 of 274 in the files I ran; full suite not run.
## Target (coordinator)
- Every part at or below main, vehicle in vehicle 0, no trip shorter than on main. Every part run to its end by game time (raise max, split over processes), and seconds in things per 100 m driven. v5's dump truck at (60, -20) is inside the Workshop: this branch's parts have it at (68.5, -20); could the game leave it there? Base from now on: trial/fiftysixth 12c92f65 (merge it).
## Next
1. Trips WORSE than on main, first of all (the `|` part of a log line says what held it; M: in a manoeuvre):
   - v9 the fuel trailer to the excavator: false after 2 s (main true). v7 low-loader haul: false after 64 s (main still under way at the cut). Causes not looked for.
   - v3 the grader does not leave its bay at (73.4, -161): 0 u (main drives; it did leave from (67, -161) before the dump truck's home moved to the Park, 3f84faf3).
   - v2, v5 the mixer to (60, -20) and (72, -100): stops at (150.3, -25.9), held at the floodlight mast (144.4, -26.4) and at (171.6, -57.1) by the batch plant.
   - v4 the tractor from the yard's second bay: 3 u, held at the fence (31.6, -7.9).
   - The same on main: paver never leaves, tow-failed (v6), boat trip turned back (v8), "home false in 0 s" in v1, v4 (returnVehicleHome refuses at once: look why).
2. Every drawn thing standing in a road, as one list for the coordinator, not one by one: floodlight mast (144, -26) (js/plantsite.js 341), the plant gate's barrier arms (134, -20 to -24, line 331: always shut, must open), concrete blocks (268 to 294, -13), fuel depot's apron (drawn 0.5 u up, he drives at ground height), garage hall and hangar walls at (74 to 106, -114), (6 to 62, -144).
3. Slowing down in time (as js/latraffic.js laDriveAhead): not written; now it stops at once when refused. Reservations of the truck lane, gates, garage doors: not written.
4. Not on the common check yet: js/blasting.js 445 (dozer at a tree), js/forklift.js forkliftDrivePoses (agree with Forklift #4), turnPlaneTo, js/farmhaul.js, js/fueldepot.js roll onto the hitch, trains at the crossing.
5. Tests: homes of all vehicles owned together clear of each other; every kind and every scripted move; frame cost against main on Low and High (0.085 ms a check measured once, before the drawn squares). Clips for Jeremiah.
6. Part 2: BUG-239 homes in the truck lane (js/pushtools.js PUSH_HOME, PUSH_POST), BUG-195, 212, 213, 20.
## Agreements
- Solid world #1 owns js/solid.js, js/motion.js. I asked for: solidNear(box, own), a hook when a thing is put or gone, Kelo asking vsMovingSolids. No answer seen yet. docs/COLLISION.md on main is the rule.
## Unverified
- Old saves with two vehicles in each other: only in the unit test. The scripted moves' waiting: never seen live. Kelo in a vehicle's way: not tried.
## Commands
- npm run build:site; copy _site elsewhere before a run (a build under a run spoils it). SITE=<_site> LOG=1 JOBS=3 node scripts/solid-check.cjs v1,v2,v3,v4,v5 out.json (v6 tow, v7 low-loader, v8 boat trailer, v9 bowser, v10 garage hall): scripts/solid-parts-vehicles.cjs.
- What stands at a place, drawn as a map: ROOT=<_site> SECS=80 node .claude/handoffs/fix-driving-next2-live.cjs .claude/handoffs/fix-solid-vehicles-probes/places-map.page. par.sh needs the page's whole path, or it runs an empty page.
