# Handoff: Farm #14 (2026-12-24), branch fix/farm-work8 (from fix/farm-work7 9f4cff89)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, skills kelo-test-gates and kelo-live-check. Push only to fix/farm-work8; no AI lines in commits. Full gates: never run on this branch.
## Done
- Square baler: no jump. Its place is now opposite the gap between the packing shed and the hay shed ([20, 77.4], js/farm2.js FARM2_IMPL_ROW), he backs straight in. The hay wagon jumped 5.6 u too: now behind the grain bins ([54, 94.2]), drawn in from the field road, nose west. The feed mixer (he drove 2.4 m into it to hitch it) in the front yard ([35, 24]), drawn in from the lane like the grain cart. The orchard sprayer at [50.4, 76].
- Coupling, all tools (js/farm.js farmAtCoupling, farmClearOf): the tool he comes for is solid but for the last straight bit (farmImplState.round); only where no such way is found is the old look taken. He drives off 10 to 1.2 m, as far as there is room, and waits till the map of what is drawn knows the tool.
- Spray apple ends. The sprayer follows on its drawbar while he sprays (FARM_TRAIL, farmTrailYaw, farmImplState.trail; planned with it: .l of a pose, farmPathClear, js/farmshunt.js); every second alley out, the others back (farmOrchardIn, FARM_ORCHARD); the spray blows only between the trees. The orchard's rows are 3 m shorter (x0 9, x1 35, js/farmdata.js): at 7 and 36 the tractor's nose caught the first post of a row. In an old save an apple row shows 20 trees instead of 22, a cherry row 9 instead of 10.
- BUG-377 (js/rigplan.js): measured 8.6 to 16 s of computing (at 12 ms a frame) for nothing. Causes: the point further along his route lay outside the farm's wire (6 of 10 long searches); a place already seen was checked for touches again. Now no point past the wire, a look from the goal's end (rigFromGoal), new places only, 16,000 at the most. The same three searches: 10.5, 10.5, 13.0 s before, 4.1, 4.3, 4.1 s after, before the cap of 16,000.
## Plays: see the end
## Open
- BUG-466 (the farm's diesel tank fills by itself; js/fuelhose.js on fix/hands-items5): not begun. BUG-412, 436: not measured again.
- Clearing: 2 strips end (1168, 1034 s), nothing left lying; still three jumps: logs a little over 1 u in a frame, t84 loses its limbs at once. He stood 5 cm in one trunk for 6 s at (542, -24). Not cured.
- farmShedLane finds no way from (14, 80.8) back to the yard with the row-crop tractor (SHUNT 14,000 places, 0.5 s): he goes round by the barn, about 60 s longer.
- Frame time against the trial: not measured. The west farm site: places only by the unit tests, never played.
## Pitfalls
- His farm's save has no compact tractor, sprayer, wagon, mixer or big tractor: jobs.play.js gives them to him. A play without checks "with <tool>" in its line.
- The checker's clock: a search costs no game time; count places and C.real() (PLAN lines of trace.js).
## Commands (N = .claude/handoffs/fix-farm-work8; S = a scratch folder with farm.json: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json)
- S=$S bash $N/all.sh <tag> <copy of _site> 'farm:field mow' 'farm2:FeedCattle' ...: jobs traced, three at a time, a line each. In the background: 2 to 4 min a job.
- S=$S bash $N/jobs.sh <tag> <_site> orchard wagon feed mow hitch-<implement> ...: his farm, touches counted.
- RUN=<file> node $N/trace-job.cjs ...: one short play (setdown.js, fetch.js, spray.js, wagon.js, orchard-map.js; fill in KEY, VEH, XM, DM, HH). SAVE=farm.json node $N/orchard-shots.cjs <_site> <dir>: pictures. year2.play.js: the second year (GAME=60000 MAX=3400, dbg.cjs, over an hour).
