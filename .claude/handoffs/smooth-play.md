# Smooth play #9 (2026-12-31), branch fix/smooth-play8 = fix/smooth-play7 e1bf160a2 + trial/update4c 98548d8a9 + this. For update 4, NOT live. No PR, no AI lines. STOPPED, context full; go on as Smooth play #10
READY 2: TESTED SHA f12d68b87b905b26f66c76512f9084d94c8d0a25 (after it only notes and tools). 1108 of 1108 affected tests (122 files, base trial/update4c), both builds, smoke 175 models, 0 page errors, 0 local 4xx, live's six saves nothing lost. READY 1 was a44fe9e63 (all of it but the pet). NOT run: full npm test, the Windows app.

## 1. Against live dd79b23dd, High, script time a frame, 21 min a run, both orders (no graphics card here: drawing is not in it)
| | live ms | ours ms | | frames over 30/50/100 ms per 10,000, live, ours |
|---|---|---|---|---|
| Town, new game (before the cures below) | 5.67 | 4.77 | -16 % | 24/6/1, 14/3/0 |
| Drives (on a44fe9e63) | 8.85 | 7.57 | -14 %, every play | 86/20/3, 23/5/1 |
| Town, GROWN game (on f12d68b87) | 6.03 | 5.66 | -6 % | 25/6/2, 20/5/0 |
Plasma table and reading (+9, +11 % of #8): did not come back, -13 and -6 % in the new game, +1 and -13 % played alone. Low was not measured again in long runs.
SLOWER IN BOTH ORDERS, not cured: the plasma table on the GROWN game +6 % (6.39 / 6.75, why not looked at); the walk to the Workshop +25 to 36 % (some 220 frames against 420: a shorter walk, the outdoor camera arm and his yard's plan at work: not the same thing compared).
## 2. Cured
a. The house mirror (js/house.js), LIVE HAS IT TOO: on Low his first look at it built 43 shaders in one frame, 4.5 s here (0.7 s with the draws left out). The glass asked for a linear picture, the screen on Low takes the finished colour; now it takes that too (isXRRenderTarget): 9 ms, no new shader; same instant drawn both ways 3.6 of 255 apart on the mean. High 202 -> 9 ms (live's page had another beside it): shapes, pictures and shaders of what it shows go ahead, half a second at most with the model's bright glass.
b. js/shaderwarm.js shaderWarmMany: an instanced shape whose material was built for a single thing had its shader made at its first draw (the meadow's rocks). Asked for ahead.
c. 3 ms a frame instead of one go: chunkScan (20 ms), machine looks mlApplySteps (14), gmShapesSteps (22), surfaceDrawnSteps and surfNormalSteps (10 to 30). The 20 drawn surfaces are bit for bit those of the trial. tests/start-over-frames.test.js.
d. js/companions.js: pet and robot friend asked all things in the world (2,090 in a grown game) at every step: companionThings, those near. A way-out search 59.6 -> 1.7 ms at worst; 4,000 steps and 417 searches, the same answers (pet-same.cjs).
After the start on Low 3 and 3 frames over 50 ms, live 10 and 2; High scattered too much to say. Left, live alike: the signs' sheet 2048 x 2048, some 40 ms to send.
## 3. Looked into
BUG-747: the 20 slow seconds NOT caught. What was: solidPlanFrame (js/solid.js) makes a floor's plan at 1.5 ms a frame, a plan for each quarter unit of his foot's height; at the printer bench the floor goes from 0.1 to 0.2, so it is made twice, some 5 s. Bounded, no long frame, as in live. If wanted: one plan a floor.
Triangles at (65,-4): the same as live at rest (0.0 %), so the +15 % is of the drive itself, of what was not looked at (drives are 14 % faster). LA's lot: at rest 7 % FEWER; in a shoot +17 %, all of it the new diner and saloon sets, in plain view (approved), frames there 13 to 16 % shorter. Not cured, on purpose.
BUG-677: NOT FOUND. hair.js repaired (its notes were used up in ten seconds by ordinary edges; now only a line of one picture with the lens nearly still). Wheel, its first 75 s or so, and the whole ride home, day 200, 10 h, High: every one of the 28 pictures kept is a real thin thing (railings, a table, road paint). The rest of the wheel was not run.
## 4. Next
a. Plasma table on a grown game (tab.sh with X="--share 1 --grown 1 --only machine:plasma"). b. LA studio's monitor (js/lastudio.js laHallView) asks for a linear picture on Low as the mirror did: read only, not measured. c. The welding gloves' first bend, 30 ms of a 97 ms frame. d. LA's picture sheets, parts 1 to 4.
Tools new: tri.cjs (whose triangles, two builds), mirror-first.cjs, pet-same.cjs, hitches.cjs --grown 1. Trap: live-old-save.cjs wants the _site folders. A play alone and the same play in a row can say different things: both.

# Below: Smooth play #8, older
# Smooth play #8 (2026-12-31), branch fix/smooth-play7 = trial/update4c 220840307 + this. For update 4, NOT live. No PR, no AI lines. STOPPED, context full; go on as Smooth play #9
READY: TESTED SHA f58d92783 (after it only notes). 103 of 103 affected files (base 821ea62bc), both builds, smoke 175 models, 0 page errors, live's six saves nothing lost. NOT run: full npm test, the Windows app.
Earlier READYs in it: 3c4bd69 (garments, toArray), 821ea62bc (js/homerest.js), f8af99728 (mowing).

## 1. Home against live dd79b23dd: script time a frame, 21 min a run, BOTH orders averaged (the build that runs first is some 20 % slower here: one order alone says nothing)
| | live ms | ours ms | | frames over 30/50/100 ms per 10,000, live, ours |
|---|---|---|---|---|
| Low farm / town / drives / evening | 7.17 / 6.84 / 10.80 / 7.24 | 6.99 / 6.29 / 8.66 / 6.36 | -3 / -8 / -20 / -12 % | 30/5/0, 27/5/0; 23/8/2, 19/4/1; 71/15/2, 27/5/0; 30/9/2, 18/4/1 |
| High farm / town | 7.17 / 7.17 | 6.74 / 6.93 | -6 / -3 % | 92/16/2, 26/6/0; 28/8/1, 25/5/0 |
| Mowing alone, Low (f8af99728) | 8.46 | 7.46 | -12 % | job 504 and 508 s, live 509 and 498 |
All on 821ea62bc but the mowing. High drives: one order only (a run of live died), the older build -5 %. Slower in both orders, High town: plasma table +9 %, reading +11 %: NOT looked into. No graphics card here: drawing is not in any of it.
The drive with him on the same spot and heading (rail.sh, five stretches): Low and High level to 5 % faster; triangles High +15 % at (65,-4), not looked into. He sets off later than live by 2.5 s: he opens and shuts the cab door by hand (js/cabdoors.js), on purpose.
## 2. Cured
a. js/homerest.js: what is out of the picture, out of the sun's box and 30 u from him is asked every tenth frame only whether it moved; brought up to date in the frame it comes near the picture. Off: window.KELO_HOME_REST_OFF. Whoever reads matrixWorld of a far thing may read one ten frames old. Proof: tests/home-rest.test.js; smooth-play8/home-rest.js (two stretches of 50 min, 0 wrong; MUST sees a fault); scripts/home-rest-turn.cjs (moved unseen, then the camera cut to it: 0 dots; the cafe's 150 dots are the first picture after a cut, FIRST=off shows them too).
b. js/chunks.js chunkMovedWatch: a joined thing that is moved leaves the joined shape in the same frame (was 2 to 8).
c. js/farmshunt.js: farmGoalOpen (can he stand at the end at all), one search where it gets stuck within 6 u of the end, farmClearNear (js/farm.js). Before: a minute and more of standing at the start of mowing and harvest.
d. BUG-778, HARVEST HUNG for good (trial, not live): farmToolDrive sent the combine to "where the yard begins", which was the goal itself, again and again. Seen at game second 460 of 'farm:field harvest'. Test in tests/farm-field-to-field.test.js. Other self-calling drives searched: none like it.
FIELD JOBS beside live on f58d92783 (all-jobs --only '^farm:field', one run): 16 of 16 true, harvest 1013 s (live 977), mowing 435 (428), let through 0; live broke off disc and plough ("reaching the implement"). That checker does not count standing to think; in honest time only mowing was played after the cure, HARVEST NOT.
## 3. NOT DONE, in this order
a. BUG-677 (white hairlines): detector written, NEVER RUN: la-check/lib.js + smooth-play8/hair.js + hair-wheel.js joined into one --do file; play-check --do it --game 2000 --every 60 --level high --hour 10 --seed 23 --day 200. My guess, not tested: single samples of 4x smoothing with very hot light, under the 60000 of js/look.js LOOK_SANITIZE.
b. BUG-747 (Workshop at 53.8,0.2): solidPlanFrame is 0.06 to 0.09 ms on average in the Workshop's plays, so not a steady cost; the 20 s not caught. hitches.cjs --watch solidPlanFrame,solidYardFrame,solidFrame,solidArmRoom,solidExtras has never been run.
c. Triangles at the studio lot +9 to 11 %, beach +2 to 3 %; Balanced in LA. d. The first seconds after the start. e. The LA day's picture sheets, parts 1 to 4. None begun.
## 4. Tools (.claude/handoffs/smooth-play8)
tab.sh (goes on where it stopped; X="--share 1"), both.mjs (both orders), share.mjs and top.mjs (each function's ms), routes.cjs <_site> 'farm:field mow' (every search, a line each 20 s, the stack when it hangs), rail.sh, scripts/drive-setoff.cjs.
Traps: all-jobs has no limit for a page that hangs: give it `timeout` and look every ten minutes. solid-check's CLOCK does not count work within a frame: waiting shows only in hitches.cjs (clock-honest).

# Below: Smooth play #7, older
# Smooth play #7 (2026-12-30), branch fix/smooth-play6 = fix/smooth-play5 6df33fb6e + trial/update4c dbc9071 + this. For update 4, NOT live. No PR, no AI lines. STOPPED, context full; go on as Smooth play #8
READY 1: TESTED SHA a0c6d67 (after it only notes). Affected tests 181 of 181 files (base trial/update4c dbc9071), both builds, smoke 174 models, 0 page errors, 0 local 4xx; live's six saves (plain, farm whole, farm half, quarry, made in LA, without LA) nothing lost, 0 page errors. NOT run: full npm test, the Windows app; the LA day and the pairs were played on the build BEFORE the set-off cure of point 2.

## 1. The LA day with the speed cure on (js/homeaway.js laRest), seed 7: no fault found
Played in FOUR PARTS side by side, each from a fresh start, not one unbroken day: 7 to 11 with the train there (Balanced), 11 to 15 (High), 15 to 19 (Balanced), 19 to 22 and the train home (High). smooth-play7/day.sh <part> <_site> <out> [level]; about 30 min a part, two at once.
scripts/la-rest-day.js (play-check alone draws only its pictures, the cure never ran between them): 270,399 frames asked, apart from the game's own sums: things of parts left out that are in the picture or the sun's box 0; things drawn that stand elsewhere than their numbers 0; page errors 0, let through 0. It sees both kinds broken on purpose (REST_MUST, 6 of 6 each). The LIST lines "Scene/twins/twin s" are car wheels in the shadows whose ball reaches into the sun's box and whose own box does not (TOUCH 0).
scripts/la-rest-pairs.cjs, the same instant with the cure and with KELO_LA_REST_OFF, 800x500, SETTLE=8: taxi 6 (High), train moving 4: 0 dots of 400,000. Without SETTLE: shop's door 2, lift 8 (Balanced), people 7 of 8: 0. The eighth had 946 dots at the far horizon: that fades from picture to picture, with the cure and without alike (taxi the same, 0 once settled); NOT repeated settled for people. What settles there was not looked for. NOT caught: the lift's doors half open, traffic by name.
Picture sheets (every 30 s): 4 of the 9 of parts 1 and 4 looked at, nothing wrong seen; the other 5 and all of parts 2 and 3 NOT looked at.

## 2. Long frames in LA and the ride home (hitches.cjs --scene la --min 40, High, both orders, nothing beside; seen, not behind the black)
| | over 30 | over 50 | over 100 |
|---|---|---|---|
| live | 32, 30 | 11, 16 | 2, 3 |
| ours (before the cure below) | 37, 32 | 8, 8 | 2, 1 |
Live got stuck at the beach (1116 s) and never came to pier, park, surf shop and the ride home; ours did all of it: so the ride home has NO live figure. Ours there: at most 1 frame over 30 ms. Nearly all of these frames are the first 2.5 s of the count, at home before the trip (house mirror 88 to 118 ms, live 84 to 101; exploreArm; shelf models). In LA itself ours has 1 to 2 over 50 in 39 min or fewer: the walk's map after arriving (laNavFrom, laWalkWayGen, 49 and 64 ms), one shader link (driver here), garbage 36.
CURED: the frame he sets off in, ours 124 / 108 / 82 ms, after 51 (ONE run after; live 390 / 155). js/lamap.js laPicturesAhead two pictures a frame (29 at once); js/latrip.js laHomeLine in strides (8.8 -> 0.8 ms, same place); the train is begun two frames later. tests/la-set-off.test.js.

## 3. NOT DONE, in this order
a. BUG-677: white hairlines, a fault of the PICTURE, not of speed. Not begun here. Read fresh-eyes.md first (samples of the wall itself are missing, what is behind shines through): my guess, not tested: joints where two shapes meet without common corners. Ride home and wheel frame by frame.
b. BUG-747 (js/solid.js in the Workshop at 53.8,0.2). Not begun.
c. The 21-minute tables at home (tab.sh). Not begun.
d. Triangles at the lot +9 to +11 % (Balanced, High), beach +2 to +3 %; the Balanced 22:00 outlier. Only read: js/lastudiolot.js shows a set's far shape from 140 u on, nearer it is whole.
e. solid.js in a set. Not begun.
f. The sheets not looked at; pairs of people with SETTLE=8.
## Traps
Builds: worktrees of live dd79b23dd and the trial, node_modules linked. affected-tests prints dots only: its exit code is the answer; give --base origin/trial/update4c (181 files), against main it picks 742.

# Below: Smooth play #6, older
# Smooth play #6 (2026-12-30), branch fix/smooth-play5 = trial/update4c 75f69b7f9 + this. For update 4, NOT live. No PR, no AI lines. STOPPED, context full; go on as Smooth play #7
READY 1: TESTED SHA 6df33fb6e (after it only notes). Affected tests 124 of 124 files (base 75f69b7f9), both builds, smoke 174 models, 0 page errors, 0 local 4xx; live's six saves (plain, farm whole, farm half, quarry, made in LA, without LA) nothing lost, 0 page errors. NOT run: full npm test; no day or trip in LA was PLAYED on it (only fixed lenses and the shoot's rehearsal); the Windows app.

## 1. LA against live dd79b23dd, before and after (perf-same, one lens in both, 2 copies, both orders, one run each order; + = ours slower). No graphics card here: processor time only, drawing itself is NOT in it
| place, hour | Low before / after | Balanced before / after | High before / after |
|---|---|---|---|
| street 12 | +4.1 / -11.9 | +0.6 / -10.3 | -0.2 / -9.4 |
| street 22 | +3.9 / -12.0 | +2.7 / -7.5 | +3.6 / -8.0 |
| beach 12 | +7.4 / -6.7 | +3.2 / -9.8 | +2.8 / -10.3 |
| beach 22 | +5.9 / -6.7 | +4.3 / -7.1 | +5.4 / -6.3 |
| station 12 | +3.7 / -20.1 | +1.0 / -18.3 | -0.7 / -19.5 |
| station 22 | +1.9 / -20.6 | +0.5 / -16.4 | +1.4 / -16.6 |
| lot, shoot 12 | +6.2 / -14.3 | +2.7 / -15.1 | +3.0 / -13.8 |
| lot, shoot 22 | +3.2 / -11.0 | +1.1 / -10.1 | +2.7 / -13.2 |
Standard error 0.1 to 2.1 after, up to 3.3 before. Before = 67dd6af09 + la-days2. "street" is a lens beside the studio lot. At the lot he walks in ours and stands in live.
What a graphics card gets to draw is NOT below live everywhere (ours against live, all 12 runs of each place): triangles beach +2.4 to +3.4 %, lot +1.5 % on Low and +9 to +11 % on Balanced and High (the coffee house near by, in full), street -7 to +4, station -7 to -6; draws street +2 to +5 %, beach 0 to +4, station +2 to +6, lot -2 to +3. One session is left out of that: Balanced at 22:00, first order, had more in all three places (beach +15 % draws, +10.5 % triangles), the other order not: why was not looked into.
## 2. Cured
a. js/homeaway.js laRest: a part of LA (shops, towers, station, studio, parked cars, people) out of the picture AND out of the sun's box sits out the drawing, and is looked at for movement every tenth frame only, till it comes near the picture: brought up to date in that frame. Never one within 12 u of him, with a lamp, or drawn wherever one looks. Off: window.KELO_LA_REST_OFF. This is nearly all of the gain. Whoever reads matrixWorld of such a thing directly may read one ten frames old (getWorldPosition is right).
   Proof: tests/la-rest.test.js (1500 random frames against places worked out beside it; five ways of breaking it are each seen); scripts/la-rest-same.js in the game, 200 spots on the final build: things left out whose own box meets the picture or the sun's box 0 of 170,847, the check sees a part taken out by hand 20 of 20; ten pictures: 765 dots differ, 643 between two pictures of the same.
b. The three street sets on the backlot (190,000 triangles, 21 draws in every picture of the beach) have far shapes, 75,000 and 6: tools/blender/studio/set_far.py, js/lastudiolot.js laStreetLook, from 140 u, back at 130, chosen as each picture begins. smooth-play5/street-far-noon.jpg and -night.jpg (whole left, far right, twice as large, 150 u): 1 to 2 of 255 mean difference. RUN set_far.py AGAIN when one of the sets changes (and shrink.mjs). Blender's numpy: la-days.md, "Trap".
c. js/solid.js: less work for the same answer; its share at the lot 0.14 to 0.12-0.15 ms: NO gain to be seen. solidArmRoom asks 8 to 16 times every other frame: not taken apart.
## 3. For LA studio (js/lastudiolot.js, its machine had ended): in the join laGateTick and laFaceTick stay above my block "if (T.done === 'all')". Lamps outside the big groups, else the whole group is always gone through. Its new models are drawn in full from everywhere: look from 150 u; set_far.py can make far shapes.
## 4. NOT BEGUN: BUG-677, BUG-747, the long frames in LA (scripts/hitches.cjs). play_la and a played day with laRest on: do that first (day.js of la-days; a door, a lift and the train seen from both sides).
Tools: perf-same areas station, spot (EYE=), TELL=1, SNAP=<path>; smooth-play5/tab.sh and tab.py (the table; S= to your scratchpad), farpic.js + fp.py (whole against far).

# Below: Smooth play #5, older
# Smooth play #5 (2026-12-30), branch fix/smooth-play4 = trial/update4c e2d81eb + this. For update 4, NOT live. No PR, no AI lines
READY 1: TESTED SHA fbe5776 (after it only notes). Affected tests against e2d81eb: 87 of 725 files picked, all passed but one (tests/graphics-level-names, scripts/cam-cabs.cjs of the trial took any level's name); cured, that file and tests/chunk-trim run again: pass. Syntax, build:site, build:web, smoke 174 models, 0 page errors, 0 local 4xx. Live's six saves (plain, farm whole, farm half, quarry, made in LA, without LA): nothing lost, 0 page errors. NOT run: full npm test, the Windows app itself.

## 1. The farm against live, settled (SETTLE=2000, 800 frames = one whole round), both orders, one copy each. live / ours, ms
| level | median | mean |
|---|---|---|
| Low | 12.99 / 11.48 and 12.70 / 11.00 | 14.98 / 13.00 and 14.61 / 12.51 |
| Balanced | 15.26 / 13.77 and 16.40 / 14.74 | 17.81 / 15.43 and 19.19 / 16.73 |
| High | 14.34 / 12.92 and 16.29 / 14.47 | 16.60 / 14.57 and 18.92 / 16.35 |
Before the cure our mean was the worse one in two of three runs at Low (21.6 against 14.7 in one). The cause, in live too: a thing that never stops turning in the town's chunk 1,-1 called the joining of that chunk off every time (10 of 10), and being the nearest it kept those behind it waiting: 1000 to 3000 draws a frame each time he turned that way. js/chunks.js: only a thing that is itself being joined calls it off; what he looked away from is joined before he looks back; what moved or hid meanwhile goes out again at the end (tests/chunk-trim.test.js, two new ones, both fail on the old code). In that second now about 2150 draws, live 3100. Of these some 400 could still go: single things alike in all but colour (js/picturebatch.js joins those, js/chunks.js does not); the rest was not looked into.

## 2. LA on Low against live, both orders, two copies each
Street -0.7 and (the other way round) ours +0.1 %, beach +2.2 and +0.1 %, the check's own error about 1 %. Some 0.22 of the 0.4 ms was the check: he was in LA for the camera only, laTrip.phase said home, so his yard's plan (js/solid.js) and the vehicle map ran, which rest in LA. scripts/perf-same.cjs sets the phase now. EARLIER LA NUMBERS OF perf-same (street, beach) CARRY THAT FAULT. Left, each 0.1 ms or less: wheels (js/lamotors.js), the waves' cut (js/lasurf.js, it saves triangles), people. play_la: he does not walk there, and the two lenses may look different ways: no good for a comparison as it is.

## 3. The start, website, High, from the click (scripts/start-probe.cjs NAMES=1: every frame over 50 ms by name)
Game's own work (LIGHT=1), three cold starts each, 20 s after the showing: worst frame live 101, 94, 101, before 106, 106, 108, now 79, 87, 85 ms; over 75 ms live 5, 4, 6, now 1, 1, 1; over 50 ms live 19, 17, 15, now 15, 18, 16. With real shaders before these cures, one start each, 60 s: first picture cold live 8.2 / ours 6.7 s, warm 6.0 / 5.5; over 50 ms cold 141 / 74, warm 153 / 63. With real shaders the totals jump about too much here (software driver) to show the cures: only what they are for: frames with over 12 ms of picture sending 25 -> 3, sky photo 2 -> 0 (three starts each).
Cured: a picture file that comes while he plays is unpacked beside the game (js/shaderwarm.js; was up to 55 ms in the frame that sent it, all through play, not only at the start), copies made before the showing are kept 10 s; the sky photo a few rows at a time (js/realism.js envPhotoSteps, number for number three.js's, tests/env-photo-steps.test.js); the machines' label sheet a sign at a time (js/machinelooks.js).
Left: one drawn sheet of 28 to 36 ms at 3.7 s (which: not looked up), surfaceDrawn 21 to 28 ms (js/surfaces.js, a surface's sheet drawn in one go), getUniforms of shaders ready late 26 to 44 ms (driver here), before the showing initDiorama3D 1.6 to 1.9 s in one piece behind the loading screen, live the same. The house mirror and exploreArm were not among the worst in these starts. The Windows app was not measured.

## 4. Pictures
Joined against single, and before against after 12 to 40 things leave their chunks: town from the farm, farm yard, farm road, by day, Low, Balanced, High: at most 0.008 % of the dots by more than 12; control (15 to 40 things hidden) 0.02 to 0.12 % (joined-pictures.js as SEE of perf-same, HOUR=12). Before against after the unpacking (scripts/start-pictures.cjs): Workshop High 0.01 %, town Low 0.60 % (a build against itself 0.66: footprints, snow, wind); Workshop on Low 4.9 %, by eye the same, the lens stood a hair higher in that start. Run start-pictures ALONE: two at once upset its lens.
FOUND, not cured, OLDER THAN THIS (in the build before the cures of 3 too): the grain of his house's stone (body__house_stone) comes out in two or three sizes from start to start (0.31 or 0.50 of the sheet a unit): surfaceUVs keeps the size it was first measured at (file's own size, or the house's 1 / 1.6), js/surfaces.js surfaceRealModel. For whoever has the surfaces.
Balanced in town (townrail): ours 4.5 and 4.0 % quicker than live, both orders.

## Next
BUG-677 on the ride home and the Ferris wheel; the 21-minute tables (tab.sh), neither begun. LA after LA surfaces #3's triangles come in. The stone.
Tools: perf-same DUMP=<file> (every frame), .claude/handoffs/smooth-play/town-looks.js (what is drawn singly in dear frames, which chunks are joined and which not), start-probe NAMES=1.

# Below: Smooth play #4, older
# Smooth play #4 (2026-12-30), branch fix/smooth-play3 = fix/smooth-play2 36db7ff + trial/update4c c97b97c (tested cd44b5b). For update 4, NOT live. No PR, no AI lines
TESTED SHA c6e1d1d (after it only notes): affected tests 636 of 636 files (base cd44b5b), syntax, build:site, build:web, smoke 174 models, 0 page errors, 0 local 4xx; two of live's saves (plain, farm whole) nothing lost, 0 page errors. NOT run: live's other four saves, full npm test.
**NOT READY by the brief: its point 2 (the 21-minute tables) is not made.**

## Two things that change how the numbers are read
1. 40 of the 61 frames over 30 ms of an LA round with the train are behind the tunnel's black, nobody sees them. surfaceFitMesh and laPierStructures are ONLY there: left alone, spreading them makes the black longer. scripts/hitches.cjs now counts "seen, not behind the tunnel's black" apart, over 50 and 100 too.
2. scripts/perf-same.cjs says the MEDIAN first ("B against A"): it hid that some frames cost 40 to 50 ms for 14. Read the mean too. SETTLE=2000: the first ten seconds of a prepared farm are warm-up (vehicle map 0.6 ms a frame, later 0.05 to 0.09 in live and ours alike).

## Cured (each measured once unless said)
a. js/agent.js: his save's text (140 kB) was kept from save to save to compare it; now only its sum. 17.9 MB of 105 MB late garbage in 195 s of town play -> gone from the list. Big garbage stops (35 to 73 ms) come when about 80 MB of such late garbage is there; small ones are 1.4 ms on average. That the big ones became FEWER is not shown: the total did not fall measurably (107 against 105 MB, live things are in it).
b. js/latrain.js, js/latrip.js: the LA train built a few ms a frame: 50 -> 19 ms in its worst frame. js/lacity.js: his way in LA in smaller pieces (not measured apart). js/items3d.js, js/surfaces.js, js/storehouse.js: a shelf model over frames, its box stands till it is whole; one piece of clothing still 22 ms.
c. js/scatter.js: grass remembers its spots: farm 6.3 -> 2.5 ms a patch, Balanced 3.9 -> 1.8, town 2.0 -> 1.5. Tuft for tuft the same, summer, 146,824 tufts (scripts/grass-same.cjs).
d. js/chunks.js chunkTrim: a thing of a joined chunk that moves or is hidden leaves alone; before the whole chunk fell apart for 4 s and more (live: packing shed and milk house every 13 s, 3000 draws for 400, 45 ms for 14). Triangle for triangle the same (tests/chunk-trim.test.js, 1200 random changes). NOT compared as pictures in the browser, how much it wins in play NOT measured.
e. MY PREDECESSOR'S CHANGE WAS A STEP BACK: "joining waits for a frame with room" (fix/smooth-play2, frameFull) kept the town, seen from the farm for a second at a time, from ever being joined (723 single things of one chunk, 193 in the trial). Now only in the first 45 s (js/scene.js frameJoinWaits): joined again, as in the trial. WHOEVER HAS JOINED fix/smooth-play2 ALREADY HAS THIS FAULT till this branch comes in.
Tried and out again: three.js's own number lists as rows of numbers (1 ms a frame dearer on the farm); hens left out of the vehicle map's new round (no gain).

## Farm against live (point 3, and Update 4 proof #1's letter)
High, before d and e: +0.4, +4.4, +0.7, +2.2 % (median), against the trial about -1.0 %. Settled, before d and e: median 3 to 5 % FASTER, mean about 6 % SLOWER at High, Low and Balanced (12 runs, two of them wild): e was the reason found. AFTER d and e NOT measured: do this first.
Vehicle map, animals, hens: looked at, little to take (they already skip what is far or out of the picture). The follow camera +0.25 ms is Camera #16's.

## The freeze on loading (website): where it stands
NOT looked at by itself in this round: no loading was measured from the click to the first picture. Known from #3: seen after 7.1 to 7.4 s, live, trial and ours alike. In the first 3 s after the start of the checks the worst seen frames were the house mirror's first drawing (98 to 130 ms, half of it shader links of the software driver here) and exploreArm (up to 66 ms, first time at a new place). Neither is cured.

## Next, in order
1. Builds: live = origin/main, trial = cd44b5b, ours = this branch, each `npm run build:site` in a worktree of its own (link node_modules).
2. Farm once more: `SETTLE=2000 node scripts/perf-same.cjs <live> <ours> high|fast|balanced play_farm 600 1`, and the other way round, twice each. Read median AND mean.
3. The tables: `bash .claude/handoffs/smooth-play/tab.sh 1 <live> <trial> <ours> <out>`, then 2. Never begun to any result.
4. A picture of the farm yard before and after a thing leaves its chunk (d), High and Low; live's other four saves (scripts/live-old-save.cjs: IN_LA=1, NO_LA=1, FARM=half, QUARRY=1; the saving code changed).
5. Balanced: town, LA street, Workshop. LA's street picture after arriving (point 4). BUG-677 on the ride home and the Ferris wheel (point 5). None begun.
For Driving: a hen that lies down or gets up makes her tile of the vehicle map anew (js/vehiclesolid.js), though vsLivingNear looks at hens live.
## Tools
hitches.cjs --gc 1 (big garbage stops and what they are made of), --waste 1 (whose things outlive the small ones); garbage.cjs ... old; gc-pauses.cjs; grass-same.cjs; perf-same.cjs WHO=name,name with PROF=1 (from where, and all frame hooks A against B). `SEE="$(cat .claude/handoffs/smooth-play/dear-frames.js)" SETTLE=1200 node scripts/perf-same.cjs A B high play_farm 600 1`: which chunks are drawn singly in the dear frames; chunk-breaks.js: what breaks a chunk; slow.cjs <hitches json>: every slow frame.

# Below: Smooth play #3, older
# Smooth play #3 (2026-12-30), branch fix/smooth-play2 from trial/update4c f4a9931. For update 4, NOT live. READY 2026-12-30: code c281931 (after it only tools and notes). No PR, no AI lines
## Tools (each says at its top how it is used)
minute-load.cjs (all processes and threads minute by minute, website or Windows app), garbage.cjs (who makes the garbage), key-turns.cjs (which materials three.js looks a shader up for again and again), keys-same.cjs (js/shaderkeys.js on and off, pixel by pixel), update-lag.cjs (how long the app cannot answer while it copies an update), horizon-lines.cjs (BUG-677).
## 1. BUG-646, ten minutes from a fresh start, Medium, one run each (minutes 3 to 10)
| | live web | ours web | live app | ours app |
|---|---|---|---|---|
| programs linked, minute 1 / after minute 2 | 192 / 22 | 200 / 4 | 192 / 18 | 197 / 18 |
| frames over 30 / 50 / 100 ms | 287 / 5 / 0 | 121 / 1 / 0 | 910 / 35 / 3 | 1177 / 40 / 6 |
| garbage, kB a frame | 841 | not measured | 1085 | 1085 |
He lives differently in every run: no verdict of ours against live. The app's window is drawn in software here: no verdict of app against website.
- No steady building of shaders after minute 2. The app does nothing the website does not (one window, one page, no fast timer of its own); hidden, nothing is drawn (6 % of a core for everything). Minimised: not testable here (no window manager).
- No frame limit by default: at 165 Hz 2.75 times the work of 60 Hz.
- A second start waits 1.8 s for shaders, not 5.4. The browser's shader store (6 MB by its source, as a search told it; the source itself could not be read here) made 1 MB or 256 MB: no clear difference. That guess did not hold.
- Only the laptop can say which threads of the graphics process take the 34 to 87 %. To look at: bursts at a second start against a first, the size of the app's GPUCache folder, the same minute with the limit at 60.
## 2. Cured
a. js/shaderkeys.js: three.js looks a shader up by its whole name at every turn of a material (two-sided see-through things: back, then front, each frame; the shadows' one material). What it wrote down for each way is put back instead. Trap: uniforms and lamps have to be the same ones, else three.js does it itself; what is set without needsUpdate is compared too (shaderKeysLook, shaderKeysSame): a NEW setting in a shader's name belongs there. KELO_SHADER_KEYS_OFF.
b. js/perf.js mergeStaticSteps: one look through the world at the end, a material a frame; js/interiors.js interiorAheadFrame: cafe, NetNode, post office made ready from 40 m on.
c. js/shaderwarm.js shaderWarmTurned: one new shader at a time (atOnce for js/basements.js, which sets the renderer up round the call).
d. desktop/content.js: an update's files copied without holding the app up, 314 -> 29 ms (needs an app release, Jeremiah's own yes).
Tried and dropped: uniform3f by a reused array (slower: 68 against 40 ns).
e. js/chunks.js, js/picturebatch.js, js/shadowbatch.js: joining waits for a frame with room (frameFull).
## 3. Frames over 30 ms (in brackets over 100), two runs each, hitches.cjs, both orders, nothing beside. trial = f4a9931
| | live | trial | ours |
|---|---|---|---|
| town 1275 s | 79 (6), 68 (4) | 55 (1), 48 (0) | 38 (0), 63 (0) |
| LA with the train 1275 s | 66 (4), 62 (4) | 59 (1), 67 (2) | 69 (0), 56 (0) |
| first 75 s in town, with e | 31, 35 | 27, 30 | 19, 8 |
The two long tables are from BEFORE e. Town and LA have no fewer small ones than trial. interiorShow: 5 such frames in trial, none in ours; shaderWarmTurned 49 (live 121) -> 20 ms at most.
Seen after 7.4 / 7.1 / 7.2 s (live, trial, ours; four loads each): the same.
In the slow frames now: garbage 40 to 76, many small workers in the first 5 s, item models 9 to 16 ms, surfaceFitMesh 15 to 27 and laPierStructures 28 on the LA train, pictures sent 40 to 60 (software driver).
## 4. Same picture
js/shaderkeys.js on and off: home 12 views each on High and Low, LA 8 on High: 0 pixels, but for the lake (1 step, as off against off) and LA's street right after arriving (99,000 pixels, off against off too: the world still changes then; what changes was not looked for). First picture after a change of lamps, shadows, haze, cuts: 0. The sky light's switch hardly changes a picture there: a weak check.
Grass (grass-late.cjs, High and Low, against live): the same patches, at most 9 / 4 frames later, no bare ground in the worst pictures of driving and turning. One model a frame: NOT photographed.
Script time against trial, %: High town -6.0, house -3.5, farm -1.1, street -0.8, beach -2.2. Low town -3.8, house -0.2, street -2.8, beach -3.9, FARM about +1.2 (+2.7, +2.4, +1.1, +0.2; the check of each draw costs a little where nothing is saved).
## 5. BUG-677: not reproduced
450 views across the horizon and 153 with the lens 1 cm above, at and below large level surfaces (home, LA); Medium and High. NOT done: the ride home and the Ferris wheel frame by frame.
## Checks
Affected (base f4a9931) 156 of 156 files, before the last tool changes; syntax all; build:site, build:web; smoke 174 models, 0 errors; live's six saves nothing lost, 0 page errors. NOT run: full npm test, farm and haul scenes, update-lag on Windows, balanced frame times.

# Below: Smooth play #2, older
# Smooth play #2 (2026-12-29), branch fix/smooth-play, trial/update4c aa25147 merged in. For update 4, NOT live. No PR, no AI lines
READY for the join: TESTED SHA 8f4d5f8 (after it only notes).

## Frames with over 30 ms of script (drawing left out), two runs each, both orders, nothing beside them
`node scripts/hitches.cjs --sites <name>=<_site> --scene town|farm|haul|walks|la --min 21 --out <dir>`. live = origin/main; before = trial/update4c + cab-skins3 without this branch; after = this branch before aa25147 was merged in. In brackets: over 100 ms.
| scene | live | before | after |
|---|---|---|---|
| town, 1275 s | 144 (4), 229 (4) | 165 (2), 162 (2) | 147 (2), 281 (2) |
| farm, 1275 s | 510 (13), 329 (5) | 431 (3), 446 (11) | 139 (2), 181 (3) |
| hauling, 1275 s | 496 (10), 351 (12) | 169 (6), 156 (6) | 57 (0), 73 (0) |
| walks | 128 in 329 s, 106 in 328 s | 309 in 307 s, 281 in 220 s | 39 in 217 s, 41 in 216 s |
| LA with the train, 1275 s | 99 (3), 88 (4) | 113 (6), 80 (4) | 132 (3), 76 (2) |
Longest in one frame: town 751 / 1092 / 185 ms (route into the plasma room), hauling before 5957 ms (obstacleProbe), after under 100. TOWN AND LA ARE NOT FEWER THAN LIVE in the small frames of 30 to 50 ms, only the long ones are gone; the scatter from run to run (machine speed, mean frame 8.4 to 10.1 ms) is as large as the difference. The excavator's trip ends "turned-back" on live, before and after alike.
Town a third time, on 8f4d5f8 with the trial merged in, machine equally fast for both (8.13 and 8.20 ms): live 148 (5), after 140 (1).

What stays over 30 ms: garbage 40 to 120; shader links (getProgramParameter) 40 to 146 and pictures sent (texSubImage2D) 30 to 55, software driver here; one model built 30 to 50 (perfMayBuild cannot cut one); fcamFadeStart's compileAsync 20 to 57 (js/followcam.js, Camera #12's); the house mirror's first drawings up to 150; articWholeWay's findPath 24 to 45 (Driving's); interiorBuildInside 60 to 80; the LA train building the world, once 247 with garbage; the first seconds after loading, workers piling up.

## Done
1. Looked at. Grass (scripts/grass-late.cjs, pictures High and Low, walking, running, turning, driving): no difference seen; a new patch comes 4 to 8 frames later, no nearer in view than before. NOT looked at again after the last change of scatGrassCut. Setting off (scripts/set-off.cjs, ten starts): turns and walks; standing for a way over 0.2 s: 0 to 4 times a scene, longest 0.59 s, on the long way to the mixer, right after the start. One model a frame: read only, no picture.
2. Same results. Low-loader's place (scripts/same-load.cjs) 30 of 30 the same; KX308's round true there and home (live false both); grader, paver, bulldozer 2 better, 2 good, none slower; find-a-way ten plays as they should (before aa25147's last resort was merged in); same-ways 200 ways 0 differ, mean 13.5 ms against 17.7. The trip plan (planTrip) was NOT compared by a script, only by its tests.
3. New cures: trip planning over frames (js/trips.js planTripSlow); camera arm by balls (js/explore.js); roof scan; leg search by each wall's true extent (js/scene.js); workers wait when a frame is full (frameFull, js/scene.js); grass at a flight of the lens (js/scatter.js).

## The small long frames in town and LA (asked by the coordinator)
Of what is named by the profile, 2 runs each: LA: 1. building the world 1577 ms in 58 frames, 2. pictures sent to the graphics card 1115 in 44 (partly the same frames), 3. working out where things stand (matrices) 399 in 38. 1 and 2 are behind the tunnel's black (js/latrip.js LA_SLICE_MS, 16 ms a frame on purpose): nobody sees them, a smaller slice only makes the black longer: left alone.
Town: 1. garbage 811 ms in 24 frames, 2. one item model built 718 in 36, 3. shader links 629 in 21 (vehicleGrainTick through shaderWarmTurned 118 to 125 ms in one go, twice: the longest single one left).
Cured, cca8258: 2, clothes and broken things (js/softness.js softTessellate, softSheetGeometry, softWeld): trousers 14.6 -> 5.9 ms, a sock 11.8 -> 3.7, a bed's sheet 19.0 -> 7.4 (node, median), the same to the bit (tests/soft-same.test.js holds the first way as the measure). In play, one town round each: item models 338 ms in 16 frames before, 252 in 17 after, on a slower machine (mean frame 8.20 against 9.94 ms), so the count of long frames (140, 204) says nothing about it.
Next cheapest: interiorShow's mergeStaticMeshes (30 to 75 ms as he enters the cafe or the post office), vehicleGrainTick's links.

## For Driving #75 (js/scene.js)
pathLegSteps now takes each obstacle's cells by its true extent (ex, ez), no longer a square by its diagonal; pathOffGridLeg itself unchanged. The rest is in #1's note below.
For everybody: work that can wait asks frameFull('name') first, it says no at most 4 frames in a row.

## Checks on 8f4d5f8
Affected tests (base origin/main, nearly every file) on 9f753a4: 2 failures, both of the join and cured in 8f4d5f8 (planTripSlow on js/holds.js's list; tests/find-a-way read the exact text of a line that is joined now); then those files, bundle-load, guard-names, trips-fly, climb-check 43 of 43; the whole set NOT run again after that, full npm test NOT run. Syntax, build:site, build:web good. Smoke 174 models, 0 page errors, 0 local 4xx. Live's six saves (plain, in LA, without LA, farm whole and half, quarry) nothing lost, 0 page errors. find-a-way's ten plays once more on it: as before (kept false on purpose, it is the first half), pictures of this second round not looked at. KX308's round, low-loader's place and same-ways were run BEFORE aa25147 came in, not after.
The join in js/scene.js nextPathDirection: a way his body found is kept (wayBodyKeeps) and then nothing is waited for (pathWait.on = false).

## Frame times beside live, LA and town at night (day 180, 22 h, scripts/perf-same.cjs, both orders)
This branch (8f4d5f8) against live, in %, mean over all runs (- is faster): High street -4.5, beach -3.1; Balanced street -0.3, beach +2.2; Low town -4.6, street +1.8, beach +2.6. High and town 2 runs, the others 6, single runs from -5 to +9. So the BEACH on Balanced and Low lies a little over the 2 % limit. Against the trial WITHOUT this branch the beach (cca8258) is about +0.3 on Low (6 runs) and +0.9 on Balanced (4 runs): most of it came with update 4, not with this branch. Not traced further.
Trap: the last number given to scripts/perf-same.cjs is how many browsers OF EACH build run at once; 3 on Balanced ran out of memory here twice (kernel log), "Target crashed" is then not the game's fault.

## Open
BUG-677 not begun. Grass and one model a frame not photographed after the last changes. planTrip's results not compared by a script.

# Below: Smooth play #1, older
# Smooth play #1 (2026-12-29), branch fix/smooth-play (from fix/every-job3 7b089d6c9, fix/cab-skins3 ad1ac1e merged in). For update 4, NOT live, NOT READY. No PR, no AI lines
Job: no frame with over 30 ms of script in ordinary play, none worse than live, no visible loss. Steps: 1 list DONE, 2 cures PARTLY, 3 frame times NOT BEGUN, 4 BUG-677 NOT BEGUN, 5 closing NOT DONE.

## 1. The list: frames with over 30 ms of script
`node scripts/hitches.cjs --sites <name>=<site>[,..] --scene town|farm|haul|walks|la|life --min 21 --out <dir>` (seed 7, High, drawing left out, 4 to 5 min for 21 min of play; nothing beside it). One run each. "Before" is this branch without cures, "after" is commit 01709a0.
| scene | live | before | after | longest: live / before / after |
|---|---|---|---|---|
| town, 1275 s | 163 | 160 | 108 | 1073 / 1089 / 191 ms |
| farm, 1275 s | 514 | 421 | 190 | after: one frame over 100 |
| hauling, 1275 s | 686 | 206 | 83 | 1863 / 7706 / 208 |
| walks (every-job/walks.js) | 387 in 436 s | 334 in 246 s | 52 in 221 s | after: none over 100 |
| LA day with the train, 1575 s | 137 | 146 | not run | |
The plays are not the same frame by frame: on live the excavator's and the low-loader's rounds and two walks fail, so live's hauling and walks are other play. On ours the excavator's round was still at it when the time was up. `life` (his own choices) was never run.

## 2. Cured (all: same result, a few ms a frame)
1. A way on foot (js/scene.js pathLater, pathSoon, pathGridSteps, nextPathDirection; js/farmland.js farmGridSteps; js/motion.js): findPath asked by his own steps goes on 6 ms a frame. A search not done yet throws PATH_LATER, the question is asked again next frame with the done searches at hand (as DRV_LATER in js/driving.js). Same goal, things moved: he walks on by the old way; new goal: he brakes and stands. After 2.5 s the rest at once. Everybody else gets findPath at once, as before; at the wheel nothing changed. The lake's depths are worked out ahead (footLakeFrame).
2. The grass round the camera (js/scatter.js scatGrassLay, 2 ms a frame, shown when whole; js/realism.js grassNearAt by squares). At once only for the first patch and a cut to another place.
3. The low-loader's place to load (js/lowloader.js: obstacleSquares, a frame between places, finer slices in articWayJob; llDropsSteps).
4. Ways inside the garage hall, north building, to a piece on a bench, additive's doors: wsRouteInside over frames.
Proof: `node scripts/same-ways.cjs _site <other site> 200 ['' or farm]`: 200 town and valley ways and 120 farm ways, 0 differ at once against over frames and against "before"; 12 patches of grass in each of the two games tuft for tuft the same (few tufts on them, up to 93: a weak check). Trap: compare only with the same number of obstacles (it now waits till that stands still).
5. After 01709a0, NOT measured: js/machines.js renderWorkshopBrain looks each supply up once, js/shopmaker.js cheap test first; js/skills.js skillCandidates(only) (a 70 ms trip plan at the end of every drive); js/perf.js perfMayBuild: one new model a frame for Workshop and Storehouse together.

## What is left (after 01709a0)
- exploreArm (js/explore.js), 15 to 35 ms when he comes to a new place: rays against every mesh near. Idea: throw out by its ball before three.js's raycast. exploreRoofScan 17 to 27 and exploreRoofChanged 22 ms now and then.
- One model built: 30 to 80 ms (wsBuildModel: machineLook, surfaceUVs; buildItemModel3D: softSheetGeometry). Cannot be cut by the queue any more.
- fcamFadeStart: renderer.compileAsync walks the scene, traverseVisible 20 to 28 ms: js/followcam.js, Camera #12's.
- takeTrip / planTrip 208 ms as a trip begins (tripIndoors 39, tripGridNow 30, llUnloadRoom).
- farmToolRouteBy, farmGuide, farmPathClear 30 to 50 ms, farmShedWay once 31; drvSpotBlocked up to 57, articWholeWay's findPath 83 (Driving's file for the first).
- interiorShow (mergeStaticMeshes) up to 101, houseMirrorFrame up to 103 the first time, shader links 40 to 88 (graphics calls), garbage 40 to 80.
- LA: only while the train is under way (building the world, first pictures sent, 30 to 75 ms), live the same.

## For Driving #75 (js/scene.js)
pathOffGridLeg itself is unchanged. Changed round it: pathLegSearch goes through pathLater, pathLegSteps has more yields, findPathNow's grid part is now pathGridSteps, pathBuf is pathBufs. A function called inside findPath must not swallow exceptions (PATH_LATER) nor leave a global changed without finally.

## Tests
Affected set (base f9231aa, 540 files) on 2e3bb91: 5115 dots, 6 X from three causes. Two were mine and are cured (pathLegSearch alone in tests/fuel-depot, levelOf in hitches.cjs); those files, bundle-load and guard-names pass now; the whole set was not run again. The third, tests/climb-check.test.js, still FAILS here: it came with ad1ac1e; with the test's text from fix/cab-skins3 75c28d6 it passes, so merging trial should bring the cure. Smoke 172 models, 0 page errors, 0 local 4xx; same-ways 120 ways, 0 differ. NOT run: full npm test, find-a-way's ten plays, an old save, build:web, a browser play of cure 5.

## Next
1. Measure the build with cure 5 again (all five scenes, LA too), then the list above from the top. 2. find-a-way's ten plays: he may stand a moment where he used to go at once. 3. LOOK at it once: does his short stand as he sets off show, does the grass come late at driving speed (nobody has looked). 4. Step 3 of the job (frame times), step 4 (BUG-677), closing, GEMINI.md and tasks.md.
Coordinator's wishes of 15:07 UTC, none begun: (a) merge trial (e2a656adc) before the last measurements; look at fix/whole-roads2 for ways over open ground; (b) grass: pictures before and after at the same spot, walking and turning quickly, High and Low, no patch may grow in late in view; (c) low-loader: the same loading place as before, and a round of the KX308 and of the grader by low-loader to the end (the KX308's round was still under way when the 21 minutes were up; the place was NOT compared); (d) class 5, worst first: the panel and the trip planning (first cures in, not measured).
