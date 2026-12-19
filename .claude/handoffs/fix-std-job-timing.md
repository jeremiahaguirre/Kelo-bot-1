Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Job timing and movement • 2026-12-18
Branch fix/std-job-timing. Code b19c728d based on main 602bec74. Last checked main b6c7b982. No merge or release approval.
Jeremiah specified in-game minutes plus travel and setup. Each game minute takes 30 real seconds at the default rate.
## Done
- 3dbaa23f timed work across turning, assembly, farming, mining, plants and quarry operations. Long stationary jobs retain their lock.
- 3dbaa23f Chromium measured 150.05 real seconds of wood turning and 155.10 at the station. Autonomous choices paused, supplies stubbed, rendering suppressed, travel bypassed and zero page errors.
- ce610271 and 891fbe20 timed garage work by phase and oil handling by capacity. Battery 5, tires 20, engine 115 and stripping topsoil 20 are design estimates in game minutes.
- de399854 fixed early credit after failed trips, including hens, veterinary care, packing, construction, headwalls and quarry fallback travel. Grain sold from the bins queues for delivery. Blocked grain transport retains cargo.
- de399854 saves completed work intervals for milling, drying, construction, plant batches and quarry production. Assembly can resume within a step. Tests exercise game save/load on the mill and interruptions on other jobs.
- de399854 reused targeted arrival and haul ownership checks from fix/std-vehicles2 06a89dfa. The movement probe passed 5/5. Three prevented mounts each retained four loads and credited zero fill. Door boarding measured 1.90 units.
- de399854 fixed the path around the crop. Both endpoints were outside the field, so ordinary navigation sent working vehicles around it. A preliminary run took 46.05 minutes. Ordinary traffic still avoids crops.
- Final de399854 passed syntax and diff checks, 26/26 focused tests and all 117 affected files selected from 141. Site 6393234d4affd8e2 built 356 files. Chromium reported 103 real models, 0 page errors and 0 local HTTP errors.
- f01a020d guards plant service, all pour points and garage travel. Interrupted service keeps completed minutes at the plant and completed phases in the hall. Walking and truck deliveries leave later parcels for another trip.
- f01a020d estimates work in game minutes for silo filters 10, mixer paddles and liners 45, baghouse bags 30 and burner service 20. Travel is separate.
- f01a020d passed syntax and diff checks, 39/39 focused tests, 117/117 selected files and site build 881040540867d6b5. Chromium loaded 103 models with zero page errors and zero local 4xx. All 13 new tests also passed against the built bundle with mocked travel and waits, rendering paused. Autonomous routes remain unverified.
- 3b1c6480 checks travel and work points for groundwork, planting, firewood, research and runway lighting. Asphalt retries check previous heater fuel and reheat a cooled tank. The 50 L test pauses until another 15 L arrives, then bills 65 L exactly once.
- 3b1c6480 uses estimated game minutes plus travel and setup. Per six units, gravel takes 30, paving 15 and road removal 12. Hill or hollow 30, flattening 20, planting 3, research 5, watering 0.5 and feeding 1. Existing firewood timing stays at 2 and 2.5 per load for felling and splitting respectively.
- 3b1c6480 passed syntax, diff, 108/108 focused checks, 5/5 movement replays and 118/118 affected files of 142. Build f51ac466f7c8a2b1 loaded 103 real models, 0 page errors and 0 local 4xx. Built Chromium ran 58/58 controlled cases with simulated travel and waits, 0 page errors after restoring the timer between cases.
- Separate controlled browser run from (-14,-22) built and paved (-11,-22) to (-5,-22). Real keloWalkStep at 60 Hz, 2940 walking frames, max step 0.08036, accelerated waits of 30 and 15 game minutes. Prerequisites, fetching and rendering bypassed. Unfinished hand road work restarts on retry.
- 7a6fcc82 preserves a dryer batch across interruptions and leaves later arrivals including 10 kg for another run. The propane check uses batch moisture. Mill stock excludes kitchen bags and loose flour. Later packing at the mill is estimated at 1 game minute per 10 kg sack.
- 7a6fcc82 passed syntax and diff checks, 113/113 focused tests, 5/5 movement replays and 119/119 affected test files of 142. Chromium build 76bdb416d99f11de loaded 103 models with zero page errors or local 4xx.
- Both sites dried 13 t in 60 game minutes and milled 400 kg in 600. Of 380 kg flour, 360 remained for sale and two 10 kg bags went home. Controlled test with seeded equipment, fuel, know-how and wet stock, 60 Hz movement, accelerated waits and rendering paused. No autonomous scheduling, loaded vehicle meshes or live sales.
- aa79402f rechecks complete farm and quarry lots before listing, pruning and sale, accounts for duplicate order lines and protects feed and stone reserves. Timings at NetNode are estimates of 15 game minutes for initial setup or 3 for updates, plus travel. Stale stock cannot trigger payment. Earlier double payments are not retroactively adjusted.
- aa79402f passed syntax and diff checks, 154 focused tests, 5 movement replays and 120 affected files of 143. Chromium build 6ef6f5014b66583b loaded 103 models with zero page errors or local 4xx. All 16 sales cases passed with controlled travel and timers. The rendered Sold button paid zero on depleted stock and 30 once on two clicks for a valid bag.
- b19c728d moved parking to the apron, separated hitch points, kept shed construction from relocating vehicles and added checked turns outside the valley grid. The ditch stays. Turn checks use the vehicle footprint. The lifted implement has no separate swept collision check.
- b19c728d keeps harvests with their carrier, blends moisture by weight and guards interrupted transfers and carrier capacity. Truck limit estimated from its 14 t visual fill scale.
- b19c728d ran the South field season step at both sites with tractor, plough and shed meshes. Each completed 25 passes, unhitched and parked. East/west work 29.81/29.81, turns and travel 18.86/19.18, setup 2 game minutes each.
- Controlled 60 Hz run, maximum movement step 0.1773. Seeded state and weather, accelerated pauses, manual step dispatch and mesh updates. Both dried 13 t in 60 and milled 400 kg in 600 game minutes.
- b19c728d passed syntax, diff, 162 focused tests, 5 movement replays and 120 affected test files out of 143. Site f5d78a6b2294c0bc loaded 103 models with zero page errors and zero local 4xx responses.
## Reproduce
- Run node --test tests/job*.test.js tests/firewood.test.js tests/orders.test.js tests/shopkeeping.test.js and npm run test:affected.
- Run npm run build:site before npm run smoke. The host needed temporary Chromium with a 240 s navigation limit.
- Serve the built site with python3 -m http.server 8966 --bind 127.0.0.1 --directory _site and run node .claude/handoffs/fix-std-job-timing.cjs in another terminal.
- From the checkout root run git show fix/std-movement-probe:.claude/handoffs/fix-std-movement-probe.cjs | node
## Next and limits
1. Review the changes with the driving owner at js/vehicles.js:969 and js/farm.js:105. Preserve the other branch's manoeuvres and vehicle models. Check fix/workshop-work and fix/std-workshop before integrating.
2. Check autonomous dispatch, wider machines, hitched tool clearance and interrupted returns at js/farm.js:737 and :781. Exercise live combine delivery at :901 and loose flour at :1316. Old saves lack a record of previously double-counted flour.
3. Obtain independent review. Follow the full gates and old-save check at trial. Jeremiah must approve merging. No trial or full suite run here.
- The exact historical trigger of the 78.490922-unit jump remains unknown. The driving owner's live full haul still depends on current vehicle geometry. Non-checkpointed small actions may restart after a reload.
