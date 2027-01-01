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
| 805 paving given up, roller in the railway | 1. his own gloves (objects of their own) were "in the way" of what he pushes, js/liftsolid.js lsCartFrame: 5 s a time, twice = over 8 s, job false. 2. after 5 s the check let everything through. 3. it could be crept past, 4 mm a step, its gauge ends at 8 cm. 4. the planner gave the tool the small room of his body | 1. solidWorn in js/solid.js solidOwn (gloves, snow gear). 2. then a brush of 6 cm at most, never through. 3. measured from the first contact. 4. PUSH_ROUTE.tool, the closer room only where there is no other way. And pushWalkOn: a stopped walk is tried again (4 times) | paving true each time since (it was false four times of four); last state being played |
| card "At a practice run" too early | the place's name was set before the place was known | practiceAtOnce: from when he sits in it | test only |

## Looked into, no loss
Farm tractor rounds longer: takes the implement back first. Grader, bike: other bays. quarry:from the start: gets further than live. Mixer oil: drives it home too. scooter:to its dock: false on live too. The rest in the messages to the coordinator.
## Open
1. READY for round 19: not given yet (see the end of this file).
2. early-count/build.x.js (XJ=): the farm's buildings with their materials on site, one round of the building per stage; not played in this short form, live neither. "workshop" ended at once with "reaching the building" on ours: does live too?
3. "garage to the end:engine": still at it at 6000 s on both; play ONE of them long on both.
4. farmland:fence the same, 6000 s on both. do:returnVehicleHome 46 s to live's 37, twice: not looked into.
5. order:a part for his own build: false after 22.5 s on ours, one play, live has no count: second play, live beside it.
6. (l06 is Early count #2's.)
## How
Build to SCRATCH/b/<name>, live = origin/main to SCRATCH/b/live, its game code is that of the stored counts. list.sh <nn>: a list and its comparison. re.sh <tag> live new '<regex>': once more alone, traced, both; tr.cjs <tag> '<entry>': seconds under each card side by side. *.x.js: own scenes (XJ=). Replace the scratchpad path in all of them.
## Traps
- all-jobs.cjs goes on in an old --out: new folder for each play. A traced and an untraced play go different ways (the roller touched the railway only traced): play both.
- cat of a run's output while it runs is empty until its end: wait for the notice.
- A commit's message is written after the test's result, not before (89053b78 and 17f38809 say wrongly that a test passes; 8bc45e10 puts it right).
