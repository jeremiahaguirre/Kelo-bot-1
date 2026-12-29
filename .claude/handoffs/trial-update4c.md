# Update 4 join #9 (2026-12-29), branch trial/update4c. No PR, no AI lines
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
## The ten long farm entries: RUNNING in parts (dL, on 4cc103075; all-jobs goes on from results.json, but a run that is killed leaves "PAGE" entries: take them out first)
So far, ours: harvest true 1064 s (live 1250.6), grade true 2871.6, clear 3434.7, drain 5531.7, lane 1732, fence still at it at 6000 (live not played yet).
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
harvest 1064 / 1251 s, grade 2872 / 2868, clear 3435 / still at it at 6000, drain 5532 / 5549, lane 1732 / 1897; fence still at it on BOTH at 6000. He touches: 0.07 / 16.17, 0.60 / 1.19, 12.61 / 9.08 (all of it climbing into the bulldozer, with Cab skins #6), 0 / 1.83, 1.28 / 29.81. Vehicles: grade 2.53 / 2.37: the check's own fault, on both: the soil sheets (farmSoil:f3) of fields it had laid out and taken off the list again lay there still; prep 'farmbare' lays out none now (scripts/all-jobs-list.cjs), to be played. Drain 8.6 / 11.63: the excavator through the stones shoved out north of the farm (farmStones, z -351, x 395, 449, 503, 558, 613), live the same: a find, NOT cured. Lane 0 / 3.43. NOT played: farm:from the start, farm2:haul square bales, the fence to its end. A background run ends after two hours: play them one by one.
## In work (coordinator, 08:29 UTC)
1. Touches: see above.
2. machine:pcbmill was "not-ready" on both: a new game's circuit board line is not in its place. scripts/all-jobs-list.cjs now has prep 'line' for pcbline, pcbmill, laser (all of the line placed before the Workshop is built). NOT played yet.
3. farmland:fence once to its end on both, with a high cap.
4. final.sh: jobs step tried with ten entries, runs to its end. trips, saves (TRIPS=v1a, SAVES=X=1) and frames (WAYS=ab1 AREAS=town) NOT tried yet. says-nothing.txt: 29 entries that prove nothing, with Every job #2.
What is next: "Next, for join #9" below.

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
