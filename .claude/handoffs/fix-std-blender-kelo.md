Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 192022c (buildings branch). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (b309e7b). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, set tandemroller 1.31); vehicles.js boat oars (keep vehicles2's `rs.oarNext` lines); GEMINI.md (any side). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #11; live = trial, free will paused, 0 page errors every run)
- 4d26bb5 js/kelo-ik.js keloIkEaseOwn + js/kelo-clips.js keloClipRideReach (.ol/.or): a riding hand's reach point is carried by the control it holds (kept in the control's frame); only a jump or a sudden start (carry > 2x last + 1.9 cm, or > KELO_IK.carry) is eased. Cause found live: the row-crop wheel spins back fast after a turn and the eased point lagged (lag 15 = hand gap 15).
  kelo-cab test: new "spun back to the middle" phase, 3.0-6.5 cm without, 0.0-1.4 with; 26/26 (6 skipped, GLBs not on this branch).
  Live row-crop hands max: 15.0 before; 12.7 with 4d26bb5; 5.2-5.5 (3 runs) with 4d26bb5 + a vehicles.js change (wheel turned before his pose, like boatOarsBeforePose) applied by the driving machine as 6c72207 on fix/std-vehicles2 (not re-measured live with it there). The residual was one frame of order (gmove).
- 0e977fd scripts/live-balloon.cjs (new probe) and a kelo-cab assert: feet on pedals at a truck's speed (0.0 cm, all cabs).

Next
1. Hot-air balloon (measured, 2 runs, scripts/live-balloon.cjs): (a) soles 6.1 cm median / 11.2 max BELOW the basket floor (mark_stand) while flying, root 0.1 cm across: lift his root (find where motion.js/kelo seats a balloon rider: grep riding root offset for balloons); (b) first boarding frame moves a foot 20-28 cm and the right hand 14-16 cm (snap at 'in' start); (c) hands never on the blast-valve/vent grips (117-148 cm): balloon.glb has mark_blast_grip, mark_vent_grip, mark_stand, mark_step_1, mark_grab_1 but js/kelo-cab.js only takes cabs with mark_hpoint -> add a standing-basket path (stand, grips, step, grab). Each with a failing-first test in tests/kelo-cab.test.js.
2. Row-crop throttle foot: steady 5.5-5.7 cm off pedalT at sp ~1.6 live (every run, legPast -1.8/-17.9) vs 0.0 in the sandbox. Something poses the leg after keloApplyPedals live; wrapping window.keloApplyPedals from page.evaluate never ran (PG stayed unset, both _site and raw root) - unverified why; try instrumenting inside js/kelo-ik.js behind a window flag on the trial only.
3. Old item 2 (feet 9.5-14.7 cm during "Found a Concrete & Asphalt Plant"): NOT reproduced in 7 runs, 3 with noticeNewPlaces() fired mid-drive at loop frame 60/150/400 (feet max 5.5-5.7). Note: the probe's driveVehicle runs without isBusy, so noticeNewPlaces can hijack a drive (one run ended early with the discovery speech) - a probe artifact unless a real caller drives with isBusy false.

Open findings (for others)
- Driving machine: balloon run 1, getting out he moved 34.8 m in one 17 ms frame (driveVehicle returned undefined; balloon drifts with the wind) - a teleport; run 2 drive returned false. Steering: steerWant jumps (reverse-leg sign flip / moving toggle) so dampTo starts the wheel at full speed in a frame (grip 0.8 -> 8.2 cm/frame).
- tests/drive-board-heading.test.js fails on this branch alone (fix on fix/std-vehicles2).
- Earlier: boats parked mid-lake, "I can't get over to...", drives returning false (driving machine).

Commands
- node --test tests/kelo-cab.test.js ; npm run test:affected (11 files passed at 4d26bb5)
- Trial: npm run build:site; WORST=1 node scripts/live-cabs.cjs "Row-Crop Tractor" ; node scripts/live-balloon.cjs 2
- The trial copy of live-cabs.cjs had extra GT/NOTICE/RAW env hooks (not committed): GT=1 prints per-frame [i, gmove, lag]; NOTICE=<frame> fires noticeNewPlaces at that loop frame.
