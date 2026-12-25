# Handoff: Farm inside #2 (2026-12-24), branch fix/farm-inside2 (from fix/farm-inside 2bca745; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main, the coordinator's order (his points 1 to 5 are below). Push only to fix/farm-inside2; no AI lines in commits; no pull request. Read fix-farm-inside.md first. The other buildings only after the coordinator's word.
## Done
1. Big tractor's climb: a8894b7, one commit, nothing of the barn in it, reported to the coordinator. A rail each side of the steps (tractor4wd.py, KELO_GRAB_BARS2 in js/kelo-cab.js), door open 1.6 rad (doorOpen), armrest held.
2. Cattle's ways (js/farminside.js; measured with cattle-ways.cjs, 12 grown and 2 calves, east site, bodies 0.35 to 1.25 m up, over the beds from 0.6 m):
   - before: they went in and out as one heap through each other; the loft ladder stood in the mouth of the east cow alley, they walked through it; the calf pen's gate shut on a calf.
   - now: farmBarnHold (one waits for the one before her; the two alleys take turns at the door bay), farmBarnWay (sent on while under way), farmBarnAlleyFree (one at the feed a side), ladder beside the middle post (picture barn-ladder.jpg), calves' and calving pen's places clear of the gates' swing.
   - last two runs: no post, rail, wall, door or gate touched (nearest 15 cm); cow on cow in the barn 3 samples of 4 cm at worst in one run, none in the other; in after about 95 s, out after 130 to 140 s.
3. barn_in.glb had the whole barn in it a second time, drawn twice: 7.1 -> 4.1 MB (inkit.py save empties the scene). The three files are now 10.2 MB.
Tests: all tests/farm*.test.js and surface*.test.js, 191 passed, 0 failed (before the picture, same code). farm-barn-inside: 8010 parts, 0 floating.
## Not checked, open
- Cow on cow in the yard and pen (up to 0.6 m into each other): the herd is put down at random in the probe, so part of it is only that; not compared with live.
- West site: the probe stopped, farmIn.group was still null after 24 s with F.site set to the west candidate. Not known whether the game or the probe is at fault. farmInLocal turns x AND z by -1 there, farmWorld mirrors x only: look at that first.
- The herd on its way to the pasture or the milk house straight from the barn; the hauler taking one out of the barn; sent on while under way (farmBarnWay's other branches): written, not run. No unit test yet for farmBarnHold and farmBarnWay.
- He himself against the cattle and doors; frame time yard, field, town against live; old save; building stages part by part; Low and Balanced; Explore and Follow camera going in; solid-check.cjs, all-jobs.cjs '^farm'; test:affected (--base 1128915b), build:web, smoke. The climb with the other skins in the game.
## The coordinator's word (2026-12-24 11:23, read after the work above)
Jeremiah on the barn: "Yes and redo the cattle too". The barn is the measure for the other farm buildings: after the list below go on with step 2, in this order: coop, farmhouse, pump house, machine shed and workshop corner, milk house, packing shed, hay shed. The cattle get a machine of their own (Cattle #1, fix/cattle: new models with bones, lying, walking, eating, the tail): leave the cows' bodies and the tail to it; the ways, stalls and gates are ours. Keep the calls in js/farm2view.js small so both join easily.
## Next, in this order
1. Smaller files. Biggest: hay 1.66 MB + twine 0.81 + straw 0.75 (barn_in: one bale each of hay and straw as a mesh, set out as instances in js: this is also the real stock of point 3), stalls' straw 0.98, feed 0.53, brush 0.44 (one bed's straw shared by 12 nodes). Then normals as bytes and short indexes as look.py pack() does, but that drops the texture coordinates: keep them; farmJoin needs the normals as floats again on loading.
2. Point 3: bales in loft and north bay from his stock (farm2State().hay: round, square) (the cow's tail goes to Cattle #1).
3. The list above, worst risk first, west site first.
4. Point 4: he goes in: walls, posts and stalls as colliders from the models' pieces instead of one closed block; feed, bedding, health look, milk herd at their real spot, every card true.
## Commands (N = .claude/handoffs/fix-farm-inside; S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz; apt-get install python3-numpy for Blender)
- S=... node $N/cattle-ways.cjs _site (SITEID=west for the west site; about 60 s) ; S=... node $N/tractor-hands.cjs <_site> (both palms to both rails, every frame) ; CLOSE=1 S=... node $N/tractor-game.cjs _site <out prefix>
- S=... WAIT=1000 W=960 SHOTS=ladder node $N/inside-shots.cjs _site <out> barn day
