Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 8; main merged at 74fc071)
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
  walls/rails/below roof, hook above floor, lift sequence. test:affected 30/30 files on e98329a (00e0dc4 rerun: see log).
- Live: 60 s with build+job flags, all 3 still, 0 page errors. The wrong-building lift was found live (fixed).

## Next (waiting on the coordinator's pick; asked 2026-12-15 ~20:55)
1. GM-2-5AX casting by forklift: machines.js wsHeavyForJob (~339) only for north floors >= 2; extend to north
   floor 1 (forkliftSupplyDelivery -> forkliftNorthBuildingPlan floor-1 path, P/D A1); fail-first test; live run.
2. Item 2 (measure first; world-integrity numbers: crane rail 0.098-0.103, yard slab +3 cm, floors 0.12): walk
   surfaces outside indoorTrip (Workshop floor1/plinth ~503, hangar ~1208, wing ~1091), hangar item 22 cm at
   (59.5,-22), floor markings 13 cm, dock line, lift surface. Clip scan: git show origin/fix/world-integrity:
   scripts/soak/clip-scan.cjs (needs its boot.cjs). addWalkSurface is still only on fix/world-integrity.
3. Old-save load check (downWait parts from before 8d98ff8 in unstoredItems; no migration yet).

## Open findings
- A 10 t lift has never been seen live in the high bay (no job uses it); only the unit test drives it.
- 'taurus' plan title still says "on the Taurus" (cnc.js plan; the north override renames the machine only).
- MAIN BUG (not my files): storehouse.js:469 GLB roof in cutawayRoofMeshes -> basements.js opacity TypeError.

## Commands
npm ci; node --test tests/workshop-cranes.test.js; npm run test:affected; npm run build:site
live: KELO_ROOT=$PWD/_site node <qa>/cranes-r8-2026-12-15/cranes.cjs <outdir>  (pauses free will; says so)
