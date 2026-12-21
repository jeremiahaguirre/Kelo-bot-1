Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles3 (2026-12-21, Driving #10 -> #11)
Branch fix/std-vehicles3 from fix/std-vehicles2 180aa157 (main 8da9e65c merged there as 1c80f59f). Head: see git log. Commit as jeremiahaguirre, no AI lines, never main/tags. fix/std-vehicles2 is frozen (coordinator trials 68215cc7/180aa157): push nothing there.
Coordinator's list (2026-12-21 08:08): a) e-scooter waypoint teleport, b) seat-to-door snaps, c) 94 s pickup stuck by yard B bay 1, d) low-loader transport for tracked machines. Report per item, <= 10 lines, to the coordinator session_014qc4kKzQXFKHik55Z8pNjP.
## Done
- a) Covered already: js/vehicles.js:1328 driveVehicleRun mounts only if keloWalkUpTo (:1144) -> keloAtVehicle (:1135, position only); test tests/board-near.test.js:48 (180aa157), fails with main's vehicles.js. (126.8,-68) is at Valley Station (laStop x 116, z -68), likely its entrance: by reading only.
- b) 66298b79: vehClimbIn/vehClimbOut (js/vehicles.js, next to vehWaitClimb) used in farmBoard/farmUnboard (farm.js; farmUnboard is now async and every caller awaits it), farmGateBoard (farmland.js), the excavator ditch digging (earthworks.js drain), the low-loader reverse and battery crawl-up (lowloader.js), goBoating's dock (the boat is rowed and turned into its bay over a keloTween, then he climbs onto the dock). tests/climb-everywhere 2/2 (0/2 before; boat 3.32 u in a frame before). farm.js/farmland.js guard with typeof (farm-gate test loads farm without vehicles.js; an unguarded throw left its walker interval running = a hung test). Affected 167 files passed.
## Next
1. Report b) to the coordinator (not sent yet; Driving #10 stopped at its handoff).
2. c) Soak6 (SEED 42, 30 min, old code): vehicle-stuck 94 s, pickup practice run 1, at (27.9,-1.8) -> (21.7,-5.3) (bay 1 (24.2,-4.6) area), drv log: forward-leg, manoeuvre 328/565, reverse, forward, manoeuvre-done, goal-moved, route, turn-done. Start: practiseSkill home drive (js/skills.js:158, driveVehicle(v, home)) with posed=false; reproduce with a placed pickup driving to (21.7,-5.3) from (27.9,-1.8) (probe .claude/handoffs/fix-std-vehicles2-park-repro.cjs).
3. d) Low-loader transport (Jeremiah's standing rule): no transport layer exists. llRecoverRun (js/lowloader.js:526) does rig -> load (ramps, winch or crawl) -> tie (llTieDown) -> haul -> unload, but is tied to v.broken / maint* (maintTowLater, maintTowSpot) and llResumeLoads. Plan: factor its core into lowloaderTransport(v, to, job) with a save record of its own (not v.broken: readyToOperate treats broken as unusable), "machine climbs the ramps under Kelo's control" = the crawl path (he rides it up, vehClimbIn now there), then route driveVehicle for tracked kinds (DRV_TRACKED, js/driving.js) over a site-to-site distance to it. Callers to switch: quarry strip (js/quarry.js:495), earthworks/roadworks excavator moves. Quarry 'setup' (quarry.js:513) needs the crusher (assets/models/vehicles/crusher.glb) hauled + tracked into place; no screen-plant GLB exists (blender-model owner). Tests + a live haul.
4. Other snaps not in the coordinator's list: assembly.js:1702 (airplane; workshop owner), trips.js:987 tripExitVehicle (sync, many callers).
## Open findings
- Rowboat/pickup vehicle-set-jump (soak5): 0 in soak6; cause not found.
- Soak sim-stuck check lacks the indoorTrip exclusion (world-integrity's scripts/soak/world-page.js): NetNode visits show as kelo-stuck-sim.
- No live run of b) yet (unit tests only).
## Commands
- npm ci; npm run test:affected; full: npm test (1550/1550, 8 skipped on fix/std-vehicles2 9d64c0c0), build:site, build:web, npm run smoke.
- Soak: see .claude/handoffs/fix-std-vehicles2.md Commands (diag patch + per-frame ring logging was added by hand in round 10: W.ring in world-page.js frameHook).
- Old save: two builds on one port with boot.cjs localStorageInit (round 10 script: main build, play 45 s, save, load in branch; 0 errors).
