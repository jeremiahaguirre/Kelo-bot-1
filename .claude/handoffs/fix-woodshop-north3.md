Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/woodshop-north3 (Workshop work #17), on fix/woodshop-north2 + trial/thirtyfirst + origin/main 76d9a65. No attribution lines.
Done
- 1 BUG-137 live (three runs, scripts/live-wood-job.cjs with STORE=1 / RELOAD=1): AltMill and floor 4 Avid sign, page reloaded with the uncut sheet on the bed:
  he goes on with it, no forklift run for a sheet after the reload, one sheet used, 0 jumps and 0 page errors after the reload.
  Found by it: the sheet lay about 10 cm over the bed until a reload. js/forklift.js flMastForDeck (deck height worked out with the mast at its final tilt),
  js/vehicles.js (a stopped vehicle's nose-dive goes out again), js/cnc.js (set flat). scripts/live-sheet-level.cjs: 0.4-0.5 cm before the js/cnc.js step.
- 2 Floor 3, seat 2: the 300 draws were mostly the check's own (machines taken out of the scene and put back are never joined again); it hides them now.
  Settled at the seat (SEAT=1 ROUNDS=6): High 21.4 vs 22.1 ms (-2.8 %), Low 19.9 vs 22.0 (-10.4 %). The four in turn: High -0.6/+10.6/-4.5/-2.9 %, Low -2.9/+9.8/-5.0/+3.7 %. No game code changed for this.
  scripts/perf-floor-draws.cjs lists what costs a draw of its own at a seat (SETTLING=1: with and without the woodshop).
- 3a AltMill parts onto the pallet: worst hand 8.9 cm in the AltMill run, nothing to fix any more (Avid 16.8).
- 3b js/assembly.js: shovel comes out with the screed (4th argument of jobToolBring). js/benchtools.js: cut and drill steps at the work bench on a board with
  the step's own tool. Live, worst hand while he works: circular saw 13.6, jigsaw 18.3, router 9.5, drill 11.1 cm, 0 jumps, 0 page errors.
- 3c "dining table" down by forklift, live (UP=1): result true, 0 page errors. It was called "side table": put right in js/woodshop.js plan (not run live since).
Next, in order
1. Hands over 20 cm in that run: the glued-up piece taken off the assembly table after the clamps, 28.6 cm (he stands 1.39 u from it: js/woodshop.js woodGlueUp / the
   assembly table stop), the board at the sander 23.5 cm (14 frames in all). He also still carried something as the job ended (not looked into).
2. BUG-82, not started in code. Agreed with Gloves #4 (session message, no answer seen yet): the Workshop machine edits js/maintenance.js maintProp / maintOilSequence and js/garage.js
   garageOilOut / garageOldOil first, then tells Gloves the sha for the nitrile gloves. Design:
   - real models through preloadRealModel before the job starts (names in js/realmodels.js 139-147); the pan's oil is its part "oil", raised in y as it fills.
   - the pan (0.876 x 0.527 x 0.14 m, a pull at its -x end) gets a fixed handle from that pull, grip about 0.40 m out and 0.62 m up, and trails behind his hand on its
     casters (distance hand to pan middle kept, the pan turns to follow). Parked by the waste drums, hall (-14.2, 10.6), and part of the hall, so it never appears or goes.
   - under the car: long side along x, pulled in from the side on the line z = spot.z - 1.75; he then stands at spot.z - 1.15 (now -1.3, that would be in the pan).
   - wrench, filter wrench and new filter lie on the pan's grate and are taken from there (garageTake / garageSetDown with ctx, as garageWithTool in js/garagehall.js).
   - then the pan out, the car down, the pan to the drums, the jug from there to the hood. Today hold() shows each tool at the plug out of nowhere.
3. Contact sheets of all workshop floors by day and night, short list of suggestions to the coordinator, build nothing.
Open
- One frame at 21.1 cm: he sets the box of supplies down as he arrives on floor 3 of the north building (AltMill run).
- One 0.89 unit step in a 0.02 s frame on the way to the north building (AltMill run, old jump rule), not traced.
- A solder step at the work bench and big machines there (band saw, drill press) keep the old general pose.
- Walking through the floor (half a second a seat, joined pictures not rebuilt yet) seat 2 reads +10.6 % High, +9.8 % Low; js/picturebatch.js is Performance's.
Commands
- STORE=1 RELOAD=1 RETURN=1 QUICK=1 MAX_S=2400 node scripts/live-wood-job.cjs altmill '{"make":"sign"}'     (about 25 min; run it in the background)
- node scripts/live-bench-tools.cjs _site shed [shots dir]      (about a minute)
- SEAT=1 ROUNDS=6 SETTLE=15000 node scripts/perf-floor-ab.cjs _site high     (about 4 min, nothing else running)
