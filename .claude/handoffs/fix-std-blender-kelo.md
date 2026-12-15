Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 494799b (main 7c39e24: plant models, town lights). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 (da61668) + origin/fix/std-blender-vehicles (b309e7b). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (keep vehicles2's `rs.oarNext` lines); GEMINI.md (any side). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #12; live = trial, free will paused, discoveries stubbed in the probe)
- 7061a9c Balloon standing-basket path (js/kelo-cab.js; mark_stand, no hpoint): soles on the floor mark, facing between the blast-valve and vent-line grips (the vent line is 28 cm behind the basket middle, past the 16 cm the arm IK reaches behind him), a hand on each carried by its control; in/out side-on along the long wall: toe hole, hips up outside the rim, inside leg over (astride), outside leg over, down; each foot hangs under its hip at the rim and lifts over the rim top (KELO_BASKET in kelo-cab.js; rim/wall from balloon.py). js/kelo-ik.js: no hip drop while climbing out (sank 18.6 cm).
- c60c682 Boarding any cab: keloApplyPedals runs while riding/climbing out, climb targets at full weight (before, the feet waited ~40 frames for the leg IK to fade, then jumped 21-30 cm live).
- ffd8729 Climb feet start where drawn last frame (keloCabShownPalms keeps ankles); long first stretch gets more time (first step 1.5 shares; lead foot up to 85% of a long stretch). Combine mid-walk boarding 20.2 -> 6.0 cm a frame.
- Tests (tests/kelo-cab.test.js, all fail before): 2 balloon tests (soles 0.2 cm, hands 0.0, no leg under the rim top, max 8.8 cm/frame), feet on the climb from frame 10 (dump truck 45 -> 0, balloon 37 -> 0), mid-walk boarding checks feet + balloon. kelo-cab 31/31 (6 skipped, GLBs not here). test:affected: 76 files, only drive-board-heading fails (pre-existing, fails at 494799b too; fix on vehicles2).
- Live (trial, scripts/live-balloon.cjs): flying hands 0.2 cm median from both grips (max 1.2-3.1), soles 0.1-0.2 cm, root 0-0.1 across; no first-frame boarding snap; 0 page errors (5 runs that boarded).

Next
1. Balloon, live run that a brain idea interrupted (drive returned undefined): 12.7 cm left-hand snap about halfway through the climb out (keloCabGrabOut, js/kelo-cab.js), climb out cut short with an 18 cm whole-body move, one flying frame with soles 10.5 cm under the floor (long frames: probably the balloon moved after his pose). Repro: `DUMP=out+120-140 node scripts/live-balloon.cjs 2` in the trial.
2. Boarding foot speed live: 11-17 cm/frame around in-frame 43 (start -> toe hole stretch; sandbox max 5.7). Check the start distance from boardingSpot.
3. Row-crop throttle foot 5.5 cm live (old item): sandbox knees have rotation y/z 0 while riding; live unverified. keloApplyPedals keeps knee.rotation.y/z (the arm IK zeroes the elbow's); instrument knee rotations in the trial copy of scripts/live-cabs.cjs (REC.pend.info) with `WORST=1 node scripts/live-cabs.cjs "Row-Crop Tractor"`.
4. Plant-discovery feet: not reproduced (machine #11, 7 runs); not retried.

Open findings (for the driving machine)
- The balloon rises ~78 cm while he is still climbing in (vehicle y 13 -> 91 cm over the first 50 boarding frames): it should wait (keloCabBoarding).
- Mid-flight the balloon moves 12-23 cm in single frames (vehicle position jumps, some 250-333 ms frames).
- Probe: "Out of propane" stops some flights though v.fuel = 100 (probe setup, unchecked).

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected
- Trial: npm run build:site; node scripts/live-balloon.cjs 2 (DUMP=a-b,out+a-b for frames)
