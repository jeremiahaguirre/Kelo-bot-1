Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 2883ac8 (2026-12-15). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (driving.js conflict: take vehicles2's DRV_WIDTH_M with tandemroller 1.31). Never push it.

Done (2026-12-15, sixth machine)
- Combine/4WD/pickup "driveVehicle false": not reproduced; combine and pickup drove. 4WD parked at (51.6,3.9) with its boarding spot in deep lake water (overflowParkingSlot checks water only at the middle, js/vehicles.js:111), turn gave up (js/driving.js:547). Sent to the coordinator for vehicles2.
- d6fa1c7 js/kelo-cab.js keloCabBoarding: the vehicle is held from the moment he gets on (was: only once the climb clip is 'in'). The first sim step ran before updateVehicles started the clip, and pushOutOfObstacles shoved the vehicle out of its own stale parked-machine box (js/machinepark.js): 1.6 m sideways. Max 1 s hold without a climb clip. Live: 0 boarding frames moved >3 cm (dump, tandem, excavator, ultralight). Test fails without the fix.
- 508a3bf ultralight: the staged build model is drawn in metres at 1.6x world scale, so its anchors (units) landed 1.6x out. keloCabOf now works in a 'keloCab:frame' child at the vehicle's scale (C.model = the real model). Live medians: hip 59->7-18, hands 69->21-27, feet 63->0-10 cm.
- Hitches: the live script never renders, so they are not shaders. CPU profile: manPlan>manPoseHits>drvInBox (js/manoeuvre.js, js/driving.js), with 9.0 s (combine), 1.9 s (forklift) and 0.47 s (pickup). Sent to vehicles2. The 300 ms boarding hitch did not come back.
- scripts/live-cabs.cjs: drive result + drvLog, boarding-move rows (bmv), first riding frames, placement->render drift, CPU profile of the longest busy stretch.
- tests/kelo-cab.test.js 17/17. test:affected: only drive-board-heading fails (known: it passes only with vehicles2). Full npm test NOT run.

Next
1. Ultralight in flight (~11 u/s): hip 13-25 cm, hands 21-30 cm off, growing with speed. There is no drift between updateVehicles and render (hp, root, mesh unchanged), so the hip joints are off his root inside the pose. Look for a speed-linked lean/lag in finishKeloPose for riding (js/kelo-clips.js drive clip, js/kelo-ik.js). Ground vehicles show the same thing smaller (max 10-20 cm at 6 u/s).
2. Boarding first-frame hand jump: 'in' hand move 17-56 cm at u 0->0.01 (combine 55.8, pickup 44.4, ultralight 23.7). keloCabPalmNow start (js/kelo-cab.js); check the walk clip's last palm against the first climb frame.
3. Knee dip at running touchdown (no detail recorded): measure knee angle per frame while running (kelo-live-check), then js/kelo-ik.js / js/kelo-mocap.js.
4. Snowmobile leg-over mount (tools/blender/vehicles/README.md mount note, 9a34930).
5. Rowboat retest on fix/std-blender-vehicles 141caf8 (1.52 m beam, oarlocks +-0.72 m, oars stowed when parked): rowing pose and hands.
6. Tandem out-hand 49.5 / row-crop out 35.6 cm (older runs; this round's out max was 19 cm).

Waits on: vehicles2 for the 4WD lake bay, the manPlan hitches and the stale self-box in the first riding step.

Commands
- node --test tests/kelo-cab.test.js
- git checkout -b trial/x && git merge origin/fix/std-vehicles2 origin/fix/std-blender-vehicles (fix DRV_WIDTH_M) && npm run build:site && WORST=1 node scripts/live-cabs.cjs "Home-built ultralight airplane,Dump Truck"   (local only, one browser; about 1-6 min a vehicle)
