# Cab skins #6 (BUG-680 to 683), branch fix/cab-skins3 from fix/cab-skins2 4b3642cd8, trial/update4c b246947 joined. Not live, no PR.
## BUG-680 bulldozer: cured
- Cause: at some headings his palm slips 6.6 cm off the door's pull (limit 4.35) with the door 8 degrees from shut; it stood, and js/cabdoors.js held the climb for it up to 2 s, his thigh in the console: 2.31 s in ONE climb. Not slope, not blade.
- The door goes on by its own weight (S.swing) with nothing of him in its way; KELO_CAB_IN may have a foothold of its own for the way out (`off`).
- Found on the way: a door that no hand is at (js/cabdoors.js keloDoorNobody) stayed shut: the tow truck, model only just there, 12.5 cm through it. It opens by itself now.
- scripts/climb-table.cjs: every machine, six places, EACH climb by itself, ours beside live (`--beside`). all-jobs.cjs keeps `climbs` in results.json; the old seconds were summed over climbs at one spot.
## BUG-681
- Dozer Nebula 10.5 -> 3, grader Aurora 7 -> 2.4, grader Spark out 6.5 -> 5, big tractor Nebula 4.3 (live 5.3), Pine lower at both. Paver Solar Flare: the wheel is still folded as he sits down; his breath, 1 cm, had his rays over its rim or 14 cm in it. He holds his head up there: in 0 to 1.4, out 5.8.
- LEFT: see the numbers in the report and tests/cab-skins.json (Pine in at grader and big tractor; combine Spark in about 13).
- The search's nod range was too narrow (-0.1): with -0.5 Pine moved at last.
## BUG-682 things in no list
- By their NAME: js/solid.js knew air and soft plants by pieces of words. meadow-Fences, sc-reed, sea-t, d-rain, g-rain, water_tank, smoked. Whole words now (solidWords). scripts/solid-page.js had the same rule and was blind to them: COUNTS OF BEFORE AND AFTER THIS CANNOT BE COMPARED, live must be counted anew with the new checker.
- js/meadowlife.js meadowFenceWay, asked by findPathNow and pathOffGridLeg (js/scene.js): round the pastures or through the gate. A vehicle is too wide for the gate.
- The two "lamp posts" are the yard's corner bollards: in worldObstacles now (js/ownside.js yardPostsPut).
- Next ones: tests/unlisted-things.test.js (every name in models and code) and scripts/unlisted.cjs (the world as it stands; LA=1).
## BUG-683 oil change: cured
- The oil dolly: turned where it stood, he was squeezed between it and the waste drum. js/oilchange.js oilWay looks at his whole way behind it, draws it out on a slant if need be; the pan's grip 0.48 from him as the dolly's.
## Container
- Copy _site before a run (a build under a running game spoils it). `XJ=<file>` of all-jobs.cjs plays a job of your own, also with a function of the game replaced to log.
## Checks (joined with trial/update4c d49a6ce51)
- Affected tests --base origin/trial/update4c: all pass but 5 tests in job-groundwork, job-recovery, metre-jobs, the same 5 fail on that trial without this branch (BUG-696, its own work in progress). bundle-load, guard-names 6 of 6. build:site, build:web good. Smoke 0 page errors. Live's saves, plain and with the whole farm: nothing lost, 0 page errors.
- Frame time against the trial: Low drive -1.6 %, yard -1.0 (a first run +2.7, he had walked another way there), town -0.5, seat1 -2.3; High drive -0.2, yard -1.5; error 1.6 to 3.3.
- 44 jobs round what became solid beside live (checked before the last join): none works on live and not here. He touches less in all but three (walk to the cyber cafe 0.17 s, once, not on replay; the snow shovel at the paving 0.47 against 0.23; both small).
- Full home map with farm and all vehicles, and LA: scripts/unlisted.cjs finds only ground, reeds, light, far pictures, loose feed.
## Left, not proven
- A vehicle's way ROUND a pasture's fence (it stops at the rails; no job found that crosses one).
- One measurement of a skin at a cab wavers up to 7 cm: combine Pine in, kept 5.2, is 8 to 13, before this branch too.
- Crusher getting in 0.26 s, live 0.20 (6.9 cm, live 12.5). Dump truck and mixer out 6.9 cm for one frame.
- He stood 3 s in the bulldozer's climb out once (636.6,-115.4), touching nothing; not looked into.
