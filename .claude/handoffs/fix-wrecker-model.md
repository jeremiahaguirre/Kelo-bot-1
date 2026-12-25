# Recovery truck model #1, branch fix/wrecker-model (from 6b0177f). NOT live, no PR
## 1. Today's truck, and what the scripts read from it (metres, +x its nose, -z its left)
Pictures: fix-wrecker-model/before.jpg, before-work.jpg. Drawn in code (js/towtruck.js), 32,836 triangles, 42 draws, 10.25 x 3.86 x 3.22 m.
What is wrong to the eye: a hood of one block, no lamps to speak of; the boom is a plain beam lying on a black cone, its rope hangs beside nothing; no winch, no outriggers, no chains; flat plates over the back wheels in the air; the grab bar stands in the door's way (it is at x 1.47, the door's free edge); the turret is black; the cab has no wheel of its own.
| read | where | by |
|---|---|---|
| wheels FL, FR 3.55, 0.55, -/+1.04; R1 -2.25, R2 -3.6 (radius 0.55) | userData.wheelRadius, steer | js/vehicles.js, js/driving.js, maintLiftPose |
| lift -4.6, 0.75, 0; angle WRECKER_LIFT stowed 1.35, down -0.236, up -0.112 (rotation.z negative) | userData.lift | js/maintenance.js maintLiftArm |
| liftReach on lift, x -0.2 in, -1.4 out (WRECKER_REACH) | userData.liftReach | the same |
| cradles' tops 0.42 m up, 2.95 m from the hinge | WRECKER_LIFT_TOP | maintLiftPose |
| two levers a side, knobs at -4.45 -/+0.06, 1.13, -/+1.3 | WRECKER_LEVERS | maintLiftPlace: his hands |
| door hinge 2.9, 0, -1.22, front; handle 1.56, 1.34; pull 1.68 to 2.15 | userData.door, doorHinge | js/cabdoors.js row wrecker, js/boarding.js |
| seat 1.95, 2.03 (cushion), -0.5; H-point 1.90, 2.13; steps 1.62, 0.615 and 1.015, -1.4; bar 1.47, 2.2, -1.28 | userData.seat, anchors | js/kelo-cab.js (KELO_GRAB_BARS wrecker) |
| cabDrawn 'wrecker' | userData | js/cabdoors.js, js/kelo-cab.js; js/cabs.js then builds a wheel and a dash of its own in it |
| filler 0.35, 0.95, -/+1 | FUEL_FILLERS | js/fuelhose.js (a ray from the side finds the skin) |
| outline | all meshes | js/vehiclesolid.js, parkBody, drvSize |
| boom -1.5, 2.55, 0 | userData.boom | js/machinepark.js parkBody reads its lowest point (under 2.4 units: it counts to the truck); nobody moves it, no job uses it |
| tanks, steps, low down between -1.6 and -0.75 | outline | js/garagehall.js HALL_COLUMNS: the rolling lift's forks go in there: keep it open |
Straps, chains and lamps: no script reads any. The lamps only glow by their material.

## 2. Done
- tools/blender/vehicles/wrecker.py -> wrecker.glb: 18,531 triangles near, 559 KB (572,396 bytes: 1 KB under the limit), 10.25 x 3.75 x 3.22 m; body 2.44 m wide as a real 25-ton wrecker's; the rest est.
- Moving nodes: door, lift, liftReach, boom, boomExt, ropes, lines, hook, outrig_L/R, jack_L/R; js/towtruck.js wreckerBoomPose(u, {lift, out, drop, legs}) sets boom and legs. NO JOB CALLS IT: the boom at work on the sheet was set by hand.
- The stand-in in js/towtruck.js has the same parts, door and tanks. Lamps glow by themselves (glow_* materials), as before.
- js/vehicleglb.js vglbCabTakes, flag cabFile: he holds the file's wheel; js/cabs.js puts no second dash in. The low-loader needs it too (its owner).
- js/garagehall.js hallColumnsPush: he went back into the handle of a lift column he had just rolled, and gave the job up when that took him over 40 s.
- FUEL_FILLERS wrecker 0.8 (the tank stands there now).
## 3. Measured, start 6b0177f against now
| | start | now |
|---|---|---|
| getting in / seated / out, touches past 3.5 cm (seed 7) | 0.47 / 2.30 / 0.37 s | 0.20 / 0 / 0.17 s |
| door turning without his hand | 0.07 s (seed 11: 0.10) | 0.13 s |
| pickup towed in, without LA / with LA | 135 / 169 s | 136 / 169 s, same places |
| refuelled at the depot | 93 s | 92 s |
| what driving measures (len, cx, turnR, half) | 16.403, -0.009, 10.17, 2.576 | the same |
| draws and triangles of the yard picture, High | 143, 117k | 160, 83k |
| its share of that picture, High both orders / Low | | -2.3 % and -1.6 % / -0.3 % |
After the tow, "into the hall" fails in that script on both. Tires in the hall: neither came to its end in the script's 900 s, both stand at the same step; now 0.2 s of door touch as he gets out there (start under 0.05).
Old save (live-old-save-park.cjs, 11 vehicles): none lost or moved, 0 page errors. smoke: 168 models, 0 page errors. build:web ready.
test:affected from 6b0177f: 38 files, 825 pass, 7 fail, all 7 in vehicle-holds and the same at 6b0177f (so are combine and low-loader in vehicle-budget).
## 4. NOT checked
Towing by the rear axle, a heavy truck on the lift, other skins, a tire job to its end, full npm test, a phone, frame time in LA. He was not watched at the levers and straps one by one (the tow ran through, its touches in things 0).
## 5. Tools (this folder; paths are this session's scratchpad)
towjob.cjs, care.cjs (refuel), hall5.cjs (tires), dims.cjs (outline and size) are EXTRA= parts for trial-eightysixth/last-round/solid-high.cjs (its ./pc-jobs.cjs is not in the repo: only LATE needs it). live.cjs: the pictures in the game. scripts/vehicle-sides.cjs has FN= and POSE= now.
Sheet for Jeremiah: fix-wrecker-model/sheet.jpg.
