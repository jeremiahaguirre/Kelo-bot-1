Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/std-blender-kelo (draft PR #141), head after this note; main merged at 35a2e8f0. Adult/model switches still OFF.
Earlier work (platform walk-through, feet on drawn surfaces, adult proportions): see git log and GEMINI.md section 3.

Done (2026-12-15, third machine)
- d0a424f7 AAA criterion 4, walk/stop/climb-out snaps. Live before (built site, recorder below): set-off foot 35-38 cm in one frame, stop 48-54 cm, cab climb-out re-plants 10-15 cm. After: walk 0 snaps over 5 cm except running-touchdown knee pops (below). kelo-mocap.js sets the cycle phase in the handover frame; kelo-ik.js late lift-off lets go over the rest of the swing (F.liftP), airborne foot continues from where it is when the settle step takes over (F.src/F.tx), feet unlocked while keloClipRoot glides him. tests/kelo-smooth-poses.test.js (fails 3/3 without: 43-47 cm, 16-17 cm).
- 54ce9298 merged fix/std-blender-vehicles e2ddc27 (dumptruck.glb anchors/controls).
- bb72acde, e0b2b4c7 js/kelo-cab.js (after cabs.js in index.html): hip joints on mark_hpoint, hands on grip_L/R hung on controls.steering, right foot throttle->brake (keloMotion.acc < -0.6), left on floor_heel, climb in/out by step_1/step_2 facing the cab with right hand to grab_L. kelo-ik.js: ride lean (up to 0.3 rad, eased) when grips are past reach; pedal IK fades from its last targets instead of dropping in one frame (old snap, every vehicle); code-made cab pedals skipped in an anchored cab; cab step = floor on the way down. tests/kelo-cab.test.js reads anchors from the GLB: hip 0 cm, hands <3 cm (wheel turned too), steps, 0 snaps (fails without: 32 cm).
- Live (adult, built site, dump truck): anchors on all 5371 riding frames; hip to H-point median 2.3 cm, max 5.2 cm (vehicle bob). 0 page errors; npm run smoke 0 errors; affected tests 39 files passed (before e0b2b4c7), then kelo tests 23/23.

Open findings (measured, not fixed)
- Anchors vs adult Kelo (vehicles-models machine): throttle ankle target ~10 cm and heel rest ~5 cm past his leg from mark_hpoint; grab_L ~18 cm past his arm from the steps; grips ~1% past full arm. Tests assert reach-limited and print the shortfall; tighten to <2 cm once anchors move (tests/kelo-cab.test.js comments).
- Getting in while still walking: the walk cycle is cut in about 3 frames (animations.js a.speed damps at 30/s once riding) -> hand jump 23 cm live at boarding. Not fixed.
- Running touchdown: one-frame knee dip 5-10 cm (rKnee, neighbours 1-2 cm) at u wrap; pre-existing, cause not found.
- Hitches of 135-220 ms at every boarding (driveVehicle/renderVehicles3D) cause big one-frame pose moves: criterion 1 (performance machine).
- Pick-up: one 19 cm head jump seen once at the first pickup after load; not reproduced in 3 later runs. Unverified.
- js/cabs.js still builds its code-made dash/wheel/pedals inside the GLB cab (duplicates; vehicles-models/cabs owner).

Next
1. Fix the boarding walk-cut (js/animations.js finishKeloPose speed/walkW when riding starts), measure with the recorder, add to tests/kelo-smooth-poses.test.js.
2. When the vehicles-models machine moves the anchors, tighten tests/kelo-cab.test.js; more cabs: keloCabOf works for any vehicle with userData.anchors.hpoint (check per-cab step/grab sides).
3. keloFloorAt -> world-integrity's shared ground function when the coordinator sends the commit; rerun tests/kelo-feet-surface.test.js. Platform collider -> its bounds pipeline; rerun tests/station-platform-walk.test.js.

Waits on: feet on snow and the one live walk proof (snow fix); adult/model switches: Jeremiah.

Commands
- node --test tests/kelo-smooth-poses.test.js tests/kelo-cab.test.js tests/kelo-feet-surface.test.js tests/kelo-model.test.js
- Live recorder (scratch, not in repo): Playwright, renderer.render replaced by scene.updateMatrixWorld (render-free gives 60 fps; without the matrix update hand targets go stale), keloEveryFrame hook records joint world/local positions, keloApplyIK wrapped for pre-IK angles; scenarios walk / setCarriedObject up+down / driveVehicle(dump truck). Snap metric as in the tests.
