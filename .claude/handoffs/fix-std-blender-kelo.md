Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main last merged at 2883ac8. Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (dafc718). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (take vehicles2's `rs.oarNext` / boatOarFrame lines: boatOarFrame already has the rowboatOarPose branch). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #9; live = trial, free will paused, 0 page errors every run)
- cca6515 snowmobile hips off the seat (largest error): cause found live. The driving code moves the snowmobile 111-286 cm in ONE 17 ms frame while he rides (6 such frames in 4 of 12 runs); js/motion.js keloSmoothRoot took it for his own pop and eased him after it (hips 149-286 cm off for ~130 frames, caught 2 of 16 runs). Now no pop smoothing while he rides a cab with anchors. Test in kelo-cab (vehicle moved 2.4 u twice): 286.4 cm -> <1, fails without. Live 12 runs with fix: hips <=4.1 cm at those frames.
- adace8f dozer: hand lets go of the grab handle stepping off the top step (u 0.5, was 0.65), reaches it by 38% getting on: out 11.6 -> 8.8, in 9.0 -> 7.3; dump truck out 8.8 -> 7.0. Trial kelo-cab 29/29.
- 8a6ca39 (cfa560d live check): live snowmobile boarding hand was 15-27 cm/frame: an arm raised in front leaked through while the reach weight ramped in (0.15, 0.3...), and the start point was read mid-frame. Now climb hands start at the palm shown last frame (keloCabShownPalms, read in the updateVehicles wrapper) at full weight, held from the boarding frame; the non-door hand eases to the clip's arm over 20%. Sandbox (mid-walk test now carries something, arms in front): 14-16 -> 2.5-6.8 cm in 5 cabs; live snowmobile 3.4-4.5 cm (3 runs). Trial kelo-cab 31/31.
- Rowboat (coordinator q. b): live he faces the BOW (+x), as the model's layout does; L/R marks are named for a stern-facing rower, arms crossed in 100% of rowing frames. Exact rowboat.py change sent to the coordinator (mark_grip names swapped per oar, mark_foot_L at -z; oar nodes and stroke unchanged). Verified live with SWAP=1: crossed 243 -> 0/783; rowing gap L 0.4/7.0 -> 0.1/5.7, R 1.6/13.3 -> 0.6/3.5 cm (median/max).
- Tandem/row-crop out-hand recheck: 14.1 cm on a 50 ms frame / 18.3 on 67 ms (= ~4.7 cm per 17 ms, sandbox 5.0/5.7): frame length, no snap (old 49.5/35.6).

Next
1. When the rowboat GLB with swapped marks lands: add rowboat to CABS in tests/kelo-cab.test.js, rerun SWAP-free: node scripts/live-row.cjs _site 2.
2. Canoe/kayak live rerun with dafc718 marks (legs/sides/paddle reach), and the same facing/crossing check (live-row.cjs can be pointed at them).
3. Row-crop riding hand gap 10.7/7.4 cm at speed 8.7 (WORST run), riding hips 0.3/2.7: look if it repeats.
4. Hot-air balloon mount/dismount not measured.

Open findings (for others)
- Driving machine: the snowmobile pops 1.1-2.9 m in a frame while driven; 2 of 20 snowmobile runs never boarded (n=0); tandem and row-crop drives returned false ("The way is blocked", 2026-12-15 trial).
- Live residual: snowmobile seated hips 2-4 cm off at pitch ~0.4 for a few frames (run max 4.1).

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected
- Trial: npm run build:site; node scripts/live-sled.cjs _site 12 ; node scripts/live-cabs.cjs "Snowmobile" ; SWAP=1 node scripts/live-row.cjs _site 2 ; WORST=1 node scripts/live-cabs.cjs "Tandem Vibratory Roller,Row-Crop Tractor"
