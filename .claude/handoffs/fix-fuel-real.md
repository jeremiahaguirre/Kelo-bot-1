# Handoff: fix/fuel-real
Follow GEMINI.md section 3 Blender rules (main ab734aa). Follow GEMINI.md 4.3/4.5 (affected tests while working, full gates once at merge).

## Done (branched from main 56bbe13; not merged with later main yet)
- 032e301 Real fuel per machine: FUEL_SPECS in js/knowhow.js (tankL, L/h + kmh for tracked/working, L/100 km for road; src, mostly "est.").
  v.fuel stays a percent (old saves keep levels). R22 helicopter now avgas (FUEL_TYPES.avgas). Trip planner + plane use real rates; balloon keeps 0.9 %/u.
  No machine newly burns fuel (forklift still none); only the rates changed. Farm machines keep their own litres model (js/farm.js).
- baa2bb8 Depot js/fueldepot.js (+ index.html after naturefarm.js): two 30,000 L tanks (3.0 x 4.4 m), bund 12 x 8 m, dispensers on the north apron.
  Moved from (-4,-138) to (-7,-138): a full-edge footprint check found the bund overlapped the North Yard west building by ~1.2 u; now 2.8 u clear.
  state.fuelDepot {diesel, gasoline, bowserL} (full for old saves). Road vehicles drive to their pump (fuelDriveTo: legs while closer).
  Tracked machines (FUEL_SPECS.tracked: excavator, dozer, paver) never drive there: 1,000 L bowser towed by pickup/dump truck; jerry cans (20 L, walked) with no tow vehicle.
  Low tank (<= 6,000 L) -> one Post Office request "A tanker load of <fuel> (25,000 L)"; receiveFuel fills the tank. Fuel free (Jeremiah).
- Tests: tests/fuel-real.test.js (5), tests/fuel-depot.test.js (5). npm test 734/734 at baa2bb8.

## Live proofs done (baa2bb8, free will paused in the probe only)
- Dump truck campus (25.6,0.9) -> diesel pump bay: arrived 0.2 u, 3 legs, 247 s, one 24-pose manoeuvre near the apron.
- Excavator (54.2,-161) filled to 100 % from the towed bowser (81 L); tank 30,000 -> 29,899.5 (80.5 + 20 left in trailer); excavator never moved.
- Tank at 5,000 L -> exactly 1 tanker request; delivery -> 30,000 L. 0 page errors. Top-down: qa/pm/shots/fuel-depot-top.png (scratchpad, not in repo).

## Waits on / overlaps
- Waits on: vehicles2's pit-approach/low-loader work and the Blender vehicle models (truck, bowser, excavator footprints). Rerun the depot drive proof once those land.
- Rule on main d1d60da: no vehicles in the home town / Main Street; check the campus -> depot route stays outside town.
- Overlap: the truck drive to the pump and the bowser tow overlap vehicles2's haul runs: run once on the fresh driving-and-hauling machine.
- fuelDriveTo legs exist because main's driveVehicle stops after 90 s; fix/std-no-snap's progress-based drive replaces that need.

## Next
0. FIRST (before merge): migrate old 'A drum of jet fuel' items on load to the avgas equivalent ('A drum of 100LL avgas', litre for litre,
   same supply amount) so old saves can still fuel the R22; add a test (fails before). Then merge.
1. git fetch origin main && git merge origin/main; npm run test:affected; node --check js/fueldepot.js js/knowhow.js.
2. Replace the depot/bowser primitives with Blender models per section 3 rules (keep names/anchors: fuel-depot, fuel-bowser, fuel-pump-<fuel>).
3. One live proof after models: road vehicle full refuel (drive + fill) from campus; tracked via bowser.

## Open findings
- Pump fill and hitch are shortened animations; bowser follows the hitch each frame (no trailer physics).
- Old "drum of jet fuel" items no longer fill the R22 (now avgas).
