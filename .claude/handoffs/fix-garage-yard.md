Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/garage-yard (Workshop work #13 -> #14), code head 7cf5f93e. NOT ready for trial. Merged in: origin/main 70795a2b, origin/fix/north-ceiling 29720bc7. Then fix/woodshop-north, plane hold, walk-results.

Done (#13)
- Engine hoist (js/garagehall.js hallHoistGo, HOIST_WAY, hallHoistBoom): parked at (8.1, 10.2), pushed to the truck, hook over the engine bay, engine out over the fender, rolled back; the same way in reverse for the refit. He faces it and walks backward when pulling (indoorTrip.faceFn/back in js/basements.js, keloAnim.back in js/kelo-mocap.js). v.engineOut keeps the engine on the hook through a reload. Air tools moved to (14.95, 10.9). Clearances along the way tested in tests/garage-hall.
- The hood opens (hallHood: a panel and dark bay drawn on the pickup's one-piece body; no hood on a vehicle without a body_paint mesh). A wheel taken off is not drawn on the truck (wnTrip.wheelOff). The impact wrench is taken from its cart and hung back.
- garageStep: hands held on a real point at each step. Oil on the lift: js/maintenance.js props are now at the plug over him (they were ~1.5 m off), the lift height follows his own shoulder, the pan comes out first and goes to the waste drums. He no longer stands under a vehicle as it comes down (oil, hydraulics).
- BUG found and fixed: a reload in mid job left the vehicle in the bay without hallStay and he tried to drive it to the hall from inside. Now it stays on its lift and he walks in and goes on.
- scripts/live-garage-hall.cjs: hands are measured to the hand-off's own points / the thing he holds / the held points (before, to a wrong target while he took or carried things). RETURN=1, RELOAD=<step>. It sets noon in July (snow made him wade).
- Pictures looked at: the hall inside and all 11 machines, engine and oil jobs step by step. Fine, except as below.

Live results (pickup; QUICK, nothing drawn; 2-3 pages at once; every row 0 page errors)
- tires: true (before the bend fix; NOT measured again after it). oil: true, steps under the lift and at the hood no longer over 15 cm. body: true, no hands over 15 cm. battery: true, but run before the hood-point fix. hydraulics: true, refill was at the wrong stand (fixed since, NOT run again: that run exited 1, log not read). brakes: true on the merge, before the hands work.
- engine: to the washer, 'running', hands at work under 25 cm at the lift arms (point raised since). The return is NOT seen: one run was slowed by snow, two later ones refused at once (Next 1).
- reload at 'Demounting' (tires): he came back and did the rest up to backing out of the bay, 0 jumps; cut off by the time limit there.

Next
1. engine run answers false in the first frame ("Heading to the Workshop", "couldn't get into the Workshop just now"; 2 of 2 in July, 1 tires run in winter). Cause not found. Start: runGarageHallVisit's first returns (js/garagehall.js) and driveVehicle's refusals; js/machines.js:876. Then RETURN=1 to the end (press, refit, hood shut, home).
2. Again, for hands: tires, brakes, battery, hydraulics. Known over 20 cm: picking up and setting down the drain pan on the floor (29-44 cm: his squat does not reach the floor, reachPose crouch cap in js/basements.js).
3. 'jumps' of 0.4-2.0 u in one frame while boarding, reversing out and raising, in runs with 3 pages at once; 0 in runs with fewer. Not proven to be only load: run one page alone.
4. Not run: excavator on the column lifts, reload at the washer stage, a tow to the hall, old save from main with a vehicle and garage job on floor 2 (only in tests/garage-hall).
5. test:affected on 1189367d: 3 tests failed in 2 files (garage-let-go, shopvisit-areas); fixed in 7cf5f93e, those files and garage-hall pass (5, 5, 9); the affected list was NOT run again. garage-let-go's expected hand height changed from the point less 8 cm to the point itself, because the hand-off puts his hands there.
6. Then status in GEMINI.md/tasks, full gates once (npm test, build:site, build:web, smoke, old save), "ready for trial <sha>".
7. fix/woodshop-north on top: north 3 = woodshop + AltMill at (-2.26, -9.385), W1 (.claude/handoffs/fix-north-ceiling.md). Then plane hold (assembly.js, std-no-snap). Then the three ignored waitForArrival results (tests/walk-results.test.js, fix/audit-life2) once that is on main.

Commands
- `npm run build:site && QUICK=1 MAX_S=300 node scripts/live-garage-hall.cjs engine "A pickup truck" [shots dir]` (2-4 min a service; PORT and SITE=<copy of _site> for a second page, started 12 s apart).
- `node --test tests/garage-hall.test.js`; `blender -b -P tools/blender/workshop/garage.py -- assets/models/workshop [key ...]`.
