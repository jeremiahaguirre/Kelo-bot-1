# Early count #1, branch fix/early-count (2027-01-01). No PR, no AI lines, no questions to Jeremiah; reports to the coordinator
Lists early-count/l01 to l10.txt (618 entries, ordinary game), checker 917c48a7ba, counted beside live-count with early-count/cmp.cjs; small results in early-count/new.json. Grown game: Join #23. l05 to l10: Early count #2 (fix/early-count2).
| list | sha | entries | let through | minutes, two pages | lost |
|---|---|---|---|---|---|
| l01 | 8c05cdb11 | 38 | 0 | 68 | none |
| l02 | 8c05cdb11 | 34 | 0 | 65 | none |
| l03 | c9f8b821e | 77 | 0 | 65 | low-loader's practice (BUG-796) |
| l04 | 3dff1833c | 29 | 0 | 73 | do:paveRoad (BUG-805) |
| push.txt (60 jobs in which he pushes, or may) | 79c7cc1f | 60 | 0 | 49 | none |
| l06: Early count #2, not mine any more | | 84 | | | |

## Cured here
| bug | cause | cure | played |
|---|---|---|---|
| 791 garage body work slow | his place at the MIG cart lay in the four-post lift: 25 to 27 m round for legs of 1 to 6 m | the cart is turned to the aisle (js/garage.js); test hall-stands-free | loops gone. Still 16 to 22 % over live (mixer 7): helmet, gloves and gun really fetched, the coordinator: stays |
| 796 low-loader never practised | practicePlace asked drvPlanFor, which says nothing for a rig that bends | two known places, looked at with llWayOut (js/skills.js PRACTICE_ROUND.rig) | true, 119 and 128 s, 0 touches, 0.5 u off its bay |
| 805 paving given up, roller in the railway | 1. his own gloves (objects of their own) were "in the way" of what he pushes, js/liftsolid.js lsCartFrame: 5 s a time, twice = over 8 s, job false. 2. after 5 s that check let everything through, and it could be crept past. 3. the roller, standing still while he worked, went on his planner's map: no way round his own roller, and "no way" meant on as on foot, without its width | 1. js/solid.js solidOwn: gloves, snow gear, what he pushes and its goods; solidYardFrame too. 2. a brush of 6 cm at most, measured from the first contact. 3. no way: he stands and looks again up to 4 times (pushRouteNone). Also PUSH_ROUTE.tool (the tool's true room first) and pushWalkOn (held: tried again; sent elsewhere the job stops) | df7633da: three pavings true, 994 to 996 s, roller 0 s in anything |
| card "At a practice run" too early | the place's name was set before the place was known | practiceAtOnce: from when he sits in it | test only |

## Looked into, no loss
Farm tractor rounds longer: takes the implement back first. Grader, bike: other bays. quarry:from the start: gets further than live. Mixer oil: drives it home too. scooter:to its dock: false on live too. The rest in the messages to the coordinator.
## Open
1. READY for round 20: **df7633da2043db5a6b894188957215c83ae0c04b** (base 3dff1833c): affected tests 244 of 244 files, site and mobile built, smoke 176 models, 0 page errors. 19 pushing jobs and both goods trips played on it; the other 41 of push.txt on 79c7cc1f only. do:loadingBayRun 40.6 s (38.0 before, live 37), one play.
2. early-count/build.x.js (XJ=): the farm's buildings with their materials on site, one round of the building per stage; not played in this short form, live neither. "workshop" ended at once with "reaching the building" on ours: does live too?
3. "garage to the end:engine": still at it at 6000 s on both; play ONE of them long on both.
4. farmland:fence the same, 6000 s on both. do:returnVehicleHome 46 s to live's 37, twice: not looked into.
5. (order:a part for his own build is BUG-803, cured on fix/early-count2.)
6. (l06 is Early count #2's.)
## How
Build to SCRATCH/b/<name>, live = origin/main to SCRATCH/b/live, its game code is that of the stored counts. list.sh <nn>: a list and its comparison. re.sh <tag> live new '<regex>': once more alone, traced, both; tr.cjs <tag> '<entry>': seconds under each card side by side. *.x.js: own scenes (XJ=). Replace the scratchpad path in all of them.
## Traps
- A cause worked out on a model is a guess: the roller's first explanation fitted the numbers and was wrong; write down the plan in the game (rr.x.js).
- Gates before READY, whole: my own tests were green, job-groundwork was not.
- all-jobs.cjs goes on in an old --out: new folder for each play. A traced and an untraced play go different ways (the roller touched the railway only traced): play both.
- cat of a run's output while it runs is empty until its end: wait for the notice.
- A commit's message is written after the test's result, not before (89053b78 and 17f38809 say wrongly that a test passes; 8bc45e10 puts it right).
