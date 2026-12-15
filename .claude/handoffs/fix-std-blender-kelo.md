Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 192022c (buildings branch). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (b309e7b). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (take vehicles2's `rs.oarNext` lines); GEMINI.md (any side). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #10; live = trial, free will paused, 0 page errors every run)
- Rowboat rowed facing the stern (Jeremiah: "Face the back like a real rower"). fix/std-blender-vehicles aef1eaa: rowboat.py + GLB + drawn js/gearmodels.js rowboat: oarlocks 0.33 m (13 in, Small Craft Advisor 'Fixed Seat Rowing Geometry') aft of the rowing thwart, grips 0.40 m sternward of his hips at +-0.20 m, foot brace 0.6 m aft, 7.5 ft oars (ROWBOAT_OAR), mark_hpoint/eye turned to the stern; new test 'Kelo-1 rows facing the stern' fails on the old GLB. b309e7b: js/vehicleglb.js keeps mark facings (userData.anchorRot).
- 963e507 js/kelo-cab.js: C.face/C.fwd/C.right from anchorRot.hpoint; seat yaw, feet, slide, turn in/out use them. kelo-cab test: rowboat in CABS (skipped while this branch has the old rowboat.glb; with the new one: hands/feet 0.0 cm, facing ok; without 963e507 hand 30.6 cm off). Harness sets anchorRot; sides measured along C.right.
- js/vehicles.js needs no change: on the drive the sweep goes +0.42 -> -0.42 and pulls the handles toward the bow (his chest).
- Live (scripts/live-row.cjs, EYES=1, 2 runs): crossed 0/455, faceDotBoatX -1 always, bow first 407/407, drive grip to bow 156 vs 9, Eyes view dot bow -0.97/-0.86 median, palm-grip L 0.1/4.5 R 0.3/5.8 cm.
- Canoe/kayak (VEH=Canoe|Kayak): face +1 (bow); canoe gaps 0.1/0.4, 0.3/2.7; kayak 0.1/1.4. Canoe 'crossed' 273/273 is the top hand over the paddle side (real J-stroke stance), not crossed arms. First run of each: "I can't get over to the Canoe from here" (driving machine).
- 362448e station platform test follows main's stairs (run/2), was the old 12-unit ramp.

Next
1. Row-crop: hands ~15 cm off the wheel at speed ~1.4 near the end of a drive (2 of 6 runs; grips 24-41 cm inside reach, reach weight 1, act 'live check'); the probe now prints lag (eased reach point vs grip) and gmove: catch it again and see if lag ~15 (easing) or ~0 (arm solve).
2. Row-crop feet 9.5-14.7 cm off reachable pedals (legPast -12/-18) at 6.9-7.6 u/s, both times during "Found a Concrete & Asphalt Plant" (a discovery): check what poses the legs after keloApplyPedals then (emote?).
3. Hot-air balloon mount/dismount not measured.

Open findings (for others)
- tests/drive-board-heading.test.js fails on this branch alone (fix lives on fix/std-vehicles2; passes on the trial).
- Driving machine: boats parked mid-lake: he gets out into the water ("Blub! The water's over my head"); boats/row-crop sometimes unreachable on the first try ("I can't get over to..."); drives return false.

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected (73 files; only drive-board-heading fails, pre-existing)
- Trial: npm run build:site; EYES=1 node scripts/live-row.cjs _site 2 ; VEH=Canoe node scripts/live-row.cjs _site 2 ; WORST=1 node scripts/live-cabs.cjs "Row-Crop Tractor"
