# Find a way on foot #1 (BUG-656), fix/find-a-way, from trial/update4c (tested 0a9988a60)

Rule: blocked on foot he goes round it; else the whole way anew with that piece shut; else he waits and looks again; the job keeps its step and load.

## Every place where a blocked walk ended the job (read in the code)
| Place | What it did |
| --- | --- |
| js/scene.js walkGiveUp, from nextPathDirection ('no-path') and walkWatch ('stuck') | on foot outside: target set to where he stands, activity cooled down 4 min, "I'll stop here". Waiters (js/postoffice.js waitForArrival, choreGo, farmGo, laWalkTo, keloGoTo) then end with false |
| js/solid.js solidTripWatch -> solidTripEnd(false) | every walk by js/basements.js tripWalk (all buildings, basements, LA): after 9 s rejected with e.solid |
| js/basements.js updateIndoorTrip | the same when a walk is over its longest time |
| js/basements.js runIndoorTrip catch e.solid | trip ended, jobs not done |
| js/workshopbuilding.js wsWalkTo, workshop visit; js/workshopnorth.js wnWalkInside; js/garagehall.js hallWalkInside | no planned way: error before the first step, the stop counts false, visit ends |
| js/workshopbuilding.js wsWalkOut; js/workshopnorth.js wnWalkOut | no way out: he stays inside, visit ends there |
| js/workshopbuilding.js wsChangeFloor; js/workshopnorth.js wnChangeFloor | stairs or lift chosen by distance, never the other when one is shut |
| js/interiors.js, js/garagehall.js, js/workshopbuilding.js walkIn | one fixed doorway |
| js/lalife.js laTurnBack (laLife, laLifeStop, laErrandRunOne), laShutNow, laActShut, LA_SHUT_MS; js/lacity.js laNavShut | outing given up, place left alone 10 minutes |
| js/loopguard.js tryActivity, js/outcomes.js outcomeRecord | false = cooled down and noted as not started |
| js/vehicles.js, js/rigplan.js, js/manoeuvre.js, js/lowloader.js, js/maintenance.js, js/farmland.js, js/quarrymachines.js (state.walkBlocked) | at the wheel: Driving's (BUG-657), not touched |

## State 2026-12-29, Find a way on foot #2 (trial/update4c 42d5e53 merged). NOT yet ready for the join: see "Left"
Code: js/findaway.js (explained at its head) and the hooks #1 listed in git. New since #1:
- The card: "Waiting: the way to the Workshop is shut" while he stands, his job's own words again as soon as he goes on; "taking another way" only when it is another (wayTry, laGoTo).
- wayMayGo: what can't go away by itself (a wall, a parked machine) he looks at 2 s (WAY.GLANCE_MS) and goes another way; a door, a person, a running vehicle, what moved in the last 1200 frames: 9 s as before.
- Kept past 5 minutes: jobs of tryActivity, tasks of the agenda (farm, quarry, roads), and every activity on the list of js/holds.js. Saved in state.wayKept (task, goal, or name and what it was given), first after the game was closed. Let go when what it was given can't be saved (an object that is not his own and not plain) and neither its key nor the agenda can begin it again. Nothing he carried is touched by this; NOT played with a load over a reload.
- choreGo and laWalkTo: their time stands still while the way is shut.
- js/workshopbuilding.js wsObstacles(1): the assembly bay's sawhorses and cart, and the lowest stair flight, are known to his planner (he was led in under the flight and stood there for good). The sawhorses stand 1.0 and 1.8 u further back in their bay. js/glassstudio.js: his place at the pipe warmer -5.56 instead of -5.68 (further off his hands don't reach, tests/glass-studio-work.test.js).

| Check | Result | Code |
| --- | --- | --- |
| solid-check, 29 parts beside the trial | he 0.9 / 0.9 s, 61 / 61 steps, 0 page errors | 0d4c914 |
| stairs, seed 11 | trial 0.7 s, now 0.2 s; 296 s, now 281 s | 8ecd9d2 |
| shop23, seed 11 | 0 touches from 3 cm on, both | dbd1629 |
| plays shut, doorway, load | done; waits 127 s with the right card; the can stays in his hands | 0d4c914 (shut again at 8ecd9d2) |
| plays outside, vehicle, lastreet, lashop | done; round the wall; waits 39 s; round it; waits at the stuck door | 01a06f7 |
| play stairs | done, but NOT proof for the last code: at f9f6408 he was held under the flight, not by the wall; to be played again | f9f6408 |
| longest single step on real time while he waits | findPath 16.9 ms, wayStands 13.7, wayFrame 3.3, wayBare 0.3 | 8ecd9d2 |
Tests: tests/find-a-way.test.js 17 of 17 at 8ecd9d2.
A play's milliseconds count only with --real 1: the play's own clock stretches what may take "1 ms of a frame".

## Left
1. scripts/all-jobs.cjs, 43 or so jobs beside the trial (list in the message to the coordinator).
2. The full affected set, bundle-load, guard-names, smoke, both builds, three of live's old saves.
3. The solid check of all 29 parts once more on the last code (js/workshopbuilding.js changed after it).
## Known gaps
- On a stair landing his middle came within 0.26 of the test wall (his body is 0.28, the limit elsewhere 0.30): beside a rail js/solid.js solidMove allows as near as he already is to anything. Not cured.
- A place no way leads to even without drawn and parked things: as near as he gets, as before.
- North building, garage hall, interiors, Storehouse and Museum have one door in the code: there he waits, he does not go round.
- LA_SHUT_MS is 2 minutes now (was 10).
