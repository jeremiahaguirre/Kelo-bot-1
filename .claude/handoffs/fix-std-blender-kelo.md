Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main last merged at 2883ac8. Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (driving.js conflict: take vehicles2's DRV_WIDTH_M, tandemroller 1.31). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js (driving machine owns them).

Done (2026-12-15, machine #7; live = trial build, free will paused, 0 page errors)
- Live checks of last round: 5377116 ultralight hip 0.0 cm max in flight. a2f1f75 running knee: one-frame straightening 0.40-0.64 rad without it vs 0.04-0.12 with it (8 walkTo runs each, 5-8.4 u/s; two at 0.11/0.12, test limit is 0.1). c8f9eff boarding hand: dump truck 6.8 cm; snowmobile 10-15, combine 11.9 (root moving 6-8 cm/frame), ultralight 10; one run had 43.9/46.9 single frames (combine root jumped 35.6 cm; snowmobile 83 ms frame), not reproduced in 3 reruns. cc456e7 swung leg 0 cm getting on.
- b24c967 snowmobile: he faces forward before the leg goes over (on 25-50%; off turns from 50%). Left leg in pad on/off 3.4/7.4 -> 0/0 (sandbox); live on 0 (was 2.5-2.7), off 0.9-4.5 (was 7.6), swung leg off 0-5.2; seated 1-4.6 cm when the sled pitches ~0.17 rad (box approximation, not fixed).
- cd73b79 riding hands follow a steadily moving grip (KELO_IK.carry 8 u/s, steady = close to last frame's move); jumps still eased. Rowboat oars at the hand code 8.1/9.1 -> 0.4/3.0 cm; drawn hand ~4.5 cm behind (oars posed after his pose: vehicleRideFrame on keloEveryFrame; a one-frame extrapolation overshot in sandbox, dropped). New sweep check in kelo-cab (1.2-4.5 -> 0.0).
- 576a130 riding knee pole forward+up: kayak knees 0.16 -> 0.24-0.28 m (cabs unchanged). Kayak test skips without kayak.glb; on trial 7.0 cm (-0.4 without).
- Mixer (trial): all kelo-cab checks pass. Dozer: seat fits (hip/feet 0.0) but no grip marks: hand drops 15.6 cm/frame as he sits.

For the vehicles machine (via coordinator), model side, not fixed here
- canoe.glb/kayak.glb: mark_foot_L/R and mark_grip_L/R mirrored vs every cab (L at +z = his right; cabs have R at +z): his legs cross and hands swap.
- rowboat (code-made, gearmodels.js): thwart top ~1 cm above the floorboards (raycast: hips 10 cm over the seat, soles +0.5/-1.6 cm on the floor): he sits legs-out at floor level.
- dozer: no lever/joystick grip marks. Canoe: paddle grip_L 5 cm past his reach.

Next
1. After the vehicles machine fixes the boat marks: rerun kayak/canoe (scratch probe below) and add canoe/kayak/mixer/dozer to tests/kelo-cab.test.js CABS once those GLBs merge (kayak/canoe will fail the sides check until then).
2. Snowmobile getting off live 0.9-5.2 cm (sandbox 0): find which frames (legAt in the probe).
3. Boarding hand 10-15 cm/frame on cabs without a grab handle (snowmobile): the clip's arm and his turn.
4. Rowing hand one frame behind the oars: needs the oar pose before his pose (vehicles.js order, ask the owner).
5. Tandem out-hand 49.5 / row-crop out 35.6 cm (older runs, not rechecked).

6. (coordinator, from fix/std-vehicles2 06ab83ed) Mount/dismount snap: Kelo jumps ~3 u from the boarding spot to the seat and back (driveVehicle sets botPos = v.x/z). Make the climb carry him from the boarding spot to the seat and back in kelo files (js/kelo-cab.js C.inFrom / keloCab.out end); if driveVehicle must change, say exactly what to the coordinator. Not started. vehicles2 also has 3f5273e0 (stale self-box fixed), 09110f37, eb7639c9.

Waits on: driving machine for the 4WD lake bay, manPlan hitches, paddle stroke.

Commands
- node --test tests/kelo-cab.test.js tests/kelo-run-knee.test.js ; npm run test:affected (only drive-board-heading fails here; passes with vehicles2)
- WORST=1 node scripts/live-cabs.cjs "Snowmobile" (on the trial, after npm run build:site). My scratch probes (legs/boats/running) were not committed.
