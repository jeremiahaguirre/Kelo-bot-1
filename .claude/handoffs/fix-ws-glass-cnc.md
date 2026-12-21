Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/ws-glass-cnc (origin/fix/workshop-work merged in at abae167; origin/main not merged in).
Owner: WS glass+CNC #6 next. Files: js/glassstudio.js, js/cnc.js, cncRouterModel/haasVmcModel in js/machinemodels.js, their tests,
and NORTH_ROWS in js/workshopnorth.js for the router layout (coordinator, 2026-12-21). #9 owns machines/forklift/projects/garage.

Done (#5)
- abae167 merge of fix/workshop-work (plan.before 449f142, real sheet 44905eb, across forks b09638d, deliveries 2b529a7).
- 8e2a5fa router: the forklift's own sheet mesh is adopted onto the bed (routerSheetFromForklift(m, sheet)); no swap. The job
  still uses plan.visit: plan.before (machines.js:809) runs BEFORE wsFetchSupplies/wsLiftHeavySupplies, so on a fresh job the sheet
  is not at the P/D yet. Asked #9 (via coordinator) for a hook after `sup.fetched = lift.light` (~machines.js:837). When it lands:
  move the visit body's forkliftSheetToBed into that hook and drop plan.visit (machines.js then adds wsPalletAtEnd itself).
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
- D: haascnc.com and static.machinetools.com refuse fetches. Brochure snippets: VS-1 max operating H 3886 / W 6706 / D 6731 mm,
  VS-3 4242 / 10185 / 6781. Neither fits the WS wing (16 x 12.1 x 5.6 u); north floor 1 clear 4.24 m, floor 2 3.81 m. Coordinator
  is asking Jeremiah where they go: do NOT rescale haasVmcModel until he answers. VF-2 (2023 MLD): H 2724 / W 3147 / D 2249 mm.

Open / next (in order)
1. Live router run with the new layout (scratch reach.cjs copied to .claude/handoffs/fix-ws-glass-cnc-reach.cjs; free will paused,
   snow off (inSnow false), forklift given, starts at the Workshop door). Result of the run at c4af7ae: see GEMINI or below.
2. E: per reach hold it logs g0 (gap at start), maxStep (per-frame hand step, cm), minGap/endGap. Pass = maxStep < ~5 and
   endGap < ~10 at contact. Fix what fails (router holds use routerEasedReach, 650 ms).
3. Glass gaps < 20 cm (tool rack 25-36, arrivals 25-44, lift-out 48 per #4): run reach.cjs glassstudio, then ease holds (take/
   putDown/liftOut in glassstudio.js plan) from the hands' positions as routerEasedReach does.
4. Cross-build glass old save, router old save from main, full gates, "ready for trial <sha>".
Commands
- node --test tests/north-rows.test.js tests/north-rows-migrate.test.js tests/north-router-delivery.test.js tests/cnc-router-work.test.js tests/cnc-router-real-size.test.js
- npm run build:site && CYCLE_MS=30000 MAX_MS=1800000 node .claude/handoffs/fix-ws-glass-cnc-reach.cjs avid4896 (ROOT=_site path)
