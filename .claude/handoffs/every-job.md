# Every job #3 (2026-12-29), branch fix/every-job3 (from fix/every-job2, trial/update4c 5651e35 merged in). For update 4, NOT live. No PR, no AI lines
Job: the 29 entries that said nothing on both builds, BUG-678, BUG-679, five chains of five jobs. Live = main 323e93a.
## The 29: every-job/the-29.md. All play to a good end on ours; none lost
Most lacked something in the prepared game (scripts/all-jobs-list.cjs now has it there); in "fresh" games he was walking off to look at the Workshop as the job began (all-jobs.cjs now waits until he is free). Seven right nos have a mark of their own, no: ['answer', 'why'], and a table RIGHT NO; all-jobs-diff.cjs tells them from a loss and names what says NOTHING. New: machine to the end: pcbmill, pcbline, taurus (all true: 1587, 6785, 1610 s).
## Cured, played in the game
1. BUG-678 js/plants.js: from the plant, off the grid, the planner's way came back whole though its part in the valley was not found; plantTruckReaches asks for that part by itself. A path and a pad place by the pond, east of the pass road. Path true 1092 s, pad 820 (live false). The shut lane west: the mountain bike's bay at (24.8, -29.8), BUG-685, Driving #74's.
2. BUG-686 js/forklift.js FL_OUT_STOPS: a weld over 25 kg never got out past a snowmobile in its own bay; 572 s (live never).
3. BUG-679 js/garage.js vehiclePower, js/maintenance.js: engine, oil and battery by what a vehicle is; tests/vehicle-power.test.js over every kind and name.
4. js/weather.js iceWalkX: on the ice he walks west of the dock, not between the boats frozen in: 13.5 s (94).
5. BUG-694 js/scene.js pathOffGridLeg: on foot off the grid he paced before a long wall between two ways round, live too; the wider window is looked at whenever a way outside could be shorter. To the plant's mixer 33 s (never).
6. js/leathergloves.js gloveHomeFirst, js/agent.js keloIsFree: not free while he lays his gloves back; a garage job after a pour was lost to the lighthouse's planning.
7. js/garage.js garagePartsNew: parts are new from the job's last step on (he said "bald" on new tires).
8. js/plants.js servicePlantNow: the new part and his wrench come along and are in his hands; at the baghouse from its open side. All four true (filter 354 s, mixer 1488, bags 1079, burner 774). Pictures: every-job/service-*.jpg.
9. Checks: scripts/solid-page.js onHisHand (gloves he wears are his). Counts of touches from before are not to be compared with new ones.
## Chains: every-job/chains.json
C1, C2, C3, C4: five of five each (C2 and C4 in their second round, after cures 6 and the wait in all-jobs.cjs). five of five too (a round before stopped on a fault of the touch check, cured).
No vehicle left in a way, nothing left in his hands. In C4 the solar panels' ladder is 8.8 s in him, as alone and on live.
## Closing
Against origin/trial/update4c 09a12ca (merged in): affected set of 564 files, one failure (tests/solid.test.js: plants.js wrote his place twice), cured; that file and the 141 tests round the plant pass after it, the whole set was not run again. bundle-load and guard-names pass. Both builds; smoke 172 models, 0 page errors, 0 local 4xx; live's saves (new game, FARM=whole) 0 page errors, the farm's contents the same. Both pours and the ice walk played once more on the final code: true. Not run: the full npm test.
## The merge with fix/cab-skins3 (ad1ac1e), tried in a throwaway tree
js/scene.js merges by itself and right: meadowFenceWay first in pathOffGridLeg, each of its legs then looks for the shorter end of a wall. By hand:
- scripts/all-jobs.cjs `one`: this branch's lines, with theirs added: `S.climbLog.length = 0; S.climbOf = null;` where S.hits is cleared, and `out.climbs = S.climbLog.map(...)` before `const q = S.report()`.
- GEMINI.md: both.
Joined: 106 tests (long wall, unlisted things, routes, fuel, maintenance); XJ=every-job/walks.js --only '^way:': mixer 36 s (before: never), farm 45 (56), both pastures round or by the gate, no rail walked through; findPath mean 31 ms at the worst walk (21), 50 times for 86; find-a-way plays: all ten as before ("kept" ends false, as it should: he puts the job off and keeps it).
## Open, without a number
- In C5 the livestock hauler's trailer goes through two of the yard's cows for 0.16 s at (310, -24) as it drives off: seen in the count, not looked at.
- BUG-695: the silo's dust collector is drawn on top, he services it from the ground.
- On the way round the wall's south end he brushes the railway at (120, -105.6): 0.2 s, 24 cm, his foot at the rail.
- He rides to and fro between dock and Workshop while a weld waits for the forklift (every 85 s): only when it has no way at all.

# Before that: Every job #2 (2026-12-29), branch fix/every-job2 (from fix/every-job 083479cc5, trial/update4c c881235da merged in). For update 4, NOT live. No PR, no AI lines
Job: jobs STRAIGHT AFTER one another in one game. Done: twenty pairs, the bicycle's stand (BUG-674), closing. NOT done: the five chains of five jobs on other seeds, and the 29 entries of trial-update4c/says-nothing.txt.
## Pairs: every-job/pairs-table.md (list: pairs.json). No fault found that job A left behind
18 of 20 play well to their end. P19 B ends at its good wait (the mill grinds by itself); P16 A is false, alone and on live too (below). No B stood in the way of something A left.
The first round's false (P03: the mixer never got to the hall behind the wrecker) came from the CHECK: every part of the vehicle was set to 95 % worn, so after the one repair it was broken down, no drive home was made and it stayed before the bay. scripts/all-jobs-list.cjs now wears out only the part the job is for: they drive home, P01 to P05 true.
The pairs were played BEFORE the merge of c881235da and before the last cures (P20 after them); replayed on the merge: tires, brakes, frame of the bicycle, the asphalt plant.
Swapped, as job A or B said a proper no: pickup and dump truck to the lake, avid4896 after shopsaber (one sheet), the shed's delivery.
## Cured
1. BUG-674: a repair stand in bay 3 (js/bikestand.js; garage.py bikestand; tests/bikestand.test.js). Seat post up (now a part of its own, bike.py ctl_seatpost), lifted across by bar and saddle, clamped by the post, 0.42 m off the floor; tire changed in his hands, no car wheel. Tires 476 s, brakes 454, frame 641: he and vehicles 0 s in things. Pictures: every-job/bikestand.jpg. A bicycle an old save has on a car's lift begins its job again at the stand (test, not played).
2. The asphalt plant: he stood 213 s behind the panel's cabinet ("the way is shut"), 7.07 s in its post. js/plants.js plantToPanel goes to the open ground before it first: 636 to 415 s, 0.6 s (live 409 s, 0.5).
## Open, all with the job ALONE too (seed 7, LA on), without a number
- do:pourConcrete pad and path: false after 286 s, live too (283 s): the mixer finds no way to (-42.9,-8.9), "route found false" from the start, and stands at (70.7,-25.5). Driving's or the choice of the spot (js/plants.js pickReachablePathSpot).
- do:cleanTheSolarPanels: he 8.8 s in the ladder (6.9 cm), 4.5 s in one go; an earlier list has 9.1 on live. do:buildProject 4.5 s, 3.2 in one go at (34.6,-38.2) upstairs in the Workshop; live 4.46 in that list. machine:shopsaber 1.37 s in its frame (live 1.6 there). do:mowTheLawn 0.63 s in the mower.
- After its job a bicycle is ridden BACKWARDS out of the hall, as every vehicle is.
## Closing, on the merge
Affected tests 134 of 134 files (base origin/trial/update4c); both builds; smoke 172 models, 0 page errors, 0 local 4xx; live's saves (new game, IN_LA, FARM=whole, FARM=half, QUARRY) 0 page errors each, parked machines clear. Full npm test not run.
## Tools
node scripts/all-jobs.cjs --chains <file.json> [--only name] --la 1 --touch 1 --trace 1 --jobs 2 --cap2 2400 --out <dir>: jobs after one another, each with what it left; --trace 1 has the driving's notes too (drv); --shots 'title regex@every ms@how many@ox,oy,oz': pictures. python3 every-job/chain.py <dir> [regex] vt reads it. every-job/mirror.sh <dir>: a build beside a running check. Chains go in the same way: a list of five and its seed.
A pair takes about 5 minutes with two games side by side.

# Before that: Every job #1 (2026-12-29), branch fix/every-job (from trial/update4c 0b54cabf5, a00f0be merged in). For update 4, NOT live. No PR, no AI lines
Job: the 22 garage: entries of scripts/all-jobs.cjs that were not true on 42d5e53 (first round: .claude/handoffs/trial-update4c/drive-42d5e53.json). The rest of the entries is Join #8's.
Live here = origin/main, last js commit 4246a16 (the clone is shallow, 07e3465c is not in it). LA on, seed 7, one play each.
## Result: all 22 play to their end alone
20 were only cut off at 900 s; tires pickup and battery KX308 were false behind another entry in a group. 'running' at an engine is its good end in this list (up to the parts washer he leaves on); the whole engine is garage to the end:engine, not played here.
| entry | now | s | he touches s | vehicles |
|---|---|---|---|---|
| tires pickup / truck / mixer / wrecker / mountain bike | true | 614 / 817 / 928 / 817 / 663 | 0.03 / 0.7 / 0.38 / 0 / 0.1 | 0 |
| brakes pickup / truck / mixer / wrecker / mountain bike | true | 923 / 1122 / 1233 / 1123 / 943 | 0 / 0.63 / 0.38 / 0 / 0 | 0 |
| oil truck / mixer / wrecker | true | 970 / 928 / 926 | 1.23 / 1.11 / 1.03 | 0 |
| hydraulics dump truck / wrecker | true | 980 / 956 | 1.57 / 0.47 | 0 |
| engine pickup / truck / KX308 / mixer / wrecker / mountain bike | running | 1475 / 1487 / 1460 / 1630 / 1508 / 1467 | 0.03 / 0.46 / 0 / 0.28 / 0 / 0.03 | 0 |
| battery KX308 | true alone | 546 | 0 | 0 |
No single touch is over 0.33 s. Live beside, played for two only: hydraulics dump truck true 983 s, he 4.85; oil wrecker true 996 s, he 23.98.
Not replayed after the later cures: brakes, engines, mixer's oil, hydraulics wrecker (its refill was, 0 s) and the tires except pickup.
Over 900 s and why (work, not walking): brakes 15 + 5 game min, oil and hydraulics his own steps, engine 0.7 h up to the washer. The coordinator: fine.
## Cured
1. Tire change 45 game min, now 10 as docs/JOB_TIMES.md says (js/machines.js WS_CYCLES.garage): 1662 to 614 s.
2. A bicycle wore an engine and oil, he rebuilt a mountain bike's engine: js/garage.js garageNoEngine, js/maintenance.js maintServiceLines. An old save's bicycle loses them without an error (test). Entries engine / oil / battery mountain bike leave the list.
3. Dump truck's refill, he 34.6 s in one go in the oil dolly's lever: he was sent into the gap behind the cab and drifted there (js/skins.js skinStepBack keeps his head clear). js/oilchange.js oilSpec S.fill (outside the body), OIL_DOLLY_BY. Picture: every-job/refill-dump-truck.jpg.
4. Wrecker's side 0.6 s: garageStepTo tried 0.525 from a machine's side first, though 0.6 was measured as the least: GARAGE_SIDE_LEAST.
## Open
BUG-673 (Driving #74): battery KX308 straight after brakes KX308 is false: a planned manoeuvre puts it 4 cm into the parked dump truck and then no plan may start. Live false too. Play: XJ=.claude/handoffs/every-job/after.js node scripts/all-jobs.cjs --la 1 --trace 1 --group 2 --only '^(garage:brakes KX308 excavator|probe:battery after)$' --site <build> --out <dir>.
Seen, without a number: on the four-post lift he touches the runway at the mountain bike's frame weld and oil change (first round: 1.8 and 3.1 s); the oil entry is gone, the frame weld was not looked at. A bicycle's tires, brakes and frame are still done on a car's lift.
Next part, if the coordinator gives it: garage and Workshop jobs in PAIRS, B straight after A.
## Tests
On the merge: affected tests 121 of 121 files (base origin/trial/update4c), syntax, both builds, smoke 172 models, 0 page errors, 0 local 4xx. Not run: the full npm test, an old save in the browser.
## Tools
scripts/all-jobs.cjs --trace 1: what fills the time, by his title, and what he said when and where. XJ=<file.js>: own plays beside the list. A run that is stopped writes PAGE entries: take them out before going on.
every-job/: hyd.js (the refill alone), map.js (where he can stand), who.js (which code moves him), obj.js (what he is in), after.js and pair.js (one job after another), film.cjs, res.py, waitn.sh.
