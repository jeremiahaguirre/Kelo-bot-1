# Handoff: Farm inside #5 (2026-12-24), branch fix/farm-inside5 (from fix/farm-inside4 4f3aab9; main not merged in, 21 commits behind at the start)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main, the coordinator's order (points 1 and 2). No AI lines in commits; no pull request. Read fix-farm-inside4.md too. fix/cattle3 was not on the remote at the start: the cows here are the old ones.
## Done: point 1, his jobs in the big barn (js/farmbarnwork.js, new; called from js/farm2year.js)
- Kelo is small here: shoulder 1.04 m, arm 0.44 m (KELO_ADULT is off). Every pose, pile (four bales high) and stand is made for that.
- Hay by hand (no mixer or no diesel, herd in the barn, squares in the loft): up the ladder, a bale at a time to the gap in the rail and over the edge, down, set out along the feed line, fork. At most 8 bales (200 kg), hay only. Otherwise as before, outside.
- After the mixer's round, herd in the barn: feed pushed up with the scraper.
- Stalls: new chore `bedstalls`, about once a week, two bales of straw. Calving pen: a bale carried in and forked out, then she walks in (a.inPen is the pen in the barn now, farm2AreaKey).
- Health look from the feed alley; sick cow at her headlock, calf in its pen (farm2Beside); herd out: sent from the feed alley; herd in: he sees them into the stalls.
- Small squares: wagon before the north door (farmBarnWagonIn), each bale by hand onto a pile, eight at a time up on the hay track into the loft (farmBarnHaulIn). Hay in the lift is hay.lift.
- While he works no new cow comes to the feed (farmLoft.quiet, farmBarnNext).
- Models (tools/blender/farm): fork, scraper, forkfuls, trolley, hay fork and rope are nodes of their own (tool__), a ramp before both doors, the ladder's rails part above the deck. Ropes and tools are not in `solids` (a rope once counted as one box down the whole barn).
- Doors open earlier for him; a pen's gate stays open while he stands in its swing.
- Sheet: fix-farm-inside5/barn-work.jpg, made at d10c95c. Reported to the coordinator.
## Measured (barn-jobs.cjs, the checker's clock; most runs with 2 or 3 bales, not a full load)
- East, 0 touches in the last run with touches measured: hay, stalls, calving pen, look, cow, calf, herd out (DAY=20). Pushing up: 0, measured before the later pose and gate changes. Unloading three squares: 0; the drive to the door and two squares: 0 touches in one run, and all of it to the end in the next, not measured for touches. Herd in: played to the end, touches not measured.
- West: hay (one bale) and stalls 0 touches. Nothing else played there.
- Hands: fork and scraper 19 cm at most, cow 1 cm, rope 12 cm once he has hold of it. On the ladder up to 79 cm while his hands are on their way to it or off it (16 of 948 frames over 20 cm). The look's hands are not measured.
- all-jobs beside live (build of d10c95c), seconds live / here: FeedCattle 523 / 502, HealthCheck 133 / 135, MoveHerd out 213 / 185, FeedHens 112 / 109, CollectEggs 300 / 300, SellSurplus 357 / 363, FeedReview 111 / 110. BottleMilk and Prune apple "still at it" at 900 s on both. I stopped it there: the rest of ^farm has not run. Its prepared day is summer, so these were most likely the outside ways, not the barn's.
## Open
1. West: farmBarnWagonIn gives false, the tractor stops at x -20.8, z -20.2 and farmToolDrive goes no further; why is not known. He then goes to the hay shed as before, and the card says shed while the squares show in the loft: not true yet.
2. The whole haul from the field in one piece (2 minutes of real time were not enough), and a full load of squares: time against live.
3. Not run: solid-check.cjs's own parts, the rest of all-jobs, an old save from today's main, frame time in yard and barn, the camera going in (Explore, Follow; in the loft only the outer walls hold it).
4. "0.46 u under the ground": his root dips while he walks everywhere, also on the slab and in the loft (0.05 to 0.4 m in the trace), his feet stay at floor height; standing it is right. It is not only north of the barn. Not compared with live.
5. White specks in the air in the pictures inside (winter day): snow falling indoors or dust, not looked at.
6. A job broken off while he is up in the loft sets him down at the ladder's foot at once (farmBarnTidy): he should climb down.
7. Milk house: a cow being milked is still brought out to the pen to be treated.
## Next
The open points, then point 2 of the order: coop first, then farmhouse, pump house, machine shed and workshop corner, milk house, packing shed, hay shed. None of them is begun.
## Commands (N = .claude/handoffs/fix-farm-inside5; S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz; exported; apt-get install python3-numpy for Blender)
- [SITEID=west] [SQ=bales] [DAY=20] [GAME=seconds] [TRACE=2] [NOSOLID=1: quicker, no touches] node $N/barn-jobs.cjs _site feed,push,bed,calve,look,treat,calf,out,in,haulin,haul (four at once at most)
- CODE="$(cat $N/wagon-in.code.js)" node $N/barn-jobs.cjs _site eval : the wagon to the north door and two squares in. In CODE only the game's own names, wait, X and F.
- W=1280 RATIO=0.5625 node $N/barn-shots.cjs _site <out> up,drop,fork,pen,hoist,... (2 to 4 minutes, in the background)
- blender -b --python tools/blender/farm/barn.py (writes barn and barn_in)
## Gates
npm run test:affected --base 4f3aab9: 58 test files picked, 1182 results passed, 1 failed: tests/solid.test.js "no new file moves him by itself", which lists every file that writes his place. I added js/farmbarnwork.js to that list with its three reasons; solid.test.js alone after that: 32 of 32. The whole affected run was not repeated. tests/farm-barn-*.test.js: 20 of 20 (farm-barn-work.test.js is new; in farm-barn-herd.test.js the loft's full count went from 750 to 600, four high instead of five). smoke: 168 real models, 0 page errors, 0 local 4xx. build:site and build:web ready. The full npm test was not run.
