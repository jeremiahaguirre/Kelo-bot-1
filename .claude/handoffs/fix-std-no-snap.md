# Handoff: fix/std-no-snap
Follow GEMINI.md section 3 Blender rules (main ab734aa). Follow GEMINI.md 4.3/4.5 (affected tests while working, full gates once at merge).

## Done (head da23d0e, main merged at 93873dc)
- waitForArrival returns true only on real arrival (js/postoffice.js arrivalNear/arrivedAt). keloAtVehicle / keloWalkUpTo / keloGoTo / keloCantReach
  and keloWalkTo (progress-based walks and drives, no fixed 60/90 s cut) in js/vehicles.js. driveVehicle mounts only from the door, returns false
  when it can't reach the vehicle or stops > DRIVE_ARRIVE_TOLERANCE (4 u) short.
- Per-site fixes: trips (board/load/unload/tripStop, lake wade-ashore), assembly plane (tail holds PLANE_HOLDS: bay 1's 6.5 u tail spot is behind the wall),
  earthworks, blasting, workshopnorth (wnBoard, scenic flight loop), welding, shopmaker seat, farmGo (goal-based), goBoating + boatRowAshore + keloBoatAfterLoad,
  interiors wait wrapper, materials straightenAtBench, roadworks ('unreachable' -> 5 min agendaWait; materials used only after laying), 43 driveVehicle callers.
- wadeIntoLake clears isPracticing only if nothing set it since its claim (keloPracticeClaim count).
- Dev guard: keloJumpGuard (localStorage kelo-jump-guard=1) logs on-foot moves > 2 u/frame to keloJumpLog.
- Excavator fuel commit reverted (ae97c06); real fuel lives on fix/fuel-real.
- tests/no-snap.test.js 17 tests (each fix's test fails before it). npm test 799/799 at da23d0e.

## Live proofs done
- mountrepro: main 18.16 u snap; fix 0 u, not riding. LA trip check (guard on): 0 walking jumps > 2 u, max 1.4 u. Home traps 31+40 min: 0 jumps > 5 u.
- Main-made save (75d17b0) loads on da23d0e with progress (0 errors).

## Waits on / overlaps
- Round-3 review waits on vehicles2's pit-approach fix: harness haul/vehicle fail because drives to the pit stop 8-13 u short (main counted them done).
- Harness fix is on qa-tools 1da903e (machines at the job; wait until free). The haul/vehicle runs overlap vehicles2's pit runs: run once on the driving machine.

## Next
1. git fetch origin main && git merge origin/main; npm run test:affected; node --check the changed js files.
2. After vehicles2's pit fix: rerun harness haul + vehicle (qa-tools), expect hauled > 0 / disposed true.

## Open findings
- 118.75 u home jump not reproduced; likely the old mount snap after a long walk timed out near (126,-68) (that walk now continues). Unproven.
- Not changed (Jeremiah to decide): unboard steps up to ~3.7 u (mixer), interior door exits, wind.js balloon crash, dock-to-boat gap.
- Fuel rates: see fix/fuel-real.
