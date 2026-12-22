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
## Numbers (scripts/solid-check.cjs, same parts; see the end of this note)
## Next
1. Trips that stop short must be 0 against main: see the `|` part of each line of the log: what held it and where (M: in a manoeuvre). Known: paver never leaves (0 u, also on main); tractor from the yard's second bay held at (31.6, -7.9), a fence; mixer at (144.4, -26.4) and (171.6, -57.1); bulldozer home 'no turn'. "home false in 0 s" of the parts is the parts' own fault (also on main): returnVehicleHome refuses at once; look why.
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
