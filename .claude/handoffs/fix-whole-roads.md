# Driving #68 (2026-12-28), branch fix/whole-roads (Driving #67's handoff: git show 2a1780f03:.claude/handoffs/fix-whole-roads.md). No PR. NOT READY
trial/update4c 0987489fd is merged in (named as tested by Update 4 join #6; it sends the next tested sha). Code tip 8bff61b7b (the merge; before it 23244b268).
## Done and pushed
- The drain (js/roaddrain.js, js/kelo-clips.js act rollPipe): he bends, takes one end, swings the pipe, walks to its middle, rolls it in; it waits for him. Hands to pipe on LA 9: swing max 17.4 cm. Pipe, spoil and edge lie on the road's own ground (they hung 15 to 20 cm over it). Look accepted by the coordinator: no more polishing.
- Headwalls: straight blocks at one height (rwCulvertGeo). Grass through the bed: the drawn ground stays under the bed as drawn (rwBedKeepsGround) and the bed is laid anew once ground beside it was dug (rwGroundMoved). LA 9's pictures of the real run show none after it.
- The pipe he pushes is no longer in his own way (rwPipeHeld): a whole run stood still there, the drain played alone did not show it.
- A ray without a camera passes sprites (js/scene.js raysPassSprites): TypeError in the paving in winter (snowshoes laid on the steaming truck). The same line is on main; not played on live.
- BUG-594 TAKEN OUT: with it the mountain bike rode up to 75 cm into two buildings (trip part drive2).
## Order from the coordinator (16:41 UTC), before the whole roads
1. "mountain bike home" (v4d). On live he gives up on the way to -10,6 at 5.5,-6.8 and goes home from there; ours arrives at 0.8,7.8 by the post office and cannot turn round there (manoeuvre-failed, exp 45000, then turn-gave-up legs 6 stuck). NOT tried: live's bike sent home from 0.8,7.8. Plain update4c ebe45a662 fails the same.
2. Trips over 30 % longer than live: table trips.txt. The parts drive2, v3b, v3c, v4d, v2b, v1b, v9, v10 were played on plain update4c too. For the five worst: does live go THROUGH something (then ours is right), or do we go a needless way round (then cure it)? First look, B7-1, ours = build of e79a0c18d (before the merge) beside live, no trace of the ways yet. In none of these does live touch anything (2 cm or more), so it does not go through a thing the checker sees:
   - roller to 40,-106: 80 -> 190 u, 23 -> 64 s. It PARKS elsewhere now (live 82.5,-160.6, ours -34.4,-161.1), so it starts further off; straight it is 92 u from there, so 190 is a way round too. Which change moved its place: not looked up.
   - dump truck 90,-103.5 to 60,-20: 137 -> 183 u, 48 -> 66 s, same start and end: a real way round. Home the other way: 40 -> 23 s.
   - wrecker home from 88,-103.5: 153 -> 235 u, 57 -> 89 s, a manoeuvre-failed at the start: a real way round.
   - grader to 62,-106: 53 -> 62 u but 19 -> 41 s: not the way, the time (standing, turning or slow).
   - fuel trailer to the excavator (v9): 287 -> 360 m, 263 -> 328 s, not looked into.
3. Then home 11 and farm 8 whole, roads.jpg. 4. BUG-618: while the asphalt cures he digs beside the road and leaves the spoil on the new asphalt. 5. The rig driving aside as its last choice, BUG-600, 605, 606.
## Whole roads
- LA 9 (build of 3d7bf9c8e): plan to paint in one run, 10529 s, 0 vehicle touches, 0 page errors.
- Home 11 and farm 8 on that build broke off in the paving (the TypeError, cured since). Running again on 23244b268, no result yet.
## Tests
e79a0c18d: affected 5340 of 5340, smoke 0 page errors, both builds good. 23244b268: site build good, affected (623 files) still running, no result yet. Trips: 56 of 80 played, ours not yet in the folder.
## Tools (fix-whole-roads/)
Set-up: fix-solid-vehicles30/setup.sh <S>/R, then the copies as in #67's handoff, path by sed, node mkroad.js. solid-high.cjs here writes pictures out of a run (o/pic-<tag>-*.jpg, PIC in mkroad.js, its own light, for it is night); a far picture has no road in it when he is far off (the game hides it).
pp.cjs: the pipe and the headwalls alone, 1 to 2 min (ppgo.sh three places). dp.cjs the whole drain, 5 min. lab.py sheet with labels.
Trips: trial-update4/setup.sh <S>/T, q.sh <list> <n>; cmp.py <folder> compares B*-live with B*-new trip by trip; bk.py the bike. All 80 of live (main 7edc06497) are in trips-live.tar.xz, ours in trips-ours.tar.xz.
Do not wait with `pgrep -f "q.sh ..."` inside a bash -c: it finds itself.
