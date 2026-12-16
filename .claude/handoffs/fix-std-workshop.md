Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-16, round 12, workshop #12; branch head see git log)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Local note: the local branch `fix/std-workshop` in a fresh clone may be stale; work from origin/fix/std-workshop
(`git switch -c ws origin/fix/std-workshop`, push with `git push origin ws:fix/std-workshop`).
## Done (round 12)
- Weld/bench audit (qa 3cdc5a7): bench top 0.8 u = 0.50 m, weld table 0.92 u = 0.575 m CONFIRMED, NOT changed
  (0.9 m waits on coordinator/#1: moves welding reach targets welding.js:196-198, bench clips). Deadlock and
  failed-weld-places-sculpture were already fixed (welding.js weldBringGearAhead; workshop.js:199-216).
- bbefeb0 WORKSHOP_STATIONS.weld/.bench.foot boxes (measured off the built models) -> wsStationCircles in wsObstacles;
  weld-bay screen at x -1.98 (station-local); workshopStationStandLocal('bench') = WORK_BENCH (front); weldWalkTo in a
  Workshop trip routes with routeInsideOrNull. tests/indoor-route.test.js weld/bench case (TypeError before -> pass).
- a5ed645 piece/WIP heights (WELD_TABLE_TOP.y, projectBenchTop); welded piece picked up from the table (setCarriedObject
  from: benchWorkpiece). bb428f0 driveVehicle: no boarding unless beside the vehicle (returns false).
- a86191a forkliftNorthDownPlan TDZ (world1) -> A1->bay 1 plans live (7 legs). tests/north-heavy-down new case.
- a3bbd9a wsSolidBox (visible solid meshes) for parked-vehicle/contents boxes (scooter headlight cone); WS_SKID_BAY x 18.4.
- 625b6ba + tests: casting-skid.glb / skid-bay.glb (tools/blender/buildings/casting_skid.py, numpy: see
  tools/blender/workshop/README.md); skid collider (worldObstacles skidRec), forklift ignores the skid it fetches.
- Live (480x270 swiftshader, ~2 fps, so 100 ms sampling is not reachable): weld+bench visit both stops true, closest
  0.23 u to a footprint (welder front spot), 0 page errors; plans: bay->A1 ok, A1->bay1 ok, pad->bay FAILS (below).
  Old save: main build save loads on the branch, 0 page errors, wallet/vehicles intact; casting-on-shelf could not be
  staged live (main drops the seeded copy itself); covered by tests/workshop-skid-bay only.
- Item 4: the 10 "parked electric forklift" hits were the QA recheck counting the forklift's own body (castrun3 rechecked
  without workshopTrip.vehicle); not a run bug. The 3.16 u frame move: unverified (probe ran with free will leaking:
  scooter 2.7 u in 468 ms; walking 1.97 u in 169 ms at "NetNode Internet Cafe" - trace with free will truly off).
- Welding studio and work bench were NOT DRAWN in the game: wsClearSceneryInside removed both (small objects inside the
  Workshop site); now userData.isWorkshop (tests/workshop-stations-drawn). Lit shots (dsf 2) after the fix: weld studio,
  bench, skid on its bay slab - in the session scratch (qa/shots), not yet pushed to qa-results-workshop.
- Shots: camera hold for shots = set tripCam.userAt = Date.now() after placing the camera (what a user's move does).
## Open (next, in order)
1. Coordinator decisions: (a) table heights 0.9 m; (b) pad: skid 2.38 x 2.59 u > pad 1.6 x 1.56 m, sits on bollards ->
   skids straight to the bay (recommended) or a skid spot 0.6 u east.
2. Kelo's group y dips to about -0.3 while walking indoors (floor 0.17); box min y -0.016 at worst: check whether his
   feet go under the floor (owner of Kelo's walk pose) - unverified.
3. Full gates on a trial merge; one live skid run (bay -> A1) driven, not just planned.
## Commands
npm ci; npm run test:affected; npm run build:site; probes in the session scratch (visit.cjs, skidplan.cjs, shots.cjs).
