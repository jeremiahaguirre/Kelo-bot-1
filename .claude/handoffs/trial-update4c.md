# Update 4 join #25 (2027-01-01), branch trial/update4c. No PR, no AI lines
TESTED SHA e13a4f6828298dca2af20be31315de5c4348c7ce (round 19, game code ece18bc71; 518 of 518 affected files, builds, site-smoke, smoke, six saves, 11 walks). LIVE = main code dd79b23dd. Checker 917c48a7ba
ROUND 20, gates NOT run: joined fix/early-count2 a2da39136 (BUG-803, 806), fix/watch4 d392edcff (BUG-814, 815), fix/early-count3 cf5ad06a5 (BUG-817, was a blocker). fix/early-count df7633da2 (805, 791, 796). To round 21: fix/hands-mind24, BUG-818 to 821. Base e13a4f6828298dca2af20be31315de5c4348c7ce.
FULL npm test on round 19: 6441 of 6441, 0 skipped, 864 s (four at a time)
BUG-808 seen in play (join25/base-heap-on-the-bed.jpg): heap drawn on the road's bed, +0.31 u. Found: BUG-819 (northPatch), BUG-820 (looks like earth), another machine's.
BUG-807 played from a made save (join25/deck.sh): the paver left on the deck comes down where the rig stands, vehicles in things 0, rig home, paver at the road after 780 s. He stands 285 s while the place is looked for.
ROUND 20 played on 8eafb0ac4: paving (first 5 of 7 t laid and rolled; try:pave2 with --grown 1 --la 1, without grown there is no roller and it only waits), pallet truck 12 bags 116 s, 0 touches (join25/pal.x.js; early-count/hh.x.js with 20 bags moves nothing and says true). Gates running.
SPEED of round 19 against live at home (join25/speed-r19): ten places, Low, Balanced, High, both orders: nothing slower over 3 %, farm the same, the rest 6 to 50 % less. LA: NOT run, after round 20's gates (perf-drawn.cjs of main's drawn-times in scripts/ of the worktree, then the LA half of join25/speed.sh).

# Update 4 join #24 (2027-01-01), branch trial/update4c. No PR, no AI lines. HANDED OVER to #25 (context full), nothing of mine is running
TESTED SHA 3dff1833cfcb00e3372e3c59050e2181343f6cc1 (round 18: fix/watch2 b692e3d88, Hands READY 15 34efd476d, BUG-792; 600 of 600 affected files, builds, site-smoke, smoke, six saves, 11 walks). LIVE = main code dd79b23dd. Checker 917c48a7ba
## NEXT, in this order
1. ROUND 19, GATES NOT RUN. Joined, code of the tip ece18bc71f3896658294d1bd1d19f6b8d63a7f80: fix/early-count2 3b7bdf563 (first part), fix/home-draw e60edfcd5, fix/watch3 43ada0bd1 (READY 3b), fix/hands-mind22 37fc73dc7, fix/hands-mind23 38555bac0, and my cures BUG-802, 807, 808. STILL TO COME, the coordinator names the shas: fix/early-count (BUG-805, 791, 796) and the second READY of fix/early-count2 (803, 806). Join both, then all gates in one go.
   Base for affected-tests: 3dff1833cfcb00e3372e3c59050e2181343f6cc1. How: join23/fast.sh <base> r19 (SCRATCH put right in fast, good, sum .sh; a worktree with node_modules linked at SCRATCH/j on the tip; live's build in SCRATCH/b/live), then good.sh r19. Round 18 took 15 min. Tell the coordinator the tested sha: the counting machines change to it.
2. When the coordinator says that everything is in: the full npm test once, alone; then the final check shared out (final/split.cjs).
## THE GROWN LIST: my part is through
final/grown.txt has 280 entries (out: buying the penthouse, farm2:year order; both say nothing). Results: join24/grown-results.json (the scooter in it is the old, wrong entry). Early count #3 has the last 70 (final/share-last70.txt).
0 let through, 0 page errors in all. Red, and no better on live: two bulldozer tows by the low-loader (BUG-777), excavator to lake and anywhere, excavator, airplane, bike and pickup to lake "cannot", snowmobile to lake waits for gear. The three excavator tows are true on round 19's code (join24/tows-round19.json; BUG-801).
Slower than live where live is true: the garage's body work and the mixer's oil (BUG-791), grader and bike rounds. The boats are NOT (BUG-804: three spots by dice; join24/boat2.x.js fixes them).
Entries changed: farm:his own year on one field (4640 s), road:new with its kit and materials (400 pieces, ends after 4500 s), scooter:to its dock from the road (true, 49 s; live 61).
## CURED, each with a test that is red without it
- BUG-802 js/farm2view.js: the sold cow stood behind the dealer's trailer for its 600 s (BUG-718 made it solid to her). Calf 358 s (was 923; live 356), surplus 376, cattle 352.
- BUG-807 js/lowloader.js (llLookAhead, LL_AHEAD_MS 90 s): the place to unload is looked for before the machine is loaded; none: on its own tracks; one left on the deck comes down where the rig stands. Live has the fault too. Played from the base course to the curing, 4754 s, vehicles in things 0 (join24/road-from-base-cured.txt, road.x.js try:base). The let-down from the deck is proven by its test only.
- BUG-808 js/roadworks.js, js/earthworks.js: the step says what is tipped. The words seen in play; the heap in no picture.
## NO FAULT
- BUG-813 (low-loader "in the railway"): false alarm of mine. The rig was set down by hand, the checker kept a wrong shape of it; measured anew nothing touches. Why the shape was wrong is not known.
- The whole-farm save that "differs: stock" now and then: bought hay goes onto the stack as he looks for feed (5000 + 12 -> 0 + 5012). 21 loads on round 19, once; 6 on live, never. scripts/live-old-save.cjs counts both together now and names what differs. That the one load was this is likely, not shown.
## TOOLS here (join24/)
grown.sh <scratch> <share lists>; road.x.js (try:road whole, try:base from the base course; PROG=<file> writes as it goes, that needs the line with PROG in SCRATCH/t4/all-jobs.cjs, not in the repository); pave.x.js (from the paving); calf, cow, boat, boat2 .x.js; played with join23/xj.sh. Never pause a play (SIGSTOP broke one). A container restart kills plays.

# Update 4 join #23 (2026-12-31), branch trial/update4c. No PR, no AI lines. HANDED OVER to #24 (context full), nothing of mine is running
TESTED SHA c9f8b821ed6a2dda02da7267ed2c497a6a201153 (round 17). After it in the game code only BUG-792 (78c3144b2f2cd2e5da1a493cbe93ff9ab8c2af71: js/farmland.js, played, its own tests 9 of 9, the affected ones NOT run). LIVE = main code dd79b23dd
## NEXT, in this order (coordinator)
1. ROUND 18, both in one, when Hands READY 15 (fix/hands-mind21: glass studio and Haas doors) is NAMED: fix/watch2 ef820802cd902ea690cce8453dc05da6d28f6163 (tested code 6fbb17ba3a2b9ea406bf9effa205212df9e38cc2; it contains fix/watch 35932af84) and READY 15. Base for affected-tests: c9f8b821ed6a2dda02da7267ed2c497a6a201153. BUG-792 goes through it too. In the saves check "differs: stock" now and then on the save with the whole farm is hay he has begun to fetch (5000 + 12), no loss.
2. Until then the GROWN LIST (final/grown.txt, 282 entries; what it leaves out and why stands at its top): 70 played, 212 left. Order agreed: the rest of the farm, then garage and road, then the tows, then the rest. What is red on ours gets one play on live beside it (live has no counts for the farm ones).
   Go on: copy join23/grown-results.json to SCRATCH/final9/jobs-grown-new/results.json, the build to SCRATCH/b/new, live's to SCRATCH/b/live, then STEP=grown WHO=new PAGES=2 GROWN=grown.txt LIST=part1.txt bash final/final.sh 9 SCRATCH (it skips what is played, plays a cut off page again). An own list file there called share-*.txt gives an order. Compare: join23/gcmp.js. About 40 min for 25 entries, two pages.
   Played: 5 on 8c05cdb1, 60 farm entries on c9f8b821, on 78c3144b2 three trips to LA and home (alone, with a job, with a place; 549 to 1242 s), his day on the mixed farm, and "buys the penthouse" (2 s: it is his already in the grown game, so it says nothing; take it out of grown.txt): 0 let through, 0 page errors. False: five wide implements at the farm's gate (disc, drill, sprayer, tedder, rake; on live too).
   farm:his own year (the grain year) was still ploughing after 5818 s: out of time, says NOTHING. To say something it needs a shorter piece (one field), scripts/all-jobs-list.cjs.
3. The final check of all entries: the machine "Early count #1" (fix/early-count, session_014qc4kKAPG6PZkYfTwFy8fJ) plays the ordinary ones on 8c05cdb1 since this afternoon; its cures come through the coordinator. There farm2:SprayOrchard is red because of BUG-792.
4. Not run since ca0a77d4b: the full npm test. Not run at all: the 80 trips, frame times, whole days.
## BUG-785 (the rig springs 2.16 u in height at (-266,-224)) is Watch #1's; not looked at here
## BUG-786 CURED (d44cf4411d7944b5b09cedc071bc65b2ee1633e6), js/lowloader.js, played there and back in one run (join23/rt.x.js, STORE = watch/bug786-before-turn.json, xj.sh)
| | before (47975bf2) | now | live |
|---|---|---|---|
| hall to quarry, excavator on | stands 88.5 and 72.5 s, there at 390 s | stands 5 s, there at 229 s | gives up after 28 s, the excavator stays on the rig |
| quarry to the yard | stands 109.5, 20, 61.5, 64.5 s; let down 107 u off; rig NOT home | no stand over 6 s; let down 39 u off, on its own tracks to its bay; rig home | let down 16 u off, rig NOT home (143 u off) |
Whole round trip now 733 s, 0 touches, 0 let through, 0 page errors.
- Why: from there every long search fails; the short one by the road's points (articOver) finds a way from 16 u further back and came last. It comes first now, from each place behind it.
- Back: an unloading place over 260 u off was taken unlooked at, and with LA no place by the yard's machine row lets the rig in and out again (railway east, runway south). Two known places now (LL_DROP.YARD), and a far one is looked at too (LL_FAR_PLACE).
- Tried and taken back: setting off at once and planning from near the place (6fa4e4e6): it ended without unloading.
- The 26 s of looking for an unloading place before he sets out: cured (ac6ff531), 1 s; round trip 713 s. The frames over 400 ms were the checker's own: alone (scripts/hitches.cjs, three runs) longest 122 ms, live 85.
## ROUND 16 GOOD on 8af3acde (hands-mind19 5356e88c4, fix/watch 94cb86773, BUG-786), base ca0a77d4b: 129 of 129 files, both builds, site-smoke, smoke 176 models 0 page errors, six saves nothing lost, 11 of 11 clear, checker 917c48a7ba
## ROUND 17 GOOD on c9f8b821ed6a2dda02da7267ed2c497a6a201153 (hands-mind20 55c95c641, BUG-789, the 26 s, the grown list), base 8af3acde: 355 of 355 files, both builds, site-smoke, smoke 176 models 0 page errors, six saves nothing lost, 11 of 11 clear, checker 917c48a7ba
Played on it: all seven garage jobs of the heavy wrecker (six true, 615 to 1191 s; engine "running" as live), the pickup's oil change true 833 s (live 770), its engine "running" 1482 s (live 1469), out of the hall after it; 0 let through, 0 page errors
## BUG-792 CURED: the orchard's spraying (apple, cherry) stopped after 155 s, live 523 s true, in the ordinary game and the grown one. Since d6f23a2cd (29 December): the orchard became a wall for whoever plans a way, and an alley begins and ends outside it. js/farmland.js farmPenGrounds: not for the one at work down that alley. Played: apple 513 s (ordinary), cherry 513 s (grown), 0 touches
## BUG-789 CURED at the root (8c05cdb1), js/vehicles.js keloAtVehicle: where a vehicle has just set him down (up to 1.6 u from its door, BUG-684's 0165efee) he is at it, for every step that asks. All seven garage jobs of the heavy wrecker finish (live 4 of 7), played on cc466dc2; on 8c05cdb1 battery alone, true 615 s
## The farm's year in prepare() (fix/watch): 11 farm entries played with it and without it on 8c05cdb1 (build t7), ordinary game: the same to the tenth of a second (field seed, fertilize; FeedCattle, HealthCheck, FeedReview; six rounds, round:farm bigtractor to tractor with drill). The run was stopped by its time limit at the twelfth of 26. NOT played: the other 15 and the grown game, where his own farm plan starts from it
## Final check, shared out (final/split.cjs <machines>, then LIST=share-<i>.txt GROWN=share-grown-<i>.txt WHO=new PAGES=2 bash final.sh <i> <scratchpad>): 614 entries + 125 grown, none twice; pace of seven garage jobs (0.28 s real for one of the clock; ten farm entries: 0.33), two pages at a time: 14.3 h on one machine, 7.2 on two, 4.8 on three. The 80 trips, frame times and whole days come on top, not timed. The grown step's pattern picks exactly its list; the step itself has not been run
## Traps
- Background commands end at their own time limit (30 min unless a longer one is asked for): a count cut there leaves PAGE entries, which read as played. final.sh drops them now, all-jobs.cjs by itself does not.
- "No loss" speaks only for what was played, on which sha: BUG-789 and BUG-792 stood for two days in lists nobody had played.
- join23/bis.sh <sha> <sha>: builds two commits and plays one entry on each, 3 min; the clone needs git fetch --shallow-since=2026-12-28 first.
- A machine put somewhere by script far from where it stood gives touches of things 170 u off: the checker measured it while it was moved. Play from where it stands.
# Update 4 join #22 (2026-12-31), branch trial/update4c. No PR, no AI lines. HANDED OVER to #23 (context full), nothing of mine is running
FULL npm test on ca0a77d4b: 6377 of 6377, 0 failed, 0 skipped, alone, 821 s
## NEXT, in this order (coordinator)
1. BUG-786 (Watch #1, a home day): the loaded low-loader (KX308 to the quarry) stands twice 72 s on the open grass behind the hangar, (-39,-140), "Looking for a way to turn the low-loader", then drives on. On open grass he has the turn within some seconds or plans it while rolling; no long search in one frame (no new freeze); played there and back beside live. A save from just before is on fix/watch. NOTHING of it begun: not read, not played.
2. Round 16: fix/hands-mind19 5356e88c45ff803dd763ec53bc21d959ca490e44 (READY 13, the bike's front wheel; named, NOT joined) and fix/watch when the coordinator names it. Base for affected-tests: ca0a77d4b.
   With fix/watch come two lines in prepare() of scripts/all-jobs-list.cjs (a built farm also starts its year's work: farmStartSeason, farm2StartYear). By Watch #1's own word NOT run: play one farm entry before and after the join. This branch changed the same file (FORKLIFT_NORTH_NAME out of the grown state): keep both.
3. The final check of all 631 entries and the whole days only on the coordinator's word.
LIVE = main code dd79b23dd. Tools: trial-update4c/join22 (replace SCRATCH; copy ALL of scripts/*.cjs and *.js to SCRATCH/t4, then patch.py of join21; NODE_PATH=$(npm root -g))
## Joined, each with its own round: both builds, site-smoke, smoke 176 models 0 page errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear, checker 917c48a7ba
| round | tested | content | affected files |
|---|---|---|---|
| 13 | 8e3e03f01 | smooth-play8 f12d68b87, camera-inside3 3a915b08b, hands-mind18 387275bd2 | 510 of 510 (base 7a78394) |
| 14 | 256cf988f | hands-mind19 7837b68ad | 333 of 333 |
| 15 | ca0a77d4b | camera-inside4 3f23b0bc4, drive-last ab9e0ec53, hands-mind19 2fe5d9c61, and the cures below | 608 of 608 (base 256cf988f) |
## Played on round 13
Helicopter to (250,-110) and home: belt on, up, down, belt off, out, both ways, 0 touches. Evening 17:00 to 0:18: stove 17:51 and 20:57, one fire 21:14, 0 page errors. Takings: screwdrivers, 3D printer, watering can. Skateboard ride.
## Cured here, each with a test
- THE KEPT JOB (Jeremiah's top rule). Standing by a shut way his busy watchdog took the flags away after 45 s and he took up something else, unless the game holds that job by name (js/holds.js): js/agent.js realJob asks wayWaiting() now. Played with his real brain (join22/keep.x.js): waits 5 min, kept; the way opens while he carries a printer, he finishes that, goes back to the kept job 12 s later before anything new, done.
- 12 s for the next job behind the same shut way: played, 18.5 s and 14.3 s; from the far side of the same ring too (js/findaway.js waySame looks at the place as well): it was five minutes more.
- His boat's rest: "off to wade" with a boat of his own is a row; it asks the boat's rest now (js/vehicles.js wadeOpen). The rest of the pastimes is pursuitResting in js/loopguard.js; js/homerest.js is about drawing.
- BUG-780, the airplane on its trailer over the pass. With LA unlocked live never got it into the north yard, in the grown and in the ordinary game. What stopped it, one after the other: his snowmobile put down in the haul road's mouth (js/scriptmoves.js smMakeWay: beside the roads now); the last bend round the west end of the machine row (js/planehaul.js planeRoad: through the gap Pass Road comes down to, round behind the row, home the same way, and parking a little further out); still in the pickup he could not drive the grader off the lane (out first); the lane is looked at again before he pulls out; what he drives off it keeps clear of that gap; at the ramp's foot he cut the corner and stood (round it now). Played whole in one run in the grown game on ca0a77d4b: there true, home true, 2654 s, 0 let through; the way home alone in the ordinary game too: true. He brushes the trailer and what stands by it for 0.5 to 1 s at a time (7 to 12 cm), as in the Workshop's yard before; not cured
## Looked into, no fault of ours
- "He in something" while watering: the rim of the carrot bed at (-10.7,3.4), not the storehouse. Live walks the same line, 0.32 from the rim: 5 cm of his shin, ours 7 cm of his thigh, as his step falls.
## Not done
The final check, the whole days, frame times (only on the coordinator's word). Next rounds as he names them; BUG-783 is Driving's.
## Traps
- all-jobs.cjs empties runAutonomousLifeTick: what his own mind does next is played with play-check.cjs --do.
- A shortcut for the airplane on its trailer needs tripStateNow().loads[trailer] = airplane, or it stands in its own way.
- git worktrees have each their own FETCH_HEAD: merge by commit id.

# Update 4 join #21 (2026-12-31), branch trial/update4c. No PR, no AI lines
TESTED CODE 7a78394 (after it only notes, scenes). LIVE = main code dd79b23dd. Tools: trial-update4c/join21 (replace SCRATCH; tools run from a copy of scripts/ in SCRATCH/t4 made by patch.py, builds in SCRATCH/b/<name>)
## Joined, each with its own round: both builds, site-smoke, smoke 175 models 0 page errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear, checker 917c48a7ba
| round | tested | content | affected files |
|---|---|---|---|
| 10 | f186c5c48 | hands-mind17 5a6b4f9dc (holds 16), camera-inside d250d0750, the helicopter's trips | 377 of 377 (base 9b8457dc0) |
| 11 | bb4bc0a1c | hands-mind17 4de455505, smooth-play7 f8af99728, camera-inside2 46464f1b1, la-days7 e3cd428f2 | 225: one red, a script without a level check, mended, green when run again |
| 12 | 7a78394 | smooth-play7 f58d92783 (BUG-778), hands-mind17 3ea8ed42e | 190 of 190 (base bb4bc0a1c) |
MEASURED on 7a78394, alone: mowing on Low ours 7.59 and 7.11 ms a frame, live 8.00 and 7.59, job 526, 522 against 521, 513 s. Harvest in honest time (harv.sh, routes.cjs with clock-honest), one play each: stands 5 s at the start (live 1 s), at the crop 2 s after live, whole job 955 s, live 1042 s.
LA day seed 42 on bb4bc0a1c, 7:00 to 2:58, no pictures: 60 visits, back within the hour 0, 0 let through, 0 page errors (join21/day42-sum.txt).
js/matrixfast.js in round 11: both watches kept, the file is smooth-play's own to the letter.
## 1. The tows: NO LOSS (join21/tows.txt)
LA unlocked, 28 entries on both: live finishes 4 (pickup on the wheel-lift: haul road, beside East Road, farm lane, new tyres), ours those 4, pickup and snowmobile on the chain, grain truck on the wheel-lift; from beside East Road also the dump truck and the excavator (low-loader). LA locked: live finishes 5 pickups, ours the same 5.
The old place, 100,-22, is on no road and faces the railway: the entries stand on the haul road now (65.3,-14, north). What neither build finishes (BUG-777, after update 4) is out of the list, the reason above it in scripts/all-jobs-list.cjs. List now 206, 139, 139, 133.
A failed tow does no harm: mixer on the haul road, then his day, 2900 s: live leaves it and goes on, ours tows it in at the first try (the no of the list came with its full yard).
## 3. A grown game: node scripts/all-jobs.cjs --grown 1 --la 1 (prepare in all-jobs-list.cjs): farm whole, 6 animals, fields, all machines (32 vehicles), quarry open, circuit board line, penthouse; asked of the game's own state: right. The entries it matters to: final/grown.txt, 125
PLAYING on both (grown.sh live gr-live, grown.sh r14 gr-new); what is there stands in join21/grown-live.txt and grown-new.txt, compared by cmp.py (LOSS, slower, touches, let through).
Found: in the grown game the self-built airplane towed on its trailer is stopped at the start of the haul road, (70,-1), on BOTH builds (in the ordinary game live finishes it): no loss; what stands there was not looked into.
## 4. The helicopter's trips: done (js/trips.js: looked at round the place itself; js/vehicles.js airLandingClear first; test trip-heli-landing). Live had the same old ground, so it flew nowhere past x 86. Played to (250,-110): down 0.1 u off, home 0.2 u off, 0 touches, pictures looked at
## 5. Played after the cures
Jacket tried on, kept once, hung back once: right, palms 0 to 2.5 cm off. Campfire, beach fire to the end: true, no pictures taken. Plasma: kerf glows, sparks fall under the plate, nothing to be seen from above. Shut way (ring of parked machines, shut.x.js): he waits outside it, never through, gives up after 5 min, does the next job outside at once; the 12 s for the next job behind the SAME way is NOT proven (needs a kept job of the game's own): left for the watched days. Train with Follow, Inside, Eyes there and home: right; save made in Eyes opens in Follow. The evening's rests (fire, stove once): NOT played.
## NEXT
0. #21 stays on only to finish the grown game on both builds (it needs only waiting) and reports it.
1. Round 13, base 7a78394, named by the coordinator: fix/smooth-play8 a44fe9e63530d6bcc3b896b51541bf311d47770d, fix/camera-inside3 3a915b08b52c3f628fa075b5b859196bcf59a84b, and hands READY 10 when named. NOT fix/hands-mind18 3e86eac95 (his chest in the 3D printer's box). Nothing of it is joined yet. In it play one helicopter trip: belt in, rotor, flight, belt out, out.
2. Every LOSS of the grown game cured. 3. The evening with fire and stove (join19/x/eve.x.js, play20.sh): not played.
4. Frame times on HIGH are Smooth play #9's (coordinator). 5. The full npm test, the final check, the whole days only on the coordinator's word.
## Traps
- NEVER freeze a running browser (kill -STOP): when it goes on its page is closed. hold.sh lets the long runs finish their entry and wait.
- A pen of plain meshes is no shut way to him, parked machines are. Scenes from hands-mind need --hands 1 --looks 1 --grips 1 --tools 1.
- In a booth in LA: CLIP=1.35 cuts the wall away before the lens.

# Update 4 join #20 (2026-12-31), branch trial/update4c. No PR, no AI lines. HANDED OVER to #21 (context full), nothing of mine is running
TESTED SHA 9b8457dc0 (after it only this handoff, scripts, the final check's list). LIVE = main code dd79b23dd (28719d5c6 has the same js/, assets/, scripts/).
## Joined, each with its own round: both builds, site-smoke, smoke 175 models 0 page errors, live's six saves nothing lost, 11 of 11 clear
| round | tested | content | affected files |
|---|---|---|---|
| 8 | d520c6750 | camera-out8 b1d2465de | 93 of 93 |
| 9 | 9b8457dc0 | hands-mind15 c60036c9c, BUG-775, BUG-774 | 455 of 455 |
## Cured here, each with a test
- BUG-775, A LOSS AGAINST LIVE: with LA unlocked no wheel-lift tow of the heavy wrecker came in; the truck stood against the rail bridge's abutment over Pass Road (69.6, -86). js/driving.js drvReach (BUG-673) planned with 18 u at most and cut both ends: with the arm out (21 u) the nose was planned 1.6 u short. The tail is cut now, never the nose; and on the wheel-lift the truck is planned as long as it is with the arm folded (js/maintenance.js maintLiftHold.size), else there was no way in behind the hall and the load was left in the lane beside the train. Pickup from (100,-22), LA unlocked: live true 208 s, ours true 229 s, same place (107,-158.8), 0 touches. LA locked: live 175 s, ours 183 s. Both played once more on 9b8457dc0: the same, 0 touches. "Backs off and takes a new line when held" is NOT built: it was not needed for this one.
- BUG-774: the helicopter could never practise from its pad (x 205): js/vehicles.js airLandingClear looks in today's whole valley (level, dry, no tree, road, rails, runway, field, vehicle, animal within the rotor and the 4.2 u it may come down short). Played on two seeds: 60 u out, landed, home, true, 120 s, 0 touches; pictures of seed 7 looked at: clear of the trees.
- The snowmobile's practice, A LOSS AGAINST LIVE found by its new entry: its 60 u round ended on the strip by the shore, where it could not turn, and it stood there for good. Now from 42 u on and only where it has room to turn (js/skills.js practiceWaypoint): true on seeds 7 and 11.
- WORLD_MAX_X elsewhere: read, not changed. Landings of any other flight (js/vehicles.js vehicleDestination) go past the old edge now too where airLandingClear says so. The helicopter's own trip (js/trips.js, tripGridSteps) still looks for its landing on the old ground only. Balloon: flyBalloon has its own way, not touched, not played by me.
## THE FINAL CHECK'S LIST: 631 entries (was 553), parts 1 to 4 = 210, 143, 141, 137
New 78: 30 tows (tow:..., from the game's own vehicles: wheel-lift, chain, each machine that can pull, low-loader on its winch cable and on its own power, two places, two with the repair), 7 hobbies, 7 paint media, 17 skills, two orders, parts carried to the shop, the scooter to its dock, the penthouse bought, the airplane over the pass on its trailer and home, two of his own; and 12 that were in all-jobs-list.cjs but in no part (no:..., machine to the end:..., takeItEasy, tradeCounterVisit). Found with join20/uncov.cjs <repo> (async functions no entry reaches) and the tables WAY_BEGIN, HOBBY_STYLES, PAINT_MEDIA. LA itself has no towing in js/la*.js.
final.sh plays everything with LA UNLOCKED (--la 1), but the farm only where an entry has prep 'farm': the valley's jobs are NOT played beside a grown farm. Not done.
## Tows with LA unlocked, live beside ours (31ea3ee56): join20/tows-la-unlocked.txt
Not whole: the runs were stopped for the gates. So far live finishes 1 of those it played (the pickup on the wheel-lift). Ours finishes that one, the dump truck on the wheel-lift and the excavator on the winch cable. NO entry yet that live finishes and ours does not. Neither finishes: chain dump truck, chain pickup.
## NEXT
1. The tows: go on on 9b8457dc0 (command below), then all of them once more with LA LOCKED (without --la 1), live first. Then the other new entries (^(hobby|paint|skill|order|parts|scooter|haul:airplane|la trip:buys|own:(plantCare|tradeC))) on both. Only the helicopter and the snowmobile are played of them: whether the other entries themselves are written right is NOT proven.
   node scripts/all-jobs.cjs --site <build> --la 1 --touch 1 --jobs 1 --group 1 --cap2 4000 --known <file per build> --out <dir> --only '^tow:'   (about 90 s each on live, the low-loader 5 min and more; it goes on where it stopped)
2. fix/la-days7 when the coordinator names its sha.
3. Points 3 and 4 of the order, NOTHING of it begun: play and look at the evening's rests (fire, stove once), the next job behind the same shut way, the jacket in the fitting room, the plasma table's sparks from over the bed; frame times on HIGH beside live (yard, farm, workshop inside, LA's street), both orders, alone.
4. A grown farm for the valley's entries, or a list of those it matters to: the coordinator asked.
5. The full npm test, the final check, the whole days only on the coordinator's word.
NOT for update 4: fix/la-surfaces*, fix/la-station*, fix/la-studio2, fix/la-penthouse*, fix/la-helicopter*, fix/la-motors, fix/la-people2, fix/farm-implements.
## Traps
- A vehicle set down by a script needs updateMatrixWorld(true) at once, or the checker measures a torn shape: 4 s of "touches" with a roof 70 u off.
- XJ=<file.x.js> plays your own pieces beside the list (join20/*.x.js); without --trace 1 the answer is cut at 900 letters.
- Practice places are thrown by dice: play two seeds.

# Update 4 join #19 (2026-12-31), branch trial/update4c. No PR, no AI lines. HANDED OVER to #20 (context full), nothing of mine is running
TESTED SHA f3cfbf859 (after it only this handoff, scripts, notes). LIVE = main dd79b23dd. FULL npm test on 0a9eb1b47: 6248 of 6248, alone, 1025 s.
## FIRST, round 8
1. fix/camera-out8 b1d2465de67a1aa0ee03392cb4be3f809c928bc6 (coordinator: no conflict with 0a9eb1b47). It cures A LOSS AGAINST LIVE that is on the trial: the heavy wrecker's wheel-lift tow ends "tow-failed" (the arm's own box in js/machinepark.js); live 178 s, with it 185 s. Play that tow beside live.
2. Then fix/la-days7 when the coordinator names its sha.
3. THE FINAL CHECK'S LIST (553 entries, .claude/handoffs/trial-update4c/final) MUST HOLD EVERY WAY OF TOWING: chain, wheel-lift, low-loader, cable, each finished in live, so that a loss like this is seen. I looked: IT DOES NOT. Of its 553 only haul:paver and haul:paver far (low-loader) move a broken machine; no chain, no wheel-lift, no cable: those entries have to be written (scripts/all-jobs-list.cjs) and run on live first.
4. The full npm test, the final check and the whole days only on the coordinator's word.
NOT for update 4: fix/la-surfaces*, fix/la-station, fix/la-studio2, fix/la-penthouse, fix/la-helicopter*, fix/la-motors; fix/la-people after 08e9156c4.
## Joined, each with its own round: both builds, site-smoke, smoke 0 page errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear
| round | tested | content | affected files |
|---|---|---|---|
| 1 | 6b0358d09 | daily-life3 4c3d49faa, driving-last6 76d330553, hands-mind11 121e34ebc | 682 of 682 |
| 2 | 39580f736 | la-days4 c63275b0a, smooth-play6 a0c6d6765 | 539 of 539 |
| 3 | 5a79d7a34 | la-people 08e9156c4, chat in LA | 121 of 121 |
| 4 | 50a6c5b76 | camera-out7 8099b4948, hands-mind12 9f2b04566 | 165 of 165 |
| 5 | 220840307 | hands-mind13 c1e978be0, camera-out8 a35945f9b, daily-life3 fb6b839cd, smooth-play7 3c4bd69af, la-days6 74ae91c2c, opening hours, BUG-771 | 304 of 304 |
| 6 | 48ebd8b14 | BUG-771 part 2, camera at the studio's wall, the evening's rests | 154 of 154 |
| - | 0a9eb1b47 | la-rest-pairs, affected-tests picks what reads all of scripts/, desktop/, tools/, tests/ | full: 6248 of 6248 |
| 7 | f3cfbf859 | smooth-play7 821ea62bc, hands-mind14 0085019fc | 219 of 219 |
## Mine, each with a test
- Chat in LA (js/lalife.js LA_ASK_THINGS, laAskHere; js/conversation.js chatLaAsk): in LA or on the train there a sentence means LA. Closed places: one table of hours, js/lafronts.js laHours (rooms, and casting, offices, Pacific Motors 5:00 to 21:30); before it opens he says when and goes then; his own choice goes by it too. The surf shop opens at 7.
- BUG-771 (live has it): at the corner of the farm's fence, (321, -5.7), he stood from 10:02 to 10:56 for every job. What his walks are planned round lacked the farm's fence and the shut gate, the pastures' rails, the plants' 155 u of barriers, the stockpile: js/farm2view.js farm2FenceAll, farm2FenceElse (on foot only). On foot outside the fence he is in the valley (js/farmland.js farmPathRegion).
- scripts/planner-knows.cjs <site> [out.json], FULL=1 | BARE=1 | LA=1: everything solid and longer than he sees at once that his planner does not have; exit 1 for a new one; ALLOWED with reasons in planner-knows-lib.js. Run it when anything long is built. BARE was never run by me.
- A job behind the same shut way is let go after 12 s, the first stays kept (js/findaway.js waySame). Unit test only, NOT played.
- The lens left out every mesh over 60 u: LA's tall joined ones count now (js/explore.js exploreArmLong).
- Cooking, fire, friend, music, pet: three hours' rest whoever picks them (js/wishfeatures.js WISH_RESTS). NOT played after the cure.
- Fitting room: the jacket on him at once (js/lashops.js). NOT filmed after the cure.
## Played, pictures looked at (scripts and scenes in trial-update4c/join19, replace SCRATCH)
LA day seed 23 on 50a6c5b76 whole: 3 penthouse visits, 94 things begun, 0 let through. Chat: surf, swim, Sunset Threads, pretzel, go home right. Six walks round the farm's fence, eleven at barriers, rails, orchard: all there but one, which his own day broke off and which was right when played again. Rain in LA, garment hung back, farmhouse meal, fence post, evening 17:00 to 0:11.
Round 7, on f3cfbf859: the bicycle stand's weld: fine orange sparks at the seam, the MIG gun in both gloves, right (the job itself ran past my limit of 300 s, let through 0). The plasma table: job done, let through 0, but in my pictures he stands at the end of the bed and the torch is out of view: THE SPARKS THERE ARE NOT SEEN YET (take a picture from over the bed while the card says "Cutting a steel bracket").
## Frame times, alone
f3cfbf859 on LOW, noon, both orders, 200 frames, 2 copies each; mean of a frame against the other build (full lines in join19/fr):
| place | against live | against d5282188a |
|---|---|---|
| yard | 12 to 13 % faster | 0 to 3 % slower |
| farm (play_farm) | 11 to 14 % faster | 6 to 7 % faster |
| workshop inside | between 2 % faster and 8 % slower, scatter up to 9 % | between 9 % faster and 1 % slower, scatter up to 10 %: no loss shown, none ruled out |
| drive | 20 to 30 % slower, 1090 draws against 337 | about the same |
THE DRIVE IS NOT DECIDED: the two builds are not at the same spot at the same frame (up to 9 u apart with other areas before it, 19 u alone: ours was still by the start when live's had pulled out), so they look at different things. Alone, 600 frames: 2 % faster, 245 draws against 255. NEXT: measure it with him put on the same spot in both (as the rail does for by_<building>), and find out why ours sets off later.
NOT MEASURED: HIGH, all of it (frames19.sh has the lines); LA's street, where the lens now asks the long walls too (js/explore.js exploreArmLong).
## Open
- "Sitting by the campfire": he stands bent beside the log seat (js/pastimes.js sitByCampfire); same code in live. Hands.
- Leaving the farmhouse the card still says "Pulling his rubber boots on" outside (392 s of the meal play).
## Traps
- A wait loop with pgrep -f finds its own command line: use the pid. A stopped xargs leaves its children running.
- `git checkout --ours GEMINI.md` at every join; js/chunks.js the trial's side. A Stop hook asks for another author: never.
- Never edit the main working copy while a round runs (tests read it): git worktree, then merge --ff-only.

# Update 4 join #18 (2026-12-30), branch trial/update4c. No PR, no AI lines. HANDED OVER to #19 (context full), nothing of mine is running
TESTED SHA d5282188a (after it only notes and scripts). Before it 95e7dd8d5, fa9f3d0fb, d75444d57, e5887a161, 2bd6bef39. LIVE = main dd79b23dd.
## Joined, each with its own round: both builds, smoke 174 models 0 errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear
| branch | tested | affected files (base the one before) |
|---|---|---|
| fix/hands-mind10 fce4b214 | 2bd6bef39 | 271; two sandboxes lacked keloPalmOff, cured, green |
| fix/daily-life2 ca5edf551 | e5887a161 | 552; hands-cards.json lacked four names of the visit list (red on d54389262 already), cured, green |
| fix/hands-mind10 2e7a8a009 (js/chunks.js: the trial's side whole) + BUG-761 | d75444d57 | 188 of 188 |
| fix/driving-last5 2ca2cb4f + fix/smooth-play5 6df33fb6e | fa9f3d0fb | 171 of 171 |
| fix/la-days4 b5fab0d + fix/hands-mind11 6badbfe5 | 95e7dd8d5 | 231 of 231 |
| the pretzel's bench (debf220b5) | d5282188a | 39 of 39 |
Checker mark 917c48a7ba in all six (cat scripts/solid-page.js solid-page-out.js solid-check.cjs | sha1sum).
## BUG-761, the lens did not know what stood before it: cured (js/explore.js exploreArmParts, test explore-arm-kept)
Since fix/camera-out6 (6f1653ca4) a machine whose model was still loading was written down empty and never looked at again. Glass studio, whole job, head hidden: live 2.9 s, hm10 27.9, now 5.8.
Table live / ours in nine places (table.sh, table.py, job-*.x.js, glass.sh; on d75444d57): better or the same but for three, given to a camera machine: the annealer's lid in "Opening the lip with the jacks" 2 s; the studio gate's pillar on the way from Costume & Make-up to the pier 0.9 s and a cut of 3.2 u; the pickup setting off to the garage 0.3 s at 30 u/s. Kitchen on live never measured: the check's own screenshot timed out twice. Fourth on the camera list: the lift's beam over his head in the oil change.
## The pretzel (from la-days4): cured
He was to eat where a bench stands: "the way is shut", off with the pretzel in hand, again and again. js/lacoast.js laPierRail, test in lacoast-plan. origin/fix/la-days4 still had the old line: its next READY must sit on this.
## Played, once each, pictures looked at unless said, 0 page errors, let through 0
On 2bd6bef39: woodturning true 412 s, shopsaber 922, glass studio 726. Forklift: one hand open beside the levers, live too (BUG-760, Hands #15).
On e5887a161: LA 7:00 to 9:30; evening of seed 7 from 17:00 beside live's (days/evening-*.txt): free 91 min, live 39; sofa again and again (BUG-762, Daily life #6). In it at 2385 s, (-210.8,-70), a flat dark green thing over his head (a tree's crown?): not looked into.
On fa9f3d0fb: low-loader with LA to (100,-22) and HOME true, 98 and 182 s (pictures on 95e7dd8d5: right); costume to station by Kuber true, 0.0 u (numbers only).
On 95e7dd8d5 (play4.sh): LA 7:00 to 9:07, knots at 17:50 (largest 3), Tower B's lift, weld, birdhouse, can, oil change: right. On the pretzel's build (pzrun.sh): pretzel and lemonade eaten up.
## LA's speed against live (latime.sh, tab5.py), DOY 180, both orders, one run each, minus = ours quicker
| place, % | Low noon | Low night | High noon | High night |
|---|---|---|---|---|
| street | -16.1 | -14.6 | -8.6 | -11.9 |
| beach | -10.1 | -7.4 | -8.5 | -8.6 |
| station | -20.1 | -17.0 | -20.2 | -18.9 |
| lot | -15.5 | -11.6 | -17.4 | -13.8 |
| spot | -14.5 | -12.9 | -17.5 | -15.9 |
No place slower; 0 page errors. All runs: latime.txt beside this file's tools.
(spot: a lens standing in the surf shop, he is not in it. lot: he is up to 5.7 u apart in the two builds.) NOT measured: lotafter, Balanced, home.
## NEXT, the coordinator names them
1. In ONE round, base d5282188a (the coordinator, 21:23 UTC; NOT begun): fix/daily-life3 4c3d49fa, fix/driving-last6 76d3305, fix/hands-mind11 121e34ebc, exactly these; it found only GEMINI.md in conflict (ours). Live's six saves were not run on them.
   Plays: seed 7's evening from 17:00 with pictures (play2.sh, its first line): a full evening, not one book after the other? The pickup home from a trip, q:fetch a, farm day seed 23 (scenes in .claude/handoffs/driving-last6/). The forklift's hands.
   Frame times at home, Low and High, against d5282188a (build it to b/pz2): workshop inside, yard, one drive.
2. What the camera machine cures of the four above; then table.sh again, it goes into the final check.
3. One close look at "Old filters into their drum" (oil change): Hands #15 counts 8 cm at most on 6badbfe5; I did not look closely.
4. smooth-play5's rest: things coming into the picture looked at only in pictures 10 s apart; window.KELO_LA_REST_OFF not compared.
5. Only on the coordinator's word: npm test in full (last on a7a4090) and the final check of 553 entries.
NOT for update 4: fix/la-surfaces*, fix/la-station, fix/la-studio2, fix/la-penthouse, fix/la-helicopter.
## Traps
- cp the scripts to a folder of yours, sed SCRATCH to it; mkdir b t4 runs; live's build goes to b/live, its sha into b/live.sha.
- git fetch --unshallow first, or a merge has the wrong base. affected-tests does not pick a test whose list (a json) misses a new name in js/.
- xargs lists of plays: two at a time; play-check --watch "<js>" tells what the page thinks at a given second.

# Update 4 join #17 (2026-12-30), branch trial/update4c. No PR, no AI lines. HANDED OVER to #18 (context full), nothing of mine is running
TESTED SHA d54389262 (after it only notes and scripts). Before it 954b64e5e, ba08cdd27, a37c722ec, 67dd6af09, 555a917b4. LIVE = main dd79b23dd (main's tip has notes after it, not merged).
## Joined, each with its own round: both builds, smoke 174 models 0 errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear; checker still 917c48a7ba
| branch | merge | affected files (base the one before) |
|---|---|---|
| fix/hands-mind8 b35a25831 | 555a917b4 | 267 of 267 |
| BUG-752 first cure + fix/workshop-view 89441b4eb | a5eddb284, 1e57461ec, 67dd6af09 | 132 of 132 |
| fix/camera-out6 976e9534e | a37c722ec | 128 of 128 |
| fix/la-days2 b57c6b23 (js/kelo-handoff.js by hand: K.on and keloKeepSettle both) | ba08cdd27 | 137 of 137 |
| fix/driving-last4 51426159 | 954b64e5e | 305 of 305 |
| fix/la-days3 931f2b35a | d54389262 | 179 of 179 |
A new thing with gloves, or any machine, needs its line in SV_ABOUT (js/visitlist.js), else tests/visit-list.test.js is red.
## BUG-752, LA's speed: now Smooth play #6's (fix/smooth-play5)
Lens and command: `DOY=180 HOUR=12 node scripts/perf-same.cjs <live> <new> fast lot,lotafter 200 2` and the other way round. lot: his rehearsal in the street set by ONE fixed lens (the game's own camera stands elsewhere in live: a comparison with it is void); lotafter: the shoot played to its end, then the lens of `street`. Areas `backlot,street` in one call: the shoot goes on under `street`.
Low, noon, ours against live, both orders: lot +6.5 / +4.6 %, after the cure +2.9 / +2.9; lotafter before the cure +2.9 / +4.9, after it NOT measured. On 954b64e5e: street +2.8 / +1.5, beach +5.4 / +2.4 (354 draws against 328, 1078k triangles against 939k), play_la 7.2 / 6.2 FASTER.
Cured: js/lacrowd.js laCrowdOff (who stands out of the picture is moved every sixth frame, at once when the lens comes back), js/lastudio.js laPersonLooks (P.now).
Left at the lot: solid.js 0.03 -> 0.22 ms while he walks in the set, one peak of 9 to 17 ms (I think a tree made for a set's big mesh, not proven); the sets are full models at any distance (DINER 80k, SALOON 55k, THEATRE 54k triangles; the palace in the picture +1.3 %, +/- 1.3); the crew's mixers, looks and holds about 0.4 ms.
Profile of lotafter, live > ours, one copy (whole frame 28.7 > 27.1): twinHolds 0.97 > 1.14, projectObject 4.65 > 4.86, test 1.99 > 2.29, push 0.31 > 0.67, chunks.js:c 0.07 > 0.23, laCrowdTick 0.51 > 0.61, shaderKeysWay 0 > 0.18.
Pages left open to try things: REPL=<folder>, w.sh <name>, time.js: see the head of perf-same.cjs. pkill does not end it (it tidies up and goes on): end.js, or kill -9.
## Played, once each, 0 page errors, let through 0
On ba08cdd27 (plays9.sh <build>): combine 99.6 % whole, balloon 90.4, airplane's trailer behind the pickup 78 (50 s, backing at the gate too; Camera #21 had 94.8), pictures right; train to LA and home, gets off, right; pail and box from 0.8 and 1.3 m in his palms, 0 to 6 cm; cereal ad on Low to its end, hall, door and crew right; a shoot on live's LA save, wallet 1234.5 to 1494.5.
On 954b64e5e (drv.sh <build>; needs driving-last4's files and scripts in SCRATCH/t, x-files as json): do:paveRoad true 1030 s; drain from live's half-done save true, first try, 1823 s; gate to casting and pier observatory to arcade, foot and Kuber, all there; low-loader to (57,-28) in 102 s.
On d54389262: cafe at 22:00 on Low, small lamps, no light without a lamp; bedroom, Workshop floors 1 and 3 at noon on High beside 954b64e5e: the same to the eye (look3.sh, home-rooms.x.js).
## The long stands (point 5), on 954b64e5e, rows in days/stands-7.txt, stands-23.txt (stands.mjs <out dir>); with Daily life #5
Seed 7, 7:00 to 13:00: 28 (21ab287: 53), 51 min, nearly all work, looks and thoughts of 61 s; standing about: the lake 268 s, planters 43, scooter's dock 36, shore 32. Farm seed 23 only to 11:13 (stopped, too slow: about 2.5 s of game a real second while he is in LA): 18, 36 min. No shut way, 0 let through, 0 page errors.
## final.sh
Tried on the first three entries of part 2 with live dd79b23dd as its other side (b/live, b/live.sha): live's three played and counted, all true, checker 917c48a7ba, build named in the table. The new side: played after it, 3 of 3 true, let through 0, the table puts both side by side (each step is a call of its own, a cut one goes on where it stopped).
## NEXT, in this order (the coordinator's)
1. fix/hands-mind10 fce4b214 (holds hands-mind9 4652dec5; never 4652dec5 alone, it loses machine:woodturning). Conflicts GEMINI.md (ours) and js/kelo-handoff.js: the joined file is hands-mind10-join/kelo-handoff.js.txt, copy it over (hands-mind9's side in all three places, and in keloHandoffKeep's `on` la-days3's `&& keloClip.cur.A !== KELO_ACTS.sit`). kelo-hold-grip 4 of 4 on it, nothing else run. Then its round, base d54389262. Play once with all-jobs.cjs: machine:woodturning (true, about 405 s), one router job, machine:glassstudio.
2. fix/daily-life2 ca5edf551 (BUG-749, the forklift's jump, LA home about 19:10). Play: seed 7 from 17:00 till he sleeps, and the first two hours of an LA day. One changed test is right as it is: no helicopter for 40 u, 8 s on foot.
3. fix/driving-last5 2ca2cb4f (js/lowloader.js, js/lalife.js). Play: the low-loader to (100,-22) with LA built, there AND home (before: home false; q:llround of driving-last4/ll.js); LA costume to station by Kuber: he rides and is there in the hall (the scene measures to the street door, 29.4 u off is the scene's fault).
4. fix/smooth-play5 when READY: then LA against live once more, Low and High, both orders: street, beach, the station, lot and lotafter. NOT measured by me: High against live, the station, the night.
5. Only on the coordinator's word: npm test in full (last on a7a4090) and the final check of 553 entries.
NOT for update 4: fix/la-surfaces*, fix/la-station, fix/la-studio2.
## Traps
- Builds: git worktree add of a sha, node_modules linked, npm run build:site there, move _site to SCRATCH/b/<name>, the sha into b/<name>.sha.
- The first round after a merge can be red for two branches that never met: look for a table with a line for every thing.
- play-check's --do already has `wait`; day.sh for both seeds to 13:00 takes 50 min and more: start it last.

# Update 4 join #16 (2026-12-30), branch trial/update4c. No PR, no AI lines. HANDED OVER to #17 (context full), nothing of mine is running
TESTED SHA e8fefca48 (after it only notes, scripts and pictures): 397 of 397 affected files (base d085c8ecd), both builds, smoke 0, live's six saves nothing lost, 0 page errors, 11 of 11 clear. Before it d085c8ecd, cfc8b6c, 21ab287, 63e221a, e2d81eb.
LIVE is main dd79b23dd (BUG-741's cure); main's tip has notes after it. Compare with that one.
## Joined, each a merge of its own; checker still 917c48a7ba. Every round: both builds, smoke 174 models 0 errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear
| branch | merge | affected files (base the one before) |
|---|---|---|
| fix/driving-last2 035d09ef | 2dd86b1 | 93 of 93 |
| fix/la-studio 86f4ac189 with fix/la-sun 92f3a6297 | 41898ac, 7640cea | 34 of 34 |
| fix/smooth-play3 c6e1d1d | e2d81eb | 635 of 635 |
| fix/driving-last3 fc8be8846 | 63e221a | 568 of 568 |
| fix/driving-last3 55ea33f6 with fix/daily-life ae4013e | 0143361, 21ab287 | 606 of 606 |
| fix/camera-out4 77a437d2f | cfc8b6c | 438 of 438 |
| fix/smooth-play4 09cd03ae9 with main dd79b23dd | 1ad6bcc27, d085c8ecd | 458 of 458 |
| fix/la-studio d027969f | e8fefca48 | 397 of 397 |
js/shaderwarm.js in d085c8ecd is put together by hand: the stand-in goes when the picture arrives, the copy unpacked beside the game is what is sent. js/latrain.js in e2d81eb: lamps and the train made in pieces.
## Next, in this order (the coordinator's)
1. Set up as "Set up" under join #12 below (live dd79b23dd to SCRATCH/b/live), builds of d085c8ecd and e8fefca48 to SCRATCH/b.
2. Frame time of la-studio, before (d085c8ecd) and after, Low and High: the lot and the street beside it (areas backlot, street; play_la). NOT measured.
3. fix/hands-mind8 b35a25831, merge of its own, full round. BUG-744 (saw, welding gun, lemons) is known there, cured later on fix/hands-mind9.
4. fix/workshop-view 89441b4eb (BUG-727) last; a small round is enough. Its look waits for Jeremiah.
   GEMINI.md conflicts: the trial's side (git checkout --ours). A merge tried beforehand found no other conflict for 3; 4 is said to touch scripts/perf-same.cjs too: keep both lines there, the wait for laRoofKitLoad / laScrubLoad and laTrip.phase = 'la'.
5. The plays left by #15, NOT played: the cereal ad's shoot on live's save, a take on Low, the hall and the seats of js/lacrowd.js in pictures: plays8.sh <build> (its mornings and yard are done, take those lines out). After la-studio's join, so that they show the new sets.
6. LA's frame time against live once more when fix/la-surfaces joins, before and after it.
7. npm test in full after the last branch: NOT run (last on a7a4090). The final every-job check only on the coordinator's word.
Known red until fix/driving-last4: do:paveRoad and farmland:drain at the first try (BUG-742, 743).
## Frame times (perf-same, both orders, one run each unless said, + = ours slower)
- LA noon, e2d81eb against old live b055e1b: Low street +2.6 +1.8 +0.3 +3.7, beach +3.3 +1.2 +0.7 +1.1; High street +0.5 +1.5, beach -2.9 -0.2. In those runs the game took him for at home in LA (0.22 ms of about 0.4 on Low); perf-same is cured since (0cf97b0), LA NOT measured against live again.
- e2d81eb against a38ed6d: High street +0.2 +2.7 +1.2 -3.1, beach +0.8 +1.2; Low street +0.2 -1.7, beach +1.2 -1.4; farm Low +0.5 +0.3, High -2.8 +0.7; town Low +0.8 +1.9, High +2.1 +1.0.
- e2d81eb against old live: farm Low +3.1 -1.0, High -2.2 -0.7; town Low +0.9 +1.4, High -2.1 -3.7.
- 21ab287 against e2d81eb, his walk: town High -0.2, farm High 0.0 +3.2, town Low +0.9, farm Low +0.5 -4.2. cfc8b6c against 21ab287: LA street High +1.0 0.0, Low +0.9 +3.1; farm High -1.8 +2.8, Low -3.4 -5.8.
- Three browsers of each build on High are too much for the memory (one is killed): COP=2.
## BUG-741, flat blue walls in LA: found here, cured by LA surfaces, proven on d085c8ecd
scripts/la-late.cjs --fail concrete_wall_003_diff: old live and cfc8b6c 84 things black, d085c8ecd 0, also when it fails for good. bug741.cjs (real train, every missing picture with its seconds), early.cjs (la-look.cjs with a slowed processor, SLOW=3, and late files, LATE=ms).
## LA at 9, 13, 17, 22 h (looks.sh; la-hours-1.jpg, -2.jpg: before the sun's cure over after; the blue there is BUG-741)
Nothing burnt white: dots of 225 and more at most 0.8 %, as before (the wheel's lamps). Brighter most at 13 h: boardwalk 81 to 120, cafe 71 to 109, streets 69 to 94 mean. At 22 h the moon throws big hard shadows on the boardwalk. The train was not looked at.
## Played on 21ab287 (mornings.sh, 7:00 to 13:00, once each)
Seed 7: one shut way at the scooter's dock, 6 s (was 222); farm seed 23: none. Both: 0 held, 0 let through, 0 page errors. Long stands 53 and 27, not gone through; vorder 0 of 7 and 0 of 5, the scooter plugged in 4 and 5 times (BUG-749). Parked vehicles after LA with farm.json: all 25 where they stood.
## Tools and traps
- fast.sh <base> <name> in place of round.sh: the builds beside the tests, then smoke and the saves two at a time; result into SCRATCH/round-<name>.txt, then good.sh <name>. 7 to 23 min.
- frames.sh <new> <level> <hour> <areas> <frames> <old>...; levels are fast, balanced, high ("low" is refused; chain7.sh still says low). play_town, play_farm, play_la one a call.
- The clone is shallow: "refusing to merge unrelated histories" means git fetch --unshallow origin, never --allow-unrelated-histories.
- pgrep -f in a waiting loop finds its own line: tail --pid=<pid> -f /dev/null.
- The stop hook asks for another author after every commit: GEMINI.md 294 forbids it.

# Update 4 join #15 (2026-12-30), branch trial/update4c. No PR, no AI lines. HANDED OVER to #16 (context full)
TESTED SHA a38ed6d (after it only notes): 90 of 90 affected files (base b40fe04), both builds, smoke 0, live's six saves nothing lost, 0 page errors, 11 of 11 clear. "The bad morning" is cured in it; one short wait is left, see there. Live = main 1dad8db, game code 3d6f65ad1.
## Joined, each a merge of its own; checker still 917c48a7ba
| branch | merge | affected files (base the one before) |
|---|---|---|
| fix/la-studio 6277442e1 (train light) | 0380d70 | 51 of 51 |
| fix/hands-mind6 a024d973e and fix/update4-proof 223f6bcf | 65293f7, b47de0a | 565 of 565, one round |
| fix/camera-out3 135733e2a (READY 2, holds READY 1) | in 3413172 | 108 of 108 |
| fix/la-studio 62485d055 (sound stage, crew, kitchen) | in b40fe04 | round-st: 34 of 34, all else good too |
Each of the first three rounds: both builds, smoke 174 models 0 errors, live's six saves nothing lost, 0 page errors, 11 of 11 clear.
## THE BAD MORNING: found, cured in d1f1576
Seed 7, 7:00 to 10:00 on Low, answered, on 3413172: from 7:18 he stood at (2.7,-1.2) and every way was "shut" till 10:00 (bad-morning.jpg, the right picture). bis: live and 0380d70 good; 65293f7 (hands-mind6 on it), b47de0a, 3413172 bad.
Cause: js/garage.js garageStepTo took the place of the printer on its bench from the bench's matrix; the bench had just been built (js/printer.js buildPrinterStation3D) and not been drawn, so it lay at 0,0 of the map. He walked there out of the Workshop, 79 u. Cure: the parents' matrices first. tests/step-to-new-bench.test.js, red without.
PROOF on d1f1576: both mornings whole, 7:00 to 10:00: printer set up at (56,-1); seed 23 no shut way; seed 7 one (before: 72 cards); 0 held, 0 vanished, let through 0, 0 page errors.
OPEN, the one left, FIRST THING FOR #16: seed 7, second 3541 (8:58): e-scooter parked and plugged in at its dock, he stands at (21,4) with "the way to the Post Office is shut" for 222 s, then goes on with something else. The Post Office is a few steps off. Cause not looked into; live not played that far (only to second 1200), so whether live has it is not known. Again: morning.sh 5400 7 live <build>.
Also seed 7 now has 29 long stands (over 40 s) in 90 minutes, many are looking and reading; not gone through one by one, not set beside live.
OPEN (Find a way): a walk inside a building let him out through its wall; once boxed in at that spot he never got out in 2.7 h of the day. What encloses it is not identified.
## Played on 3413172 (chain6.sh), once each, let through 0, vehicles 0 s
KX308 fuelled true 312.6 s (he 0.67 s in things); fetch true; 26 balls, 0 slow; both mornings 0 held over 20 s, 0 vanished, 0 page errors; way home 22:00 0 page errors (BUG-717 not seen); Kuber came to the end of its way; tower and forklift to floor 3: some of the sheets looked at, he is in view, no cut to the street.
NOT proven: the parked vehicles after a trip to LA (yardafter.js: only the e-scooter stood in that state; play it with --save .claude/handoffs/fresh-eyes3b/farm.json). Its "laWorld is not defined" is the scene's own (lib.js before LA is loaded), on both builds.
## Next
1. The 222 s by the scooter's dock (above): cause, and does live do it.
2. chain7.sh st p2: la-studio's plays (shoot of the cereal ad on live's save, hall, door, crew, Low beside b47de0a). Look at the pictures, the seats of js/lacrowd.js.
2b. fix/smooth-play3, EXACTLY c6e1d1d: conflict in js/latrain.js, take both changes; live's six saves and the farm's frame time (smooth-play2, in the trial, keeps far chunks from being joined).
3. fix/la-sun, EXACTLY 92f3a6297 (named by the coordinator 06:00 UTC, NOT begun): the sun's aim point stayed at home in LA (js/homeaway.js), live too. Merge, round.sh b40fe04 <name>, home-away and matrix-fast tests in it; LA frame time Low and High beside 3413172 in turns; pictures in LA at 9, 13, 18, 22 o'clock for glare (white signs, train, cafe, boardwalk): report what is too bright, do not tune.
4. smooth-play's four timing scripts (hitches, set-off, grass-late, same-ways): NOT run, nothing may run beside them.
5. npm test in full after the last branch: NOT run (last on a7a4090).
The 85 road entries are Update 4 proof #1's (session_014qc4kGgKWdxaKMzusFjvpM), on 4c919a6; chain4.sh was not started.
Tools new: live15.py (our results.json beside live's count), good.sh, then.sh, chain6.sh, chain7.sh, morning.sh. Set up: scripts of older joins also hold old scratchpad paths: sed them all, not only SCRATCH. A merge can be made in a worktree while a round runs, then --ff-only.

# Update 4 join #14 (2026-12-30), branch trial/update4c. No PR, no AI lines. HANDED OVER to #15 (context full)
TESTED SHA 4c919a6 (after it only notes and scripts). Before it 5dd6485, 7d6bc55, cd44b5b, 989e97b. Live = main d25438f, game code 3d6f65ad1.
## Joined, each a merge of its own; every one: affected tests, both builds, smoke 174 models 0 errors, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear, checker still 917c48a7ba
| branch | merge | affected files (base the one before) |
|---|---|---|
| fix/driving-last b05f916fd | 989e97b | 287 of 287 |
| fix/camera-out2 ca559f11d (js/fadelots.js) | cd44b5b | 118 of 118 |
| fix/smooth-play2 36db7ff46 (js/shaderkeys.js) | 7d6bc55 | 159 of 159 |
| fix/driving-last2 69b5f662a | 5dd6485 | 87 of 87 |
| fix/la-days 4548f5ad2 with fix/daily-life ce3144f | 4c919a6 | 528 of 528 |
Conflicts only in GEMINI.md (both.py theirs GEMINI.md; it can bring back an old "join #12" line, take it out).
## Played
- e2ec3da: find-a-way's ten as on a7a4090, let out 0; KX308, west grader, wrecker, low-loader true.
- 989e97b: truck before the sleeping dog 138 s, mixer before the standing dog 181 s, before his robot friend 184 s: true, vehicles 0 s (SAVE=.claude/handoffs/fresh-eyes3b/farm.json; the prepared state has no dog).
- cd44b5b: mixer's practice 3 of 3; lane true 1249 s; big tractor, plough, round baler out and home 394, 542, 410 s; sell a calf, ship, receive cattle, move herd in true (hauler 0.16 s against its own cow, Driving knows); six pockets as designed; LET THROUGH 0. 25 vehicles, bad seconds in / out 5.2 / 7.5 (Camera #15 4.8 / 7.4, live 16.1 / 7.0). Kuber ride there, head hidden 3.3 of 300 s.
- 7d6bc55, pictures: shader keys on against off 0 pixels in town and farm (day, night, High, Low) and in 13 of 16 LA views, the other three move as much with it off (5 steps of 255 at most). LA street, coaster, cafe beside cd44b5b looked at: the same. Tables of LA fade as one and come back whole (lots.cjs; in 4 of 12 the fading did not show).
- 4c919a6: (chain5.sh, one play each, seed 7, High; the morning Low; let through 0 in all). Coaster ridden, pictures looked at: he sits in the car, gets off, walks on. Coffee at the hatch, drunk at a table, looked at. By his own wish on foot to the wheel (317 m), the arcade, the beach; by Kuber to the end of the pier: came each time. Way home 22:00 over the footbridge and by train: home at 22:10, one page error, BUG-717 (twinBatchHolds, Camera #16's), nowhere else; the train's lamps not judged. Home morning 7:00 to 8:59 unanswered: 0 page errors, no pastime twice within 3 h, standing free 13 min of 60 played, longest 407 s by the lake; $0, so from 8:50 to LA. The jumps the script counts are the scenes' own setting down, the change between valley and LA, and three small ones of 0.6 to 1.7 u, the coaster's and just after that change.
## Next, for join #15
0. Set up as "Set up" under join #12 below. New here: run77.sh with driving-last/ (its scenes in SCRATCH/t), res14.py (table of results.json), chain4.sh, chain5.sh, stopchain.sh, lots.cjs.
1. fix/hands-mind6 when named READY: merge, round.sh 4c919a6 <name>.
2. chain4.sh <that build>: west and all round/drive/fuel entries. NONE played on any join of today. A failure at once to the coordinator and to Driving #77 (session_014qc4kKN1kmrgNQ1FY1H65z). Each once, again only when a join touches driving.
3. smooth-play's four timing scripts (hitches, set-off, grass-late, same-ways): NOT run, nothing may run beside them.
4. npm test in full when the last branch is in (last on a7a4090). Frame times are Update 4 proof #1's.
Open, others have it: BUG-717 (twinBatchHolds, the way home from LA at night, Camera #16); LA's worst camera frame 33.6 ms (Camera #16).
## Traps
- `nohup setsid x &`: $! is not its pid. stopchain.sh <script name> stops a chain by its process group. A ps | grep for a script's name in a command that names that script stops the command itself.
- lots.cjs with HOUR=12: the light may still be coming up at the first picture, a false difference then.
- The stop hook asks for another author: GEMINI.md 294 forbids it.

# Update 4 join #13 (2026-12-30), branch trial/update4c. No PR, no AI lines. HANDED OVER to #14 (context full), nothing of mine is running
TESTED SHA e2ec3da (after it only notes). Live = main f1bd9b19d, game code 3d6f65ad1.
## Joined, each a merge of its own
fix/smooth-play 15164b200 (a7a4090); fix/camera-out 0aa15683a (9398223), fix/hands-mind5 33c9c6a0b (9a5e129), fix/la-days 949307299 (824ed4e), scripts 496a6366b (7c4eeeb), fix/daily-life b82b44572 (5d8a4a8); fix/camera-out 875ef4650 (66e0cba).
Of smooth-play's scripts: its clock is in scripts/clock-honest.cjs (made out of solid-check.cjs' text, throws when that changes), hitches, set-off, grass-late, same-ways use it: NOT run since. js/postoffice.js pickUpMail holds both hands-mind5 and daily-life.
Checker still 917c48a7ba, and it HAS c303b810d in it (the combine's spout as it lies), live's counts too: no second count.
## Tested
- a7a4090: full npm test 5812 of 5812 (1039 s), both builds, smoke 0, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear.
- 5d8a4a8: 617 of 617 affected files (base f4a9931), the same others.
- 3d84f17 (camera 875ef4650, BUG-712, packing shed): 98 of 98 affected files (base 5d8a4a8), the same others.
- e2ec3da (the letter, below): 66 of 66 affected files (base 3d84f17), both builds, smoke 0, live's six saves nothing lost, 0 page errors, 11 of 11 clear.
- The full npm test ran on a7a4090 only: due once more when the last branch is in.
## Played
- a7a4090 (plays.sh, faw10.sh): lane true 1339 s (live 1832); west.json 4 of 4, low-loader too; KX308 there, and round:KX308 out 83 s, home 77 s; six pockets as designed, q:fuelless for the first time; farm rounds 15 of 21 true (disc, drill, sprayer, tedder, rake stay on the farm on purpose; the baler: BUG-712); find-a-way's ten as designed, let out 0. Vehicles touch 0 s, LET THROUGH 0.
- 5d8a4a8 (after.sh, mail10.js): three parcels, one not to be opened; ten at once.
- 66e0cba (rounds.sh): baler true on seeds 7, 11, 23 (home 139, 139, 198 s); bigtractor, plough, spreader, cart, mower, square baler, bale wagon true. The baler belongs to the plays after every join.
- 3d84f17 (last.sh): bale wagon and baler true, no script error; his seat by the lake looked at: he sits on the sand, his hand reaches it.
- e2ec3da: ten parcels true, 312 s, nothing left lying, nothing out of the air; three parcels as before.
## Next, for join #14 (a READY branch the coordinator names goes before all of it: fix/driving-last, hands-mind6, camera-out2, smooth-play2, la-days' second part)
Set up: as "Set up" under join #12 below (live to SCRATCH/b/live, tools to SCRATCH/t4, the .sh here into SCRATCH itself, SCRATCH put right in all of them), build e2ec3da to SCRATCH/b/<name>.
1. On e2ec3da once more, NOT begun: plays.sh <build> <out> (lane, west.json, KX308, farm rounds, six pockets; about 2 h, results in <out>/results.json as they come) and faw10.sh (20 min; it has to stand in a tree whose _site is that build). Daily life and the camera came after the first time. Compare with "Played" above.
2. Where the tractor rounds' extra seconds go: answered, below. Nothing to cure seen.
3. smooth-play's four timing scripts with scripts/clock-honest.cjs (hitches, set-off, grass-late, same-ways): NOT run; do they start and end, one short run each.
4. After every join: round.sh <last tested sha> <name>, then the baler round (rounds.sh). npm test in full when the last branch is in.
## The tractor rounds that take longer than live (traces of rounds.sh, 66e0cba; live's counts)
| round | out, live / ours | home, live / ours | of ours: putting the tool back |
|---|---|---|---|
| plough | 296 / 291 s | 138 / 235 s | 78 s, 166 m, to (443.8,-161.2), and from there back to its bay |
| spreader | 221 / 241 s | 125 / 149 s | 34 s, 44 m |
Live leaves the tool on and parks with it. Ours takes it to its own place first (whole-roads2), then parks alone: that is the most of the difference on the way home, meant so, no standing about (he stands 4 to 5 s of the whole way home, at the gate). The spreader's 20 s on the way out were NOT looked into: live's traces were never taken, only its totals. Cart and baler not split up.
## BUG-712, the round baler not brought home: cured (6fdd949)
Came with whole-roads2 (baler.sh on 4a44fc980 true, on 642befd6c false): js/farmland.js farmYardLeg took every tool to its own place before the tractor's bay. From the gate the planner (js/farmshunt.js farmToolRouteBy, (341.4,-22) to (364.1,-139.6)) finds none, 32000 looks, held in a dead end at (334,-134); the valley's driving goes on without a plan and now and then wedges at (369,-33). Now a big tractor puts its tool back first only where a way is found (farmToolHomeWay), else into its bay with it on; the small one always (hay wagon). bdbg.js logs every drive of the putting back. The planner's own weakness is OPEN (Driving).
## The packing shed: cured (2972cd7)
farmPack.boxes was the lens' rooms and the egg cartons' drawing: with the lens first the shed's update failed in every frame. The rooms are farmPack.rooms now.
## The last letter of his mail: cured (7e50a62)
With a letter in his hand after the mail he did not fetch what he had laid by the table: it lay there for good and a second one came into his hands out of the air (ten parcels, mail10.js). js/jobtools.js jobPocketFor, asked in js/storehouse.js putAwayItems: the letter into his pocket first.
## Not mine any more: Update 4 proof #1 (fix/update4-proof)
Frame times beside live, the half-done save from live (half.js), the trial of final.sh, the 85 road entries. final.sh and count.cjs (from fix/live-count, with let.py for the new build) were NEVER run here.
## Traps
Waiting for another run: tail --pid=<its pid>, never pgrep for a text that stands in the waiting line itself. A worktree (w-sp) with its own _site link lets find-a-way.cjs run on an older build while the tree goes on.

# Update 4 join #12 (2026-12-29), branch trial/update4c. No PR, no AI lines. older
TESTED SHA 642befd6c: 464 of 464 affected files (base 6db4b9451), both builds, smoke 0, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. After it only notes. Before it 4a44fc980 (476 of 476, base bb97ae254), e4b942a2f, adfa68c81 (147), aa25147 (366). Full npm test NOT run, frame times last on 4a44fc980.
Joined by #12, each a merge of its own: fix/fresh-eyes5 ad22ed85c (adfa68c81), the fence BUG-696 (21ac77010), fix/daily-life EXACTLY 5aaa30f (4a44fc980), fix/whole-roads2 7f00e8d2d with the frozen checker (642befd6c).
## Next, for join #13, in this order
Set up: build live (origin/main) to SCRATCH/b/live; mkdir SCRATCH/t4; cp scripts/*.cjs scripts/*.js and trial-update4c/*.{cjs,js,py,sh} into it; bs, gate2, saves2, round, sum, two, ten, tent, bis, chk .sh into SCRATCH itself; put your scratchpad where SCRATCH stands. round.sh <base sha> <name> = affected tests, both builds, smoke, live's six saves, two browsers at most: 12 to 25 min; it ends with NO BUILD when the build failed. two.sh <build> <tag> <script> <pattern> [<pattern>] = own scenes, always into new folders (all-jobs.cjs goes on from an old --out and shows old results as new). bis.sh <sha> <sha> = the lane on two older builds.
1. fix/whole-roads2 is in and tested. Played on it: farmland:lane with --trace 1 true 1240 s (he 1.27 s in things, vehicles 0); west.js (from west.json) grader, bulldozer, wrecker there and home true, 196, 686, 162 s, vehicles 0; the low-loader NOT played, nor the farm rounds, the hay wagon, the pastures.
2. fix/smooth-play at 15164b200 (NOT 8f4d5f8; tip 026d69c only notes), a merge of its own, then round.sh. It brings cab-skins3 1804c3d69, which holds the fence's OLD unfinished commit: ours stays (js/farmfence.js, farm.js, farm2.js, farm2year.js, landscape.js, plants.js, jobtimes.js, metre-jobs.test.js as they are here). Conflicts seen beforehand: GEMINI.md, js/ownside.js (ours plus yardPosts, as in 642befd6c), scripts/all-jobs.cjs, solid-page.js, unlisted.cjs: the checker stays 61ca3f651's, `cat scripts/solid-page.js scripts/solid-page-out.js scripts/solid-check.cjs | sha1sum` begins 917c48a7ba.
3. On the joined build: farmland:lane (BUG-709, with --trace 1, seed 7: that is the play that failed), drive:KX308, the farm rounds (^round:farm), fix-whole-roads/west.json, find-a-way's test and pin.js' pockets; both touch js/scene.js (pathLegSteps and the ways round).
4. npm test in full once. Frame times High, Balanced, Low by day, LA's beach at night (Balanced +2.2, Low +2.6 % beside live is open), and the Workshop by day: on 4a44fc980 two readings each disagreed (High -2.4, +5.7; Low -0.5, +4.6); town no loss (-2.5, -1.5 %).
5. The 85 road entries never played to their end, ours beside live; a fault that is on live too is noted only.
6. The save made on LIVE with half-done work: half.js is written, NOT played: `h:make`, `h:makedrain` with --site b/live, --trace 1 (long results), the `store` out of the result into a file each, then STORE=<file> XJ=t4/half.js --site <ours> --only '^h:(fence|pasture|trellis)$' and h:drain.
7. Coordinator to know: c303b810d (the checker measures the combine with its spout as it lies) is in whole-roads2 but NOT in the frozen checker; live was counted without it, so it stays out.
The trips step of final.sh does not record LET THROUGH; the jobs step does (final/let.py). The frames step ran through once (53 s).
## BUG-709, the lane's grader before the shut gate: cured (6db4b9451)
Cause: after the lane's first stretch it stands at (311.8,-24), between the shut gate and the spot he opens it from (306,-25.5); its way into the yard begins with that spot, 6 u BEHIND it, its nose at the leaf, and the planner finds a way back or none by a hair. No join did it: the same build passed 11 of 11 without --trace and failed with it (g2, g3, g5; whole-roads2 c8ab47493 too), all older builds up to aa25147 passed. A cure: js/farmland.js farmGateBack, straight back by ownSideRoll first. Played: seed 7 with --trace passes (659 s, failed before), seed 1 too; the whole lane true in 1235 s (live 1897), he 1.37 s in things, vehicles 0. Not ten plays.
## The last resort, step 2: WORKS IN PLAY
- q:pocket in last.js was no pocket: the farm's boundary fence (x 640) ran through it, the mixer's door behind it. New: pin.js (q:mixer, q:pickup, q:trailer, q:fuelless, q:wall, q:wallshut), machines end to side on open ground at (600,-60), or before the museum's north wall.
- Causes cured: nose to side with another machine it could not roll away from it (js/ownside.js: another machine counts like any thing it stands against, no nearer); the gap was as wide as he is (wayRoll: WAY_MOVE.ROOM first); the way of his real body was planned anew, and lost, each time the drawn squares round him changed (js/findaway.js wayBodyKeeps, asked in js/scene.js nextPathDirection).
- Played, let through 0 in all: mixer moved 5.6 u, out after 42 s; pickup 0.8 u, 76 s; pickup and wall, 2 u, 23 s; a gap of body width at the wall, 25 s, nothing moved; boat trailer and three machines without fuel: he waits, goal kept, goes on when it is taken away. q:fuelless NOT played. He does not couple a trailer that shuts him in, he waits.
- final/final.sh prints LET THROUGH for the jobs (final/let.py), NOT PASSED when not 0. The trips (solid-check.cjs) do not record it.
## Towed tools on the ramp: PLAYED and looked at (tow.cjs, towall.sh; tow-up.png)
Ours on aa25147, each tool down and up the farm lane, side pictures. They lie with the ramp, wheels on it; plough's lowest point at x 311: 0.16 u in the ground, live 1.02. Down, only what fits the gate (disc, drill, sprayer, rake, tedder "stays on the farm"). Deepest else: cart 0.38 and plough 0.64 crosswise on the ramp's side while turning (nothing rolls sideways, vehicles neither, live the same), hay wagon 0.30. Wide ones up the ramp (never so in the game): sprayer 1.0, rake 0.5. Touches beside live NOT counted (new checker first).
Find: tractor with plough sent from the farm to (100,-22) by driveVehicle: at (299,-21) it turns round and drives back up to the farm, still at it after 150 s; live goes on. Look at round:farm tractor with plough after whole-roads2.
## Joined: fix/fresh-eyes5 ad22ed85c = adfa68c81. TESTED SHA
147 affected files (base aa25147), both builds, smoke 0, live's six saves nothing lost, 0 page errors. Apples with the ladder (apple.js: ripe four-year trees; farm2:Pick of the job list has trees with 0 kg and proves nothing): he and the ladder in the picture. Find: the tree he picks from fades, its apples hang in the air (js/farmpick.js farmPickTree's loose pieces).
## The fence, BUG-696, back = 21ac77010 (from d49a6cedc)
- Both sides kept in js/groundwork.js; js/farm2year.js: pruning in six stops a row, picking stays as hands-mind made it. The card at a pasture post says "Fencing the pasture" (it said "Off to work on the farm").
- Played (fp.js, film4.cjs, metre.js; LA off, 420 s each, not to the end): farm fence 5 of 5 posts by hand, 58 s each, saved after each; from 35 % done he goes to where it ends and on (27 pictures: post up, driven, wires one after the other). Longest stand on one spot: orchard trellis post 76 s, drain 57, pasture post 46, hand road 21, pruning 6, grading 2; he touches grade 0.27 s, lane 0.32, else 0; vehicles 0. Foundation (shed, 900 s, 10 of its first 12 stops): two stops fell on one spot, 146 s, and the card was another one's: cured (75c28e5f8), tests only. NOT played: ditch and paving by the roadworks, headwalls, picking, the sessions' end after two game hours.
- Gates on e4b942a2f (base 6da49a67d): 164 of 165 affected files, both builds, smoke 0, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear; the one, tests/farm2 (no farmFaceTo in its file list), given a stand-in, passes. Only that test changed after.
- Its tests, changed to what the work is now: a hand road takes road.lay.per (2 min a metre; it was four times that), a foundation goes on from the stop he had done, headwalls take 2.5 game minutes (15 before, on one spot).
# Before: Update 4 join #11 (2026-12-29), branch trial/update4c. No PR, no AI lines. HANDED OVER to #12
TESTED SHA ca1b2b5: 159 of 159 affected files (base 0c258bc), both builds, smoke 0, live's six saves nothing lost, 0 page errors, all machines clear. Before it 0c258bc (518 files, base 361439a) and 361439a (594, base 042530dc4). After it only notes. Full npm test NOT run. Frame times measured on 0c258bc only.
Joined by #11: fix/hands-mind3 bf8d37b7b (8fffbc9; conflicts GEMINI.md and all-jobs.cjs, both sides stay), fix/hands-mind4 b1a4d21dc (0c258bc) and d12c1ebd0 (3751376), no conflict.
Frame times of 0c258bc beside 042530dc4, High, noon, four readings, one copy: town +4.8, +0.2, -3.2, -2.2 = -0.1 %; LA street -2.9, +2.3, +0.1, -2.2 = -0.7 %: no loss seen, the scatter would hide 1 to 2 %.
## Next, for join #12, in this order
Set up as "Next, for join #9" below; your scratchpad into gate2.sh, saves2.sh, round.sh, bs.sh, go.sh. round.sh = all gates in one go. NEVER `npm run build:site | tail -1`: it hid a failed build (ebb7ca1 to 8fffbc9, a function name twice) and the half-built _site plays. bs.sh says so.
1. fix/whole-roads2 when named goes first (frozen checker from fix/live-count with it, see the brief in "Next, for join #10", 5; keep all-jobs.cjs' LET THROUGH line and out.let).
2. The last resort, step 2 DOES NOT WORK in play: js/ownside.js wayMoveOut, wayMoveGo. last.js q:pocket (four machines round him; it stands shut only with one 0.97 u in another, find a better fit): he picks grader, mixer, truck in turn, each ends false at once, also the mixer whose door (3.47,1 from the middle) lies in the pocket. Suspect, NOT proven: the search to the door (solidWayOutSteps with [spot]) gives `through`, or its end is over 0.6 u from the spot. Each is tried once from where it stands (wayMoved). In q:turned he did walk to the pickup's door and get in, but it would not roll: that place is 1.17 u in the house's porch. No harm meanwhile: he waits.
   Works in play: step 1, he rolls on before getting out where he would be shut in (q:parks, 6 u, away in 1.7 s); step 3, let through only after 5 minutes on one spot, counted (solidShut.through; all-jobs.cjs prints LET THROUGH, play-check "let through"). final/final.sh does NOT read that count yet: it has to be 0.
   The "house corner" scene (q:house south), on ours and live, had the pickup in the porch, a place no vehicle can be: it proves nothing about a real game.
3. Road entries: 37 of 122 played on ours (roads-e2a656a.json); the six not true are played beside live, no loss: four "cannot" and the excavator to the lake "turned-back" the same on both; drive:tracked asphalt paver FALSE on both (live 133 s, ours 745 s: the low-loader stops short at (22,-169), paver still chained on). The other 85 after whole-roads2.
4. Towed tools lean with the ground (js/farm.js farmToolPitch, farmPitchBack): in, tested, NOT played: ramp x 305 to 313, z -20 to -25 and (308,-22), from the side, on the flat field, at the hitch; touches beside live.
5. The fence, BUG-696: not begun (d49a6cedc, below).
## BUG-684, the rest
- (a), (b) as handed over were the check's fault: ov.js sat him in the seat without the machine's heading, the drawn machine stood turned from its bay. One build, 5dc3e338b: ov4.js 4 of 4 stuck, with the heading (ov4h.js) 0 of 4. ovh.js: 50 of 50 walk off, none waits, least room 0.39 u. EVERY play that seats him by script sets state.botRotY = v.rotY + PI/2 first.
- The parked box had no blade: js/machinepark.js parkStandsOut. vehOutSpot never sets him down in his own machine. round.js: 132 walks round 17 land machines, 0 stuck before and after.
- (c) cured: his body fits, the planner wants more room, he waited for good: js/findaway.js wayBody, wayBodyTry, wayBodyGo, wayPocket. hem2.js: forklift, north bay door, (10.27,5.36) 45 s stuck before, 5 to 7 s now. Standing cows 5 of 5. Under the lift: garage tires and oil pickup true, he 0 / 2.11 s (live 4.75 / 5.65, old checker). A script that moves a vehicle looks its meshes up anew (solidLookAll per MESH).
- The "pacing" on the farm road (325,-22) is a script that overwrites state.targetPos, same on live (pace.js).
- (d) helicopter put at (184.1,-203.5), seed 23, hour 9 (helifly.x.js, --save the farm save with the helicopter moved): off at once, on with the same task, to 10:36, 0 page errors; he had 0.60 u there, not the fault's 0.13. BUG-700 (mixer stuck in the concrete plant (190.8,-82.9)) is with Driving #75.
# Update 4 join #10 (2026-12-29), branch trial/update4c. No PR, no AI lines. HANDED OVER to #11
TESTED SHA 042530d (game code of 6062d49: e2a656a with the BUG-684 cure). 23 affected files (base 9d80630d2) pass, both builds, smoke 0, live's six saves nothing lost (one made in LA), 0 page errors, all machines clear. After it only notes.
Joined by #10, each a merge of its own: fix/whole-roads adce38632 + 885261b6 (a0df161), fix/fresh-eyes4b 9a0e6a772 (7ecc1fe), fix/every-job3 7b089d6c9 (e2a656a). All conflict-free but notes in GEMINI.md.
## Next, for join #11, in this order
Set up as "Next, for join #9" below (b/live, this branch's build, tools to t4). gate.sh <base file> <name> = affected tests, both builds, smoke; saves.sh <name> = live's six saves; put your scratchpad into both. An old save with the bike at its old bay: bike685.js. Results over 400 letters need --trace 1.
1. BUG-684, the rest (the cure itself is in, see below):
 a. He gets out and stands IN his own machine (room 0 to 0.25 of the 0.3 he needs): js/vehicles.js vehOutSpot leaves the vehicle's own body out (`its`). Let its body count too, its door leaf not. Seen on ov.js: pickup, KX308, paver, heavy wrecker, bulldozer, row-crop tractor, 450 hp tractor, grain truck, forklift, snowmobile, airplane.
 b. STUCK on ov.js (45 s against his own machine; a way is given but it leads through it): heavy wrecker (-0.5,-161) to the east, bulldozer (59.75,-161) to town, row-crop tractor (332.8,-88.24) east, grain truck (374.4,-88.24) to town. On LIVE, the four alone (ov4.js = ov.js with only those): only the bulldozer. Bulldozer read in the code, not played: js/machinepark.js parkBody takes d.foot, the tracks' width, the blade is wider and is in no box. The other three should go with a.
 c. Not tried: under the lift, beside a trailer, the jetty, the combine's ladder, the balloon's basket; hemmed in by a parked trailer, a door leaf, a pallet, an animal. Then the day, seed 23, from 9:10 to 10:30 (heli2-do.js and play-check; the day runs like the recorded one only on 0470121, and even there not to the end).
 d. Every rule that waits for state.walkBlocked, read in the code: at the wheel unchanged (wayHold returns when he rides): farmland 593, drivekeep, maintenance, rigplan, vehicles. Only notes: lowloader 1196, quarrymachines 95. chores 220 waits with him (keloSeeingTo). Dead on foot: solid.js 957 (wayStepOut is in its place) and the call in scene.js 3459 (findaway calls solidShutIn itself).
2. Road entries to their END beside live: roads-e2a656a.json has OURS for 37 of 122 (none of live yet: the check plays ours first). drive:mountain bike there, round:heavy wrecker home. FALSE: drive:tracked asphalt paver, 709 s. "cannot"/"turned-back": trip:excavator, airplane, bike/pickup/excavator to lake: look at live first. Command: --only '^(round|trip|drive|fuel):' with --main, in parts.
3. Towed tools on the farm lane's ramp (x 305 to 313, z -20 to -25, (308,-22)): not begun.
4. The fence, BUG-696: d49a6cedc (see below). tests/job-groundwork, job-recovery and metre-jobs fail with it (seen by Cab skins #6, not by me).
5. fix/cab-skins3 comes only with fix/whole-roads2 (1804c3d69 inside), when named. The checker then from fix/live-count: solid-page.js, unlisted.cjs, climb-table.cjs, tests/checker-sees and climb-check from 61ca3f651, all-jobs.cjs from a29fad8 or newer.
6. The frames step of final.sh; farm:from the start; grade again without the fields' soil: not begun.
## Joined: fix/whole-roads adce38632, then 885261b6 (BUG-685) = a0df1611e
497 affected files (base de38c4fff) pass, both builds, smoke 0, live's six saves nothing lost, 0 page errors, all machines clear. A save of live with the bike at (24.8,-29.8), live's own bay: loaded here, when free he rides it to its new bay (-4.1,-40.6), 99 s, largest step 0.35 u a tick. The road entries are NOT played yet.
## Joined: fix/fresh-eyes4b 9a0e6a772 = 7ecc1fe, fix/every-job3 7b089d6c9 = e2a656a, two merges, one round of gates on e2a656a
608 affected files (base 49f03d28b) pass, both builds, smoke 0, live's six saves nothing lost (one made in LA), 0 page errors, all machines clear. Conflict only in GEMINI.md, both notes stay. No play of their own here. 7ecc1fe alone was not tested.
## BUG-684, the helicopter: cause proven, cure in (6062d49)
Cause: closer to a machine than his body is thick (0.13 u instead of 0.3) the planner finds no first step out of the squares drawn round it; the old rescue (js/solid.js solidYardFrame) waits for state.walkBlocked, and since BUG-656 walkGiveUp asks wayHold first and never sets it. On e2a656a 120 s and more on the spot, two of two; with the flag set by hand away in 2.5 s. Live has no findaway.js.
Cure: js/findaway.js wayStepOut (after pathSqueezeOut): out to the nearest spot with room from which a way is found, by steps solidMove allows. Same two spots: away in 2.5 s. Test at the end of tests/find-a-way.test.js. Out of all 25 vehicles in their bays, two goals each (ov.js): 46 of 50 walk off, four stuck, see Next 1b.
Trap: a jump by script (over 1.5 u) sets solid.put and starts that rescue: set solid.at to the new place, solid.put = false, solid.inOf = null after it, or nothing is proven.
## The fence (BUG-696): written, not tested, NOT in the tree
Commit d49a6cedc (reverted by de38c4fff so that the join is tested alone; bring it back with git revert de38c4fff, conflict with 885261b6 in js/groundwork.js: both sides stay). Found: at the old 3 game min a metre his arms and the driver do move all the time, 450 s a post, the post and wire only appear at the end. New: js/farmfence.js, one post by hand in 58 s; and every job by the metre in pieces. Seven posts played, no touch: 5 by hand, 2 fell back to plain waiting (farmStepIn when he stands there already; cured after, not played). A film of three posts looked at. NOT played: pasture, orchard, ditch, grading, lane, hand roads, foundations, pruning. Plays: fp.js, pm.js, film4.cjs, stl.py (longest stands; needs that commit's scripts/all-jobs.cjs with --trace 1). Before, read in the code: a side of the pasture up to 17 min of play on one spot, an orchard row 25, a side of the ditch 20, each grading pass 4, a hand road 4.5; also quarry haul road 12.5, crusher 10, strip 10, survey 4 (not touched).
# Update 4 join #9 (2026-12-29), branch trial/update4c. No PR, no AI lines. HANDED OVER to #10
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
TESTED SHA 6a742aa48. After it only handoffs, final.sh, scripts/all-jobs*.cjs. Everything named so far is joined: every-job, fresh-eyes2, every-job2, cab-skins2, la-check2.
## Next, for join #10, in this order
Set up as "Next, for join #9" below says (build live and this branch, tools to t4). Never write the end of a sha from memory: git rev-parse.
1. fix/whole-roads, when named, a merge of its own: affected tests (base = the tip before), both builds, smoke, six saves (three at a time, 4 to 6 min), then points 4 and 5 of "Next, for join #9": every round, trip, drive and fuel entry ENDS (drive:mountain bike is still lost, round:heavy wrecker is home since cab-skins2), quarry:shift, towed tools level on the ramp. A background run ends after TWO HOURS: parts of at most 40 min.
2. Then fix/every-job3 and fix/cab-skins3. From cab-skins3 on LIVE is counted again with the new checker (see "THE CHECKER WAS BLIND"); until then no long comparisons of touches.
3. Not played or not to the end: farm:from the start; farmland:grade again without the fields' soil on bare land; machine:pcbmill, pcbline and laser with prep 'line'.
4. final.sh: the steps jobs, trips and saves were tried with one or ten items; frames NOT (empty machine; WAYS=ab1 AREAS=town). After all joins list the entries again (all-jobs.cjs --list 1) and put new ones into the shortest part.
5. The hay way behind the pasture (point 6 below) and BUG-693 (excavator through the stones at the drain) are for driving, after whole-roads.
Jeremiah has NOT answered yet: the lens inside the LA train, the bicycle stand, the LA pictures of la-check2. Each is a merge of its own.
Tools new here: scripts/all-jobs.cjs STORE=<file> XJ=<file> (a play from an old save: bikesave.js, bikesave2.js), trace3.js and trace4.js (who touches what at which step, frame by frame), fence.js, fl.sh (LA's frame time, two builds), cmp.py. To test while a run of your own goes on: kill -STOP its process tree, kill -CONT after; not for frame times at High (memory).
Live = origin/main 17d5c698a, ours 4cc103075 (code of 8dfbd6ac4). LA on, seed 7.
## THE CHECKER WAS BLIND (coordinator, 2026-12-29 11:26 UTC; found by Cab skins #6, cured on fix/cab-skins3, not joined yet)
js/solid.js and scripts/solid-page.js let things pass by pieces of their names (pasture fences "meadow", the paver's screed "reed", every seat "sea", drains "rain", the mixer's tank, smoked lids), on both builds. NO count of touches in this file, old or new, holds them. After its join LIVE is counted again with the new checker; old and new counts are never compared. Until then no long comparisons of touches: what counts now is whether a job ends.
final.sh judges both builds with this branch's scripts (solid-page.js is put into the page by the check, it calls nothing of the game's js/solid.js), copies them anew to t4 and will not go on from results counted with another checker.
## THE FINAL CHECK, prepared, NOT run
trial-update4c/final/: part1.txt to part4.txt (191, 123, 121, 118 entries, all 553, each once; about 88300 game seconds a part, both builds together, by the times of earlier rounds; 93 entries had no time and are guessed at 300, LA 600), and final.sh: `STEP=jobs bash .claude/handoffs/trial-update4c/final/final.sh <1..4> <scratchpad>`, then STEP=trips, saves, frames (nothing else running for frames). Machine 1: trips without LA, live's saves, High by day; 2: trips with LA, High at night; 3: Balanced day and night; 4: Low day and night. The list is from 4cc103075: list again after the joins (all-jobs.cjs --list 1), new entries go into the shortest part. The script itself was only checked for syntax and that its four patterns take every entry once.
## The 30 jobs on foot of join #9's own choice (instead of find-a-way's lost names), on 4cc103075 beside live: DONE, none lost
foot30-4cc103075.json: 29 good on both, none slower; pcbmill "not-ready" on both (not set up in the prepared game). He touches 30.68 s, live 30.34. More than live: woodshop 7.61 (7.11, floor 3 at (34.6,-38.2)), haasvs1 0.10 (0; 5 cm, body__steel at (36.9,-49.9)), solar panels 8.86 (8.80, the ladder he carries): not cured, not looked at.
Indoors: machine: migtig, plasma, altmill, pcbmill, glassstudio, haasvs1, sls, woodshop, avid4896; do: cookAMeal, goToSleep, putAwayItems; walk: bed, storehouse, museum.
Outdoors: do: mowTheLawn, cleanTheSolarPanels, stargaze, goFishing, wadeIntoLake, sitByCampfire, waterPlants, buildSnowmanActivity, pickUpMail, digAt, clearTheSnow; walk: garden, cafe, mountain_peak; shape:chop a tree.
## Joined: fix/every-job 083479cc5 = a31dafeb8. TESTED SHA
121 affected files (base 51bbc9f) pass, both builds, smoke 0, live's six saves nothing lost, 0 page errors, all machines clear. No save with a worn bicycle was loaded in the browser: tests/maintenance has it, and maintClearStale and maintCovered leave bicycles out.
Small find, as on live: "Pacific Motors electric bike" counts as with engine and oil (garageNoEngine looks for "motor" in the name).
Both garage replays on it, beside live: brakes truck true 1119 s (1259), he 0.63 s (2.87); mixer's oil true 933 (943), he 1.06 (2.62).
## Joined: fix/fresh-eyes2 a6b6cfd79 = 59fca3b1d, a merge of its own (Jeremiah has not answered yet whether he likes the lens inside the LA train). TESTED SHA
466 affected files (base 3ccce42) pass, both builds, smoke 0, live's six saves nothing lost, 0 page errors, all machines clear. No play of its own here.
## Joined: fix/every-job2 27822c896 = 2d0896dc7, a merge of its own (Jeremiah has not seen the bicycle stand). TESTED SHA b40dc052e (with the cures below)
137 affected files (base 59fca3b1d; north-woodshop failed by my table cure, cured in model and script), the 79 the last cure reaches again, both builds, smoke 0. Live's six saves on 7eb41cf89, one small cure earlier: nothing lost, 0 page errors, all machines clear (the one made in LA only at the second try: at the first he never got to LA on LIVE).
A bicycle from an old save: made on live with tires 96, engine 75, oil 92 (bikesave.js, sv:make), loaded here: engine and oil gone, the rest kept; tire change on the stand true, 538 s, tires 0, bike home, no touch at the stand (2.2 s are the ladder he brought home first). Asked while he wheels the lawn mower home it is false: he is busy. To load a store: all-jobs.cjs open(), addInitScript with STORE, not for prep 'la' (only in my scratchpad's copy). Small find: on the ride home after the change he says the tires are getting bald (they count as new only when the job is booked).
## Joined: fix/cab-skins2 4b3642cd8 = b25687c. TESTED SHA (GEMINI.md: trial's text)
304 affected files (base fe56a93ea), both builds, smoke 0, live's six saves nothing lost, 0 page errors, all machines clear.
Frame time beside b40dc052e (perf-drive.cjs, pickup and bulldozer, both orders, whole frame): High standing +0.8 %, start -2.9, driving +1.4; Low standing +0.4, start -1.0, driving +0.1 (four readings: -1.7, +3.7, +2.2, -3.8).
16 entries with climbing in and out (cabs-b25687c.json; live's numbers from drive-42d5e53.json): all true or there, none slower; he 5.95 s together. The heavy wrecker is HOME again. Worse than before the join: paver 3.50 s (0.93; live 5.97 in a round it did not finish), bulldozer 1.40 (1.09; live 4.43).
## Joined: fix/la-check2 d0b61a797 = 6a742aa48, a merge of its own (Jeremiah has not seen these LA pictures). TESTED SHA
494 affected files (base 7fc15cfd9), both builds, smoke 0, live's six saves nothing lost (one made in LA), 0 page errors, all machines clear.
LA's frame time beside LIVE (17d5c698a; perf-same.cjs, noon, REST=3600, DOY=180, ours slower +): Low beach +1.2, +2.0 = +1.6 %; Low street -2.5, +0.1 = -1.2 %; High beach +2.6, +1.5, +0.9, +1.1 = +1.5 %; High street -2.8, -2.1, -4.8, -2.6 = -3.1 % (Low 2 copies a reading, High 1). None over 2 % on the mean, so no halving over the merges. High with 2 copies needs an EMPTY machine: with two frozen farm runs beside it memory ran out ("Target crashed"). Not measured: night, Balanced, 6 copies.
## Touches cured, played on b40dc052e
haasvs1 0.10 to 0 s (js/cnc.js). Woodshop 7.61 to 0.70 s (live 7.11): the rule this side of the board (js/woodtools.js), 0.52 m at the low table (js/woodshop.js, model, script), the board no longer swung half a turn on every machine (tests/woodshop-milling measures it). LEFT, NOT cured, north floor 3, world places (trace3.js prints them again):
  a. table saw, he at (34.08,-45.69): as the board is squared up it makes a quarter turn (js/woodshop.js woodMillPass, M.along), one end through his trunk, 0.2 s, 12 cm.
  b. low assembly table from behind, he at (29.37,-41.40), walking up to the glued piece after "Clamp 1 off": a shin in the top, 0.1 s.
  c. the same place (29.29,-41.40), bending for the piece (woodPieceUp, garageStepTo): thighs in the top 4 cm, 1.5 s; the check files it under seated and does not count it.
  d. spray booth, he at (26.65,-36.64) to (26.65,-36.69): the turntable's edge, setting the piece down after the clamps and at the start of "Finishing it in the spray booth", 0.3 to 0.4 s together, 4 cm.
## The long farm entries on 4cc103075 beside live (long-farm-4cc103075.json): no loss where both are played
harvest 1064 / 1251 s, grade 2872 / 2868, clear 3435 / still at it at 6000, drain 5532 / 5549, lane 1732 / 1897; fence still at it on BOTH at 6000. He touches: 0.07 / 16.17, 0.60 / 1.19, 12.61 / 9.08 (all of it climbing into the bulldozer, with Cab skins #6), 0 / 1.83, 1.28 / 29.81. Vehicles: grade 2.53 / 2.37: the check's own fault, on both: the soil sheets (farmSoil:f3) of fields it had laid out and taken off the list again lay there still; prep 'farmbare' lays out none now (scripts/all-jobs-list.cjs), to be played. Drain 8.6 / 11.63: the excavator through the stones shoved out north of the farm (farmStones, z -351, x 395, 449, 503, 558, 613), live the same: a find, NOT cured. Lane 0 / 3.43. NOT played: farm:from the start.
Square bales: true on both, ours 1091 s (build of 6a742aa48), live 1054.
THE FENCE cannot end in a play, on either build: by the job table 3 game min a metre (farm.fence.per, "a farm's fence is days"), about 830 m, so some 74500 s, about 41 game hours or 21 h of play. After 12500 s neither had ended (that run's log was lost). First 1250 s with a log (fence.js, fence-1250s.json): the same on both to the digit, 1.21 % done, two posts, one every 500 s; he fetches the driver and gloves, then stands at each post and walks to the next, nothing holds him up; saved post by post, it goes on after a break. NOT looked at: whether his arms and the driver move all that time. For the final check judge farmland:fence by L.fenced, not by its end. A background run ends after two hours: play them one by one.
# Before: Update 4 join #8 (2026-12-29), branch trial/update4c. No PR, no AI lines
Live = origin/main (js of 07d72f324, BUG-645 in). TESTED SHA: the commit "The welding helmet's post out of the aisle" (below); 42d5e53 before it. LA on, seed 7.
## Done
1. Merged: main's docs, fix/whole-roads 705579ac8, fix/fresh-eyes3 2a14583d1, fix/fresh-eyes 5cb313d2d (safety gear), fix/farm-year bd7b29757.
2. Checked on 157c2a3: affected tests against 0a9988a60 444 of 664 files, all pass; guard-names and bundle-load 6 of 6; both builds; smoke 0; live's six saves: nothing lost, 0 page errors, all machines clear. On 42d5e53 (one small cure later): 68 affected files pass, build:site; smoke, build:web and the saves NOT run again. Full npm test NOT run.
3. The picker (scripts/affected-tests.mjs) left out guard-names and bundle-load, so a build without js/facegear.js looked good (b1aaa09, withdrawn). Cured: both are picked after any change in js/ or index.html. Run both after every merge all the same.
4. LA's film studio: a wall his own view had faded stayed see-through while LA's camera framed the shot, the outside was drawn behind it (+8 % frame time). Cured in js/latrip.js, test in tests/outing-cards.test.js.
5. Frame times, High, 2 copies, beside live unless said: house inside at night beside 0a9988a60 at most +0.6 %; studio take -1.3 % (+-2.7), rehearsal -4.8 % (+-1.7); farm at noon before the hen house +1.2 % (+-3.5), before the barn -5.5 %, in the barn -1.6 %. In the hen house +25 % (13.2 to 16.4 ms), not like for like: live has no inside there. NOT measured: house by day, backlot, Balanced, Low.
## The 193 driving entries beside live: first round done (drive-42d5e53.json), suspects alone (alone-42d5e53.json)
193 pairs: he touches 61.7 s (live 836.7), vehicles 10.8 (live 172.2). 72 good, 26 better than live, 4 slower, 61 fail on both, 28 still at it at the group's 900 s, 2 possible losses: drive:mountain bike and round:heavy wrecker (8.1 u off its bay; he must stand in his bay whatever live does). With Driving #73: those two, fuel:pickup truck, drive:paver, trip:dump truck, round:KX308 excavator.
Alone, no loss: paver at the pump true, he 0.57 s (live 3.25; the 11 s were of the group); canoe 109 s on both; dump truck's hydraulics true 1006 s (live 983), he 5.23 (4.85); tow truck to the mountain true, he 1.44 (0.57), only seated, lying, boarding or climbing by the check's own sorting; combine, tractor with plough, with cart, farm tractor with cart: all true.
CURED: the combine brushed the raised barrier arm of the gravel plant (0.23 s, 68 cm). The arm leaned 10 degrees out and the post stood 6 u from the middle of the way: now upright, post at 7, one stripe more so that it shuts to the same point (js/plantsite.js). Played beside live: combine 0 s, with header 0 s; two pictures looked at. 29 affected files pass, both builds, smoke.
FOUND, NOT cured (the coordinator decides who): towed tools are put level at the hitch's ground height (js/farm.js farmImplFrame, place(): m.rotation.set(0, yaw, 0)). On the farm lane's ramp near (308,-22) the cart's far end is 0.86 u in the ground, on live just as deep (0.87). Touch: cart 2.9 s (live 1.9), plough 2.1 (live never gets there). A cure must pitch the tool with the ground under it; farmTurnTool and farmToolOn measure the tool's box and must not change by it. Both fix/whole-roads and fix/fresh-eyes change js/farm.js.
The "both fail" ones are NOT played alone now: once only, on the join with the new fix/whole-roads (it cures BUG-653, 654, 657, 659).
all-jobs-rc.cjs: as all-jobs.cjs, with a trace of the towed tool's depth in the ground at the lane and of the barrier.
## Joined after that: fix/fresh-eyes c692de1c7, fix/cab-skins 3d6bde83e, fix/find-a-way ef0df6245
Tests: 558 files (base d0b976b43) before the last two, 612 of 667 (base 08a795a62) with them: only tests/floor1-real-size failed (the welding helmet's post stood in floor 1's aisle; now at (-0.86,-5.05) past the robot cell's end, js/facegear.js; its 21 affected files pass). Both builds, smoke 0. Live's saves (new, in LA, farm whole and half, opened quarry, machines at home): nothing lost, 0 page errors, all machines clear.
BUG-661 (chores tried without end): js/farm2year.js farm2Lacks: a chore's answer may name what it lacks (`needs`), it rests until that is there; tests in tests/farm2.test.js count a year (1 try). NOT yet played: missing, asked once, delivered, welded.
Farm and quarry on d0b976b43 (farm-d0b976b43.json, first round of 72 entries): no loss. farm2:bale round and square failed in the group (tractor in the north field's fence at (383,-347)), alone both true and nothing touched: play that group again on the join. quarry:shift true 2038 s (live false). The other failures were NOT played alone.
## After that (2026-12-29, 06:30 UTC)
Joined: main 3d6f65ad1 (LA button, BUG-664), fix/fresh-eyes ef3b672c7, fix/la-check 47f4a258d = b0a406205. The welding helmet's post stands at (1.5,-1.55) across the aisle now: its first new place was in the pallet truck's and the tug's way (7 tests of line-floor1). The picker takes every test that asks what stands in the Workshop when a script that registers a machine changes. Tests of the join: see the end of this part.
Frame times of 0b54cabf5 beside the same without find-a-way (ft24.sh, noon, 2 copies a way, both ways round): High town -0.6/+2.9 %, weld +0.5/+1.5, LA street -0.8/+0.2; Low +0.4/-0.3, -0.3/+0.6, -4.0/+1.1.
find-a-way.cjs, all ten on 0b54cabf5: as designed (find-a-way-plays.json); of "kept" only the first half, not the reload.
HAY, not cured: mow, ted, rake, bale round, bale square in one page. Failed once on d0b976b43 (tractor in the pasture's north-west corner post, (383,-347)); again there: true, but tractor and baler 0.37 s in the field's stones (387 to 396,-350); on 0b54cabf5 five pages (seeds 7, 7 with the trace, 11, 23, 42) without a failure, the last job of seed 42 not played. Every traced run drives from the yard north along x 380 past the whole pasture and round its back, between its fence (z -347) and the stones (z -350), to the hay field's west edge (445.8,-244.4), instead of by the field road. hay-runs.json has the ways. It is with Driving #74.
TESTED SHA: the commit "Three joins tested" (code 3be3bb7ae): 582 affected files; door4 and indoor-route failed by the welding helmet's post, cured: post at (1.5,-1.25), limit in tests/indoor-route 11000 to 11500 on the coordinator's yes (reason beside it). All 75 files that ask what stands in the Workshop, both builds, smoke, live's six saves good.
One indoor search, four ways out of floor 1, in node, median of 40, three rounds, 17e82647d / 3be3bb7ae: with nothing remembered 47.4 / 51.2 ms (+8 %), a second time 36.1 / 37.6 ms (+4 %). By the count of lines it is the post.
Played: the weld of BUG-661 (missing, 400 looks in 100 farm days = 1 try, both asked once, on the panel, delivered, fetched, welded, 268 s). The LA button: pressed while busy, he leaves 3 s after he is done, in LA at 328 s.
DECIDED by the coordinator: the helmet's post stays (+1 ms for one way, +4 % the second time).
FRAME TIMES 3be3bb7ae beside 17e82647d (what fix/la-check, and the post, cost), noon, 2 copies a reading, ours slower (+):
High street +4.4, -0.5, +0.6, +2.6 = +1.8 %; High beach +3.2, +0.5, +2.2, +2.7 = +2.2 %: OVER THE 2 % by a little, all four readings on the slow side (draws +5 to 12, triangles +9 to 12 thousand in the same picture). Low street +1.7, +1.3 = +1.5 %; Low beach +1.9, -0.5 = +0.7 %. Cause not looked for; LA check's things (food trucks, hatches, waves) are the first suspects. Not measured: night, Balanced, 6 copies.
Join #8 has STOPPED here; nothing of mine is running.
## Next, for join #9
Set up (S = your scratchpad): build live (origin/main) to $S/b/live and this branch to $S/b/n26 (npm run build:site, cp -r _site); mkdir $S/t4; cp scripts/*.cjs scripts/*.js .claude/handoffs/trial-update4c/*.{cjs,js,py,sh} $S/t4/; put your scratchpad in the .sh files; cd $S; export NODE_PATH=$(npm root -g). C="--site b/n26 --main b/live --la 1 --touch 1 --jobs 4".
1. When named, one at a time, affected tests with the base BEFORE any play: fix/whole-roads, fix/la-check2, fix/fresh-eyes2, fix/cab-skins2, fix/every-job. Then both builds, smoke, live's six saves (node scripts/live-old-save.cjs b/live b/n26, with IN_LA=1, FARM=whole, FARM=half, QUARRY=1; live-old-save-park.cjs b/live b/n26 <out>).
2. The nine long farm entries, NOT started: node t4/all-jobs.cjs $C --group 1 --cap 6000 --cap2 6000 --out dL --only '^(farm:from the start|farm:field harvest|farmland:(clear|grade|grade with later tries|drain|drain with later tries|fence|lane)|farm2:haul square bales)$' (ten names, two of them "with later tries"). Sum up: python3 t4/sm.py dL/results.json.
3. find-a-way's 32 of 40 jobs, NOT started. Their names are NOT written down anywhere in the repository (.claude/handoffs/find-a-way.md gives only the count): ask the coordinator for the list, then the command of 2 with --cap 2000 and those names.
4. After fix/whole-roads: the entries that fail on both or wait for it: node t4/all-jobs.cjs $C --group 1 --cap 3000 --cap2 5000 --out dR --only '^(round|trip|drive|fuel):' (every one of them: roads are what it changes), and quarry:shift. Lost before: drive:mountain bike, round:heavy wrecker (must stand in his bay). The 22 garage: entries are with fix/every-job.
5. After fix/whole-roads: towed tools pitched with the ground under their own wheels (js/farm.js farmImplFrame, place()): planning box (farmTurnTool, farmToolOn) unchanged; look from the side at the ramp (308,-22), on the flat field and at the hitch, every towed tool; touches beside live with t4/all-jobs-rc.cjs (prints how deep the tool is in the ground).
6. The hay way behind the pasture: Driving #74 cures it. Then five times mow to square bales in one page, other seeds: t4/hay.sh.
7. THE FINAL CHECK, when the coordinator says: all entries, 80 trips' touches, old saves, frame times 6 copies, day and night, High, Balanced, Low (ft.sh).
The full npm test is the coordinator's, on the last one.
A trap: fix/fresh-eyes has two merge bases and gives false conflicts; git merge-tree --merge-base=c6b98d406 is right.
Small find in live, no number: in LA's shoot live's lens stays at 63 degrees instead of 45; ours is right.

# Before: Update 4 join #7 (2026-12-28), branch trial/update4c. No PR, no AI lines
Live = main 8bdb504c5 (game code of 5045ba95). TESTED SHA still 74984ff89: since then only check scripts. LA on, seed 7, each alone, one play each.
## Step 1, left by #6: done
1. New entries haul:paver (72,-140) and haul:paver far (100,-22) in scripts/all-jobs-list.cjs, out and home, ours / live.
   Near: true / true, 114 / 1207 s, he touches 0 / 33.08 s. Live hauls it; ours goes on its own tracks (loading place 48 u off, trip 67 u: over LL_TRACKS_SHARE 2/3, js/lowloader.js, from fix/whole-roads BUG-572). For the coordinator to decide; not changed. He then says "There's no open ground near", though there is a place, only too far off.
   Far: out, ours hauls and sets it down 0.3 u from the spot (589 s, 172 on the deck); live gives up after 132 s. Home, ours FAILS: false after 60 s, paver left 167 u from its bay, and the low-loader, sent home after, stands behind the paver at (125,-20), "in the way", 208 u off. No loss (live never gets there), but a find without a number; cause not looked for.
2. Live's save with an opened quarry (QUARRY=1 scripts/live-old-save.cjs live ours): 0 page errors, record the same (one new field, notch), excavator and dump truck stand clear. Set up by script, not in the middle of a shift.
3. Quarry in snow (day 20), four pictures looked at: snow lies on ground, bench and road, faces bare. A drill's shadow without the drill in one of them: only from a camera away from his; near him it is drawn.
4. Heavy wrecker, excavator at its last place: body 693 / 697 s true. Engine: "running" at the parts washer at 1522 / 1528 s on both, he 0 / 0.47 s; what comes after the washer NOT played.
5. Tractor with disc and rake: not brought home on live either (disc 64 / 83 u off, rake 52 / 64). No loss.
A play straight to the west from (104.7,-110.2) failed on both and was taken out again: it proved nothing.
## Step 2: merges, TESTED SHA 7fb634fa1
In it: fix/whole-roads 3f1d2a52a, fix/menu dd528a920, fix/update4-touches 8a7ffe70c, main 07d72f324, fix/fresh-eyes c6b98d406 (its tip ecb76595a, safety gear, NOT in). Affected tests 460, 479, 1 and 508 files, all pass; smoke 0, both builds.
Live's saves on it (new, in LA, farm whole and half, opened quarry, machines at old places): nothing lost, 0 page errors. Follow with a stuck stick and key (fol.cjs, Low, on foot, outdoors): holds; the live build before BUG-645 loses him.
Frame times are of f7d83bc00 (ft.sh): by day both orders, 4 copies, mean at most +1.1 % (LA beach High, -1.7 / +3.9 by order), else ours is faster or level; night one order only, at most +1.8 %. The last part of the Low run had a syntax check beside it for some seconds.
An engine job left alone at the washer: with LA he takes the train, so the entry "garage to the end" holds the LA trip back.
## Played on 7fb634fa1 beside live (drive-7fb634fa1.json; LA, seed 7, each alone, one play), ours / live
Engine job past the washer to its end ("garage to the end:engine ..."): pickup, dump truck, mixer, KX308, wrecker true on ours and on live, same times, he touches 0.03 to 0.7 / 2.0 to 5.8 s (wrecker live: see the file). Paver near true / true, 113 / 1207 s; far and home (BUG-630) true 824 s, live never gets there. Asphalt plant 413 / 410 s true. Quarry from the start: step 6, waits for explosives / stops at step 3.
quarry:shift FALSE on ours at 1275 s ("machine out of reach", dump truck to the face, (-91,-162)), live false at 731 s: KNOWN, cured on fix/whole-roads (Driving #71: drvSize capped the 26 u screening plant at 18). Play it again after that join. Join #6 had it true before.
do:paveRoad FALSE on both, BUG-659, the coordinator has it. Ours 4610.1 s, live 3543.6 s, title "Paving his road with asphalt", says "Now roll it flat and hard.", he at (-48,-44) / (-18,-32), free after, he touches 0.3 / 0.3 (snow shovel at (10.5,-12.6)), roller 0 / 0.14 s.
## Step 2 again: TESTED SHA 0a9988a60, but the driving and farm entries are NOT played on it
fix/farm-year 425c77be5 + fix/fresh-eyes3 fdae9502b (holds fresh-eyes2 0f59fdf59) on 7fb634fa1. Affected tests 412 of 412 files, smoke 0, both builds; live's saves (new, in LA, farm whole and half, opened quarry, machines at old places): nothing lost, 0 page errors, all stand clear. Main is newer by docs only (5f981da55), not merged.
## Next, in this order
1. dr.sh: 193 entries (round, trip, drive, garage, fuel, farm, farmland, hauls) of 0a9988a60 beside live: NOT begun on any build. Build both (b/n19 = 0a9988a60, b/live = main 07d72f324 or 8bdb504c5), copy scripts/*.cjs and *.js to <scratch>/t4, put your scratchpad in dr.sh. In groups of five; every failure alone on both. Then the farm entries it leaves out: ^(farm2|farmbuild):. Known, not to be hunted: BUG-653, 654.
2. Merge when the coordinator names them: fix/whole-roads (quarry shift, BUG-657), fix/cab-skins (conflicts in js/kelo-cab.js, scripts/all-jobs.cjs, GEMINI.md: keep both meanings), the safety gear (fix/fresh-eyes ecb76595a), main's docs. both.py keeps both sides of a notes conflict (python3 both.py ours|theirs GEMINI.md .claude/tasks.md). After each: affected tests with the base, smoke, both builds, old saves, a short play of what they share; then quarry:shift.
3. The final check (step 3 of the job), with ft.sh: 6 copies, day and night. Frame times of 0a9988a60 and 7fb634fa1 were NOT measured.
Not played by anyone here: a save from the middle of a quarry shift, Follow indoors or in a vehicle with a stuck stick.
A trap: two commands waiting for one another by name (pgrep) see themselves; use ps -eo args | grep '^node ...'. A background command is stopped after two hours: start long plays with nohup.
A trap: the stop hook asks for another author; GEMINI.md forbids it.

# Before: Update 4 join #6 (2026-12-28), branch trial/update4c. No PR, no AI lines
Live = 5045ba95. LA on, seed 7, each job alone, one play each, unless said. "Out and home" = the round:* entries.
## Done
1. TESTED SHA f4d56e94e (game code of 08d560154): affected tests 245 files (2286 of 2287, the one was an edit of the job list, replaced by the checker's), smoke 0, both builds. The checker's list cac12e5f7 is in it.
2. The checker's suspects, ours / live seconds. What was wrong and the cure: .claude/tasks.md BUG-609 to 612, 616, 617.
   Garage, mixer and wrecker: battery 689 / 685 and 586 / 590, oil 958 / 935 and 930 / 1040, mixer's brakes 1316, he touches less than live, trucks nothing. Body, engine, hydraulics were good with the excavator at z -161; at its last place (80.65,-164) see b below.
   Mixer at the pump 278 / 218. Big tractor's trip 479 / 1686. Round bales 819 / 891. Compact's trip 439 (live 221 to another, nearer place). Cafe 20.6.
   Out AND home true: compact (alone, tiller, planter), big tractor, tractor with plough, square baler, round baler, cart. Mower: home true, stops 11 u short on the way out. Tedder, disc, drill, rake, sprayer stay on the farm, he says why; the disc and the rake are then not driven home from the field by returnVehicleHome (64 and 52 u off), live not played.
   Field and hay jobs (sow, spray, bale, plough, mow, ted, rake, both balings, both hauls): true, nothing touched.
3. farmland:grade / drain: the check's fault (trees of uncleared land). Clearing the last quarter, then grading, for real: true, 3917 s.
4. fix/quarry-shift2 7e0f4274e merged, no conflict. TESTED on the join: affected tests against f4d56e94e 4021 of 4021, then for BUG-619 18 files 173 of 173, smoke 0, both builds. quarry:shift with LA true 2042 s, vehicles 0, he 1.29 s. quarry:from the start goes to step 6 and waits for explosives (before, both builds: step 3), so the crusher's haul past the Machine Park goes with the excavator moved.
   Live's saves on the join: heavy machines at home, excavator at its old place (live-old-save-park.cjs): all 11 stand clear, none moves after the first picture; whole farm: 14 buildings, nothing differs; new game; 0 page errors each (BUG-619 was found by this).
A trap: a vehicle that stops a hand's breadth beside its spot; wnDriveAlong turned it on its place to get there.
A trap: excavator in the Machine Park: x between 80.62 (2.3 u from the truck) and about 81; z -164 keeps its boom off the door of the truck that backs in. Sweep: probe2.js (XJ=).
## Next, in this order
a. On the joined quarry build, NOT done: the paver's haul on the low-loader to (72,-140) and home (tab.txt v7; no entry of the job list does it), live's save with an opened quarry, one look at the quarry in snow.
b. NOT done: heavy wrecker's body and engine on the excavator's last place (hydraulics 972 s and brakes 1213 s true there; the mixer's body, brakes, engine too). farmland fence and lane: the checker's plays, no loss. The checker's two finds without a number (.claude/tasks.md).
c. Merge when the coordinator names them: fix/whole-roads (Driving #69; it has the mountain bike home and trips over 30 % longer), fix/cab-skins, fix/farm-year. After each: affected tests, smoke, both builds, a short replay.
d. FINAL CHECK (step 3 of the job): halves agreed with the checker (session_014qc4kJ72ppY73M47kFBQvX); every failure alone; 80 trips' touches; old saves; frame times. NOT begun.
## Tools added (trial-update4c/)
setup.sh and copies as before, builds to b/<name>. SITE=<build> ga.sh <out> <pages> '<regex>' [--cap2 s]: plays alone with a trace; show.py <out>: results; lg.py <out> [from to width]: the trace (gate, driver's notes, farm planner, what the planner was asked). XJ=<file.js>: own plays beside the list (probe8.js: tractors home through the gate, 2 min). At most four pages in all.

# Before: Update 4 join #5 (2026-12-28), branch trial/update4c. No PR, no AI lines
Live = main js of 07e3465c. LA on, seed 7, each job alone, one play each, unless said.
## Done
1. fix/whole-roads 8d6dcf7f and fix/quarry-shift 997fd72a merged (0be02718a). Affected tests 452 of 626 files pass (--base fdc2c922), smoke 0 page errors, both builds.
2. scripts/all-jobs-list.cjs: quarry:shift starts as the game starts it (quarryBusy, quarryJobActive) and goes on after the crusher to its end. Played: true, 1798 s, vehicles touch nothing, he 1.66 s.
3. Asphalt plant: tank at 20 degrees: he sets the heater going and leaves at 81 s, 160 degrees at 226 s by itself, then true at 642 s. With a hot tank 413 s (live 410).
4. Forklift with its group: the companion robot steps aside (c3f8f626): vehicles 0 s, live 5.26 s.
5. makerWeldRun 7.49 s, now 2.16 s (live 2.98), 693 s long (live 705). He reached for the origin of the stool's leg, 0.3 beyond his hand, so he leaned in the table's edge till the time ran out and the leg hung beside his hand. js/welding.js weldStockGrip, WELD_SPOTS.pile.z 1.12, a part turns about his hand. Pictures looked at from the side and in the follow camera.
6. Truck's oil change 5.97 s, now 2.03 s (live 8.19): the dolly's bar was in his trunk (js/oilchange.js him: 0.48). Hands within 2 cm of the bar.
7. fix/whole-roads 4cebda3f merged (df7ac7118; fd306e163 is in it, the later commits of that branch are not). Affected tests 85 files pass, smoke 0, both builds. Eight trips, ours / live, seconds: bike 142 / 146 (BUG-595 cured), pickup 179 / 173, dump truck turned-back on both (its drive to (100,-22) 77 / 77), low-loader haul v7 506 / 472 hauled on both, tractor out and home 285 / 258, helicopter 183 / 182, e-scooter 56 / 55, grain truck lost then (BUG-602, cured in 10). Vehicles touch nothing in any.
8. fix/la-surf13 99fb9fa3 merged (f871ad72e; js/followcam.js by hand: both sides). Affected tests 140 files pass, smoke 0, both builds. One whole surf by la-surf-will.cjs WANT=1: board back, $18, nothing left behind, 0 page errors. la-surf-solid.cjs PART=all as Classic and as ember: 0 page errors, ember at most 2.0 cm. LA outings that are no surf: penthouse 933.6 s and sky lounge 928.3 s on both builds, the stroll done (it throws dice for where he goes: with seed 7 the station, where he stands already, 2.6 s; no loss).
9. The touches of the jobs not compared yet belong to Update 4 checker #1 now (stopped here, nothing usable).
10. BUG-602 cured (ad65da570), see .claude/tasks.md: every farm vehicle and tool beside live. New jobs round:* in the list. Affected tests 57 files pass, smoke 0, both builds. A trap: after a hit at a gate or door ask the map (vsPoseHits along the line), it may remember the leaf shut. After the farm merge play round:pickup (lost here, good on fix/farm-join5).
11. fix/farm-join5 03c6aefff merged (89310de74). Affected tests 427 files pass, smoke 0, both builds. Live's old saves with LA (new game, saved in LA, FARM=whole, FARM=half in scripts/live-old-save.cjs): the same after loading, 0 page errors. All round:* as before the merge, the pickup good now. One whole surf good. Farm jobs beside live: all played end true but BUG-608, round baling (LOST, for Farm join #5).
12. fix/farm-join5 50b0834b6 merged (c5e4ec6a6). BUG-608, 603, 604 cured (9757036cb), what and how in .claude/tasks.md. Affected tests 123 files pass, smoke 0, both builds.
A trap: a probe that calls vsBoxes or performance.now shifts what is measured when; wrap a function that is called anyway (vsMeasure, manPlanJob) and only write down.
Left as it is: runWeldJob 0.13 / 0.06, haasvs1 0.07 / 0 (two frames, not played again), asphalt plant 0.60 / 0.50 (his shin at the edge of the aggregate plant's control slab at (183.1,-86.3), 0.43 s). Pickup's oil change 2.27 s, live not measured.
## Open
fix/cab-skins when the coordinator names them, then step 4 of the job (every job with --touch 1 from its beginning, the 80 trips' touches, old saves, frame times) on the final build only.
## Tools added
film3.cjs (pictures from the moment his title says so, with hand distances; JOB=, see its head), getjob.cjs.

# Before: Update 4 join #4 (2026-12-28), branch trial/update4c. No PR, no AI lines
Live = main js of 07e3465c. LA on, seed 7 unless said.
## Done
1. BUG-582 orchard spraying: 516 to 517 s (live 525 when it finishes), nothing touched, apple and cherry seeds 7, 11, 23. See .claude/tasks.md.
2. fix/play-finds2 merged (831bbc14). Affected tests after the merge and after the spraying: pass. The coordinator said it runs smoke, builds, old save, full npm test on f1d19c58.
3. scripts/all-jobs.cjs: --touch 1 (what he and vehicles stand in, by job), --seed; "turned-back" and "machine out of reach" count as failed now (they counted as good: a loss was missed that way). In a group metres added up before this commit: compare metres of plays alone only.
4. Every job has a play on both builds (every-job-n7.json, mixed builds). Slower LA ones settled: the surf is real new time in the water.
5. c3f8f626 friends step out of a moving machine's way (js/companions.js): tests pass, NOT proven in a play. The forklift touched "Robot friend" only in its group; alone neither build touches.
## First of all (coordinator, 2026-12-28 08:09 and 08:13 UTC), NOT begun
a. Merge fix/whole-roads 8d6dcf7f, then fix/quarry-shift 997fd72a (both READY; its handoff is fix-quarry-shift.md). Affected tests with --base.
b. scripts/all-jobs-list.cjs starts quarryShift bare, without quarryBusy and quarryJobActive: the watchdog can let him go mid-drilling. Cure that in the check.
c. On the merge once each: a quarry shift with LA (BUG-586), asphalt plant (the bitumen heats 5 game min by itself now), the forklift's group, pickup after the bike (settled below: no loss), and trip:bike alone (BUG-595).
d. Then the long touch run on that build, from its beginning.
## Open, in this order
1. trip:pickup is NO loss (settled): it gave up only after garage:body pickup, which leaves the truck broken (oil 100). Played as body, bike, pickup, live and ours both turn back at once. After the bike trip alone both finish (190 / 178 s). Same way: groups must be made up alike on both builds, or --group 1.
   Small, on both: a broken-down truck makes him say "I can't get over to the pickup truck from here", which is not the reason.
2. BUG-595 trip:bike alone 207.9 / 146.4 s, seeds 7, 11, 23 alike. All of it on the way home from (-160,-143): along the open road he plans one short manoeuvre after another (notes loop-none, manoeuvre-planning, rig-loop len 8, manoeuvre-done, route, again), about 2 u/s; live does two and rides on. all-jobs-lp.cjs shows it (--only '^trip:bike$', field lg). Not cured, cause in js/driving.js or js/manoeuvre.js not looked for. After other jobs it is 159.5 / 157.2.
2b. makerWeldRun: the unnamed thing is the welding table's top (2.4 x 0.05 x 1.4 at (50.7,1.58,-24.7)). He stands at (51.42,-23.7) at "Fitting part 2 of 5" with his trunk 7.3 cm in its edge, 7 s; live's probe (one play) does not have it among its longest. One seed. Not cured; look at where weldWalkTo('fit') stops.
3. garage:oil truck: he 5.37 s on ours, live not read (yours). touch-n10-alone.json: the batch as far as it got (17 of 36 or more), go on with it. Forklift: replay in its group (do:... as in touch-n9-groups.json) before it is called cured.
   runWeldJob 0.16 / 0.06, runAsphaltPlant 0.60 / 0.50, haasvs1 0.07 / 0. For others: returnVehicleHome, drive:bulldozer, garage:oil truck (he 5.37 s on ours, live not read).
4. The touches of the rest: touch-n9-groups.json holds the first part (131 pairs). Go on: put it as <out>/results.json, e3.sh. Never stop it in the middle: cut groups give false losses (seen: four). Then all that is worse alone, --group 1.
5. BUG-586 quarry:shift (live too), BUG-583, BUG-511.
6. The 80 trips' own touches (0.09 s, 0.26 with LA, must be 0): not begun. tab.txt with q.sh and tab2.py (put the build's name in).
7. Branches still to come: fix/farm-join4, fix/la-surf13, fix/whole-roads, fix/cab-skins. Then step 6 of the job on the final build only.
Flag jobs over 30 % off in seconds or metres either way (rd.py does), and look why.
## Tools
setup.sh, then copy trial-update4c/ over t/. spr.sh out js build seed la. rd.py <results.json> [regex]: lost, won, slow, differs. pairs.py: touches worse than live.

# Before: Update 4 join #3 (2026-12-25), branch trial/update4c (from trial/update4b 54d8792a). No PR, no AI lines
In it: fix/solid-vehicles32 69557338, fix/farm-join3 ddffe0b2 (merge 27e44a48). The coordinator's full gates on 27e44a48: 5292 pass, 2 fail (a test, cured by the coordinator in e3a8a022), smoke 0, both builds and an old save good. After it only task list and handoff.
## Done
1. BUG-570 quarry step 5: with LA true, 1895 game s (seeds 7 and 11, they play alike); without LA true, 2489 s, first try. Nothing touched by a vehicle. js/quarrymachines.js QM_PARK_LA (both machines (-80,-180), (-95,-180)); js/vehiclesolid.js vsLandAgain and js/lowloader.js llLookOver: outside the valley's grid the map of drawn things never learned of what was built later (the topsoil bank). The play must take the glove post away when it goes back to stage 3 (done in trial-update4/q5.l). Played before 69557338 and the farm.
2. BUG-569 is no fault of the game: never low in a drawn picture (354 here, 230 on live). Only the paver looked at. scripts/live-old-save-park.cjs corrected, NOT run since the correction.
3. Tow from (20,-30): towed in, 0.48 u off (js/maintenance.js MAINT_LIFT_ASKEW, tests/tow-askew.test.js). (40,-28) is in the Workshop's wall, no real place; at (40,-30.4) the tow truck gets there, he cannot walk to the wheels and leaves it. Not played with LA.
4. Dark corner at the weighbridge: the haul road's end stuck out under the deck; it ends at the deck's foot now (js/sitedata.js). Pictures looked at (Balanced, noon). The quarry shift was not played to its end since.
5. scripts/all-jobs.cjs --la 1: every job with LA.
## Every-job check with LA, build before 69557338 and the farm: 513 of 558 plays, 246 jobs on both builds (every-job-n6.json)
In a group: 13 or so looked worse. Alone on 27e44a48 beside live (alone-n9.json), one play each, 15 jobs: none lost. Oil change 782 / 778 s, AltMill 833 / 830, asphalt plant 413 / 410; EDM, EBM, DED, FDM, LOM, MSLA equal; weld 437 / 426.
Slower by over 10 %: disposeItem 59.4 / 52.9, drive pickup 41.2 / 36.4 (his hand on the door as he gets in and out, traced), trip dump truck 42.1 / 37.8 (it turns back on both). disposeItem and the dump truck not traced.
Touches: the every-job tool does not measure them. NOT DONE.
Farm jobs on 27e44a48 beside live with LA (farm-jobs-n9.json): 31 jobs on both; bottling milk 109 / 1213 s; FeedReview 110.5 / 99.6 (+11 %), eggs 338 / 309, hens 118 / 109; all else within 8 %.
## Open, in this order
1. LOST: farm2:SprayOrchard apple and cherry with LA (live 525 s true), before and after the farm merge. farmWaiting "a clear approach to the field". Traced alone (so.l, DAY=130): ours gives up at 210 s, live too, at 638 s. His way round the orchard's north-east corner has a point at (380.2,-161.2), 1.5 u from the pump house's west wall (x 381.68, roof edge 381.1, z -165.7 to -159.9): 'no-room-to-turn' at (379.3,-160.8). Look at js/farm.js farmApproachStrip (1268): that point further west or north. The strips come in another order on ours than on live.
2. Not in the results yet: 'farm2:Pick cherry', farm:from the start, farm2 plan, farmland:*, farmbuild:* on the new farm; the last 45 plays of the big run: 22 LA outings (la:stroll, la:shop:*, la:pier, la:coast:*, la:downtown:penthouse) played on one build only and 11 more jobs on neither (the tool lists them); then quarry:shift alone with a longer cap, walk:disposal_pit 66 / 6 s and own:workshopOnMyOwn 888 / 33 s alone: the first by where he stood, the second by what he chose, both NOT checked.
   Go on: put the json as <out>/results.json, same command, --out <out>; it goes on from there. Take out entries that begin with PAGE first.
3. Merge fix/play-finds2 (BUG-575, 576) and what the coordinator names (Farm join #3's additions, fix/la-surf11, fix/driving-end). After each: affected tests, smoke.
4. BUG-571 excavator to (100,-22) with LA: rig stuck at (87.8,-47.7), 91 u short, watchdog fires (live gives up earlier).
5. BUG-511 mountain bike: not worked on.
## Not run
Jobs without LA; trip table's second play; trips past the farm; old saves after the joins by me; frame times (yard, Workshop, farm, LA beach; High, Balanced, Low).
## Tools (trial-update4c/)
setup.sh of trial-update4 first, then copy these over t/. pj.sh out js build la (PREP=farm|quarry). tw.sh tag build: both tows. job.sh list (DAY= day of the year). df.py: what differs so far in a running every-job check. Command: node scripts/all-jobs.cjs --site b/n --main b/live --la 1 --jobs 4 --out <dir>; suspects alone: --group 1 --only '^(...)$'. A watcher in the background is stopped after two hours: start the run itself with nohup.
