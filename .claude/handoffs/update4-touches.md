# Update 4 against live: jobs, trips and touches (Update 4 checker #1)

Live = 5045ba95. "He touches" and "vehicles touch" are seconds spent going through things, ours / live.
"group only" = played once in a group of five, which can be spoiled by a vehicle left standing: it confirms nothing by itself.

## Where it stands (2026-12-28, 18:50 UTC)

Checked against live 5045ba95. Game code of ours: part 1 f871ad72e, part 2 4e42caf55, part 3 08d560154 and 74984ff89. The newer the state, the more it counts.

- TOUCHES, the 148 older jobs: in none does Kelo or a vehicle go through things more than 1 s longer than live; he much less on the farm (lane 2.0 / 27.6 s, harvest 0 / 16.6 s).
- LOST: none open that I know of. The losses of part 1 (mixer and heavy wrecker in the garage, plough, grain truck, big tractor, round bales) were taken by Update 4 join #6, who reports them cured or the check's own fault; of these I replayed only round bales (true). farmland:grade and drain, "lost" in part 2, were the check's own fault: true on both when asked rightly.
- WORSE than live, open: farm2:haul grain to sell. Fails on both, but ours never ends. Cause below.
- NEW in update 4 and not working: farm2:bed the stalls. Cause below.
- NEW in update 4, touches: farm2:house:meal, he 4.8 s, about 7 cm into farmInside:farmhouse at 350.1,-44.6 (which piece: not looked up).
- NOT DONE: 74984ff89 brought new driving, trips and quarry code; of that only the entries of part 3's last table were played. The final build needs the whole run (all entries, both builds). Parts 1 and 2 took 118 min in groups plus about 80 min alone for 80 of 126 pairs, and 187 min, on 4 cores each: plan for 7 hours or more, or split it with --only over machines.

### The two causes (no game code changed here)

1. The grain haul hangs (farmHaulSale, js/farm.js). The delivery place, lane[0]+2 = 314,-21, lies close outside the gate he has just shut. After the delivery he backs only to 308.1,-22.3 and gets out to open the gate; from 310.4,-24.5 he does not get past his own truck to the chain at 318,-18, climbs in and out again, without end. farmGo stops its clock while the gate is busy, so no limit runs, and farmBusy stays 'haul' (by the code no other farm job starts then; not played). Live never reaches the delivery place and gives up after 356 s. Possible cures, not tried: deliver further out, or limit the tries at the gate.
2. Bedding the stalls (farmBarnBedStalls, js/farmbarnwork.js). First bale laid; for the second he goes back to the stack and stops at -6.91,-11.48 (the barn's metres), 0.5 m short of his place at -7.355,-11.695, for good, so farmBaleTake returns null and the chore says "try again later". The same on every try, with 67 bales in store (one 10 m3 load, as the game buys it). What holds him there: not found. With other numbers of bales: not played. By reading only: with more than about 128 bales the last lies in the loft and he takes none at all.

## The command (the same for the final build)

    npm ci && npm run build:site                        # in this checkout; copy _site to <ours>
    # the same in a second checkout of the live commit; copy its _site to <live>
    export NODE_PATH=$PWD/node_modules:$(npm root -g)
    LOG=1 nohup node scripts/all-jobs.cjs --site <ours> --main <live> --la 1 --touch 1 --jobs 4 --out <out> [--only '<regex of names>'] > <out>.log 2>&1 &
    node scripts/all-jobs-diff.cjs <out>/results.json   # the table of the rows that differ

`--list 1` only prints the names. Do not rebuild <ours> or <live> while it plays. A run started again with the same --out goes on.
Time measured on 4 cores: 253 jobs on two builds took 118 minutes in groups; the 252 plays alone after that ran at about 2 a minute.

## Part 1: the 253 jobs and trips that stood in no list, ours = f871ad72e (before 4e42caf55's three cures)

Stopped after 80 of the 126 pairs to be played alone, at the coordinator's word; Update 4 join #6 takes the suspects on 4e42caf55.
Not proven either way: every row marked "group only". Causes not looked into.

253 jobs, 162 alike, 87 fail on both.

| job | what | seconds ours / live | he touches s | vehicles touch s | answer when not true, ours / live |
|---|---|---|---|---|---|
| farm2:bale round | he less (group only) | 677.1 / 645 | 0.16 / 4.6 | 0 / 0 |  |
| farm2:bale square | he less (group only) | 729.4 / 702 | 0.2 / 4.6 | 0 / 0.47 |  |
| farm2:coop:muck | won (group only) | 133.7 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:coop:tend | won (group only) | 85.2 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:haul round bales | LOST he less (group only) | 152.7 / 890.8 | 0 / 1.36 | 0 / 0 | "reaching the bale wagon" /  |
| farm2:hay:probe | won (group only) | 79.3 / 0 | 0.1 / 0 | 0 / 0 |  / not here |
| farm2:house:desk | won (group only) | 281.8 / 0 | 0.67 / 0 | 0 / 0 |  / not here |
| farm2:house:meal | won he more (group only) | 385.9 / 0 | 4.87 / 0 | 0 / 0 |  / not here |
| farm2:house:rest | won (group only) | 285.6 / 0 | 0.3 / 0 | 0 / 0 |  / not here |
| farm2:house:shower | won (group only) | 167.1 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:house:stove | won (group only) | 66.7 / 0 | 0.07 / 0 | 0 / 0 |  / not here |
| farm2:milk:check | won (group only) | 42.5 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:milk:wash | won (group only) | 129.7 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:move herd in | faster (group only) | 274.8 / 369.8 | 0 / 0 | 0 / 0 |  |
| farm2:mow | he less (group only) | 526.4 / 519.3 | 0.2 / 4.6 | 0 / 0 |  |
| farm2:pack:rotate | won (group only) | 20.7 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:rake | he less (group only) | 529.2 / 525.7 | 0.2 / 4.6 | 0 / 0 |  |
| farm2:receive cattle | veh more (group only) | 0 / 0 | 0 / 0 | 4.8 / 0.07 | none on order / none on order |
| farm2:shed:grease | won (group only) | 120.9 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:shed:sharpen | won (group only) | 89.9 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:shed:sweep | won (group only) | 122.7 / 0 | 0 / 0 | 0 / 0 |  / not here |
| farm2:sow hay | he less (group only) | 539 / 529.6 | 0.2 / 4.6 | 0 / 0 |  |
| farm2:ted | he less (group only) | 487.1 / 482.3 | 0.2 / 4.6 | 2.17 / 2.17 |  |
| fuel:KX308 excavator | won he less | 288.9 / 187.5 | 0.63 / 2 | 0 / 0 |  / false |
| fuel:bulldozer | he less (group only) | 278.4 / 275.5 | 0.63 / 3.34 | 0 / 0 |  |
| fuel:concrete mixer truck | LOST | 173.1 / 218.4 | 0.1 / 0.83 | 0 / 0 | false /  |
| fuel:motor grader with a 14 f | he less (group only) | 126.8 / 116.6 | 0.26 / 2.76 | 0 / 0 |  |
| fuel:pickup truck | he less | 55.6 / 46.3 | 0 / 2.46 | 0 / 0 | false / false |
| fuel:tracked asphalt paver wi | he less | 285.1 / 250.5 | 0.73 / 3.25 | 0 / 0 |  |
| garage:battery KX308 excavator | he less | 536.8 / 535.8 | 0 / 5.62 | 0 / 0 |  |
| garage:battery concrete mixer truck | LOST he less | 275.8 / 685.1 | 0.3 / 2.07 | 0 / 0 | false /  |
| garage:battery dump truck | he less (group only) | 587.3 / 579.8 | 0.83 / 2.84 | 0 / 0 |  |
| garage:battery heavy wrecker tow truck | LOST | 75.5 / 589.7 | 0 / 0.64 | 0 / 0 | false /  |
| garage:body KX308 excavator | he less (group only) | 679.5 / 677.2 | 0 / 5.62 | 0 / 0 |  |
| garage:body concrete mixer truck | LOST he less | 275.8 / 792.2 | 0.3 / 2 | 0 / 0 | false /  |
| garage:body dump truck | he less (group only) | 694.6 / 686.4 | 0.83 / 2.81 | 0 / 0 |  |
| garage:body heavy wrecker tow truck | LOST | 75.5 / 696.9 | 0 / 0.64 | 0 / 0 | false /  |
| garage:brakes KX308 excavator | he less (group only) | 488.4 / 470.9 | 0 / 5.46 | 0 / 0 |  |
| garage:brakes concrete mixer truck | LOST he less | 275.8 / 1321.3 | 0.3 / 2.03 | 0 / 0 | false /  |
| garage:engine KX308 excavator | he less | 1452 / 1510.7 | 0 / 3.75 | 0 / 0 | running / running |
| garage:engine concrete mixer truck | he less | 275.8 / 1635.4 | 0.3 / 1.53 | 0 / 0 | false / running |
| garage:hydraulics dump truck | he less | 981.5 / 970 | 5.08 / 7.56 | 0 / 0 |  |
| garage:hydraulics heavy wrecker tow truck | LOST he less | 75.5 / 974 | 0 / 4.49 | 0 / 0 | false /  |
| garage:oil concrete mixer truck | LOST he less | 275.8 / 935.1 | 0.3 / 2.93 | 0 / 0 | false /  |
| garage:oil heavy wrecker tow truck | LOST he less | 75.5 / 1040.3 | 0 / 33.74 | 0 / 0 | false /  |
| la place:arcade | faster (group only) | 92.6 / 162.4 | 0 / 0 | 0 / 0 |  |
| la place:brightByte | faster (group only) | 23.3 / 131.5 | 0 / 0 | 0 / 0 |  |
| la place:cafe | SLOWER (group only) | 105.5 / 37.3 | 0 / 0 | 0 / 0 |  |
| la place:stationBridge | faster (group only) | 51.7 / 87.3 | 0 / 0 | 0 / 0 |  |
| round:KX308 excavator | he less | 213.9 / 65.7 | 0 / 1.8 | 0 / 0 | false there true 0.4 u off 77 s, home false 121.2 u off 137  / false there false 146.9 u off 66 s, home false 0.0 u off 0 s |
| round:bulldozer | won he less | 144.2 / 277.1 | 1.09 / 4.43 | 0 / 0 |  / false there false 221.2 u off 173 s, home false 155.8 u off  |
| round:electric forklift | he less (group only) | 87 / 86.9 | 1.53 / 2.66 | 0 / 0 |  |
| round:farm bigtractor | he less | 738.6 / 2787.5 | 0 / 3.74 | 0 / 0 | false there false 231.3 u off 663 s, home false 53.1 u off 7 / false there false 237.9 u off 2711 s, home true 0.6 u off 76 |
| round:farm combine with header | he less (group only) | 544.5 / 506 | 0 / 41.3 | 0 / 0 |  |
| round:farm combine | he less (group only) | 439.1 / 405.3 | 0 / 35.64 | 0 / 0 |  |
| round:farm compact with airblast | he less | 166.1 / 152.3 | 0 / 4.22 | 0 / 0 | false there false 248.0 u off 158 s, home false 69.5 u off 8 / false there false 248.0 u off 142 s, home false 69.4 u off 1 |
| round:farm compact with balewagon | he less | 152.7 / 244.4 | 0 / 4.06 | 0 / 0 | not hitched: false / false there false 260.3 u off 200 s, home false 90.2 u off 4 |
| round:farm compact with cultivator | he less | 159.5 / 137.8 | 0 / 4.13 | 0 / 0 | false there false 247.9 u off 151 s, home false 69.6 u off 8 / false there false 248.6 u off 135 s, home false 70.2 u off 3 |
| round:farm compact with digger | he less | 260.6 / 250.2 | 0 / 4.13 | 0 / 0 | false there false 248.1 u off 153 s, home true 1.7 u off 108 / false there false 247.8 u off 148 s, home true 2.2 u off 102 |
| round:farm compact with planter | he less | 164.7 / 426.6 | 0 / 4.06 | 0 / 0.1 | false there false 247.9 u off 156 s, home false 69.6 u off 8 / false there false 266.9 u off 276 s, home true 1.3 u off 150 |
| round:farm compact with tiller | he less | 194.9 / 267 | 0 / 4.06 | 0 / 0 | false there false 247.9 u off 187 s, home false 69.6 u off 8 / false there false 246.4 u off 162 s, home true 1.9 u off 105 |
| round:farm compact | he less | 61.8 / 183.6 | 0 / 2.69 | 0 / 0.4 | false there false 248.0 u off 48 s, home false 69.5 u off 14 / false there false 264.7 u off 129 s, home true 0.6 u off 55  |
| round:farm tractor with baler | he less (group only) | 414 / 376.7 | 2.95 / 32.18 | 1.07 / 1.03 |  |
| round:farm tractor with cart | he less (group only) | 423.8 / 373 | 1.63 / 37.47 | 1.9 / 1.77 |  |
| round:farm tractor with disc | he less | 209.9 / 200.7 | 0.56 / 13.73 | 0 / 0 | false there false 288.1 u off 170 s, home false 101.2 u off  / false there false 304.1 u off 153 s, home false 82.6 u off 4 |
| round:farm tractor with drill | he less | 179.6 / 161.8 | 0.56 / 13.73 | 0 / 0 | false there false 289.2 u off 155 s, home false 72.1 u off 2 / false there false 289.2 u off 147 s, home false 71.7 u off 1 |
| round:farm tractor with mower | he less veh more | 805.5 / 709.3 | 4.69 / 41.8 | 5.53 / 3.56 | false there false 215.6 u off 793 s, home false 67.4 u off 1 / false there false 18.1 u off 540 s, home true 0.4 u off 169  |
| round:farm tractor with plough | LOST he less | 429.5 / 433.1 | 1.42 / 32.26 | 3.6 / 3.6 | false there true 0.3 u off 288 s, home false 64.5 u off 142  /  |
| round:farm tractor with rake | he less veh less | 869 / 734.6 | 17.77 / 52.11 | 0.47 / 3.2 | false there false 224.0 u off 816 s, home false 60.8 u off 5 / false there false 224.0 u off 687 s, home false 65.5 u off 4 |
| round:farm tractor with sprayer | he less | 192.2 / 178.5 | 0.56 / 13.73 | 0 / 0 | false there false 261.5 u off 140 s, home false 40.2 u off 5 / false there false 261.5 u off 132 s, home false 40.3 u off 4 |
| round:farm tractor with spreader | he less | 368.7 / 326.2 | 1.34 / 31.89 | 0 / 0 |  |
| round:farm tractor with squarebaler | he less | 190.3 / 184.9 | 0.6 / 13.73 | 0.53 / 0.47 | false there false 274.9 u off 138 s, home false 54.1 u off 5 / false there false 257.4 u off 142 s, home true 0.2 u off 43  |
| round:farm tractor with tedder | he less veh less | 888.5 / 224.8 | 1.89 / 13.56 | 0 / 2.17 | false there false 228.7 u off 825 s, home false 64.8 u off 6 / false there false 261.3 u off 156 s, home true 1.6 u off 69  |
| round:grain truck | LOST he less | 1544 / 237.5 | 0 / 5.65 | 0 / 0 | false graintruck there false 199.3 u off 1438 s, home true a /  |
| round:low-loader: a heavy-haul | he less | 167.3 / 132 | 0 / 2.23 | 0 / 0 | false there true 0.5 u off 100 s, home false 151.3 u off 67  / false there false 88.1 u off 80 s, home false 114.7 u off 52 |
| round:motor grader with a 14 f | he less (group only) | 190.4 / 151.3 | 0.52 / 5.43 | 0 / 0 |  |
| round:pickup truck | he less (group only) | 70.9 / 62.3 | 0 / 2.46 | 0 / 0 |  |
| round:tracked asphalt paver wi | won he less | 734.1 / 183.8 | 0.8 / 5.97 | 0 / 0 |  / false there false 171.7 u off 132 s, home true 2.2 u off 52  |
| round:tractor | he less (group only) | 285 / 258 | 1.65 / 27.29 | 0 / 0 |  |
| trip:farm bigtractor to anywhere | LOST he less | 740.6 / 2830.2 | 0 / 3.74 | 0 / 0 | turned-back /  |
| trip:farm combine to anywhere | he less (group only) | 468.4 / 409.4 | 0.03 / 35.11 | 0 / 0 |  |
| trip:farm compact to anywhere | faster he less (group only) | 169.3 / 220.8 | 0 / 2.76 | 0 / 0.4 |  |
| trip:farm tractor to anywhere | he less | 311.6 / 355.9 | 1.65 / 27.13 | 0 / 0.3 |  |
| trip:farm truck to anywhere | SLOWER he less | 768.4 / 255.4 | 0 / 5.75 | 0 / 0 |  |
| trip:forklift to mountain | he less (group only) | 198 / 201.7 | 1.48 / 2.96 | 0 / 0 |  |
| trip:grader to anywhere | he less | 50.3 / 38.9 | 0.26 / 2.6 | 0 / 0 | turned-back / turned-back |
| trip:grader to mountain | he less (group only) | 273.1 / 265.1 | 0.52 / 5.33 | 0 / 0 |  |
| trip:low-loader to anywhere | he less | 45.6 / 40.1 | 0 / 1.27 | 0 / 0 | turned-back / turned-back |
| trip:low-loader to mountain | won | 187.5 / 44.4 | 2.1 / 1.27 | 0 / 0 |  / turned-back |
| trip:pickup to anywhere | he less (group only) | 99 / 90.5 | 0.03 / 1.23 | 0 / 0 |  |

## What fails on BOTH builds (from part 1), with the reason the game gives

Everything here was played on f871ad72e and on live 5045ba95. (A) = played alone on both, (g) = only in a group.
"The game gives none" = he says nothing about it; causes behind the reasons have not been looked into.

### 1. The check asks something impossible, or asks it wrongly (nothing to cure in the game)

He refuses by rule, at once ("cannot", 0 s):
- trip to the lake by farm big tractor, combine, tractor, compact, grain truck (A): "can't get there: it's for fields and the lane / farm roads / orchard ..."
- trip to the lake by dump truck, pickup, scooter, bike (A): "can't get there: it's for roads and gentle ground"
- trip to the lake by mixer, paver, grader, bulldozer, tow truck, low-loader (A): "can't get there: it's for other ground"
- trip:paver and trip:bulldozer to the mountain and to anywhere (A): "can't get there: it's for other ground"
- trip:forklift to the lake and to anywhere (A): "it's for indoor floors and paved yards only"
- trip:helicopter to lake (A): "There's nowhere flat and open to land the helicopter near there."

Needs more than one call, and is doing it right as far as it goes:
- garage:engine dump truck, garage:engine KX308 excavator (A): "The Spray-cabinet parts washer is running: about 20 min to go. I'll come back for engine pull and rebuild". Whether he finishes when he comes back: not played.
- trip:snowmobile to lake (g): waiting for gear, "Haul it on a snowmobile trailer behind a pickup with a hitch ..."
- own:paintOnMyOwn (g): "I've never painted in acrylic. I'll read up on how it's done at NetNode first."

The entry itself is wrong or asks at the wrong place (mine to put right):
- fuel:Stand-up electric scooter (A): it runs on a charge, not on fuel.
- farm2: cultivate, open the drip, close the drip, till, plant, harvest potato, carrot, squash, bean (g): "no such plot": the prepared farm has no vegetable plots dug. So NONE of these nine chores has been checked.
- farm2:haul grain to sell (g): refused at 0 s because the entry holds the farm's own lock. Not checked.
- farm2:receive cattle (g): none on order. Not checked.
- farm2:scout, farm2:unload, dry and mill (g): they ran (165 s, 73 s) but give no answer to read.
- deed:think (g): the entry asks for a deed under a name that is made another way.
- own:disposeUnwanted (g): false at 0 s; most likely nothing unwanted to throw away, not checked.
- do:raiseHill, do:raiseHill hollow, do:undoEdit (g): "A hill there would spill onto West Road. I'll leave it."
- do:paveRoad (g): "Asphalt goes on a packed gravel base, so I need a gravel road first."
- la trip:there and home (g): he gets to LA; the entry never sends him home. The way home is not checked.

### 2. Kelo really cannot do it (work for after update 4)

Trips and drives in the valley:
- trip:excavator to lake, to anywhere (A): "There's no room near there for the low-loader to turn. The kx308 excavator stays where it is."
- round:KX308 excavator (A): ours gets there, home stops 121 u short: "There's no open ground near the kx308 excavator for the low-loader to load it, so it goes there on its own tracks." Live does not get there: "The way is blocked. I will wait here rather than drive off the road."
- round:low-loader (A): ours gets there, home stops 151 u short; live stops 88 u short on the way out. The game gives none.
- trip:dump truck to mountain (A): "I got stuck on the way to the mountain with the dump truck, so I turned back."
- trip:scooter to mountain (A): "I got stuck on the way to the mountain with the stand-up electric scooter, so I turned back." (at -138,-125)
- trip:bike to anywhere (A): "I couldn't get the mountain bike all the way home. I'll fetch it later." (at -35,-6)
- trip:tow truck, trip:grader, trip:low-loader to anywhere (the meadow) (A): "I can't get over to the ... from here, so the trip waits."
- fuel:pickup truck (A): drives to the gasoline pump, then false after 56 s (live 46 s). The game gives none.
- do:pourConcrete path, own:plantActivity (g): "I couldn't get the mixer truck to the spot, so the pour waits for now."
- do:pourConcrete pad (g): "I couldn't find open ground for a new concrete path right now." Played on the same page after the failed path; may be a result of that.
- garage:tires and garage:brakes heavy wrecker tow truck (A): ours "I couldn't get into the Workshop just now. I'll try the Garage lift bay later." (75.5 s); live gets in and breaks down there: "has broken down (low oil pressure). It has to be repaired, or towed to the shop first." Ours fails earlier than live.

Farm, out to the valley (100,-22) and home. The game gives no reason for any; u = distance left, out / home. No job of the game that asks for this drive was looked up, so some may be harmless:
- round:farm compact with digger (A): ours 248.1 / 1.7 u; live 247.8 / 2.2 u
- round:farm compact with airblast (A): ours 248.0 / 69.5 u; live 248.0 / 69.4 u
- round:farm tractor with mower (A): ours 215.6 / 67.4 u; live 18.1 / 0.4 u
- round:farm tractor with disc (A): ours 288.1 / 101.2 u; live 304.1 / 82.6 u
- round:farm tractor with drill (A): ours 289.2 / 72.1 u; live 289.2 / 71.7 u
- round:farm compact with tiller (A): ours 247.9 / 69.6 u; live 246.4 / 1.9 u
- round:farm tractor with sprayer (A): ours 261.5 / 40.2 u; live 261.5 / 40.3 u
- round:farm tractor with tedder (A): ours 228.7 / 64.8 u; live 261.3 / 1.6 u
- round:farm compact with planter (A): ours 247.9 / 69.6 u; live 266.9 / 1.3 u
- round:farm bigtractor (A): ours 231.3 / 53.1 u; live 237.9 / 0.6 u
- round:farm compact with cultivator (A): ours 247.9 / 69.6 u; live 248.6 / 70.2 u
- round:farm compact (A): ours 248.0 / 69.5 u; live 264.7 / 0.6 u
- round:farm tractor with rake (A): ours 224.0 / 60.8 u; live 224.0 / 65.5 u
- round:farm tractor with squarebaler (A): ours 274.9 / 54.1 u; live 257.4 / 0.2 u
- round:farm compact with balewagon (A): ours could not hitch it; live 260.3 / 90.2 u

Others:
- farm2:haul square bales (g): still at it after 900 s on both (ours putting the wagon back, live stacking). Out of time in the check; not shown that he can't.
- farm2:bed the stalls (g): ours has to come back later ("bedding the stalls"); live has no such chore.
- la place:plaza by Kuber (g): false after 163 s, no reason given (he does say "Free Kuber ride to the downtown plaza!").
- la place:park by Kuber (g): "Something is in the way and I can't get through to it. I'll come back when the way is clear." (at 11944,204)

### Correction: two more losses on f871ad72e (taken by join #6)

garage:engine of the concrete mixer truck and of the heavy wrecker look like "fail on both", but live drives in and gets the work going (parts washer running, 1635 s and 1528 s), ours never gets in: "I couldn't get into the Workshop just now. I'll try the Garage lift bay later." The same words as their other garage losses.

## Part 2: touches of the 148 older jobs, ours = 4e42caf55's game code

Ran to its own end (187 min); what failed or differed was played again alone. farmland:grade and farmland:drain below are WRONG, see part 3.
la:coast:pacificSurf is meant to be longer (new waves, the coordinator's word).

148 jobs, 117 alike, 33 fail on both.

| job | what | seconds ours / live | he touches s | vehicles touch s | answer when not true, ours / live |
|---|---|---|---|---|---|
| drive:low-loader: a heavy-haul | won he less | 102.6 / 81.6 | 0 / 1.13 | 0 / 0 |  / false |
| farm2:BottleMilk | faster | 109.9 / 1212.5 | 0 / 0 | 0 / 0 |  |
| farm2:FeedCattle | he less (group only) | 480.1 / 502.7 | 0 / 4.57 | 0 / 0 |  |
| farm2:SprayOrchard apple | he less (group only) | 509.8 / 524.6 | 0 / 1.36 | 0 / 0 |  |
| farm2:SprayOrchard cherry | he less (group only) | 506.5 / 534.5 | 0 / 1.36 | 0 / 0 |  |
| farm:field bale | he less (group only) | 485.7 / 484.2 | 0 / 4.6 | 0 / 0 |  |
| farm:field balesq | he less (group only) | 488.9 / 481 | 0 / 4.6 | 0 / 0.47 |  |
| farm:field cultivate | he less (group only) | 548.2 / 532.6 | 0 / 1.36 | 0 / 0 |  |
| farm:field dig | he less (group only) | 624.9 / 614.2 | 0 / 1.36 | 0 / 0 |  |
| farm:field fertilize | he less (group only) | 378.1 / 409.1 | 0 / 4.43 | 0 / 0 |  |
| farm:field harvest | he less | 1005.3 / 1036.4 | 0 / 16.64 | 0 / 0 |  |
| farm:field mow | he less (group only) | 451.8 / 429.3 | 0 / 4.6 | 0 / 0 |  |
| farm:field orchardspray | he less (group only) | 524.2 / 516.6 | 0 / 1.36 | 0 / 0 |  |
| farm:field plant | he less (group only) | 577.9 / 565.1 | 0 / 1.36 | 0 / 0 |  |
| farm:field rake | he less (group only) | 452.6 / 442.8 | 0 / 4.6 | 0 / 0 |  |
| farm:field seed | he less (group only) | 432.6 / 428.5 | 0 / 4.6 | 0 / 0 |  |
| farm:field spray | he less (group only) | 427.7 / 422.8 | 0 / 4.6 | 0 / 0 |  |
| farm:field ted | he less veh less (group only) | 417.2 / 426.8 | 0 / 4.6 | 0 / 2.17 |  |
| farm:field till | he less (group only) | 638.1 / 626.1 | 0 / 1.36 | 0 / 0 |  |
| farm:from the start | he less | 3600 / 3600 | 4.24 / 5.7 | 0 / 0 | still at it / still at it |
| farmland:clear | won | 3427.3 / 3600 | 4.93 / 5.35 | 0 / 0 |  / still at it |
| farmland:drain | veh less | 159.6 / 3600 | 0 / 0.7 | 0.6 / 6.6 | "reaching the drainage line" / still at it |
| farmland:grade | LOST | 181.5 / 2869 | 0.57 / 1.16 | 1.83 / 2.17 | "crossing the site" /  |
| farmland:lane | he less | 1784.2 / 1759.9 | 2.03 / 27.6 | 0 / 0 |  |
| la:city:bank | faster (group only) | 55 / 92.7 | 0 / 0 | 0 / 0 |  |
| la:coast:beach | faster | 418.2 / 1132.3 | 0 / 0 | 0 / 0 |  |
| la:coast:pacificSurf | SLOWER | 728.1 / 452.8 | 0 / 0 | 0 / 0 |  |
| la:shop:starLane | faster (group only) | 116.4 / 188.3 | 0 / 0 | 0 / 0 |  |
| la:stroll | faster (group only) | 2.6 / 122.2 | 0 / 0 | 0 / 0 |  |
| quarry:from the start | SLOWER he less | 2910.1 / 395.8 | 1.17 / 8.24 | 0 / 0 |  |
| quarry:shift | won he less | 1809.9 / 730.7 | 1.45 / 2.92 | 0 / 0 |  / machine out of reach |

## Part 3: corrected entries, open pairs, and the rows asked for, all rows (not only those that differ)

Seconds and touches ours / live. Game code of ours in the first column.

| state | job | answer ours / live | seconds | he touches s | vehicles touch s |
|---|---|---|---|---|---|
| 08d560154 | farmland:grade | true / true | 2871.8 / 2868.4 | 0.53 / 1.19 | 2.53 / 2.37 |
| 08d560154 | farmland:drain | true / true | 5531.8 / 5548.5 | 0 / 1.83 | 8.6 / 11.63 |
| 08d560154 | round:farm tractor with mower | false there false 10.9 u off 242 s, home true 0.0 u off 172  / false there false 18.1 u off 540 s, home true 0.4 u off 169  | 413.7 / 709.3 | 0.17 / 41.8 | 0.8 / 3.56 |
| 08d560154 | farm2:house:meal | true / not here | 388.7 / 0 | 4.83 / 0 | 0 / 0 |
| 08d560154 | farm2:receive cattle | true / true | 626.7 / 571.8 | 0 / 4.7 | 35.37 / 35.33 |
| 08d560154 | own:shapeTheValleyOnMyOwn | false / false | 0 / 0 | 0 / 0 | 0 / 0 |
| 08d560154 | deed:think | true / true | 60 / 60 | 0 / 0 | 0 / 0 |
| 08d560154 | own:plantActivity | false / false | 287.6 / 283.4 | 0.1 / 0.6 | 0 / 0 |
| 08d560154 | own:disposeUnwanted | false / false | 0 / 0 | 0 / 0 | 0 / 0 |
| 08d560154 | do:pourConcrete path | false / false | 287.6 / 283.4 | 0.1 / 0.6 | 0 / 0 |
| 08d560154 | do:pourConcrete pad | false / false | 287.6 / 283.4 | 0.1 / 0.6 | 0 / 0 |
| 08d560154 | la trip:there and home | true / true | 548.1 / 548 | 0.03 / 0.03 | 0 / 0 |
| 08d560154 | farm2:receive cattle | true / true | 624.6 / 572 | 0 / 4.7 | 35.37 / 35.37 |
| 08d560154 | farm2:scout | walked, no answer / walked, no answer | 170.5 / 171.2 | 0 / 0 | 0 / 0 |
| 08d560154 | farm2:haul round bales | true / true | 810.6 / 890.8 | 0 / 1.36 | 0 / 0 |
| 08d560154 | farm2:till | true / true | 599.3 / 591 | 0 / 1.36 | 0 / 0 |
| 08d560154 | farm2:haul square bales | true / true | 1087 / 1051.3 | 0 / 1.36 | 0 / 0.43 |
| 08d560154 | farm2:plant | true / true | 538.5 / 529.6 | 0 / 1.36 | 0 / 0 |
| 08d560154 | farm2:cultivate | true / true | 517.5 / 488.5 | 0 / 1.36 | 0 / 0 |
| 08d560154 | farm2:open the drip | true / true | 38.3 / 38.3 | 0 / 0 | 0 / 0 |
| 08d560154 | farm2:close the drip | true / true | 30.8 / 30 | 0 / 0 | 0 / 0 |
| 08d560154 | farm2:unload, dry and mill | ran, no answer / ran, no answer | 73.1 / 73.1 | 0 / 0 | 0 / 0 |
| 08d560154 | farm2:harvest potato | true / true | 1013.5 / 1009.4 | 0 / 1.36 | 0 / 0 |
| 08d560154 | farm2:haul grain to sell | still at it / false | 3600 / 353.5 | 358.03 / 2.69 | 0 / 0 |
| 08d560154 | la place:cafe | true / true | 20.6 / 20.6 | 0 / 0 | 0 / 0 |
| 08d560154 | la place:plaza by Kuber | false / false | 163.5 / 163.5 | 0 / 0 | 0 / 0 |
| 08d560154 | la place:park by Kuber | false / false | 217.5 / 217.5 | 0 / 0 | 0 / 0 |
| 08d560154 | farm2:harvest carrot | true / true | 1229.6 / 1215.3 | 0 / 1.36 | 0 / 0 |
| 08d560154 | farm2:harvest squash | true / true | 899.4 / 879.6 | 0 / 0 | 0 / 0 |
| 08d560154 | farm2:harvest bean | true / true | 796.7 / 773.7 | 0 / 0 | 0 / 0 |
| 74984ff89 | do:raiseHill | true / true | 946.3 / 946.3 | 6.26 / 6.26 | 0 / 0 |
| 74984ff89 | do:raiseHill hollow | true / true | 946.3 / 946.3 | 6.26 / 6.26 | 0 / 0 |
| 74984ff89 | farm2:haul grain to sell | still at it / false | 1500 / 353.5 | 117.62 / 2.69 | 0 / 0 |
| 74984ff89 | do:undoEdit | true / true | 1546.4 / 1546.4 | 6.26 / 6.26 | 0 / 0 |
| 74984ff89 | farm2:bed the stalls | "bedding the stalls", later / not here | 1425.2 / 0 | 0 / 0 | 0 / 0 |
| 74984ff89 | do:paveRoad | false / false | 2807.7 / 3543.1 | 0.3 / 0.27 | 0 / 0 |

farm2:receive cattle: the livestock hauler drives through the disc harrow (farmImpl:disc) at 425.6,-34 to -30 on both builds, about 20 s; whether the game parks it there or only the check's prepared farm: not looked into.
do:paveRoad fails on both ("I can't find a way through there"), do:pourConcrete path and pad too (the mixer does not get to the spot), and the Kuber rides to the plaza and to Oceanfront Park.
