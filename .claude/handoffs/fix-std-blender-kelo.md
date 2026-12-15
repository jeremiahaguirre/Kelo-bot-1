Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 3aadde4 (main 414b4d7). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 (5778893) + origin/fix/std-blender-vehicles (b309e7b). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (keep vehicles2's `rs.oarNext` lines); GEMINI.md (any side). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #13; main merged at 3aadde4; live = local trial, free will paused, NEAR=6 setup aid)
- 3b32b0c Boarding side: js/vehicles.js boardingSpot stands him 1.9 u out on the model's -z side; the balloon's toe hole and the helicopter's skid step are on +z, so he climbed over the rim and through the basket. js/kelo-cab.js now wraps boardingSpot: the spot is mirrored to the steps' side (water vehicles untouched). Test "the spot he walks to for getting on is on the side of its steps" (16 cabs; failed for balloon + helicopter before). Trial kelo-cab 53/53; test:affected 76 files, only drive-board-heading fails (pre-existing).
- Live balloon after the fix (3 boarded runs): boarding feet max 9.4-10.3 cm/frame, no longer on the start->toe-hole stretch (before 10.4-11.7 there, 12 frames running); root max 2.5-4.9 cm (before up to 9.7).
- bd57a43, 978e7a0 probes: live-balloon NEAR=<m>, owners (who holds his hands in the climb out), around (frames round each snap); live-cabs records kneeL/kneeR y,z and pw.

- 22d41ac Row-crop throttle foot: js/kelo-ik.js keloApplyPedals turned the pedal targets into his frame by heading only; tilted with the seat on a slope the feet missed. Now his whole turn when tilted. Test "row-crop tractor on a slope" (3.8-3.9 cm before, 0.0 after); trial kelo-cab 54/54; affected 76 files, only drive-board-heading. Live (WORST=1): feet 0.0/0.0 cm (was 1.5/5.7), 0 page errors. Probe atIK showed the gap was already there at the IK (knees y/z 0, leg lengths = constants).

Next
1. drive-board-heading (coordinator: no red tests): the test came with 5f28fd9; its 1-line fix in js/vehicles.js was reverted (4af9103) because fix/std-vehicles2 a19e8eb owns it. Passes 1/1 on the trial. Options sent to the coordinator (merge vehicles2 first / move the test / restore the line); wait for its answer.
2. Balloon climb-out hand snap: seen twice (12.7, 61.3 cm at ~u 0.46, interrupted runs), not in 2 later interrupted runs with the owner record. Repro: `NEAR=6 node scripts/live-balloon.cjs 4`, read res.around.
3. Plant-discovery feet: not retried (machine #11: 7 runs, not reproduced).
4. Balloon rise while boarding: fixed on fix/std-vehicles2 (coordinator); do not fix here.

Open findings (for the driving machine)
- Wind crash during the climb out throws his whole body 41-58 cm in a frame (crashInWind).
- Mid-flight the balloon moves 12-23 cm in single frames (vehicle position jumps, some 250-333 ms frames).
- Probe: "Out of propane" stops some flights though v.fuel = 100 (probe setup, unchecked).

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected
- Trial: npm run build:site; node scripts/live-balloon.cjs 2 (DUMP=a-b,out+a-b for frames)
