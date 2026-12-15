# Handoff: fix/std-workshop (2026-12-15)
Follow GEMINI.md section 3 Blender rules (all machines). No doubled work (GEMINI.md 4.5): exact-size model/footprint first, then behaviour, then ONE live proof.
Rules: branch fix/std-workshop only, never merge to main, author jeremiahaguirre <46036250+jeremiahaguirre@users.noreply.github.com>,
no AI attribution lines, no tags/releases, report only to coordinator session_014qc4kKzQXFKHik55Z8pNjP. Proof → branch qa-results-workshop.

## Done
- d54f7dd and earlier: merged into main by the coordinator (71f2ceb). Trees, pick scoring, free queue, layout steps 1-2.
- e0a6625 (ii) machine jobs in the north building: def `building: 'north'` (north-local at/floor, real size; model scaled+centred,
  js/workshopnorth.js northMachineModel). goIntoWorkshop → wsStopSegments/runVisitsAcross (one queue slot, origIdx kept).
  runNorthBuildingVisit: indoor walker site northBuildingSite(), freight lift wnChangeFloor/wnRideCab, decks fade (wnSetDecksFor),
  one point light on his floor (wnLampAt), ceiling fittings. SLS moved to zone A (x -2.2, z 3.4, ry π/2, 2.11×3.53×1.71 u).
  workshopMachinesOn/shopvisit skip building machines. Test: tests/north-machines.test.js.
- 70fa493 merged origin/main (clean). test:affected 13/13 files pass; syntax + duplicate-name check clean.
- Proof qa-results-workshop 9b98f59 (qa/workshop-audit/north-jobs-2026-12-15/README.md).

## Open findings
- SLS live job: bead blast + finish not reached in the run (cut at 25 min); re-run to the end.
- Forklift: verify SLS obstacles are in flWorldObstacles (scratch slsfl2.js does it); live A4 delivery returned false
  before planning, cause not traced (check readyToOperate/forkliftBusy at that moment).
- Moods showed the game's own bike/scooter ride-and-return during the walk over; not traced.

## Next (coordinator order)
1. Finish (ii) proofs above. 2. Zones A and B to the north building at real size (Appendix A of
   qa/workshop-audit/LAYOUT-PLAN-real-sizes.md, 1.6 u/m), forklift proof per zone. 3. Step 4: door 4 with 5.6×5.6 turning boxes.
4. Step 5 = option b (Jeremiah): wing unchanged; GM-2-5AX into the north building (10 t, 5.74×3.63×3.48 m shipping size,
   marked as such): floor load, truck delivery through a door it fits, forklift/pallet-jack path, live job. Record in plan doc.
- Yard B1 parked until fix/std-vehicles2's driving fix (diff yard-B1-wip3.diff in the qa branch).

## Waits on
- Forklift P/D and live delivery proofs, the GM-2-5AX truck/pallet-jack delivery: wait for the forklift/low-loader vehicle models (blender/vehicles branches) and fix/std-vehicles2's driving fix; run once after they merge.
- Yard B1 layout and drives: fix/std-vehicles2. Any north-building/hangar footprint another branch changes: re-check P/D plans after it merges.

## Commands
git fetch origin && git merge origin/main; npm ci; npm run test:affected
node --check <changed files>; ls js/*.js | grep -v vendor | xargs grep -hoE "^(const|let|class|var) [A-Za-z_$][A-Za-z0-9_$]*" | sort | uniq -d
Live harnesses: qa/workshop-audit/north-jobs-2026-12-15/*.js (require ../lib.js = qa/workshop-audit/lib.js).
