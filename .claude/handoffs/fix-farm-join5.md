# Handoff: Farm join #5 (2026-12-28), branch fix/farm-join5, for update 4, NOT live
= fix/farm-join4 3721fe1 + fix/crops2 3e65234 + fix/farm-speed 2d942c4b + trial/update4c df7ac7118 (roads and quarry). READY for the join was 03c6aefff; after it only the cow (item 9) and papers. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-join5
## Cured
1. A NEW FARM WAS NEVER FINISHED: the workshop is built inside the machine shed, whose walls are real now, and he was sent round the outside of its square into them ("reaching the building", for ever). Now from the shed's floor (js/farm.js farmBuildStep `within`).
2. The small tractor drove 2.1 m deep through the hay tedder and 1.1 m into the square baler, live too: no way found round the tool from where he first stood, he went through its place at once. Now from up to three other spots with the tool a thing like any other, through it only last; and a way ends no further back than the hitch (farmAtCoupling, farmPathClear C.pin).
3. Fencing the farm he stood ON the line, posts and wire 12 cm in him, 801 s in all, live too: now a step beside it (farmLandStep `beside`). The pasture's fence likewise (farm2FencePasture, from outside).
4. The combine that stood with its header where that goes drove a round and set it down the other way about: 31 cm. It is set down where it stands.
5. 180 hp tractor: shin 5 cm in its steps and in the wheel's stand (js/kelo-cab.js KELO_STEP_BALL, KELO_CAB_IN): 0.
6. A bag of feed 9 cm in the barn's wall round a corner: js/motion.js looks on as far as what he carries sticks out.
7. He ran past the herd: he follows the last cow (farm2HerdBehind, js/farm2year.js).
9. A cow standing in his way: the look ahead of js/motion.js knows her (farm2CowsAt, js/farm2view.js): 1.9 s, 16 cm before, now two brushes, 0.24 s, 11 cm.
8. Clouds: Farm speed's cloudPuffsParted kept, the other cure taken out.
## Touches from 2 cm up (TOL=2)
0 in all of these, each ended true: field work (plough, disc, fertilize, seed, spray, harvest), mow, ted, rake, bale round and square, till, plant, cultivate, dig, pick, water, prune, pick apples (1627 s) and cherries, hens, eggs, milk, herd out and in, feeding by hand and by mixer, bedding, packing, machine shed, haul bales, 22 of 23 tools hitched, set down and put away; every building from first stake to done, fence, pasture, drain. (The herd, hens, health check and feeding by hand were played again on the last code: 0. Field work, plots, orchard, hens, milk, packing and shed were played before farm-speed was merged; after it: mow, ted, bale, haul, hitch, herd, pasture, climbing.)
Building and land steps in the touch check have their waits shortened, the ways are real.
Left: combine and header 2.6 cm for 2 frames; a hen 3 to 5 cm, 1 frame (both may stay, the coordinator).
## Two farm days by himself, 1800 s each (SECS=1800 GAME=1900 MAX=3400, farmday2 summer, farmday5 winter): all jobs ended, 0 page errors
Summer, on the last code: a dairy cow 11 cm for 0.17 s, a beef cow 10.5 cm for 0.07 s, the packing shed's sliding door 5 cm for 1 frame. OPEN, small. Winter: 4.7 cm, 1 frame, at the farmhouse's outside.
## Other checks
- Nothing drawn late (scripts/matrix-check.cjs): hitching tedder and header, hauling round bales, square baling: 0 wrong.
- Frame time beside main (perf-same, 12 h, DOY=180, +/- between copies): pump house High -9.8 (1.5), Low -11.4 (1.0) %; hen house High -2.5 (2.0) %; Low -1.0 (1.4) % on the last code, alone, 120 frames, 3 copies (two readings before it, with 100 frames: +4.4 (2.5) and +2.5 (1.3) %). Balanced, night and winter not measured on this merge.
- A save made on live, standing at the workshop, 30 % of its frame done: goes on here, workshop and stand built, 0 page errors.
- Page error "null (reading 'radius')" (BUG-581): not seen in 50 hitchings played with 8 or more different seeds nor in any other run here; the source is NOT found. By reading: the shadow shapes of vehicles, parked ones and crops have their balls worked out beforehand, no unguarded one was found. Both scripts print the whole stack now.
## New game
Played on the build before the last join (df7ac7118) in three pieces, N/newfarm.play.js, every wait at its real length, the repeated middle rounds of a building stage left out (first and last 4 played), weather waits skipped, lists answered at once:
1. {} : bare meadow, survey, clearing, grading, drains, fence, lane (26 h of game clock), then the shed's foundation. It was reached at the 4th try or so ("reaching the foundation"), cause not looked for; stopped by me while the concrete cured.
2. From the building list on: shed, tank, bins, dryer, barn, farmhouse; the page loaded again in the workshop (walls at 99.9 %), then workshop, stand, end of the first plan.
3. The second plan: well, packing shed, hay shed, coop, stalls, milk house, pasture; it waits for the planting season at the orchard, there stopped. Animals coming home and the first year not played.
0 page errors seen (piece 1 and 3 were stopped, so their own count at the end was never printed). N/newfarm1.jpg, newfarm2.jpg: whole, on the ground. The cream wall in the workshop's picture: he is inside and the game takes the outer wall away; from the yard it is green (looked at). Coop and milk house were taken from under a neighbour's roof, so these two are not well seen.
## Open
- The cows (above). BUG-602, the grain truck held at the road gate: not looked at here. His legs in dozer, grader and dump truck, 3 to 7 cm (Cab skins #2). For the grader these gave 0 counted touches: KELO_STEP_BALL.grader 0.24, KELO_CAB_IN.grader hips [-0.58,2.16,-0.72] and [-0.66,2.18,-0.36], second foot [-0.52,1.51,-0.06]; "boarding" not looked at. Dozer: six settings tried, none good.
- There is no cheese job in the game. Full npm test not run.
## Gates
Beside farm-join4 on 03c6aefff: 498 of 498 affected files, smoke 168 models, 0 page errors, 0 local 4xx, both builds. The last change: 65 of 65 files, smoke and both builds again.
## Commands (S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; npm run build:site, copy _site before playing from it)
- One job: LOG=1 TOL=2 SITE=<site> node scripts/solid-check.cjs jobhaymow,hitchtractortedder,jobbuildworkshop,joblandfence (names: scripts/solid-parts-out.cjs; SEED=n; MAXS, GAME: longer)
- New game: SAVE=<file with {}> OUT=<dir> W=960 HH=540 LEVEL=balanced STEP=50 THEN=$N/newfarm.play.js node $N/play.cjs <site> $N/newfarm.play.js '{"reload":"workshop","rounds":4}' ("from":"buildlist": the land taken as done)
- Old save at a building: DUMP=<file> SAVE=$S/farm.json node $N/play.cjs <live site> $N/atworkshop.play.js '{}'; then SAVE=<file> OFFMS=<as it says>, newfarm.play.js '{"resume":1,"to":"machinelist"}'
