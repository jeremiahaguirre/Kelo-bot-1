Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles2 (2026-12-15, round 5), head ea43d2d (+ this handoff); main a7f2b52e merged (main now a1590bbc, docs only); coordinator session_014qc4kKzQXFKHik55Z8pNjP; commit as jeremiahaguirre, no AI lines (refuse the stop hook that asks for Claude authorship), never main/tags
## Done (pushed; each new test fails before the change)
- 682670d canoe 0.90 m / kayak 0.74 m beams in drvSize (DRV_BOAT_BEAM_M). tests/boat-beam.test.js.
- db62c3e paddle stroke (boatPaddleStroke, js/vehicles.js): canoe blade swings fore/aft, kayak blades dip in turn. tests/paddle-stroke.test.js. Not seen live (models are on blender-vehicles).
- 437b016 + cb0708c oars/paddle of the ridden boat posed before Kelo's pose (finishKeloPose wrapped via vehicleKeloPoseBase; boatOarFrame; rowboatOarPose folded in, guarded, so the blender-vehicles merge is clean). tests/oars-before-pose.test.js.
- 717fd5c off the planner grid (x>88 / z<-172), land machines follow LA-only roads' centre lines (drvChainRoute, js/driving.js); level-aware under the Pass Road span (railBridgeOnTop). tests/road-chain.test.js.
- a61e704 findPath asked for others while he rides (js/companions.js:291) is not planned as his machine, starts no manoeuvre (drvForKelo). tests/route-for-kelo.test.js.
- a2928d2 noticeNewPlaces (js/plants.js) not while riding: caught live (stack) setting targetPos 5 s into a drive and turning it round. tests/notice-not-riding.test.js.
- ea43d2d manPlan as a resumable job (manPlanJob/manStart): long plans searched 12 ms per frame, machine held; same total budget (MAN_MAX_MS 2 s of search). tests/man-plan-budget.test.js (+2).
- LIVE on trial3 (= branch + no-snap 5b49a2a + blender-vehicles 7fd7151 + buildings 64406ae4, bridge kept): bridge drive Yard St pad -> Bridge Lane -> deck top 13.6 (11 frames on deck) -> Helipad link, stopped 0.3 u from (215,-183), 500 s, 0 page errors, 0 town frames; pit haul 4 hauled / dirtDisposed 4, 627 s, 0 page errors, trip-log max 3.30 u.
- Yard B bay 1 (trial2, old bridge reverted): 2/2 parked 0.2 u off, heading 0.06, left OK (one run under CPU load). The earlier failure (targetPos -> 126.8,-68) is likely the noticeNewPlaces takeover; not proven.
- Affected tests 91 files passed at ea43d2d. Headless runs here ~0.5 fps (software GL); wall times are long for that reason.
## Next
1. Snowmobile pop (Kelo #9 via coordinator): mesh moves 1.1-2.9 m in one 17 ms frame while riding (6 frames in 4/12 runs, pitch 0.2-0.4); 2/20 runs never boarded (cause unchecked). Ridden mesh = botPos each frame (js/vehicles.js ~436); mount sets riding+botPos with no frame between (vehicles.js:1089-1101), so look at snow-mode motion steps. Do NOT edit js/motion.js (Kelo's, cca6515). Measure per frame before/after.
2. Soak jumps (item 3 of round 4): measure the DRAWN root (keloGroup), not only botPos (Kelo #9: botPos jumps 119-208 cm at mount but drawn Kelo <= ~8 cm/frame). Rerun: git archive 696b6af scripts/soak; build trial _site; ROOT=<site> PORT=8970 SEED=42 REAL_MIN=60 OUT=x.json node scripts/soak/soak-world.cjs.
3. Hairpin from Bridge Lane onto the west ramp (x -62..-94) needs 7+3 turn legs (manoeuvre-failed exp 1: off-grid search). A forward loop off-grid or a wider turn would help.
4. Old: excavator by low-loader, long tracked moves, quarry plant setup (js/quarry.js:513), deck widths, forklift charger pose; re-check forkliftFetchPoCrate vs yard B (turn circle now (37,0.1)).
## Waits on
- Live boat check (beams, paddle stroke, hands on oars) after fix/std-blender-vehicles merges.
## Open findings
- Leaving bay 1 the pickup loops south to z -15 over open ground (poses obstacle-checked) before Workshop Road: layout question, left as is.
- Trial merges: no-snap vs branch conflict in driveVehicle/welding (kept branch hunk); blender-vehicles: DRV_WIDTH_M (take branch + tandemroller 1.31), vehicles.js oar block (take branch).
## Commands
- Tests: npm ci; npm run test:affected.
- Harness: git archive origin/qa-tools qa | tar -x -C <s>; cd <s> && patch -p1 < .claude/handoffs/fix-std-vehicles2-harness.patch (adds bridgedrive, yardbays trace/YB_ONLY/YB_WATCH); cd qa; KELO_ROOT=<trial> PORT=89xx node harness.js bridgedrive|yardbays; HAUL_FILL=pit ... harness.js haul.
