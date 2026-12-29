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

## State 2026-12-29, Find a way on foot #2 (trial/update4c 42d5e53 merged). READY for the join (code 1799538)
Code: js/findaway.js (explained at its head) and the hooks #1 listed in git. New since #1:
- The card: "Waiting: the way to the Workshop is shut" while he stands, his job's own words again as soon as he goes on; "taking another way" only when it is another (wayTry, laGoTo).
- wayMayGo: what can't go away by itself (a wall, a parked machine) he looks at 2 s (WAY.GLANCE_MS) and goes another way; a door, a person, a running vehicle, what moved in the last 1200 frames: 9 s as before.
- Kept past 5 minutes: jobs of tryActivity, tasks of the agenda (farm, quarry, roads), and every activity on the list of js/holds.js. Saved in state.wayKept (task, goal, or name and what it was given), first after the game was closed. Let go when what it was given can't be saved (an object that is not his own and not plain) and neither its key nor the agenda can begin it again. Nothing he carried is touched by this; NOT played with a load over a reload.
- choreGo and laWalkTo: their time stands still while the way is shut.
- js/workshopbuilding.js wsObstacles(1): the assembly bay's sawhorses and cart, and the lowest stair flight, are known to his planner (he was led in under the flight and stood there for good). The sawhorses stand 1.0 and 1.8 u further back in their bay. js/glassstudio.js: his place at the pipe warmer -5.56 instead of -5.68 (further off his hands don't reach, tests/glass-studio-work.test.js).

- js/solid.js: beside a thing that stays and covers his place at work he is there (SOLID_BESIDE 0.8), only at the end of a level walk that says so (wayToPlace: wsWalkTo, wnWalkInside, hallWalkInside) and never while there is another way: on the stairs it had led him up through the air. Deep inside such a thing he gives up soon. Touching a loose piece he is let out of that piece only (solidPutIn parts), not of the whole table.
- A job kept three times over and still shut is let go (wayKept.times).
- js/storehouse.js putAwayItems, js/basements.js finishSkippedJobs (job.stays): shut out for good, what he brought stays on his list; it was booked onto its shelf from afar.

| Check | Result | Code |
| --- | --- | --- |
| solid-check, 29 parts beside the trial | he 0.3 s, trial 0.9 s; 61 / 61 steps on both; 0 page errors | 173dbf8 |
| stairs, shop1, shop23, seeds 7, 11, 23 | 0.2 s each, trial 0.7 s | dbd1629 |
| 40 jobs beside the trial | none lost, 36 good on both, 3 not possible in the prepared game on either (paintPicture, takeOutOfMuseum, pcbline), welding was slower | dbd1629 |
| welding and woodshop again | 257 s (trial 273), 2001 s (trial 2014); woodshop 8.3 s in things (trial 8.0), the 0.3 s not explained | c241879 |
| play stairs | turns back at the wall, lift, to the job's end | 173dbf8 |
| plays pickup, load, la-footpath, surf-shop | done, looked at (sheets in find-a-way/) | c8da95f |
| plays shut, doorway | done | 8ecd9d2, 0d4c914 |
| play kept: Storehouse walled in with a thing in his hands, kept, saved, opened again | it comes first, he carries it there himself | 1799538 |
| longest single step on real time while he waits | findPath 16.9 ms, wayStands 13.7, wayFrame 3.3, wayBare 0.3 | 8ecd9d2 |
| live's saves: new game, whole farm, saved in LA | 0 page errors, farm differs: nothing | 173dbf8 |
| affected set against trial/update4c 42d5e53, bundle-load, guard-names | one failure, floor1-real-size (the trial's own, below); 6 of 6 | 1799538 |
| both builds, smoke, whole-farm save, solid parts indoors and life, 5 Storehouse and Museum jobs | 0 page errors, farm differs: nothing, 0.2 s in things as the trial, 5 of 5 in the trial's time | 1799538 |
A play's milliseconds count only with --real 1: the play's own clock stretches what may take "1 ms of a frame".

## Not measured, not played
- Whole frames beside the trial ("at most 2 % more"): only the hook itself, 0.00 ms a frame when he does not wait, 0.4 ms while he waits.
- The other 38 jobs were not repeated after dbd1629. Of the kept jobs only putting away was played over a reload.
## Finds, not this branch's (no number given)
- tests/floor1-real-size.test.js fails on the trial 42d5e53 too: "gearDed in aisle".
- Woodshop job: he stands too close to two things (34.6,-38.2 and 26.6,-36.5 in the north building, floor 3), 7 cm, on the trial too.
## Known gaps
- On a stair landing his middle came within 0.26 of the test wall (0.30 elsewhere): beside a rail js/solid.js solidMove allows as near as he already is to anything. Not cured.
- An activity given an object that is neither his own nor plain can't be begun again after a reload, unless its key or the agenda can.
- A place no way leads to even without drawn and parked things: as near as he gets, as before.
- North building, garage hall, interiors, Storehouse and Museum have one door in the code: there he waits, he does not go round.
- LA_SHUT_MS is 2 minutes now (was 10).
