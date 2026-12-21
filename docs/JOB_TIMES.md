# Job times (game time)

Jeremiah (2026-12-21): "make sure the job times make sense, like working on the lathe should be only a few mins of game time, building the farm can take days, apply to all jobs and machines and activities both in home work and in LA".

**Clock:** js/worldclock.js. 1 game day = 12 real hours, so 1 game hour = 30 real minutes and 1 game minute = 30 real seconds. LA uses the same clock (`LA_TIME_SCALE` in js/latrip.js is 1 in play and is only lowered by tests).
**Table in code:** js/jobtimes.js `JOB_TIMES` (game minutes by key). Helpers: `jobMs(key, scale, units)`, `jobStepsMs`, `jobFillLeftMs` (repeat a visible working step until the job's time is used), `jobLabel`, and `jobWorkRec/jobWorkAdd/jobWorkFrac/jobWorkStage/jobWorkLeftMs` for long jobs kept in the save.
**Rules:** a job's time is spent doing visible work (steps repeat, nothing idles with a bar running); long jobs keep their worked time in state, only grow while he works, and resume after a reload.

"Now" was read from the code on main 5155720 by a read-only sweep (lathe, weld, paint, pour, mega scale spot-checked by hand) (sums of fixed waits; walks and drives come on top and are distance-driven). "est" = estimate. Owner = who edits the call site (see GEMINI.md section 1).

## Workshop and machines

| Job | Now | Target | Basis | Key | Owner |
|---|---|---|---|---|---|
| Wood lathe, bowl (machines.js:218 cycle 1.5 h) | 90 min | 30 min | a small bowl: rough, shape, sand, oil in 20-40 min | woodshop.lathe.bowl | Workshop #6 |
| Woodshop furniture piece (woodshop.js:355-371) | 46 min | 8 h | a stool or small table, mill to finish, is a working day | woodshop.furniture.small | Workshop #6 |
| Milling a project's parts (woodshop.js:425-445) | 0.3 min | 60 min | joint, plane, rip and crosscut a set of parts | woodshop.mill.parts | Workshop #6 |
| Table-saw rip / crosscut | 0.1 min | 2 / 1 min | fence set-up plus one cut | woodshop.tablesaw.rip / .crosscut | Workshop #6 |
| Ordinary project build (projects.js:494-517) | 0.2-0.3 min | 45 min per step (2-3 h a piece) | saw, assemble, finish a bench piece | project.step | Workshop #6 |
| Mega landmark stages (projects.js:193 MEGA_TIME_SCALE 0.1) | 10% of the plan's own hours (lighthouse stage 1: 23 h) | the plan's hours (scale 1): lighthouse stage 1 231 h of daylight shifts | the plan's hours are already real crew hours | (scale) | Workshop #6 |
| Garage: tyres / brakes / oil / battery / hydraulics | 46 / 60 / 15 / 15 / 90 min | same (realistic) | shop times for one vehicle | garage.* | none needed |
| Garage engine out, bearings, in | 6.5 h | 12 h | engine pull and bearing job, one mechanic | garage.engine.rebuild | Workshop #6 |
| Plasma cut (garage.js:383-388) | 15 min | same | CAM plus a few brackets from one sheet | garage.plasma.cut | none needed |
| PCB-line gadget (electronics.js:139-251) | 16.5 min | 3 h | design, paste, place, reflow, AOI, enclosure, test | electronics.gadget | WS electronics |
| PCB mill / laser cut | 45 / 15 min | same | realistic | - | none needed |
| 3D prints: FDM 3 h, SLA 4 h, SLS 12 h, DMLS 16 h, binder jet 28 h... (additive.js) | hours | same (realistic) | real machine build times | additive.* | none needed |
| Home 3D printer (printer.js:625, grams/12 h, 0.5-12 h) | 30-720 min | same | ~12 g/h FDM | - | none needed |
| Glass blowing (glassstudio.js:297-326) | 30 min work + 12 h anneal | same | a small cup; annealer overnight | glass.blow.piece, glass.anneal | none needed |
| CNC router / Haas / Taurus | 45 / 30 / 360 min | same | realistic cut times | cnc.* | none needed |
| Weld one joint (welding.js:699 WELD_BEAD_GAME_HOURS 0.75) | 45 min, not saved | 10 min | prep plus one bead | welding.joint | WS welding |
| Forklift pallet move | 0.25 min + drive | 3 min | lift, carry, set down | forklift.pallet.move | Workshop #6 |
| Paint a canvas (paintstudio.js:130 PAINT_MINUTES 24 s) | 0.85 min | 3 h | one painting session | paint.canvas | Job times #1 |
| Kit assembly step (assembly.js:1027-1039, 5x900 ms) | 0.15 min | 30 min | one sub-assembly | assembly.step | Job times #1 |
| Inspection test (assembly.js:1143-1158) | 0.1-0.35 min | 10 min | one test | assembly.inspect | Job times #1 |
| Concrete / asphalt plant load (plants.js:611-725) | 0.8 / 1 min | 10 / 10 min | batching one truck load | concrete.batch / asphalt.batch | Job times #1 |
| Concrete casting pour (shopmaker.js:789 CAST_POUR 0.5 h) | 30 min | same | realistic | shopmaker.cast.pour | none needed |

## Farm and land

| Job | Now | Target | Basis | Key |
|---|---|---|---|---|
| Building the farm as a whole (survey, clear, grade, drain, fence, lane, buildings) | about 10 game min of fixed work plus drives | several days | fences ~150-200 m a day, buildings days each | farm.build (sum of the rows below) |
| Site survey (farm.js:1369) | 0.24 min | 60 min | walk and peg 4 corners | farm.survey |
| Perimeter fence (farm.js:1432) | walking only | 3 min per metre | post-and-wire, one worker | farm.fence.per |
| Foundation forms/pour/screed (farm.js:513) | 0.6 min | 4 h | forms, pour, screed a slab | farm.foundation.pour |
| Foundation cure (plants.js:836) | 6.9 days | same | 70% strength in about a week | - |
| Barn frame / walls / roof (farm.js:583) | 0.4 min each | 2 days each | one-robot barn build | farm.barn.stage |
| Farmhouse stage | 0.2 min | 3 days each | house frame / walls / roof | farm.house.stage |
| Shed stage / small building stage | 0.15-0.2 min | 6 h / 4 h | sheds, bins, coop, stand | farm.shed.stage / farm.small.stage |
| Field work (plough, sow, spray, harvest...) | distance at the vehicle's speed | same | strips driven at work speed already match real field rates | - |
| Combine unload, cart tip | 0.1 min | 10 min | auger out a tank | farm.unload |
| Grain dryer | 0.2 min with Kelo parked | 4 h, unattended | one dryer batch | farm.dryer.run |
| Crop growth (farmdata.js:315) | wheat >= 87 days, beans >= 50 | same | real season lengths | - |
| Hay regrowth / drying | >= 35 / about 3 days | same | real | - |
| Orchard first fruit | 2-3 game years | same | real | - |
| Feed cattle / hens, bottle milk, eggs | 0.5 / 0.3 / 0.2 / 0.2 min | 30 / 15 / 20 / 10 min | daily chores | farm.feed.cattle etc. |
| Plant an orchard row / prune a row / pick a row | 0.04 / 0.03 / 0.03 min | 60 / 30 / 30 min | per row | farm.orchard.row etc. |
| Hand-harvest a strip | 0.04 min | 15 min | per strip | farm.handharvest.strip |
| Fell a tree (landscape.js:550) | 2 min | 20 min | fell and limb | firewood.fell |
| Buck and split 0.1 m3 (landscape.js:437) | 2.5 min | 25 min | by hand (the code's own basis) | firewood.split.load |
| Vegetable bed, sow to ripe (plantcare.js:111) | 5 days | 60 days | real vegetables take weeks | veg.bed.grow |
| Watering a plant | 0.14 min | 1 min | one pot or bed | plant.water.per |
| Mine dig session (mining.js:302) | 0.3 min | 2 h | by hand | mine.dig.session |
| Rock blast (blasting.js:236) | 0.3 min | 60 min | drill, charge, clear, fire | blast.rock |
| Asphalt cure (roadworks.js:25) | 2 h | same | realistic | - |

## Home life

| Job | Now | Target | Basis | Key |
|---|---|---|---|---|
| Sleep (needs.js:170, not saved) | 1.8-2.5 min | 8 h | a night | home.sleep |
| Eat / drink (needs.js, itemuse.js) | 0.1-0.17 min | 20 / 2 min | a meal / a drink | home.eat.meal, home.drink, home.eat.snack |
| Warm up by the fire | 0.27 min | 20 min | | home.warm.fire |
| Practise a hobby (hobbies.js:364) | 0.3-0.6 min | 60 min | one practice session | hobby.practice |
| Fishing / cook / music / swim / campfire / stars (pastimes.js) | 0.3-0.8 min | 60 / 40 / 30 / 30 / 60 / 30 min | ordinary sessions | pastime.*, home.cook.meal |
| Oil service (maintenance.js:635) | 1.1 min | 30 min | | garage.oilchange |
| Tow hook-up (maintenance.js:940) | 0.3 min | 15 min | | maint.tow.hookup |
| Companion: chat / pet / fetch | 0.1 / 0.09 / 0.1-2 min | 3 / 2 / 10 min | | companion.* |
| List an item for sale (shopkeeping.js:948) | 0.08 min | 5 min | photo and listing | shop.list.item |
| Cook a food order (shopmaker.js:1912) | 0.07 min per ingredient | 3 min per ingredient | | shopmaker.cook.ingredient |

## Los Angeles

| Job | Now | Target | Basis | Key |
|---|---|---|---|---|
| Shop browse (lashops.js:379) | 0.2 min | 15 min | look round a shop | la.shop.browse |
| Pay at the till | 0.05 min | 2 min | | la.shop.pay |
| Try-on (lashops.js:515) | 0.4 min | 5 min per outfit | change, mirror, change back | la.shop.tryon |
| Café coffee (ladowntown.js:1106) | 0.3 min | 15 min | sit with a coffee | la.cafe.coffee |
| Food-stall meal / snack (lacoast.js) | 0.3 / 0.2 min | 20 / 5 min | | la.stall.meal / la.snack |
| Office shift (ladowntown.js:1291, pays $85-140) | 0.3 min | 4 h | a half-day shift | la.office.shift |
| ATM / park | 0.13 / 0.27 min | 2 / 30 min | | la.atm / la.park |
| Penthouse visit / viewing / Sky Lounge | about 2 min each | 90 / 45 / 60 min | | la.penthouse.* / la.skylounge |
| Pier end, observation deck | 0.2 min | 10 min | | la.viewpoint |
| Ferris wheel / coaster / carousel | 6.5 / 1.6 / 0.6 min | 15 / 5 / 5 min | ride plus queue | la.ride.* |
| Arcade / tackle shop / bike rental / surf | 0.3 / 0.1 / 0.35 + ride / 0.36 min | 15 / 10 / 10 + ride / 60 min | | la.* |
| Studio: audition / costume / shoot day | 0.8 / 0.3-0.5 / 2.2 min | 30 / 30 min / 10 min per take | | la.audition / la.costume / la.studio.take |
| Car dealer lounge | 0.27 min | 20 min | | la.dealer.testdrive |
| Kuber ride | car's own simulated drive (13 m/s, lights) | same | distance-driven | - |
| Train home <-> LA | about 2.2 min each way (track runs at 117 km/h) | same | distance-driven | - |

Not timed in code and left distance-driven: walks, drives, field strips, grader passes, lifts, train and Kuber. Not audited here: js/earthworks.js, js/quarry.js, js/quarrymachines.js, js/lowloader.js (Driving's files).

## Driving-owned job steps (excavator, quarry)

| Job | Now | Target | Basis | Key | Owner |
|---|---|---|---|---|---|
| Excavator dig cycle (earthworks.js:195-206) | about 7 s real (14 game s) | same | a real dig-swing-dump cycle is 15-20 s | - | none needed |
| Quarry: strip topsoil (quarry.js:502, one 12 s wait) | 0.4 min | 60 min of dig cycles | strip a bench | quarry.strip | Driving |
| Quarry: load shot rock without the model (quarry.js:595, 8 s) | 0.27 min | 5 min a truck | | quarry.load.truck | Driving |

Note: game time runs only 2x real time, so physical motions played at real speed (doors, lifts, a forklift mast, a dig cycle, walking, driving) are already about right. What was wrong is jobs made of a few short fixed waits (seconds) standing for work that takes minutes to days.

## Applied on fix/job-times (Job times #1)

Done in code, each with its key from js/jobtimes.js:
- LA: shop browse (more displays, longer looks), try-on (turns in the mirror), till, café coffee, ATM, park, pier stalls and snacks, observation deck, pier end, arcade, tackle shop, bodysurf session (wave after wave), penthouse and Sky Lounge sits, car-dealer lounge, audition wait, studio take resets, office shift (4 game h, kept in state.la.shift and resumed, paid once at the end). Helpers laJobLeft / laJobFill in js/latrip.js.
- Home: sleep 8 game h (health back over the night; state.sleepRec carries it across a reload, tests/sleep-time.test.js), doze 1 h, meals, drinks, snacks, warming by the fire, hobby practice, cooking, fishing, swim lesson, campfire, oil service drain and refill, kit assembly steps and inspections, painting session (3 h), mine digging, shop listing, vegetable beds (60 days).
- Farm: building stages (days each, in saved 2 h sessions, b.prog), slab pour (4 h, b.pourStep resumes), perimeter fence post by post (3 min a metre, L.fenced resumes), site survey, feeding, milking, eggs, orchard planting, pruning, picking, hand harvest, felling (20 min) and splitting (25 min a load).

Not yet changed (open): LA costume and make-up, rides (wheel/coaster/carousel, already about right), surfboard rental, penthouse viewing; farm combine unload and grain dryer (needs the dryer to run unattended), concrete/asphalt plant loads, rock blasting, companions, shop-maker cooking, upgrades; painting and the LA penthouse/lounge sits are not kept across a reload (short enough to redo). Files owned by other machines: see the coordinator's list (machines.js lathe and garage engine cycles, woodshop.js, projects.js, electronics.js, welding.js, quarry.js).
