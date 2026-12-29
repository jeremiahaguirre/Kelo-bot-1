# Job times (game time)

Jeremiah (2026-12-21): "make sure the job times make sense, like working on the lathe should be only a few mins of game time, building the farm can take days". Then (same day): **realistic but SHORT**. Minutes at a bench or machine, an hour or two for a day's piece of work, **days only for big builds** (farm buildings, the farm fence, mega stages; `MEGA_TIME_SCALE` stays 0.1). Machines that run on their own keep their real run time, but Kelo only sets them up and unloads them.

**Clock:** js/worldclock.js. 1 game day = 12 real hours, so 1 game hour = 30 real minutes and 1 game minute = 30 real seconds. LA uses the same clock (`LA_TIME_SCALE` in js/latrip.js is 1 in play and only lowered by tests).

**Code:** js/jobtimes.js.
- `JOB_TIMES` (game minutes by key). Helpers: `jobMs(key, scale, units)`, `jobStepsMs`, `jobFillLeftMs` / `jobFillLoop` (repeat a visible working step until the job's time is used), `jobLabel`, `jobWorkRec/Add/Frac/Stage/LeftMs` for long jobs kept in the save. js/agent.js (from fix/std-job-timing) adds `jobMinutesMs(min)`, `workAtPoint`, `jobPhase` (saved phase progress), used by most call sites with their own minutes.
- **Attended / unattended:** `JOB_UNATTENDED` lists the U jobs as `[set-up, unload]` minutes; `JOB_AT_MACHINE` lists attended jobs done at a machine. `jobSplit(key)` gives `{ mode, keloMin, machineMin, setupMin, unloadMin }`; `jobSetupMs` / `jobUnloadMs` give Kelo's real ms; `jobMachineStart(key, scale, units, ms)` returns a saveable `{ key, startedAt, readyAt }` that runs on the world clock while he is away (and while the game is closed); `jobMachineReady` / `jobMachineLeftMs` read it.
- **Rules:** a job's time is spent on visible work (steps repeat, nothing idles with a bar running); long jobs keep their worked time in state and resume after a reload; an unattended job is set up, left, and unloaded later (the agenda gets a `time` wait until `readyAt`, so he does other things).

## The table (generated from js/jobtimes.js)

Kelo = Kelo's own minutes. Machine = minutes the machine (or nature) runs: the same as Kelo's for attended work at a machine, the run time for an unattended one, "-" for hand work. Values in `JOB_TIMES` that a call site does not read yet are the target for that call site's owner (list below).

### Workshop and machines

| Key | Kelo | Machine | A/U |
|---|---|---|---|
| woodshop.lathe.bowl | 5 min | 5 min | A |
| woodshop.lathe.spindle | 3 min | 3 min | A |
| woodshop.tablesaw.rip | 1 min | 1 min | A |
| woodshop.tablesaw.crosscut | 1 min | 1 min | A |
| woodshop.mitersaw.cut | 1 min | 1 min | A |
| woodshop.bandsaw.cut | 1 min | 1 min | A |
| woodshop.planer.board | 2 min | 2 min | A |
| woodshop.jointer.board | 1 min | 1 min | A |
| woodshop.router.edge | 2 min | 2 min | A |
| woodshop.drillpress.hole | 1 min | 1 min | A |
| woodshop.sander.panel | 5 min | 5 min | A |
| woodshop.glueup | 10 min | - | A |
| woodshop.finish.coat | 10 min | - | A |
| garage.oilchange | 15 min | - | A |
| garage.tyre.swap | 10 min | - | A |
| garage.brakes.axle | 30 min | - | A |
| bicycle in its stand: a tire 4 min, a brake 4 min (js/bikestand.js) | 8 min both | - | A |
| garage.service | 45 min | - | A |
| garage.plasma.cut | 4 min | 4 min | A |
| welding.tack | 1 min | 1 min | A |
| welding.joint | 2 min | 2 min | A |
| welding.frame | 60 min | 60 min | A |
| laser.cut | 4 min | 4 min | A |
| cnc.carve | 5 min (set-up 3, unload 2) | 30 min | U |
| cnc.cut.part | 5 min (set-up 3, unload 2) | 10 min | U |
| glass.blow.piece | 10 min | 10 min | A |
| glass.fuse.panel | 10 min | - | A |
| glass.kiln.fire | 4 min (set-up 2, unload 2) | 8 h | U |
| electronics.solder.board | 15 min | - | A |
| electronics.repair | 20 min | - | A |
| electronics.pcb.mill | 5 min (set-up 3, unload 2) | 45 min | U |
| electronics.pickplace | 3 min (set-up 2, unload 1) | 10 min | U |
| electronics.reflow | 2 min (set-up 1, unload 1) | 8 min | U |
| additive.print.small | 5 min (set-up 3, unload 2) | 2 h | U |
| additive.print.large | 10 min (set-up 5, unload 5) | 8 h | U |
| printer.page | 0.2 min | 0.2 min | A |
| printer.job | 2 min | 2 min | A |
| paint.canvas | 60 min | - | A |
| forklift.pallet.move | 3 min | 3 min | A |
| assembly.small | 15 min | - | A |
| assembly.vehicle | 6 h | - | A |
| workbench.fix.item | 10 min | - | A |
| project.step | 15 min | - | A |
| woodshop.mill.parts | 15 min | - | A |
| woodshop.furniture.small | 60 min | - | A |
| woodshop.furniture.heavy | 2.5 h | - | A |
| garage.engine.rebuild | 3 h | - | A |
| electronics.gadget | 20 min | - | A |
| glass.anneal | 3 min (set-up 1, unload 2) | 12 h | U |
| assembly.step | 10 min | - | A |
| assembly.inspect | 5 min | - | A |
| concrete.batch | 10 min | 10 min | A |
| asphalt.batch | 10 min | 10 min | A |
| concrete.pour.small | 60 min | - | A |
| concrete.cure | 0 min (set-up 0, unload 0) | 7 d | U |
| asphalt.cure | 0 min (set-up 0, unload 0) | 2 h | U |

### Building, farm and land

| Key | Kelo | Machine | A/U |
|---|---|---|---|
| build.shed | 2 d | - | A |
| build.house | 30 d | - | A |
| build.workshop | 10 d | - | A |
| build.stage.small | 4 h | - | A |
| build.stage.large | 1 d | - | A |
| farm.build | 5 d | - | A |
| farm.fence.per | 0.4 min | - | A |
| farm.plough.ha | 30 min | 30 min | A |
| farm.sow.ha | 20 min | 20 min | A |
| farm.mow.ha | 20 min | 20 min | A |
| farm.bale.ha | 25 min | 25 min | A |
| farm.harvest.ha | 30 min | 30 min | A |
| farm.spray.ha | 10 min | 10 min | A |
| farm.tree.plant.per | 1 min | - | A |
| crop.grow | 0 min (set-up 0, unload 0) | 90 d | U |
| crop.grow.fast | 0 min (set-up 0, unload 0) | 45 d | U |
| tree.grow.fruit | 0 min (set-up 0, unload 0) | 1095 d | U |
| hay.dry | 0 min (set-up 0, unload 0) | 3 d | U |
| plant.water.per | 1 min | - | A |
| plant.prune.per | 3 min | - | A |
| plant.repot.per | 5 min | - | A |
| firewood.split.per | 1 min | - | A |
| firewood.pile | 60 min | - | A |
| road.lay.per | 2 min | - | A |
| dig.basement | 2 d | - | A |
| farm.survey | 12 min | - | A |
| farm.foundation.pour | 60 min | - | A |
| farm.barn.stage | 2 d | - | A |
| farm.house.stage | 3 d | - | A |
| farm.shed.stage | 6 h | - | A |
| farm.small.stage | 4 h | - | A |
| farm.unload | 3 min | 3 min | A |
| farm.dryer.run | 10 min (set-up 5, unload 5) | 4 h | U |
| farm.mill.run | 10 min (set-up 5, unload 5) | 10 h | U |
| farm.feed.cattle | 15 min | - | A |
| farm.feed.hens | 5 min | - | A |
| farm.milk.bottle | 30 min | - | A |
| farm.eggs | 5 min | - | A |
| farm.orchard.row | 30 min | - | A |
| farm.prune.row | 4 min | - | A |
| farm.pick.row | 5 min | - | A |
| farm.handharvest.strip | 3 min | - | A |
| firewood.fell | 5 min | - | A |
| firewood.split.load | 5 min | - | A |
| veg.bed.grow | 0 min (set-up 0, unload 0) | 60 d | U |
| mine.dig.session | 15 min | - | A |
| blast.rock | 20 min | - | A |
| quarry.strip | 20 min | 20 min | A |
| quarry.load.truck | 3 min | 3 min | A |

### Home life

| Key | Kelo | Machine | A/U |
|---|---|---|---|
| home.cook.meal | 20 min | - | A |
| home.eat.meal | 15 min | - | A |
| home.tidy.room | 10 min | - | A |
| home.laundry | 8 min (set-up 3, unload 5) | 60 min | U |
| home.oven.bake | 4 min (set-up 2, unload 2) | 40 min | U |
| home.charge.full | 2 min (set-up 1, unload 1) | 8 h | U |
| home.sleep | 5 min | - | A |
| home.doze | 2 min | - | A |
| home.drink | 2 min | - | A |
| home.eat.snack | 5 min | - | A |
| home.warm.fire | 10 min | - | A |
| hobby.practice | 30 min | - | A |
| pastime.look | 2 min | - | A |
| pastime.fishing | 30 min | - | A |
| pastime.music | 20 min | - | A |
| pastime.swim | 20 min | - | A |
| pastime.campfire | 30 min | - | A |
| pastime.stars | 20 min | - | A |
| companion.chat | 3 min | - | A |
| companion.pet | 2 min | - | A |
| companion.fetch | 5 min | - | A |
| maint.tow.hookup | 5 min | - | A |
| shop.list.item | 5 min | - | A |
| shopmaker.cast.pour | 10 min | - | A |
| shopmaker.cook.ingredient | 2 min | - | A |
| shopmaker.sit | 10 min | - | A |
| shopmaker.flowers | 10 min | - | A |
| upgrade.build | 20 min | - | A |
| home.read | 30 min | - | A |
| home.hobby.session | 30 min | - | A |
| shop.serve.customer | 3 min | - | A |
| shop.restock | 10 min | - | A |
| shopmaker.item | 30 min | - | A |

### Los Angeles

| Key | Kelo | Machine | A/U |
|---|---|---|---|
| la.shop.browse | 4 min | - | A |
| la.shop.tryon | 2 min | - | A |
| la.shop.pay | 0.5 min | - | A |
| la.cafe.order | 1 min | - | A |
| la.cafe.meal | 4 min | - | A |
| la.cafe.coffee | 4 min | - | A |
| la.stall.meal | 4 min | - | A |
| la.snack | 3 min | - | A |
| trade.counter.sell | 1 min | - | A |
| la.office.shift | 7 min | - | A |
| la.atm | 1 min | - | A |
| la.park | 4 min | - | A |
| la.penthouse.visit | 6 min | - | A |
| la.penthouse.viewing | 6 min | - | A |
| la.skylounge | 6 min | - | A |
| la.viewpoint | 3 min | - | A |
| la.ride.wheel | 8 min | - | A |
| la.ride.coaster | 5 min | - | A |
| la.ride.carousel | 4 min | - | A |
| la.arcade | 4 min | - | A |
| la.shop.tackle | 3 min | - | A |
| la.bike.rental | 8 min | - | A |
| la.surf.session | 12 min | - | A |
| la.audition | 4 min | - | A |
| la.costume | 4 min | - | A |
| la.walkoffame | 4 min | - | A |
| la.studio.take | 2 min | - | A |
| la.studio.day | 20 min | - | A |
| la.penthouse.rest | 4 min | - | A |
| la.beach.swim | 8 min | - | A |
| la.pier.stroll | 8 min | - | A |
| la.dealer.testdrive | 8 min | - | A |
| la.dealer.lounge | 3 min | - | A |
| la.kuber.wait | 3 min | - | A |
| la.kuber.km.per | 2 min | - | A |
| la.train.board | 2 min | - | A |

## Applied in Job times' files (fix/job-times)

- **Base:** fix/std-job-timing (merged in): its per-call minutes are kept (plough 25 passes ~30 min, lathe 5, easel 15-60, garage hall phases, foundation 20 min + 4.5 min a m3, orchard 2 min a tree, feeding/milking/eggs by quantity, mining 1-3 min a cut, quarry strip 20 and load 3, office jobs 45-120 min), with its farm recovery fixes and tests.
- **Farm buildings** (farm.js): each stage is days (barn 2 d, house 3 d, shed 6 h, small 4 h) worked in saved 2 h sessions (b.prog); **fence** post by post at 0.4 min a metre (2 min, a minute of play, a post; sessions of 2 h) (L.fenced, and the post in progress via farmTimedWork). Both resume after a reload.
- **Grain dryer** (farm.js farmRunDryer): unattended. Set-up 5 min (burner lit, columns filled), then the batch runs on the world clock (13 t/h, `F.wet[crop].run`, saved) while the agenda goes on; he comes back to unload (5 min). The flame stays lit across a reload while a batch is drying.
- **Already unattended by world time:** crops, vegetable beds (plantcare.js, 60 days), hay drying, concrete and asphalt curing (roadworks.js waits for `until`), fruit trees.
- **LA** (Jeremiah 2026-12-29, short): at one spot 4 at most, things that move 8, surfing 12 (two waves) from the shop's door till the board is back, a studio day 20. Played from his being at the place to his being done (scene .claude/handoffs/la-check/times.js): shops 2.9 to 5.2, lounge 4.3, rides 1.3 to 6.9, arcade 4.8, food 3.1 to 4.8, coffee 4.3, park 5.6 (4 of it sitting), bank 1.2, bike 7.8, swim 5.9, surfing 12.3 with the rental (9.9 of it on the beach and the water), penthouse 7.1 and Sky Lounge 6.9 (2 of it sitting), office 7.7, studio day 16.5. Office shift = the job's own minutes (5-7), one a day (`state.la.officeDay`), saved per step in `state.la.shift`, ended first after a reload; leaving LA or an errand ends it unpaid. A studio day: each line run once, three takes, two lines while the crew resets; no filler.
- **Home** (needs, itemuse, hobbies, pastimes): sleep 5 min and doze 2 (a robot: Jeremiah 2026-12-21; up again at once, day or night; state.sleepRec resumes after a reload), meal 15, cook 20, hobby 30, fishing/campfire 30, swim/music/stars 20, warming 10.
- **Painting** (paintstudio.js): 15-60 min by medium (oil 60); the easel time done is saved (state.paintWork) and a reload sends him back to the same painting for the rest of it.
- **Farm mill** (farm.js): unattended like the dryer: he fills the hopper (5 min), it grinds 40 kg/h on the world clock (F.work.readyAt, saved), he comes back to empty it (5 min). **Home 3D printer** (printer.js): his time is the set-up (3 min) and the unload (2), from jobSplit; the print runs on its own.
- **LA sits** (penthouse, Sky Lounge): time sat is saved (state.la.sit); after a reload the same sit is picked first and only the rest is sat. **Kit assembly** (assembly.js, fix/std-job-timing's ASSEMBLY_WORK_MIN): 1-6 min a step plus fasteners, saved per tick.

## Other owners' call sites (short values to apply; values from this table)

- **Workshop work #7** (machines.js, woodshop.js, projects.js, garage.js, forklift.js): lathe 5 (done); woodshop sanding 0.75 h -> 5 min; small furniture 1 h, heavy 2.5 h; milling parts 15; saw cut 1; project step 15; garage tyres 10, brakes 30 (calipers 0.5 h -> 15), oil 15, engine pull 1.5 + bearings 3 + in 2 h -> 3 h total, frame weld 1 h -> 15, hydraulics 1 h -> 30 -> seals 5 + refill 4 (2026-12-22), battery 10; plasma 0.25 h -> 4; laser 0.25 h -> 4; CNC routers (attended 0.75 h) -> unattended 20 min with set-up 3 / unload 2; Taurus 6 h -> 30 (U); hitch MIG 1.5 h -> 60; DED 3 h -> U; forklift pallet 3. MEGA_TIME_SCALE unchanged.
- **WS electronics** (electronics.js, additive.js): gadget 20 min of Kelo's time; PCB mill 45, pick-and-place 10, reflow 8 as U (set-up/unload 1-3 min); prints stay real machine time, U with set-up 3 / unload 2.
- **WS glass+CNC** (glassstudio.js, CNC files): glass work 10 (bench shaping 0.5 h -> 10), annealer 12 h U; CNC 10-30 U.
- **WS welding** (welding.js): `WELD_BEAD_GAME_HOURS` 0.75 -> 2/60 (one joint 2 min); a small frame 60.
- **Driving** (quarry.js, earthworks.js): strip 20 and truck load 3 already in; crushing and screening 60 -> 20 (or U); excavator dig cycle unchanged.

## Open

- Not checked live: see GEMINI.md status for the live checks done.
