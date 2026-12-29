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

## State 2026-12-29: written, partly proven. NOT ready for the join
Code: js/findaway.js (all of it is explained at its head), hooks in scene.js walkGiveUp + keloWalkStep, solid.js solidTripWatch, basements.js updateIndoorTrip, holds.js keloSeeingTo, loopguard.js tryActivity, agent.js runAutonomousLifeTick, workshopbuilding.js (wsWalkIn, wsWalkOut, wsWalkTo, wsChangeFloor), workshopnorth.js, garagehall.js, lalife.js laGoTo/laBackToStreet, lacity.js. At the wheel nothing changes (a test says so).

Two faults found by playing it, both cured in js/solid.js, both for the solid check to look at:
- solidLook: a thing whose geometry was only written anew (same outline, same place) within 1.8 of him counted as "in his hands" for 1200 frames: he went THROUGH a wall he stood at. It was in the game before.
- solidShutIn "made anew" took the things off the list; now looked at in place (solidLookAnew), within 6 u instead of 18. During a wait it is asked for only when solidWayOutSteps finds no way out at all.

| Play (scripts/find-a-way.cjs) | Result | Code |
| --- | --- | --- |
| 1 outside, wall between home and Workshop | round it, done in 32 s, never nearer than 0.31 | db6f669 |
| 2 doorway, staff door walled up | another way in, done in 119 s, 0.30 | b140714 |
| 3 stairs, wall on the flight | down again, lift, on floor 2; the end of the job was NOT seen (cut at 100 s) | c427b45 |
| 7 shut 2 min | waits, off about 5 s after it opens, done, 0.30 | b140714 |
| walls gone after 20 s (stands in for 6) | off about 3 s after, done, 0.30 | b140714 |
Pictures: .claude/handoffs/find-a-way/ (first sheet of the b140714 plays).

Tests: tests/find-a-way.test.js 10 of 10. Affected set 4958 of 4961 at 53076cd: 2 were the known faceGear ones, 1 cured (saved-fields). NOT run again since the changes in solid.js; 75 of 75 in the nearest files at b140714.

## NOT done
1. Plays 4 (LA street), 5 (surf shop before he goes in), 6 with a real vehicle that drives off. LA is unit-tested only. Plays 1 and 3 once more on the last code, 3 with --game 160. None of the plays carried a load.
2. scripts/all-jobs.cjs, 40 jobs beside 0a9988a60 (seconds and metres).
3. scripts/solid-check.cjs with LOG=1: needed, solid.js changed for everything.
4. Frame times: wayBare and findPath run whole in one frame (once per wait, and at each try); the scan takes 0.4 ms a frame while he waits. Not measured.
5. Three of live's old saves.
6. The full affected set, bundle-load and guard-names by hand.
## Known gaps
- After the game is closed and opened only the job's name and goal are kept (state.wayKept), not its step or load: its rest is lifted, it is not put first (wayKeptGo). Rule d) asks for more "if possible".
- Past 5 minutes only a job begun through tryActivity whose promise ends with it is kept; others end as before. The kept job starts from its own beginning, unless it keeps its steps itself.
- A place no way leads to even without drawn and parked things: as near as he gets, as before.
- North building, garage hall, interiors, Storehouse and Museum have one door in the code: there he waits, he does not go round.
- basements.js trips plan with routeInside, which falls back to a straight line; they are held by tripWalk only.
- LA_SHUT_MS is 2 minutes now (was 10).
- In a play a wall must be given to solidLookAll at once (the script does): the scan finds a new thing only seconds later.
