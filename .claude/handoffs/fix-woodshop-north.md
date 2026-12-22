Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/woodshop-north (Workshop work #15), origin/main with garage-yard merged in. Code sha and gate numbers: GEMINI.md section 5, top line.

Done
- North floor 3 = woodshop + AltMill. Positions, sizes, stands: WOOD_FLOOR (js/woodshop.js). 16 machines, 11 new models: tools/blender/workshop/wood_shop.py
  (sizes and sources in its head; racks, booth, low tables, router table height: est.). Blender's Python here has no numpy: pip download numpy==1.26.4 for 3.12, unzip, run with
  PYTHONPATH=<dir> blender -b --python-use-system-env -P <script>.
- Room: 2.44 m in and out of table saw, router table, bandsaw, mitre saw; 1 m round the bench; tests/north-woodshop.test.js measures all of it, the walk to
  each machine and the pipes (northWoodDuctRuns). tests/north-woodshop-lumber.test.js: the forklift's plan (over a minute, on its own).
- Drawn only while someone is in the building (wnWoodshopView), built one machine a check. Frame times were NOT measured.
- Lumber (30 kg, est.) by forklift to P/D E5, onto the rack in bundles of four by hand. Bowl blank 1.5 kg by hand. Furniture that matches WOOD_FURNITURE_HEAVY goes down by
  forklift in two loads from the low assembly table (woodPieceToPallet): NOT run live.
- The piece is built from the board on the low table, sprayed, dried, carried out. Order now: sanding before the glue-up; old saves' stop 7 -> 6 (northWoodMigrateSave).
- AltMill: he took the cut parts 93-120 cm off his hands, and they halved in his hands (setCarriedObject shrinks to 1.4 u; userData.ownSize stops that). Both fixed.
- Airplane hold (PLANE_HOLDS) from std-no-snap: that is the airplane pushed by its tail. The brief said hand plane (tote, knob): not done, imHandPlaneModel has no tote.
- assembly.js, projectSetForks: walkThere. BUG-122: all three parts, live.

Live, built game, nothing drawn, free will paused, times shortened: side table whole job 0 jumps; AltMill whole job 0 jumps (sign made; the forklift's trip down
was cut by the check's time limit); box and shelf jobs with the lumber already up; old save's two half-done jobs finished. 0 page errors in all.

Open
- Hands over 20 cm that are left: mitre saw 3 frames (24 cm), AltMill parts set on the pallet 1 frame each (22 cm).
- Four live pages at once: jumps on the scooter ride to the north building (none in the final full run).
- An AltMill job whose sheet is upstairs with no pallet at the P/D (only made by the check's UP=1) starts the sheet about 2 m off: he pushes air. Not seen in a real run.
- One yard jump of 1.78 u as he drove the excavator to the hall (1 run of 2), not looked into.
- Workshop floor 2 still has plasma and MIG/TIG (Welding, fix/ws-plasma). Electronics at real size: another machine.

Commands (two live pages at once at most on 4 cores)
- QUICK=1 MAX_S=1100 node scripts/live-wood-job.cjs woodshop '{"make":"side table"}'   (box, shelf; UP=1: lumber already up)
- QUICK=1 COLLECT=1 MAX_S=560 node scripts/live-wood-job.cjs altmill '{"make":"plywood sign"}'   (whole job: RETURN=1 MAX_S=1700, no COLLECT)
- node scripts/live-wood-oldsave.cjs <main's _site> <this _site>
