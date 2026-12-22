Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #25 (2026-12-22), branch fix/driving-hands2: NOT READY, full gates not run
Code head ac91e65. Holds fix/driving-hands c39457b, fix/smooth-moves b71552d2, trial/thirtyeighth, main 7b3b9e5. Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent".
## Done (live = real time in the browser)
- Merge: 7 clashes, both sides kept; git also mixed two versions of pickConcretePathSpot (js/plants.js) without saying so, fixed. No undefined name is new against either parent (checked by a scope scan).
- BUG-128: js/manoeuvre.js manTownGuard (looks 12 u ahead; plans, or stops, backs up 5 u and plans again), manTownRimCells, rigCornerJob ends at any of 6 places with 7 move lengths, drvLegBodyBlocked keeps the side out. Live on the build before 7e2a701: 12 runs, 0 u of the body in the town in all, 0 jumps; 11 poured, 1 gave up in the yard (60, 5): the turn search stopped after 2 s on an overloaded machine. Fixed: manOverTime (20,000 looks before the clock counts), fast probe 33 of 34, slow frames too.
- BUG-183: both ends past the same edge of the grid: drvOutsideRoute (js/driving.js). Fast probe 19 of 20 to the chute, at most 61 s (was 200 s and not there); the other stopped 5 u short, the probe has no parking.
- BUG-143, cause: js/lowloader.js put the machine on the ramps after he was posed in its cab, so he sat as on the ground. llPutLoads, called from js/kelo-cab.js; the test fails on the old code. NOT seen live yet (before: 51.6 cm at p99).
- BUG-142: both bodies in the test rig, every machine with a bar, excavator, grader and paver too: held up and down, at most 17 cm. The excavator's step mark moved to z -1.02 (GLB and its Blender script). Live NOT run. Tow truck and low-loader have no GLB cab with a bar.
- BUG-20: e-scooter light, test fails on the old code; NOT seen live.
- BUG-144: live, on the sliced build: no planning call over 55 ms in a whole haul. "Before" (main) not measured.
## Next, in this order
1. Pours on ac91e65 (12 queued: the results are in the last report). All must pour, 0 give-ups, 0 u in the town.
2. Live, ONE batch at a time (load over 12 makes the runs useless; after stopping par.sh, close its browsers too):
   - lowloader-hands.tpl (run.sh style, __PL__ = {"x":-150,"z":-100,"from":[104.7,-110.2,-1.53]}): BUG-143 cab p99 under 20, BUG-144 its SLOW list against a build of main. One run ended after 3.6 s ("Practising ope..."): cause not known, run it again.
   - climb.page (5 names a run), excavator-hall.page '[63.5,-44,1.776,104.7,-110.2,-1.53,0]' (BUG-138), night-scooter.page with DRAW=1 SHOTS=<dir>.
3. Merge origin/main, full gates, an old save with a pour and a tow half done, then the sha to the coordinator.
## Notes
- Forklift #1 (fix/forklift-real) changed two lines in js/vehicles.js (userData.rigid: no dive, no bob) and wraps returnVehicleHome.
- BUG-179 closed by the coordinator: no change to js/scene.js.
## Commands: as in fix-driving-hands.md; chute.inc goes after "const SHOW=0;" + fast.js.inc.
