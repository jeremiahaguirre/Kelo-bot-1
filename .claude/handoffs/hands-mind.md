# Hands and mind #27 (2027-01-01), on fix/hands-mind23 (from #26's 74d9eb84). READ FIRST; #26's to #1's handoffs follow below. READY 17: section 4

## 1. Done (cm in him, looks of half a second; before = #26's)
| what | before | now |
|---|---|---|
| dump truck: no glass on the tank, he wiped bare metal | - | a hydraulic tank of its own behind the left steps (0.74 x 0.50 x 0.58 m, about 190 L), level gauge 254 mm between its bolts with scale and thermometer, filler on the sloping edge with a hinged cap, return filter head, straps. Sizes after common wet kits and Hydac FSA-254 from memory, est.: not looked up |
| the oil in the glass | - | low before, none while drained, a little over the middle after (js/trackservice.js hydLevelOf, hydGlassAt) |
| filling: nozzle at the truck's bare side | - | he turns the cap up, the nozzle goes into the neck, cap down again |
| reading it | - | he wipes up and down, his hand goes aside toward the cab, his face to the glass (hydEyes) |
| avid60120: sliding the sheet across | 14, 4 looks | no find. From the side as far as his arms go over the rail, the rest from the loading end |
| KX308's tires: new shoe and grease gun off the lowest board | 25 | 9 (kneeling, upright: squat may be a number now, the most he bends, js/garage.js garageBendTo) |
| stool, chair he made: thighs through the seat all the while he sat (not known before) | 14, 15.5 | 0.2, 2.9 (0.2 s on the way down) |
| bench he made: through its end as he went to sit | 12, 0.6 s | 0.3: he comes to the front of it |
| solder machine's lid | 24 | no find |
| PolyJet part at the waterjet | 24 | no find; lifting its lid 12, 2 looks |
| paste printer, spreading the paste | 15, 37 looks | no find |
| Shopsaber, Laguna | not asked | vacuum tables: they have no clamps. Vacuuming the chips 5 and 6, 2 and 3 looks |
| pickup's oil, under the lift | 23 | single looks to 14: nothing changed there, where the looks fall differs from run to run |

Why the seats: his soles don't reach the ground from a stool or chair (seat 0.72 to 0.77 u); js/kelo-ik.js drew his feet down to it, through the seat. makerSeat.high: they hang. And a seat is measured on its real model now, not the plain one shown until it is loaded.
The mixer and the low-loader: not in MAINT_HYD, they never get the hydraulic job, no card speaks of a glass: nothing changed.

## 2. Times (same job alone, s; before, now)
Dump truck's hydraulics 972 / 1001 (+3 %; live 944, so 6 % over live), KX308's 889 / 888, its tires 650 to 662 / 659, pickup's oil 833 / 838, avid60120 1606 / 1614.

## 3. STILL WRONG
1. The KX308 (and bulldozer, grader, heavy wrecker by the code) get the card "Reading the sight glass" too, and the KX308's model has no glass: he looks at its bare side there. Same way as the dump truck's would do: marks hydglass, hydfill and ctl_hydoil, ctl_hydcap in its script; js/trackservice.js hydGlassTick asks only kind truck.
2. The dump truck's drain and filter still hang on a plain block under the middle of the frame, not under the new tank.
3. KX308's hydraulics: rolling the oil up 13, 1 look. Line: looking at its screen 15 (1 look), AOI 6 to 13. Chair 2.9 on the way down.
4. NOT done: annealer's lid, resin printers' covers (one to three looks each).

Scenes: seat-in (his thighs in a seat), sheet22 takes CARD, BRIGHT, NEAR, CAMS, LOOSE now. Sheet: .claude/handoffs/hands-sheet-24.jpg (first picture two moments side by side; tank 1.45, excavator 1.5, pickup 1.1 times brighter, all at twice the game's exposure). Taken before the last model change (the oil's material); the gauge looked at again after it: the same.
Blender here: numpy for Python 3.12 in PYTHONPATH (pip3 install --target <dir> --python-version 3.12 --only-binary=:all: 'numpy<2'); the old script rebuilt dumptruck.glb byte for byte first.

## 4. Gates
CODE = 38555bac07de9a4b27f0821ef6ba0740c1c8206a (after it only papers). Affected against 37fc73dc: 163 files, all passed (first round: one failed, the oil's new material was not in the surfaces table; it is among the small coloured parts now). Syntax, build:site, build:web, smoke (176 models, 0 page errors, 0 missing), live's six saves (dd79b23dd): 0 page errors, farms: nothing differs; quarry the same but for `notch`.
Played on CODE: KX308's hydraulics to its end, the dump truck's for the pictures. The others on the builds of their changes. NOT run: full npm test, frame times, all 73 jobs again, LA.

# Hands and mind #26 (2026-12-31), on fix/hands-mind22 (from #25's 2063679d). READ FIRST; #25's to #1's handoffs follow below. READY 16: section 4

## 1. Cured (cm in him, looks of half a second; live's from #25)
| what | live | before | now |
|---|---|---|---|
| dump truck's hydraulics: sight glass | 26 | 27, 60 looks | 0, he wipes the glass on the tank |
| the same: nozzle back 22, filter off 20, wrench 11 | 24 | 20 | 0. What was left then was the truck's flat ground shadow (MeshBasic, 1.5 u round): it went up with the lift. It stays on the floor now (js/garagehall.js hallHoldVehicle) |
| KX308's hydraulics, the cab | 16 | 8 to 15, over 600 looks | single looks to 9 (nozzle) |
| KX308's oil | 16 | not asked alone | single looks to 12 |
| dump truck's oil: leak check | - | 13, 55 looks (plate of the steps before the tank) | 0; dipstick 10, 4 looks |
| new filter under the lift: far arm across his eyes | - | 33 looks | 0, the near hand |
| pickup's leak check, service counter | 9 | 11, 35 looks | 7, 1 look |
| avid60120: clamps | 15 | 15, 25 looks | 0; sliding the sheet across still 14, 4 looks |
| KX308's tires | - | 12, 115 looks (grease), 11, 84 looks (bolts); hands 2 to 8 off | 0 in both (js/garagehall.js garageAhead: what is before him whichever way he looks), hands 2 to 8 off as before. Single looks left: a shelf filter 25 as he takes the new shoe, the worn shoe off 10 |

## 2. How it is done
- What is up beside his head under a lift (filter, leaking line) is before that shoulder: he keeps looking straight on (js/oilchange.js oilAhead), the hand on that side takes it, his palm on the can's side (oilCanHold, n = the way the side looks). Turned to it, as before, the far arm went across his eyes.
- Under a lift he bends his knees first and leans after that (OIL_UP, oilKneesFirst), hands up he stays upright. js/solid.js moves him off when something is near his head; he steps back to his place before each part (oilBackTo).
- Beside a machine on the floor he crouches half side-on, that shoulder toward it (OIL_SIDE_ON). The second lean of his arms' reach (js/kelo-ik.js, 0.3 on top of the pose's) asks oilHeadRoom now too: that was the whole of the KX308's cab.
- The filler and the sight glass of a truck: where its side comes out furthest (the tank), not at the bare frame under the bed.
- Big router: the drawn frame is 1.2 m from its middle, his arm 0.44 m: clamps with longer straps, their blocks 0.24 m in from the rail (routerClampLong). The drawn model hangs beside userData.frame, not in it: ask the model.
- body-in now also finds an arm across his own face (ARM; both hands forward at a hood count too, that is no fault: look), and with SEE the side of the machine.

## 2b. Times (same job alone, s; before = #25's READY 15 build, then now)
KX308's hydraulics 885 / 889, dump truck's 987 / 972 (live 944), pickup's oil 837 / 833 (live 777; 33 s of that is the drive home, so about 3 % over; nothing found that he walks twice), avid60120 1633 / 1606, KX308's tires 648 / 650 to 662.

## 3. STILL WRONG, worst first
1. avid60120: "Sliding the sheet across onto the bed" chest 14 in the rail, 4 looks: the sheet's near edge is out of his arms' reach there.
2. KX308's tires: a filter on the shelf 25 in his head as he takes the new shoe off the lowest board (3 looks); the worn shoe off its link 10, 2 looks. Bolts by hand: palms 3 to 8 cm off them, as before.
3. Single looks: getting up under the pickup's lift 23 and 21; a wheel 27 as he walks out from beside the dump truck in his gloves; pickup's door 13 to 17 (driving's); parts washer's door 5 to 7.
4. Dump truck's tank has no sight glass drawn on it (never had): his hand wipes the bare tank. It would be a part for tools/blender.
5. The big router's clamps stand 18 mm over the bed (on the sheet's height, beside the sheet), as before; seen better now that they stand further out.
6. NOT done: solder machine's lid 24, PolyJet part at the waterjet 24, annealer, resin covers, paste printer (one to three looks each). The coordinator's extra one, own:shopMakerOnMyOwn, 5 to 7 cm into the bench's seat for 1.17 s as he sits down: read (js/shopmaker.js makerSit, makerPlantLegs), not quick, not done. Shopsaber and Laguna not asked again.
7. The heavy wrecker's jobs cannot be asked: it never gets into the garage hall (BUG-789).
Asked to their end and clean but for single looks: engine of the dump truck (5823 s) and of the mixer (6216 s), tires, brakes, battery, body of pickup, dump truck, mixer and KX308, the three bike jobs, oil of pickup, dump truck, mixer, KX308. An engine job needs --cap 9000 --cap2 9000 (the press alone is over an hour of his day).

Sheet: .claude/handoffs/hands-sheet-23.jpg (scene sheet22, its entries tank, kx, up, router; made 1.05 to 1.35 times brighter; the first picture from a camera placed by hand, also with 1.6 times the game's exposure).

## 4. Gates
CODE = 37fc73dc767de618063499f32806225a1ed8fde9 (after it only papers). Affected against 34efd476d: 196 files, all passed. Syntax, build:site, build:web, smoke (176 models, 0 page errors, 0 missing), live's six saves (dd79b23dd): 0 page errors in all. Farm half built: nothing differs. Whole farm: the first time its stock differed (which item was cut off in the print, cause not known; no farm file is changed here), three more times nothing differed. Quarry: the record the same but for `notch`, which the newer code adds.
The jobs were played on the build of dedc9769; after it only a test and papers changed. Before the last change (the track job) were played: oil and hydraulics, tires but the KX308's, brakes, battery, body, the routers. NOT run: full npm test, frame times, all 73 jobs again, Shopsaber, Laguna, LA.

# Hands and mind #25 (2026-12-31), on fix/hands-mind21 (from #24's 55c95c64, round 17 c9f8b821e joined). #24's to #1's handoffs follow below. READY 15: section 4

## 1. body-in over all garage and machine jobs (machines fetched again too: collecting was never asked before)
cm in him, live (dd79b23dd) / now, looks of half a second. "-" not asked there.
| what | live | #24 | now | how |
|---|---|---|---|---|
| glass: blowpipe and punty in head | 19 | 17 | 0 | js/glassstudio.js: a rod ends before his belly (GLASS_HOLD), at the bench across the front rail before him (GLASS_ACROSS), carried upright well to his left, turned round before him |
| glass: rods in belly | 12 | 12 | 0 | the same |
| annealer's lid | 17 | 11 | 10 (single looks as his hand takes it up) | swings wide by itself (GLASS_LID), chin up |
| Haas VS-1, VS-3 doors | 16 | 16 | 4 | js/cnc.js HAAS_CLEAR, round the open leaves, spindle up while he is at the vise (haasHeadLift) |
| the DED part at the Haas, doors | 21 | 12 | 8 | out of their way first (haasCycle) |
| GM-2-5AX, the propeller on the jib | 27 | 20 | 0 | nearly down before he goes beside it (js/workshopnorth.js) |
| resin printers' covers, cure | 18 | 16 | 11 | on a hinge at the back (amCoverTurn), a step further off |
| MJF station | 13 | 26 (594 looks at 13) | 12 (1 look) | the part lay down in its base: on the grate now (plate) |
| glove boxes (SLS, binder, EBM), window | - | 7 to 9 (50 to 100 looks) | 0 | AM_ARMS.near, chin up |
| binder, lifting out | 18 | 19 | 0 | chin up |
| LOM, lid | 8 | 13 | 6 | lid goes right up by itself |
| paste printer, shutter | 20 | 15 | 13 (its fixed window) | shutter higher; half cured |
| pickup's oil, pan's handle in his chest | - | 13 | 0 | the handle is pushed in as he bends (oilPanBar) |
A find "in far" in older lists is a machine's distant stand-in, not drawn up close: not real; the scene skips it now.

## 2. Tried, no good, taken back
Standing further off at a vehicle's side (pickup's fender, the excavator's cab): his arms' reach (js/kelo-ik.js) leans him in as far again, the pickup got worse. The cure must be there or in the crouch, not in the distance.

## 3. STILL WRONG, worst first
1. Dump truck's hydraulics: "Reading the sight glass" 27 cm of the bed in his head for half a minute (he stands under its edge), nozzle back 22, filter off 20. The filter wrench 27 to 11 by S.gap (js/oilchange.js: the truck goes up until what hangs lowest over him is clear). Live the same: sight glass 26, filter wrench 24.
2. KX308's oil and hydraulics: the cab 8 to 15 cm in his head through every step (live 16, the same steps). Its tires: grease and bolts 10 to 12, a filter from the kit 25 in his head for a look as he takes a new shoe off the shelf (live not asked).
3. avid60120: chest 15 cm in the rail as he clamps (live 15): the rail is as high as his shoulders, he would need a step. Shopsaber, Laguna 11 to 12 (live not asked).
4. PolyJet's part at the waterjet: its lid 24 cm in his head, 3 looks (live not asked). Solder machine's lid 24, 1 look; "Looking at the line's screen" 14; AOI 8 to 10.
5. Pickup: "Start it, check for leaks" and "Service counter reset" 8 to 12 of the fender for 10 s each (live 9); battery 7 for the whole step (live not asked); runway single looks to 14 (live 23).
6. Dump and mixer truck's oil: 7 to 11 at filter and gasket (live not asked).
7. Getting in and out of cabs (driving's): door 13 to 17.
Asked and clean: tires pickup, truck, mixer; brakes pickup, truck, mixer; battery, body of dump truck, mixer, excavator; the three bike jobs (one look at the handlebar 9); plasma, MIG/TIG, woodturning, EDM. The engines of pickup and KX308: 3600 s without a find, not to their end. NOT asked: engine of the dump truck and the mixer, the heavy wrecker's (BUG-789).

## 3b. Times against live (same job alone on both, s)
sla 77 / 70, lom 54 / 48, mjf 208 / 212, polyjet 186 / 197, glass 727 / 715, pcbline 384 / 378, dump truck's hydraulics 944 / 983, VS-3 206 / 216, VS-1 172 / 175 (after 9 s taken out of the homing), DED 53 / 81 (the welding helmet of update 4 put on), pickup's oil 777 / 840 to 860: 33 s of that is the drive home, live leaves the truck outside the hall (99, -105); without it 3 to 6 %, he goes round the dolly and the pan where live goes through them.

Scenes: body-in (STAY=1: not fetched), sheet22 (pictures for a sheet, nothing see-through), bike-on FOV=52. Sheet: .claude/handoffs/hands-sheet-22.jpg (its oil picture made 1.5 times brighter). Two jobs at a time, give the call timeout 7200000: 30 min is the usual end.

## 4. Gates
CODE = 34efd476da23f0211fcbd98bfd7137bb593d0be9 (after it only papers). Affected against 32e8606a20541969076046284f728dc6a17c4dc5: 407 files, all passed. build:site, build:web, smoke (176 models, 0 page errors, 0 missing), live's six saves (dd79b23ddd5b0e9023d9c3f2cb00e27e0d2bd6b4): 0 page errors, farms differ: nothing. The glass job played to its end on this very commit; the other cures each on the build of their change. NOT run: full npm test, frame times, body-in again over all jobs on the final code.
A machine's marks (tools/blender/workshop/machines/marks.json) follow the code: node scripts/machine-marks.cjs after any change of a mark. What hangs on a drawn model is held to the .glb, not to the plain shape in the code: longer hooks in the code left the jacks 6 cm in the air (taken back).

# Hands and mind #24 (2026-12-31), on fix/hands-mind20 (from #23's 5356e88c, trial/update4c ca0a77d4b joined). #23's to #1's handoffs follow below. READY 14: section 4

## 1. The 73 garage and machine jobs to their end (all-jobs --hands 1 --tools 1 --looks 1 --at 7 --group 1: each alone, so --cap2 counts, 3600 and more)
65 of 73 run to their end (what "running" gives back is a machine left at work: that IS the job's end; the jobs "to the end" played the rest: four engines about 6500 s each, the circuit board line 6700, the propeller 1490, the mill 1520). The other 8 are the heavy wrecker's: it never gets into the garage hall (BUG-789, Join #23).
No hand over 20 cm. Over 8 cm as he takes a thing: brake rotor off the lathe 17, bicycle's wheels 14, track shoe 13, air filter 10.
| what | cause | now |
|---|---|---|
| walking out of the garage hall while a machine runs (washer) was refused: "12.0, 12.4 is not on this floor"; the visit broke off there and he stood on the hall's floor as if outdoors. In the list's jobs no job ended false by it and the engine jobs went on. NOT in live | BUG-734's check: the hall's last row of spots ends 1.9 u before the wall | js/findaway.js wayOnFloor: the spot inside its own door counts; js/garagehall.js hallWalkOut: past what stands before the door (his own bicycle: he waited a minute behind it) |
| "Pressing new bearings in" (42 minutes of play): both hands in the air before his face | the point was 1.9 u up, the pump's handle at 1.46 m | new pump and lever on garage-press.glb (garage.py), js/garage.js garagePressWork: fist on the lever, the other hand on the plate, the ram down stroke by stroke |
| woodshop: the board hung 12 cm over the bench through all of its hand work | laid on the highest thing of the bench: the plane | on the bench's own mark |
| drying rack: middle shelf 11 cm in his head | bent in under it | low pieces on the middle shelf, tall ones near the edge |
| laser and circuit board mill: the lid 17 cm in his head | half open he bent in under it; he looked down at his hands as it went by | it goes on up by itself (SMT_LID_FAR), chin up (smtChinUp): 2 cm at most; further back while it cuts: 0 |
| excavator's brakes: head 13 cm in the track for the whole step | only the oil job knew how far out a machine's side comes | garageWallAt: any garageStep at a side squats to it: 0; also shutting the hood (17), "Start it, check for leaks" (13) |
| a truck's calipers cleaned at the lift's column | the nearest side was behind it; a truck's wheels are one part with their axle | hallWheelFree, hallLugPoint: hands on the wheel, 0 to 6 cm |
| four-post, pickup's oil: the runway 25 cm in his head as he goes under it | bent down too late and not far enough | oilDuckWanted, oilUnderLift, oilDuckPace: single looks to 12 left |
| tire changer, the pickup's wheel (5 to 7 cm in his leg) | 0.4 u from it | 0.62 to 0.8: 0 to 3 cm |

## 2. Played
Skateboard, his robot friend rolling across the way (sw:friend): brakes, nearest 1.3 u, steps off, waits. Bikes (bo:home, bo:la): on and off, foot from the ground to the pedal (3 to 6 cm from its axle), no thigh, shin or foot through the frame (the check proves first that its lines meet the bike).

## 3. STILL WRONG
1. Glass studio (body-in, half the wider round, seen late, NOT cured): blowpipe 17 cm through his head at "Shaping at the bench with the jacks" (10 looks of half a second) and "Flattening the base with the paddle" (6), punty 11 to 13 in head or belly at reheating and gathering. tool-table says nothing of it.
2. Haas VS-3, "Tool change: face mill in": its doors go through his head, to 16 cm, about 2 s; vise 8.
3. Never asked by body-in: pcbline, all printers but fdm and dmls, routers but the AltMill (6 cm, its far shape), Haas VS-1, and in the garage everything but the pickup's oil and the brakes of the dump truck and the excavator. JOBS='^machine:(glassstudio|haasvs)' first.
4. Pickup's oil: the pan's handle 13 cm in his chest as he rolls it bent under the runway; single looks of runway to 12, "Service counter reset" 7 cm in the body for 10 s.
5. Single looks (tool-table): impact wrench 8.6 cm in him at the pickup's wheels, MIG gun 5 to 6 as he walks with it, maple board 5 to 8 at [Step 8/11].
6. Engines of the big machines ("Heads off, pistons and liners out") are worked on at the side of the frame or the track: BUG-206's choice, card and place do not fit well.
7. Getting in and out of the cab: door 13 to 17 cm in his head at the pickup (driving's).
Whether 1 to 7 are so in live too: not played.
Scenes: body-in (what stands in HIM, any job: JOBS, SEE, SEEAT, PIC; JOBS='^x:press$' the press alone), lid, bike-on, skate-way sw:friend. body-in finds what tool-table cannot: it was made late, the jobs below were never asked that way.

## 4. Gates
CODE = 32e8606a20541969076046284f728dc6a17c4dc5 (after it only papers). Affected against ca0a77d4b0cbbc8ef66450c5d01b27150dfbc680: 122 files, all passed. build:site, build:web, smoke (176 models, 0 page errors, 0 missing), live's six saves (bebb8a67bc12b71aea19f2ec4414c9dd44fe65e3): 0 page errors, farms differ: nothing. Played on it: the pickup's oil change, the laser. NOT run: full npm test, frame times, the whole sweep again on the final code (the plays named above were each on the build of their change).
New tests: tests/garage-hands.test.js, the doors in tests/walk-stays-on-floor.test.js.

# Hands and mind #23 (2026-12-31), on fix/hands-mind19 (from #22's 387275bd). #22's to #1's handoffs follow below. READY 11: 7837b68a; READY 12: section 4

## 1. Skateboard and #22's section 5
| what | cause | now |
|---|---|---|
| the skateboard went through whatever came onto its way | the stretch was asked for before the ride only | js/hobbyplay.js hpSkateStep, hobbySkateRoom: brakes, steps off on the side with room, waits, after 6 s the other way; what was just put down is looked at at once (hobbySkateNews). Dog and robot friend make way (js/companions.js hobbyRolls). Played: ball, crate, dog, e-scooter. Somebody on foot: NOT played |
| pickup wheel off the hub, 16.7 cm in him | pulled 0.75 u towards him, he stands 0.84 off | 0.3 u: 5 cm |
| Mushroom Dome set down, 14.9 | bent right down over it, 0.55 u off | keloHandoffDown has the taking's rule: 3.0 |
| printer's box: chest 11 cm in its side, lid palm 15 | leaned over the box to lay the lid beyond it | tall box further off, he turns to lay the lid down: 0 and 5 |
| violin plucked, "A keyboard" a computer's, kept fish gone | | hpViolin with a bow; piano keys, turned to him; fish into his pack, or three bites first when hungry without a stove (js/pastimes.js) |

## 2. LA's pastimes in pictures (sheet: .claude/handoffs/hands-sheet-21.jpg)
| pastime | seen | cured |
|---|---|---|
| roller coaster | the cars NEVER turned or tilted with the track (lookAt takes a world point); he sat askew, a frame and more behind the car, arms hanging while he said "hold on", got in through its side | js/lacoast.js: turned in the pier's frame, his seat in the car's own frame (0.15 u ahead all round, measured), hands on the lap bar (5 cm), boarding.js 'coaster' step over the side, platform raised to the floor of the cars, sign higher |
| arcade | hands right, screen blank yellow | laArcadeGame: a game that follows his stick and button |
| carousel, bike rental, beach (swim, bodysurf), park | right as far as the pictures show | nothing done |

## 2b. Bikes (scenes/bike-feet.xj.js, against the pedals AS DRAWN, eight angles of the crank)
| bike | before | now |
|---|---|---|
| LA's rented cruiser | feet went round straight across from the pedals: Blender's +y is the game's -z (laCruisePedal); the old test measured to the formula, not to the model | soles 1.1 cm at most, crank 1 to 2.00 of the wheel |
| his own bikes (bicycle, mountain bike: one model, bike.glb, one code; played as the mountain bike) | the cranks never turned; he sat 11.5 cm before the saddle's middle | cranks 1 to 2.61 (js/boarding.js bikeRig), toes pointed at the bottom (js/kelo-cab.js keloCabPedalToes): 1.8 cm; 5 cm from the saddle's middle; palms 2.0 |
Pedals are cut from the crank and stay level (bikePedals). tests/bike-pedals.test.js reads the .glb files. The rental is a new model (beach-cruiser.py: toothed chainwheel and sprocket, chain with a picture of links that runs with them, guard, fenders, sprung saddle, grips; 9818 triangles, the home bicycle has 9833); numpy for Blender: apt-get install python3-numpy.

## 3. STILL WRONG
1. Tire changer: the wheel 5 to 7 cm in his leg, as before. Mountain bike front wheel (#22's point 3) not touched.
2. #12's 117: section 5: 48 of the 73 jobs of these kinds NOT seen to their end.
3. Bike in the stand: each wheel's nearer palm 14 cm off as he takes it and lets it go; a new track shoe 13 (live 12); getting on and off the bikes not looked at in pictures since the cranks turn.
Scenes: skate-way, bike-feet, fish-keep, la-pastime (.xj.js: any LA job filmed moving; WHEN, CARD, VIEW, FRAME), lean.xj.js now measures settings down too (DOWN). all-jobs --known skips 28 s of listing. The page forbids eval: put expressions into the script.

## 4. Gates
READY 12: 3c32398e. The cruiser: 2fe5d9c6. READY 13: the commit named in its report; affected tests, builds, smoke, live's six saves there. NOT run on this branch: full npm test, frame times.

## 5. The sweep: garage and machine, all 73 of the list as it is now (--hands 1 --tools 1, 240 s each)
| | |
|---|---|
| through his body | 0 cards in the table; the finer probe (take-probe) found one: the bike's front wheel 11 cm in him as he lifts it out of the stand, now 3 (js/bikestand.js; live 8.8 in his head by the table) |
| takings over 20 cm | 0 of 46; over 8 cm two: that wheel 14, a track shoe 13 (live 12) |
| misses that are none | the laptop pulled and the firmware typed with open hands (live the same), the welding helmet's shadow taken for a tool |
| stopped at 240 s | 48 jobs, only their first minutes are seen. Next: the same command with --cap 900 --cap2 900 and a new --out; about 2 h, two browsers |
The jobs stopped are those whose r in results.json is "still at it"; most of garage: and garage to the end:, the routers, glass studio, plasma, woodshop, pcbline.

# Hands and mind #22 (2026-12-31), on fix/hands-mind18 (from #21's 3ea8ed42). READ FIRST; #21's to #1's handoffs follow below. READY 9: section 3; READY 10: section 6

## 1. Pastimes, every one looked at (three moments each)
Cure: js/hobbyplay.js, one small play for each kind of thing (HOBBY_PLAYS): where it is in his own frame, where his hands go; it leaves his carry smoothly and comes back to it. Once a frame, only while he is at it; frame time NOT measured.
| pastime | before | now |
|---|---|---|
| yo-yo, frisbee, beach ball, football, spinning top, wind-up frog, puzzle cube | held between his palms or hanging at his belt while an arm waved | runs down its string and climbs back; thrown up spinning and caught; spun on his open palm; the frog hops there; turned over |
| ukulele, guitar, violin | held out flat or upright, not touched | across him, strummed, his other hand going up and down the neck (the violin is plucked like that too: no bow) |
| harmonica, flute, recorder | at his belly | at his mouth, following his head |
| drum, bongos, keyboard | held out | on a strap round his neck, patted or played ("A keyboard" is drawn as a computer's: the model, not cured) |
| camera (it is the old plate camera, 1.6 m high) | hugged in his arms | on its legs before him, a hand on either side |
| binoculars, kaleidoscope, hand camera, microphone | at his belly, arm waving | at his eyes for a while, down, up again; held out to listen |
| skateboard | held like a tray | on the ground, rolled under one foot |
| mural | a pink cylinder that was not his can, NO canvas | his own can, cap off, an easel; the painting comes where he sprays and that very one hangs in the Museum; the can goes into his pack |
| stargazing | TWO telescopes, one through his head, he looked through neither; crouched at the grass (the place "meadow" always did that, js/scene.js) | the one he carried, turned to the sky, his eye at the eyepiece, taken along again |
| fishing, the catch | in the air, on no line and in no hand | by its lip in his free hand; let go over the water. Kept, it is gone with the rod put back (not cured) |
| kite, tennis ball, juggling balls | cured by #21 | seen again, right |
| fetch with Biscuit, mule deer, humming, photos at NetNode, campfire, beach fire, swimming, snowman, ice | right as far as the pictures show | nothing done |

## 2. Left by #21, cured
| what | cause | now |
|---|---|---|
| welding gloves 17 cm, wire spool 11 | the welding corner holds him the way he faces (weldRig.face) and undid #21's turn in the same frame: they lay at his side | weldTurnTo: 5 and 3 cm |
| 3D printer 13 to 15, telescope 12, parcels 9 to 10 | 0.9 u from his shoulders, his arms are 0.7: he did not lean as he does with a held tool | js/kelo-ik.js KELO_TAKE_LEAN (not for long tools: they have their own way); knee-high things by their upper half (js/kelo-handoff.js keloHandoffUpper): 3, 8, 5 to 6 |
| Mushroom Dome 11 cm in his head | bent right down over it | half squat, by its upper half: hands 3 cm; depth in his head measured again in section 4 |

## 3. Gates of READY 9
CODE = 3e86eac951a97c44675733fa881162146951fea9. Affected against 3ea8ed42e190b7e8dd72a27acc198260cc13b262: 196 files, 2194 of 2194. build:site, build:web, smoke (175 models, 0 page errors, 0 missing), live's six saves (0eccd60e599fae5b194e0d899fdaa61b93a3148c) 0 page errors, farms differ: nothing. NOT run: full npm test, frame times. New: tests/hobby-play.test.js.
Probes: scenes/pastime-strip.xj.js (pt:*, any thing), spray-scope.xj.js, take-probe.xj.js (JOB, WHAT: asked against palms for any taking).


## 4. After READY 9
| what | cause | now |
|---|---|---|
| skateboard on the lawn | no paved place, no ride | js/hobbyplay.js startSkating, hobbyPavedRun: the Shore Promenade; two pushes, glide, brake, the board turned, back. Its feet are the clip's own (KELO_ACTS legs: 1). The Blender board, js/realmodels.js |
| frisbee, big balls hovered over his hands | a toss of 0.5 u | hpDisc: 4.9 u out, round, back into both hands; balls 1.8 u up |
| mural | in the shade; not mural size | canvas turned to the sun; the card says "Spray painting a canvas"; long words fit |
| LA: he told what he saw through the coin binoculars, arms hanging | nothing was asked of his hands | js/latrip.js laCoinLook, at the pier's deck, its end and the Sky Lounge; all three played and seen |
| the lean (KELO_TAKE_LEAN) put him into things | no look at what stands before him | js/kelo-ik.js keloLeanRoom: two rays, chest and head; not in a step with a pose of its own (pose.leans says yes: the belt) |
| watering can 16.8, vase 10.8 cm in his head at the belt | folded over what stands there | asrsBeltPose: by its middle, his back straight: 5.8 and 0 |
THE LEAN, 34 takings in 22 jobs, #21's build against this one (lean-22.txt, scene lean.xj.js, cm): palm mean 3.8 to 2.7, worst 18 to 15; body in what is round him 1.2 to 0.5, worst 15.0 to 11.4; the thing in him 2.4 to 1.9, worst 16.8 to 15.6; feet 4.3 and 4.3. One worse by over 2 cm: the wire spool 1.8 to 4.8 cm in him (his palms 11 to 2). Six of the jobs were stopped at 420 s, the same on both.

## 5. STILL WRONG, in this order
1. "Lifting the wheel off the hub" (garage:tires pickup): the wheel 15.6 cm in him (#21's build 14.5). The Mushroom Dome set down outside: 10 cm in his head (12.2): keloHandoffDown still bends right down (keloHandoffDeep) for what is knee-high; give it the taking's rule (keloHandoffUpper) WITH its grips.
2. The 3D printer out of its box: his chest 11.4 cm in the box's side (10.9).
3. Mountain bike, front wheel: palms 15 and 13 cm, his head 4.7 in the handlebar: the same as before.
4. A fish he keeps is gone when the rod is put back; "A keyboard" is drawn as a computer's; the violin is plucked.
5. LA's pastimes in pictures: seen are stroll, penthouse, Ferris wheel, both pier views, Sky Lounge. NOT seen: coaster ride, carousel, arcade, beach, bike rental, park.
6. #12's 117: NOT swept. Of its kinds (garage 41, machine 32, farm2) 9 were played for the lean, for their takings only. Run: all-jobs.cjs --only '^(garage|garage to the end|machine|machine to the end):' --hands 1 --tools 1 --group 4 --jobs 2 --cap 240 --cap2 240 --known <file>, then tool-table.cjs.
LEARNED: a page load costs more than a job, --group 12 plays 23 pastimes in 3 min. The place "meadow" makes him crouch (js/scene.js), whatever he does there. weldRig.face holds him in the welding corner. Look at feet and soles enlarged before a sheet goes out. A job's end waits for keloStay: one that travels must give it the distance.

## 6. Gates of READY 10
CODE = bdff2e308124b5eeff9172e7c05e918a9e70c964 (after it only papers and tests/solid.test.js). Affected against 3ea8ed42e190b7e8dd72a27acc198260cc13b262: 291 files, 3286 of 3287; the one (tests/solid: a new file that moves him, the skateboard) listed there with its reason, the file run again and passed, the 291 not run again. build:site, build:web, smoke (176 models, 0 page errors, 0 missing), live's six saves (0eccd60e599fae5b194e0d899fdaa61b93a3148c) 0 page errors, farms differ: nothing. NOT run: full npm test, frame times.

---

# Hands and mind #21 (2026-12-31), on fix/hands-mind17 (from #20's 654b0b3a). READ FIRST; #20's to #1's handoffs follow below. READY 7: 4de45550; READY 8: see section 3

STOPPED at the context limit. Point 1 done. Point 2: the 115 cooking and pastime jobs played to their end, the worst cured; #12's 117 NOT played.

## 1. Cured
| what | cause | now |
|---|---|---|
| beach cruiser carried in the air before his face, 12 to 28 cm off | setCarriedObject | js/lacoast.js laWheelBike: at his hand on its wheels, one fist round the grip (it needs its axis, al/ar), the other hand on the saddle, 0 to 2 cm; the rack's end bike |
| bow tie 39 cm; all costume pieces | he stood 81 cm off; closer, skinStepBack (js/skins.js) moves him 20 cm back, his head would go into the shelf above | pieces at the shelf's front edge; laTake and garageBendTo take squat: on his knees as far as his hands need. 1 to 3 cm |
| surfboard 15 to 19 cm | `wide`: from 1.2 u off (#20's change; live 2 cm, but 11 cm in him) | to the rail before him, 4 to 5 cm (js/longtools.js keloLongRail picks that rail) |
| watch 10 cm | a thin thing long to the front, hands as wide as it is long | keloCarrySize carryTurn: across him |
| open hand on notice, float, wax | no grip asked | keloHandoffPinch; the float by its handle (laMugByHandle), it tips as he drinks |
| la:studio:star "not there" | the list's entry: he had no star. NOT lost | all-jobs.cjs gives him one; it plays |
| log smooth from the side | no `bark` in SURFACES | pastimeLogBark |
| kite: one in the sky AND one in his hands; juggling: a ball held still | props beside what he carries | js/hobbies.js hobbyTakeAway / hobbyGiveBack, startKite, startJuggling. On open grass off the roads (hobbyOpenSpot): the old places were under a roof and in a wall |
| scraper 23 cm | the bench was a round obstacle of 0.85 u, and choreStand does nothing on an indoor trip (tripWalk does) | he steps along the bench |
| rule 14 cm in his head, sanding block 11 in his body | straight from the pack through him | round his side (js/projects.js swing) |
| ball at the belt 12 cm | not low enough | asrsBeltPose squats: 3 cm |

## 2. STILL WRONG
- Welding gloves 17 cm, wire spool 11 cm as he takes them off the floor (do:synthesizeUnboundedExperience). He turns to them now: it changed NOTHING, the cause is not known. Look at asked against palms (scenes/scraper.xj.js prints both).
- Mushroom Dome 11 cm in his head as he picks it up (was 16 in his body); telescope at the belt 12 cm, 5 in his body; unwrapping the 3D printer 13 cm; kite at the belt 9 cm in his head once.
- 4 to 7 cm in his leg or body for a moment: shovel, jerry can, 3D printer, watering can, snowball. Rental surfboard 8 cm once.
- Hobbies he does with nothing but arm waving were only looked at for kite and balls; yo-yo, frisbee, music and the like NOT looked at: the tables cannot tell.
- Not played: #12's 117. Run: all-jobs.cjs --only ... --hands 1 --tools 1, about 40 s a job, two at a time.

## 3. Gates of READY 8
Affected against 5a6b4f9dce80f68645a8de487a50d6096f438ac8 on 922eb4c96de1e517cae7dcfd5b6422bf6e9cc4d7: 182 files, 1694 of 1695; the one (tests/soft-or-hard: a sandbox without the new helper) cured. After it js/welding.js and js/hobbies.js changed: their files run again, all passed. Both builds and smoke on the last code; live's six saves (10f29a7819b45cecd76ba6b04e9098e9a695f864) on 922eb4c9: 0 page errors, farms differ: nothing. NOT run: full npm test. Tables: tools-la-21.txt, tools-pastimes-21.txt (BEFORE the cures). Pictures: hands-sheet-17.jpg, hands-sheet-18.jpg, bike-grip.jpg.
LEARNED: look at pictures of the job even when the table is clean: two kites, the ball that lay still and the street under his feet were in no number. Play with a build COPIED away, or the next build changes the page under it.
Probes: scenes/hobby.xj.js (hb:k kite, hb:1, hb:3 balls), scraper.xj.js (KNOWN=), bench.xj.js.
---

# Hands and mind #20 (2026-12-31), on fix/hands-mind16 (from #19's 7249ab5d). READ FIRST; #19's to #1's handoffs follow below. READY 5b: 767be7b1, see section 3

STOPPED at the context limit. Point 1 of the brief and BUG-776 done, of point 2 all but the pods and the bark; point 3 (the sweep) begun: section 4.

## 1. Cured
| what | cause | now |
|---|---|---|
| fitting room: the hanger hangs in the air, the tee shrinks to nothing, he stands bare 2 s | it WAS on a hook, a grey 5 cm peg nobody saw; the cloth was scaled away before his chest | brass hook (coat-hook.py). js/lashops.js laGarmentMove: slipped off by its shoulders, a step back, round to the mirror, gathered at his neck, pulled down by the hem (laTopPull, laTopHem); back the same way round. Fists 0 to 4 cm. The hanger goes on the hook WITH the garment and stays there |
| curtain drew itself, his left hand 12 cm off | reach without carrying | laDrawCurtain; laReachCarrying sends his right hand back to its hold before both hold again (all tills in LA have it) |
| curtain full of spots like mould | plain colours in LA get the wall finish and its grime (js/lamap.js laDressAllSteps) | surfaceMaterial('cotton'). LA's plain walls and ceilings still have them |
| campfire (BUG-776) | orange cones | js/realfire.js realFire(wide, tall).userData.burn(k, t): one box looked through in 6 (Low) or 14 steps, one drawing of sparks and smoke, no lamp of its own; the beach fire has it too. Bed: campfire.py; its material "glow" is driven (pastimeFire.ember). Log: campfire-log.py |
| his shins 20 cm through the log sitting down, 8 cm seated | glided back over it with straight legs | js/shopmaker.js makerSit: round to his place, feet planted (makerPlantLegs), sits on the log's front: 0 cm. His own bench played too |
| beach fire: hands in the flames | sent 52 cm ahead | 24 to 34 cm from its middle |
| crate taken from above | the turn round the bar was left to the arm | js/kelo-ik.js keloHookHand (axis.hook): hand down the outside, fingers in and up, thumb at the rim. ANY bar can ask for it |
| skateboard 10 cm at the taking | palms as deep as its wheels | js/kelo-handoff.js keloHandoffEdges: rays to its own edges, 1 cm apart: 3 cm. Helmet 1 |
| bean crate 5 cm in his shin | too near | 2.4 cm |
| salad bowl 5 to 6 cm off as he turns | hands sent to the table already (js/latrip.js laTableSeat) | 0 to 3, two looks at 4 and 5 |

## 2. STILL WRONG
- The log's bark is smooth from the side (coordinator, "only if it costs nothing"). CAUSE: js/surfaces.js SURFACES has no `bark`, so surfaceMaterial('bark') in js/pastimes.js pastimeLogDress is a plain colour. LEAD: js/materials.js materialTexture('bark') with surfNormalFor (js/surfacedetail.js), laid along the trunk (it lies along x).
- 9175e412 (after READY 5b): the log keeps its whole length clear and a bench asks 85 cm, because his bench stood against the log's end. NOT played. Its 46 test files: 452 of 452.
- Bean pods IN HIS FIST not looked at from close by.
- When the Follow camera fades a booth wall, hook and hanger are seen without it.
- Two fires' cost on a real graphics card: not measured (software renderer, Low: 353 -> 375 ms with the campfire in view, live 369 -> 376).

## 3. Gates of READY 5b
CODE = 767be7b16950a1385dafde6ca7cf64bd104272cc. Affected against 7249ab5d2ab31e2f54ff5d8c654280510c62ebba: 247 files on 3f24274eb381d36cf8f8bc66715d4021a76164de, 3113 of 3114; the one (tests/unlisted-things: a new name) cured and passed, the 247 not run again. build:site, build:web, smoke (175 models, 0 page errors, 0 missing), live's six saves (c16fd629941753d7970eb67756b58c4dc6bcae07) 0 page errors, farms differ: nothing. NOT run: full npm test, job times. New: tests/hands-sheet15.test.js. Pictures: hands-sheet-15.jpg, hands-campfire-15.jpg.

## 4. The sweep
LA: 32 of 33 jobs played to their end on 767be7b1, 0 page errors; la:studio:star said "not there" (NOT looked into). Table: hands-mind/tools-la-20.txt. NOT cured, no picture looked at, worst first:
| what | how far |
|---|---|
| the bow tie at Costume & Make-up (la:studio:act) | jumps 39 cm into his hand, 14 cm off it, 3 cm in his head as he gives it back |
| the beach cruiser at the bike rental | jumps 25 cm, 25 cm off as he brings it back, 13 at the rental |
| a surfboard, Pacific Surf Co. and rented | jumps 19 and 15 cm (not known whether it did before keloHandoffEdges: long things do not go through it) |
| the watch as he leaves Bright Byte | 10 cm off his palm |
| root beer float, casting notice, waxing the board | hand open on it |
Not played: cooking and pastimes (^(do|own):, 115), #12's 117. Run: scripts/all-jobs.cjs --only '^la:' --la 1 --group 1 --jobs 2 --cap 1500 --hands 1 --tools 1 --known <file>, then tool-table.cjs; about a minute a job; it goes on where it stopped with the same --out.
LEARNED: look at the whole picture, not at the hands: shins in the log, hands in the flames and the spots were all seen that way. tool-page's "in his body" said 0 with a shin 20 cm in the log: it only knows what he carries. laItemGlb comes after LA's walls are joined: put it in, never in a stand-in's place. A picture at 2.2 times the light hides what a flame looks like (LIGHT=1.35).
Probes: la-clothes (NEAR=1 at the shop's door, BOOTH, GAMECAM, JOB='<name>'), campfire (HOUR, LIGHT, AIM, STOP; shins in the log), beach-fire, fire-cost (.xj.js).
---

# Hands and mind #19 (2026-12-31), on fix/hands-mind15 (from #18's 1d1dd0cb, trial/update4c 22084030 in it). READ FIRST; #18's to #1's handoffs follow below. READY 3: see section 3

STOPPED at the context limit. Points 1 to 3 of the brief done but for what section 2 names; point 4 (the sweep) NOT begun.

## 1. Cured
| what | cause | now |
|---|---|---|
| a tee jumps 19 cm into his hand (Pacific Surf), skates 10, a helmet 6 | his palms went to the thing's longest side, not to its width across him as it hangs or stands there | js/kelo-handoff.js keloHandoffAskew (called by laStockTake) and keloHandoffAcross: tee 2 to 4 cm, skateboard 4 to 9 (was 10 to 15), Sunset tee 0. The helmet NOT played again. ANY thing put in place after setCarriedObject, turned its own way, can call it |
| tee 14 cm off his palms as he puts it on | hands sent beside the hanger's hook, over the cloth | js/lashops.js laGarmentShoulders: on the cloth's two shoulders. Taking it off, his hands go there first while he still wears it |
| "la-top, 15 cm" | the check's own mistake: the tee on his body counted as held | scripts/tool-page.js worn() |
| the salad 4 to 7 cm in him | getting up from the bench he leans over the bowl | js/animations.js keloSeatLean: 0; and held by the bowl's own side (js/bites.js side, userData.sideGrip), it was by the leaves: 0 to 6 cm (was to 9) |
| campfire: bent beside the log | the crouch as a stand-in; and the logs pointed at the fire | the logs lie across, 40 cm high; js/shopmaker.js makerSit (cut out of sitOnMadeSeat): back to it, down, feet flat, palms on his thighs (makerLaps), up again. His own stools have the palms too: NOT played |
| crate 5 cm in his thigh (24 of 50 looks) | hung where his knee comes up | keloKeepSettle: higher, against him, 0 of 32, palms 0 to 1 cm from the bars |
| grass through the crate | nothing pressed it | js/scatter.js scatPressGrass: called for EVERYTHING he sets down (keloHandoffFinishDown), grass, flowers and the farm's weeds |
| bean pods unseen | the leaves' green | lighter, 15 to 19 cm long, thicker (packshed.py, FARM_PACK_LOOK.bean) |
OTHER CARDS THAT SAY SIT with that stand-in pose: none (tests/hands-sheet14 asks every js file). By the lake, under the stars, the story at the fire ring: sitGround, the lounge and the park in LA: sit.
THE FORKLIFT'S KNOB: nothing changed. Measured in his fist's own frame it is in the middle (0.0 cm along, 2.3 and 4.2 the hollow of his fist; scenes/lever-close.xj.js); it is as wide as his fist, so its lower edge is to be seen where the stalk comes out.

## 2. STILL WRONG
- Crate: he takes the bars from above, his fingers over the rim and into the hole, not up through it with the thumb over the rim. Up through it needs his palms turned up and his elbows out (keloFistRound leaves the turn round the bar to the arm).
- The bowl's palms 5 to 6 cm off while he turns on the bench; the skateboard's left palm 9 cm at the taking.
- Garments are drawn smaller (to 0.55) as they go onto him: as before.
- Beans crate: 5 cm in his shin at the moment he sets it down or takes it up (4 of 91 looks); carried, none.
- His pods IN HIS FIST were not looked at again from close by with the new colour.

## 3. Gates of READY 3
CODE = c60036c9c9b5c3bc04c3ae01bbb4c2c9de833e4c (what follows it is papers and pictures). Affected against 1d1dd0cb11ea9a1edcbbeb2c46de2336b9644ee9: 241 files, 2662 of 2662. build:site, build:web, smoke (175 models, 0 page errors, 0 missing). Live's six saves (origin/main c7095102efdefdc3e55e26f26678c7a9a9a07367): 0 page errors each, farms differ: nothing. New: tests/hands-sheet14.test.js. NOT run: full npm test, frame times, job times (the campfire is about 4 s longer: down and up; taking a garment off 0.5 s).
Pictures: .claude/handoffs/hands-sheet-14.jpg (campfire, tee, beans, live beside new; live has no crate and he only stands there).

## 4. OPEN, in this order
1. Section 2. 2. The sweep, not begun: LA's jobs to their end, cooking, pastimes (^(do|own):), #12's 117.
LEARNED: a unit test with a stand-in for terrainMeshHeightAt passed while nothing was pressed in the game: that one is null at the farm (use getAnalyticalGroundHeight then). A picture without grass proved nothing, scenes/in-crate.xj.js did.
Probes: scenes/la-clothes.xj.js (ITEM=shop:id, or RUN='<js>' with PREP, DAY, ALL=1, KEEP=1: any job, how far each palm is from what he holds and where it is asked to go; NODEPIC, CLIP), campfire, lever-close, in-crate (.xj.js).
---

# Hands and mind #18 (2026-12-31), on fix/hands-mind14 (from #17's 55118ebd, trial/update4c 220840307 joined). READ FIRST; #17's to #1's handoffs follow below. READY 2: see section 3

STOPPED at the context limit. Points 1 and 3 of the brief done but for what section 2 names; point 2 (LA) looked into, NOT cured; point 4 (the sweep) NOT begun.

## 1. The five cures of sheet 13
| what | cause | now |
|---|---|---|
| squash crate | palms on a face, no hand hole known | userData.handBars { x, y } on the crate (js/farmpack.js): keloGrips holds it there, keloHandoffBar turns and shuts the fist under the bar (js/kelo-handoff.js, kelo-ik.js), arms lower. ANY thing with hand holes can set it |
| boots | a tube on a block | inkit.wellington (tools/blender/farm/inkit.py): shaped shaft, open top, heel, barred tread; tool__boot and the rack's pairs are the same one (farmhouse_in.py, run through farmhouse.py; Blender needs python3-numpy) |
| beans | potato at 0.35 as "bean" | tool__beans (nine pods in his fist), they fall into the crate, tool__beanheap rises in it (packshed.py). He kneels before a row at its end, the crate on the headland: it stood on the plants. farmGo counts 0.7 as there, so farmStepIn after it |
| forklift | no axis for a fist in a ride | grip.userData.along (js/cabcontrols.js cabAlongLever, cabAlongRim) read by keloClipRideReach: fist round lever and rim. Only the forklift (C.mast) has it; other cabs' hands are as before |
| truck weld | NOT weldingSparks (nothing makes that visible any more): js/cnc.js wsSpray, solid chips | weldLooseArc, weldLooseSparks (js/weldlook.js): the bench's arc, light, smoke, streaks. weldRig.sparks hangs on the arc's group now |
PLACES THAT HAD SQUARES, by reading every wsSpray call: the garage hall's frame weld (every vehicle), the bicycle stand's frame weld, the plasma table. All three changed; only the garage's was SEEN in the game. machines.js has a grinder's points too, but nothing sets worktopY: never drawn.

## 2. STILL WRONG on the sheet, seen enlarged
- Crate: his fingers are through the hole; his thumb is not to be seen over the rim.
- Forklift: the fist is shut hard by the knob's top, the knob stands out at its heel rather than in its middle.
- Beans: tufts of the headland's grass stand up through the crate. In the packing shed the crates that stand there still show round pieces for beans (one drawing for all crops).
- The before pictures are #17's own of live dd79b23dd (boots: the update until then), not taken again.

## 3. Gates of READY 2
CODE = 0085019fc6d927f0d5b542fa796662113aa10d25 (what follows it is papers and pictures). Affected against trial/update4c 220840307: 197 files on 55020664, two files failed (tests/plasma-work: a set-up without the new helper; tests/unlisted-things: the pods, put with the loose crop beside heap and potato); both cured and passed. After the last change (js/farm2year.js only) the 49 files that name farm2year, farmpack, garage, welding or weldlook: 583 of 583, NOT the 197 again. build:site, build:web, smoke (175 models, 0 page errors, 0 missing). Live's six saves (dd79b23dd): 0 page errors each, farms differ: nothing. New: tests/hands-sheet13.test.js. NOT run: full npm test, frame times, job times (a bean or squash harvest walks a little further to its places), --tools on the changed jobs.

## 4. OPEN, in this order
1. Section 2, then LA: js/lashops.js laShopTryOn and laGarmentMove (hands sent to the node's place +/- 0.2, the tee's own cloth is narrower: 14, 15 cm; as he tries it on nothing should count as held, "la-top" is on his body: maybe the check's own mistake, NOT looked at); a tee 19 cm and skates 10 cm at the taking (laStockTake); the salad 6 cm in him (food trucks, js/ladowntown.js LA_TRUCK_FOOD).
2. The sweep, as #17's 2b point 7.
3. Look at the plasma table and the bicycle stand in the game.
Run: scenes/sheet13.xj.js as before; the weld (s13:7) needs --cap 420.

---

# Hands and mind #17 (2026-12-31), on fix/hands-mind13 (from #16's 9f2b0456, trial/update4c 5a79d7a3 joined). READ FIRST; #16's to #1's handoffs follow below. READY 1: a0da83f5b

## 1. Cured, each seen in pictures and measured in the game
| what | cause | now |
|---|---|---|
| orchard ladder in his leg | upright before him, his knee swings into its rail | level at his side, top ahead, his fist round the upper rail, other arm free (js/longtools.js KELO_SIDE_CARRY, userData.bySide: any ladder that sets it). At the tree tipped up BESIDE him and only then round before him, then he steps in as it leans (js/farmpick.js farmPickSwing, farmPickLean): his hands were 32 cm off the rails there, now 0 to 5. In him 1 % of looks (was 26); a whole pick 749 s (751) |
| muddy boots | a pose and nothing else; the boots changed place by themselves | down on one knee, the other leg out, the boot drawn off by its rim and into the tray, then the other; on is the same clip backwards (js/kelo-clips.js KELO_BOOT_KEYS, js/farmhouselife.js farmLifeBootsShift). An action with `legs: 1` keeps its feet as drawn: the leg IK put the raised foot on the floor. His foot is not drawn inside a boot (its toes stood out through the rubber) |
| loppers | two broken strips, hands before his chest, no limb | a real pair (tools/blender/items/models/loppers.py, nodes right, left, bolt), a fist on each grip, open, round a young shoot, shut, it falls (js/farm2year.js farm2Lop, farm2LopShoots). Blades to the shoot 0 cm. Cherry 345 s (357), apple 708 (702) |
| shovel | handle's end 5.6 cm in his chest as he drives it in | 7 cm further off there, 1.8 cm, 0 % |
LEARNED: keloClock counts at most a step between two askings: for a time over a whole stop use Date.now(). `apply()` in kelo_lib.py clears the selection.

| post driver (found on sheet 13, wrong in 9f2b0456 too) | a model is placed by the middle of its box, its tube is 5 cm from there; the test and the probe both asked the origin | farmPostTube reads the drawn tube (js/farmfence.js). ANY step that puts a tool's own end somewhere by its origin may have this |

## 1b. AFTER READY 1: CODE TO TAKE = c1e978be0 (Join #19 has it for update 4). Its gates
The only game file changed since a0da83f5 is js/farmfence.js: its 23 test files 173 of 173, both builds, smoke (175 models, 0 page errors, 0 missing), live's six saves 0 page errors, farms differ: nothing, both fences played, 58.1 and 44.4 s a post.

## 2. Gates of READY 1
Affected against trial/update4c 5a79d7a3: 168 files, 2388 of 2388, on the commit before the last; the last changed four times in js/farmpick.js: its 23 files 174 of 174. Both builds, smoke (175 models, 0 page errors, 0 missing). Live's six saves (dd79b23dd): 0 page errors, farms differ: nothing. Played to the end: the pick, both prunings, house desk 283.5 (284.1), meal 388.4 (388.8), rest 290.2 (290.6). Checker 917c48a7ba. NOT run: frame times, full npm test.

## 2b. OPEN, in this order (the coordinator's list on sheet 13, 2026-12-31; NOT begun but for the leads)
1. Crate (pair 2): fingers through the hand holes, thumbs over the rim, both ends. Lead: js/kelo-handoff.js keloGrips searches a face at 45 % of the height and never knows of the holes; a flat palm (js/kelo-ik.js) will not go into one: it needs a grip of its own as KELO_HANDLES has.
2. Boots (pair 4): a real rubber boot (rounded shaft, open top, foot, heel, tread), small, the same in the rack and on his feet: tools/blender/farm/farmhouse_in.py line 312, node tool__boot. farmLifeBootsShift counts on its rim at 0.24 m and its foot 0.088 x 0.25.
3. Beans (pair 5): pods in his fingers on the way to the crate, and in it as it fills (js/farm2year.js farmPickBed: `one` is what he carries, crate.userData.fill; not looked at whether beans have either).
4. Forklift (pair 6): right fingers round the knob, left round the rim: they stand open beside them (js/cabcontrols.js cabMastHand, grip 0.85 is asked).
5. Truck weld (pair 7): the yellow squares are js/scene.js weldingSparks, THREE.Points of 0.07 with no picture on them; the benches have js/weldlook.js weldSparksMake, weldSparksThrow. The same there and wherever he welds, grinds or cuts away from a bench; list the places that had them.
6. The same eight pairs again (scenes/sheet13.xj.js); labels of 2 and 5: live has no crate.
7. The sweep. LA: 31 of 33 played (iceCream, pacificSurf at the coast not), at most 200 s each, so 14 or more not to their end; the misses in tools-la-17.txt: a tee and a top 14, 15 cm off his palm (Sunset Threads), a tee 19 and skates 10 cm into his hand, a salad 6 cm in him. Cooking, pastimes (^(do|own):, 114) and #12's 117 NOT played.
The loppers' lower handle in his hip: 127 looks, none over 3 cm, 2.1 at the most.

## 3. Probes
scenes/orchard, boots, prune, dig (.xj.js), sheet13.xj.js (big pictures from places given in his frame).

---

# Hands and mind #16 (2026-12-30), on fix/hands-mind12 (from #15's 121e34eb). READ FIRST; #15's to #1's handoffs follow below. READY 1: 9f2b0456

STOPPED at the context limit. Point 1 (fencing) done, of point 2 the squash and the beans. Points 3 and 4 NOT begun.

## 1. Fencing, cured (js/farmfence.js farmPostWork)
| what | cause | now |
|---|---|---|
| driver beside the post, fists 12 cm off | its grips had to be 1.7 m up, he reaches 1.49; its tube was thinner than the post | the same gas driver with the long handles sold for tall posts (tools/blender/items/models/post-driver.py: 1.10 m, grips 35 cm below the tube's mouth, tube for a 12.5 cm post). Its name is the same: old saves need nothing. Over the STANDING post, held at the lower grips: 2 to 3 cm, 6 to 9 for a moment as his hands slide |
| tube in his face as he lifts it (found by --tools, not by eye) | he stood as near as he works | half a step back while he lifts, by farmStepIn; at a low post his hands are higher on the grips (0 % of looks, 2.5 cm at the most; was 10.5 in 16 %) |
| lying post not held | it lay in the ground, and he did not get down to it | it lies on the grass, js/kelo-clips.js workFloor (a deeper bend, for anything on the ground) |
| arms crossed at the wire | the wrong hand had it | the hand on the wire's side holds its end, the other lies flat on the post |
The engine of the model was towards his face when he carried it: turned round. A post: 58.1 s (before 58.0), pasture 44.4.
Left: driver to 4.9 cm in his leg for 4 % of the looks at the pasture.

## 2. Squash and beans, cured (js/farm2year.js farmPickBed)
Crate 19, 20 cm into his hand: now 1, 2 (he turns to it first). Open hand 35 %: now 1 to 2 %. 903.6 s (before 896.8), 806.3 (800.0).

## 3. Gates on 9f2b0456
Affected against d6c475dd: 138 of 138 files. build:site, build:web, smoke (174 models, 0 page errors, 0 missing). Live's six saves (origin/main d2d2177b; "dd79b23dd" could not be fetched by its short name): 0 page errors, farms differ: nothing. Both fences played, three posts each. Pushed.
On EARLIER code of this branch, not again on the last: the whole farm fence to its end (from a fifth on; true, 8346 s of game, 0 misses of his hands, but the face, cured since); frame time against d6c475dd, High town -2.6 % (+/- 1.7), farm -2.4 (1.7); Low town +1.9 (1.4), farm +3.4 (2.4), and with the two builds the other way round old against new town -0.3 (0.8), farm -1.5 (2.2): no cost that can be told from the order, 2 % on Low at the farm not ruled out. NOT run: full npm test.

## 4. OPEN, in this order
1. Orchard ladder in his leg (5.8 cm, 51 to 69 % of looks as he walks): seen why. It is carried upright on edge straight before him (js/longtools.js keloLongPose, bar, "board"), his knee swings past its near rail: further out cannot help, it has to go to his side, or level under his arm as a surfboard (userData.underArm); js/farmpick.js farmPickSetUp swings it up from wherever he has it.
2. Boots (js/farmhouselife.js farmLifeBootsTo): only the pose strap_low, no reach at all: his hands need the boot's rim, and the boot has to go from tray to foot with them. Loppers (farm2Lop): hands 34 cm ahead, the end 23 cm from a limb: asks no limb. Shovel (dig).
3. Points 3 and 4 of the brief: the sweep, #12's 117 again, sheet 13. For the sheet, before beside now: fencing is the plainest.
Probe: scenes/fence-post.xj.js (f:1 farm, f:2 pasture; QUIET=1: only the posts' times). Blender needs python3-numpy (apt). A copy of the repository built elsewhere lets a long play run on while you go on: check that it really holds the new code (grep), once it did not and two runs said the same. --tools' IN HIS BODY before you believe pictures.

---

# Hands and mind #15 (2026-12-30), on fix/hands-mind11 (from #14's 37ec178). READ FIRST; #14's to #1's handoffs follow below. READY 1: 6badbfe5 (with Join #18). READY 2: 121e34eb

STOPPED at the context limit. Points 1 and 2 done but for the shovel in his leg; BUG-760 done; the sweep: 104 jobs of the farm and building part played, LA, cooking, pastimes and #12's 117 again NOT.

## 1. Cured, each seen in pictures or measured in the game
| what was seen | cause | now |
|---|---|---|
| the water beside the can (sheet 12, pair 6) | the can's own origin lies 26 cm ahead of its drum | set down by its drum (js/plantcare.js PC_UNDER_TAP); he stands beside the stream; the can is open at its top (watering-can.py); the water one clear rope (pcStreamDraw, a source's `stream`) |
| free hand over the birdhouse beam (pair 8) | no way to lay a palm flat; and the post itself hung 30 cm over the bench | nl, nr beside gl, gr in a step's fn(): the way the face looks, his palm lies on it (js/kelo-ik.js keloFistRound flat); projectRestOn |
| truck weld (pair 2) | the point was on the fuel tank; one fist closed on air (it asked the gun as drawn, which is laid straight again before the hands are asked) | the frame's own plate, looked for finely (garageFramePoint); both fists from the sum, not from the drawn gun. ANY step that asks carriedObject's matrix in its reach fn and tips it by fist.tilt has this fault |
| old filters 21 cm into his hand | he stood 84 cm off; his arm reaches 45 cm from the shoulder | OIL_FILTER_STEP, feet out of the pan |
| his head in the glued side table | bent over it from the end where the clamps stand | garageLeanMost: no lean puts his head in what he bends to (every garageBendTo); taken from the table's front |
| forklift, BUG-760 | indoors nobody told his hands where wheel and levers are | wsDrivePose: C.mast, one hand on the mast's lever, one on the wheel, which turns there too (js/cabcontrols.js cabMastHand). 0.6 to 3 cm, shut 0.85 |
| shovel, axe at the belt 14, 12 cm | 60 cm off | they come to the belt's edge, 8 cm now (asrsSlim) |
| hens' drinker: he poured on the floor a metre beside it | #13's can in one fist turned round what the step held itself | ownHands, spout ahead, upright |

## 2. The sweep (scripts/tool-table.cjs, 104 jobs, before the last three lines above)
30 cards with a thing in his hands. Worst first, NOT cured:
1. Fencing (js/farmfence.js farmPostWork): the post stands in his face and the driver beside the post, his fists 12 cm off its handles. Cause: the driver over a standing post means handles at 2.9 u, he reaches 2.1. Way out: the driver onto the post's top while the post still lies, then both up together.
2. Orchard ladder 6 cm in his leg as he walks (before him 7 cm further off did not help: tried, taken out).
3. Muddy boots off (farm2:house:desk) palm 9 cm off; squash crate 18 cm into his hand; squash and beans picked with half open hands; loppers' far end 23 cm from a limb.
4. Pickup, planks and shears: half open for under 1 s.
Says NOTHING yet: farm:field spray and plough (page lost), farmbuild:* (all wait for a delivery at once), mega:* ("interrupted" after 6 to 35 s), road:new (survey kit), and what was "still at it" after 240 s.

## 3. Gates
READY 1: affected against 37ec178, 168 files, 2111 tests, 1 failed, cured; the 767 tests of the files that name "garage" then passed. READY 2, against 6badbfe5: 435 files, 4010 tests, 1 failed (a plain clock in wsDrivePose), cured; the 426 tests of the files that name workshopbuilding passed, NOT the whole 435 again. build:site, build:web, smoke (174 models, 0 page errors, 0 missing) on both. Forklift and drinker played again after that cure. NOT run: live's six saves, frame time High and Low (Join #18 has them for READY 1; nothing has them for READY 2), full npm test, job times against the build before.

## 4. OPEN, in this order
1. The list under 2, fencing first. 2. farmbuild, mega, road with their things delivered. 3. --la 1, then cooking and pastimes. 4. #12's 117 again. 5. Shovel to 6 cm in his leg (js/kelo-clips.js dig, 3 % of looks), "Sawing to the line" chin 4 cm.
Probes: scenes/probe-take.xj.js (JOB=, WORDS=: every frame of a taking), forklift-hands.xj.js, probe-tap, probe-weld; sheet12.xj.js with EYE='turn,far,up;...'. affected-tests needs a base by sha here (shallow clone).

---

# Hands and mind #14 (2026-12-30), on fix/hands-mind10 (from #13's 4652dec5). READ FIRST; #13's to #1's handoffs follow below. READY 1: 2e7a8a00

STOPPED at the context limit. Points 1 to 4 of the brief done, point 5 (the sweep) NOT begun.

## 1. machine:woodturning gave "false": the game's fault, cured (fce4b214)
"Are his hands on it yet" was asked by the wrist or the flat palm: a closed fist never came within 4 cm. At the lathe he stepped nearer until he was off the floor and gave up. js/kelo-ik.js keloPalmOff(hand, p): palm, hollow of the fist, or the handle's middle the fist closed on (js/kelo-grip.js). Used at the lathe, bench, router, glass, oil, fuel: ANY new wait for his hands asks it. True, 405 s (trial 421.6).

## 2. Sheet 12: .claude/handoffs/hands-sheet-12.jpg, nine pairs, each looked at enlarged. Cured on the way
| what was seen | cause | now |
|---|---|---|
| fist swung right over on the saw in mid stroke, 5 cm off | wrist limit too small for a forearm's roll; at what is straight ahead at shoulder height the elbow's side is undefined | KELO_ROLL_MORE, elbow hangs down there, hand set last (js/kelo-ik.js keloFistRound); axis.way: the tool says which way round (WOOD_GRIPS third value); saw further out |
| chin in the saw's handle (woodshop, 3.8 cm) | he bent over the bench for it | upright at the saw (js/woodtools.js) |
| free hand 24 cm over the watering can | its point was read before the can came into his fist | told from the fist (js/plantcare.js pcPourHands) |
| easel laid down through his own legs (trial too) | everything tall was laid flat | keloHandoffStands: what has feet far apart stands; long tools (a pickaxe) lie |

## 3. The small ones
| what | was | now |
|---|---|---|
| form side | came to him over a metre, 13 cm | he walks to the stack and round the form, 2 cm (js/shopmaker.js castSetForm) |
| impact wrench in his head | 5.7 to 8.5 cm | 0: a length off the nut and the stand (js/garagehall.js GARAGE_NUT_STEP, GARAGE_FACE_STEP) |
| wheel in his head, 9 to 18 cm | he stayed bent with it in his hands | up as soon as he has it (js/garage.js garageTake) |
| wheels off changer and balancer | 8, 9 cm | 2, 1; off the turntable 6 |
| shovel at the pickup | 10 cm, half open | 7 cm, fists shut (keloHandoffFist) |
A thing now waits for hands still on their way, 0.4 s at most (keloHandoffComing).

## 4. A cost that was not the hands (js/chunks.js chunkJobStop)
Kitchen +26 %: a thing in the block of town by his house never stands still and called every joining of that block off, begun again for ever, 2 ms a frame. Whether a build shows it is a race while loading (the trial won it by luck), so ANY build may. Cured; probe: hands-mind/chunk-movers.see.js (SEE= of scripts/perf-same.cjs). What the mover is was not looked into (Mesh<Group<Group, chunk 1,-1).

## 5. Gates
Affected tests against 21ab287a: 360 files, 3805 tests, 10 failed: one real (pickaxe), cured, the others set-ups without the new helper; the 490 tests of the files touched by that pass, NOT the whole 360 again. After the chunks cure 116 of 116 of its files. build:site, build:web, smoke (174 models, 0 page errors, 0 missing) on 2e7a8a00. Live's six saves (main 9c7f9b53): 0 page errors, farms differ: nothing, quarry kept, on e1ab7030 (before the chunks cure). Whole frame against the trial, High, both orders: town +0.9 %, kitchen +1.0, hall +0.4, each +/- 1 to 2. Low NOT measured. NOT run: full npm test.
Times: tire change 645 s (live 1653), casting 1176 (1188), woodshop 1977 (2040), altmill 833 (829), glass 722 (735), digging 185 (190). Slower than live but the same on the trial: oil change pickup 825 (live 770), fuelling the mixer 276 (217, all of it driving to the pump).

## 6. OPEN, in this order
1. The sweep: the 49 jobs at the end of tools-home-12.txt, farm, farmbuild, deed, mega, haul, shape, quarry, road, then --la 1, then cooking and pastimes. The arm and fist code changed (2.), so play the 117 of #12 again too when there is time.
2. Seen, not cured: "Old filters into their drum" (oil change) jumps 21 cm into his hand; shovel to 6 cm in his leg while shovelling (3 % of looks); "Clamp 1 off" (woodshop) 12.7 cm in him for 2 looks of 12; mitre saw and push of a board half open for under 1 s; the wrench's back close to his eyes as he hangs it up.
Pictures quickly: --card '<words>' (only under those cards) and --enough <n> (then stop), scene sheet12.xj.js with its own viewpoints; about a minute with --known.

---

# Hands and mind #13 (2026-12-30), on fix/hands-mind9 (from #12's 3328356; trial/update4c 21ab287a joined). READ FIRST; #12's to #1's handoffs follow below. READY 1

## 1. Frame time of the fist that shuts by itself (js/kelo-grip.js)
It cost: 0.7 ms a frame while it looked (up to 7 in one frame, when it went through the whole tree). Now the tree in pieces of 700, boxes before triangles, triangles told by their bare numbers: 0.16 to 0.26 ms while it looks (scripts/grip-cost.js, the worst case: both hands swept round), worst frame 1.1 to 1.7 (one of 7 on Low in town). At rest nothing: his whole pose 0.425 ms on the trial, 0.415 here (hall, High).
Whole frame against 21ab287a, two copies, both orders, mean of the two: High town +0.9 %, hall +0.9, kitchen +1.0; Low town -0.9, hall +1.0, kitchen -1.9; each about +/- 1 to 2: no cost to be seen, 1 % cannot be ruled out. (That was before point 2; what that adds is once as he takes a thing: keloGripSearch 0.2 to 8 ms, a house plant of 58,000 triangles 20.)

## 2. The misses, by cause
| what | cause | now |
|---|---|---|
| Acrylic, steel plate, skeleton 19 to 37 cm off, copper blank 248 | THE CHECK, not the game: it counted what he only reached for as held, and measured a stretched box (a sheet 3 mm thick) in its own squashed frame | both mended, it proves itself on such a box before every run; the sheets: 0 to 4 cm |
| 3D printer 8 cm, also toolbox, boots, camera, tent, backpack | js/surfaces.js called a thing soft for ONE rubber or leather part: it hung over his right hand like a rag | js/softness.js softBends: only what really bends |
| Easel 28, oak bench 13, folding chair | faces looked for at one height only; the easel's one back leg was towards him | js/kelo-handoff.js keloGrips: the height that has faces for both palms, the other side towards him if need be; the same points for taking, carrying and setting down |
| Planks, fertilizer, shovel in his head at the pickup | he bent to the belt whatever stood on it | js/basements.js asrsBeltPose: to where his hands go |
| Watering can 9 cm | hugged by its drum | by its handle from the belt on, his other palm under its foot as he pours, his hand on the tap's lever |
| Impact wrench 5 cm in his head | held by its middle | by its pistol grip, on the lug nuts (js/garage.js GARAGE_WRENCH, hallLugPoint) |
| MIG gun 13 cm in his chest at the KX308 | he stood hard by the track; the helper only steps nearer | steps back to a gun's length |
| Picking flowers for the vase | there were none: he crouched 4 s with the vase in his arms | five stems one by one into the vase (wildflower.glb) |
| Sanding and measuring a birdhouse, hands 1.2 m off | it stood on its 1.75 m post on the bench, he sanded the air under its roof | made lying on the bench (projectLayOnBench) |
| Skis 62 cm off as he took them | their length counted as height | from where they lie |
| Rotor 9 to 12, chuck blank 8 | a step whose hands ask for nothing just then took his palms off what he carried | keloReach.asks |
| Push stick | open hand | gl, gr in woodRipHands |
| Digging END | the check left out triangles of the ground | the blade is in the ground (picture) |
New in the check: JUMPED INTO HIS HAND, his palm's distance in the frame a thing becomes his.
LA days #2's lines in keloHandoffKeep (keloKeepSettle) are in; for things held by keloGrips only the height eases, not the depth.
Held further off his knees as he walks (#12), his palms were left 6 cm behind: they go with it now (keloKeepPoint, keloHeldShift). All he carries, walking: 0 to 3 cm, a surfboard 5.

## 3. Gates, code 00b154ce
Affected tests against 21ab287a: 356 files, one failed (a test that cut out one function without its new helper), mended and that file passed; the other 355 passed one test-only commit earlier. build:site, build:web good. Smoke 174 models, 0 page errors, 0 missing files. Live's six saves (main 048816e): 0 page errors, farms differ: nothing, quarry record kept. Played on this very code: laser, plasma, woodshop, printer, plants, flowers, the 44 carried things (0 jumped into his hand); the garage jobs, blank, birdhouse, casting, snowman, hens and eggs on builds a few commits earlier. NOT run: full npm test; whole-frame times after point 2.

## 4. OPEN, in this order
1. Point 4 of the brief: .claude/handoffs/hands-sheet-12.jpg, NOT begun. Good "now" scenes with --shots: pickup's lug nuts, flowers, watering can (at the tap and pouring), birdhouse on the bench, easel; and saw, truck weld, lemonade of #11. "Before" build: the trial 21ab287a.
2. Point 5: the 49 jobs (list at the end of tools-home-12.txt), farm, farmbuild, deed, mega, haul, shape, quarry, road, then --la 1; then cooking and pastimes (soup in the pan). NOT begun.
3. Small ones seen: form side at the casting yard 13 cm as he takes it kneeling (js/shopmaker.js castSetForm), shovel at the pickup 9 cm and half open as he reaches, wheel off the balancer and at the tire changer 9; saw 3.8 cm in his head "Sawing to the line"; block and rule cross his chest for a moment as they come out of his pack; can 8.7 cm in him for one look as he lifts it at the tap; basket of eggs 4.8, printer 3.9 in his leg.
4. machine:woodturning gives back "false" in this check; whether it did before is not looked into.
How to run: the skill, and `XJ=.claude/handoffs/hands-mind/scenes/carry2.xj.js` (and carry.xj.js) for what he carries; hold-probe.xj.js prints palms, targets and faces (needs KNOWN=<the --known file>); --shots 'words of the card@every ms@how many@x,y,z off him'. Pictures with --looks take 3 to 5 times as long. A run that ends "still at it" now also gives back what window.__pr holds.

---

# Hands and mind #12 (2026-12-30), on fix/hands-mind9 (from #11's bc6c706). #11's to #1's handoffs follow below. NOT READY

STOPPED at the context limit. Point 1 done. Point 2 (BUG-746) done but for the lines under OPEN. Point 3: 117 of the 166 home jobs of the first part played, their misses NOT cured, LA not begun. Points 4 and 5 not begun, no sheet 12. The code is 46c2a62.

## 1. His fist shuts by itself (js/kelo-grip.js, called in keloApplyReach, js/kelo-ik.js)
Every hand a step sends somewhere without a grip of its own looks at the faces within 7.5 cm of its point (what he holds first, else the world; 2500 triangles a frame, once, and again when the point leaves). A bar: shut by its thickness, wrist turned to it, palm drawn onto it up to 5 cm. A knob: shut. A sheet, wall, big box: left as it is. So a flat hand on a sheet needs nothing said; a step that must stay open on a bar gives gl, gr or opts.grip about 0.12. A step's own gl, gr always wins; "both hands on one point" (one point for both) is left out.
Frame time NOT measured in the game (unit test only: a 48,000 triangle ring, under 6 ms in any frame).

## 2. BUG-746, long and wide things
| what | was | now |
|---|---|---|
| A 3 m pipe, lumber, carried | aslant through his hips, 7 cm (3.2 cm in the pose test) | along his right side (js/longtools.js, "past") |
| Something tall that stands before him, taken | bent down, his head up to 19 cm in it | taken upright at his hands' height, standing further off (js/kelo-handoff.js, KELO_HANDOFF.tall, tallAhead) |
| Skis | 4 to 5 cm in his head | top leans away |
| Boxes, logs, cello while walking | about 5 cm in his knees | 6 cm further off as he walks (KELO_STRIDE_Y, js/animations.js) |
| Wide open things | palms 9 to 28 cm from any face | keloHandoffFaces finds the faces at carrying height: guitar and folding chair cured, easel and oak bench NOT |
The check: scripts/tool-page.js "through", printed by tool-table.cjs as IN HIS BODY. Scene: scenes/carry.xj.js, 35 things taken, held, walked with and laid down (about 3 min in two browsers). Cards over 3 cm: 22 before the cures of taking, 5 now, to 5.1 cm. That scene was NOT played on the old build; on it "sh:1 bench" shows the planks 13.4 cm in him.

## 3. The sweep: .claude/handoffs/hands-mind/tools-home-12.txt (table, then the 49 jobs not played yet)
It ran on a build BEFORE "low things further off his knees". Worst first, none cured:
- Sheets in the machine jobs: "Taking an acrylic offcut" 37 cm, "a sheet of plate off the stack" 32, "Lifting the skeleton" 28, "Taking it to the next station" 24, "Lifting an acrylic sign" 23. Probably one cause (js/machines.js), not looked into.
- "Taking a copper-clad blank" 248 cm; laser-cut sign on the stairs 25 cm.
- "MIG welding the cracked frame" on the KX308 excavator: gun 13 cm in his body. Impact wrench 5 cm in his head (excavator shoes, truck lug nuts).
- Open hand: push stick, boards at the mitre saw, glass vase.
- Not misses as far as I can tell, not looked at in pictures: "Digging" and planing END (the end is measured in the air), juggling, typing.

## OPEN, in this order
1. Those misses, then the 49 jobs, then the other home jobs (farm, farmbuild, deed, mega, haul, shape, quarry, road), then --la 1.
2. Planks taken at the pickup point: still 13.4 cm in his head ("Pine planks arrived at pickup!"): opts.from says where they stand, so they are not moved off. Easel 28 cm, oak bench 13 cm from his palms.
3. Gates for READY 1: frame times (town, garage hall, kitchen) and live's six saves, both NOT run.
4. Points 4 and 5 of the brief.
How to run a part: `node scripts/all-jobs.cjs --site <copy of _site> --out <dir> --only '<regex>' --tools 1 --group 4 --jobs 2 --cap 240 --cap2 240 --known <file>` (about 40 min for 166 jobs; it goes on where it stopped). An XJ scene is added to the whole job list: give --only its exact name.

## Gates on 46c2a62
Affected tests against bc6c706: 135 of 135 files. build:site, build:web good. Smoke 174 models, 0 page errors, 0 missing files. Saw, truck weld and lemonade played again: 0 misses. NOT run: frame times, live's six saves, full npm test. New tests: grab-itself, long-beside-him (each of its 3 fails on bc6c706).

---

# Hands and mind #11 (2026-12-30), on fix/hands-mind9 (from #10's b35a25831). #10's to #1's handoffs follow below. NOT READY

STOPPED at the context limit: point 1 (BUG-744 a, b, c) done but for the open lines below; point 2: the check is built, the sweep over ALL jobs is NOT run; points 3 (only what goes into pot and jug) and 4 NOT done. No sheet 12.

## Why (seen in pictures from two sides, scripts/all-jobs.cjs --sides 1)
| what | cause | cure |
|---|---|---|
| Every tool lay beside a half open hand | NOTHING shut his fingers when a step sent his hand somewhere (setKeloReach): grip stayed at rest, 0.3 | js/kelo-ik.js: a step's fn() may give gl, gr (how far each hand shuts) and al, ar (the way the handle runs, world): keloFistRound turns the wrist so the handle runs through the fist and solves the arm again. opts.grip as well. A carried thing in one fist (userData.fist): 0.88 by itself |
| a) Sawing at the bench | the saw was there, his hand open beside its handle | js/woodtools.js WOOD_GRIPS, woodToolGrips (bench and woodshop); the step a little longer. The card said "Sawing" while he carried the cut planks to the bay: now "Carrying the cut pieces to the bay" |
| b) Welding a truck frame | a big truck was lifted 1.2 u, over his reach: nothing at his height, the nozzle stopped at a point of its box, in the air | lifted 0.3 for this job; js/garage.js garageFramePoint: a point of the body's own metal at 0.95 to 1.55 u, never through a wheel. His other hand under the gun's neck. Both gloves were on |
| c) Lemonade | the thing was tipped INSIDE what he carried, his hands stayed where the carried thing was: bottle, basket, sugar box all hung in the air | js/pastimes.js stoveTipIn anew: the thing goes where the step says and his hands are on it in the same frame. Counted things one by one; lemons laid on the board, cut with a knife, each half pressed over the jug (lemon-press.glb, tools/blender/items/models/lemon-press.py) |

## The check
all-jobs.cjs --tools 1 (scripts/tool-page.js): under each card, standing: tool drawn, palm to its faces, how far that hand is shut, its far end to the nearest face of the world. `node scripts/tool-table.cjs <out>` prints the misses, worst first.
On b35a25831 it finds all three: sawing (open hand 71 % of the step), the truck weld (open 100 %, nozzle 23 cm from anything), lemons (no palm within 7 cm, 10), sugar (9), bottle and spoon (open hand). Here, the same scenes: 0 misses; hand 1 to 6 cm from the thing, shut 0.5 to 0.92, the nozzle on the steel. It does not see a thing that goes THROUGH him (OPEN 1), nor whether a gun points at the right place, only that it is near something. "Sawing" was measured with its first version only.

## OPEN, in this order
1. Carrying the cut planks to the bay: they stand aslant THROUGH his body and his fingers come out of the board (look-pictures of "sh:1 bench"), before and after. Cause not looked into.
2. Run --tools 1 over the whole job list (home, then --la 1), the table, cures. Reaches that give no gl/gr still have open hands: 60 and more callers of setKeloReach({ held: true }); the table names them. Give each gl, gr, al, ar.
3. A soup and another dish in the pan with the new stoveTipIn: NOT played.
4. Point 4 of the brief (the two dead cards), the three missing pictures, sheet 12, frame times, live's six saves.
Blender: PYTHONPATH with numpy for Python 3.12 (pip install --target X --python-version 3.12 --only-binary=:all: numpy).

## Gates
Affected tests against b35a25831: 152 of 152 files. build:site, build:web good. Smoke 174 models, 0 page errors, 0 missing files. NOT run: live's six saves, frame times, full npm test. Test: tests/shut-fist.test.js.

---

# Hands and mind #10 (2026-12-30), on fix/hands-mind8 (from #9's 27a47bb); #9's to #1's handoffs follow below. READY

READY: the code is 6296aef (what comes after it is this file, GEMINI.md). Not merged with trial/update4c e2d81eb here; a trial join of the two had no conflict and builds.

## Cured (each seen in pictures or measured)
| what | was | now |
|---|---|---|
| ANYTHING he carries between his palms at a quick walk (js/kelo-ik.js, js/kelo-handoff.js keloHandoffReach) | his hands hung 25 to 30 cm behind it (hand targets eased in the world, and one frame old) | 0 cm (measured with a carton, 26 s) |
| Planks on the work bench, and in the bay (js/projects.js projectStackDown, handoff option flat) | stood on their END, he sawed over his head | lie along the bench, the saw on them; his own logs: one log before him under the saw |
| Lemonade and other cold drinks (js/pastimes.js stovePrepBuild, js/shopmaker.js) | stirred in the frying pan, empty hands | a table with a glass jug beside the stove (prep-table.glb), water first, the jug fills, long spoon. Hot drinks and food stay on the hob |
| What the card names while he cooks (stoveTipIn) | not in his hands | out of his pack, tipped over the pot, back into it. The pan stays on the hob, the finished thing goes through his hands |
| Bag of lemons, onions, pears, potatoes | a basket of red apples | their own colour and shape |
| Tow chain (js/maintenance.js, tow-chain.glb) | a grey ring, then a bar | a coil of chain in his hands, a chain between the two machines, his hands at the hitch and the eye |
| Parts parcel | a plain brown block | a carton |
| The crate pad | a new delivery while the emptied crate still stood would have stayed on the pad after the forks took it (read in the code) | cured, tested in the code only |
| "Digging the side ditches" (js/roadworks.js) | 100 s beside the excavator, arms hanging | the card says he looks them over |

## Played, right
Gun off the garage cart while he holds one, and back (visible: yes, no, yes); bicycle frame weld (nozzle 0.1 to 5.1 cm from the crack); dump truck frame; bench after the woodshop has cut; the crate (stands till he is about 27 u away, gone at 33); squash; T-shirt (0 to 4 cm); corn dog to 27 s. Picnic table in the bay: the empty hands are his walks back for the next part (18 of 230 s).
The star card is stage make-up on an acting job (a costume with kind 'star'), not the Walk of Fame: right.

## Cards: 1 still not seen, farm.js "Digging the drainage ditches" (#9 played it: at the wheel, 63 s on foot with empty hands, no picture)
Cannot come up any more, still in the code: trips.js "Digging with the excavator" (excavator 11.2 u, lowboy 8.6: always the low-loader), workshopnorth.js "Grinding out the frame crack" (needs job.trailer, nothing sets it). Never came up: earthworks.js "Digging the side ditch" (1 play), shopmaker.js "Wiping it dry" (2 plays). All in scripts/hands-cards.json.

## OPEN
- A tow by the bulldozer ended "stopped short of the shop" and a picnic table on the forklift "interrupted" in 2 of 6 plays (Driving's; my scenes placed the machines).
- The corn dog's last bites after 27 s not looked at again.

## Gates on 6296aef
Affected tests against 14e725c2b: 230 of 230 files. build:site, build:web. Smoke 174 models, 0 page errors, 0 missing files. Live's six saves (main a7423ff64): 0 page errors, farms differ: nothing, quarry record kept. Full npm test NOT run.
Frame time, joined with e2d81eb against e2d81eb: garage hall High 10.0 / 10.2 ms, Low 8.9 / 9.0; kitchen High +1.6 % (+/- 4.8), Low -0.6 (1.7); woodshop Low -2.3 (1.7), High +1.6 (0.7) in the first minute (swapped the same), after a minute's rest -2.6 (2.2): no lasting cost.
Sheet: .claude/handoffs/hands-sheet-11.jpg. Scenes: scenes/cards3, cards4, point2, sheet11 (.xj.js). hands-look.js: window.__lookFrom puts the near camera where a scene wants it. Blender: PYTHONPATH with numpy for Python 3.12.

---

# Hands and mind #9 (2026-12-30), on fix/hands-mind8 (from #8's 14e725c2b)

STOPPED at the context limit. Point 3 (the seat) is done, point 4 mostly, point 1 partly (20 cards left), points 2 and 5 not done, no sheet.

## Cured
| what | was | now |
|---|---|---|
| Sitting on a bench with a back (js/shopmaker.js makerSeatTop, makerSeatArm) | on top of its BACK, some 40 cm over the seat, hands in the air | on its seat, back against the back, a hand on each thigh. Seen from the side: oak bench. Garden bench, stool, two kinds of chair: seen on their seats BEFORE the last change to the hands. Feet on the ground: seen on the stool; at the bench a log of the fire hides them |
| Frame weld in the garage (js/garage.js garageMigWeld) | nozzle 20 to 29 cm off the crack, sparks from another place | nozzle 0.2 to 3.1 cm from the crack (measured, pickup), sparks from the nozzle, he stands between the wheels |
| Gloves there | bare hands | a stand with welding gloves in the hall (glovesWeldG, js/workgloves.js), on before, off after: seen. The bicycle's frame: same code, NOT played |
| The gun on the welder's cart | one mesh with the cart | part "gun" (hall.py hallmig), out of sight while he holds one: code and test, NOT seen in a picture (my camera stood wrong) |
| Writing to the person who codes his world (js/coderequests.js wishWriteAt) | waved at his porch | at a computer at NetNode |
| Unpacking a crate by hand (js/cratepad.js) | stood a step off, the crate was gone | both hands on its lid; it stands until he is 24 u away (that end NOT seen) |
| Packing a farm order (js/orders.js vorderPackAtTable) | arms hanging at an empty table, then a crate in them | crate off the stack, on the table, hands in it, up again |
| Building at the bench what the woodshop has cut (js/projects.js) | sawed the air: nothing on the bench | goes on to the building: NOT played after the change |

## Cards still not seen (20)
- agent.js Welding a stand-in: played, but the card itself never came up (he goes straight to the welding, "MIG welding part 2 of 2", which looks right); workshop.js "Welding: <title>": the same.
- assembly.js Writing the bill of materials: played, up for under a second; he sits at the computer. Not in a picture.
- assembly.js "Welding: ...": my scene gave false (parts list set by hand); look at buildNextSubAssembly's conditions.
- earthworks.js side ditch: startRoadworks(null, null) gives a road without a line (J null): set data by hand or give from and to.
- electronics.js scraping, screwing the lid; shopmaker.js Wiping it dry: the job must be collected; ending the cycle by hand did not do it (c.until is not the right field).
- emptypallets.js parking bay 1, heavygoods.js Post Office: my scenes set no pallet / no waiting thing.
- farm.js drainage ditches: 900 s played, on foot 63 s with empty hands, the rest at the wheel; no picture.
- farm2year.js Feeding the cows (from the mixer), Washing and packing; farmpack.js Washing the harvest: X.plots is empty in a new farm: use the job list's own p (scripts/all-jobs-list.cjs, 'harvest ').
- lastudio.js star. projects.js both saw cards WITH wood on the bench. trips.js excavator: planned as "lowloader", never the trailer: it may be that the card cannot come up any more. woodshop.js Making .... workshopnorth.js Grinding out the frame crack (a dump truck, garage:body dump truck).
Scenes: scenes/cards2.xj.js, --cap2 must be set as well as --cap with --group 1.

## OPEN
- Lemonade is mixed in the frying pan on the stove, and what the card names (tomatoes, onion) is not in his hand.
- Putting it together (picnic table in the bay): he stands with empty hands beside the pieces for part of it: not looked into.
- Points 2 and 5 of the brief: squash, parts parcel, tow chain, the corn dog, the T-shirt.
- Rule found: inside a reach function his body is half posed. Where a held thing IS, take from its matrixWorld (the last picture), not worked out anew.

## Gates
Affected tests against 14e725c2b: 124 files passed. build:site, build:web good; smoke 174 models, 0 page errors, 0 missing files. NOT run: a save from live, frame times, full npm test.

---

# Hands and mind #8 (2026-12-30), on fix/hands-mind7 (from #7's a024d97, trial/update4c 3413172 joined). NOT READY: 26 cards still not seen

## Cured
| what | was | now |
|---|---|---|
| Picking the green beans, the squash (js/farm2year.js farmPickBed) | stood at the bed's end, arms hanging, 531 s | a crate from the packing shed beside him, on his knee, one hand at the plant, the other to the crate, which fills: seen with beans, squash NOT played |
| Sitting on a seat he made (js/shopmaker.js) | the bench out of his hands stayed for good beside the one he sat on, his feet in it | one bench, set down, taken up again: seen |
| The same fault, `placed: true` (no function) (js/maintenance.js) | parts parcel and tow chain left lying for good | parcel tidied when he is away, chain gone as the hooked one is drawn: NOT played |
| Frame weld in the garage, truck and bicycle (js/garage.js garageMig*, js/bikestand.js) | sparks off his bare fist | the studio's MIG gun off the cart, 1 cm from his palm, its lead, back on the cart: played; in the pictures the gun itself is mostly behind his hand |
| Last bites of crepe, cone, corn dog (js/bites.js eatOutTip, biteOff) | 10 to 27 cm from his mouth | nearest in each bite 1.5 to 6 cm. His fist was sent by where the food was drawn a frame before |
| Filling in an old hole (js/mining.js) | without a shovel the auger of his fist turned | takes the shovel as he begins: seen (the missing shovel came from my scene, not from a game) |
| Concrete: "Setting the forms" while he digs (js/plants.js) | card said forms | "Digging out for the forms" |

## Looked at, right
Train ticket (0 to 3 cm from both palms, then into his pack), trying on the tee (both hands on it), survey kit on its tripod, watering, hay fork, layer mash, gate hinge, jackhammer, playing with the cat, post driver in the orchard, spreading concrete. The can of diesel: measured only.

## Cards still not seen (26)
- agent.js: Welding a stand-in for the ${thing}
- assembly.js: Writing the bill of materials
- assembly.js: Welding: 
- coderequests.js: Writing to the person who codes his world
- cratepad.js: Unpacking the crate of ${c.what}
- earthworks.js: Digging the side ditch
- electronics.js: Writing the firmware
- electronics.js: Scraping the enclosure off the bed
- electronics.js: Screwing the lid shut
- emptypallets.js: Making room in parking bay 1
- farm.js: Digging the drainage ditches
- farm2year.js: Feeding the cows
- farm2year.js: Washing and packing
- farmpack.js: Washing the harvest
- heavygoods.js: Making room at the Post Office
- lastudio.js: Sticking on a star
- orders.js: Packing: ${short}
- projects.js: Sawing logs into rough boards
- projects.js: Sawing the pieces to length
- quarry.js: Drilling and blasting
- shopmaker.js: Wiping it dry
- shopmaker.js: Making ${o.dish} for ${o.for}
- trips.js: Digging with the excavator
- woodshop.js: Making ${wsWhat(pr.name)} in the woodshop
- workshop.js: Welding: ${title}
- workshopnorth.js: Grinding out the frame crack
Played but the card never came up: do:buildProject and project:bench (saws in the woodshop instead), do:cookFoodOrder ("no order"), trip:excavator ("cannot"), la:studio:star ("not there": give him the star's shop first), road:new (waits for the survey kit), farm2:harvest potato (PAGE error in prepare: "reading 'position'", not looked into), machine to the end:pcbmill. Their results were read by title only: 'Feeding the cows' was played (xk:cows from the mixer) and farmland:drain too (he walked, empty hands; no picture), look at those first.
Scenes: scenes/cards.xj.js (XJ=), scenes/bites.xj.js. Pages need state.isPracticing = true, or he tidies his tool away.

## OPEN
- Corn dog, late bites: 7 cm in one picture, his fist before his eye.
- The gun drawn on the hall welder's cart is one mesh with the cart: it stays there while he holds one. Needs a node of its own (tools/blender/workshop/machines/hall.py hallmig).
- He welds in the garage without gloves: no welding gloves in that hall.
- xk:can of diesel gave false after 58 s and the can stayed 34 s in his hands with no step (called alone, may be the scene).
- The T-shirt with hanging arms was not seen. Orchard: the trees themselves (only the trellis was played).

## Gates
Affected tests against 3413172: see the report. build:site, build:web good, smoke 174 models, 0 page errors, 0 missing files (before the last two-line change in js/shopmaker.js). NOT run: a save from live, frame times, full npm test.
Sheet: sheet-10.jpg (four changes, before beside now).

---

# Hands and mind #7 (2026-12-30), on fix/hands-mind6 (from #6's 0fce8aa). READ FIRST; #6's to #1's handoffs follow below

## 1. The check proves itself now, and what it found
scripts/held-page.js `__held.prove()`: before every run of play-check.cjs and all-jobs.cjs --hands 1 a known thing is put into his hands (carried, held by a tool's grip, taken out of the world, shrunk, put away by the clock, at his palm). Not named: the run stops with an error. `--blind` (play-check) tries that: it stops. New list IN HIS HAND (held.json "pops"): whatever is put into or taken out of the world within 20 cm of a palm, and which code did it.
Seed 7 (new game) and seed 23 (farm-day.do.js), both 7:00 to 10:00, day 200, --diary --answer 1. BEFORE the cures, worst first:
| seed | what | how long / how | cause | cure |
|---|---|---|---|---|
| 23 | a second 3D printer from the post | in his arms 781 s with no step for it: thinking, NetNode, both balloon flights, fetch with the dog. BUG-699 WAS NOT CURED for this case | the rule knew only the printer that goes to the bench (this one has a printer on the bench already) | js/jobtools.js handsLeft / handsLeftGo: free with anything no step waits for: onto its shelf, or down by hand, before he begins anything of his own |
| 23 | foam pipe insulation; box of 6 solar path lights | 62 s, 61 s, "Thinking about ..." something else | a thought began right after the post | js/readydeeds.js readyHandsFree: set down first |
| 7 | copper pipes; HP agent cartridge; box of nitrile gloves | 61 s each, the same | the same | the same |
| 7, 23 | saw, hammer, sanding block of plain boxes at the work bench | sprang into his fist with every card, beside the real saw | js/workbench.js ensureWorkBenchTool | none while his hands are at the work |
| 23 | chunk of mica, loaf of bread (7: survey kit) | there from one frame to the next as he puts them away | js/storehouse.js putAwayItems made a new one in his hands | out of the pack on his back over his shoulder (js/kelo-handoff.js keloHandoffOutFrame): seen with the mica |
Vanished out of his hands: 0 in both.
AFTER, on the last build with trial/update4c e2ec3da joined, both mornings whole, 7:00 to 10:00: 0 held over 20 s without a step, 0 vanished, 0 page errors. One run before it had still found the second printer 47 s in his arms: right after the post he DECIDED to weld something (js/agent.js decideNextAction); now readyHandsFree comes before that too. Two mornings are two mornings: other seeds and hours are not played.


## 2. LA, all of it played with --hands 1 --looks 1 --grips 1 and looked at in contact sheets
| what | was | now |
|---|---|---|
| Funnel cake, tacos, crepe, strawberry cone, corn dog, pretzel, lemonade, pier lure | the first four and the pretzel not looked at | right: a dish on the table, a cone in his fist, 3 to 10 cm from his mouth |
| Whatever he carries between both palms (casting paper, throw, tee, tray) | palms 5 to 7 cm off it | 0 to 5 cm, standing and walking: js/kelo-handoff.js keloHandoffKeep, at home too |
| Mint cup | shrank away on the table | up from the table, into his pack |
| Root beer float | as full at the end, the mug went into his pack | it sinks and gets less, the mug stays on the table |
| China cup at the cafe and in his own kitchen | into his pack | on the table; back under the spout |
| Costume cap, bow tie, scarf | he lifted EMPTY hands to his head, the hat stayed on the shelf (the room's static merge had emptied the holder) | in his hands 0 to 4 cm, off the shelf |
| T-shirt | - | tee held 0 to 4 cm, tried on, handed over; 21 cm from one hand for a moment as he lays it on the counter. The hanging arms were NOT seen again |
| Surf leash off | not looked at | measured: hand at most 5.1 cm from the cuff, 9.6 cm from his ankle; seen |
The ten places not played: all played, good. The train ticket was NOT looked at. Food for one place: scenes/la-one-food.xj.js with XJ=.

## 3. The stations
- The SLS part: he takes it out of the blaster and home (js/additive.js: heavyMade false, no more keep). It was a nylon part of a pound "too heavy for the stair".
- MJF station and waterjet: both arms in through the ports in their own gloves (Blender part "gloves"), the brush or the lance in his right hand: seen.
- The drift: js/skins.js skinStepBack, the rule that keeps a skin's head out of what he stands at; the moving lance asked for step after step, 9 cm to and fro. Now one step as his arms go in, then his feet stay (skinAway.still).
scenes/stations.xj.js plays a job to its end and says which code moved him.

## Gates for part A
Affected tests against 0fce8aa: 4 failures, all mended, those files and all that name js/kelo-handoff.js again: passed (the rest was not run again after that). build:site, build:web good; smoke 174 models, 0 page errors, 0 missing files. Saves from live's main: a whole farm (differs: nothing, 14 buildings) and one made in LA: 0 page errors. Frame times against 0fce8aa: town High +0.6 % (+/- 1.8), Low -0.1 (0.9); LA street High -1.5 (1.4), Low +1.8 (0.9) and, longer, -2.1 (2.9). Full npm test NOT run.

## 4. The cards (scripts/hands-cards.json): 40 of 115 still "not seen yet", 3 were lines of parts lists and no cards. NOT finished
| card | was | now |
|---|---|---|
| Digging out a little hollow | the snow shovel in his hands, 129 s | the digging shovel (js/landscape.js hasItem, js/jobtools.js holdJobTool): seen |
| Walking through the herd | he stood in one spot for 120 s | "Looking the herd over from the fence", from place to place along it; in the barn "... from the alley": played |
| Treating <cow> | the syringe there from one frame to the next | out of his pack and back into it: in his hand 149 of 152 s |
| Feeding the hens | the sack in his arms while he still walked | he stops and takes it up |
Right, seen or measured: sawing to the line, sanding the edges, filling the fuel trailer, drilling the ice, pruning, picking apples, digging the part out of the build unit, measuring, sanding a project, playing fetch.
Next: play the rest with all-jobs.cjs --hands 1 --looks 1 --at 3 --only: garage:body pickup, fuel:dump truck, farmland:drain, farm2:(harvest potato|sell at the stand), farm2:from the start (planting the orchard), quarry:from the start, do:buildProject, la:studio:star, own:shopMakerOnMyOwn. --cap 420 to 900.

## 5. The dog
It stood stuck beside a wall: let into the wall's margin for a ball there, it was not let out for the next. js/companions.js companionWayOut. scenes/dog-forty-balls.xj.js: 11 of 26 balls not fetched before, 0 of 26 after.

## Sheet
sheet-9.jpg: six pictures, not nine: the MJF station and the bead blaster were too far from the follow camera's lens in that run (it stood outside the building: Camera's), the hat was hidden behind him.

## OPEN
- The crepe, cone and corn dog: the last bites end 13 to 26 cm from his mouth, because they get shorter and his arm goes no further.
- The train ticket, and the T-shirt with hanging arms, not seen. The survey kit not looked at after the join.
- NEW FIND, not mine: tests/dig-goods-place.test.js "in 400 picks of his own" failed once in 4 runs: a dig spot at (11.7, -28.3) beside his heavy goods (js/mining.js chooseDigSpot, unchanged here).
- fuel:KX308 excavator gave "false" once (before the join), not looked into.
- scripts/all-jobs.cjs --wide 960: large pictures; --blind in play-check tries the proof of the held check.

## Gates for part B (joined)
Affected tests against e2ec3da: all but the one above. After the last change 486 files (all that js/agent.js and js/companions.js reach): all passed. Builds good, smoke 174 models, 0 page errors, 0 missing files; a farm save from live: differs nothing. Frame times against e2ec3da: town High +2.1 % (+/- 1.9), and with the two swapped the joined one is the faster by 1.6 (1.2): no cost to be seen; Low -1.2 (0.6); LA street High -6.9 (4.6), Low +2.4 (3.9): says neither yes nor no. After these only js/agent.js (one line), and two check scripts changed. Smoke and a save from live made in LA on the last build: 0 page errors. Full npm test NOT run.

---

# Hands and mind #6 (2026-12-30), on fix/hands-mind6 (from fix/hands-mind5 13a64e91c). READ FIRST; #5's to #1's handoffs follow below

STOPPED at the context limit in the middle of point 1 (LA). NOT READY: old save and frame times were not run. fix/hands-mind5 was not merged in again (077e5cf there is its handoff only: this file will conflict, keep both).

## The held-things check was BLIND: what #4 and #5 say of "held over 20 s" proves nothing
scripts/held-page.js and hands-page.js read what he holds through (0, eval), which the page's rules (CSP) refuse after the first wait. Proven: a telescope kept in his hands 47 s with no step wanting it: old script "0 things held", repaired one names it.
Blind were: HELD (over 20 s), "taken out of the world" in VANISHED, "off" and part of "held" in hands-table. Not blind: VANISHED "shrunk away" and "put away by the clock" (they hook the game's function). Cured here; seed 7's whole day must be played AGAIN with it (point 4).

## New tool
all-jobs.cjs --hands 1 --looks 1 --grips 1 (scripts/grip-page.js): for each thing he holds, how far EACH palm is from it standing and walking, how it leaves his hands, pictures of those moments, and at a table how near the food comes to his mouth. 2 to 5 minutes for two LA jobs:
`node scripts/all-jobs.cjs --out <dir> --known <file> --la 1 --hands 1 --looks 1 --grips 1 --jobs 2 --group 2 --only '^la:(coast:foodStalls|city:parkTrucks)'`
"one": held in one hand, only the nearer palm counts. 62500000000 cm means its model has no mesh at that moment (the costume cap and bow tie, see below).

## Seen in pictures and cured
| what | was | now |
|---|---|---|
| Bought in a shop, at its door | shrank away in his hands | over his shoulder and in at the top of the pack on his back (js/kelo-handoff.js keloHandoffPack, setCarriedObject(null, 0, { pack: true })); seen from the Follow camera with the clapperboard |
| Tacos, salad (funnel cake: same code) | the tray hung between his hands and shrank with every bite | it stands on the table and gets emptier piece by piece; a piece in his fingers goes to his mouth (tacos: 3 to 4 cm at 14 of 14 bites measured); the empty tray into his pack once he is up |
| Corn dog | loose between his hands | in his fist by its stick, bitten off from the top, 6 to 18 cm from his mouth; the stick into his pack |
Models: tools/blender/items/models/la-food-bites.py makes seven *-bites.glb out of the finished ones (needs numpy for Python 3.12 on PYTHONPATH; ONLY='corn-dog' for one). Table: EAT_OUT in js/bites.js.

Same code, NOT looked at: funnel cake with its final code, crepe, strawberry cone (it was still the plain model when I saw it, its name is matched now), pretzel being bitten, the train ticket, the pier lure and the audition paper into the pack, a T-shirt or a wide thing into the pack.

## OPEN in point 1
- Surf shop: T-shirt before his chest with both arms hanging: NOT reproduced (that run bought a surfboard, which goes back to its stand). While he pays, the surfboard is 18 to 23 cm from the hand that does not hold it.
- Casting paper: still between his hands, 5 to 7 cm from both palms. Idea: keep keloHandoffSides on while keloHandoffWide(obj) holds, not only 0.6 s after he took it. That reaches everything he carries, at home too.
- Costume cap and bow tie: the thing in his hands had no mesh for 1.8 s in the measuring; not looked into (real, or loaded late).
- Leash at his ankle (js/lacoast.js laStrapLeash): not begun.
- Mint cup, float, lemonade, coffee: the empty cup after drinking on his feet goes into his pack (code); at the ice cream table the mint cup still shrinks away (laCupAndSpoon clear). The root beer float does not sink in its mug.
- Not played with the tool: brightByte, casaLuz, beachGear, bikeRental, sunsetThreads, pierLemonade, cafe, skyLounge, penthouse, bank.
- Other stow: true that are not food (js/farm2year.js syringe, js/needs.js whole loaf, js/postoffice.js letter and keys, updateCarriedObject): still shrink; { pack: true } is there for them.

## Points 2 to 5: NOT begun. No sheet-9.jpg.

## Gates
Affected tests against 13a64e91c: 116 files, one failure (tests/la-check: a guard missing), mended; then la-check, la-pack-and-bites (new), guard-names, bundle-load, realmodels again: 337 of 337. The other affected files were NOT run again after that one-line guard. build:site, build:web good; smoke: 174 models, 0 page errors, 0 missing files. NOT run: old save, frame times, full npm test.

---

# Hands and mind #5 (2026-12-29), on fix/hands-mind5 (from trial/update4c 4a44fc9). READ FIRST; #4's to #1's handoffs follow below

## 1. BUG-708: what left his hands as "shrunk away"
Cause, seen in the log of the morning (seed 7, 7:00 to 10:00, letters answered): 5 of 6 at the Post Office. After unpacking he starts a thought and walks on, and the next parcel is taken while he walks with the last thing still in his hands: js/kelo-handoff.js could only set down standing still, so it shrank. The 6th: any setCarriedObject(null) on the way.
The rule now:
- js/kelo-handoff.js keloHandoffCan(onWay): on foot out of doors he stops for it, sets it down and goes on. Shrinking stays for riding, sleeping, a moving lift and a walk through a room indoors, counted in keloHand.shrunk.
- js/jobtools.js jobOwed: what a shelf waits for (unstoredItems, storeCopiesToPutBack) lies where he set it down until putAwayItems fetches it. It was tidied away and came into his hands again out of the air.
- js/postoffice.js mailPutBy: before the next parcel a letter, keys or a slip go into his pocket, food is eaten, anything else is set down in a row beside the pick-up table. His own new things no longer go by the 30 s clock; putting away comes first after the mail.
scripts/held-page.js: VANISHED lines name the calling code (by), and count his own things put away by the 30 s clock too.
Proof: that morning before: 6 vanished; after: 0. A whole day (seed 7, 7:00 to 23:40, letters answered, build of 728bba9): 0 vanished, 0 held over 20 s without a step, 0 page errors, 0 jumps. NOT proven: a farm day (seed 23; its run before the cure was stopped, too slow), LA beyond what that day held, and no picture of the row beside the pick-up table was looked at.
Test: tests/set-down-on-the-way.test.js. The runner: play-check.cjs, day-page.js, day-table.mjs from origin/fix/daily-life (--diary --answer 1) copied beside this branch's scripts; not committed here (Daily life's).

## 2. Bead blaster and depowdering box
js/additive.js amPortArms: he steps up to the ports, the long rubber gloves that hung there are on his hands (workGloves.port, js/workgloves.js), a sleeve from each ring to the cuff, left hand to the part, the gun in his right. The hanging gloves are a part of their own, "gloves", in both files (beadblast.py, depowder.py; blender needs numpy for Python 3.12 on PYTHONPATH). Test: tests/port-gloves.test.js.
Seen in pictures at both. Measured: palms 2 to 8 cm from their targets at the depowdering box, 2 to 11 cm at the blaster; middle of his body about 41 cm from the rings (29 to 32 as he steps up, then he drifts back about 10 cm in 15 s; cause not found). The part is in his hands from the box to the blaster, the nitrile gloves come off once. The end played on the final build (work skipped): arms out, gloves off his hands, the card right on the way back from the glove bin, the job goes on, 0 jumps, 0 page errors; read in the log, its pictures not opened.
For #6: right after it, "Onto the pallet at P/D E3" with nothing in his hands (the find of fresh-eyes5b, 27086 s): opts.keep leaves the part in the blaster.
Quick scene (digging skipped): the job is started, its cycle set to ended, wsCollectCycle(rec) called; machineStep wrapped so that /Digging/ returns after 1.5 s.
The gloves and the gun need userData.solidPass while in use: without it js/solid.js pushed him from 32 to 50 cm off.
NOT done: the MJF station and the water jet use the old way (fingertips at the rings, AM_PORTS).

## OPEN, in the order of the brief
3 the cards not seen yet (scripts/hands-cards.json, 52), 4 point 5 of #4 (concrete, rule and block, balloon card, dryer's propane, steam, chimney, espresso, stove, Workshop puffs, plants on LA's paving), 5 the small ones from the days (soup without a bowl, green ball on the cafe's counter, yellow-green bar at the cafe's door, bench at the campfire, bent steel bar beside the pit, hole and mound that jump in finished, the dog and the ball, out of the rowboat waist deep), 6 LA the same. None of these begun by #5: Hands and mind #6 has them, on fix/hands-mind6 from 13a64e91c, with section D of .claude/handoffs/la-days/finds.md (origin/fix/la-days). No sheet made for Jeremiah yet.

## Gates
- Affected tests: give the base in a shallow clone (`node scripts/affected-tests.mjs 4a44fc9`; without it "no merge base found" picks 0 tests and passes nothing). 171 of 171 files passed on 13a64e9, after one failure mended (am-big-printers). bundle-load, guard-names passed. Full npm test NOT run.
- build:site, build:web good.
- smoke: 174 models, 0 page errors, 0 missing files. A save from live (origin/main 6e2c485) with a whole farm: 0 page errors, 14 buildings, differs: nothing.
- Frame times, town, against trial 4a44fc9 (2 copies): High +1.2 % (+/- 1.2), Low -1.1 (0.8): no clear slowdown; the High run cannot rule out up to about 2 %. The north building, where the gloves are drawn, NOT measured.

---

# Hands and mind #4 (2026-12-29), on fix/hands-mind4 (from fix/hands-mind3 bf8d37b7b, trial/update4c 361439a merged in). READ FIRST; #3's, #2's and #1's handoffs follow below

## Seen happen, cured, seen after
| what | cause | cure |
|---|---|---|
| BUG-699 the new 3D printer in his arms through other jobs | the set-up waited in the queue; whatever came first ran with it in his arms. In my scene (parcel, then eating and fishing asked for) it was worse than told: it was GONE from his arms as he took up the tomato, a second one came "from the Storehouse", and after the set-up he carried a third one back there | js/jobtools.js jobKept / jobKeptGo / jobKeptDown: a thing marked onFoot with a step of its own (userData.go) is in his arms only while that step runs (underWay) or on the way straight to it. The mail over, its step begins in the same moment (js/postoffice.js); the free queue and his free time wait for it; if it cannot begin or gives up he sets it down by hand and fetches it from there later. state.printer.laid: where it is, so it is on no shelf meanwhile and lies there again after a reload. The shelves are read again when it stands |
| an order he could not bring (js/orders.js, the other onFoot) | shrank away in his arms | set down by hand; his own thing is taken home later. Played: stopped on the way, down, fetched, on its shelf, delivered at the next try |
| Picking apples | a CAMERA TRIPOD was in his hands (js/realmodels.js took "tripod ladder" for one); nothing else was there | orchard-ladder.glb (ladder, third leg, bag, apples in it), js/farmpick.js: ladder up, bag on, low fruit from the ground, high fruit from its steps, each in his palm and into the bag, which fills; ladder home. Whole job 760 s (11 rows). A young orchard is picked from the ground, the ladder stands where he took the bag off it: played, 2 rows, seen |
| Hen house chain | links 38 mm high every 50 mm: they never touched | oval links through each other (coop.py); seen from near |
| Hen house scraper | its blade 7.5 cm over the board, gone while he walked | blade measured 0.2 cm over the board while it scrapes, handle under the bars; off its hook and in his hand between the places; hung back on its hook: seen |

carriedUntil = 0 at js/lacoast.js (surfboard) read: only within the surf's own step, left as it is.

## The check
scripts/held-page.js: what stays in his hands over 20 s though he was free with it since and no card names it. In every play-check (held.json, HELD lines) and all-jobs --hands 1 ("held"). It also names what VANISHES out of his hands with no step that sets it down, hands it over, eats or stows it (VANISHED lines, "vanished" in held.json and results.json). Tried on the build before the cure: it names the printer at the tomato; on the new build, four scenes (picking twice, the printer, the hen house): nothing. What a step itself stows (stow: true) counts as meant.
Sheets for Jeremiah: .claude/handoffs/hands-mind/ladder-picking.jpg, printer-scraper.jpg (NOT shown to him yet; the scraper's blade is hidden by the bars in every picture, it is only measured).
Whole days (scripts/play-check.cjs, farm prepared, day 200, from 6:00, --game 43200): seed 23 still running at this commit (over 12000 s in, on the build of 'BUG-699' without the later parts); its result comes at the end only. Seed 7 NOT run yet. It goes about 4 to 6 times faster than the game's clock: 2 to 3 hours a day.

## Gates for this part
- Affected tests against trial 361439a: 518 files, 4910 of 4910; the last edit after it (js/farmpick.js, he stays in the alley): its affected files again, all passed. Full npm test NOT run.
- build:site, build:web, smoke (174 models, 0 page errors, 0 missing files). A save from live with a whole farm: 0 page errors, 14 buildings, differs: nothing.
- A save of the build before with the printer in his arms, and one with it set down: both set it up by themselves.
- Frame times against trial 361439a (the branch before it was merged in): town High +0.2 % (+/- 0.4), Low -2.6 (2.9), LA street Low -1.7 (0.5), High +0.3 (1.6), farm yard High +2.8 (3.8): the last says neither yes nor no.

## Point 4, begun (after b1a4d21dc, which went to the coordinator as READY for points 1 to 3)
Seen in pictures and cured:
| what | was | now |
|---|---|---|
| A little fire on the beach | it popped in as one flat cone, he stood beside it with idle hands for 144 s, on top of a sandcastle | js/itemuse.js beachFireLay: armload down, three splits laid one by one, a match, it grows, light on the sand, his palms out, burns down to embers and is cleared when he is far off. No light on him himself (no lamp of its own: one lamp more has every shader made anew) |
| Playing fetch | the ball hung beside him, his hands open, let go from half a unit over it | in the palm that throws, over his shoulder, out of the hand; picked up with that hand (the pick-up is NOT seen from near). Second find, not cured: the dog lost a ball lying 11 u off and stood stuck behind the house for 20 s |
| Filling the watering can at the lake | he dipped it into the grass five metres short of the water | the spot is at the shore (siteShoreZ). NOT seen: he took the tap both times I played it after |
Seen, nothing to cure: digging, drinking at the lake, watering, telescope, fuelling, both plants' panels, jointing, planing, ripping and crosscutting (birdhouse), welding, grinding, spraying, the jib with its remote, the plasma table, coding at NetNode.
scripts/hands-cards.json: 52 still "not seen yet".

## OPEN, in this order
1. The whole-day check, seed 23 (running, on the build with the BUG-699 cure only, without the VANISHED check) and seed 7 (running, on d12c1ebd0's build, with it): read held.json and the HELD lines. Call: node scripts/play-check.cjs --out <dir> --do .claude/handoffs/hands-mind/farm-day.do.js --game 43200 --every 1200 --hour 6 --day 200 --seed 7
2. The rest of the cards: home and Workshop still to play: do:runWeldJob's 'Welding: ', machine:woodshop, quarry:shift, do:raiseHill hollow, do:pourConcrete pad (played, cut at 420 s, pictures not looked at; pcbline, laser, pcbmill and testTheIce were played to their end, not looked at either), the end of do:buildProject and do:makerCastRun (cut at 420 s: give --cap 1500). Then farm (--cap 700) and LA. do:cookFoodOrder still says "no order".
3. Point 5, NOT begun: concrete, rule and block at the bench, balloon card, dryer's propane, steam in shade and at night, chimney, espresso, stove, Workshop puffs (BUG-692), plants on LA's paving.
The camera is often behind a tree while he picks (Camera's file).
Scenes for play-check --do: .claude/handoffs/hands-mind/*.do.js. Blender's exporter needs numpy for its Python 3.12: pip install --target <dir> numpy, PYTHONPATH=<dir>.

## Gates for the part after b1a4d21dc
Affected files 64 and bundle-load, guard-names: 752 of 752. build:site, build:web, smoke 0 page errors; a save from live with a whole farm: 0 page errors, differs: nothing. Town against trial 361439a: High +1.1 % (+/- 3.4), Low +0.7 (1.1): no slowdown shows; the High run cannot prove less than 3 %. LA not measured again. Full npm test NOT run.

---

# Hands and mind #3 (2026-12-29), on fix/hands-mind3 (from fix/hands-mind2 84de198fa). READ FIRST; #2's and #1's handoffs follow below

READY for the part below, stopped at the context limit. NOT in it: BUG-699 (cause known, cure for the next machine) and 56 cards nobody has seen. The trial has moved on since this branch was cut from it (99 commits when looked): not merged in here.

## Seen in pictures and cured
| what | cause | cure | seen after? |
|---|---|---|---|
| Farm stand: 140 s with his hands off the goods | machine movement as filler | stand-crate.glb now holds four flour bags and two punnets as nodes; the crate stands at his right hand, each piece out of it and onto the counter with both hands; the whole job 34 s | yes, film |
| Grading and packing: the apple in his shin | farmPackPalm asked where the palm is while the arms were still being worked out | laid there in a frame hook after the arms (eggs too) | yes |
| Collecting eggs: the basket hung in the air | held "between his palms", the one in the nest, the other at his knee | hangAt + hangLeft: by its handle in his left; reach option own: no swapping of sides | yes (then moved 8 cm further out, not looked at again) |
| Bottling milk: 36 s, empty hands on the vat | nothing | milk-paddle.glb stands in the vat, he stirs | yes |
| Cafe Solana: a white peg for a cup | never made | cafe-cup.glb, coffee sinks with every sip | yes |
| Penthouse: "Making a coffee", no cup, no coffee | never made | the cup under the spout, the coffee runs in, he takes it and drinks | yes |
| Lemonade: hand and cup inside the counter as he lowered it | he drank at the stall | to the rail with it | yes |
| Bench work (js/projects.js): "Sawing", "Measuring", "Sanding" with nothing in his hands | never given | saw, rule, block of js/woodtools.js out of the pack on his back and back into it | PARTLY: saw yes; block measured at his palm 19 of 19 s, the workpiece hid it in every picture; rule NOT seen and NOT proven. Played on a staged bench, not in a whole build (do:buildProject was still at it after 700 s) |
| Orchard: "Off to work on the farm" while he pruned and picked | the way's card replaced the job's, nobody put it back | farm2OrchardRows says it again at every row; pruning cuts (farm2Lop), 30 s a row (was 120) | yes; the whole job 645 s |
| At the e-scooter (and anywhere) he stood typing, turned south | currentLocKey stayed "cyber" after he had left NetNode | js/scene.js: only within 6 units of it | yes: he kneels, 11.7 s instead of 21.6 |
| The ladder's end through the pickup | he turned before the bay | SOLAR_HOME_WAY turns at (19.6, -7.9) | measured, both ways one after the other: 0.48 units clear of the pickup; the old way went into it |

## Seen, nothing to cure
Farm: papers (pen), tank, robot's list, drinker, straw, grain, droppings board, sweeping, sharpening, greasing, sinks, squeegee, packing eggs. LA: arcade (stick and buttons), wiping off the make-up, casting office. Home: digging, reading on the couch, trying the lake water, feeding and watering plants, forms and concrete, screeding, shovelling the path, the hollow, the two viewpoints (beside the road).

## OPEN
- **FIRST: BUG-699** (Camera #12: a 3D printer in his hands from 9:24 to 9:47 through every job). Cause, read in the code, NOT replayed: js/printer.js printerKeep() (from receivePrinterThing) sets jobTool, onFoot and carriedUntil = 0, the set-up only waits in doWhenFree, and is asked for no more once it returned false. Live has it. Cure to make: in his arms only while the set-up runs; else set down by hand (jobToolDown) and the set-up asked for again (js/additive.js fetches it with holdJobTool). The same marks elsewhere (searched js/ for onFoot, jobTool: true, carriedUntil = 0): jobTool AND onFoot: only js/printer.js:443 and js/orders.js:759 (a visitor's order carried to the Post Office); carriedUntil = 0 besides the printer: js/lacoast.js:2327 (surfboard, not looked into); jobTool alone: js/farm2year.js:437 farm2InHands and everything taken with holdJobTool (js/jobtools.js:174, 190). onFoot is read in js/vehicles.js:2491. Coordinator: cure the whole class, not only the printer. Then the check: a thing held over 20 s that no running step names (scripts/hands-page.js, play-check).
- Picking apples: he holds the folded ladder and stands still at each row; no fruit goes into the bag. jobMinutesMs(2 + kg) a row.
- Cards not seen yet: scripts/hands-cards.json ("not seen yet", 56 of 115).
- Rest of casting concrete, the balloon's card, the dryer's propane, steam in shade and at night, chimney, espresso, stove, Workshop puffs (BUG-692), plants on LA's paving: not begun by #3.
- do:cookFoodOrder says "no order", do:testTheIce false, la:studio:star "not there" in the list: those cards could not be played.

## The tool
all-jobs.cjs: --known <file> keeps the list of jobs (saves two pages each start), --at '3,9' seconds of the pictures, --shots works outside chains. --group 5 is much quicker than 1.

## Gates (final code; the commit after it is this handoff only)
- Affected tests: 670 files, all passed. Two had failed before: tests/airplane-bay (its text named the reeds' line as it was before #2) and tests/job-recovery (the stand waited for its crate by a timer; now farmPause). Full npm test NOT run.
- build:site and build:web good; smoke: 173 models, 0 page errors, 0 missing files. A save from live with a whole farm: 0 page errors, 14 buildings, differs: nothing.
- Frame times, scripts/perf-same.cjs against b5ab460 (the trial commit this branch holds, NOT the trial of today): town High +0.4 % (+/- 2.5), town Low +0.8 % (2.7), LA street Low -1.8 % (2.2). LA street High: +3.5, +0.6, -3.6 % in three runs, the baseline against ITSELF +4.1 %: no slowdown shows, but 2 % cannot be proven there. With 3 copies the browser crashed twice: use 2.
- Memory on High after the start, two runs each: heap 105.2 and 104.0 MB before, 107.7 and 104.9 now. Only after the start, not after hours of play (js/realmodels.js keeps models longer).

---

# Hands and mind #2 (2026-12-29), on fix/hands-mind2 (trial/update4c merged in; #1 inside). READ FIRST; #1's own handoff follows below

STOPPED at the context limit. Points 1 to 3 are only PARTLY done, 4 and most of 5 NOT begun. Not ready to be joined.

## Seen in pictures and cured
| what | cause | cure | seen after the cure? |
|---|---|---|---|
| Food models could be missing at the moment he wanted them (bread proven; the garden's food goes the same way in the code) | js/realmodels.js forgot a file the moment it was loaded when 14 others were on show | one asked for in the last 2 minutes is kept (REAL_MODEL_FRESH_MS) | yes, bread |
| Storehouse bread: the whole loaf at his belt | only small things were eaten in the fist | a slice, bite after bite (bread-slice-bites.glb, js/needs.js eatPieces); peach, tomato, carrot, blueberries out of the Storehouse the same way (code only) | yes, bread |
| Casting concrete: NO form, NO concrete, the piece lay behind him | never made | cast-kit.glb: four form sides off a stack, barrow with fresh concrete, he faces the barrow and tips to the form (js/shopmaker.js castYardReady, castSetForm); the form stays until it is cured | form and shovelling yes; carrying the sides, patting, smoothing, the form afterwards NO (cut at 700 s) |
| Setting up a print | he was turned to the south whatever way his bench stood | facePrinter | yes, at the bench (build the station first: the prepared state of all-jobs has none, that list is Every job #3's) |
| Farm stand: 2 m beside it, empty hands | nothing to do there | stand-crate.glb: he lifts the crate onto the counter, takes it down at the end | PARTLY: the crate yes, but then 140 s of the machine movement with his hands off the goods. OPEN. Idea: take up and set straight the five bags on the counter, one after the other |
| Treating a sick cow: 148 s, empty hands | nothing | vet-syringe.glb in his fist | measured in his hand 149 of 149 s; the cow hides it in every picture |
| Reeds and stones through the promenade | placed by the shore's line, which runs over the paving | offShorePaving (js/scene.js, js/realism.js) | a scan of 11 places at home finds no green instanced plant on paving; NOT looked at in a picture; LA NOT scanned |

## Seen, nothing to cure
Splitting wood (axe in his hands 119 of 119 s), LA: tacos, lemonade, salad, mint cup, pretzel, coffee at Solana, arcade, waxing, blush. Farm: hen feeder, bottling, grading, shower, wash, papers, reading. Sheets 3 and 4.
The balloon: only the preflight card was seen, 4 s, not the stop's card.

## The axe (coordinator's question a)
It is in his hands all the time and he swings it (122 of 122 s measured, close pictures). The Follow view does hide it: it stands right behind him. Turning him does not help: tried by standing him beside the trunk, the lens swings behind his back again about 1 s after he stands still (js/followcam.js fcamBehind). Taken out again.
What would do it: a side for chopping in fcamWorkSide, as welding has. That is Camera #11's file, not touched.

## NOT done
- Point 1: scooter plug, the two viewpoints, the balloon stop's card, the dryer's propane (the job ended at the stand without needing it).
- Point 2c: steam in the shade and at night, chimney, espresso, stove, Workshop.
- Point 3: 70 of 114 cards not seen yet (`node -e` over scripts/hands-cards.json). Farm jobs cut at 250 s before their card: FeedCattle, Prune apple, Pick apple, drain; not played: coop:muck, coop:tend, milk:wash, milk:check, pack:rotate, shed:sweep, shed:sharpen, shed:grease. Give them --cap 700.
- Point 4: ladder, scooter's red ghost. Point 5: old save, frame times.

## The tool
`node scripts/all-jobs.cjs --hands 1 --looks 1 --jobs 1 --group 1 --cap2 700 --out <dir> --only '<jobs>'`: under every card pictures at 2, 6 and 15 s, left as Follow has him, right his hands from close by; words in looks.txt (scripts/hands-look.js).
hands-table's EMPTY is a question, not an answer: a big thing under his hands (vat, arcade machine, basin) is not counted. Look at the picture.

## Finds, no number
- Grading and packing: a red fruit seems to stick in his lower leg (one picture, sheet 4), not looked into.

## Tests
Affected tests: 3 failed (casting, sick cow, the card list). Mended. The whole affected set again on the final code: 128 test files, all passed. build:site and build:web good; smoke: 173 models, 0 page errors, 0 missing files. Full npm test NOT run.


---

