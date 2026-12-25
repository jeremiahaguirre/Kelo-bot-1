# Handoff: Farm join #3 (2026-12-25), branch fix/farm-join3, for update 4, NOT live
= fix/farm-join2 31464bf9 + fix/farm-check2 889630e2 + fix/farm-sheds8 2e6c715f + trial/update4c 27e44a48. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-join3
## Done
1. FRAME TIME before the coop. Cured: the floor under a spot asks only the building he is by (farmFloorOf, js/farmmodels.js; 818,290 spots the same as before); with a load he looks only at the walls near him (pathLoadOff, js/scene.js); farm buildings he and the camera are far from are looked after every sixth picture unless something in them moves (farmFar, js/farminside.js). Low there +6.6 % -> +3.3 % (+/- 0.6) before trial/update4c came in. The rest was spread thin over drawing and matrices.
   scripts/perf-same.cjs: by_/in_ areas settle 1500 frames (the land's map was still being made, 1 % of a frame), and before the pump house he walks on free ground (he stood still in one build: +15 % was false).
2. THE TRACTOR stood 41 s: not the parking, the guide led through the squeeze between dryer and bins. FARM_ROUTE.tight 5 -> 20 (js/farmshunt.js): he goes round, off after 9 s. Bays unchanged, old saves untouched. Hitch, put back and park played on the merged code: tractor with plough, cart, sprayer, spreader, disc, drill; big tractor with disc, drill; combine with header: all done but for Open 1.
3. COOKING (N/cooking.jpg: before, now, his own stove): a waiting clip let his arms sink. Reach is held now: pan handle and spatula in the farmhouse (hand at most 3.8 cm off), pan handle and a wooden spoon at his own stove (stoveStir, js/pastimes.js; food orders too, that path not played). The farmhouse pan is bare steel, black on black was not to be seen.
4. BARN FLOOR (N/barnfloor.jpg, above before, below now): too pale on all levels, in summer too. Colour in barn.py and in barn.glb's material (edited in the file, not built anew by Blender).
5. THE PRINTER: he had it in his arms, the check moved him to the farm in the middle of his errand; farmday parts wait for empty hands now. In normal play (play-check) it goes on the bench.
## Gates
On the merge with trial/update4c (728ff3ee): 361 affected files beside trial/update4c pass (3550 tests), smoke 168 models, 0 page errors, both builds good, syntax good, no name twice. Beside the branch before that merge 567 files are affected: those not in the 361 were not run. Full npm test not run.
Touches from 2 cm up, 0: housemeal, fieldplough, fielddisc, cooptend, milkwash, shedgrease, packwash, hayprobe, farmwork4 (before sheds8), shedweld, shedgrease, housemeal (after it). None run after trial/update4c.
## Frame time beside main (High, Balanced, Low; 12 h and 22 h)
Still running as this is written.
## Open
1. The big tractor stayed by the seed drill after putting it back in 1 of 5 runs (N/hitchspy.play.js): 10 u before it stands the cattle pen, only straight back is free there. The same place and way on older builds; what blocked that one run was not found.
2. Not done: fix/farm-sheds9 and fix/crops (merge, affected tests, smoke, frame time of yard and a ripe field), one summer farm day by his own will; farm2's small tools (tiller, mower, rake, balers, mixer) not replayed with the new way.
3. The coop's extra time has no single cause left; look at draws of joined tools and hen house panes if it must go lower.
## Commands (S=<scratch>, exported: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; Q=.claude/handoffs/fix-farm-houses3/play.cjs)
- N/grid.sh: the whole grid ($S/live/_site main, $S/now6 the branch), nothing beside it. N/ptest.sh <list>: test files four at a time, list from affected-tests.mjs --list.
- NODRAW=1 STEP=50 node $Q _site .claude/handoffs/fix-farm-check2/hitch.play.js '{"v":"bigtractor","tool":"drill"}' ; N/guide.play.js: where the search for a way gets stuck.
- OUT=<dir> W=900 HH=600 LEVEL=balanced STEP=33 node .claude/handoffs/fix-farm-sheds3/play.cjs _site N/cook2.play.js '{"shot":"x"}' ; N/town.play.js ; N/barn.play.js '{"doy":20,"hour":9.3}'
- SEE="$(cat N/hooks.js)" with perf-same: ms of each every-frame function.
