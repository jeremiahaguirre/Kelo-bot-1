Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles2 (2026-12-15, round 3) — head e7b04984 + this note; main a14a6860 merged (aacded61)
Coordinator: session_014qc4kKzQXFKHik55Z8pNjP. Commit as jeremiahaguirre, no AI lines, never main/tags.

## Done (pushed)
- 17dd7c40 build fix: postoffice.js arrivedAt -> keloArrivedAt (clashed with main's landscape.js arrivedAt). Dup-name grep empty.
- 0cee2271 + 6a84669d haul hold: haulDirtRunning (vehicles.js) is read by keloIsFree, the busy watchdog's realJob list and
  directKeloToActivity (agent.js). Cause found: the watchdog cleared the dig's isPracticing after 45 s of loading/riding,
  then a free-time pick sent him to NetNode. tests/haul-hold.test.js fails on main too (same takeover there, unit test only).
- e7b04984 haul: a lake-fill drive that stops short returns 0 (it credited 4 loads with the dirt still in the truck).
- 33bbb1e0 walkTo (landscape.js) arrives only at its own spot (was arrivedAt(state.targetPos), i.e. compared with itself).
- ae6c4a71 tests/board-near.test.js: boards only from beside the vehicle (already fixed here by 59061956; fails on main).
- 527e9971 DRV_WIDTH_M.boat = 1.52 (V1260 beam; drvSize caches the first measure). drvSize/parkBody already measure in
  the vehicle's own frame (mesh rotated to 0 before Box3).
- fc066057 forklift: forkliftFetchPoCrate (forklift.js) fetches a crate from SITE.poCratePad from the yard side only
  (via the turning circle, forks west over the pallet, tripReverse straight back, to hangar parking bay 1); a carry that
  stops short keeps v.flCrate. tests/po-crate-forklift.test.js (4). Uses the pad only if present (buildings branch).
- qa-tools 1d8f137d harness: haul machines stay at the setup spots (pile.x-4.2 put the excavator over the hole: walk 'no
  way through', haul 0); prints loads, per-frame jump, titles with flags, last refused walk; new 'crate' scenario.
- GEMINI.md status 4f295e24. test:affected 80 files passed at e7b04984.

## Live (local trials in scratchpad, not pushed)
- trial = vehicles2 + no-snap 5b49a2a + blender-vehicles 12cf366f + b1f4261 + 58fb502. trial2 = trial + fix/std-blender-buildings 3df0c6e
  (conflicts: farmland.js kept main's numbers; sitedata/vehicles/LICENSES both sides).
- Crate (trial2): crate lifted and set down in the hangar at (33.7,-12.2), 394 s, 0 town frames, 0 page errors, max
  per-frame move 2.69 u at ~0.56 fps (not separated from speed: unverified as no-jump).
- Haul (trial, harness fixed): 4 loads loaded, then the 25% landfill branch: lake drive blocked ('The way is blocked'),
  dirtDisposed 0 (now returns 0 by e7b04984). 0 page errors. Truck drive to the pile stopped short 'no-room-to-turn' at
  (-13.6,-35.1) (truck parked at (-14.3,-30.5)); keloPathDetours shows biggestJump 14.2 u on that drive (travelled 3.7 of
  10.8): possible teleport, NOT traced. Kelo's own max per-frame move 3.34 u during 'Loading' (unboard/board?): not traced.
- Round 2 "vehicle disposed TRUE": the 'vehicle' scenario calls disposeItem('Excavator'); TRUE = he threw it away as
  told. The excavator leaving the list there is the test's purpose, not a vanished vehicle (read in qa/harness.js, not rerun).

## Next
1. Trace the 14.2 u jump on 'Driving the dump truck to the dirt pile' (keloPathDetours entry, kind 'trip'; driving.js /
   vehicles.js driveVehicle posed path) and the 'no-room-to-turn' stop; then rerun haul until it tips at the pit
   (force the pit: Math.random stub or startLandFill=undefined in the harness evaluate). Need: loads tipped, dirtDisposed.
2. Yard (Jeremiah chose option B: 6 u aisle z -2.9..3.1, 2 bays in the south strip to x 35.5; buildings machine
   session_014qc4kGTnSFgXt8VWJUthuS builds it). After it lands: one check a pickup enters, parks in each bay and leaves
   (turn r 5.98 loop / 5.09 3-point). Re-check forkliftFetchPoCrate's aisle/turn numbers against the new layout.
3. Old items: excavator by low-loader, long tracked moves, quarry plant setup, deck widths, forklift charger pose.

## Commands
- Harness: git archive origin/qa-tools qa | tar -x -C <scratch>; cd <scratch>/qa;
  KELO_ROOT=<trial> PORT=8931 timeout 3400 node harness.js haul   (crate: same with 'crate', trial2)
- Tests: npm run test:affected; node --test tests/haul-hold.test.js tests/po-crate-forklift.test.js
