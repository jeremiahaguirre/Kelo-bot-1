Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 8; main merged at 63decd9 = main 37724074)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs -> qa-results-workshop (round 8: qa/workshop-audit/cranes-r8-2026-12-15, README has the numbers; 6bb298a).

## Done this round (cranes; Jeremiah: "controls, only move when Kelo is using them", "slide bars past the walls")
- e98329a js/workshopbuilding.js (rig after wsFrameTick): WS_CRANE_SPEED (40/20/8 m/min), wsCraneRigs, wsCraneRig,
  wsCraneClamp/Apply/PoseAt/SafeDrop, wsCraneMove (refused unless rig.operator), wsCraneRemoteMesh/Holder,
  wsCraneTakeRemote/ReturnRemote (setCarriedObject hand-off, no pose files), wsCraneLift (walk, take, hook, carry,
  set down, park, return, walk back). 10 t: runways along z at x -7.45/-4.35, z -7.1..2.05 (stair landing z 2.2),
  hung from deck 3; lim b -6.5..1.45, t +-1.05, d 0.6..11.46; holder on deck column (-3.93, 4.6), stand (-4.6, 4.6).
  Hangar 20 t: girders 0.4 high (were 0.55: clipped trusses at H.h-0.55), lights H.h-0.82 -> -0.57. Big hangar 20 t
  (js/workshopnorth.js): girders 0.48, wnShed lights o.h-0.95 -> -0.67 (all sheds), beacons hung under girders.
- 00e0dc4: the `taurus` key is the Haas GM-2-5AX in the NORTH building (step 3 was already done, workshopnorth.js
  :873/:929, P/D A1): its job has no crane step and moves no crane. The Workshop high bay has no floor-1 machine now,
  so no job uses any crane; all three stay parked.
- Tests: tests/workshop-cranes.test.js 4/4 (old code 0/3): real three.js bundle sandbox (loadReal) measuring the
  built buildings: still under build/job/maker flags, moves refused without remote, 24 end-stop corners inside
  walls/rails/below roof, hook above floor, lift sequence. test:affected 30/30 files on e98329a and 00e0dc4.
- Live: 60 s with build+job flags, all 3 still, 0 page errors. The wrong-building lift was found live (fixed).
- 2a36395 js/machines.js wsHeavyForJob: heavy stock for EVERY north-building machine (floor 1 too) goes by the
  forklift to its P/D (.upstairs now counts what waits at a north machine); the GM-2-5AX casting -> P/D A1.
  tests/north-heavy-stock.test.js 5/5 (new test 5 fails on the old code: 4/5).

## Round 9 (2026-12-15)
- Live proof of 2a36395 (qa-results-workshop c4d3920, casting-r9): AS/RS fetch -> bay 1 -> forklift -> P/D A1 -> job running.
  0 forklift hits (56 drawn poses, recheck.cjs on a fresh load), 0 page errors. Headless: max 2.71 u between drawn poses.
- 593db29 forklift.js flWaitingPallet/flStagePallet: the pallet is drawn in bay 1 when he loads it, and the forklift
  lifts that same pallet (tests/forklift-supply-pallet.test.js, 0/1 before). Not yet re-run live.
- 4a3b41c machines.js wsMigrateDownWait: old downWait entries (no .kept) -> kept + upstairs, off unstoredItems;
  a stale entry whose part is shelved/gone is dropped (tests/north-heavy-oldsave.test.js, failed before).
  downWait never reached main (only branch builds ce69547..8d98ff8 can have it).
- Clamping gap measured (probe.cjs): face x 36.63, casting spot x 33.87, table top 0.78 u; forks can't reach.
  Proposed to the coordinator: pillar jib crane on column (-7.2, 16) local, arm ~y 6.2, reach 5.1 m. Awaiting reply.
## Next
1. LIVE PROOF of 2a36395 (not run): a GM-2-5AX job with the casting owned and shelved: he fetches it, sets it on
   the pallet in hangar parking bay 1, the forklift takes it to P/D A1 (forkliftNorthBuildingPlan floor-1 path),
   then the job runs. Measure forklift hits (0), page errors (0); shots to qa-results-workshop. Start from
   <qa>/cranes-r8-2026-12-15/cranes.cjs (pause free will; give the casting via state.belongings + a Storehouse copy).
   Open: the casting goes from the P/D onto the GM-2-5AX table in the 'Clamping' step with no forklift/hoist leg.
2. Item 2 (measure first; world-integrity numbers: crane rail 0.098-0.103, yard slab +3 cm, floors 0.12): walk
   surfaces outside indoorTrip (Workshop floor1/plinth ~503, hangar ~1208, wing ~1091), hangar item 22 cm at
   (59.5,-22), floor markings 13 cm, dock line, lift surface. Clip scan: git show origin/fix/world-integrity:
   scripts/soak/clip-scan.cjs (needs its boot.cjs). addWalkSurface is still only on fix/world-integrity.
3. Old-save load check (downWait parts from before 8d98ff8 in unstoredItems; no migration yet).
## Open: a 10 t lift is unseen live (no job uses it; unit test only). Storehouse roof TypeError: fixed on main 37724074 (not rechecked here).
## Commands
npm ci; node --test tests/workshop-cranes.test.js; npm run test:affected; npm run build:site
live: KELO_ROOT=$PWD/_site node <qa>/cranes-r8-2026-12-15/cranes.cjs <outdir>  (pauses free will; says so)
