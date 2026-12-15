Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main last merged at 2883ac8 (not re-merged this round). Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (driving.js conflict: take vehicles2's DRV_WIDTH_M with tandemroller 1.31). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js (driving machine owns them).

Done (2026-12-15, machine #6; sandbox tests, NOT yet checked live)
- 5377116 hips on a banked/pitched seat: keloCabSeatRoot lowered by hip height in the model frame and updateVehicles then subtracted his own tilt too (tilt counted twice: 27 cm at 0.3 rad bank, 11 cm at 0.12 pitch); finishKeloPose also eased his tilt while riding (7.6 cm alone). Now exact. Ultralight banking 0.45/pitch 0.12 at 11 m/s: hip max 44.2 -> 0.00 cm. This is the likely cause of Next-1 of the last handoff (in-flight hip 13-25 cm).
- c8f9eff getting on mid-walk: riding, his ground speed fell at 30/s and flipped walk->stroll in a frame (arm swing 18 cm). Now 6/s; door hand to grab handle over 32% of the climb (was 25%, 10 cm/frame at the dump truck). Fastest hand move, first second, 4 cabs: 17.8-18.5 -> 3.8-7.1 cm.
- a2f1f75 running knee: cycle calls a foot planted while the captured ankle is 6-10 cm up; IK pulled it down, leg went straight a frame at touchdown/toe-off. Planted feet in the cycle keep the captured height when higher (js/kelo-ik.js). One-frame planted-knee straightening 4/5/7/9 u/s: 0.30/0.30/0.57/0.47 -> 0.02/0.05/0.00/0.00 rad. Lowest sole per stance 0.4 -> 0.6 cm at 7-9 u/s (ankle-height metric, toe roll included).
- cc456e7 snowmobile mount: C.straddle (foot marks both sides >25 cm out); climb goes step -> standing over the saddle (keloCabOverRoot) -> seat, reverse out; crossing foot lifts, crosses 10 cm over the cushion (keloCabOverSaddle). Right leg inside saddle/tunnel: 9.6 in / 12.3 out -> 0/0 cm.
- Tests: kelo-cab 23/23, kelo-run-knee 5/5, test:affected passes. Full npm test NOT run.

Next
1. Live-check the four fixes once (trial merge above; WORST=1 node scripts/live-cabs.cjs "Home-built ultralight airplane,Dump Truck,Combine Harvester,Snowmobile"): in-flight hip/hands, 'in' hand move, snowmobile mount. Running knee: kelo-live-check, knee angle per frame while running.
2. Snowmobile left leg: its knee folds inward while he stands over the saddle, 3.4 cm into the pad getting on, 7.4 getting off (out was 7.4 before too). The IK knee pole (js/kelo-ik.js keloApplyIK, _ikPole from hip.rotation.y) should splay outward when astride. Test: kelo-cab "snowmobile: the leg swung over" logs "in near"/"out near".
3. Rowboat retest on fix/std-blender-vehicles 141caf8 (1.52 m beam, oarlocks +-0.72 m): rowing pose and hands.
4. Kayak legs-out sitting pose (coordinator): canoe/kayak models on fix/std-blender-vehicles 7fd7151 (seat, mark_hpoint/eye/foot/step, mark_grip_L/R on the paddle). Note C.straddle must stay false for boats (foot marks inside the hull).
5. Mixer seat = dump truck's seat; dozer seat cushion is now 1.88 m (coordinator): check seat fit/headroom with tests/kelo-cab.test.js CABS once those GLBs are on a branch.
6. Tandem out-hand 49.5 / row-crop out 35.6 cm (older runs; last round out max 19 cm).

Waits on: driving machine for the 4WD lake bay, manPlan hitches, stale self-box in the first riding step, paddle stroke.

Commands
- node --test tests/kelo-cab.test.js tests/kelo-run-knee.test.js   (npm ci first)
- npm run test:affected
