Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 6; main 56f63ad merged at 86d6235)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs -> qa-results-workshop, qa/workshop-audit/north-r6-2026-12-15 (README has the numbers).

## Done this round
- ce69547 + 4106121 heavy finished parts down by forklift (js/forklift.js forkliftNorthDownPlan, forkliftNorthPartDown;
  js/machines.js wsHeavyMade, wsHeavyPD, wsBringHeavyDown, runMachineJob): a floor-4 job on heavy stock ends with
  "too heavy for the stair: onto the pallet at P/D <key>"; the forklift goes charger -> lift -> floor 4 -> picks the pallet
  -> lift down -> hangar parking bay 1 (lower) -> charger. A part that can't go waits (workshopState().downWait) and goes
  with the next part from that P/D. Full 12-leg plan R5 -> bay 1 plans in the sandbox (55 s) on merged code.
- Same commits: flAre(what): forklift lines say is/are by load ("The plywood sheet stock is at P/D R5").
- 58e7ecb (world-integrity's notes): dock aisle edge lines clamped 0.2 inside the wall; lift car addWalkSurface
  (guarded; inert until fix/world-integrity merges addWalkSurface; unverified).
- Tests: north-heavy-down 4/4 (0/4 without the change). test:affected after the main merge: 88/88 files.

## Live
- Try 1 (pre-merge build): router job ran to the end, "onto the pallet at P/D R5" said, forklift down-run started;
  script cap cut it while planning. Try 3 (merged build): main bug, see below. Try 4: result in README (or not done).

## Open findings
- MAIN BUG (not my files, reported): js/storehouse.js:469 pushes a GLB roof Group into cutawayRoofMeshes;
  js/basements.js:1166/1267 set r.material.opacity -> TypeError at the end of every Storehouse fetch; jobs never start.
- world-integrity: Workshop floor1/plinth (workshopbuilding.js ~503-505), hangar floor (~1208), garage-wing floor
  (~1091) are not walk surfaces (groundDrawnAt 0.05 vs top 0.17); only matters if he walks there outside indoorTrip
  (not checked). Hangar blue item at (59.5,-22) 22 cm above drawn ground; floor markings 13 cm. Not done.
- Unattended cycles on floor 4 (SLS, PolyJet): their parts are collected in wsCollectCycle, not sent down. Not done.
- Floor-1 outdoor legs: 0.04-0.12 u steps at the south-door sill and Workshop entry (existing slab rule).
- Lift drive type, car sizes, deck FL3: assumptions.
## Commands
npm ci; node scripts/affected-tests.mjs 0a3ad09; npm run build:site
live: KELO_ROOT=$PWD/_site node <qa>/north-r6-2026-12-15/routerdown.js <outdir>  (~60 min SwiftShader)
