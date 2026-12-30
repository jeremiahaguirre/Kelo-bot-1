# Camera #21 (2026-12-30), on fix/camera-out6. READ FIRST. READY: TESTED SHA 038e69c5 (after it only notes)
In it: trial/update4c efcf257c. Live = dd79b23dd. On 038e69c5: affected tests 127 of 127 files (base efcf257c), build:site, build:web, smoke 174 models 0 page errors 0 local 4xx, live's six saves 0 page errors, farm and quarry records the same. Full npm test NOT run.

## Done
- The low-loader that "hung": the GAME, not the harness, and NOT the camera (trial 21ab287a the same). From its home (-5,-84) to (57,-28) js/lowloader.js articWayJob finds no way (362,297 steps, 0 points, about 60 game seconds each), again and again from further back. Live drives off. Sent to Find a way #4; NOT cured here.
- Turning beside a building the lens is on its way over it before the turn takes it there (fcamRigLift looks along the turn too): grain truck 97.4 -> 100 % in the open, its two pumps there gone.
- A tool he backs up to is seen with the vehicle as it stands now (FCAM_RIG.near): before, 50 u off for a quarter of a minute after the wagon was on.
- Off the forklift inside, the next ride (train) is not framed as in a room.
- Whole in the open on 038e69c5 (one run each): pickup, 180 hp tractor, grain truck, mixer, excavator 100. On 9efc681e: grader 100, screening plant 98.5.
- At work, whole % of all seconds seen, climbing left out (work.cjs; live / new): bulldozer clearing 99.4 / 100 and combine harvesting 0 / 100 (drive table, while driving); excavator 99.1 / 98.0; paver 85.5 / 96.7; hay wagon 58.9 / 95.0; airplane's trailer trip 0 / 94.8; balloon 0 / 92.3 (in the open 100 later); trailer v8 52.7 / 97.2; v9 new only 96.0. These on builds before the last merge (new2, new4: 6df57c78 and just before).
- Train: ran in at home and he got off, looked at. Sheet: camera-out6/working-sheet.jpg, eight pairs, the same moment of the job, not always the same second.
- No crane he sits in: only overhead ones worked by remote on foot (js/planetrip.js, js/weldcrane.js), left as they are.

## Open
- Forklift in the Workshop still about 77 to 85 % whole: cut at doorways, in the lift, and for 3 to 5 s where it stands with its back 3 to 4 u from a wall (41,-10). Tried: the lens to one side there; a 17 s cut in the annex came of it, taken out again.
- Hitching the hay wagon in the farm yard: the farmhouse is 12 u behind it, so it is seen from high up and a roof edge covers the wagon's end (in the sheet, said there).
- Airplane's trip: cut 1 to 2 s at two building corners.
- Paver laying mat, a bale being lifted: NOT seen (the paver was seen driving; the loader hitching and pulling). v11 needs snow, v12 did not start ("waiting-for-gear").
- One picture on foot in LA was nothing but wall (trainl-new4, about 510 s); not looked into.
- Camera on foot was 0.05 ms over live (#20); not timed again. Points 3 and 4 of the old task (3D printer, NetNode, his face): nothing done.

## Tools
drive.cjs --tell 1 (where a hung run stands), --realms 1 (searches by the real clock, each told). work.cjs <rig dir>...: machines that stand and work. boxwatch.js works on live, tells the box of what the lens struck. la.sh train with PRE="window.__back=1;" and 760 game s for the way home. --big --from s with ride.sh for pictures.

# Below: Camera #20, older
# Camera #20 (2026-12-30), on fix/camera-out6. READ FIRST. NOT READY. Game code 4840226f (after it only a test and notes)
In it: trial/update4c 21ab287a and fix/smooth-play4 09cd03ae9. Affected tests, build:web, smoke, live's six saves, full npm test: NOT run on this code. Run: tests/follow*.test.js 93 of 93, explore-arm-kept 5 of 5, follow-whole-vehicle 9 of 9, build:site.

## Done
- On foot, farm yard, High (cost.cjs, 5 rounds in turns, before the forklift's changes): camera 0.242 ms, live 0.195 (0.316 before): NOT quite live's. Worst frames 1.9, live 16. Whole frame 12.57, live 12.42; draws about 435, live 400 to 473. The "930 draws" were in part cost.cjs's own fault: its clock ran ahead while the other builds had their turn, so nothing was joined (cured). Camera #19's whole-frame numbers carry that fault.
  js/explore.js: a big group is walked by its parts (exploreArmParts), near ones every 3 s, far ones every 30 s; list on foot at home once a second. js/followcam.js: things asked for their place every 6th or 12th frame; room checks only near a room; fades ask what is near the line.
- LA in a Kuber (cost.cjs --only kuber): camera 0.365 ms; live 0.67 and 0.46 in the only two spells it followed him. The rides went to different places: a rough comparison, no more.
- Forklift inside the Workshop: the whole-vehicle view NEVER worked there (his clip is 'drive', fcamSits asks for 'sit'). Cured (fcamAtWheel); indoors it fills more of the picture and goes no steeper than 0.36 over the usual, else one saw only its roof. The on-foot room rules let go at the wheel (it hung at 2.8 u for 8 s). Looked at: whole and from behind in nearly all pictures; by the strict corners 73 % (76 in the open), 13 pumps, drawn in at the doorways (nearest 3.3 u). Live there: no numbers, boxwatch.js gave none, not looked into.
- At work, one run each (ride.sh part:<name>): combine harvesting (fieldharvest) 100 %, 0 pumps; 55 hp loader tractor hitching and pulling the hay wagon (jobhaulround) 96.9 % in the open, cut for about 3 s as the wagon is hitched. It had not yet lifted a bale.

## The table: camera-out6/table-4840226f.txt (24 vehicles, live beside new)
- UNDER 98 % in the open: mixer 94.7, 180 hp tractor 97.4, grain truck 97.5. Live is 0 for mixer and grain truck, but 100 for the TRACTOR: there we are worse.
- Pumps away from climbing: grain truck 2 against live's 1: more than live. All others the same or fewer. Counting those round climbing in and out we have more on several (mixer 3 to 1, tandem roller 3 to 0, grain truck 3 to 1, combine 3 to 2, tractor 2 to 0).
- No new numbers: grader, screening plant (the --home 1 run of new did only the low-loader, 100 %, then time was up after 904 s; live did all three in 167 s. WHY is not known: look first whether the low-loader's way home hangs). Crusher: live stood still.

## Left
1. Why that run took so long; grader and screening plant; the three under 98; the grain truck's pumps.
2. At work, live beside new: dig.js, pave.js, bulldozer (part joblandclear pushes trees; m11 does not push), loader lifting bales, crane. The cranes I found (js/weldcrane.js, js/planetrip.js) are overhead ones he works by remote ON FOOT; no crane to sit in was found, so "on foot unchanged" applies. Say so to the coordinator.
3. Airplane's trailer trip, balloon, trailers (v8, v9, v11, v12). Train running in at home, getting off.
4. working-sheet.jpg: NOT made. Then the checks named at the top. Points 3 and 4 of the old task: nothing done.
5. Camera on foot 0.05 ms over live: what is left is in fcamOpenSide / fcamFill / fcamWayRound, which live does not have.

## Tools
cost.cjs new: --settle s, --count 1 (calls a frame, what moved, what was walked), --prof 1 (each function with all under it), --only kuber. boxwatch.js knows the forklift inside. ride.sh needs S exported. Two drive.cjs at once: about 9 min for all vehicles.

# Below: Camera #19, older
# Camera #19 (2026-12-30), on fix/camera-out6 (from fix/camera-out5 74c7ae16; trial/update4c e2d81eb is in it, the newer 21ab287a is NOT). READ FIRST. NOT READY: see "Left"
Full npm test NOT run.

## Built
- Setting off (js/followcam.js fcamSitsDown, js/followrig.js fcamRigSetOff, fcamRigGoing): the lens leaves his door in the last 1.1 s of his climb (at most 35 % of it), first far enough off to see all of it, round behind meanwhile, one move with a soft start and end, 1.2 to 2.8 s. The grain truck is whole 0.6 s BEFORE it rolls. This changes the end of the getting in: he is seen taking his seat from further off. Jeremiah should see that.
- Pumping: what the lens looks at ran on past a vehicle that braked (2 u past a scooter): held within 5 % of the distance (fcamRigHold).
- A wall behind it: over it sooner, and looked for where the vehicle will be in 1.2 s; two steeper heights (0.75, 0.95 rad), further off when steep; with none free the one with most room; not drawn in while it is on its way up (FCAM_RISE_S).
- A parked neighbour on higher ground inside its box counted as its load, and the box grew (snowmobile seen from twice as far): what does not come along is thrown out (R.along).
- Train: comes forward to the platform only when it all but stands (LA_TRAIN_CAM.near 2.5).
- Cheaper: js/explore.js keeps each group's solid meshes 1.5 s (exploreArmPick; so a new thing can take that long to be solid for the lens, before 0.5 s); followcam.js: 8 numbers of a matrix compared, not 16; fcamStretch: long rays ask only what is near the line between him and the lens; fcamFill leaves out what is out of reach.

## Frame time (cost.cjs: three builds in one browser taking turns ABC CBA, same line and speed, High, GL draws counted but not drawn, so NOT the graphics card's time). Median of 4 rounds, ms a frame
| | live | update4c | new |
|---|---|---|---|
| camera, road (pickup) | 0.759 | 0.586 | 0.476 |
| camera, farm (180 hp tractor) | 0.321 | 0.334 | 0.347 |
| camera, on foot, farm yard | 0.248 | 0.388 | 0.381 |
| frame, road | 27.2 | 27.2 | 17.0 |
| frame, farm | 15.6 | 15.4 | 16.1 |
| frame, on foot | 16.7 | 24.3 | 25.9 |
- Rounds scatter by 10 to 30 %. The road's 17 against 27 is mostly the view: 393 draws against 975.
- ON FOOT IT IS STILL DEARER THAN LIVE by 0.13 ms, as update4c is: 91 things near him there against live's 28. NOT brought down as asked. The frame on foot is 8 ms over live in update4c too (930 draws against 396): not the camera; for Smooth play.
- LA in a Kuber: NOT timed. An earlier table of mine was worthless (he was not where he was led); cost.cjs now says WORTHLESS when the lens is not behind him.

## Whole in the picture (drive.cjs, ride.sh; Low). NONE on the very last code: grain truck, snowmobile and 55 hp tractor one small change before it, b and the others on earlier builds of this branch
Whole % in the open: before -> now. Pumps: all (of them not within 4 s of his climbing in or out)
| vehicle | open % | pumps | | vehicle | open % | pumps |
|---|---|---|---|---|---|---|
| screening plant | 88.9 -> 98.6 b | 0 | | mountain bike | 97.7 -> 97.8 b | 0 (3 before) |
| mixer | 93.4 -> 100 b | 1 (0) | | scooter | 97.8 -> 100 b | 2 (0) (5) |
| grain truck | 96.5 -> 97.7 to 99.0 | 3 (2) (4) | | go-kart | 96.8 -> 100 b | 1 (1) (4) |
| crusher | 96.6 -> 100 b | 0 | | snowmobile | 99.2 | 2 (2) |
| combine | 97.0 -> 98.4 b | 3 (1) | | wrecker | 97.8 -> 98.9 b | 2 (2) |
| pickup, tractors 180, 450 b, 55 hp | 100 | 0 | | dump truck, excavator, paver, rollers, forklift, helicopter, rowboat b | 100 | 0 to 2 (0) |
| bulldozer b | 100 | 2 (2) | | low-loader b | 100 | 0 |
| grader b | 97.8 | 2 (2) | | airplane in the air b | 99.6 | 0 |
| balloon in the air b | 100 | 0 | | canoe or kayak (part v15) b, rowboat off its trailer b | 100 | 0 |
| pickup with the snowmobile trailer (part v11) b | 100 | 5 (0) | | excavator digging, paver paving (while driving) b | 100 | 0 |
| Kuber b | 100 | 0 | | train to LA / and back b | 98.3 / 98.8 | 0 |
- UNDER 98: grain truck in one of two runs, grader, mountain bike (just). Bike and grader pump or are cut where it turns close by buildings.
- Live by this new harness was NOT driven again (he is now taken in by the game's own drive), so "none more than live" is NOT proven; live's old count was 1.
- Excavator at work: looked at in pictures, from behind, still while the boom swings. Paver looked at too; the mat behind it was not to be seen on that concrete.
- Train, looked at: LA arrival, getting off seen from the platform, setting off home, tunnel, slopes. Its last way forward to the platform is some 70 u in about 2 s. The arrival AT HOME was NOT looked at.

## Left
1. On foot in the farm yard: 0.381 against live's 0.248 ms. LA in a Kuber: time it.
2. Not driven: airplane's trailer trip (part planehaul-ws-a needs far more than 200 s: by then he was only taking the wings off), crane, loader, forklift inside the Workshop, tractor with a tool on (drive.cjs --hitch disc).
3. The table live beside new, both by this harness, on one sha. The train running in at home.
4. The sheet camera-out6/working-sheet.jpg: NOT made (excavator digging, paver, airplane, balloon, trailer, train arriving; live at the same second).
5. Live's six saves: NOT loaded on this code. Merge trial/update4c 21ab287a.
6. Points 3 and 4 of the old task (camera-out4.md): nothing done.

## Checks, on the last code
446 affected files (base e2d81eb9) whole: 4224 of 4224. build:site and build:web, smoke 174 models 0 page errors: the same js. New tests in follow-whole-vehicle: neighbour and load, braking, setting off (the neighbour's fails without the cure).

## Tools (camera-out6/)
cost.cjs <out.json> <site>... --save farm.json [--only road|farm|foot] [--rounds 4 --secs 6] [--detail 1] [--prof 1] [--shot 1]. drive.cjs as before; low-loader, grader and screening plant need --home 1 (the grader stood still there too: part v3b). ride.sh <site> <out> part:<name>|<scene.js> <s> (balloon.js, dig.js, pave.js). why.cjs <dir> <name> cut|spells|pump: why it was cut. la.sh kuber|train. farm.json: fix-farm-work5/built.json.gz.
