Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-16, round 12, workshop #12; head fda8334+handoff; main NOT merged since fd11ab2)
Work from origin/fix/std-workshop (local branch may be stale). Shot camera hold: tripCam.userAt = Date.now().
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
## Done (round 12)
- Audit 3cdc5a7: heights confirmed (fixed fda8334); deadlock + failed-weld-places-sculpture were already fixed.
- bbefeb0 WORKSHOP_STATIONS.weld/.bench.foot boxes (measured off the built models) -> wsStationCircles in wsObstacles;
  weld-bay screen at x -1.98 (station-local); workshopStationStandLocal('bench') = WORK_BENCH (front); weldWalkTo in a
  Workshop trip routes with routeInsideOrNull. tests/indoor-route.test.js weld/bench case (TypeError before -> pass).
- a5ed645 piece/WIP heights (WELD_TABLE_TOP.y, projectBenchTop).
- a86191a forkliftNorthDownPlan TDZ (world1) -> A1->bay 1 plans live (7 legs). tests/north-heavy-down new case.
- a3bbd9a wsSolidBox (visible solid meshes) for parked-vehicle/contents boxes (scooter headlight cone); WS_SKID_BAY x 18.4.
- 625b6ba + tests: casting-skid.glb / skid-bay.glb (tools/blender/buildings/casting_skid.py, numpy: see
  tools/blender/workshop/README.md); skid collider (worldObstacles skidRec), forklift ignores the skid it fetches.
- Live (480x270 swiftshader, ~2 fps, so 100 ms sampling is not reachable): weld+bench visit both stops true, closest
  0.23 u to a footprint (welder front spot), 0 page errors; plans: bay->A1 ok, A1->bay1 ok, pad->bay FAILS (below).
  Old save (main -> branch) 0 page errors; casting-on-shelf only unit-tested (tests/workshop-skid-bay).
- Item 4: the 10 "parked electric forklift" hits were the QA recheck counting the forklift's own body (castrun3 rechecked
  without workshopTrip.vehicle); not a run bug.
- Welding studio and work bench were NOT DRAWN in the game: wsClearSceneryInside removed both (small objects inside the
  Workshop site); now userData.isWorkshop (tests/workshop-stations-drawn). Proofs + dsf-2 shots: qa-results-workshop 45bb71c.
## Round 12 late (coordinator split 2026-12-16)
- fda8334 bench + weld table tops 0.9 m (1.44 u); #1 re-aims welding.js:196-198 reach targets (not touched here).
- dc8cf0d reverted driveVehicle fix (Driving #9 owns it); 2bbb89b reverted welded-piece pickup (#1 owns held items).
## Next (in order)
1. Pad option (a): skid supplies land straight in the skid bay (WS_SKID_BAY), arriving the visible way crates
   do (see js/cratepad.js poCratePadPut/poCrateShow; delivery code that books unstoredItems), normal crates stay
   on the pad; wsSkidSweep (js/workshopnorth.js ~2340) books 'pad' -> make it 'bay', and migrate old saves'
   where:'pad' records to 'bay' at load. Keep the scooter's pick zone clear (SITE.scooterDock, js/sitedata.js:56).
2. Merge origin/main (main has 1208 tests, 28bf23d4 and later); resolve; full gates (kelo-test-gates).
3. Trace Kelo group y ~-0.3 under floor walking indoors (basements.js updateIndoorTrip; probe2.cjs in qa r12);
   if the cause is motion.js/rig, send file:line to the coordinator (LA life #3).
4. Report "ready for merge"; then pillars-through-entrances item, then sensor doors (bay/hangar/garage) + man-doors
   (coordinator messages 2026-12-16 01:21-01:34: measuring test first, 0.1 m clearance, lit shots, live runs).
5. 100 ms sampling rule: step the game at fixed dt 0.1 s game time and log every step (coordinator).
## Open findings
- 3.16 u frame move on the way to the north building: unverified (free will leaked in the probe).
- Station labels (mmLabel) show as blank bars from some angles (seen in shots); unchecked.
## Commands
npm ci; npm run test:affected; npm run build:site; probes in the session scratch (visit.cjs, skidplan.cjs, shots.cjs).
