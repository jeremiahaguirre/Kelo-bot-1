Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 35a2e8f0; fix/std-blender-vehicles merged at 9f58c14 (one direction: vehicles -> kelo). Adult/model switches still OFF.

Done (2026-12-15, fourth machine)
- f6a1115 js/cabs.js: a Blender cab present (anchors.hpoint) hides the code-made cab root (wheel, levers, pedals, dash, js/cabdetail.js detail); his hands are js/kelo-cab.js's there. (cabdetail mirror still renders: small waste.)
- 5d39b7a js/kelo-cab.js rewritten for every cab: seat slides forward on a 15 cm rail until his legs reach (keloCabSlideSeat; the body_seat mesh moves with it), hands on grips / excavator joysticks / heli cyclic (R) + collective (L), feet on throttle/brake, travel or anti-torque pedals, heel rest; every step_N, door on either side (C.side), feet placed on each tread (keloCabClimbFeet), clip lift off while climbing (js/animations.js keloCabOwnsRoot). FIXED a real bug: keloLeft* limbs hang on the vehicle's +z (driver's right): hands and feet were crossed in the dump truck.
- 5d39b7a js/kelo-ik.js: torso push-out for reach targets now continuous; a let-go reach target is held in his own frame while it fades (pickup climb-out hand jump 42 cm -> 0).
- e3799bb row-crop tractor (grips on the drawn steeringWheel), c46716d snowmobile (handlebar, running boards).
- tests/kelo-cab.test.js: all 12 GLBs (dump, combine, grain, 4WD, row-crop, excavator, roller, tandem, forklift, pickup, heli, snowmobile), 13/13 pass. Seat slide cm: dump 7.8, row-crop 13.4, combine/4WD 1.5, rest 0; hip, hands, feet 0.0 cm; steps sole <=2.2 cm up, <=1.4 down (thresholds 3 cm across / 2.5 cm sole); 0 snaps. test:affected 7 files pass. Full npm test NOT run.
- scripts/live-cabs.cjs (built site, adult). Live, once per frame, median/max cm: dump hip 1.4/3.7 hands 4.3/43 feet 0.8/19; combine 2.2/10, 1.8/77, 1.4/19; grain 2.9/18, 4.2/51, 1.7/24 (pass 1, per render); excavator 0.2/3.7, 3.0/21, 0.2/2.3; soil roller 0.2/3.7, 2.4/35, 0.2/2.2; forklift 1.8/19, 2.6/28, 1.0/20; pickup 2.2/18, 3.7/42, 1.8/29; tandem 3.0/137 (!), 3.1/120, 1.4/116; 4WD only 37 frames 9.9/9.8/6.2; snowmobile 5.1/8.8/4.2. 0 page errors.

Next
1. Live maxima: find which frames give 20-140 cm (likely the ease-in at ride start and the tandem roller 137 cm hip, maybe a rebuilt mesh / keloCab cache on an old mesh). Record frame index + clip phase in scripts/live-cabs.cjs REC.pend; fix; rerun.
2. Row-crop tractor live: GLB never applies, console "[vehicleglb] steeringWheel: no drawn part to hang on" (js/vehicleglb.js:168). Suspect js/cabs.js cabBuild hiding the drawn wheel (userData.steeringWheel=false, cabs.js ~187) before the GLB loads; check, else send to the vehicles-models machine.
3. Helicopter live: no anchors, no warning: check which builder makes the "Helicopter" vehicle mesh and whether vglbWrapBuilder(helicopterModel) is used for it.
4. 4WD and combine: steps live sole 5-7 cm at step 1 (harness 2.2); dump step 1 sole 8.7-11.6 live (harness 0.7).
5. Ultralight: resized at 42f20a2 on fix/std-blender-vehicles: merge the branch head, add 'ultralight' to CABS in tests/kelo-cab.test.js and to scripts/live-cabs.cjs.
6. Then: boarding hand jump 23 cm + hitch 135-220 ms (js/animations.js finishKeloPose speed when riding starts; driveVehicle/renderVehicles3D), then the running-touchdown knee dip.

Open findings (for the cab machine)
- Dump truck grab_L 21.8 cm past adult reach from the steps. Seat meshes include passenger/trainer seats (they slide too): a separate driver-seat node would be cleaner. Row-crop pedals far (13.4 cm slide).
- Snowmobile mount is a step-up, not a leg over the seat.

Commands
- node --test tests/kelo-cab.test.js   (prints one "# CAB" row per cab)
- npm run build:site && node scripts/live-cabs.cjs ["Dump Truck,Excavator"]
