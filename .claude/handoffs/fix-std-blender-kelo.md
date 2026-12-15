Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main last merged at 2883ac8. Adult/model switches still OFF.
Live proofs need a LOCAL trial: kelo + origin/fix/std-vehicles2 + origin/fix/std-blender-vehicles (dafc718). Conflicts: driving.js (take vehicles2's DRV_WIDTH_M block, tandemroller 1.31); vehicles.js ~711 (keep the paddle-stroke line, then blender-vehicles' `} else if (rowboatOarPose)` branch). Never push it.
Do not touch driveVehicle, js/manoeuvre.js, js/driving.js, machinepark.js, vehicles.js (driving machine).

Done (2026-12-15, machine #8; live = trial, free will paused, 0 page errors)
- Mount/dismount snap (coordinator item): cab vehicles do not snap drawn: largest root move/frame on/off dump truck 2.6/4.1, pickup 3.6/4.2, snowmobile 2.8/3.5, bicycle 5.0/8.5, rowboat 4.3/4.2, canoe 2.2/2.2, skateboard 7.2/5.8 cm; the 119-208 cm jump is botPos only. driveVehicle needs no change (reported).
- e8baddd e-scooter: stepOnScooter/stepOffScooter had no root keys (a clip-level `root: 1` is ignored), 54.6/47.7 cm jumps -> 0.8 s glide, 5.5-6.9/4.6-5.1 cm (50-67 ms frames; 17 ms frames 0.8-2.7). Test in kelo-smooth-poses: every riding act's in/out clip must glide root.
- 29f3d22 on a slope he tilts with the seat (vehicles.js gives 0.65 of the pitch; kelo-cab.js now sets rot.x from the wrap's up). Sandbox snowmobile 0.3 rad: 2.6 -> 0.0 cm. Live 10 runs: hips <=3.6 cm from H-point, seated legs <=0.6 cm in saddle (pitch to 0.33); before: 1.1-4.1 cm at 0.2-0.33.
- cfa560d no grab handle (snowmobile, ultralight): both hands to the grips over the whole climb; sandbox getting-in hand step 6.6/6.0 -> 2.9/2.8 cm (assert <4). Not yet checked live.
- 9f2051d dozer grips hang on the joystick whose own *_grip mark is at the same spot (were on the body). Cab test: CABS + canoe, kayak, mixer, dozer (skip without GLB); paddles/oars built as moving parts (anchorOn), oars swept about Y. Trial: 28/29 pass.

Next
1. Dozer getting out: hand 11.6 cm in one frame at u 1.00 (rHand, end of keloCabGrabOut / reach release, js/kelo-cab.js ~400); getting in 9.0. Run on the trial: node --test --test-name-pattern=dozer tests/kelo-cab.test.js
2. Rowboat: add to CABS once its new GLB merges (this branch's old rowboat.glb fails the sides check). On the new GLB only the sweep fails: hand 3.4 cm behind the oar (limit 2). Coordinator question (b): L marks at +z (cab right) on a backwards-facing rower: check live which hand holds which oar and answer.
3. Handoff old item 5: tandem out-hand 49.5 / row-crop out 35.6 cm (old runs): WORST=1 node scripts/live-cabs.cjs "Tandem Vibratory Roller,Row-Crop Tractor".
4. Live check of cfa560d: snowmobile boarding hand (was 10-15 cm/frame): node scripts/live-cabs.cjs "Snowmobile".
5. Canoe/kayak live rerun with dafc718 marks (old item 1): legs/sides/paddle reach.

Waits on: vehicles-models GLBs merging for canoe/kayak/mixer/dozer/rowboat in CABS; driving machine for oar pose order (rowing hand one frame behind).

Open findings
- Twice in 9 earlier live runs (with 29f3d22) his hips were 46.5 and 70.7 cm off the snowmobile H-point for up to 68 seated frames, at pitch 0.2-0.36; not seen in the 10-run batch; cause not found (not proven to be 29f3d22). scripts/live-sled.cjs logs drift/corr/rk to catch it.
- Hot-air balloon mount/dismount not measured (probe never boarded it).

Commands
- node --test tests/kelo-cab.test.js tests/kelo-smooth-poses.test.js ; npm run test:affected
- On the trial after npm run build:site: node scripts/live-snap.cjs _site "Electric Scooter,Dump Truck" ; node scripts/live-sled.cjs _site 5
