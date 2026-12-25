Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Farm join #4 (2026-12-25), branch fix/farm-join4, for update 4, NOT live
= fix/farm-join3 c1cc8673 + fix/farm-sheds9 c93f2d9b + fix/play-finds2 23c0a02d. fix/crops and the two newest commits of trial/update4c (e3a8a022, 4dc1b2ed) are NOT in. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-join4
## Done (steps 1 to 4; step 5 in part; step 6 not begun, the coordinator had not called fix/crops ready)
1. Merge without conflicts: 453 of 453 affected test files, smoke 168 models 0 page errors, both builds (9fbf6c18).
2. WELDING TABLE (f0796e63): it was missing only for the check's own camera, which stood in the shed's wall. In the follow camera it never goes (12 whole or part welds, view turned and zoomed; weldfollow.jpg). Cured on the way: hinge, hood and a collar of the torch faded alone (js/farmweld.js farmWeldOwns); the hall was gone for 14 to 29 pictures as he came in (FARM_SHED.wall); the lens stayed outside the room for good in 1 of about 12 runs, every room of known size (js/followcam.js V.lostT, FCAM_LOST_S): back in 3 to 5 s, proof N/lost.play.js.
3. FEEDING BY HAND (74a00d40): Knight and Dragon in the evening on Balanced, summer pen, winter barn, three reloads: good. Cured: broken off midway the hay they have stays and counts (farmHayFed.part) and he takes the fork home (farmHayHome); the heap no longer loses 2 of 7 lumps in the evening; the fork comes down smoothly; at farm work he turns instead of being round in one picture (farmFaceTo, js/farmbarnwork.js, used by farm2StandAt, farmShedStand, farmBarnSpot, packing). Heap in the pen: Low -2.3 (1.8), -1.9 (0.7) %, High -0.2 (2.1) %.
4. BUG-579 (007c0b94): he pulled 10 u ahead of the drill, up to the pen's rails, no room to turn. farmClearBend (js/farm.js): only as far as he can turn from, and round. 10 of 10 seeds in the bay, 62 to 70 s (before 76 to 128 s, 2 of 4 beside the bay). Plough (both tractors), disc, cart, sprayer, spreader played. pullout.jpg.
5. FRAME TIME (7249dcf9): by day a moon UNDER THE GROUND had the clouds drawn one by one, 55 draws a picture, live too (js/cloudpuffs.js). Same picture (N/clouds.play.js: no more points differ than between two pictures drawn alike).
## Touches, from 2 cm up (TOL=2 LOG=1)
0: hayfeed, hayfeedbarn, shedweld, packwash, milkwash, hayprobe, fielddisc, fieldplough. fieldseed: vehicles 0, he 5 cm for 0.2 s, shin on the 180 hp tractor's steps as he climbs in; the same before this branch, not cured (driving's).
## Frame time beside main 5045ba9 (% of a frame, +/- between copies, 2 copies)
| | High 12 h | Low 12 h | Low 22 h |
| pump house | -3.1 (3.7) | +6.5 (0.4) | +4.2 (1.0) |
| coop | not measured | 0.0 (1.7) | not measured |
| machine shed | -7.6 (1.1) | not measured | not measured |
| hay shed | not measured | not measured | +4.3 (1.5) |
Balanced not measured again. He stands 3.6 to 4.7 u apart in the two builds there.
## Next
1. Low at pump house and hay shed (limit 2 %). No single cause; at the pump house (hooks, ms a frame, main > here): matrices 1.67 > 1.94 (700 more objects: shed doors 92 hidden ones, farmhouse, milk house, barn), boardFrame 0.005 > 0.051, keloParkedFrame 0 > 0.045, vsMapFrame 0.025 > 0.060, farmShedFrame 0 > 0.029. Shared waste that would pay for it: outerLands 88 draws of one material (0.3 ms), 24 shadow draws of concretePours (0.15 ms).
2. The whole grid once more (.claude/handoffs/fix-farm-join3/grid.sh), Balanced too.
3. When the coordinator calls fix/crops ready: merge, replay harvest, seeding, spraying, feeding, touches, frame time.
## Open, unverified
- Two page errors "null (reading 'radius')" in 1 of about 30 runs of the hitching, not seen again; source not found (N/play.cjs prints the stack now).
- The lost lens was not played on live, its code is the same there. Full npm test not run. Old saves of live not loaded on this branch.
- At a bend he now and then stops short of its end (3 of 16 plays) and goes on by a planned way.
## Commands (S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; npm run build:site)
- Weld: OUT=$S/w W=640 HH=360 LEVEL=balanced node $N/play.cjs _site $N/weldfollow.play.js '{"name":"a","turn":1.57,"zoom":2.4,"pitch":0.5}'
- Feeding: NODRAW=1 LEVEL=balanced node $N/play.cjs _site $N/feed.play.js '{"skin":"ember","hour":20.5,"cut":4,"noreview":1}' (cut: the way shut at the nth walk; THEN=$N/after.play.js with "saveat": a reload)
- Hitching: SEED=3 NODRAW=1 STEP=50 node $N/play.cjs _site $N/hitch.play.js '{"v":"bigtractor","tool":"drill"}'
- Where a frame goes: HOUR=12 SAVE=$S/farm.json SEE="$(cat $N/perf-hooks.js)" node scripts/perf-same.cjs <main> <this> fast by_well 4 2 (perf-nodes.js, draws.js alike). perf-same draws nothing: no pictures to compare there.
