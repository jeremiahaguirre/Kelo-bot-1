Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 5; main 37a38b15 merged at a5fc2cf)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs -> qa-results-workshop 51b790c, qa/workshop-audit/north-r5-2026-12-15 (README has all numbers).

## Done this round
- d80c6cc forklift planner speed (js/forklift.js, js/workshopnorth.js): exact clear-cell tiles (flCells/flTile/flHullOnCells;
  northFloorOn box/disk/deck, flPaved disk/box, Workshop floor cells), a tighter admissible A* estimate (grid distance + turns),
  shared turn sweeps, numeric state keys, flGroundHeight skips the house floor-board raycast outside its box. Routes
  byte-identical to the old planner (R1, R4, E2, E4 checked). Live planning per leg <= 1.83 s (R5 plan 264 s -> 1.7 s);
  as played with frames R5 26 s wall (SwiftShader frames ~1 s each, the planner yields every 2000 steps).
- 1d632d5 floor-4 east row starts 1.7 u further from the south wall (NORTH_ROWS inset): E1 was unreachable (no room to turn).
  All 9 floor-4 P/D plan there and back (test).
- 41713f5 + c5a7266 heavy stock for floor-4 jobs by forklift (js/machines.js wsHeavySupply/wsHeavyForJob/wsLiftHeavySupplies,
  workshopState().upstairs; js/forklift.js forkliftSupplyDelivery): set on the pallet in hangar bay 1, up the 20 t lift to the
  machine's P/D; job returns 'waiting' (kept queued) until it is up. Live: router job, try 1 waited (forklift unknown), try 2
  plywood to R5 then "An Avid-routed plywood sign" ok, 1250 floor-4 samples, 0 hits, 0 page errors.
- Tests: north-forklift-lift 7/7 (quick tests match full samples, fail when broken), north-heavy-stock 4/4; test:affected 14/14 files.

## Next
1. Finished heavy parts taken down by forklift (floor-4 P/D -> hangar bay 1): not done; needs a reverse of forkliftNorthUpperPlan.
2. GEMINI.md/.claude/tasks.md paperwork kept short.
## Waits on
- Apron walk-surface live check after fix/world-integrity merges (addWalkSurface); workshopnorth.js ~78 conflict expected.
## Open findings
- Done line reads "The plywood sheet stock are at P/D R5" (doneSay plural for any load): wording.
- A retry's bay-1 line assumes the stock waited in the hangar (true: set down there when the run could not go).
- Floor-1 outdoor legs: 0.04-0.12 u height steps at the south-door sill and Workshop entry (existing slab rule).
- Lift drive type, car sizes, deck FL3: assumptions. Floor-4 screenshots are at night (dark).
## Commands
npm ci; npm run test:affected; npm run build:site
live: KELO_ROOT=$PWD/_site node <qa>/north-r5-2026-12-15/{flplan5.js "R5,E1" noframes,routerlift.js,groundcheck.js}
