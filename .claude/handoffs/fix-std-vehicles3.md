Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles3 (2026-12-21, Driving #16 -> #17)
Branch fix/std-vehicles3, head 6cf6da8 (+ this handoff); origin/main last merged in bba9c5c (9e1041a); main now b173560. Commit as jeremiahaguirre, no AI lines, never main/tags. Coordinator: "@parent".
## Done (Driving #16); each test fails on the old code unless noted
- e02a10f Walk under the Pass Road span: overhead parapet + clearance reached past the bridge width (railBridgeOnTop 'on top' off the spans), grid row z~-100.5 x 44-80 shut; town->north yard partial at (59.9,-86.9). railBridgeColliderOnTop. tests/rail-bridge-walk.
- f337153 Motor vehicles keep the old rule beside the spans (on e02a10f alone a truck went under the span, looped ~180 s). Test: riding grid as before; Bridge Lane->east ramp route takes the deck (passes on both).
- 023818d A drive to/from the bridge road is not sent round the plants' loop (SITE.plants box covers the east ramp; truck gave up in 10.8 s).
- b059f7a Bike and e-scooter pass under the spans like walking (railBridgeMotorRiding).
- 6cf6da8 On an open span's road nothing on the ground under it is in the way (railBridgeAboveGround in obstacleProbe), and the whole span he is on is at his level (railBridgeFromY). Pre-existing on main (node: station platform at (121.66,-68) hd 37 and piers/abutment faces block the deck).
- Merge SET = e02a10f, f337153, 023818d, b059f7a, 6cf6da8 (cherry-pick clean on main b173560; 26 bridge/platform tests pass). Coordinator is running trial gates on it: do NOT change these 5; fix with a new commit and tell them.
- Live on main+set (0 page errors): truck Bridge Lane->(160,-94) reached 0.2 u off in 53 s, on the span min 10.3 u over ground, deck min 13.5 u; walk town->north yard 0.5 u off under the span, and back. Largest steps only from 33/16 ms samples (2.3 / 2.56 u), not per frame.
- Fuel (branch only, NOT in the set): f8a246d + 7103389 per-frame odometer, stops where the tank empties (vehOdoStart/Step/Taken, js/vehicles.js; the "269 u jump" was v.x only written at drive end); c1c2ed2 VEHICLE_FUEL table (tank L, L/100 km or L/h at kmh, 1.6 u/m; figures approximate, class-typical, unchecked against sheets); fuelPerUnit in js/knowhow.js reads it; fuel kept to 1e-4 %. 722d6a0 tests/maintenance tow at real rate. Tests: fuel-runs-dry, vehicle-fuel (Bridge Lane->deck and quarry haul finish on a full tank). Affected: 99 files pass on 6cf6da8.
## Next
1. fix/fuel-real (own branch after coordinator go): two 30,000 L tanks; 5 patches, ~917 commits behind main: re-apply onto current main, reuse VEHICLE_FUEL (js/vehicles.js) for consumption.
2. std-blender-vehicles leftovers (rowboat beam, Cat D6), then std-no-snap leftovers.
3. Back on this branch: qs10 walk to the rig in the lane (KIND=screenplant LS=.claude/handoffs/fix-std-vehicles3-screen-loaded-ls.json node .claude/handoffs/fix-std-vehicles3-qsetup.cjs, TRAP=1); the rig's 19.8 u/s frame; full screen run fresh and KIND=both; isBusy false during the haul (snow turn-back).
4. Job times: crushing is an 8 s real wait at js/quarry.js:644 (quarryWorkAt); fix/job-times js/jobtimes.js has no crushing key (quarry.strip 20, quarry.load.truck 3): add one (20 game min or unattended) with a comment naming it.
5. Full gates on the final commit, incl. an old save from main; then report "ready".
## Open findings
- Snow turn-back (js/seasons.js getStuckInSnow) still redirects his walks in probes (seen 3 times); stubbed only in the deckdrive probe.
- Work in place burns no fuel (no engine-hour use yet); VEHICLE_FUEL lPerH is only used for travel.
- A truck's re-plans on Bridge Lane still try 'manoeuvre-failed' 45000-expansion searches (~0.7 s each), not looked into.
## Commands
- Bridge walk live: ROOT=<_site> node .claude/handoffs/fix-std-vehicles3-bridgewalk.cjs (FROM=, TO=). Truck over deck: AT=-20,-106,0 DEST=160,-94 [TP=1] [ROOT=] node .claude/handoffs/fix-std-vehicles3-deckdrive.cjs.
- Affected tests vs a commit: node scripts/affected-tests.mjs <sha> (vs origin/main found no merge base once).
