Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 4; main 37a38b15 merged at a5fc2cf)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to coordinator session_014qc4kKzQXFKHik55Z8pNjP.
Proofs -> qa-results-workshop, qa/workshop-audit/north-r4-2026-12-15 (126dae1c; README there has all numbers).

## Done this round
- Live NW stair (stairwalk.js, built _site): game's north visit, test-only floor-2 bench (no real machine on floors
  2-3), stair up + down, [true], 0 hits, 0 off-stair, feet <= 0.09 m off the tread top, 0 page errors.
- 3e1cbb0 north visit waited a straight-line time to reach the south door (gave up 36.9 u short): now waits while
  he keeps closing in (1 u / 15 s, max 5 min), wnWaitWhileWalking (js/workshopnorth.js).
- 844465b3 + 66f47124 forklift to upper-floor P/D by the 20 t lift: forkliftNorthUpperPlan (js/forklift.js), ride legs
  in forkliftRunPlan, floor height per leg in forkliftDrivePoses; northFloorObstacles/northFloorOn/
  northLiftCounterweight/wnCabTo (js/workshopnorth.js; machines by real footprint, sill between car and deck is
  floor). tests/north-forklift-lift.test.js 4/4. Live (flrun4.js) to R5: true, 12 legs, 153 s driving, 336 frames,
  2 flags = forks leaving the set-down pallet, ride 89 frames on the cab floor, pallet saved floor 4 at R5.
- Live floor-4 router job (routerjob.js): runMachineJob('avid4896') -> lift -> floor 4 -> "An Avid-routed plywood
  sign", 1041 floor-4 samples, 0 hits, 0 in the stair hole, 0 page errors (~37 min SwiftShader).
- e7b1d01f hangar apron + edge beam as walk surfaces (wsBuildApron, js/workshopbuilding.js; guarded typeof
  addWalkSurface, which is only on fix/world-integrity). tests/workshop-apron-walk.test.js 2/2, fails 2/2 without.
- npm run test:affected 21/21 files; build:site OK (54.1 MB); npm run smoke: 103 models, 0 page errors, 0 local 4xx.

## Next
1. Forklift planning speed upstairs: 264 s in SwiftShader (flplan4.js, R5 only; all 9 P/D timed out at 15 min).
   forkliftLeg A* (js/forklift.js ~564) on floor 4: try a coarser search or a cached route lift<->aisle. Measure.
2. Plan the other 8 floor-4 P/D (E1-E4, R1-R4) one at a time with flplan4.js (edit the key filter).
3. No game routine calls forkliftNorthBuildingDelivery yet: wire deliveries for floor-4 jobs (ask coordinator).
4. GEMINI.md / .claude/tasks.md paperwork kept short (status line updated in this commit).
## Waits on
- Apron walk-surface live check: after fix/world-integrity merges (addWalkSurface). Note: world-integrity also
  edits js/workshopnorth.js line ~78 (sheds' addWalkSurface): expect a small conflict there.
## Open findings
- One forklift try returned false with readyToOperate true before planning; cause not traced, did not repeat.
- Floor-1 outdoor legs: 0.04-0.12 u height steps at the south-door sill and Workshop entry (existing slab rule).
- js/basements.js:1151 has the same straight-line walk timeout (not this area; not changed).
- Lift drive type, car sizes, deck FL3: assumptions (marked in code). Stair look: only night screenshots.
## Commands
git fetch origin && git merge origin/main; npm ci; npm run test:affected; npm run build:site && npm run smoke
node --test tests/north-{forklift-lift,stair,rows,building-glb}.test.js tests/workshop-apron-walk.test.js
live: KELO_ROOT=$PWD/_site node <qa>/north-r4-2026-12-15/{stairwalk,flplan4,flrun4,routerjob}.js (lib.js one dir up)
