Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; fix/std-blender-vehicles merged at 9ae0f30 (one direction). Adult/model switches still OFF.
Live proofs need a LOCAL trial merge of fix/std-vehicles2 (board only at the door 59061956, heading a19e8eb): never push it.

Done (2026-12-15, fifth machine)
- 417d874 js/kelo-ik.js: ride reach targets eased in his own frame (hands trailed grips by speed/24: 20.3 cm at 6 m/s -> 0.0).
- 417d874 js/motion.js + js/kelo-cab.js keloCabBoarding: vehicle neither moves nor turns while the drive clip's climb-in plays.
- 417d874 js/kelo-cab.js: climb hands start on the shown palm (keloCabPalmNow), go round his body (keloCabArc, way kept per path); grab let go eased from 65% of the way out. Boarding first-frame hand 14-31 cm -> 0; out 13-27 cm/frame -> <=8.7.
- 38eea9e he turns from his walk-up facing to the cab over the first 20% of the climb (was 57 deg off on the steps).
- 997e532 ultralight: stick (R) + throttle (L), rudder pedals, seat slide 10.1 cm; keloCabOf finds anchors nested in the build mesh.
- 4af9103 reverted my driveVehicle heading line (same as fix/std-vehicles2 a19e8eb); tests/drive-board-heading.test.js FAILS on this branch alone, passes with fix/std-vehicles2.
- tests/kelo-cab.test.js 16/16 (12 cabs + ultralight, hands at speed, hand step <9 cm, facing, nested anchors, vehicle still while boarding). test:affected passes. Full npm test NOT run.
- Live (scripts/live-cabs.cjs on trial with vehicles2, 0 page errors), riding med/max cm hip/hands/feet: dump 1.5/10.7 0.3/4.2 0.9/4.2; grain 5.6/7.0 0.3/1.8 3.0/3.7; excavator 0.2/3.7 0.2/1.8 0/2.2; soil compactor 0.7/17.5 0.3/3.4 0.2/9.5; forklift 1.5/16.5 0.3/3.8 0.8/7.2; helicopter 5.3/20.2 0.6/5.7 0.5/7.4; snowmobile 3.6/6.1 0.3/1.6 1.6/2.8. (Was up to 137-161 cm: boarding 15-73 m away + an interleaved return-home drive.)

Next
1. Ultralight live: hip 59-62, hands 69-77, feet 63-81 cm off (constant offset: likely the build miniature's scale vs anchor units in keloCabOf/keloCabWorld; js/kelo-cab.js keloCabOf, js/buildmodels.js:687).
2. Combine, 4WD, pickup: driveVehicle returned false on the trial (state.lastDriveFail / mood); combine and 4WD step soles -25..-150 cm then (he was taken down mid-climb). Find why the drive refused (fix/std-vehicles2 keloCantReach?) - ask the driving machine if it is theirs.
3. Vehicle still moves 19-48 cm in some boarding frames on the trial (dump 41.8 cm in a 300 ms frame, tandem 48.5, compactor 27.5, excavator 19.1): find what moves it before the climb clip starts (keloCabBoarding is only true once the drive clip is 'in').
4. Hitch: boarding longest frame 300 ms (dump, once), forklift riding frame 3950 ms. Timed game functions showed nothing >5 ms in long frames: profile those exact frames.
5. Tandem out-hand 49.5 cm (one run, not seen in the last), row-crop out 35.6 cm: check with the out-phase u in the live script.
6. Knee dip at running touchdown. 7. Snowmobile leg-over mount (tools/blender/vehicles/README.md, 9a34930). 8. Rowboat retest on fix/std-blender-vehicles 141caf8 (1.52 m beam, oarlocks +-0.72 m, oars stowed when parked): rowing pose and hands.

Commands
- node --test tests/kelo-cab.test.js   (one "# CAB" row per cab)
- git checkout -b trial/x && git merge origin/fix/std-vehicles2 && npm run build:site && WORST=1 node scripts/live-cabs.cjs ["Dump Truck,Excavator"]   (local only)
