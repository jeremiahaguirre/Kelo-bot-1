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
| boom -1.5, 2.55, 0 | userData.boom | nobody moves it; no job uses the boom |
Straps, chains and lamps: no script reads any. The lamps only glow by their material.
