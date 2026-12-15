Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 3aadde4 (main 414b4d7). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 (5778893) + origin/fix/std-blender-vehicles (b309e7b). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (keep vehicles2's `rs.oarNext` lines); GEMINI.md (any side). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #13; main merged at 3aadde4; live = local trial, free will paused, NEAR=6 setup aid)
- 3b32b0c Boarding side: js/vehicles.js boardingSpot stands him 1.9 u out on the model's -z side; the balloon's toe hole and the helicopter's skid step are on +z, so he climbed over the rim and through the basket. js/kelo-cab.js now wraps boardingSpot: the spot is mirrored to the steps' side (water vehicles untouched). Test "the spot he walks to for getting on is on the side of its steps" (16 cabs; failed for balloon + helicopter before). Trial kelo-cab 53/53; test:affected 76 files, only drive-board-heading fails (pre-existing).
- Live balloon after the fix (3 boarded runs): boarding feet max 9.4-10.3 cm/frame, no longer on the start->toe-hole stretch (before 10.4-11.7 there, 12 frames running); root max 2.5-4.9 cm (before up to 9.7).
- bd57a43, 978e7a0 probes: live-balloon NEAR=<m>, owners (who holds his hands in the climb out), around (frames round each snap); live-cabs records kneeL/kneeR y,z and pw.

Next
1. Balloon climb-out hand snap: seen twice (12.7 cm, then 61.3 cm left hand at ~u 0.46, run interrupted by a "bird feeder" project idea, b5 run 2); not seen again in 2 later interrupted runs with the owner record (keloCabGrabOut held his hands throughout). Repro: `NEAR=6 node scripts/live-balloon.cjs 4` in the trial and read res.around.
2. Row-crop throttle foot 5.6/4.2 cm live (WORST=1): knees y/z are 0 and pw 1 at the worst frames, so the knee idea is ruled out; target 1.8 cm inside full leg length (reach ok); steady over consecutive frames at speed 1.61 while the tractor was stuck turning (turn-gave-up). Sandbox feet 0.0. Next: record the throttle pedal's rotation and when pedalT was taken vs the vehicle/pedal update.
3. Balloon: the door hand holds the rope handle out; the other hand's reach fades from the grip by u 0.16 (by design, check it looks right).
4. Plant-discovery feet: not retried (machine #11: 7 runs, not reproduced).

Open findings (for the driving machine)
- The balloon rises while he is still climbing in (live again: vehicle y 13 -> 190 cm by boarding u 0.3): it should wait (keloCabBoarding).
- Wind crash during the climb out throws his whole body 41-58 cm in a frame (crashInWind).
- Mid-flight the balloon moves 12-23 cm in single frames (vehicle position jumps, some 250-333 ms frames).
- Probe: "Out of propane" stops some flights though v.fuel = 100 (probe setup, unchecked).

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected
- Trial: npm run build:site; node scripts/live-balloon.cjs 2 (DUMP=a-b,out+a-b for frames)
