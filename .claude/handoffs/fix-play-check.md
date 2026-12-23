Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-check (Play check #2), from trial/eightythird a590fdfd; main compared: 54cfb98c

scripts/play-check.cjs: how to run it is in its first lines. The same call on main: `--site <main checkout>/_site`. Pictures: fix-play-check/finds-1.jpg (#1), finds-2.jpg (#2).

Done by #2:
- BUG-297 a168149, 99fc826 (js/fueldepot.js; calls in knowhow, vehicles, maintenance, trips, conversation, farm): an empty tank is known before he climbs in; a can by hand (a can stands by each pump and by the farm's tank), then the pump; new vehicles come with 12 %; one that cannot be filled is left alone 15 min; one fill-up, then 6 min something else. Live: new game 180 s empty to parked; save with 19 empty vehicles; the farm's row-crop and compact tractor. NOT live: combine, tracked machines by can, the snowmobile, no fuel at all (tests only).
- 99fc826: the wide tractor reaches the farm's diesel tank again (new fault of the trial).
- f784c83: the card says he walks to the e-scooter, then that he wheels it.
- cf0caa4: butterflies and fireflies were bare squares, half of them inside the NetNode; tests/little-flyers.test.js.
- "He gets to the place he set off for before the next idea" (js/agent.js lifeStillOnTheWay; tests/life-arrives-first.test.js).

Finds of #2 (BUG-298 is being cured by Solid world #5, not by this lane):
| | New or old | What, where, how to see it again |
|---|---|---|
| BUG-298 | NEW, blocks | With LA unlocked the railway is a wall on foot: no way to the train or home from the plants' side. js/solid.js takes ballast, sleepers and rails (0.90 to 1.22 high, floor 0.05) as solid. `--hour 9 --day 200 --seed 5 --game 90 --do .claude/handoffs/fix-play-check/over-the-railway.js`; the way back: `home-from-the-plants.js` |
| BUG-311 (Driving #32) | main too | The boat glides 4 to 5 u over the sand onto its trailer by itself while he stands by. `--part boattrip --hour 13 --day 200 --game 172 --from 146 --every 1.8 --cam 7,4,7` |
| BUG-310 (Driving #32) | main too | At the beach the pickup stands folded against its own trailer, the bow over the truck bed. Same call, `--from 108 --to 116 --cam -4,4,7` |
| BUG-312 (ours) | not checked on main | LA, corner at (12112.7, 20): for a moment the camera sees only the wall of the house he goes round. `--part la1 --hour 11 --day 200 --game 68 --from 62 --every 0.3` |
| BUG-313 (ours) | main too | Eyes in Workshop North: walls and roof are cut away, one looks out over the meadow. `--part jobs1 --mode eyes --hour 10 --day 200 --game 118 --from 60` |
| BUG-314 (Machine looks #5) | main too | NetNode: a bright round glow on the window panel and the wall round it, morning, afternoon and evening alike. |
| BUG-315 (ours) | main not checked | Phone, 390 wide: a title of two lines lies over the walking stick; the place in the card is cut off ("a practice run i..."). `--size 390x700 --ui --seed 31 --day 150 --hour 9 --game 120` |
| BUG-316 (ours) | main not checked | A title that means nothing: "Experiment with the plan for an expert on analyst (journal)" (same call, 99 s). |
| BUG-302 | main not checked | He pours and fills with no movement of his arms, his back to the truck (Items and hands). |
| i | main not checked | Going to the station from the farm he goes to and fro at the farm gate (325, -22), 90 s; may be BUG-298. |

Watched by #2: about 55 min of (repeats not counted) the game's clock, a picture every 5 to 15 s. By day most, Medium; 4 min of winter on Low; 3 min on the phone; 3 min of Eyes.
Next:
0. origin/trial/eightythird dff236c6 is merged (e8d49f6d). Merge the newest, npm run build:site.
1. BUG-306 (coordinator, 2026-12-23 08:06 UTC; js/seasons.js, js/trips.js, js/holds.js are ours for it): lesser errands overwrite his walking target on the way to the helicopter and in the pre-flight round (2 of 5 runs unfinished after 400 s, Vehicle looks #5). How often in real play, on main too, can it hit every trip? Then ONE cure at the root: a trip under way holds his target. Not begun. Places that set a target: js/seasons.js:199, 233, 252; js/knowhow.js:170; trips.js marks itself busy at 1211 and 1297; keloHeldRun (js/agent.js) holds the busy flags only, not the target. lifeStillOnTheWay (js/agent.js) covers only his own next idea.
2a. Play with LA UNLOCKED: walks between all places on both sides of the railway, train there and back (`--part latrain1`), a day in LA, a job on the plants' side; BUG-298 again, both ways, once Solid world #5 has cured it.
2. After BUG-306: BUG-312, 313, 315 (a small and a large phone, both ways round), 316.
3. Not watched: a whole day (meals, sleep, waking), night, High, Workshop North 4 (`north34`), glass and electronics jobs (`jobs2`), chores, Post Office deliveries, LA after 200 s.
4. #1's list: weld (`l16`) once fix/weld-look is in.
Beware: `--mode explore` is not a player's click (the button is: fix-play-check has no script for it; Explore and Follow were clicked and work). Three browsers and tests together are too much for 4 cores. BUG-292 to 296 (#1) were seen on 7df93c6 and not looked at again.
