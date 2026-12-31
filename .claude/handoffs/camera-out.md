# Camera #4 = Camera inside #4 (2026-12-31), on fix/camera-inside4 (from fix/camera-inside3 e73c656b1). READ FIRST. READY 2: TESTED SHA 3f23b0bc40f730581945c18623a3794b813ac2dd (after it only notes and tools)
Gates on it: affected tests 398 of 398 files (base 0a9eb1b47), build:site, build:web, smoke 175 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. Live = main's code dd79b23dd. Full npm test NOT run.
## 1. Pumping (js/followrig.js, js/followcam.js; tests follow-whole-vehicle, follow-pumping)
- Cause (mixer): it set off beside the museum, the lens went out into the wall, was drawn in to 6 u, let out to 26. Now the set-off asks first how high it has to be behind there (fcamRigLiftFor) and rises over it before it is far out (fcamRigGoUp).
- Any vehicle: drawn in at once; each time it is drawn in again soon after being let out it waits twice as long before going out, 0.5 to 4 s (V.pumps, forgotten at a fifth of real time). The cap in V.hold had thrown that away before.
- The lens at the wheel: at most FCAM_RIDE_TOP 22 u/s in all, or 4 u/s over what he drives (its speed smoothed, V.goes), pushes off walls counted in.
180 s driven each, Low, one play, live / now. Whole % ; pumps ; frames over 0.8 u:
pickup 84/100; 5/0; 0/0. combine 0/99; 96/0; 0/0. 180 hp 94/100; 2/0; 0/0. 450 hp 0/99; 2/0; 0/0. 55 hp 86/100; 2/0; 0/0. grain truck 0/99; 2/0; 0/0. dump truck 2/100; 1/0; 0/0. mixer 0/100; 2/0; 0/0. wrecker 0/100; 2/0; 0/0. excavator 98/100; 9/0; 0/0 (live 72 s). bulldozer 96/100; 3/0; 21/0. paver 77/100; 0/0; 0/0. single drum 89/100; 1/0; 0/0. tandem 100/100; 0/0; 6/0. snowmobile 100/100; 8/0; 1/0. bike 88/100; 4/0; 0/0. scooter 98/97; 2/2; 0/0 (45 s, then no way, both). go-kart 98/100; 14/2; 11/0. forklift 99/100; 6/0; 0/0. grader 0/100; 2/0; 0/0 driving. screening plant 0/99; 43/5 (4 of them the view of climbing); 0/0 driving. jaw crusher: live never drove; now 100; 0; 1 (0.91). helicopter 30 s 100/100; 1/0. rowboat 74 s 71/100; 0/0. Kuber in LA, one ride, 100/99; 1/0; live over 10 getting in and out / 0.
Played on 4575623215 (home vehicles), later builds: pickup, mixer, combine, go-kart, flight, boat, Kuber. Not played again on the tested sha; the last commits after them touch the speed cap at walls (pickup played 63 s) and see-through shaders. The big steps of grader and screening plant at the start (to 138 u) come as the test puts them 175 to 200 u away under him: taken for the test, not proven.
## 2. Oil change, wrecker's nose (one play each, High, seed 7; plays scatter)
| | live | now |
|---|---|---|
| oil change 700 s, head / hands / jumps | 2.6 / 1.7 / 13 | 2.1 / 2.2 / 0; no spell over 0.3 s |
| wrecker 260 s, head / hands | 1.6 / 0.9 | 1.9 / 0.2; its nose 0.8 s once, 0.4 of it the rule that it stays solid (BUG-687) |
Cure: see-through shaders of a vehicle he works beside are made as he stops there (fcamBesideReady). Tried: hands seen through after 0.1 s instead of 0.2: 3.7 s, worse, not in. Still 10 frames of 0.75 to 0.77 u while towing, and one of 0.99 u at 38.4 s (a 50 ms frame of the test).
## 3. His belt (js/seatbelt.js SEATBELT.shares, seatbeltShare, seatbeltInHead; tests/seatbelt)
It crosses his shoulder as far out as it takes to be 2.5 cm clear of his head. Of the eight heads: Spark, Glacial Frost, Solar Flare, Explorer, Arctic Rescue, Kuber VIP nothing in the head; Ember (5.7 cm) and Autumn Maple (4.6 cm) one ring of the band named, the same wherever the strap lies: a horn or leaf by the head, I think, not proven; in the pictures it lies outside the head. From behind Ember, Autumn Maple, Spark, Explorer looked at: strap clear. The cloth and feather skins as in #3; Solar Flare's right arm 7.2 cm and Glacial Frost's 6.4 named. Not shown to Jeremiah.
## 4. For a driving machine
- LOW-LOADER: the test's setting, no loss shown. Its own job `haul:paver far` (all-jobs, alone, live beside this): true on both, out 545 s (live 542), home 600 (615), low-loader back 0.5 u off (0.3). Only drive.cjs --only 'A low-loader' --home 1 --legs '[[57,-28]]', seed 7, alone and empty from its parked place, does not set off in 545 s of real time (live drives 44 s): js/lowloader.js articWayJob, as #21 noted.
- BUG-781, put 1.8 to 2.5 u on in one frame: drive.cjs --only pickup --drive 25 --legs '[[57,-28],[46,3.87]]' --snap 1, seed 7, second leg, 126.7 to 128.2 s at (60.35,-32.79). js/vehicles.js vehClimbFrame puts state.botPos back to the end of a climb each frame for 1.5 s, while the drive already moves him on from below (58.62 to 58.17,-32.87): so the truck stands still, and as the climb ends it is where the drive has got to. The second leg begins with him still in the seat (stayIn without `seated`); whether a job of the game does that is not looked at. Also in live (pickup at 100.9 s).
Tools (camera-inside4/, put your scratch folder in for SCRATCH): drive.cjs (--drive, --legs, --snap), all.sh <build> <tag> = all 25, about 25 min; tab.cjs (put it in SCRATCH) <tag> <tag>; pumps.cjs; det.cjs <play> <from> <to>.

# Camera inside #3 (2026-12-31), on fix/camera-inside3 (from fix/camera-inside2 2a09acdbb). READ FIRST. READY 3: TESTED SHA 3a915b08b52c3f628fa075b5b859196bcf59a84b (after it only notes and the picture)
Gates on it: affected tests 398 of 398 files (base 0a9eb1b47), build:site, build:web, smoke 175 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. Live = main's code dd79b23dd. Full npm test NOT run.
Picture: camera-inside/belt.jpg (him belted in; not yet shown to Jeremiah). The lens's place in both cabins is untouched.
## 1. The rest for update 4 (js/followcam.js fcamBesideHides, js/followrig.js fcamRigGoAt; tests/follow-hidden-by-his, follow-whole-vehicle)
One play each beside live, High, seed 7 (scatters between plays):
| point | live | before | now |
|---|---|---|---|
| wrecker's nose, head hidden | 0 s there | 1.9 s | 0.9 s: the line to beside his shoulder went past the nose, now his head itself is asked, and the see-through shaders are made while it waits. 0.4 s of it is the rule that a vehicle he walks round stays solid (BUG-687) |
| long rig sets off, most a frame | 0.76 to 0.78 (does not show the rig) | 0.95 / 0.94 | 0.77 / 0.79 by the trace (0.84 once by play-check, uneven frames) ; goCap 22 u a second |
| the 0.99 u as the wrecker sets off (38.4 s) | 0.78 | 0.99 | the same: one frame of 50 ms of the test's clock at 19 u a second, no jump of the lens. Nothing to cure |
| "out of the picture" 1.8 s hooking up the chain | 1.4 to 1.6 s, three times | 1.9 s | 1.9 s: play-check's `gone` is not he, it is the truck made see-through because it hides his head till the lens is round (BUG-761's rule). Left |
| museum, first 110 s, head | 0.6 s | 1.0 | 0.3 s |
| oil change, first 700 s, head / hands | 2.6 / 1.7 s | - | 2.2 / 2.5 s (hands: no spell over 0.5 s). For the list |
The five vehicles (driving-last3.md: mixer, dump truck, pickup, grader, wrecker), camera-out6/drive.cjs, in, off, stop, out, whole vehicle in the picture while it drives, live / now: pickup 98.7 / 100 %, dump truck 0 / 97.5, mixer 0 / 85.6, wrecker 0 / 94.3, grader 0 / 99.8 (from its own place, --home 1; from the tool's spot it does not set off, in live neither). Mixer: 5 pumps (1 not by the door), live 1. For the list.
## 2. The train on Low, ms a frame, two runs each, both orders (Follow / Inside)
READY 1: 285 / 279 and 277 / 268, again 284 / 276 and 285 / 278. READY 2's code: 295 / 283 and 283 / 277. So 2 to 3 % slower, about as much as two runs of the same build differ. Its seats are one drawing already and its racks and tables cast nothing already. In one run: plain seats and plain cabin together -12 %, the cabin's fittings are nearly all of that; seats' shadows 0, seats in full only near by 0, cabin cut in pieces culled behind the lens 0 (tried, thrown away). What is left is plainer fittings on Low, which one sees: NOT done.
## 3. His belt (js/seatbelt.js, its head says how; tools/blender/vehicles/helicopter.py; tests/seatbelt.test.js)
- No other vehicle had a worn belt: look.py `seat(belt=True)` and the trucks' seats only have a strap lying on the cushion. Another cab gets this one by the marks belt_reel / belt_low / belt_buckle and the parts ctl_belt / ctl_tongue in its model, and the two calls seatbeltOn / seatbeltOff (js/vehicles.js, now only for what flies). The balloon and the airplane have none.
- 3.1 s on, 2.6 s off. Right hand fetches the tongue, left hand takes it over (his arm is 0.46 m) and buckles. Rotor 0.00 turns till it is in; opened with the rotor still running down. Most in a frame: hand 6.9 cm, tongue 6.3 cm.
- Changed in the model: his reel is at 1.36 m (from 1.55 the strap went through his head), the buckle on the inner side, both seats' head cushions 4.4 cm narrower, the shell narrow behind them.
- All 30 skins looked at in one picture each, from the front, belted in: the strap lies on the outside of chest and lap. belt-check.js on the same: 3 with nothing inside (Tuxedo carbon_stealth, venice_pastel, cyber_synth), 11 skins at most 2.6 cm. NOT clean by the numbers:
  - under the chin, 2.7 to 7.0 cm into the head's underside: Spark, Ember, Glacial Frost, Solar Flare, Autumn Maple, Explorer, Arctic Rescue, Kuber VIP. Those heads rest on the shoulders, there is no gap for a strap.
  - open cloth, feathers, skirts (Twirl, Hollywood, Nebula Violet, Solar Flare, Aegis, Nebula, Autumn Maple, Sunflower, Obsidian, Aurora): 4 to 7 cm named. The check goes by the nearest surface's side, which says little at an open sheet; in the pictures nothing is seen going through, from behind NOT looked at.
- Frame on Low, one run each, before / with belt: Follow 279 / 283, Inside 312 / 312 ms. A whole flight in the view Inside on the tested sha: 0 page errors, 0 jumps.
- Not done: LA helicopter (not mine). Practice flights other than driveVehicle: belted at 1 u up without the hands.
Tools (camera-inside/): buckle.cjs <site> <out> [skin] films both; JS="$(cat belt-check.js)" node cabin.cjs <site> heli <out> 11 fast = the skins.

# Camera inside #2 (2026-12-31), on fix/camera-inside2 (from fix/camera-inside 2ad33e5fe). READY 2: TESTED SHA 46464f1b13518c92f7a6389a5d3b8066dbc5d74b (after it only notes)
Gates on it: affected tests 235 of 235 files (base 0a9eb1b47), build:site, build:web, smoke 175 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. Live = origin/main 10f29a7. Full npm test NOT run.
Sheet: camera-inside/inside-sheet2.jpg (three pictures, not yet shown to Jeremiah). The lens's places are the ones he said "Yes" to (2026-12-31); do not move them without asking.
## Train's inside (assets/models/la-vehicles/train-inside.glb, tools/blender/la-vehicles/train_inside.py; js/latrain.js laInside*; tests/train-inside.test.js)
- Coach seats (his backpack is clear of the back), folding tables on brackets, racks, rails with brackets, lamp strips with their own material (lampIn 1.05: 1.7 glowed), door leaves with real panes, yellow line at the sills. Seats' places, doors and poles unchanged. Fetched before the train is built (2 ms to read, 4 ms to open once); a train is built in about 10 ms (about 20 to 57 before).
- Full shapes only near the lens (laInsideNear, 7.5 u), plain ones (seat_far, cabin_far) else. insideCam: `order`, `shell` (parts nobody in there sees: not drawn, shadow kept).
- Outside, changed: one looks through the door panes into the car; black rubber round leaves and panes; the piers beside a doorway end at it.
## Helicopter's inside (tools/blender/vehicles/helicopter.py)
- Light lining, tan seats with belts, padded wall, headset, rubber beads (no blue at the windows). The panel is a low desk that slopes to him, so its dials show from the approved place. His seat's shell and belt ends are the part ctl_seat: it slides with his seat (js/kelo-cab.js keloCabSlideSeat).
- Seen from outside through the glass: lighter lining, tan seats, the lower panel. Paint, skids, rotor unchanged in the script, but the mast fairing's lid under the roof, which came through it, is gone.
- `fill` (js/insidecam.js): daylight given back by the lining only while the lens is in there. On Low its glass is not drawn in the view.
| ms a frame on Low, no graphics card | before | now |
|---|---|---|
| helicopter Follow / Inside | 231 / 269 | 227 / 254 |
| train Follow / Inside | 223 / 220 | 236 / 224 |
The helicopter's Inside stays 12 % over Follow with the town in its picture: taking the whole cabin out makes it slower (+36), it is the town outside that costs. The other way round was not measured again. High not measured again.
Played whole on 46464f1: train to LA and back, 171 s in the view, head hidden 1.4 s in all (READY 1: 1.3), by pole or door frame as he goes in or out; home flight, 50 s, 0.1 s hidden; 0 page errors in both. play-check counts 4 jumps on the train's play, 0 on the flight; whether READY 1 had the same 4 was not compared (it noted 5 frames of quick turn on the way out). ride.sh: EVERY must be shorter than the game's seconds, or nothing is played. Skins looked at in both: Dragon, Park Ranger, Furnace: heads and backs fit; the Dragon's tail lies in the train's armrest.
Tool: camera-inside/cabin.cjs <site> heli|train <out> [hour] [level] [skin] [shots]: pictures in the cabin in half a minute.
## Left (READY 3): begun, only measured (on 46464f1, nothing changed for it yet)
Plays: camera-inside/mk4.py makes job-wr and job-near in SCRATCH (first put there: mkjob.py, q.cjs, one.sh with SCRATCH filled in, why.js, job-oil.x.js); then `one.sh <build> wr a 260 - 10`, `one.sh <build> near a 230 - 10`, `q.cjs wr-<build>-a 0`. Both end "towed".
- Long rig setting off, played: at most 0.95 u a frame (wrecker with the pickup, 150.0 s) and 0.94 (dump truck with the pickup on its chain, 64.3 s). It was 1.2. The unit test's 0.8 is the lens's own way; the rest is not looked into (the truck's own speed may be it: unverified).
- The wrecker's nose is NOT cured: head hidden once, 1.8 s (140.0 to 141.8 s, "Walking to the heavy wrecker tow truck"), by its body (paint, chrome, black). He was at 119.6,-25.3, the lens at 123.3,3.5,-20.2, the wrecker's box 107.3 to 122.5 by -24.0 to -20.0: he goes along one side, the lens is off the corner of the other. In sight.json the cause has faded: null, works: false, his: false. (The handoff before had twice 0.8 s there, in an earlier play.)
- One more in the wrecker's play: a jump of 0.99 u at 38.4 s ("Bringing the heavy wrecker"), not looked into.
- Seen in the near play: head 0.8 s behind the dump truck's bed at 44.7 s, and he is out of the picture for 1.8 s at 45.7 s, both "Hooking up the tow chain". Live not played beside it.
- Not begun: museum's head, oil change, the five vehicles (their list: "find a way #3", not found by name in the handoffs by me).

# Camera #24 = Camera inside #1 (2026-12-31), on fix/camera-inside (from fix/camera-out8 d1c072745 with trial/update4c 0a9eb1b47). READY 1: TESTED SHA d250d075066a2955735bc438335ca2998119e76e (after it only notes and the sheet)
Gates on it: affected tests 218 of 218 files (base 0a9eb1b47), build:site, build:web, smoke 175 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. Live = origin/main 73dd0b2fd. Full npm test NOT run. Sheet: camera-inside/inside-sheet.jpg (not yet shown to Jeremiah).
## BUG-773, the view "Inside" (js/insidecam.js, tests/inside-view.test.js)
- Fourth button and key I, only while he is aboard INSIDE_CABINS (helicopter, train). Another vehicle = one more line there (LA helicopter); the head of the file says what a line needs. The lens stands in the cabin's own frame; a drag turns it on its spot, wheel and pinch move it along near / at / far (all tested clear). Out after him by `out`, then the view before. A save keeps followCam, so it opens on Follow or Explore.
- He and the cabin are drawn first (insideDrawFirst): train on Low 330 -> 219 ms. Rain and snow are cut out of the cabin in js/matterstate.js.
- laCamFrame leaves cam 'alight' alone while the view is on: it ends that itself, the doors wait for it.
| played | result |
|---|---|
| home flight, whole (d250d07) | 50 s in the view, head hidden 0.1 s, no jump, picture never wall-filled |
| train to LA and back, whole (07f95cd; since then only draw order, material name, order of the rain's cut) | about 171 s, head behind the door's pole or frame 1.3 s in all, at most about 0.5 s at a time, only as he goes in or out; 5 frames of quick turn (0.13 rad) as the lens goes out after him |
| ms a frame Follow / Inside (no graphics card) | train Low 226 / 221, High 748 / 520; helicopter Low 235-252 / 269-293 with the town in Inside's picture, 596-607 / 293-296 the other way; High 575-656 / 523-592 |
| phones 320 and 390 wide | button 44 px high, row and bar keep their height |
Cured on the way: helicopter lined inside, slits at the wall behind the seats, mast fairing through the cabin's roof (tools/blender/vehicles/helicopter.py); train walls lined (the lamp's white patch), tables up to the wall, door sills.
Left, big: the train's seats are plain blocks, its door windows blank panels, his backpack goes through the seat back. Not looked at: other skins in this view, a gamepad, LA in the rain. BUG-774 (helicopter practice "no-room") is Join #20's.
## READY 2: begun, NOT gated (last tested sha is READY 1's). Follow GEMINI.md section 3 Blender rules
Done after READY 1:
- 0d5a65c: Follow sets off with a long rig in the time its way needs, at most 5 s (js/followrig.js fcamRigGoTime): 1.77 -> at most 0.8 u a frame in tests/follow-whole-vehicle.test.js (13 of 13). NOT played in the game, no other test run on it.
- LA's tower lifts: there are two only, Tower A (Sky Lounge) and Tower B (penthouse); bank and loft have none. Both played up and down on READY 1's build, 420 s each: head hidden 0 s, jumps 0. Nothing cured, no camGone added; js/latrip.js there is untouched, so fix/la-penthouse2's lines join as they are.
Next, in this order (the coordinator, 2026-12-31 04:31 UTC; the camera's place is approved by them, the insides are not good enough so close):
1. TRAIN inside, Blender by script at real size (skill kelo-blender-model); all of it is boxes now, js/latrain.js laBuildCarSteps ("Seats:", "luggage rack", "Grab rails", "Doors:"). Wanted: real coach seats (shaped, padded, cloth, headrest, armrest, a frame, no black box); room for his backpack (it goes through the seat back: he sits forward, or takes it off to his lap or the seat beside him); door windows of real glass (each leaf is one solid box with a pane laid on it, and since READY 1 an M.wall lining across it); a folding table with a wall bracket; handrails with fittings; racks with brackets; ceiling strips that are ON in the evening, no glare.
   - The yellow patch on the floor: M.floorLine, meant as the line at each door ("Yellow lines on the floor at each door"), lies at z 0, the middle of the aisle. It belongs at the sills.
   - The lamp: one point light a car (laTrainLampBy, LA_TRAIN_LAMP 2.1), strips M.lamp emissive 0.75. The outside evening light was approved by Jeremiah ("the train looks good to me"): keep it.
   - Keep LA_BAYS, LA_SEAT_Z, LA_SEAT_H, doorX and the poles, or change INSIDE_CABINS (js/insidecam.js) with them: its test asks every seat's line. The car is built over frames as he sets off (50 ms once): a loaded model has to be there before.
2. HELICOPTER inside, tools/blender/vehicles/helicopter.py (apt-get install python3-numpy first; unchanged script = the same file byte for byte). Wanted: lighter lining and light through the glass, seats with shape and belts, instruments one can see, the bare wall behind him broken up, no blue edges round the windows (the outside skin's edge seen past the lining, -.012 in). The outside must not change. Materials: name them so that js/vehiclesurfaces.js knows them (tests/vehicle-surfaces.test.js).
   - His own panel, the black block in the picture's foreground, is seen from behind; the lens may have to go so that the gauges show.
3. Its frame time on Low with the town in view: 14 to 17 % over Follow (1130 draws against 300: Inside looks back at the town, Follow away from it; the other way round it takes half of Follow's). cost.cjs <site> heli fast 1|0 [flip].
4. READY 2 = the insides and a new sheet of three. Then: hidden twice 0.8 s round the wrecker's nose; the long rig played; museum's head; oil change; the five vehicles.
Tools (camera-inside/): ride.sh (S=<scratch> ride.sh <site> <out> heli|train <game s>; EVERY = game when no pictures are wanted), look.js (what the view sees), cost.cjs, lifts.sh (with camera-out8/laj.sh, q.cjs, camera-out7/why.js), fast.sh <base> <name> and sum.sh = all gates in 9 minutes (live's build first: KELO_SITE_DIR=SCRATCH/b/live npm run build:site in a worktree of origin/main). SCRATCH = your scratch folder.

# Camera #23 = Camera out #8 (2026-12-31), on fix/camera-out8 (from fix/camera-out7). READ FIRST. READY 2 below. READY 1: TESTED SHA a35945f9b (after it only notes and tools)
## READY 2 (part B, the last driving bits): TESTED SHA b1d2465de (after it only notes and tools)
Gates on it: affected tests 148 of 148 files (base 39580f73), build:site, build:web, smoke 174 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. Checker 917c48a7ba. Full npm test NOT run. The newer trial not merged in, not tested with it. READY 1's plays were not all played again on it (farmhouse, Pacific Motors and the lamp post: on READY 1's code).
**A LOSS OF UPDATE 4 AGAINST LIVE, found and cured:** the heavy wrecker's wheel-lift. On live the pickup is towed in (178 s); on trial 39580f73 "tow-failed", he never reached the levers: the arm's own box, new in js/machinepark.js (parkStandsOut), shut them. Now 185 s, vehicles 0.00 s in anything, looked at. Whoever ships the trial without this branch ships that loss.
| point | live | now |
|---|---|---|
| BUG-745 tow on the chain (p2:tow, the bulldozer 713 s and "stopped short" before) | "tow-failed", 61 s | towed in, 141 s, vehicles 0.00 s in anything. Cause: his own tow chain counted as a solid thing in the way (js/maintenance.js, userData.solidPass), so no curve was ever found with a load on a chain. Also: wheels tow before tracks, and with a load a tracked one never goes up on the low-loader. The bulldozer alone, from the open side: towed too, 119 s |
| Follow while towing | - | truck and pickup whole in the picture (js/followrig.js fcamRigRoots; a long rig gets up to twice the time for the lens's way out) |
| BUG-745 picnic table on the forklift | not played | seed 7 failed (no room to turn 112 degrees, 4 u from its spot, the same turn three times): it takes another free spot now (js/projects.js projectForkliftSpotAhead, then buildSpot). True on seeds 7 and 13 with it; 3, 5, 11, 23, 31 true, on builds before it was in or where it was not needed |
| paver off the ramps at (268,-59.5) | never gets there: the haul fails both ways | 39.6 cm for 2.67 s in the plant's yard -> 0.00 s, looked at from the side. It lay on two metres of track whatever its length; now by its own underside (js/lowloader.js lowloaderPoses, worked out once a move, 3 ms). Excavator hauled there and home: 0.00 s |
| (386,136.7) in LA | away in 33.5 s | away in 35.3 s, to the cafe; nothing walks there by itself: nothing to cure |
| the mixer's wheel over the fresh slab | 0.00 s | 0.00 s in this play: not seen again |
| the tractor's cart in the farm fence | not played again (1.76 s in #3's list) | 0.43 s, and that is the scene: the script hitches the cart inside the bay, where it stands in the fence from the first frame. In the round where he hitches it himself: 0.00 s |
Not done: farm day beside live, two other seeds, the five vehicles (find a way #3's list).
Left for the next one: walking round the wrecker's nose he is hidden twice for 0.8 s; the lens moves up to 1.2 u a frame as he sets off with a long rig (the other rigs under 0.75); museum's head and the oil change as in READY 1.
Plays (camera-out8/): `XJ=<file> node scripts/all-jobs.cjs --site <_site> --out <dir> --only '^...' --group 1 --jobs 1 --touch 1 --trace 1` (without --trace what a play returns is cut at 900 letters): tow.xj.js (p2:near, p2:wdoz, p2:west), wr2.xj.js (the wrecker), pic2.xj.js (picnic table, --seed 7), pav.xj.js (the paver to the haul road and home, 20 minutes of the game), cart.xj.js.

## READY 1 (part A, the camera)
Trial it was made on: 39580f73 (50a6c5b7 merges without conflict, not merged in, not tested with it). Live = dd79b23dd. Gates: affected tests 98 of 98 files (base 39580f73), build:site, build:web, smoke 174 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 machines clear. Checker still 917c48a7ba. Full npm test NOT run.
| found | cause and cure | before -> now |
|---|---|---|
| LA: a lamp post black across him (corner of the penthouse's block, the walk of 11:33) | lamp posts and traffic lights are drawn many at a time; the fading did not know them. On KELO_ROWS now, one at a time, whole, with arm, head and lights: js/lacity.js | covers him -> see-through |
| LA: the wall behind Pacific Motors' till was the whole picture as he left with the keys | indoors no look ahead round walls that never fade: fcamWallsStay (LA, farm's houses) | 1.4 s -> 0 |
| Farmhouse: he went out and the lens stayed in the mudroom, 3.5 s of wall, then a cut (NOT on the old list) | fcamLeaveStep aimed at a step beyond the door frame: now the nearest step it can reach | 3.5 s -> 0 |
| Farmhouse: mudroom wall at the hand wash and as he gets up | into the next room along his steps as soon as the wall hides him | whole meal: head 6.8 -> 0.8 s, wall-filled 7.4 -> 0.6 s |
| Rowing (job boat), first time looked at | nothing to cure | head 0 s (live 0.2), jumps 0 (live 16) |
- The day of seed 23, played on fix/camera-out7 + LA days part A: it took another course (16:35 was a Kuber ride), so the wall at (235,26) was NOT seen again. That corner walked by hand: head hidden 0 s (trial 0.5, live 0.2). The hour 17:24 was not seen to show a post either; the sight check never counted one that stands beside his head.
- Camera's own ms a frame, trial / this, two or five rounds: LA walk High 0.64 / 0.68, Low 0.56 / 0.51 (rounds scatter by 0.13), farm yard Low 0.28 / 0.29. Live: 0.37, 0.29, 0.20.
- Left: museum's head 1.0 s (live 0.6): marble front as he comes out. Oil change not touched. Casting office's door 0.7 s once, not in the next play.
- In it too (part B begun): BUG-745, towing: wheels before tracks (MAINT_TOWERS), and with a load on the chain a tracked one never goes up on the low-loader. Still open there: a pickup facing a dead end can only be pulled from the front by a chain, "stopped short" (live fails too).
Tools (camera-out8/, put your scratch folder in for SCRATCH; with camera-out7's): mkjob.py (makes the plays: fout = leaving the farmhouse in 20 s, rooms, net), laj.sh <build> <name> <suffix> <s> <from-to|-> <watch-at> "<js in LA>", q.cjs <play> <from s>: the spells, wc.sh: cost of a walk in LA, tow.xj.js.

# Camera #22 = Camera out #7 (2026-12-30), on fix/camera-out7. READ FIRST. READY 1: TESTED SHA 8099b4950 (after it only notes and tools)
In it: trial/update4c 39580f7. Live = dd79b23dd. On 8099b49: affected tests 53 of 53 files (base 39580f7), build:site, build:web, smoke 174 models 0 page errors 0 local 4xx, live's six saves nothing lost, 0 page errors, 11 of 11 clear. Checker still 917c48a7ba. Full npm test NOT run.

## Cured (js/followcam.js only; new test tests/follow-hidden-by-his.test.js)
- What he works at fades, whole, where it covers his head (0.1 s) or, a machine or vehicle, both his hands (0.2 s), until the lens has come round (fcamHisHides). To the lens it is a wall still, so the swing goes on. Never his seat or what carries him.
- LA gate: the walls and pillars in LA's joined meshes, and the farm's houses (fcamKeep), count as a corner on foot: along his steps, no cut (fcamWallsCast).
- Setting off: from step to step at most FCAM_STEP_QUICK, not 30 u/s.
- A vehicle of 60 parts begins to fade in the frames between two looks too (fcamKinLeft). Hands that no side of him shows are seen through what stands beside him.
- FOUND, older than this branch (in trial 2383182 too): in the farmhouse all that is painted, walls included, faded for a cup on the table; bare orange boards on and off all through the meal. Cured (fcamFadeOnIt asks fcamFadeable). Looked at.

## Table: one play each, High, seed 7. Seconds hidden, head / both hands
| job | live | now | jumps live / now |
|---|---|---|---|
| glass studio | 2.9 / 0.5 | 2.1 / 0.7 | 4 / 0 |
| garage, battery | 4.3 / 2.4 | 3.3 / 1.7 | 7 / 3 |
| oil change, first 700 s (neither done by then) | 2.6 / 1.7 | 1.7 / 2.3 | 13 / 0 |
| LA, costume to pier | 0 / 0 | 0 / 0 | 0 / 0 |
| metal | 1.4 (#18), 0.8 (mine) / 0 | 1.7 / 0.4 | 0 / 0 |
| woodshop | 1.8 (#18) | 1.0 / 0.5 | - / 0 |
| electronics | 1.8 (#18) | 0.6 / 0 | - / 0 |
| 3D printing | 1.0 (#18) | 0.1 / 0 | - / 0 |
| museum, first 108 s | 0.6 / 0.5 | 1.0 / 0.4 (n7) | 0 / 0 |
| post office | 0.2 / 0 (80 s) | 0.8 / 0 (150 s; 0.5 of it after the job; n5) | 0 / 2 |
| arcade | 0.1 / 0 (108 s) | 0.1 / 0.2 (400 s; n6) | 0 / 0 |
| casting office | 0 / 15.3 (108 s, a chair) | 0.8 / 0 (400 s; n6) | 0 / 0 |
| two LA shops | not played | 0.1 / 0 (n6) | - / 0 |
| hen house | not in live | 0.2 / 0 (n7) | start only |
| milk house, 108 s | not in live | 1.1 / 0 (n7) | start only |
| farmhouse meal, 400 s | not in live | 2.8 / 110 (n6) | start only |
n5 to n7: builds of this branch before the last ones, not played again on 8099b49.
- OVER LIVE STILL: hands in the oil change (0.6 s; behind his own back 12 s against live's 83); metal's head; museum's head 0.4 s (the marble front of 45 parts as he comes out).
- Metal: the difference is the walk round the Workshop's corner; live took another way in that play. The same walk on both (job-corner.x.js): 0.9 and 0.9.
- Farmhouse, the 110 s: his hands dip behind the table's edge while he eats; he and the plate are well seen. Tried: another side when hidden long; no better one there, taken out again.
- scripts/play-check.cjs: a glow (additive light, the furnace's beam) no longer counts as hiding him. That is stricter for nobody: live's 2.9 was counted WITH it (0.6 s of it), so live's glass studio is 2.3 by the new count, ours 2.1. The numbers of live above are by the old count, except metal 0.8, the museum, arcade, casting and corner.

## Frame time (cost.cjs, on foot in the farm yard, High, 5 rounds): camera live 0.245, trial 39580f7 0.342, this 0.356 ms (rounds scatter by 0.1); whole frame 15.86 / 15.85 / 15.76. Worst camera frame 2.0 to 3.9 ms, trial 1.4 to 2.8. LA and Low NOT timed.

## Open
- Boathouse: NOT played (goBoating is ready in mk.py: job "boat"). LA shops on live.
- NOT begun: the place (386,136.7) in LA; BUG-745 (tow by the bulldozer, picnic table on the forklift); the mixer's wheel over the fresh slab; the tractor's cart in the farm fence (driving-last3.md, "Open").
- Garage: three jumps of 0.8 u at the Workshop's north-east corner on the way home at 18 u/s, as in live.
- Farmhouse: 1 s of the picture full of the mudroom's wall as he washes his hands, and 1 s as he gets up from the table.
- Balloon over the town: the lens swings round it 60 u off, 490 "jumps" by the count; not looked into.
## Tools (camera-out7/, put your scratch folder in for SCRATCH)
one.sh <build> <job> <suffix> <s> <from-to|-> <watch-at>: a play with the cause of every hidden moment (why.js); hid1.py <log.txt> head|hands: the spells; tab.py <build>:<job>:<suffix>...; tabone.sh <build> <job>...: as table.sh, one build; part.sh for a part of solid-check; mk.py makes the plays of the farmhouse, hen house, milk house, post, museum, boat, casting, arcade, shops. "sol 0" in why.js means not drawn: ignore it.

# Camera #14 (2026-12-29), on fix/camera-out. READ FIRST. For Camera #15. READY A given (getting in and out + frame times), item 4 begun, 5 to 8 not begun

trial/update4c 4a44fc980 is merged in. Tables: camera-out/tables.txt (the last part is #14's). For Jeremiah: camera-out/sheet-1.jpg (six vehicles, live beside new, all twelve the same moment: 2 s after he starts to leave the seat).

## From the coordinator (messages of 2026-12-29, read after #14 had stopped)
- Jeremiah on sheet-1.jpg, as passed on by the coordinator: "Yes, the new camera looks right" (the look, not yet going live). It is the measure for the rest: he and what he works at both in the picture, nothing see-through in front.
- For item 5, LA: camera finds of two LA days with day, second and place: .claude/handoffs/la-days/finds.md, section C, on origin/fix/la-days. Worst: shelves, tables and counters fade and leave their goods hanging in the air; walls and ceilings away. What stands on a thing fades with it, or the lens finds another side first.
- Join #13 was given 0aa15683a; the commits after it on this branch are newer than what it has.

## Done
Seconds hidden or over half the picture filled, all 25 vehicles, in / out:
| | live | trial before | this |
|---|---|---|---|
| he sat a while | 17.5 / 6.4 | 20.4 / 20.0 | 0.9 / 1.1, none over 0.5 s |
| really driven, out at once | 16.1 / 7.0 (the vehicle a ghost nearly always) | 19.5 / 19.8 | 2.7 / 7.0 (2.9 of it the forklift hall's nameless floor: looked at, he is in plain view) |
| cause | cure (js/followcam.js) |
|---|---|
| steep down on his head | fcamCabWay goes round him before it goes over him; a steep place costs (fcamCabCost); no "down" (steeper than 57 degrees) left in any of the 50 rows |
| his way past the open leaf hid him at the dump truck | the points that have to be seen: a step out from the door, and in between, nearer to the vehicle |
| the combine's auger hid him | controls.maxPolarAngle pushes the lens up when he sits higher than it: a place is at least as high as his seat needs (C.low) |
| the ride's view drew the lens behind the truck while the place was looked for | it waits where it is (C.wait) |
| in and out without having driven: the place he got in by was kept | known / there asked before fcamCabAsk writes the way; a place on the far side of the vehicle costs |
| the big tractor's shed: the turn got stuck, came through over his head | fcamTurnShut in fcamWayRound |
| he outside, the lens shut in the machine shed, only its inner wall in the picture | fcamApart: after 0.7 s one cut to his open side. A real wall of item 4, seen in pictures and cured there |

Still over 0.5 s, really driven: 180 hp tractor in 1.3, combine out 1.0, bulldozer in 0.5 and out 0.6, tow truck and dump truck out 0.5; mostly the lens still on its way down from the drive.
One and the same call plays the same again, but another list in --only gives other numbers (dump truck in 0.0 or 1.0): judge by the sum, not by one vehicle.

## Item 4, begun: the farm day (seed 23, farm.json) played with --sight --catch, trial beside this
9000 s each: head hidden 49.8 -> 33.0 s, faults over 0.7 s 30 -> 13 (63 -> 49 s). What is left there: the tail gate of the grain truck as he walks round it (0.9 s, three times), the town's house corners (1.0 s), the parked excavator (6.1 s at 7130), and:
- THE LENS UNDER 1.6 u FROM HIS HEAD, the worst: 29.2 s at 2605 (he had come out of the Workshop's door), in trial 13.7 and 8.7 s. The post office's door is of this family. Part of the cause: fcamWayRound waited 4 s though the lens was squeezed
  against the house; now it does not wait when wall or reach is under 0.6 of its distance. NOT proven on the last build: played to 1500 s only, 2.5 s near there (trial 0.8 in the same time, but 45.9 to 2640 s). Play to 2640 first (6 min).
- jumps: 0.77 u a frame for half a second when he drives off, the ride's view started at three times its speed; cured (fcamCabEnd sets rideT 0): 44 -> 2 in 2640 s, trial 2.
- open: when no free way leads to the best place the lens CUTS to it (17 u at the excavator, 2035 s). Tried: the next best place that can be reached: the table went to 3.6 / 4.7, taken out again.
- the day is not the same in two builds, nor the clock (it stood at 7:00: --hour and --day were not given): compare sums. The exact seconds of finds.md were NOT played; NetNode's step not looked at.

## Frame times (perf-same: ONLY play_... runs the follow camera; all other areas hold the lens still, so #12's numbers said nothing about its rays)
Camera's own ms a frame, trial / this, High: town 0.66 / 0.65, farm 0.35 / 0.36, LA street 0.35 / 0.35 (one browser each, on the build before the last two small changes), in and out 0.55 / 0.34. Low, on an earlier build: town 0.58 / 0.64, farm 0.40 / 0.54, LA 0.58 / 0.41, in and out 0.55 / 0.31.
Of a frame of 13 to 30 ms that is under 1 %. Whole frames are no proof here: both builds look at other pictures.

## Checks, all on the last build
affected tests 56 of 56 files (base trial/update4c), follow tests 71 of 71, bundle-load and guard-names 6 of 6, both builds, smoke 174 models and 0 page errors, old save of live (whole farm, LA): 0 page errors, nothing differs. Full npm test NOT run.
The test "in and out again without having driven" passes on the old code too: the proof is the helicopter in the table (1.3 -> 0). sheet-1.jpg is from a build a few small changes older (speed of the lens only).

## Not begun
5 LA; 6 forklift in the lift, bulldozer, rowing; 7 apples, meal, night; 8 both days again.

## Tools
- `gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > farm.json`; `node scripts/cam-cabs.cjs <_site> <out> --save farm.json [--only 'dump truck|mixer'] [--drive 1] [--say 1: why it chose that place, and what wall fills the picture] [--shots 0.5 --size 800x500 --level balanced] [--ways 1]`; `--table <dir> <dir>`.
- `node .claude/handoffs/camera-out/why.cjs <out>/cabs.json ["pickup truck out" 5]`: what hid him and when.
- `node scripts/play-check.cjs --site <_site> --out <dir> --game 2640 --every 1320 --seed 23 --save farm.json --mode follow --sight --catch --level fast`: 7 times as fast as the clock; a picture of every fault over 0.7 s (head hidden, half the picture filled, lens under 1.6 u, with what the camera thinks there), all in log.txt (CAUGHT) and sight.json.
