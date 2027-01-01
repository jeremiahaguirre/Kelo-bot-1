# fix/watch3 (Watch #3, 2027-01-01), from fix/watch2 7465afc. READ THIS PART FIRST. No pull request, no AI lines
READY 3b: TESTED SHA 43ada0bd (on it: affected 52 of 52 files since d1f9e17, builds, smoke, six saves again). READY 3 was d1f9e17a237ea877dddc7541845ca16201e44b62, HELD: with the bridge's wall solid to the lens Explore stood at it 7 s, up to 69 u behind (js/explore.js exploreArmBehind: now it comes after the view; the old leap of 17 u at the Workshop is gone too; expl.js, leap.js)
For READY 3 (after it only notes, scenes, pictures). Gates: affected 585 of 585 files on a1a51a7 (base c9f8b82), then 38 of 38 for the last commit; build:site, build:web, smoke 176 models 0 page errors 0 local 4xx, live's six saves (live = origin/main e3ccce7c) nothing lost, 0 page errors. Full npm test NOT run.
- BUG-785: js/lowloader.js llUnloadPoses never asked what ground a run-in lies on; the one to (-196.8,-225.4) began on the rock at (-255,-225). Now llRunLevel (under both sides, beyond the route grid too). Played: the same haul, no leap (2.16 u before), let down, driven on, rig home. He still drives round the crusher over the toe of the slope, 6 u up, at most about 0.3 steep. haul.x.js, rig-watch.js. The seven known places stay open.
- BUG-794 rest: LA station is ONE box with its roof at 7.8 to the lens; down its stairs he sank through that. js/followcam.js FCAM_ROOF_DOWN. Played: no change of distance.
- No number yet, all played before and after: the lens went through a parked truck's windscreen into the cab (fcamCabPane); the rail bridge's ramp walls (184 u) were in no list of the lens, 7 s of wall as he got out of the tow truck (lotWall, exploreArmLong 200); the mixer, tow truck and grader came home from practice, stopped 3.1 u short and then drove all round again to park, 168 s (js/vehicles.js waitForDriveArrival `home`); the little friend's night light was a white blaze over the bed on Medium.
- Both second half days looked at, all pictures (h1 w3a, h2 w3c): 0 page errors, 0 let through, jumps 2 (0.28 u flat and 0.4 up: (67.9,-57.4), (123.9,-169.7)) and 0; all he held fits the card. They were played BEFORE the last two cures.
- LA: seven Kuber rides, the car never hidden, never steeply from above. The mixer wagon between the farm's sheds: a roof still touches the lower edge, left so.
## Seen, not cured
- The card "At a practice run in the low-loader" while he stands at the Storehouse (h1-2 1040 and 8400 s, excavator 7400 s): js/skills.js sets the place's name before it knows there is room ('no-room'). Not mine (Early count #1).
- Single pictures in h1-2 with him hidden: 4960 s (behind a post and glass), 6680 s, 7220 s (grain truck's side), 11420 s (grader behind a dark wall). How long each lasts was not measured.
- Home from practice the mixer needs 180 s for 30 u (it has to turn round); the tow truck's and the dozer's bay changed from one place to another 60 to 80 u off.
## Traps
- play.sh needs playwright from `npm root -g`. play-check stops at --to only at a picture: --every shorter than the scene.
- bridge2.js does not get him on to the bridge (his own work takes over): use --part bridge1, bridge2.

# fix/watch2 (Watch #2 to Watch #3, 2026-12-31). (older). No pull request, no AI lines
READY 2: TESTED SHA b692e3d887c1ba337f128e06c3de4c61c9a6e290 (after it only notes, scenes, pictures, saves), on trial c9f8b82 (round 17). Gates: affected 544 of 544 files (base c9f8b82), build:site, build:web, smoke 176 models 0 page errors 0 local 4xx, live's six saves (live 65f56b6) nothing lost, 0 page errors, farm morning 6:00 to 10:40 played on it (0 page errors, 0 let through, 1 jump of 0.40 u at (449,-160) getting the big tractor). Full npm test NOT run.
In it, over READY 1 (6fbb17b): js/followrig.js + js/followcam.js (BUG-793, 794), js/farm.js (BUG-799), js/weather.js (rain).
- BUG-793 (camera behind buildings): a place is chosen (a little higher, at most 48 degrees in all; to the side, at most 70 off; 13 % nearer), good only if nothing hides the vehicle's middle or ends and the lens can get there; kept; back behind after 2.5 s of room. Seen at the first spot (mixer-before-after.jpg). rigspots.x.js, 117 places, old / new: over 50 degrees 19 / 0, covered 16 / 8, cut off 4 / 4. cam-cabs over all vehicles as before but the forklift (head hidden 0.4 s in and out, was 0.2 and 0). Live has no such rule (fixed distances). Between two sheds, driving, a roof still touches the mixer's lower edge (441 to 427,-109). NOT done: a narrow street in LA with a car.
- BUG-794 (stairs down): not in the Workshop, not in Workshop North; in LA on the footbridge's stairs, cured (la-stairs-before-after.jpg); one dip from 3.9 to 2.7 u for half a second under the upper floor's edge. The black escalator wall of LA station (its frame 19) not looked at.
- BUG-799: one field, then two hours of his day at least (farmPloughRest). Played: field 7:13 to 8:11, then other things, 10:35 he fetches the tractor for the next. The rest of that season NOT played.
- Rain: shelter only within 80 u. Played: no run to town where he ran twice before.
## NEXT, in the coordinator's order
1. Second halves of both home days, 15:00 to bed: h1-1-end.json and h2-1-end.json in .claude/handoffs/watch2 (made on READY 1's code; the first halves are through and looked at). home.sh <h1|h2> ... 2 <site>: it takes saves/<name>-1-end.json. A half day takes 90 min.
2. BUG-785: the low-loader with the KX308 on, 14240 to 14280 s of day 1 (13:54): it goes by (-283,-204), height 16.7, over the rock west of the pit, and drops 2.16 u at (-266,-224). Flat ways DO exist (lowloader.x.js: drvPlanFor needs { grid: true } for it; steepest 0.10, also from the turning loop at (-76,-104) to (-196,-226)). So look at the run-in: js/lowloader.js llPlaceFor, dest / via / headRot before "Hauling the ...": probably a heading whose run-in begins on the rock; it is not asked how steep the ground is there. NOT proven.
3. The LA day from the far-on game, 4. his old complaint scenes (below, Watch #1's notes 4 and 5), 5. the car in a narrow LA street (BUG-793).
Lists: BUG-797 bread (js/itemuse.js, js/needs.js, one serving at a time) and BUG-798 plough at (627,-32): after update 4. BUG-563 is still seen after the disc harrow and the spreader.
## Traps
- play-check looks whether a scene is over only at a picture: --every not longer than 50 for a scene, or it plays on to --game.
- Do not delete a build a play is served from. Copy ALL of scripts/. A scene in LA must hold him: laLife = async () => { await new Promise(() => {}); } (bridge.x.js), or he goes off to an audition.
- A scene that puts a vehicle somewhere must set fcamView.p too, or the lens flies there for seconds and is counted on the way (rigspots.x.js does).
- The mark on "from" of a rule is no way to switch it off: check that the test is red without the cure.

# fix/watch2 (Watch #2, 2026-12-31), fix/watch + trial/update4c c9f8b82 (round 17). READ THIS PART FIRST
TESTED SHA 6fbb17ba3a2b9ea406bf9effa205212df9e38cc2, READY for BUG-787 and BUG-788 (after it only notes). Affected 537 of 537 files (base c9f8b82), build:site, build:web, smoke 176 models 0 page errors 0 local 4xx, live's six saves (live = 65f56b6) nothing lost, 0 page errors.
- The save with the whole farm may say "differs: stock" (hay_bought 5000 -> 0, 3 of 7 loads on ours, 0 of 6 on round 17): NOT lost, seen: he had begun "Getting feed for the cows", and farm2StackBought puts the bought bales on his stack (hay.round 12 -> 5012). Same code on round 17.
- BUG-787: js/followcam.js and tests/follow-cab.test.js. One play each, seed 7, Medium: both landings 83 u to 7.5 u in 1 s, at most 35 degrees up (13 s and 73 before); crash 1 s (8 before), numbers only. Cause: the lens's place was looked for while he still hovered (C.low). Left: in the crash he falls 14 u in 1.4 s and the picture looks down on the envelope; "Waiting: the way to NetNode is shut" for 4 s after it.
- BUG-788, closed for update 4 by the coordinator: js/readydeeds.js (EASY_*, READY_OUTING_*). New games, letters not answered, 6:00 to 9:55, one play each, min of his day, final / round 17: rest seed 42 41 / 104, seed 23 52 / 87; rest and standing 52 / 111, 65 / 93; outings 10 / 4, 9 / 5; NetNode 37 / 59, 32 / 71. Seed 7 not played on the final version. Grown game: the same 104 cards at the same minutes. What a new game gives him to do is a question for Jeremiah, later.
- In a new game there is no house or yard work that is only not offered: bed and scooter washing are not in the game, dishes and sweeping only in cooking, on the farm and in LA, mower and solar kit come by letter.
- Commit 893541a holds both cures, in separate files. Tools: rows.py (rests and what lay between), cards.py (minutes by card), balloon-calm.x.js. Copy ALL of scripts/ for a play, not only *.cjs. Levels are fast, balanced, high.
NEXT: 3 to 6 of the order: whole home days, LA day, his old complaint scenes, BUG-785. Watch #1's notes below hold for these.

# fix/watch (Watch #1, 2026-12-31), from trial/update4c 2999f5e70. READ FIRST. No pull request, no AI lines
Tested for round 16: 94cb86773c1c93818adc94aa485fda9187eb9ca5. For round 17 (BUG-788): TESTED SHA c50f5c3f46874d89c089038496c2b1ab86228179 (after it only notes). Watch #1 STOPPED here, context full, nothing of it is running.
Gates on it: affected 531 of 783 files picked (base 2999f5e70): two red at first; tests/rest-rule.test.js, its scene lacked the places, mended and run alone 9 of 9; tests/hands-cards.test.js red on the base too (the trial's newer scripts/hands-cards.json has the line). build:site and build:web ok, smoke 176 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 clear (the save made in LA broke off once under a two minute limit, alone it passed). Full npm test NOT run. No picture of any cure looked at.
## NEXT, in this order
1. BUG-787, the balloon (mine): SCRATCH/x: `node scn.cjs balloon > balloon.x.js`, play it with --do on fix/camera-inside4's code, round 14 and live; it notes lens distance, angle and faded parts each half second. Seen once each (finds-balloon.jpg, 2nd row): 8:05 landed at (-24,-33), the lens straight above, looking down through the half-faded envelope in shards; 8:07 out at (-98,-62), 3 to 4 s later the lens still far above. Rule: the whole balloon from behind, never from above, the envelope whole; out of it the lens is over his shoulder within 1.5 s.
2. BUG-785: 2.16 u in height in one frame, NOT traced (w4w5.sh jump, --watch of the rig's height; way to play it below). BUG-786 is with Join #23.
3. The whole home days with pictures: h1 Low seed 23 from grown-at-home.json --day 250, h2 Medium seed 7 from farm-year.json --day 110 with LA LOCKED (delete unlockedFeatures.laExpansion). home.sh plays half a day (2 h limit), 15:00 on goes with --later. In farm-year.json he stands at (371,-137) in the farmyard: live cannot leave there, ours can; for live make it anew with mk.cjs, which puts him at home.
4. The LA day FROM THE FAR-ON GAME (coordinator): grown-at-home.json, la.x.js (train there and back, views and menu changed on the way: views.js), never played yet. It sets money and penthouse as for a rich new game: take that part out for the save.
5. His old complaint scenes: scn.cjs weldstar, weldstool, roof, likes, explore, sleep: written, NOT played. To make: Workshop floors and stairs (play-check --part shop1mix, shop23, north12, north34, stairs), vehicles passing, signs (scripts/sign-census.cjs), arcade (lado-coast-arcade).
## BUG-788, what was counted (6:00 to 10:00, one play each, --day 200 new games, no pictures)
| new game, letters not answered | outings only to look live / before / cure | rest he chose, min of his day live / before / cure |
|---|---|---|
| seed 7 | 18 / 22 / 5 (to 9:47) | 0 / 62 / 69 |
| seed 23 | 15 / 20 / 5 (to 9:48) | 0 / 85 / 87 |
| seed 42 | 24 / 20 / 4 | - / 44 / 104 |
Seed 42 is the weak one: an unanswered player's Kelo rests 104 min of a morning there. Letters answered after an hour, seed 7: cure 2 outings, 4 min rest, he builds a road; live 8 outings, 0 rest. Truly standing free: cure 6 to 8 min, live 33 to 38. Grown game with the farm's year: 0 outings on live and ours; the cure plays it to the minute as before (farm 130, Workshop 36, 6:00 to 9:07). The first cure (an hour and two between outings) was too strong: 3 outings, 99 to 116 min rest.
In it: js/readydeeds.js (readyOutingOpen, readyDraw, easyBook by day, easySitMs), js/procbrain.js, js/agent.js.
## Traps
- A save made with prepare() before 2026-12-31 has a farm without its year's work: no farm job all day. My first "no farm work" was that.
- "Looking up ... photos" is NetNode, no outing: take it out of outings.mjs's count by hand (| grep -v photos), so the counts in its first line are too high.
- The checker at every frame makes a day 3.6 h; every third frame (--touch) is enough for touches of 0.1 s.
- List for the coordinator, not cured: "Collecting eggs", "Turning the herd out", "A scoop of grain" on the card while he runs 113 to 270 u (cards.mjs, W2); one page error "aborted" on live; stands a minute looking into the Disposal Pit in the rain.
## BUG-786 and BUG-785: how to play them again (Low, seed 23, day 250, round 14)
- SURE, the same each time (two plays, 72 rows of place and card alike): from the start of the day, with
  `node scripts/play-check.cjs --site <build> --save .claude/handoffs/watch/grown-no-farm-year.json --level fast --day 250 --seed 23 --hour 6 --mode follow --size 480x300 --every 20 --diary --touch --big --raw --game 1800 --out <dir>`
  BUG-786: the card "Looking for a way to turn the low-loader" 1470 to 1543 s at (-39,-140) and 1559 to 1631 s at (-43,-144). BUG-785: 1738.8 s, (-266.1,-224.3). Another build may choose otherwise on the way.
- SHORT, NOT tried yet: the game's own save at 1440 s, 6:48, he in the KX308 going up the low-loader's ramp, rig empty at (-39.2,-140.2): the same line with
  `--save .claude/handoffs/watch/bug786-before-turn.json --hour 6.8 --later 1500`. Whether the loading goes on from half way up the ramp after a load is not proven.
- That save has a built farm WITHOUT its year's work (prepare() lacked it): no use for judging what his day is made of.
