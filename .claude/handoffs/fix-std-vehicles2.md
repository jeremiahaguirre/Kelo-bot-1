Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles2 (2026-12-15, round 6), head c7fa60b (+ this handoff); main 64ac841 merged (767933e); coordinator session_014qc4kKzQXFKHik55Z8pNjP; commit as jeremiahaguirre, no AI lines, never main/tags
## Done (pushed; each new test fails before the change; affected 104 files passed at c7fa60b)
- 5fdec1e keloIsFree false while riding (busy watchdog counts riding as a real job): a whim/explore (keloExploreToDiscover -> directKeloToActivity) set targetPos mid-ride; snowmobile live 6/6 arrived after (before: 1/4 branch, 5/6 trial failed), max 0.19 m/frame. The snowmobile "pop" itself NOT reproduced in 16 live rides (max 0.22 m/frame). tests/free-not-riding.test.js.
- 482c651 one drive at a time (driveVehicle -> driveVehicleRun, vehDriveRunning): a second driveVehicle (practiseSkill, travelTo/runWorkshopVisit) mounted the machine at its parked spot mid-ride. Soak SEED 42 30 min on world-integrity 4f4ec86+main 7af6cdc6: before kelo-drawn-jump 4 (59/171/448/7.5 u), after 0 (drawn max 7.0 u). tests/one-drive-at-a-time.test.js.
- 17c00cf soak drawn-root (keloGroup) check: .claude/handoffs/fix-std-vehicles2-soak-drawn.patch (sent to world-integrity). Branch soak 20 min: motor vehicles in town 0, small vehicles off footpath 0.
- 6c72207 steering wheel turned before his pose (Kelo #11's diff as given); test in tests/oars-before-pose.test.js. Not re-measured live.
- 162e399 route chain drops duplicate/collinear points (drvChainSimplify). c7fa60b drvPassCorner (js/driving.js, from drvStep): a corner is ticked off when level with it or the next 8 u are clear (scene.js only did 0.45 u, or 2.2 u with the WHOLE next leg clear: 168-283 u along the bridge, never clear). Bridge drive live: before 7+3 turn legs at (-73,-94), then gave up at (-80.8,-92.8) after 162e399 alone; after c7fa60b 0 turn-starts, 0.5 u from (215,-183), 426 s, deck 13.6, 0 town frames, 0 page errors. tests/road-chain.test.js (+3).
- yardbays bay 1 on branch: 0.2 u off, heading 0.06, left OK, 0 page errors.
## Next (coordinator's order)
1. Parking stuck (coordinator: do NOT close on a theory): soak 'after' had vehicle-stuck 5 (pickup/dump truck at (35-45,0-5) heading to bays (24.2,-4.6)/(30.4,-7.9)); world-integrity saw a dump truck stuck at (36.3,-1.5). Either rerun SEED 42 with the soak's stuck rule scaled to WARP (world-page.js 'Stuck' block, 60 game s) and show 0, or find/fix the real cause with a test. Suspect: manoeuvre plan slices (ea43d2d, up to 2 s of search with the machine held) at headless fps.
2. Balloon exit (Kelo #11): he moves 34.8 m in one 17 ms frame getting out; driveVehicle returned undefined (check crashInWind/landing path and the dismount botPos = boardingSpot for air in driveVehicleRun).
3. steerWant jumps (reverse-leg sign flip / moving toggle) start the wheel at full speed in one frame (grip 0.8 -> 8.2 cm/frame): rate-limit rs.steer in vehicleRideFrame (js/vehicles.js ~720).
4. Kelo #10: boats end mid-lake and he steps into deep water ("Blub!"); must end at a shore/dock spot (vehicleDestination water branch js/vehicles.js ~929, boardingSpot ~966).
5. Kelo #10: first try at canoe/kayak/row-crop says "I can't get over to..." (keloCantReach js/vehicles.js ~1085 after keloWalkUpTo); tandem/row-crop "The way is blocked" (js/driving.js:356). Reproduce with Kelo's scripts/live-cabs.cjs (fix/std-blender-kelo) on this branch.
6. World-integrity #7: vehicles step a whole 15-21 cm curb in one frame (y from groundDrawnAt at the centre only: js/vehicles.js riding ~498, parked ~219, pitch ~676). Sample axles + climb-rate limit.
7. Old: excavator by low-loader, quarry plant setup (js/quarry.js:513), forkliftFetchPoCrate vs yard B.
## Waits on
- Rowboat oar/stroke block: do not change; the Kelo machine (#12, via coordinator) sends the exact diff (rower faces the stern).
- Live boat check (beams, paddle stroke) after fix/std-blender-vehicles merges. DRV_WIDTH_M tandemroller stays 2.0 until that branch (1.31).
## Open findings
- bridgedrive once returned false at s 0: in a later run an e-scooter walk held vehDriveRunning ~100 s (a real drive); the harness now waits for it. A drive that never resolves would block all drives: not seen, unproven either way.
- plants.js: keep changes to noticeNewPlaces only (the plant machine edits mixer/wear/hover). buildVehicleYard3D belongs to world-integrity (wheel stops): do not edit.
## Commands
- npm ci; npm run test:affected; npm run build:site.
- Harness: git archive origin/qa-tools qa | tar -x -C <s>; cd <s>; patch -p1 < .claude/handoffs/fix-std-vehicles2-harness.patch (bridgedrive with GIVEUP/HP hairpin trace and in-flight wait; yardbays YB_ONLY/YB_WATCH); cd qa; KELO_ROOT=<repo>/_site PORT=89xx node harness.js bridgedrive|yardbays.
- Soak: git archive 696b6af scripts/soak | tar -x -C <s>; patch -p1 < .claude/handoffs/fix-std-vehicles2-soak-drawn.patch; ROOT=<site> PORT=8960 SEED=42 REAL_MIN=30 OUT=x.json node scripts/soak/soak-world.cjs.
