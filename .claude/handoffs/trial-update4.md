Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Update 4 join #1 (2026-12-25), branch trial/update4. No PR, no AI lines. Main 7646c03f (update 3 live) is merged
In it: fix/driving-trips4 b81a17e6, trial/eightysixth 0f63e813, fix/solid-vehicles28 ae4cbe43. Last game code fe0e193f. All plays: High's checker, seed 7, ONE play each.
## Done
1. Joins. hallColumnsPush: the recovery truck's version holds both cures. On aaf76cb6: affected tests 4708 of 4710 (the 2 were the dock test, see 2), smoke 168 real models, 0 page errors, 0 local 4xx, build:site and build:web ready; garage:tires truck true 1844 s, garage:brakes truck true 1187 s, tow of a pickup from (63.5,-44) and the wrecker home true; no vehicle in a thing. All before the cures below.
2. tests/dock-way.test.js failed from 25 December on by the real date (lake frozen in it): a summer day of its own, 598a10da. On main.
3. Snowshoes (all lines had it): taken off beside the jaw crusher they stood in its way; the crusher and the low-loader went through them, up to 2 m, or stuck there. Now clear of the vehicle and of the way it sets off, js/snowgear.js gearClearOfVehicles, f1c7f174.
4. The grader at (66,-147): the rig needs an EMPTY lane at the end of Pass Road (x 62.4 to 71); even the compactor there, or the grader 4 u back, shuts it (handoff probe dk.js). js/machinepark.js: truck 73.6, grader 81.4, compactor west -17.5, old saves moved once (machineParkV 6). 63dd82c9, fe0e193f.
5. farmGo gave up while he put on his snowshoes ("stuck"), every farm and quarry walk: js/farm.js asks keloSeeingTo, 9c723470.
6. Quarry step 5 WITHOUT LA, played from stage 3: true at the 2nd try, 2520 s, no vehicle in a thing (build j6 = 9c723470, before the compactor's last place). Every line before: "machine out of reach".
7. Loading place no longer on a street lamp (it stood on the one at (67.9,-66)), js/lowloader.js stands. A drive that ends within 4 u of a place that is taken counts as there, js/vehicles.js besideTaken.
Tests reached by these six files: 2074 of 2074 (227 files), on fe0e193f.
## Open, in this order
1. PAVER HAUL (setup.sh, then r7.sh; part p4 of x4.cjs), to (72,-140) / home. A POSSIBLE LOSS BY THE NEW BAYS:
   | build | no LA | LA |
   |---|---|---|
   | driving-trips4 | false / true | true / false |
   | join before the cures | false / false | true / false |
   | now | false / false | FALSE / true |
   Not the lamp check: without it the same to the second. With LA the rig now loads at (-27.7,-107.5), not (-36.5,-161), and is held by something at (5.9,-111.9) at (13,-107.4), three times: find out what stands there (ob.js names what is drawn at a point) and why the way passes it. Without LA it stops at the doorway's corner (73.9,-139.9), 3.9 u short; besideTaken did not count there, not looked into. Between two bay layouts the first leg was true once (build j5): one play says little, play seeds 7 and 11.
2. Quarry step 5, first try "stuck" with both plants in place: not looked into (q5.l; tr2.py <out> <from s> <to s>).
3. Quarry step 5 WITH LA: "machine out of reach" on every line, driving-trips4 too, when played from step 5: the crusher at (135,-95) is to crawl 142 u to a loading place at (-7,-117.5) and is stuck after 6 s. The whole plan from step 0 was not played on the join.
4. Grader to (60,-120): false, 6 u short; not compared with an older build. Grader, truck and compactor all get home from their new bays.
5. Tows from (20,-30) and (40,-28): the wrecker stops 13.3 u short, "rig-no-way-in"; it gets home. The winch is not begun: js/maintenance.js maintTowIn, step 'reach'.
6. Mountain bike to (-20,6): false as before; to (-10,6) true, stops at (1.1,7.6). (17.4,-2.4) is the edge of the parcel pad, (-41.6,-1.4) a tree. BUG-511 not worked on.
7. Dark sliver beside the weighbridge: not begun. Frame times (step 4 of the job): NOT MEASURED. Old save on the join, the 20-part table, garage jobs with LA or after the cures, smoke and build:web after the cures: NOT RUN.
8. To come in when the coordinator says: farm line, surf line, fix/solid-vehicles29.
## Tools
.claude/handoffs/trial-update4/setup.sh <scratchpad>, then builds in <scratchpad>/b/<name>. pj.sh out js site la: a probe in the game (no eval there: CSP). fake-date.cjs: OFF=<hours> NODE_OPTIONS="-r ...": tests on another date. run.sh keeps to four browsers; all-jobs.cjs does not count in it.
