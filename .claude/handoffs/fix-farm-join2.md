# Handoff: Farm join #2 (2026-12-25), branch fix/farm-join2, for update 4, NOT live
= fix/farm-join 6b076a70 + fix/farm-check 73b69ebc + fix/farm-sheds6 019a9449 (packing shed finished, hay shed; their winter, building stages and last flaws are Farm sheds #7's). Main c869832b is in. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-join2
## Done
1. FRAME TIME. Accepted by the coordinator. What cost it and what cures it: hidden rooms he is nowhere near rest in the matrix round (userData.rest, farmInShow in js/farminside.js, js/matrixfast.js: 4879 -> 4549 objects a frame, live 4507); one look for all farm floors (farmByBuilding, js/farmland.js); the coop's, pump house's, shed's and milk house's panes in one pass (farmPane, js/farmmodels.js); from sheds5 the milk house's door and the packing shed.
2. TOUCHES. The farm's parked tools are in his way on foot, as parked machines are (farmToolsStanding, js/farm.js; js/machinepark.js; tests/farm-tools-foot.test.js): the mower touch is gone. He goes round the porch (farmOverPorch, js/farmland.js), and from the grass beside its end he is not sent back to its step (farmHouseWay, js/farmhouse.js; tests/farm-porch.test.js). Hens keep clear of where he will be after his step (js/hens.js). The coop's open door leaf is in his plan (FARM_COOP.beside). The bought hen feed is fetched from the shed's open floor (farmFeedSpot, js/farm2year.js; the bag went 22 cm into the wall).
3. Clearing with the new trees: one strip played (strip 3): 19 trees, 16 stones, 324 s, 0 jumps, nothing left lying; they fall, are pushed to the heap and sawn there. N/clearing.jpg, looked at. The whole land in one go was not played again.
4. Farm day by his own will, summer and winter, looked at in pictures (N/summer-*.jpg, winter-*.jpg, all six sheets): 0 page errors, 0 jumps. scripts/play-check.cjs switched his will off for a farmday part and showed him standing all day: cured.
## Measured (perf-same, main against the join; before the touch cures)
| spot | High | Balanced | Low |
| barnyard 12 h | +1.9 (+/- 2.8) | -0.7 (4.7) | -2.3 (2.0), +1.5 (1.6) |
| barnyard 22 h | +2.2 (1.7) | - | +1.2 (1.9) |
| before the farmhouse | -3.1 (1.0) | -0.1 (1.3) | +1.6 (2.6), at 22 h -3.1 (1.4) |
| before the coop | +0.4 (1.5) | +3.0 (2.7) | +2.9 (1.5) |
| before the shed | -2.5 (1.4) | -3.4 (1.7) | +0.6 (4.0) |
| before the milk house | -1.7 (1.6) | -2.4 (1.5) | +0.7 (3.2) |
| before the pump house | +3.0 (0.8) | +4.6 (5.0) | - |
| before the packing shed | - | - | -11.8 (3.0) |
| meadow | 0.0 (3.7) | -0.4 (1.2) | +1.0 (1.0) |
| uncleared land, new trees | +1.6 (2.3) | - | -2.7 (1.0) |
In the barn -8.6 / -6.3 / -4.1, in the shed High -10.9, in the coop Low +4.3 (2.7): live has no inside, he stands before it there. Farmhouse inside on High 19.2 ms a frame, no fair comparison.
js/vehicleparked.js, fix/solid-vehicles30 with it on against off, barnyard: Low -11.3 %, High -4.9 %, 87 draws fewer.
- solid-check TOL=2 on the last code: coopfeed, cooptend, coopeggs, coopclean 0 touches; milkwash, milkcheck, milkbottle, shedsweep, shedgrease, packwash, packfruit, packrotate 0 (these eight before the porch, hen and coop door cures); all really ran. farmday1, 2, 3: only 2.3 cm at the fence's gate, one frame. farmwork1 and 4 (TOL=3): 0.
- 418 affected test files pass; smoke 168 models, 0 page errors, 0 local 4xx; build:site, build:web, syntax, no name twice. The full npm test was not run.
## After fix/farm-sheds6 came in (all of the above was before it)
- Beside main, 100 frames, 2 copies: barnyard Low +0.6 % (+/- 0.2), High +2.0 (2.2); before the hay shed Low +1.8 (1.1), High +2.5 (2.1); BEFORE THE COOP LOW +6.6 (+/- 0.8, 0.5 ms), it was +2.9: not looked into, js/vehicleparked.js is to take off more there; measure it on update 4's join. Balanced not measured again.
- THE CHECKER WAS WRONG about hens: scripts/solid-page.js kept a moving copy where it had stood up to 8 frames before. Cured. Earlier touches with hens, here and in older handoffs, may have been that. With the hens' keeping away switched off it finds 8 to 14 touches a job.
- cooptend, coopfeed, coopeggs, coopclean, packeggs with three seeds: 0 touches from 2 cm up. hayprobe, haylist, hayfork, packwash, packfruit, packrotate: 0. farmday2 2.2 cm at the gate, farmday5 the printer (Open 2). In 16 more jobs in the coop no hen came nearer than 48 cm.
- Gates on the last code: 419 affected test files pass, smoke 168 models, 0 page errors, 0 local 4xx, both builds good; the full npm test was not run.
- EVAL='js' on scripts/solid-check.cjs runs a line in the page before the part; what it logs as 'SAY ...' is printed.
## Open
1. The pump house's corner, 3.7 cm, one frame, with SEED=5 before the last merge; with seeds 5 and 11 after it: not there.
2. farmday5 (winter): 12.5 cm in a 3D printer on the ground at (331.3,-91.1). Read from the numbers, not seen: he carries it home as the test's day begins and lays it down where he gets into the tractor.
3. The old faults in town that solid-check lists under ARMS (his hand 4.7 cm at the printer's bench) are not the farm's.
4. Old saves with a farm: left to Farm check #2 on the coordinator's word. An old save on the packing shed: open since sheds #5.
5. Panes (N/panes.jpg, before above, now below; coop, then pump house; by day and evening): the same. In the pump house pictures its walls can be missing: seen on an older build too, comes and goes; 24 s in play showed no faded wall, so probably the follow camera's fade left on by the picture script, not proven.
6. For the vehicles' owner: see-through two-sided window glass is set up twice a frame (0.05 to 0.13 ms a vehicle in view); forceSinglePass would cure it, not tried.
7. A half-built farm with the new sheds: Farm sheds #7.
8. Seen in the pictures, not looked into: the big barn's floor is nearly white in winter (N/winter-3.jpg, Low; snow's colour on it or too much light); he cooks with his arms hanging in all but one of 17 pictures, one every 20 s (summer-2, summer-3, winter-3).
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; git fetch --unshallow)
- SAVE=$S/farm.json HOUR=12 LOG=1 node scripts/perf-same.cjs <main>/_site _site fast barnyard,by_coop,in_barn 120 3 (new areas by_<building>, in_<building>, meadow, wild; meadow and wild each in a run of their own; look at "he at most .. u apart": far apart means he walked in one build only)
- SEE="$(cat N/cost.see.js)" with the same call: ms and draws of every part of the farm. PROF=1 names functions by their source file.
- JOBS=4 TOL=2 LOG=1 node scripts/solid-check.cjs cooptend,coopfeed,coopeggs,coopclean out.json
