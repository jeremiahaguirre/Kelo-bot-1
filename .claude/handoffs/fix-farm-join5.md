# Handoff: Farm join #5 (2026-12-28), branch fix/farm-join5, for update 4, NOT live
= fix/farm-join4 3721fe1 + fix/crops2 3e65234 + fix/farm-speed 2d942c4b + trial/update4c f1d19c58. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-join5
## Cured
1. A NEW FARM WAS NEVER FINISHED: the workshop is built inside the machine shed, whose walls are real now, and he was sent round the outside of its square into them ("reaching the building", for ever). Now from the shed's floor (js/farm.js farmBuildStep `within`).
2. The small tractor drove 2.1 m deep through the hay tedder and 1.1 m into the square baler, live too: no way found round the tool from where he first stood, he went through its place at once. Now from up to three other spots with the tool a thing like any other, through it only last; and a way ends no further back than the hitch (farmAtCoupling, farmPathClear C.pin).
3. Fencing the farm he stood ON the line, posts and wire 12 cm in him, 801 s in all, live too: now a step beside it (farmLandStep `beside`). The pasture's fence likewise (farm2FencePasture, from outside).
4. The combine that stood with its header where that goes drove a round and set it down the other way about: 31 cm. It is set down where it stands.
5. 180 hp tractor: shin 5 cm in its steps and in the wheel's stand (js/kelo-cab.js KELO_STEP_BALL, KELO_CAB_IN): 0.
6. A bag of feed 9 cm in the barn's wall round a corner: js/motion.js looks on as far as what he carries sticks out.
7. He ran past the herd: he follows the last cow (farm2HerdBehind, js/farm2year.js).
8. Clouds: Farm speed's cloudPuffsParted kept, the other cure taken out.
## Touches from 2 cm up (TOL=2)
0 in all of these, each ended true: field work (plough, disc, fertilize, seed, spray, harvest), mow, ted, rake, bale round and square, till, plant, cultivate, dig, pick, water, prune, pick apples (1627 s) and cherries, hens, eggs, milk, herd out and in, feeding by hand and by mixer, bedding, packing, machine shed, haul bales, 22 of 23 tools hitched, set down and put away; every building from first stake to done, fence, pasture, drain. (Field work, plots, orchard, hens, milk, packing and shed were played before farm-speed was merged; after it: mow, ted, bale, haul, hitch, herd, pasture, climbing.)
Building and land steps in the touch check have their waits shortened, the ways are real.
Left: combine and header 2.6 cm for 2 frames; a hen 3 to 5 cm, 1 frame (both may stay, the coordinator).
## Two farm days by himself, 1800 s each (SECS=1800 GAME=1900 MAX=3400, farmday2 summer, farmday5 winter): all jobs ended, 0 page errors
Summer 1 thing: on his way through the pen to let the herd out he goes past a standing cow and into her, 1.9 s, up to 16 cm. OPEN. Winter: 4.7 cm, 1 frame, at the farmhouse's outside.
## Other checks
- Nothing drawn late (scripts/matrix-check.cjs): hitching tedder and header, hauling round bales, square baling: 0 wrong.
- Frame time beside main (perf-same, 12 h, DOY=180, +/- between copies): pump house High -9.8 (1.5), Low -11.4 (1.0) %; hen house High -2.5 (2.0) %; Low: see GRIDLOW.
- A save made on live, standing at the workshop, 30 % of its frame done: goes on here, workshop and stand built, 0 page errors.
- Page error "null (reading 'radius')" (BUG-581): SEEDS. Both scripts print the whole stack now.
## New game
NEWGAME
## Open
- The cow in the pen (above). His legs in dozer, grader and dump truck, 3 to 7 cm (Cab skins #2). For the grader these gave 0 counted touches: KELO_STEP_BALL.grader 0.24, KELO_CAB_IN.grader hips [-0.58,2.16,-0.72] and [-0.66,2.18,-0.36], second foot [-0.52,1.51,-0.06]; "boarding" not looked at. Dozer: six settings tried, none good.
- There is no cheese job in the game. Full npm test not run.
## Commands (S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; npm run build:site, copy _site before playing from it)
- One job: LOG=1 TOL=2 SITE=<site> node scripts/solid-check.cjs jobhaymow,hitchtractortedder,jobbuildworkshop,joblandfence (names: scripts/solid-parts-out.cjs; SEED=n; MAXS, GAME: longer)
- New game: SAVE=<file with {}> OUT=<dir> W=960 HH=540 LEVEL=balanced STEP=50 THEN=$N/newfarm.play.js node $N/play.cjs <site> $N/newfarm.play.js '{"reload":"workshop","rounds":4}' ("from":"buildlist": the land taken as done)
- Old save at a building: DUMP=<file> SAVE=$S/farm.json node $N/play.cjs <live site> $N/atworkshop.play.js '{}'; then SAVE=<file> OFFMS=<as it says>, newfarm.play.js '{"resume":1,"to":"machinelist"}'
