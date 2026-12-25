# trial/eightysixth, the third update (Update 3 #1, 2026-12-24)
Base trial/eightyfourth 45d19cf8. NOT live. No AI lines in commits; push only here.
## Joined, in this order
1. trial/eightythird 9cdbb785 (it takes ce952a98 drvWayRound out again; it came back, cured, with step 9).
2. fix/farm-work7 0d682f8d.
3. fix/world-looks2 1492b531 (brings fix/world-looks, fix/small-bugs5, 7e938e95, 356f0a8c). siteTileEdgeNormals is out, TOWN_SNOW_HEM is in.
4. Cherry-picked: 440ca336, 164eee5e. Already in: a15a782d (as 7ddadeb3). 1bd559a3 came with fix/solid-vehicles8.
5. fix/solid-vehicles8 458949e6. Clash js/solarwork.js: SOLAR_HOME_WAY kept, it holds the other side's two points and two before them.
6. fix/hands-items5 c1582a56. Clash js/vehicles.js: both cured BUG-363 (boats). Kept: fix/small-bugs5's BOAT_PUSH, boatDrawIn (tests/boat-push.test.js). Left out: e0f64e28's boatClose, the oars trailed along the hull. scripts/pop-check.cjs: small bugs' version.
7. fix/solid-world10 3a09d1fc.
Never in: b335b064, 710093b3 whole, vsMapFrame 0.25 / solidYardFrame.
8. fix/hands-items6 878a50f5. Clashes: js/skills.js (both named the vehicle he practises on: one skillNounFor, the scooter shares the bike's skill, old levels stay), js/farmmodels.js (the same rule twice for the grain truck, one kept).
9. fix/solid-vehicles9 26d8a416. js/driving.js is its whole file: git had silently dropped the one call of drvWayRound (part 1 had reverted it). Not for bike and scooter.
Join clash cured here: scripts/solid-check.cjs LEVEL asks levelOf (tests/graphics-level-names.test.js).
## Still to come
fix/solid-world11, fix/farm-work8, LA, speed; trial/eightyfifth last. The shas come from the coordinator.
10. origin/main c7fcce53 (part 1 live): notes and brain/growth.json only.
## Checked, all on game code 2b02ad41, High, one run each
- Affected tests against trial/eightyfourth: 3819 of 3819 (465 files). Smoke 164 models, 0 page errors. Old save of live main: loads, 0 page errors, LA, vehicle and planted edit kept (its wallet was 0, so money is not proven).
- Field job ted: true, 526 s, no tool jump. Boat trip: 3 of 3 steps, 0 touches, 283 s. Welding a steel stool (makerWeldRun): true, 701 s.
- A day by himself, calendar speeded up (1080 s): 0 page errors, 0 jumps; sheets looked at except 5 and 10 (at the desk by the log). His needs do not follow that calendar, he never went to bed in it. Bed played apart (meals-sleep.js): ate true 90 s, slept true 170 s, woke rested.
- BOWSER TRIP (v9): FAILS here, works live. fix/solid-vehicles8 with fix/hands-items5 (each alone is fine): trial-eightysixth/v9-why.md. Not cured, owners Hands and items #6 and Driving.
## Not run
npm test whole, build:web, LA, frame time, the other field jobs, the jobs of the garage hall.
## Tools
trial-eightysixth/trace-job-high.cjs: fix-farm-work7's trace-job on High (LEVEL). The welding job's key is do:makerWeldRun.
## Joined by Update 3 #2, in this order
hands-items7 db99f90f (solid-world11 c52f645d in it), solid-vehicles10 0c8ed574, farm-work8 dcceacc0, trial/eightyfifth 2014d12e (all looks), la-boards 591e45e8, speed-last 0ab12a2e. b335b064 is still not in it. Next, shas from the coordinator: skins6, vehicles11.
Chosen in the joins:
- Fuel trailer (three cures): the stop by the way on foot (fuelTowLines, fuelFootWay), truck and trailer planned together (Driving #40, fuelTowWay), the screening plant's filler (Hands #7). Out: FUEL_TOW_ROOM, fuelTowSpots, fuelTowPicks.
- LA: Coastal Beach Gear and the surfboard are the looks' versions (js/lacoast.js, js/lahollywood.js whole); Hands #7's e1344a63 and 58dbbccb are out in these two files, their cures in js/longtools.js, kelo-mocap.js, animations.js stay.
- graintruck.glb built anew: the looks' model with the opening end gate (ctl_endgate, js/farmhaul.js needs it). numpy<2 for Blender: see trial-eightyfifth.md.
- One filler for hose and jerry can (fuelCanFiller asks fuelFillers first). FUEL_FILLERS moved for the looks' truck, mixer, grain truck, low-loader and dozer: the old places missed the new models.
- js/rigplan.js: both limits kept (never past the goal, never through the farm's wire). js/cabs.js: both.
## BUG-473, how it works now
- He parks where he can walk from the door to the nozzle and on to the filler. Truck and trailer are on his walking map while he fuels (fuelRigOnMap); by itself that takes 8 s. fuelBefore: he walks to the spot straight out from the filler and steps in from there.
- Hitching: from ahead of the trailer one curve in reverse (fuelBackLine). Before, 0.01 rad in how he arrived decided whether the search found a way.
- driveVehicle sends any stop on the runway's field to z -147 (runwayKeepOff): no stop is chosen there.
## Checked, High, one run each, page errors 0 everywhere
- On the last code: fuel trips v9 372 s, v19 257, v20 283, v21 dozer 333, v22 crusher 453, v23 grain truck 319, v24 paver 281, v25 screening plant 453: all filled; touches 0, but v19 one of 6.9 cm for 0.1 s. At the pump: dump truck, mixer, grain truck, pickup, low-loader from its own bay. LA: surfboard trip, beach shop. 625 nearest tests pass.
- On 4204d271 (before the last fuel changes): test:affected against da5d8f7c, every one of the 524 files (package.json changed): one failed, scripts/skin-body.cjs asked for no level name; cured, passes. Smoke 168 models. Old save of live main with money (oldsave-money.cjs): wallet 12,000.25, ledger, LA, vehicles, fuel, diary all there. Field job ted 489 s, boat trip 279 s, welding a stool 709 s.
## Not cured
- The grain truck where it first parks, between the Workshops (24.8, -29.8): no room for the trailer. In the game it drives to the pump by itself.
- The empty low-loader put at (20, -30) between the Workshops does not get out (artic-no-room), the same before the looks.
## Not run
npm test on the last commit, build:web, frame time, an old save on the last commit.
## Next (Update 3 #2 stopped at its context limit; none of this begun)
1. Join fix/hands-items7 b62cb0f6 (db99f90f is in; in js/fueldepot.js this branch's cure leads), then fix/farm-work8 52bae9d7 (dcceacc0 is in; it touches js/rigplan.js), then trial/eightyfifth 324271e9 or newer (2014d12e is in; looks-tunnel is still to come there). Then skins6, vehicles11 as the shas come.
2. `git fetch --unshallow` before a merge: a short clone gave wrong merge bases (6,100 commits as new, not 598).
3. After each: node --check, nearest tests, push. At the end npm run test:affected -- <sha> once, smoke, oldsave-money.cjs <live _site> <this _site>, and v9, v21, v22 again: LEVEL=high node scripts/solid-check.cjs v9,v21,v22.
4. PR 176 was closed without merging, not by this machine. Do not open another unless asked.

## Update 3 #3: joined hands-items7 b62cb0f6, farm-work8 52bae9d7, trial/eightyfifth 324271e9
- Clash js/shaderwarm.js shaderWarmAsk: the welding light is put on at the first ask only (speed-last), the lamps are counted once (looks-start). Nearest tests: 20, 45 and 295 files, all pass.
- Grain truck, High, gate shut and open, both sides, close at the hinges, beside trial/eightyfifth's: the same look, no gap, nothing floating (graintruck-gate.jpg: top eightyfifth, middle here, bottom open). A dark picture from scripts/vehicle-sides.cjs is the script's: it was taken while the first picture was still held back (shaderWarmFirst.hold), the sky's light is not made then.
- Surfboard: one and the same board (one uuid) from rack to wave and back; at most 4 cm from his palm. CURED: outdoors in LA he carried it by its tail, 2.7 m out in front (all of LA counted as indoors), the same on hands-items7: js/longtools.js keloLongUnderRoof; upright now (surfboard-carried.jpg, carry.js). Touches on the trip 0 (hands-items7: one, a passer-by, 1.5 s).
- Coastal Beach Gear, High: all eight things bought once, at most 10 cm from his palm; shelves and front looked at, all real models.
- Joined after it: trial/eightyfifth 5890f255 and 9ff36ae7, fix/skins6 23494171, fix/solid-vehicles11 558279a0, fix/la-last 52cba0ba (7ee21617). Clashes only in notes and scripts/solid-check.cjs (skins6's levelOf line). Nearest tests: 120, 177, 49 files, all pass.
- The day and night with every landmark, High, on de8b4bcc (the game code before vehicles11 and la-last): 24 hours of half an hour's play each, each with its own dice (day.sh; with one seed the night hours were all the same play): 0 page errors, every one whole, touches 13.9 s in all, 6.9 cm at most (2.6 s of it his foot at the dock's edge as he climbs in). It is winter and a young save: mostly walking, learning, e-scooter, welding.
- OPEN, old: the e-scooter wedges for good at (44.5, 1.5), rotY -0.24, by the corner of the building at x 45 to 62 (hour 7; scooter-wedge.js). Live main does the same from that pose. How he got into it is not traced.
- On 7ee21617, High: v9 375 s, v21 337, v22 412, v23 323: filled, 0 touches. With LA: v6 towed and wrecker home, 0 touches; v7 hauled, one of 5.3 cm, 0.4 s (the excavator at the bridge's abutment, known). Beach shop again after la-last: at most 14 cm, sunglasses 21 cm in one frame.
- On 7ee21617: smoke 168 models, 0 page errors; old save of live main with money: all there; build:web runs.
- trial/eightyfifth e0b98be3 joined without farm2ToToolRow and its test (dc3694fc): farmShedLane does it; farm2:FeedCattle true, 553.9 s, on 7ee21617's game code.
- scripts/all-jobs.cjs, 44 jobs the joins reach, beside live c7fcce53, on de8b4bcc, Low: no job lost (trip:excavator says there is no road up the mountain, on purpose); six better than live (field till, ted, rake, orchard spray apple and cherry, low-loader); do:fuelDepotRefuel 90 s for 65; machine:woodshop not ended after 1800 s on either; garage oil and hydraulics gave waiting-parts on both: not proven.
- Frame time, High, software drawing, 7ee21617 against live, one browser each, in turns: town +5.0, +3.7, +3.0, +1.9, +2.6 % (live against itself +0.7 twice), about 0.35 ms, no single function behind it in the profile; Workshop 1 -11 to -13 % in four rounds, +4.4 in one that came after the house; once each: house +2.2, Workshop 2 -3.2, Workshop 3 -5.6, farm -14.0 %.
- The town's frame time CURED: not speed-last undone but 15 more draws from fix/world-looks2: the sign lamps (LOOK-5) 8 instanced draws and 3 light patches, now 3 and 1 (js/signlamps.js signLampsBake, not drawn while no sign is in the lens), the house mirror's four parts from out in front of the whole front wall (js/house.js houseMirrorBehindWall). Same pictures by pixels, 12 places, 12 and 22 h. High, 4 rounds in turns against c7fcce53: town +0.9 % (live against itself +1.0), house +1.4 (-0.3), Workshop 1 -9.9, Workshop 2 -11.6, Workshop 3 -8, farm -16, north 1 -17. perf-same.cjs: never `house` before a workshop area, it leaves its camera on. Tools: draws.cjs (what is drawn, names), town.sh, sum.py.

## Last joins of Update 3 #3, game code fe22ecbd (live is now main 8c6d6d21, the looks)
In: main 8c6d6d21, fix/bike-boarding 505130e7 (its branch has moved on, 19d4c5f0: the horses, not in), fix/solid-vehicles12 2ab104a4, fix/farm-work9 debbccff, fix/skins7 2f725f48, fix/line-delivery 524fa1db. Code merged without a clash; js/vehiclesolid.js, js/boarding.js, js/vehicles.js, js/rigplan.js, js/garage.js: every line of each branch is there; js/fuelhose.js: this branch's filler places kept.
Proven on da52dda1 (before line-delivery), High unless said:
- 522 of 522 affected files against main (of 532); after line-delivery its 17 nearest pass. Smoke 168 models, 0 errors. Old save of the new live main with money: all there. build:web runs.
- Same checker, LA: v6 towed and home, 0 touches (live fails: tow-failed); v7 hauled, 5.3 cm 0.4 s at the bridge (live: false); v9 filled, 0 touches.
- all-jobs (Low): mow 515 s, bale 598, balesq 614, FeedCattle 488, plasma 299: true. Garage with its parts in stock (scripts/all-jobs-list.cjs now puts them there), beside live: oil pickup 801 s (live not over after 1800), oil excavator 813 (814), hydraulics 868 (874).
- Into and out of the soil roller, bike, e-scooter: true, hands at most 4 cm from the roller's handles. The scooter's trap (BUG-499): gets out.
- Classic: reflow oven and microscope played (nothing for Classic in the output I read); table saw 0 cm in his head but the job not over when the time ended.
- On fe22ecbd: do:lineBringIn true 443 s, do:forkliftMovePallet true 115 s, l18 (the forklift from its charger, a board machine, back) done, 3.4 cm for under 0.1 s.
Frame time against the new live, High, software drawing: Workshop 1 -8, Workshop 2 -10, Workshop 3 -13, farm -14 % (three rounds each).
## OPEN
1. The town against the new live: +2.7 % (six rounds, -3.9 to +9.3), live against itself 0.0 (-1.0 to +7.6); the same two builds read -1.6 and +7.2 one after the other: NOT proven equal. Draws 426 for 422. The one thing by name in the profile: vsMapFrame / vsTileSteps (js/vehiclesolid.js), 0.16 to 0.20 ms a frame, not in live; look whether it ends once the map is built, or goes on. Before these joins, against c7fcce53, the town was +0.9 for +1.0.
2. The day and night was played on de8b4bcc, before vehicles11, 12, farm-work9, skins7, line-delivery. Not again since.
3. Smoke, old save, build:web, frame time: not on fe22ecbd itself.
4. npm test whole: not run (522 of 532 files were).
5. In trap.js one drive of six ends 3 u beside its goal and says false: (44.5,1.5) heading 1.4, at (21.4,5.1).
6. Still to come: solid-vehicles13, farm-work10, the horses.
Tools: town.sh <out> <rounds> <build names under its folder b/>, sum.py, draws.cjs, day.sh, buy.cjs, trap.js, carry.js: the paths in them are this session's scratch folder.

## Update 3 #4 (2026-12-24), game code d0699dff (live is main 8c6d6d21)
Joined, in this order: skins8 a5c1dc06, solid-vehicles13 7abd39c6, line-delivery2 2e110fee (its BUG-499, 500 are 512, 513 now), solid-vehicles14 0708bd24 (its branch goes on), skins9 d04bdb26, new-game 07d5fddd (its branch goes on). farm2ToToolRow and its test stay out. Clashes: notes, and js/vehiclesolid.js (vsAskLand and the sliced vsLookAt both kept).
Tests: after each join the nearest files, all pass; for vehicles14 (294) and new-game (312) all affected files against the join before. Not run: the last round's test:affected against main, build:web, old save.
### The town's frame time: settled
- vsMapFrame is start-up work, in live too: 0.06 ms a frame in the first 15 s, 0.008 after about 45 s, live the same. The old numbers began 3 s in.
- Both builds rested 60 s first (REST=3600, scripts/perf-same.cjs; ab.sh <out> <rounds> <area>), High, 8 rounds in turns, on fe22ecbd: +0.7 % (-3.5 to +2.7, standard error 0.7), live against itself +0.1 (-2.8 to +3.6, 0.7). Under about 2 % cannot be seen. He was over 5 u apart between browsers in 8 of 16 runs.
### Played
- LA, High, d0699dff: v6 towed, 0 touches; v7 hauled, 5.3 cm 0.4 s (BUG-495). On 18a3fc3f v10: 21 touches, 0.6 s, worst 338.5 cm, live the very same. Smoke once, on 18a3fc3f or aece5a25: 168 models, 0 errors.
- 660 ways, summer and winter, no LA, before and after vehicles14: all the same.
- 40 garage and machine jobs beside live, Low (d4a6964f, the 11 unsettled alone on bb2b9bed, 1800 s): none lost. Oil pickup only here; oil truck 981 s for 894. On neither: laser, pcbline, pcbmill (not ready in the prepared game), taurus, woodshop, tires truck.
- 20 jobs on foot beside live, Low, 903ab59c: none lost or slower; warmUpByFire false and browseInternet undefined on both.
- Classic on fe22ecbd: table saw to its end, 0 cm in his head; reflow oven 1.7 cm in the hood, 0.6 s.
### OPEN
1. bed.jpg: the Dragon asleep looks as if head and shoulders hover (chest 19 degrees up, nothing under it). Told the coordinator.
2. new-game lets him through whatever stands there when shut in a second time (js/solid.js solidShutIn): look for "Shut in at" in the console in the last round. BUG-512's night not played here.
3. trap.js: (44.5,1.5) heading 1.4 gets there alone, on both builds; as the fourth of six not played again, not explained.
4. To come: farm-work10, the rest of vehicles14 and new-game, carousel. Then THE LAST ROUND, whole (day and night too: last played on de8b4bcc).
Careful: all-jobs serves from the folder it was given; use a copy of _site and leave it until the run is over.

## NEXT (Update 3 #4 stopped at its context limit; the bed not begun, no game code changed for it)
1. Joins first, as the coordinator sends the shas.
2. THE BED (Jeremiah: "make sure nothing is floating"), asked by the coordinator:
   - What holds him up must be seen: pillow and bedding reach up to his back, shoulders and head with every skin, like a high or second pillow, soft and pressed in where he lies (js/softrest.js; js/skins.js skinBedLook, skinBedTilt; js/kelo-clips.js keloBedPose). No gap over 2 cm under shoulders and head, horns not in the headboard. As flat as the head allows: first try the pillow nearer the headboard, or the head turned a little aside. One flat pillow again when he is up; it is pushed as he lies down, it never jumps.
   - All 30 asleep, High, side and front, one sheet; Classic, Dragon, Lightning Bot, Knight, Sunflower large, live beside new, evening light: bed.jpg again, 2560 wide. Couch and other beds with the same pose too.
   - SETTLED: Classic's raised forearm in today's bed.jpg is the script's fault (the skin was changed while he lay there). By himself he sleeps with both arms beside him, live and new, at 12, 30 and 60 s (bed-by-himself.jpg, top live, bottom d0699dff, noon). So put the skin on BEFORE he goes to bed, and do not show today's bed.jpg to Jeremiah. The Dragon was not seen going to bed by himself; that his chest is 19 degrees up is measured.
   - Tools: bed.js (by himself), bed-skins.js (skins changed in bed, wrong arms), bedrun.sh (both builds side by side; needs fix-hands-items7/live.cjs with its folder, paths are this session's). A skin change has to run with the clock going: do not await keloWearSoon.
3. Then THE LAST ROUND, whole, on the last join (list in OPEN 4 above and in the coordinator's order): test:affected with --base <main sha>, build:site, build:web, smoke, old save of live with money, LA v6, v7, v9, touches against live, every job beside live, the day and night with every landmark, frame time in town, house, Workshop 1 to 3, farm, north 1 (REST=3600, alone).


## Update 3 #5 (2026-12-24), game code 3373c324 (live is main 8c6d6d21)
Joined, in this order: solid-vehicles14 5481a9ca, carousel 5bcfb2de, farm-work10 1128915b, sky-last 89dee11a and 30d67544, solid-vehicles15 ceb94a24; cherry-picked a8894b75 (the big tractor's climb, its script and .glb whole). Clashes: js/vehicles.js (vehicles13's concrete floors and carousel's two axles both kept), one line in js/boarding.js, GEMINI.md. farm2ToToolRow and its test stay out.
Tests, all pass: nearest files after vehicles14 206; after carousel, farm-work10 and sky-last 245, but for the tractor's loose armrest (cured since); after all the rest 120, and vehicle-*, climb-*, kelo-cab, farm-yard-ways 524 of 524 tests. NOT run: test:affected against main, build:web, smoke, old save.
### The bed: done, the coordinator has seen the first sheet, not yet the last two
- js/softrest.js: the pillow goes under his neck as he lies down (softPillow...), js/house.js names it. js/kelo-clips.js sleepShift: his arm stays beside him. js/skins.js: Sunflower's petals close forward (skinRingClose; `closes` in a skin: parts never hidden under a roof), Galaxy's ring and Dancer's horns are kept, in cabs too.
- Measured, 30 skins, two moments each: 2 cm or less under head, neck and shoulders (the last run: none over). Under the waist up to about 10 cm open (Galaxy, Northern Lights). Dragon still 16 to 19 degrees up. Couch: he sits, the pose is not used, not played.
- Pictures bed.jpg, bed-all.jpg. Tools: bed-start.sh, bed-live.cjs, bed-lib.js (__bed(skin), __gap(), __shots()), bed-sheet.py, bed-gaps.py; paths are this session's scratch folder.
### Played on the joins (High's rules, one play each)
- On 9804717e: bales home 833 s, FeedCattle 543, NORTH field spray 538, seed 560, plough 560, disc 539. On 55a360e3: hitch-drill 268, hitch-sprayer 275, hitch-balewagon 344 s. All end, 0 touches listed (getting in and out, seated and on stairs are left out by the tool), 0 jumps, 0 given up. The yard from above: every tool apart, looked at.
- In and out, 55a360e3 beside live (board-parts.cjs with fix-bike-boarding/hits.js): excavator true, in him 1.0 to 1.2 s a climb in on both; soil roller true, its climb not compared second by second. New in the checker's list: the door in his head 4 to 10 cm for 0.1 s, called "standing"; live counts it as boarding. Forklift cannot be driven this way on either; l18 ends, 376 s, 4.7 cm at the pallet truck's tiller for 0.5 s: not compared with live.
- Heads in cabs, all 30: tests/skin-cab passes; Sunflower, Galaxy, Dancer looked at in pickup, helicopter, row-crop tractor.
### sky-last: the same frozen moment drawn both ways
- scripts/sky-same.cjs on 55a360e3 (89dee11a only, not 30d67544's ground): lake, shore, sky at 12.5, 20.3, 1 h, LA, street, beach at 12.5, 22 h: 15 of 15 the same.
- scripts/sky-mirrors.cjs on 3373c324 (new; look at its pictures, with nodraw on they were black and "the same"): house mirror and LA trip pictures 0 dots, day and night; dump truck's mirror night 0, noon 15 of 614,400 values, 0 in the run before: not explained, noise not measured. The script changes only the sky's order, not LA's ground.
- Photo mode itself (js/polish.js, buttons hidden and a filter over the same picture) not opened.
### NEXT
1. The big tractor's climb in and out with Dragon, Sunflower, Lightning Bot; one implement hitched and used; tractor-climb.jpg: Kelo half way up, live beside new, the view of fix/farm-inside:.claude/handoffs/fix-farm-inside/tractor.jpg (tractor-game.cjs there).
2. Joins to come: new-game's rest, solid-vehicles16 (towed pickup finds no way into the garage hall).
3. THE LAST ROUND, whole, as in the coordinator's order at the top of "NEXT" above, with vehicles15's scripts/solid-check.cjs for live too; also wide trucks' trips and the 20-part table with and without LA, hauls; photo mode; LA's ground order (30d67544) in the trip pictures.
Careful: finish a merge before building: a leftover clash mark made 200 tests fail. scripts/affected-tests.mjs takes the base as a bare word, not with --base (that works too: the word after it is taken).

## Update 3 #6 (2026-12-24), game code 19eece08 (live is main 8c6d6d21)
Joined: solid-vehicles16 e726a249 (07b8939a; 32 nearest files, 306 tests pass; the coordinator: npm test 4859 of 4859, both builds, smoke, old save), new-game 5b027562 (19eece08; its BUG-514, 515 are 523, 524 here; 48 nearest files, 354 tests pass).
### The big tractor: done
tractor-climb.jpg (07b8939a's game code). In and out with Classic, Dragon, Sunflower, Lightning Bot: seated and out again, looked at. Tool tractor-game.cjs (SKIN=, S=<folder with farm.json>). An implement hitched and used: with the north field below.
### The checker was wrong once
scripts/solid-page.js kept a vehicle's shape from when he climbed in, its cab door open: "13.5 cm" of the tow truck at the garage hall's corner. It now takes the door as it stands. Counts from before this are not comparable.
### 3a, on 07b8939a beside live, High (last-round/q3a.txt, 116 plays): over
- OPEN, LOST: v5b without LA, the mixer (72,-100) to (30,-12): held at (62.1,1.4) by the 1 m railing at the corner of the building at x 45 to 62, 5 times, gives up at (66.0,-0.6). Also on 19eece08, seeds 7, 11, 23. Live arrives; ceb94a24 alone arrives; the trial just before vehicles15 (906536e^1) loses it. Same plan (24 poses) in both; after a hold it plans the same 16 poses again. Cause not found. Tools v5dbg.cjs (what it plans, where it is held), what.cjs (what is drawn at a point).
- Everything else live finishes, new finishes. v6, v7, v9 with LA on 3 seeds; the towed pickup repaired and home, told and by himself; hauls (84,-28), (80,-24) with LA, (-20,-35) without. Live fails v6, v7 and the tow with LA. 0 page errors.
- Vehicles in things, 20 parts: no LA live 0.19 s, new 0.26; LA live 0.06, new 0.49: the grader over the edge of an 18 cm slab at (43,-146), up to 66 cm, 0.4 s. No picture made.
- The dump truck with LA to the quarry (-175,-178): cut at 500 s at (-70,-150). Not proven.
- 3e: excavator's door on his trunk: live 8.7 to 9.9 cm at the same places, new 10 to 12.5, 0.1 to 0.2 s. Roller, and l18's forklift at the pallet truck: not compared.
### 3d
Old save of live with money (07b8939a): all the same, 0 page errors. Smoke here ran on a build with a change taken out again: does not count.
### NOT done
all jobs beside live; photo mode; LA's ground in the trip pictures; l18; roller; frame time; smoke and old save on the last join; fix/new-game2 (at the coordinator's word).
Tools (last-round/, paths are this session's scratch folder): solid-high.diff on scripts/solid-check.cjs, run.sh, sum3a.py ('' -q: only what differs), q2.txt.
### The last two joins: 5fa3b5ae (after the text above)
new-game2 bbf0df51 (clean) and solid-vehicles17 bcbfc137 (clash in js/kelo-cab.js). solid-vehicles17 stands him further out on a cab's steps: 51 cm from the big tractor's rails on the way out. So 'tractor4wd' is on its list KELO_STEP_NEAR, as on tractor-climb.jpg. Nearest files: 329 of 330 before that cure, then kelo-cab, climb-*, skin-cab again: 192 of 192. The big tractor's climb looked at again on 5fa3b5ae, Classic, up and down: both hands on the rails, as on the approved picture.
North field in one run, plough, disc, fertilize, seed, on 19eece08: done, 2,014 s, 0 touches, 0 jumps, 0 given up (live cannot play it: the tool calls farmShuntPath). So the implements hitch and work.
Day and night: ONLY hour 0, on 19eece08: both live 1,742 s, 0 page errors, no vehicle in a thing; he 1.26 s, at most 5 cm (e-scooter off its dock, a rolled snowball), live 0.13 s, 6.9 cm, other doings. Hours 1 to 23 stopped by hand, NOT played.
New game, $0, on 19eece08 (newgame0.js, stopped by hand after 31,900 clock s): he asked for the oven, the pick-and-place, the printer, the inspection machine one after the other, each sent and brought in, the next asked for only then; the fifth, the PCB mill, was sent at 31,907 s. NOT seen: the fifth and sixth brought in, the first board. Not checked: that his wallet paid nothing. About 8,000 clock s a machine. The console says HELD BY 20 times on these ways; it goes on each time.
The mixer (v5b) is BUG-527, the grader over the slab BUG-528, both with Driving #47.
BUG-512, his night, on 19eece08 beside live (night.js): new walks out on 3 mornings of 3, no "Shut in at"; live is shut in on the 2nd.
STILL TO DO on 5fa3b5ae, asked by the coordinator: the battery job in the hall; climbs in and out of wrecker, low-loader, grain truck, paver, by picture too; a dozen jobs indoors in Workshop, house and LA; one whole day and night; the new game's start; smoke. Then what stands under NOT done, and v5b's lost trip.

## Update 3 #7 (2026-12-24), game code fad2f106 (live is main 8c6d6d21)
Joined: solid-vehicles18 a16b902a, new-game2 526aac4f (61b2e18a), solid-vehicles18 91158856, cherry-picks 3a8cf7dc5, 28c07ae9e, 282950ef7, 503a145a1. 36 nearest test files 989 pass, 0 fail, 6 skipped (wrecker.glb is not in live either, BUG-543). Full tests: the coordinator.
Two cures of my own: js/lacoast.js, the carousel's parts with no horse to draw are out of the picture (8 of 12 far off; 0 dots off at 8 places); js/escooter.js scooterRollOut, he steps up to the bar again (`far` there is 2.6 u, not the snout's room; from 92d91b4): 12.5 cm in the bar, now 0.
### Frame time (scripts/perf-same.cjs, now with areas street and beach and HOUR=22; REST=3600, alone, 4 rounds in turns, new against live)
Before the carousel's cure: LA street High 12 h +1.9, 22 h +2.5, Low +3.6 %; town 22 h +2.9; no difference: town 12 h -0.4, Low +0.2; farm +1.3, Low +0.2; beach +0.6, +0.7. After it (e1e506d2): LA street 22 h -0.8 (live against itself -1.5), Low +1.0 (+1.1), town 22 h +0.4 (+0.8). Under about 2 % cannot be seen. NOT measured on fad2f106.
Start to playable: High 2.69 s (live 2.81), Low 2.67 (2.74); all models in the same.
### Played beside live, High, one play each (touches of him new / live)
Battery job in the hall 0.92 / 10.83 s, true on both; turning, laser, PCB mill, glass studio, SLS, FDM, SLA 0 / 0; every machine's stand: Workshop 1, north 1 to 4, hall 0 (live north 3+4 0.03); Workshop 2+3 0.10 / 0, a shin 5 cm in a cast-iron body for 2 frames, not cured (BUG-542); l18 to its end 0.03 s / live not to its end, 0.23 s; soil roller in, drive, out 0 / 0; drive2 0 / 1.79 s with and without LA; v5b arrives; grain truck 6 of 6 places / live 0; train, Kuber, shops in LA 0 / 0; cooking, eating, reading, music the same; to bed from 16 places 0.03 / 0.17 s. Photo mode: the same picture at the same moment.
OPEN, old, live has it too: the dump truck with LA to the quarry circles by (-65,-130) for good, 0 of 3 starts on either build; in the long play live left the yard another way and arrived. Past the grid's west edge it plans by the bridge lane to the gate (-61.4,-173.7), inside again out by (-60.8,-149), each with a turn round.
Not a proof: painting, flowers, printer, digging, throwing away in my house jobs said no at once on both.

### NEXT: cure the ring, BUG-546 (Update 3 #7 stopped at its context limit; NOT begun, no code changed for it)
The coordinator, 2026-12-24 17:46: cure it in update 3, the old ring itself, as narrow as can be: it takes hold only when the plan flips between the two ways at the grid's west edge a SECOND time; then the way chosen stays chosen until driven or truly blocked, or he turns round once in a place with room. Every trip that ends today runs on second for second the same.
What is known (dump truck, LA unlocked, to the quarry (-175,-178), its log drvNote by qd2.cjs):
- Leaving the yard by the north road (z -106), then by the west lane (-53,-124), he is past the grid's west edge (x -61) at (-61,-139) and loops on to (-85,-147). There `edge-route` gate (-61.4,-173.7), road false, and `road-chain` bridge_lane (5 or 6 points, 200 to 225 u): a way that begins with a turn round (turn-start err 2.69). `rig-loop` 45 u brings him to (-68,-130), again `edge-route`, again a loop, to (-58,-145): now inside the grid, `route` goal (-60.8,-149.1) and `grid-exit` there; loop to (-73,-152), outside, `edge-route` again, and so on. Each manoeuvre ends well and each plan after it faces the other way.
- Leaving by the south road (z -150) he comes past the edge at (-58,-151), one loop of 18 u to (-75,-155), and is there in 48 s, live and new.
- Code: js/driving.js drvGridExitRoute, drvEdgeRoute, the chain below it ("Both ends past the same edge of the grid"), drvGridExits; js/manoeuvre.js manConsider, manStart; js/rigplan.js rigBeginSteps. Read, not proven: why outside to outside plans by a gate back on to the grid at all. The `edge-route` note may belong to the way home that is only compared; look at who calls it first.
Arrivals, 200 s each, live / fad2f106: 12 yard spots (qs.cjs s0 to s3) 11 / 9 of 12: (72,-125) circles on both, (72,-104) only new, from the same place and heading (71.1,-106,-1.18), (0,-125) only as its follow-up; by the spot (72,-112) (qf.cjs qf) 1 / 0 of 1; from home (qf.cjs qh) 79 s on both; put at three starts (qe.cjs) 0 / 0 of 3. Seeds change nothing in these plays.
To prove after the cure: those 16 all arrive; the 20-part table (last-round/q3a.txt, t0 and t1) the same times and touches as fad2f106; grain truck 6 of 6 (wt.cjs wg, LA), dump truck wd, v5b, v6, v7, l18; a test for the ring. Then push, sha to the coordinator, who runs the full tests again.
Tools: `bash last-round/setup.sh <scratch>` lays them out (tried), then q.sh. AT MOST 4 browsers at once: with 8 the machine ran out of memory.
### Also done on fad2f106
The big tractor's climb looked at, Classic, up and down: both hands on the rails (tractor-climb-last.jpg). The hole: dug, out again, tool put away, on to the lake, none given up (live's play stops on a name it has not). LA's ground drawn last (30d67544): the same picture at street, beach, pier, 12.5 and 22 h, 1 dot at the overview; one beach run of four differed (1,848 dots), not explained.
Day and night, hours 0 to 9 on both: vehicles 0, page errors 0, stood 0; he live 2.88 s, new 2.27 s, worst 6.9 / 5 cm; new drives less (loopguard: no practice repeated at once), the ride itself is the same, 23 m. The rest runs on in Update 3 #7's machine, it sends the numbers.
New game, $0: four machines asked for one after another, about 8,000 clock s each. Fifth, sixth and first board: not seen.
NOT done: frame times on the last code (last-round/ft.sh, alone on the machine: LA street, town, farm; High and Low); smoke, build:web.

## Update 3 #8 (2026-12-24), game code b25591f (live is main 8c6d6d21)
### The ring, BUG-546: cured (js/driving.js only, tests/drive-ring.test.js)
Cause, by the log: with LA there drvChainRoute's `inward` branch takes a truck past the grid's edge for one that must come in by a gate, though the quarry lies outside too; inside, drvGridExitRoute sends it out again. The `edge-route` note is that gate's way on to the quarry, not a way home.
Cure: drvState.ring counts how often he is sent back in on one drive (one goal, one vehicle). The first time nothing changes; the second time drvRingIn refuses it and drvRingOut goes over the open ground (note `ring-out`); blocked there: as before.
### Beside fad2f106 (High, one play each; cmpb.py)
- With LA to the quarry: all 17 arrive (12 yard spots, qf, qh, three starts), 23 to 97 s, 0 touches. The spots that arrived before: the same second. Pickup 142 s and home (fad2f106 never).
- 20 parts with and without LA: 39 of 40 pairs the same in every step, time and touch; v9 with LA 266 / 264 s once, then 264 on both, twice. l18, mixer both ways, grain truck, dump truck, pickup without LA: the same.
- NOT the same: the grain truck with LA went into the ring and came out by itself, 176 s; now 153.
- Grain truck's way home refused once: broken down by chance (wh.cjs says why); on fad2f106 too with seed 11. The mixer's way home from the farm road with LA is refused on both, not looked into.
- Nearest tests 668 of 668; build:web, smoke (0 page errors), old save of live: good. Full tests: the coordinator.
### Tools
q8.txt (the table, for q.sh), cmpb.py <scratch> <new> <old>, wq.cjs (pickup), wh.cjs (why no way home), ft2.sh <scratch> <new> <rounds> and ftsum.py (frame times). perf-same has the area `drive`: his pickup by the north and south road; his climb in is skipped there, it runs by real time under that tool's clock.

### The last numbers of Update 3 #7, on fad2f106 (before BUG-546's cure), High, no LA, beside live
Day and night, hours 0 to 23, one play an hour (solid-parts-late.cjs, 29 min of game clock), all 48 whole: vehicles in things 0 / 0 s, page errors 0 / 0, never 30 s stood with a way to go. He in things, live / new: 5.29 / 7.92 s: snowball he rolls 2.52 / 6.08 (at most 5.1 / 6.9 cm; the card came up 10 / 21 times, for each about the same), e-scooter 1.58 s in 20 hours, at most 5.1 cm / 1.34 s all in hour 13, 12.5 cm, his doorstep 0.93 / 0.03, else 0.26 / 0.47. On foot 39,448 / 44,830 m, driven 4,788 / 477 m: practice rides on the e-scooter about 151 / 20, he does not repeat a practice at once (read in js/loopguard.js as meant); one ride is the same, 23 m.
New game, $0 (fix-line-delivery2/newgame0.js), to its end: machines sent at 62, 8,106, 16,131, 24,164, 31,879, 39,567 clock s, each set down before the next was asked for; the first board, a homemade weather station, tested and stored at 53,949 s; wallet 0, ledger empty. One walk given up, at 49,088 s: held at the Workshop's door by the bar of his own parked e-scooter (0.3 to 0.6, 9.0 to 9.7); he went on by himself.
### OPEN: the e-scooter's homecoming (Driving trips #2)
1 of about 23 homecomings, live 0 of about 153: wheeling it in at its dock he stands at (20.99, 5.63) from 236 to 237 s of the play, card "Bringing the e-scooter home", while the bar comes past at (21.28, 5.39): trunk 12.5 cm in steerPivot_rubber, 10.8 in steerPivot_steel, 0.67 s. He came in from the north side, by (22.4, 9.8), 232.5 s. Cause not looked for; js/escooter.js scooterRideHome, scooterWheelIn, scooterRollOn.
Play it again (about 4 min): `bash last-round/setup.sh <scratch>`, the _site of fad2f106 as <scratch>/b/n5, then
`echo "late13 n5 0 late13 solid-parts-late.cjs 582 0 3000" > <scratch>/l; NODE_PATH=$(npm root -g) bash <scratch>/t/q.sh <scratch>/l 1`; the hits are in <scratch>/o/late13.txt. Seed 582, no LA, LATE off, High. The whole output and where he was every half second: last-round/hour13.txt. On other game code his hour may run otherwise and not come by here: play fad2f106 first.

### Update 3 #8, after that: frame times and v8, v9
Frame times of b25591f against live, alone, 3 rounds in turns (live against itself): HIGH 12 h town +0.9 % (-2.6), farm +0.3 (-0.9), LA street -1.4 (+0.3), beach -1.4 (-0.9), drive 0.0 (+0.6); 22 h town +1.9 (+0.2), street +2.3 (+0.8). LOW 12 h town +1.5 (+0.1), farm +1.1 (-0.2), street +2.8 (+1.8), beach +1.4 (+1.7), drive +1.1 (+0.2); 22 h town -0.7 (-0.3), street +3.3 (-0.3). Really slower: only LA street on Low at 22 h, about 0.4 ms (all three rounds). High at 22 h not settled (rounds -0.3 to +5.7).
v8, v9 on 382edad6 beside live, High, seeds 7, 11, 23, with and without LA: v8 261 s (live 283 to 287), nothing in the boat trailer in 6 of 6; v9 263 to 267 s (live 190). No vehicle in a thing in 12 plays; he once, v9, LA, seed 23, one frame, 3.2 cm.
v9's 77 s more (vu.cjs logs it): hose work by hand live skips 51.5 (filling the trailer 23.5, fuelling the excavator 28); standing before he tows off 8.3 (fuelTowWay searches 9.2 s for a way for the whole rig and finds none); then he stops by the machine, gets out, in again and on 6 u: 8; longer walk with the hose 6.2; the rest small. Not changed: the coordinator's word first.
