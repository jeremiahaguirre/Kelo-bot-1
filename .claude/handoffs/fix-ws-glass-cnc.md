Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/ws-glass-cnc (origin/fix/workshop-work merged in at abae167; origin/main not merged in).
Owner: WS glass+CNC #6 next (head 1f3eca7 + this note). Files: js/glassstudio.js, js/cnc.js, cncRouterModel/haasVmcModel in js/machinemodels.js, their tests,
and NORTH_ROWS in js/workshopnorth.js for the router layout (coordinator, 2026-12-21). #9 owns machines/forklift/projects/garage.

Done (#5)
- abae167 merge of fix/workshop-work (plan.before 449f142, real sheet 44905eb, across forks b09638d, deliveries 2b529a7).
- 8e2a5fa + 1f3eca7 router: merged 408e0e3 (plan.afterLift, #9); the forklift loads the sheet in plan.afterLift (after the stock
  is up at the P/D, before the job's trip); plan.visit gone. The forklift's own sheet mesh is adopted onto the bed
  (routerSheetFromForklift(m, sheet)), no swap, size kept (test). afterLift NOT yet run live (first live proof is ours to do).
- 696bbee, 202ca04, c4af7ae layout (coordinator option b): floor 4 west row avid4896, avid60120, shopsaber, laguna with W = length
  (long side to the aisle), even gaps 2.01 u, tail 0.5 (1 u to the south wall), back 0.3 (sheet overhang at set-down). AltMill on
  floor 2 west (P/D R1). Keys now R1 AltMill(f2), R2 Laguna, R3 ShopSabre, R4 PRO60120, R5 PRO4896. routerBed.front = frame z side
  toward the P/D; squareSheet slides it in from that long side in 15 cm strokes, then the old end-datum push along x.
  northRowsMigrateSave (called in buildNorthBuilding3D, stamp state.workshop.northRows = 2): old-P/D pallets -> new P/D, downWait
  keys remapped. Avid PRO4896 travels = 48 x 96 in (spec.work). shopvisit floor 2 = AltMill.
  Tests: north-rows (1 u walk-round ends + back), north-rows-migrate, north-router-delivery (R1-R5 across: fails without back),
  north-forklift-lift (every upper P/D), shopvisit-areas, cnc-router-real-size.
- Full npm test at 696bbee: 1814: 1801 pass, 5 fail, 8 skip; 4 fixed since (202ca04). Left: #9's forklift-sheet-bed "plans each
  router P/D" pins {across:false} + floor 4; a scratch copy with across + pd.floor passes R1-R5 (reach 0.19-0.33 m). #9 to update.
- F: lift 0.4 m/s (workshopbuilding.js:118) is right, 31 s floor 1-4; the ~300 s = headless fps x TRIP_RIDE_FRAME_MS 70 ms.
- D: haascnc.com and static.machinetools.com refuse fetches. Brochure snippets (approx, not on a Haas sheet I could open): VS-1 max
  operating H 3886 / W 6706 / D 6731 mm, VS-3 4242 / 10185 / 6781. Official travels VS-1 100x50x50 in, VS-3 150x50x50 in.
  JEREMIAH'S DECISION (coordinator 21:15 and 21:20): both VS at real size on NORTH building floor 1; "make the ceiling high enough":
  you own NORTH_BUILDING floors (workshopbuilding.js:102) + lift (:118) for this. Raise floor 1 clear height so the VS-3 has >= 0.3 m
  over 4.242 m (today 4.24 m clear: 0.12 -> 7.2 top, 0.3 deck); raise floors 2-4 by the same. Everything on heights must follow
  (lift shaft/travel/cab stops, stair, forklift plans R1-R5, colliders, walk grids, camera, roof, exterior; north_building.glb is a
  Blender model: check it). Old saves: Kelo/items on upper floors moved up at load. Floor 1 footprint: REPORT what you would move
  (and where) to the coordinator BEFORE moving anything but the Haas. Remove them from WS_WING cleanly; a half-done Haas job from an
  old save resumes at the new spot or re-queues; DED->Haas (electronics #4) must route there: send the coordinator the new site
  key/function. Send the new floor heights to the coordinator as soon as fixed. Tests: floor heights, VS fit, #9 route tests,
  then live lift ride to floor 4 + a Haas job on floor 1. Car garage leaves Workshop floor 2 (#9, fix/garage-yard): not yours.

Open / next (in order)
1. Live at c4af7ae (visit path; free will paused, snow stubbed, forklift given, from the Workshop door): plywood up to P/D R5
   floor 4, forklift + his slide put the sheet on the PRO4896 bed, slid across (3 strokes) and squared (2), CAM, homed, cut left
   running alone, 0 page errors. Not proved: the collect (my script's wsCollectCycle call returned false: probe it), the unload,
   and the afterLift path (1f3eca7) live. Snow research still fired once despite the stub (other routine).
2. E, live holds (cm): slide-across g0 20-27, endGap 19-22; squaring endGap 15-19; CAM 13-42; forklift slide 17. All over the
   10 cm contact target -> real gaps to fix. Per-frame steps 16-35 cm were at ~6 fps headless (n ~12 per 1.8 s hold), so re-measure
   the step at a normal frame rate before calling it a fail.
2b. reach.cjs: per reach hold it logs g0 (gap at start), maxStep (per-frame hand step, cm), minGap/endGap. Pass = maxStep < ~5 and
   endGap < ~10 at contact. Fix what fails (router holds use routerEasedReach, 650 ms).
3. Glass gaps < 20 cm (tool rack 25-36, arrivals 25-44, lift-out 48 per #4): run reach.cjs glassstudio, then ease holds (take/
   putDown/liftOut in glassstudio.js plan) from the hands' positions as routerEasedReach does.
4. Cross-build glass old save, router old save from main, full gates, "ready for trial <sha>".
Commands
- node --test tests/north-rows.test.js tests/north-rows-migrate.test.js tests/north-router-delivery.test.js tests/cnc-router-work.test.js tests/cnc-router-real-size.test.js
- npm run build:site && CYCLE_MS=30000 MAX_MS=1800000 node .claude/handoffs/fix-ws-glass-cnc-reach.cjs avid4896 (ROOT=_site path)
