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
