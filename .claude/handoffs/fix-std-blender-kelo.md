Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 3aadde4 (main 414b4d7). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 (5778893) + origin/fix/std-blender-vehicles (b309e7b). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (keep vehicles2's `rs.oarNext` lines); GEMINI.md (any side). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #13; main merged at 3aadde4; live = local trial, free will paused, NEAR=6 setup aid)
- 3b32b0c Boarding side: js/vehicles.js boardingSpot stands him 1.9 u out on the model's -z side; the balloon's toe hole and the helicopter's skid step are on +z, so he climbed over the rim and through the basket. js/kelo-cab.js now wraps boardingSpot: the spot is mirrored to the steps' side (water vehicles untouched). Test "the spot he walks to for getting on is on the side of its steps" (16 cabs; failed for balloon + helicopter before). Trial kelo-cab 53/53; test:affected 76 files, only drive-board-heading fails (pre-existing).
- Live balloon after the fix (3 boarded runs): boarding feet max 9.4-10.3 cm/frame, no longer on the start->toe-hole stretch (before 10.4-11.7 there, 12 frames running); root max 2.5-4.9 cm (before up to 9.7).
- bd57a43, 978e7a0 probes: live-balloon NEAR=<m>, owners (who holds his hands in the climb out), around (frames round each snap); live-cabs records kneeL/kneeR y,z and pw.

- 22d41ac Row-crop throttle foot: js/kelo-ik.js keloApplyPedals turned the pedal targets into his frame by heading only; tilted with the seat on a slope the feet missed. Now his whole turn when tilted. Test "row-crop tractor on a slope" (3.8-3.9 cm before, 0.0 after); trial kelo-cab 54/54; affected 76 files, only drive-board-heading. Live (WORST=1): feet 0.0/0.0 cm (was 1.5/5.7), 0 page errors. Probe atIK showed the gap was already there at the IK (knees y/z 0, leg lengths = constants).

Done (machine #14, 2026-12-15)
- Item drive-board-heading: a7165ab's line is byte-identical to vehicles2 a19e8eb; merge-tree vs origin/fix/std-vehicles2 9f081e2 merges js/vehicles.js to exactly vehicles2's file (only js/driving.js conflicts: take vehicles2's DRV_WIDTH_M block, tandemroller 1.31). Test 1/1 here alone.
- Balloon climb-out hand snap: CLOSED, not reproduced in 5 clean runs (WIND=calm NEAR=6 node scripts/live-balloon.cjs 5): all in>loop>out, out 252-256 frames, out hands max 5.9-7.0 cm/frame, in hands <=2.6; only flag a 67 ms hitch (run 3, r 16.2 cm at u 0.15). 0 page errors. With the game's own wind 2 of 3 runs crashed (wind.js, driving machine's).
- Plant-discovery feet: CLOSED, not reproduced (DISCO=1000/2500/6000 WORST=1 node scripts/live-cabs.cjs "Row-Crop Tractor"): discovery fired riding each run, feet 0.0/0.0 cm, 0 page errors.
- Old save (main 1f2f044 build -> this branch): 0 page errors, 0 local 404, wallet/belongings/vehicles identical. test:affected 79/79 files.
- Trial now: kelo + vehicles2 (resolve driving.js) + `git merge -X ours b309e7b` (12 files conflict otherwise).

Next
- Nothing open for the Kelo rig on this branch. Full gates (npm test, build:web) only on request.

Open findings (for the driving machine)
- Wind crash during the climb out throws his whole body 41-58 cm in a frame (crashInWind).
- Mid-flight the balloon moves 12-23 cm in single frames (vehicle position jumps, some 250-333 ms frames).
- Probe: "Out of propane" stops some flights though v.fuel = 100 (probe setup, unchecked).

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected
- Trial: npm run build:site; node scripts/live-balloon.cjs 2 (DUMP=a-b,out+a-b for frames)
