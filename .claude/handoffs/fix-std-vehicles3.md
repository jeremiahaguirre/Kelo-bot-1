Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles3 + fix/fuel-real-2 (2026-12-21, Driving #17 -> #18)
fix/std-vehicles3 head = this note (code = 794f82c); reported "ready for trial a8261d9". Bridge set (e02a10f f337153 023818d b059f7a 6cf6da8) untouched, in the coordinator's trial. Commit as jeremiahaguirre, no AI lines, never main/tags. Coordinator: "@parent".
## Done (Driving #17)
- 0ca21e3 Crusher unattended (js/quarry.js QUARRY_CRUSH_GAME_H = 20/60, worldHoursMs; comment names JOB_TIMES 'quarry.crush', js/jobtimes.js not touched): he starts it (3 s), the shift returns 'crushing' -> agendaWait time until Q.crush.until (he is free), then walks back, shuts it down, stone credited. Q.crush {tipped, until} saved; old saves: none -> a normal shift. Jaw/dust/sfx follow quarryCrushRunning(). tests/quarry-crush 2/2 (0/2 on old).
- Gates on 794f82c: syntax, no dup names, npm test 1782/1790 0 fail 8 skipped, build:site, build:web, smoke 104 models 0 errors, old save from main b92cf8d loads (wallet/vehicles kept).
- Live screen from the saved loaded state: set, 0.5 u off, rig parked, 432 s, 0 errors; qs10 lane walk not reproduced. Rig: no 100 ms window over 9.6 u/s (the 0.23 u/13 ms frame is sampling jitter).
- fix/fuel-real-2 (draft PR #165, 87e413a, from main b92cf8d; worktree was /home/user/fuel2): 4 VEHICLE_FUEL/odometer commits cherry-picked; 810a31d R22 on 100LL avgas (112 L, ~30 L/h) + ultralight row + old-save jet-fuel->avgas migration (fuelMigrateJetFuel); f7b33f1 planner/ultralight real rates; 87e413a depot (js/fueldepot.js, two 30,000 L tanks, already has its colliders). affected 85 files pass; fuel-real 5/5, fuel-depot 5/5; smoke 0; old save loads. Live: depot site clear of colliders/roads, flat 0.38 u; dump truck campus->diesel pump 0.5 u off, 280.1 L drawn, 0 frames in town.
## Next
1. Coordinator's answer on js/lowloader.js:441 (not my file): while reversing, rel *= Math.exp(back / Lt) only cancels the push geometry (node sim 0.15 -> 0.148 over 42 u); Math.exp(2 * back / Lt) straightens it (-> 0.005). Then a test and a fresh KIND=screenplant run.
2. Fresh crusher setup: the empty rig stalls at (95.7,-102.9) on its 127.7 u RSL route bay(40,-86) -> via (78.6,-43.2), articFollowPts gives up (30 s), manoeuvres fail, 'stuck'. Same on aea744e (pre-existing). Not traced further.
3. Rowboat beam: hull 1.36 m vs Lowe V1260 60 in = 1.52 m (dealer listings iboats/NauticExpo, not Lowe's own sheet): 10.5% off. Fix = drawn beam 1.7 -> 1.9 (js/gearmodels.js rowboatModel, x0.8), oarlocks z 0.8 -> ~0.9, tools/blender/vehicles/rowboat.py (BEAM, LOCK_Z) + rebuild rowboat.glb, tests/vehicle-glb.test.js ranges, then tests/kelo-cab.test.js grips (kelo machine's file). Ask coordinator for branch (new from main).
4. Cat D6: rwDozerModel (js/roadworks.js:218, used by /bull ?dozer|crawler dozer/) needs a spec sheet and a Blender model; nothing started. Then std-no-snap leftovers.
5. fuel-real-2: full npm test at trial; live bowser tow and jerry cans; Blender depot/bowser models.
## Open findings
- Snow turn-back (getStuckInSnow, onTrip ignores isPracticing) still redirects walks after a haul (trap in run 1); llGo retakes them. Probe's isBusy stayed 'B' all runs; real quarry setup runs with isPracticing only. seasons.js is not mine.
- VEHICLE_FUEL helicopter/airplane rows differ between fuel-real-2 (new) and std-vehicles3 (old): take fuel-real-2's.
## Commands
- Plant setup live: KIND=crusher|screenplant|both [LS=...screen-loaded-ls.json] [ROOT=<_site>] node .claude/handoffs/fix-std-vehicles3-qsetup.cjs (~7-12 min each).
- Depot live: ROOT=<fuel-real-2 _site> node .claude/handoffs/fix-fuel-real-2-depot-probe.cjs. Old save: ROOT1=<main _site> ROOT2=<branch _site> node .claude/handoffs/fix-std-vehicles3-oldsave.cjs.
