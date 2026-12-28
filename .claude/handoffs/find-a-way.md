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
