# Handoff: Farm inside #6 (2026-12-24), branch fix/farm-inside6 (from fix/farm-inside5 af7474a; fix/cattle3 273fa9a6 merged in; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, the coordinator's order (points 1 to 5). No AI lines in commits; no pull request. Read fix-farm-inside5.md too.
## Done
1. Frame time. The barn's faces are sorted by the model script (tools/blender/farm/inkit.py outside()): seen from outside (6,168 triangles with the shade), small things (1,304, drawn to 45 m), inside only (39,020). The inside, stalls, tools, bales and the herd in there are drawn only for a camera inside or before a door that stands open (js/farminside.js farmInSplit, farmInsideFrame, farmInHides). One plain shape throws the shadow. Windows are dark glass from outside. Bales buried in a pile are not drawn. The way for the next buildings: tools/blender/farm/README.md.
2. The sheet: fix-farm-inside6/barn-work.jpg (2564 x 1444). He forks side on, both hands on the shaft, shaft clear of his belly; bales fall into six flakes; twine lies in a groove on all bales; four-tined fork with a larger forkful; hay drier; joints 7 mm, grey; hands on the ladder first, then the climb.
3. Small squares: from the field down the field road, by the hay shed to the north door, on both sites (farmHayYard, farmBarnWagonIn). A job broken off in the loft: he climbs down (farmLoftLeave). The last half step to a work place is walked (farmStepIn; it was a jump of up to 40 cm, all farm jobs with farm2StandAt).
4. New cows merged. Barn and stalls on one true floor: stalls 9 cm lower, a slab of its own 6 cm over the pour.
5. Found on the way: the follow camera faded the whole timber frame when one post came between (fcamKeep); snow fell under the roof (js/seasons.js snowDry); barn doors start from 12 m off and twice as fast for him.
## Measured
- perf-same, He walks before the shut barn (barnyard) and beside it (barnside), 2 browsers each, against c185eb2e (the commit before the barn): High +0.5 % (+/- 1.7) and +1.4 % (+/- 1.1), draws 798 to 789 and 1189 to 1180. These were taken before the slab's last change of surface.
- Against live (main c9c603e2) it is NOT level: High +7.1 % (+/- 2.5) and +3.5 % (1.4) (before the cattle's last sha and the slab), Balanced +5.3 % (3.6) and +2.9 % (1.6), Low +5.6 % (2.0) and +2.8 % (1.7). In draws, c185eb2e has 47 more than live in the same view; by object it is the tools' new row (drill, sprayer, plough). So most of it is from the farm-work branches under this one, not the barn; the time of c185eb2e against live was not measured by itself.
- In the barn (barnin): +22 % against the old empty box (16.0 to 19.1 ms), worst frame 31 ms.
- Door opening: first drawn with the door 5 cm open, no new shader or picture, 55 shapes sent in that frame.
- Jobs, east and west, touches counted, herd in the barn, 2 or 3 bales: feed, bed, calve, push, look, treat, calf, out, in all to the end. 0 touches in the last run of each; east again on the final build except push. Hands 19 cm at most, ladder 13.
- Whole haul east, 8 squares: 564 s, 0 touches, before the merge of 273fa9a6. West: from the yard's edge to the door 81 s, 0 touches; two squares up, 0 touches.
- Follow camera, hay by hand: never outside the barn while he is in, never under the deck while he is up, largest step 0.30 m a frame.
- Old save from main: 14 buildings, 12 animals, hay, straw and fields the same (hay.lift: 0 is new), 0 page errors.
- solid-check farmwinter: 2 touches of 4.7 and 4.3 cm at the farmhouse's corner, none at the barn. smoke: 0 page errors, 0 local 4xx.
## Open, not checked
1. Yard against live, see above: each of the drill's ten press wheels is three draws (js/farmmodels.js), one mesh a wheel would be the first step.
2. The haul from the FIELD on the west site: not to be tested with this save (its lane and fields there are not laid out: the tractor stood in the hill at the farm lane).
3. The farm jobs beside live in winter (all-jobs) were not run; farmspring, farmsummer, farmautumn of solid-check neither.
4. The clip of the herd for Jeremiah (15 s, 1280 x 720) is not made. ffmpeg is there; .claude/handoffs/fix-cattle3/herd.cjs has SHOTS.
5. An Angus at the feed against curb and bars (up to 10 cm, Cattle #3): not measured again on the new floor.
6. A cow being milked is still brought out to the pen to be treated. The free camera (Explore) was only run, not judged.
7. The tractor with the wagon still gets stuck behind the barn when sent straight from the field road at the barn's height to the hay shed (also on fix/farm-inside5); farmHayYard goes round it for the hay only.
## Commands (N = .claude/handoffs/fix-farm-inside6; S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz; exported; apt-get install python3-numpy for Blender)
- node $N/who-draws.cjs <site>.. ; look.cjs <site> <out prefix> (VIEWS, HOUR, DOOR=1); pair.py; door-open.cjs <site>; fork-lab.cjs <site> <out> poses.json; old-save.cjs <old> <new>; [CAM=explore] cam.cjs <site> x
- SAVE=$S/farm.json node scripts/perf-same.cjs <A> <B> high barnyard,barnside,barnin 120 2 (alone on the machine)
- [SITEID=west] [SQ=3] [TRACE=5] node .claude/handoffs/fix-farm-inside5/barn-jobs.cjs _site feed,bed,... ; broken, haul too
## Gates
test:affected with base 4f3aab9: 92 of 532 files picked, 92 passed. build:site and build:web ready. New: tests/farm-barn-outside.test.js; tests/solid.test.js lets farmbarnwork.js write his place 5 times (farmStepIn). The full npm test was not run.
