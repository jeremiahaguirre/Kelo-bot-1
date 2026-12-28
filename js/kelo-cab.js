// Kelo-bot-1 — js/kelo-cab.js
// Loaded after js/cabs.js. Kelo-1 in a real Blender cab (GEMINI.md section 3 "Real cab interiors"). A cab
// model from the vehicles-models machine carries anchor points (js/vehicleglb.js userData.anchors, units in
// the model's own frame: hpoint, eye, floor_heel, grips, pedal pads, grab handle, steps) and its controls on
// their own pivots (userData.controls). Anchors on a moving part (the excavator's house) also have
// userData.anchorOn[name] = { part, pos } and follow that part. When the vehicle he rides has them:
//   - the seat slides on its rail (at most KELO_CAB.rail) so his feet reach the pedals and the heel rest,
//     and his hip joints sit on the slid H-point;
//   - his hands hold what the cab steers with: the wheel's grips (turning with it), the excavator's two
//     joysticks, the helicopter's cyclic (right hand) and collective (left hand), or the ultralight's stick
//     (right) and throttle lever (left);
//   - his feet: right on the throttle (across to the brake when he brakes), left on the heel rest; on the
//     excavator's travel pedals or the helicopter's anti-torque pedals both feet; with no throttle (combine,
//     rollers) both rest on the floor at the heel point;
//   - he climbs in up every step to the top, facing the cab, with the hand on the door side at the grab
//     handle, turns into the seat, and climbs out the same way down. Everything is eased (AAA criterion 4).
// Sides: his keloLeft* limbs hang on his body's -x, which is the vehicle's +z side, the driver's right
// (js/kelo-body.js buildLeg(-1)); the anchors are named for the driver (grip_L is the driver's left), so the
// driver's left hand is keloRightHand. A vehicle without anchors is untouched (js/vehicles.js, js/cabs.js).
// A seat may face another way than the vehicle (js/vehicleglb.js anchorRot.hpoint): the rowboat's rowing thwart faces
// the stern (Jeremiah, 2026-12-15: "Face the back like a real rower"). He sits facing it (C.face, radians about up),
// and his own forward and right in the model frame (C.fwd, C.right) place his feet; the marks are named for him as he
// sits that way (the rowboat's L marks are on +z, his left facing the stern).

const KELO_CAB = { inDur: 3.0, outDur: 2.8, perStep: 0.3, rail: 0.15 * 1.6, soft: 0.01,
  foam: 0.03 * 1.6, perch: 0.08 * 1.6, shift: 0.04 * 1.6 };   // (foam: how far a cushion gives; perch: the least of it ahead of his hip joints; shift: how much nearer its edge he moves)
// A standing basket (the hot-air balloon, tools/blender/vehicles/balloon.py): no seat, a floor mark he stands on
// (mark_stand), the blast valve's and the vent line's grips (mark_blast_grip, mark_vent_grip), a toe hole in the long
// wall (mark_step_1) and a rope handle on the rim over it (mark_grab_1). He stands with his soles on the floor mark,
// his knees a hair soft (KELO_CAB.soft), each hand on its own side's grip. He climbs in side-on, facing along the
// wall: up into the toe hole, hips hauled up to the rim's height outside it, the inside leg swung over
// as his hips go onto the rim (astride it, a leg each side, knees along the wall), then the outside leg as they go in
// over the floor, and comes down onto the floor; out the same way back. Each hip is over the rim before its leg
// changes sides. (Facing the wall with his hips on the rim, his knees went through the wicker; with a hip inside and
// its foot still in the toe hole, the leg went through it.) The rope handle hangs 3 cm under
// the rim rod's middle and 4 cm out from the wall; the rod is 5 cm round (balloon.py), so the rim's top is 11 cm
// over the handle mark and the wall's face 4 cm in from it.
// (in and out take longer than a cab's, 5.4 s each: each leg lifts over a rim higher than his hips; over a cab's 3.0
// and 2.8 s a foot rose 19-32 cm a frame)
const KELO_BASKET = { rimOver: 0.11 * 1.6, wallIn: 0.04 * 1.6, clear: 0.06 * 1.6, past: 0.02 * 1.6, swing: 0.08 * 1.6, inDur: 5.4, outDur: 5.4 };
// The bars his hand holds climbing in and out, both ends from the grab mark (metres, model frame), as built in
// tools/blender/vehicles. He holds a bar where his shoulder is, sliding along it as he goes up: always reaching for the
// mark, one point of a bar a metre long, his palm was up to 65 cm short of the dump truck's (BUG-142)
const KELO_GRAB_BARS = {
  crusher: [[0, -1.500, -0.257], [0, 0.40, 0.069]], screenplant: [[0, -1.720, -0.255], [0, 0.40, 0.059]],   // (the handrails of their ladders)
  dumptruck: [[0, -0.85, 0], [0, 0.2, 0]], mixer: [[0, -0.85, 0], [0, 0.2, 0]], graintruck: [[0, -0.6, 0], [0, 0.2, 0]],
  combine: [[0, -1.35, -0.6075], [0, 0.45, 0.2025]], dozer: [[0, -0.98, 0], [0, 0.07, 0]], excavator: [[-0.017, -0.4, 0], [0.017, 0.4, 0]],
  forklift: [[0, -0.3, 0], [0, 0.3, 0]], grader: [[0, -0.8, 0], [0, 0.1, 0]], helicopter: [[-0.01, -0.16, 0], [0.01, 0.16, 0]],
  paver: [[0, -0.65, 0], [0, 0.25, 0]], pickup: [[0.08, -0.105, 0], [-0.08, 0.105, 0]], roller: [[0, -0.3, 0], [0, 0.3, 0]],
  tandemroller: [[0, -0.3, 0], [0, 0.3, 0]], tractor: [[0, -0.35, 0], [0, 0.35, 0]], tractor4wd: [[0, -1.35, -0.6075], [0, 0.45, 0.2025]],
  compact: [[0, -0.22, 0], [0, 0.22, 0]], wrecker: [[0, -0.6, 0], [0, 0.3, 0]], lowloader: [[0, -0.6, 0], [0, 0.3, 0]]
};
// The rail on the steps' other side, for his other hand (from the same grab mark). The big tractor's steps lean in: his one hand had
// the front rail only from the second step up, and none on the way down below it, the other hung beside him all the way
const KELO_GRAB_BARS2 = { crusher: [[-0.46, -1.500, -0.257], [-0.46, 0.40, 0.069]], screenplant: [[-0.46, -1.720, -0.255], [-0.46, 0.40, 0.059]], compact: [[0.56, -0.2, 0.31], [0.56, 0.13, 0.31]], tractor4wd: [[-0.53, -1.35, -0.6075], [-0.53, -0.47, -0.2115]], combine: [[-0.53, -1.35, -0.6075], [-0.53, -0.47, -0.2115]] };   // (the combine's steps are made like the big tractor's)
const KELO_RAIL_DROP = 0.6;   // (with a rail each side he holds them this part of his arm's length lower than his shoulders: beside them his arms folded up, elbows out)
// Steps that are straight over each other he climbs on the balls of his feet: how far out (metres) from the step marks his ankles are, 5 cm outside
// the treads' edge, 12 of his foot's 29 cm on them (the soil roller 2 cm outside: further out his hand no longer holds its bar; the dump truck and the mixer are not here for that). On the marks, his feet in the treads' middle, his shins went through the step over them, and
// his arms and trunk were that much nearer to the cab (the grader's 1.1 s in its open door's glass). (The tow truck's marks are made so: js/towtruck.js)
const KELO_STEP_BALL = { combine: 0.061, forklift: 0.18, excavator: 0.031, grader: 0.18, tractor: 0.028, graintruck: 0.145, lowloader: 0.15, roller: 0.12, paver: 0.15, tandemroller: 0.17, dozer: 0.01};
// Steps he takes inside, between the top step and the seat (metres, model frame): hip, where his hip joints go; foot, the middle of where his feet
// stand; turn, how far he has turned from facing the cab's side (0) to the seat's way (1); back, the same on his way out, where it is another;
// inner: 'in' or 'out', that way the other foot goes first between there and the seat; quick: the turn into the seat's way is done in that share of the last stretch. Straight from the step to the seat he went through what
// stands between: the row-crop tractor's mudguard, the excavator's window, the paver's hopper wall (BUG-541)
const KELO_CAB_IN = {
  helicopter: [{ hip: [0.12, 1.05, 0.66], foot: [0.41, 0.69, 0.5], turn: 0.7, back: 0.5 }],
  // (the two older tractors: round behind the wheel, BUG-559; while it was hidden he went through where it is)
  // (the two tracked plants: off the ladder onto the service platform, round, and along it to the control stand he works from on his feet)
  crusher: [{ hip: [-1.62, 2.26, -1.20], foot: [-1.62, 1.40, -1.18], turn: 0.3 }, { hip: [-1.26, 2.26, -1.17], foot: [-1.26, 1.40, -1.17], turn: 1 }],
  screenplant: [{ hip: [2.05, 2.48, -1.25], foot: [2.05, 1.62, -1.23], turn: 0.3 }, { hip: [2.55, 2.48, -1.20], foot: [2.55, 1.62, -1.20], turn: 1 }],
  compact: [{ hip: [0.08, 1.56, -0.42], foot: [0.08, 0.725, -0.40], turn: 0.3 }, { hip: [-0.62, 1.56, -0.30], foot: [-0.02, 0.725, -0.30], turn: 0.95 }],
  // (tractor: his feet a good step behind the wheel's stand before the far one goes across to its pedal: from beside it his shin went through the stand)
  tractor: [{ hip: [-0.159, 2.111, -0.544], foot: [-0.314, 1.51, -0.366], turn: 0.259, back: 0.111 }, { hip: [-0.67, 2.112, -0.25], foot: [-0.435, 1.51, -0.146], turn: 1, back: 1, inner: 'in' }],
  tractor4wd: [{ hip: [-0.59, 2.74, -0.371], foot: [-0.516, 2.11, -0.559], turn: 0.15, back: 0.94 }, { hip: [-0.357, 2.822, -0.319], foot: [-0.19, 2.11, -0.339], turn: 0.944, back: 0.906, inner: 'out' }],
  combine: [{ hip: [2.608, 2.86, -0.486], foot: [2.669, 2.31, -0.5], turn: 0.2, back: 0.905 }, { hip: [2.359, 2.93, -0.409], foot: [2.54, 2.31, -0.345], turn: 0.95, back: 0.995 }],
  excavator: [{ hip: [0.421, 1.439, -0.949], foot: [0.415, 0.94, -0.995], turn: 0.276, back: 0.225 }, { hip: [0.32, 1.497, -0.635], foot: [0.331, 0.94, -0.665], turn: 0.954, back: 0.95 }],
  grader: [{ hip: [-0.549, 2.157, -0.73], foot: [-0.541, 1.51, -0.876], turn: 0.447, back: 0.643 }, { hip: [-0.621, 2.264, -0.53], foot: [-0.255, 1.51, -0.385], turn: 0.817, back: 0.875, inner: 'in' }],
  dozer: [{ hip: [-0.52, 2.11, -0.5], foot: [-0.39, 1.56, -0.61], turn: 0.22, back: 1 }, { hip: [-0.55, 2.11, -0.1], foot: [-0.43, 1.56, -0.1], turn: 0.9, back: 0.89, inner: 'out' }],
  roller: [{ hip: [-0.12, 1.50, -0.44], foot: [0.36, 0.955, -0.40], turn: 0.1, back: 1, quick: 0.4, inner: 'in' }],
  paver: [{ hip: [-1.094, 2.355, -1.035], foot: [-1.105, 1.55, -1.263], turn: 0.282, back: 0.205 }, { hip: [-1.21, 2.136, -0.679], foot: [-0.945, 1.55, -0.828], turn: 0.892, back: 0.7 }],
  tandemroller: [{ hip: [0.548, 1.767, -0.437], foot: [0.542, 1.23, -0.387], turn: 0.55, back: 0.413, inner: 'in' }],
  forklift: [{ hip: [-0.061, 1.231, -0.463], foot: [0.137, 0.56, -0.3], turn: 0.395, back: 0.441 }]
};
// His head past the roof's edge, the posts and the open door: how he bows on the way in and out, by where he is on it (u 0 to 1): [u, ahead, aside (to his left over 0), nod, how much lower his hips are on bent knees], radians and units.
// Worked out from the models for the folded heads of all 30 skins together (scripts/cab-bow.cjs, then scripts/cab-bow-fit.cjs), kept as numbers: nothing is looked for as he climbs (BUG-573)
const KELO_BOW = {
  dozer: { in: [[0, 0.1, 0, 0, 0], [0.46, -0.25, -0.06, 0, 0], [0.575, -0.25, -0.56, 0.06, 0.14], [0.635, 0.03, -0.08, 0.44, 0.04], [0.705, 0.18, -0.38, 0.44, 0], [0.76, 0.1, -0.58, 0.24, 0], [0.81, 0, -0.58, 0.06, 0], [0.94, 0, -0.12, 0, 0.08], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.145, -0.06, 0.38, 0, 0], [0.22, -0.25, 0.36, -0.1, 0], [0.35, -0.25, -0.42, -0.1, 0.16], [0.385, -0.23, -0.48, 0, 0.28], [0.425, -0.21, -0.62, 0, 0.36], [0.472, -0.24, -0.59, -0.03, 0], [0.63, 0, 0, -0.04, 0], [1, 0, 0, 0, 0]],
    big: { in: [[0, -0.08, 0.04, -0.1, 0], [0.475, -0.23, 0, 0.1, 0], [0.55, -0.25, -0.56, 0.44, 0.12], [0.6, 0, -0.16, 0.6, 0.1], [0.625, 0, -0.06, 0.6, 0], [0.82, -0.14, -0.22, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.14, -0.08, 0.38, -0.06, 0.04], [0.195, -0.25, 0.38, -0.1, 0.04], [0.285, -0.25, 0.16, -0.1, 0], [0.395, -0.24, -0.68, -0.1, 0.06], [0.425, -0.23, -0.7, 0, 0.2], [0.5, -0.2, -0.38, -0.08, 0], [0.61, 0, 0, -0.08, 0], [1, 0, 0, 0.04, 0]] } },
  grader: { in: [[0, 0.04, 0, 0, 0], [0.295, -0.19, -0.242, 0, 0], [0.325, -0.23, -0.231, -0.078, 0], [0.385, -0.047, -0.111, -0.004, 0], [0.5, 0.053, 0.439, -0.089, 0], [0.572, 0, 0.36, 0.139, 0.067], [0.65, -0.136, 0.075, -0.031, 0.056], [0.747, -0.04, 0, 0.242, 0.126], [0.835, 0.077, -0.136, 0.269, 0], [0.855, 0.06, -0.06, 0.42, 0], [0.925, 0, 0, 0.2, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.055, 0, -0.063, -0.035, 0], [0.19, -0.048, 0.099, 0.22, 0], [0.21, -0.11, -0.002, 0.22, 0.117], [0.311, -0.063, 0, 0, 0.009], [0.36, 0.081, 0.06, -0.03, 0], [0.394, -0.11, 0.06, -0.01, 0], [0.525, -0.121, 0, 0, 0.026], [0.58, -0.175, -0.06, -0.083, 0], [0.6, -0.19, -0.052, -0.1, 0], [0.66, -0.002, 0, -0.1, 0.018], [1, 0, 0, 0.04, 0]], big: { in: [[0, 0, 0.04, 0, 0], [0.305, -0.08, -0.12, -0.04, 0], [0.315, -0.15, -0.18, -0.1, 0], [0.36, -0.04, -0.04, -0.1, 0], [0.58, -0.1, 0.18, 0, 0], [0.605, -0.15, 0.18, 0.109, 0], [0.735, 0, 0, 0.222, 0.08], [0.761, -0.138, 0.009, 0.44, 0], [0.83, 0, -0.017, 0.42, 0], [0.87, 0, -0.1, 0.3, 0], [0.99, 0.041, 0, 0, 0.056], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.36, 0.16, 0.1, 0, 0.002], [0.38, 0.16, 0.1, -0.019, 0], [0.435, 0.175, 0, 0, 0], [0.53, -0.14, -0.1, -0.044, 0], [0.605, -0.15, -0.109, -0.1, 0], [0.69, 0.1, 0.08, -0.1, 0], [1, 0.1, 0.08, 0.04, 0]] } },
  tractor: { in: [[0, 0, -0.06, 0, 0], [0.175, -0.05, 0.15, -0.029, 0], [0.22, -0.089, 0.177, -0.007, 0.031], [0.295, -0.187, 0, -0.052, 0], [0.485, -0.17, -0.229, 0, 0], [0.525, 0.021, -0.084, 0.099, 0.06], [0.596, -0.012, 0, 0.121, 0.183], [0.62, 0, 0, -0.017, 0.12], [0.71, 0.34, 0.365, -0.021, 0], [0.75, 0.45, 0.425, 0.021, 0.043], [0.775, 0.45, 0.472, 0.008, 0], [0.84, 0.23, 0.4, -0.046, 0], [0.945, 0, 0.157, -0.1, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.088, 0.006, 0.307, 0.022, 0.072], [0.165, 0.182, 0.62, -0.1, 0], [0.231, 0.477, 0.578, -0.1, 0.03], [0.354, 0.021, -0.04, 0, 0], [1, 0, 0, 0, 0]], big: { in: [[0, 0, -0.06, 0, 0], [0.18, -0.03, 0.16, 0, 0], [0.218, -0.13, 0.16, -0.1, 0], [0.42, -0.23, -0.2, -0.1, 0], [0.475, -0.08, -0.2, -0.017, 0], [0.506, -0.09, -0.251, 0.022, 0], [0.545, -0.06, 0.014, -0.04, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.22, -0.11, 0.12, 0, 0], [0.245, -0.13, 0.12, 0, 0], [0.38, -0.13, 0, 0.032, 0], [0.45, 0.199, -0.24, 0.233, 0], [0.5, 0.54, -0.46, 0.54, 0], [0.575, 0.15, -0.2, 0.4, 0], [0.635, -0.142, 0.092, 0.22, 0.029], [0.688, -0.17, 0.2, 0.22, 0], [0.705, -0.17, 0.24, 0.1, 0.016], [0.735, -0.16, 0.24, 0, 0], [0.815, 0, 0, 0, 0], [1, 0, 0, 0, 0]] } },
  combine: { in: [[0, 0.08, 0, 0.04, 0], [0.375, -0.25, 0.123, -0.1, 0], [0.4, -0.167, 0.08, -0.091, 0], [0.435, -0.135, 0.372, -0.038, 0], [0.499, 0.047, -0.04, -0.055, 0], [0.605, 0.089, -0.112, 0, 0], [0.64, -0.019, -0.32, 0.04, 0.084], [0.719, 0, -0.08, 0.04, 0.08], [0.79, 0, 0.166, -0.089, 0.08], [0.875, 0.08, 0.128, 0.344, 0], [0.892, 0.089, 0.2, 0.278, 0], [0.975, 0, 0, 0.08, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.065, 0.006, 0.065, 0.043, 0], [0.126, 0.15, 0.124, 0.092, 0], [0.18, 0.241, 0, 0, 0], [0.29, 0.1, -0.26, 0.015, 0], [0.364, -0.064, -0.4, -0.1, 0], [0.485, 0, -0.007, 0.012, 0], [0.54, -0.13, 0.076, 0, 0], [0.59, -0.25, 0.14, -0.1, 0], [0.67, -0.162, 0, -0.1, 0.05], [1, 0.08, 0, 0.04, 0]], big: { in: [[0, 0, 0, 0, 0], [0.28, 0, 0.06, 0, 0], [0.36, -0.25, 0.06, -0.1, 0], [0.46, -0.23, -0.08, -0.1, 0], [0.515, -0.07, -0.08, 0, 0], [0.605, 0.04, -0.32, 0, 0], [0.625, 0.04, -0.32, 0, 0], [0.725, 0, 0, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.255, 0, -0.08, 0, 0], [0.365, -0.15, -0.32, -0.08, 0.04], [0.39, -0.15, -0.32, -0.08, 0.04], [0.5, -0.25, -0.24, -0.1, 0], [0.62, -0.25, 0.1, -0.1, 0], [0.7, 0, 0.1, 0, 0], [1, 0, -0.04, 0, 0]] } },
  paver: { in: [[0, 0, 0, 0, 0], [0.405, 0, 0, 0, 0], [0.49, 0, -0.24, 0.12, 0.04], [0.55, 0.17, -0.26, 0.3, 0.12], [0.595, 0.23, -0.26, 0.3, 0.12], [0.67, 0.23, -0.18, 0.08, 0.12], [0.785, -0.15, 0, 0.08, 0.12], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.23, 0, -0.04, 0, 0.12], [0.395, 0.19, -0.36, 0.32, 0.16], [0.42, 0.19, -0.36, 0.3, 0.16], [0.495, 0, -0.18, 0.04, 0], [0.555, 0, 0, 0, 0], [1, 0, 0, 0, 0]],
    big: { in: [[0, -0.1, 0.08, 0, 0], [0.36, 0.32, -0.24, 0, 0], [0.39, 0.32, -0.32, -0.04, 0.06], [0.825, -0.12, -0.16, -0.08, 0.16], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.125, -0.25, 0, -0.06, 0], [0.305, 0.07, -0.08, 0.16, 0.04], [0.355, 0.23, -0.1, 0.2, 0.12], [0.375, 0.23, -0.16, 0.2, 0.12], [0.435, 0.07, -0.36, 0.16, 0.12], [0.555, 0, 0, 0, 0], [1, 0, 0, 0, 0]] } },
  excavator: { in: [[0, -0.13, 0.06, -0.04, 0], [0.07, -0.083, 0, 0.139, 0.101], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.733, -0.22, 0.101, 0, 0], [1, 0.07, 0, 0, 0]], big: { in: [[0, 0, 0.1, -0.1, 0], [0.035, 0, 0, 0, 0], [1, 0, 0, 0, 0]] } },
  tandemroller: { in: [[0, -0.12, 0, -0.04, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.245, -0.15, 0, 0, 0], [0.265, -0.15, -0.04, 0, 0], [0.315, 0, -0.04, 0, 0], [1, 0, 0, 0, 0]],
    big: { in: [[0, -0.04, -0.04, -0.04, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.14, 0, -0.18, 0, 0], [0.16, -0.07, -0.18, 0, 0], [0.2, -0.15, -0.06, 0, 0], [0.22, -0.15, -0.04, 0, 0], [0.305, 0, -0.04, 0, 0], [1, 0, 0, 0, 0]] } },
  roller: { in: [[0, -0.07, 0, 0, 0], [0.88, 0.07, 0, 0.04, 0], [1, 0, 0, 0, 0]],
    big: { in: [[0, -0.03, 0, 0, 0], [0.975, 0.05, 0, 0, 0], [1, 0, 0, 0, 0]] } },
  pickup: { in: [[0, -0.13, 0, 0, 0], [0.025, -0.13, -0.08, 0, 0], [0.11, -0.23, -0.36, 0, 0.2], [0.135, -0.23, -0.36, 0, 0.2], [0.38, -0.15, -0.18, 0, 0.12], [0.535, -0.15, -0.08, 0, 0.12], [0.68, -0.08, -0.08, 0, 0], [0.74, 0, -0.1, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.285, 0, 0, 0, 0], [0.355, 0, -0.08, 0, 0], [0.455, 0, -0.08, 0, 0], [1, -0.15, 0, 0, 0]],
    big: { in: [[0, -0.07, 0, 0, 0], [0.03, -0.07, -0.1, 0, 0.12], [0.11, -0.25, -0.36, 0, 0.22], [0.34, -0.25, -0.24, 0, 0], [0.475, -0.15, 0, 0, 0], [0.625, -0.08, 0, 0, 0], [0.75, 0, 0, 0, 0], [0.83, 0, 0, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.085, 0, 0, 0, 0], [0.17, 0, 0.18, 0, 0], [0.19, 0, 0.18, -0.04, 0], [0.27, 0, 0, -0.04, 0], [1, -0.11, 0, -0.04, 0]] } },
  dumptruck: { in: [[0, -0.15, -0.16, -0.08, 0], [0.08, 0.04, -0.06, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.16, -0.15, 0, 0, 0], [0.52, -0.15, 0, 0, 0], [0.69, 0.31, -0.06, 0.3, 0], [0.74, 0.31, -0.06, 0.3, 0], [0.86, 0, -0.38, 0, 0.16], [0.925, -0.2, -0.18, 0, 0.3], [1, -0.11, 0.16, 0, 0]],
    big: { in: [[0, -0.17, 0.06, 0, 0], [0.065, 0, 0, 0, 0.1], [0.29, 0, 0, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.17, -0.23, 0.36, 0, 0], [0.195, -0.23, 0.32, 0, 0], [0.39, 0.15, 0, 0, 0], [0.755, 0.15, -0.16, 0, 0], [0.82, 0, -0.36, 0, 0.06], [0.885, -0.12, -0.36, 0.04, 0.2], [1, -0.08, 0.14, 0.04, 0]] } },
  mixer: { in: [[0, -0.04, -0.1, -0.04, 0], [0.055, 0.12, 0, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.75, -0.1, -0.42, -0.1, 0], [1, -0.1, -0.1, -0.08, 0]],
    big: { in: [[0, 0, 0, 0.04, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.165, -0.23, 0.36, 0, 0], [0.185, -0.23, 0.36, 0, 0], [0.355, 0, -0.1, 0, 0], [1, 0.04, -0.18, 0, 0]] } },
  graintruck: { in: [[0, -0.11, -0.18, -0.06, 0], [0.065, -0.061, 0, 0.059, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.779, -0.09, 0, -0.095, 0], [0.955, -0.09, 0.112, 0, 0.4], [1, -0.23, 0.26, 0, 0]], big: { in: [[0, -0.16, -0.2, -0.06, 0], [0.065, -0.012, 0.139, 0.018, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.952, -0.091, -0.089, 0, 0.031], [1, -0.15, 0.18, -0.08, 0]] } },
  lowloader: { in: [[0, -0.15, 0, 0, 0], [0.635, 0, -0.14, 0, 0], [0.66, 0, -0.14, 0, 0], [0.71, 0, 0, 0, 0], [0.835, 0, 0, 0, 0], [0.915, -0.15, 0, 0.2, 0.04], [0.94, -0.15, 0, 0.2, 0.08], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.05, 0.04, 0, 0.14, 0.08], [0.07, 0.04, 0, 0.14, 0.08], [0.165, -0.11, 0, 0, 0], [0.965, -0.12, 0, 0, 0], [1, -0.15, -0.08, -0.08, 0]],
    big: { in: [[0, -0.11, 0, 0, 0], [0.655, 0, -0.14, 0, 0], [0.675, 0, -0.14, 0, 0], [0.74, 0, 0, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [1, -0.21, -0.06, -0.1, 0]] } },
  wrecker: { in: [[0, 0, 0, 0, 0], [0.39, -0.15, 0.18, 0, 0], [0.41, -0.15, 0.18, 0, 0], [0.755, 0, 0, 0, 0], [0.92, 0, 0, 0.14, 0.04], [0.945, 0, 0, 0.14, 0.04], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.03, -0.1, 0, 0.04, 0], [0.055, -0.16, 0, 0.04, 0], [1, -0.09, 0, -0.04, 0]],
    big: { in: [[0, -0.05, 0, 0, 0], [0.305, 0, 0.18, 0, 0], [0.33, 0, 0.18, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [1, -0.16, 0.04, -0.04, 0]] } },
  tractor4wd: { in: [[0, 0, 0, 0, 0], [0.23, -0.049, 0.04, 0.076, 0.016], [0.305, -0.214, 0, -0.089, 0], [0.458, -0.25, 0, -0.1, 0], [0.545, 0.03, -0.06, 0, 0], [0.6, 0.08, -0.178, 0.06, 0], [0.645, -0.001, -0.125, 0.18, 0], [0.667, 0.07, -0.08, 0.234, 0], [0.77, 0, 0, 0, 0.24], [0.795, 0.039, 0, 0, 0.311], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.065, 0.187, 0.32, 0.091, 0], [0.125, 0.44, 0.32, 0.175, 0], [0.199, 0.486, 0.06, 0.252, 0], [0.265, 0.18, -0.24, 0.109, 0.042], [0.347, 0.011, -0.38, 0.08, 0], [0.39, -0.202, -0.1, 0.077, 0], [0.57, -0.25, 0, 0.02, 0], [0.6, -0.25, 0, -0.1, 0], [0.811, 0, 0.024, -0.1, 0.011], [1, 0, 0, 0.04, 0]], big: { in: [[0, 0, 0.06, 0, 0], [0.275, 0, -0.18, 0, 0], [0.355, -0.25, -0.18, -0.1, 0], [0.46, -0.25, 0, -0.1, 0], [0.515, -0.15, 0, 0, 0], [0.595, 0.05, -0.2, 0, 0], [0.645, 0.07, -0.2, -0.04, 0.1], [0.725, 0, 0.06, -0.04, 0.12], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.07, 0, 0.2, 0, 0], [0.09, 0, 0.2, 0, 0], [0.195, 0, 0, 0, 0], [0.32, -0.04, -0.4, 0, 0], [0.395, -0.11, -0.1, 0, 0], [0.49, -0.11, 0, 0, 0], [0.54, -0.25, -0.14, -0.1, 0], [0.695, -0.24, -0.06, -0.1, 0], [1, 0.08, 0, 0.04, 0]] } },
  forklift: { in: [[0, 0, 0.06, 0, 0], [0.426, -0.022, -0.154, -0.1, 0.237], [0.507, -0.033, -0.04, -0.009, 0.038], [0.69, -0.027, 0.309, 0.241, 0.244], [0.737, 0.019, 0.181, 0.202, 0.178], [0.793, -0.16, 0.019, 0.151, 0.059], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.125, -0.007, -0.11, 0.002, 0], [0.225, -0.089, 0.051, -0.019, 0.131], [0.257, -0.15, -0.004, -0.035, 0.136], [0.42, 0.248, -0.177, 0.143, 0.057], [0.47, 0.156, -0.147, -0.088, 0.031], [1, -0.06, 0.06, 0, 0]], big: { in: [[0, 0, 0.08, 0, 0], [0.462, 0.105, -0.171, -0.041, 0], [0.565, 0.08, -0.6, -0.016, 0.1], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.47, -0.23, 0.015, -0.069, 0.104], [0.5, -0.165, -0.048, -0.026, 0.082], [1, 0.06, 0, 0, 0]] } },
  helicopter: { in: [[0, 0, 0, 0, 0], [0.327, 0, 0, -0.026, 0], [0.717, -0.116, -0.247, 0.031, 0], [0.77, 0.271, 0.027, -0.1, 0.047], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.057, 0, 0.034, 0, 0.021], [0.2, 0.01, 0.133, 0.175, 0.093], [0.383, -0.228, -0.095, -0.038, 0.002], [0.45, 0, -0.36, 0.049, 0.024], [1, 0, 0, 0, 0]] },   // (upright through its door; aside, clear of the seat's back, as he turns to get out)
  crusher: { in: [[0, 0, 0, 0, 0], [0.43, -0.07, -0.08, 0, 0], [0.51, -0.23, -0.1, 0, 0.08], [0.56, -0.23, 0, 0, 0.08], [1, 0, 0, 0, 0]] },
  screenplant: { in: [[0, 0, 0, 0, 0], [0.405, -0.23, -0.08, 0, 0], [0.44, -0.23, -0.1, 0.08, 0], [0.815, -0.06, 0, 0.08, 0], [0.85, 0, 0.1, 0, 0], [1, 0, 0, 0, 0]], out: [[0, 0, 0, 0, 0], [0.08, -0.24, 0, -0.1, 0], [1, 0, 0, 0, 0]] }
};
const _kcbBow = [0, 0, 0, 0];
// (his knees bend and straighten at a person's pace, from standing at the foot of the steps: set at once by the numbers he dropped 15 cm in a frame)
const keloKnees = { y: 0, t: 0, way: '' }, KELO_KNEE_PACE = 0.6;   // u/s
function keloCabKnees(C, way, u, dt) {
      const S = keloKnees; if (S.way !== way) { S.y = 0; S.way = way; } _kcbBow[3] = 0;
      const most = KELO_KNEE_PACE * Math.max(0, Math.min(0.05, dt)), end = way === 'in' ? u : 1 - u, to = keloCabBowAt(C, way, u, _kcbBow)[3] * smoothstep(Math.min(1, end / 0.08)); S.y += Math.max(-most, Math.min(most, to - S.y)); return S.y;
    }
// (`own`: a skin whose hat, horns or antlers the bow of all the others does not take past this cab's door frame has one of its own there)
// (three heads are so much bigger than the others that they bow further, by numbers of their own, and are as much smaller on the way as they are in the tightest seats, js/skins.js SKIN_SEAT)
const KELO_BOW_BIG = { aurora_borealis: 1, ember: 1, spark: 1, sunset_studio: 1 }, KELO_BOW_SIZE = 0.86;
const keloCabBig = () => typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && KELO_BOW_BIG[keloSkinBuilt.skin] === 1;
function keloCabBowAt(C, way, u, out) {
      const B = C && KELO_BOW[C.drawn], O = B && B.own && typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && B.own[keloSkinBuilt.skin], K = B && (O || keloCabBig() && B.big || B)[way]; if (!K) return out; let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = smoothstep(Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0])))); for (let j = 0; j < 4; j++) out[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * k; return out;
    }
// What folds out of his way on the real machine: the paver's steering column tilts over its console, the excavator's left arm rest lifts up with its
// joystick. It stands folded while nobody sits there; seated he pulls it to him with his hands on its grips, and before he gets up he puts it away
// again. (at: where it turns, metres in the control's own frame; turn: how far, rad about across the machine; share: the part of the climb it takes)
const KELO_CAB_FOLD = {
  paver: { ctl: 'steering', at: [0.2, 0, 0], turn: -1.4, share: 0.16 },
  excavator: { ctl: 'console_L', at: [0, 0, 0], turn: 0.75, share: 0.16 }
};
function keloCabFoldSet(C, k) { if (!C || !C.fold || C.fold.k === k) return; C.fold.k = k; C.fold.pivot.rotation.z = C.fold.turn * k; C.fold.pivot.updateMatrixWorld(true); }
// The climb's own way, with the folding's share of the time taken off its end (in) or its start (out)
function keloCabFoldIn(C, u) { if (!C.fold) return u; const s = C.fold.share; keloCabFoldSet(C, 1 - smoothstep(Math.max(0, (u - 1 + s) / s))); return Math.min(1, u / (1 - s)); }
function keloCabFoldOut(C, u) { if (!C || !C.fold) return u; const s = C.fold.share; keloCabFoldSet(C, smoothstep(Math.min(1, u / s))); return Math.max(0, (u - s) / (1 - s)); }
const KELO_GRAB_END = 0.05 * 1.6;   // his palm's middle stays this far from a bar's end
const _kcbBar = { a: new THREE.Vector3(), b: new THREE.Vector3(), s: new THREE.Vector3() };
// The point of the bar a..b (world) nearest his shoulder on side s
function keloCabBarPoint(a, b, s, out, drop = 0) {
      const L = a.distanceTo(b), S = (s === 'l' ? keloLeftArm : keloRightArm).getWorldPosition(_kcbBar.s);
      S.y -= drop * (KELO_UPPER_ARM + KELO_FOREARM);
      out.copy(b).sub(a);
      const t = L < 1e-6 ? 0 : S.sub(a).dot(out) / (L * L), e = Math.min(0.5, KELO_GRAB_END / Math.max(L, 1e-6));
      return out.multiplyScalar(Math.max(e, Math.min(1 - e, t))).add(a);
    }
function keloCabGrabPoint(C, s, out) {
      const bar = s === C.door || !C.bar2 ? C.bar : C.bar2;
      if (!bar) return C.grab.getWorldPosition(out);
      return keloCabBarPoint(bar[0].getWorldPosition(_kcbBar.a), bar[1].getWorldPosition(_kcbBar.b), s, out, C.bar2 ? KELO_RAIL_DROP : 0);
    }
// How far the bar is past his arm's reach on side s (units, under 0: he can hold it), and his hand's way to it and off it
// again at u of a climb: it sets out when the bar is KELO_GRAB_FAR past his reach or nearer, and lets go when he is
// carried out of reach (or at `end`). S keeps { from, off } between frames: 0..1 to the bar, over 1 on its way off it
const KELO_GRAB_FAR = 0.15 * 1.6, KELO_GRAB_SLACK = 0.14 * 1.6;   // (climbing down he keeps hold with his arm out straight, that much short at most)
function keloCabGrabPast(at, s) {
      const arm = s === 'l' ? keloLeftArm : keloRightArm;
      const far = arm.getWorldPosition(_kcbBar.s).distanceTo(at) - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965 * (keloGroup.scale.x || 1);
      const T = keloGroup.worldToLocal(_kcbBar.a.copy(at));
      return Math.max(far, -T.z - keloCabBarBack(T.x - arm.position.x));
    }
// How far behind him (his frame) a hand can hold a bar `out` units to the side of its shoulder
function keloCabBarBack(out) { return Math.min(0.32, 0.16 + 0.6 * Math.max(0, Math.abs(out) - 0.15)); }
// S.gap(): how far his palm is drawn from the bar. Once it was on it and comes KELO_GRAB_LOSE off it (he turns away from it
// faster than his arm can follow: 21 cm on the mixer) he lets go
const KELO_GRAB_LOSE = 0.1 * 1.6;
const KELO_RAIL_OVER = 0.14;   // of the climb: his hand's way to a rail with one on each side
function keloCabGrabWay(S, u, past, over, end, off, slack = 0.02) {
      if (S.from === undefined) { if (past > KELO_GRAB_FAR && u < end) return 0; S.from = u; }
      const k = Math.min(1, (u - S.from) / over);
      if (S.off === undefined && (u >= end || past > (k >= 1 ? slack : 3 * KELO_GRAB_FAR))) S.off = u;
      if (S.off === undefined && k >= 1 && S.gap) {
        const g = S.gap();
        if (g < 0.06 * 1.6) S.had = true; else if (S.had && g > KELO_GRAB_LOSE) S.off = u;
      }
      if (!S.other) keloCab.holding = S.off === undefined && k >= 1 ? S : null;   // (he has it: for the measurements)
      return S.off === undefined ? k : 1 + Math.min(1, (u - S.off) / Math.max(1e-3, off));
    }
// (js/kelo-ik.js: a hand on a bar beside him may be a little behind his shoulder, the more the further out to the side)
const keloCabBarAt = { l: -99, r: -99 };
function keloCabHoldsBar(s) { return typeof keloSim !== 'undefined' && keloSim.step - keloCabBarAt[s] < 12; }
function keloCabBarHeld(s) { keloCabBarAt[s] = typeof keloSim !== 'undefined' ? keloSim.step : 0; }
const keloCab = { last: null, out: null, seated: null, on: null, onAt: 0 };
const _kcbV = new THREE.Vector3(), _kcbW = new THREE.Vector3(), _kcbS = new THREE.Vector3(), _kcbQ = new THREE.Quaternion(), _kcbE = new THREE.Euler(0, 0, 0, 'YXZ');
const _kcbQ2 = new THREE.Quaternion(), _kcbY = new THREE.Vector3(0, 1, 0);
const _kcbFeet = { L: new THREE.Vector3(), R: new THREE.Vector3(), maxR: 0.985 }, _kcbBrk = new THREE.Vector3(), _kcbGrab = { l: null, r: null };

// The moving part an anchor rides on (js/vehicleglb.js anchorOn), or null
function keloCabPartOf(wrap, name) {
      const on = wrap.userData.anchorOn && wrap.userData.anchorOn[name];
      const p = on && wrap.userData[on.part];
      return p && p.isObject3D ? p : null;
    }

// An anchor at rest, in world (the vehicle's matrices must be current)
function keloCabRestWorld(wrap, name, out) {
      const on = keloCabPartOf(wrap, name);
      if (!on) return wrap.localToWorld(out.copy(wrap.userData.anchors[name]));
      // (the part's frame may be scaled differently from the model's: units at full size -> its own)
      const k = wrap.getWorldScale(_kcbS).x / (on.getWorldScale(_kcbW).x || 1);
      return on.localToWorld(out.copy(wrap.userData.anchorOn[name].pos).multiplyScalar(k));
    }

// The cab anchors of a vehicle mesh (it or the model inside it): every point Kelo uses hung on what it moves with
function keloCabOf(m) {
      if (!m || !m.userData) return null;
      if (m.userData.keloCab) return m.userData.keloCab;
      const hasCab = a => a && (a.hpoint || a.stand);
      let wrap = m.userData.anchors ? m : (m.children || []).find(c => c.userData && hasCab(c.userData.anchors));
      // (a finished build, the ultralight: its staged model sits deeper, inside the miniature js/buildmodels.js makes)
      // (looked for at most once a second: its GLB can arrive after the mesh is built)
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!wrap && !(now - (m.userData.keloCabLook || -1e9) < 1000)) {
        m.userData.keloCabLook = now;
        m.traverse(o => { if (!wrap && o !== m && o.userData && hasCab(o.userData.anchors)) wrap = o; });
      }
      const A = wrap && wrap.userData.anchors;
      if (!hasCab(A)) return null;
      const ctl = wrap.userData.controls || {};
      m.updateMatrixWorld(true);
      // Anchors are units at full size. A finished build's staged model is in metres, drawn 1.6x (its world scale
      // is BUILD_MODEL_SCALE where the vehicle's is 1): every anchor landed 1.6x as far from its origin, the
      // ultralight's seat 59-62 cm off live. He works in a frame on it at the vehicle's own scale instead.
      const model = wrap, k = wrap.getWorldScale(_kcbS).x / (m.getWorldScale(_kcbW).x || 1);
      if (Math.abs(k - 1) > 1e-3) {
        const F = wrap.children.find(c => c.name === 'keloCab:frame') || new THREE.Object3D();
        F.name = 'keloCab:frame';
        F.scale.setScalar(1 / k);
        F.userData = Object.assign({}, wrap.userData, { keloCabFrame: true });
        wrap.add(F);
        m.updateMatrixWorld(true);
        wrap = F;
      }
      const C = { m, wrap, model, A, hand: { l: null, r: null }, pad: {}, steps: [], slide: 0, slid: null, side: -1 };
      // the way the seat faces (model frame): his forward and his right there
      const hr = model.userData.anchorRot && model.userData.anchorRot.hpoint;
      C.face = hr ? new THREE.Euler().setFromQuaternion(hr, 'YXZ').y : 0;
      C.fwd = new THREE.Vector3(Math.cos(C.face), 0, -Math.sin(C.face));
      C.right = new THREE.Vector3(Math.sin(C.face), 0, Math.cos(C.face));
      // (standing in a basket: his hip joints over the floor mark, his legs a hair short of straight)
      const stand = !A.hpoint;
      C.stand = stand;
      C.H = stand ? new THREE.Vector3(A.stand.x, A.stand.y + KELO_LEG_Y - KELO_CAB.soft, A.stand.z) : A.hpoint;
      // (and facing between the two grips, so each is at his side: the balloon's vent line hangs 28 cm behind the
      // basket's middle, and js/kelo-ik.js keeps a hand from going more than 16 cm behind his own; facing along the
      // basket his hand stopped 20 cm short of it)
      if (stand && A.blast_grip && A.vent_grip) {
        const d = n => _kcbV.set(A[n].x - C.H.x, 0, A[n].z - C.H.z).normalize().clone();
        const m = d('blast_grip').add(d('vent_grip'));
        if (m.lengthSq() > 1e-6) {
          C.face = Math.atan2(-m.z, m.x);
          C.fwd.set(Math.cos(C.face), 0, -Math.sin(C.face)); C.right.set(Math.sin(C.face), 0, Math.cos(C.face));
        }
      }
      const hang = (name, host, at) => {
        if (!A[name] && !at) return null;
        host = host || keloCabPartOf(wrap, name) || wrap;
        // placed with the control at rest, so it moves exactly as the control does
        const q = host.quaternion.clone();
        if (host.userData.restQuaternion) { host.quaternion.copy(host.userData.restQuaternion); m.updateMatrixWorld(true); }
        const o = new THREE.Object3D();
        o.name = 'keloCab:' + name;
        o.position.copy(host.worldToLocal(at ? wrap.localToWorld(_kcbV.copy(at)) : keloCabRestWorld(wrap, name, _kcbV)));
        host.add(o);
        host.quaternion.copy(q);
        m.updateMatrixWorld(true);
        return o;
      };
      C.hp = stand ? hang('hpoint', wrap, C.H) : hang('hpoint');
      // hands (keloLeftHand is on the driver's right): the wheel, the excavator's joysticks, or cyclic and collective
      if (A.grip_L && A.grip_R) {
        // (the wheel is a control of its own, or the drawn model's steering wheel the GLB's is hung on: the row-crop tractor)
        const wh = ctl.steering || ctl.handlebar || (typeof keloSteeringWheelOf === 'function' ? keloSteeringWheelOf(m) : null);
        // (a grip on a lever of its own, the dozer's steering and blade joysticks: the control whose own grip mark is
        // at the same spot; hung on the body, his hand stayed put while the joystick moved)
        const own = n => { for (const k in ctl) if (A[k + '_grip'] && A[k + '_grip'].distanceTo(A[n]) < 0.02) return ctl[k]; return null; };
        C.hand.l = hang('grip_R', wh || own('grip_R')); C.hand.r = hang('grip_L', wh || own('grip_L'));
      }
      else if (A.joy_L_grip && A.joy_R_grip) { C.hand.l = hang('joy_R_grip', ctl.joy_R); C.hand.r = hang('joy_L_grip', ctl.joy_L); }
      else if (A.cyclic_grip || A.collective_grip) { C.hand.l = hang('cyclic_grip', ctl.cyclic); C.hand.r = hang('collective_grip', ctl.collective); }
      // (the ultralight: the centre stick in his right hand, the throttle lever left of the seat in his left)
      else if (A.stick_grip || A.throttle_grip) { C.hand.l = hang('stick_grip', ctl.stick); C.hand.r = hang('throttle_grip', ctl.throttle); }
      // (the balloon: the blast valve's lever and the vent line, each in the hand on its own side)
      else if (A.blast_grip || A.vent_grip) {
        const on = [['blast_grip', ctl.blast_valve], ['vent_grip', ctl.vent_line]].filter(([n]) => A[n]);
        const across = n => _kcbV.copy(A[n]).sub(C.H).dot(C.right);
        on.sort((a, b) => across(b[0]) - across(a[0]));
        if (on.length === 2) { C.hand.l = hang(on[0][0], on[0][1]); C.hand.r = hang(on[1][0], on[1][1]); }
        else if (across(on[0][0]) >= 0) C.hand.l = hang(on[0][0], on[0][1]); else C.hand.r = hang(on[0][0], on[0][1]);
      }
      C.grip = { L: C.hand.r, R: C.hand.l };
      // feet: the driver's right foot (keloLeftLeg) on the throttle or right pedal, left on the left pedal or the heel rest
      const rp = A.pedal_throttle ? 'pedal_throttle' : A.pedal_travel_R ? 'pedal_travel_R' : A.pedal_R ? 'pedal_R' : A.foot_R ? 'foot_R' : null;   // (foot_*: a snowmobile's running boards)
      const lp = A.pedal_travel_L ? 'pedal_travel_L' : A.pedal_L ? 'pedal_L' : A.foot_L ? 'foot_L' : null;
      const bp = A.pedal_brake ? 'pedal_brake' : A.pedal_brake_R ? 'pedal_brake_R' : null;
      const pedalCtl = n => ctl[n.slice(6)] || ctl[n] || ctl[n.replace(/^pedal_/, '')] || null;
      C.pad.right = rp ? hang(rp, pedalCtl(rp)) : null;
      C.pad.left = lp ? hang(lp, pedalCtl(lp)) : null;
      C.pad.brake = bp ? hang(bp, pedalCtl(bp)) : null;
      C.pad.heel = hang('floor_heel');
      C.pad.stand = stand ? hang('stand') : null;
      C.pad.throttle = A.pedal_throttle ? C.pad.right : null;
      // the grab handle and the steps (bottom first), on the side the door is
      const g = A.grab_L ? 'grab_L' : A.grab_R ? 'grab_R' : A.grab_1 ? 'grab_1' : null;
      C.grab = g ? hang(g) : null;
      const drawn = String(model.userData.cabDrawn || model.userData.glbModel || m.userData.glbModel || '').replace(/^.*\/|\.glb$/g, '');
      C.drawn = drawn;
      const barOn = (bar, nm) => bar.map((e, i) => hang(nm + i, C.grab.parent, new THREE.Vector3(e[0], e[1], e[2]).multiplyScalar(1.6).add(A[g])));
      if (g && KELO_GRAB_BARS[drawn]) C.bar = barOn(KELO_GRAB_BARS[drawn], 'bar_');
      if (C.bar && KELO_GRAB_BARS2[drawn]) C.bar2 = barOn(KELO_GRAB_BARS2[drawn], 'bar2_');
      for (let i = 1; A['step_' + i]; i++) C.steps.push('step_' + i);
      const ball = KELO_STEP_BALL[drawn]; if (ball) { C.A = { ...A }; for (const n of C.steps) { const q = A[n].clone(); q.z += Math.sign(q.z) * ball * 1.6; C.A[n] = q; } }
      const sideOf = C.steps.length ? A.step_1 : g ? A[g] : A.door_L || A.door_R || A.door || null;
      C.side = sideOf && sideOf.z > C.H.z ? 1 : -1;
      // a basket with a toe hole and a rope handle: he goes over its rim (its top and the wall's face, model frame z)
      C.basket = stand && g && C.steps.length && !KELO_CAB_IN[drawn] ? { top: A[g].y + KELO_BASKET.rimOver, z: A[g].z - C.side * KELO_BASKET.wallIn } : null;
      // (climbing over it he faces along the wall (model x), the way nearer his standing facing, and turns to stand
      // once he is in; the hand on the toe hole's side reaches for the rope handle)
      if (C.basket) {
        C.basket.face = Math.cos(C.face) >= 0 ? 0 : Math.PI;
        C.basket.right = new THREE.Vector3(Math.sin(C.basket.face), 0, Math.cos(C.basket.face));
      }
      C.door = !g ? null : C.basket ? (C.side * C.basket.right.z > 0 ? 'l' : 'r') : C.side > 0 ? 'l' : 'r';
      // (the hand on the bar's own side as he stands on the steps facing the cab: across his front the dump truck's bar was
      // 92 cm from the shoulder that reached for it, 50 from the other. keloLeft* is the arm on his right)
      if (C.bar && !C.basket && C.steps.length) {
        const off = (A[g].x - A[C.steps[C.steps.length - 1]].x) * C.side;
        if (Math.abs(off) > 0.25 * 1.6) C.door = off > 0 ? 'l' : 'r';
      }
      // the hip joints' half-spread (his frame x)
      C.hipX = typeof keloLeftLeg !== 'undefined' && keloLeftLeg ? Math.abs(keloLeftLeg.position.x - keloRightLeg.position.x) / 2 : 0.13;   // (at rest: his hips may be aside, js/animations.js keloHipsAt)
      // astride (a snowmobile): a foot mark out on each side of the seat, both more than 25 cm from its middle
      const fz = n => A[n] ? A[n].z - C.H.z : 0;
      C.straddle = Boolean(A.foot_L && A.foot_R) && fz('foot_L') * fz('foot_R') < 0 && Math.min(Math.abs(fz('foot_L')), Math.abs(fz('foot_R'))) > 0.25 * 1.6;
      // (over a rim or a saddle, or where his bar would be too far: close by the steps and straight on)
      C.aside = KELO_STEP_ASIDE[drawn] || 0;
      C.ins = C.basket || C.straddle ? [] : (KELO_CAB_IN[drawn] || []).map(p => ({ root: new THREE.Vector3(...p.hip).multiplyScalar(1.6).add(_kcbV.set(0, -KELO_LEG_Y, 0)), foot: new THREE.Vector3(...p.foot).multiplyScalar(1.6), turn: p.turn, back: p.back === undefined ? p.turn : p.back, inner: p.inner, quick: p.quick }));
      C.near = Boolean(C.basket || C.straddle) || KELO_STEP_NEAR.has(drawn);
      keloCabSlideSeat(C);
      const fd = KELO_CAB_FOLD[drawn], fc = fd && ctl[fd.ctl];
      if (fc) {   // (round a point of its own: the control's own turning goes on inside it)
        const pv = new THREE.Object3D(); pv.name = 'keloCab:fold'; fc.parent.add(pv); pv.position.set(...fd.at).multiplyScalar(1.6).applyQuaternion(fc.userData.restQuaternion || fc.quaternion).add(fc.position); pv.updateMatrixWorld(true); pv.attach(fc);
        C.fold = { pivot: pv, turn: fd.turn, share: fd.share, k: 0 }; if (state.riding === null || typeof vehicleMeshes === 'undefined' || vehicleMeshes[state.riding] !== m) keloCabFoldSet(C, 1);
      }
      m.userData.keloCab = C;
      return C;
    }

// Where his ankles go for each foot at rest (model frame, units), with the seat at slide s
function keloCabAnkleTargets(C, out) {
      const A = C.A, ank = KELO_IK.ankle, toe = 0.75 * KELO_IK.toe;
      // (standing: each ankle over the floor mark, under its own hip joint)
      if (C.stand) {
        out.l = new THREE.Vector3(A.stand.x, A.stand.y + ank, A.stand.z).addScaledVector(C.right, C.hipX);
        out.r = new THREE.Vector3(A.stand.x, A.stand.y + ank, A.stand.z).addScaledVector(C.right, -C.hipX);
        out.b = null;
        return out;
      }
      // (back from the ball of the foot along his own forward, and out along his own right)
      const pad = n => n && A[n.name.slice(8)] ? _kcbV.copy(A[n.name.slice(8)]).addScaledVector(C.fwd, -toe).add(_kcbW.set(0, ank, 0)).clone() : null;
      const heel = dz => A.floor_heel ? new THREE.Vector3(A.floor_heel.x, A.floor_heel.y + ank, A.floor_heel.z).addScaledVector(C.fwd, -KELO_IK.heel).addScaledVector(C.right, dz) : null;
      out.l = pad(C.pad.right) || heel(C.hipX);
      out.r = pad(C.pad.left) || heel(-C.hipX);
      out.b = pad(C.pad.brake);
      return out;
    }

// The seat slides forward on its rail (no further than KELO_CAB.rail) until his legs reach every pedal they use:
// his hip joints and the seat move together, his limbs keep their length
function keloCabSlideSeat(C) {
      if (!C.hp || C.hp.parent !== C.wrap || C.stand) return;        // (a seat on a moving part stays where it is built)
      const T = keloCabAnkleTargets(C, {}), H = C.H, leg = (KELO_THIGH + KELO_SHIN) * 0.985;
      let need = 0;
      // (along his own forward and right: a seat facing the stern reaches back along the boat)
      [[T.l, 1], [T.r, -1], [T.b, 1]].forEach(([t, s]) => {
        if (!t) return;
        const d = _kcbV.copy(t).sub(H), dy = d.y, dz = d.dot(C.right) - s * C.hipX, r = leg * leg - dy * dy - dz * dz;
        need = Math.max(need, d.dot(C.fwd) - Math.sqrt(Math.max(0, r)));
      });
      // (a hair more, so the knee keeps a little bend)
      C.slide = need > 0 ? Math.min(KELO_CAB.rail, need + 0.01) : 0;
      // (the seat stays on its rail, never behind where it is built: he shifts up to KELO_CAB.shift nearer its edge instead)
      let by = keloCabSeatSlide(C, T);
      for (const most = C.slide + KELO_CAB.shift; by < 0 && C.slide < most - 1e-6; by = keloCabSeatSlide(C, T)) C.slide = Math.min(most, C.slide + 0.016);
      C.seatBy = by = Math.max(0, by);
      if (C.slide) C.hp.position.addScaledVector(C.fwd, C.slide);
      if (!by) return;
      // the seat cushion and back go with him (the model's seat mesh, js/vehicleglb.js keeps its name)
      const seat = C.model.getObjectByName('body_seat') || C.model.getObjectByName('body_seat_cloth');
      if (seat && seat.parent && !seat.userData.keloSlid) {
        const p = C.wrap.worldToLocal(seat.getWorldPosition(_kcbV));
        p.addScaledVector(C.fwd, by);
        seat.position.copy(seat.parent.worldToLocal(C.wrap.localToWorld(p)));
        seat.userData.keloSlid = by;
        C.slid = seat;
      }
    }

// How far the seat itself goes with him. A cushion deeper than his thigh is long had his knees and shins in its front
// edge (BUG-91, 8-15 cm in nearly every cab): there he sits forward on it, as a short driver does, so the seat slides
// less than he does, until its front edge is behind his shins and his thighs only press it in by KELO_CAB.foam.
function keloCabSeatSlide(C, T) {
      const seat = C.model.getObjectByName('body_seat') || C.model.getObjectByName('body_seat_cloth');
      if (!seat || !seat.geometry || C.straddle) return C.slide;
      const f = keloCabCushion(C, seat);
      if (!f) return C.slide;
      let room = Infinity;
      [[T.l, 1], [T.r, -1], [T.b, 1]].forEach(([t, s]) => {
        if (!t) return;
        const d = _kcbV.copy(t).sub(C.H).addScaledVector(C.fwd, -C.slide), a = d.dot(C.fwd), b = d.y;
        room = Math.min(room, keloCabLegRoom(a, b, f.top - KELO_CAB.foam, f.bottom));
      });
      return Math.min(C.slide, C.slide + Math.max(KELO_CAB.perch, room) - f.front);
    }
// The cushion under his thighs, from his hip joints as built (units): its front edge forward, its top and underside up
function keloCabCushion(C, seat) {
      const P = seat.geometry.attributes.position, I = seat.geometry.index, n = I ? I.count : P.count;
      const M = new THREE.Matrix4().copy(C.wrap.matrixWorld).invert().multiply(seat.matrixWorld), v = [0, 1, 2].map(() => new THREE.Vector3());
      const out = { front: -Infinity, top: -Infinity, bottom: Infinity };
      for (let i = 0; i < n; i += 3) {
        let lo = Infinity, hi = -Infinity;
        v.forEach((q, k) => { q.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(M).sub(C.H); const z = q.dot(C.right); lo = Math.min(lo, z); hi = Math.max(hi, z); });
        if (lo > C.hipX || hi < -C.hipX) continue;                    // (beside his legs: an armrest)
        for (const q of v) {
          if (q.y > -KELO_THIGH_R || q.y < -0.6) continue;              // (above his thighs: the backrest)
          out.front = Math.max(out.front, q.dot(C.fwd)); out.top = Math.max(out.top, q.y); out.bottom = Math.min(out.bottom, q.y);
        }
      }
      return out.front > 0 ? out : null;
    }
// How far forward of his hip joints a cushion between the heights top and bottom may reach, with that foot's ankle a
// forward and b up of them: his thigh and shin (as js/kelo-ik.js bends the leg, knee up) stay clear of it
function keloCabLegRoom(a, b, top, bottom) {
      const L1 = KELO_THIGH, L2 = KELO_SHIN, d = Math.min(Math.hypot(a, b), (L1 + L2) * 0.985), line = Math.atan2(b, a);
      const up = line + Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
      const kx = L1 * Math.cos(up), ky = L1 * Math.sin(up), ax = d * Math.cos(line), ay = d * Math.sin(line), r = KELO_THIGH_R;
      let room = Infinity;
      for (let i = 0; i <= 40; i++) {
        const k = i / 20, x = k <= 1 ? kx * k : kx + (ax - kx) * (k - 1), y = k <= 1 ? ky * k : ky + (ay - ky) * (k - 1);
        const dy = Math.max(0, y - top, bottom - y);
        if (dy < r) room = Math.min(room, x - Math.sqrt(r * r - dy * dy));
      }
      return room;
    }

// Model-frame point -> world (the vehicle's matrix must be current)
function keloCabWorld(C, local, out) { return C.wrap.localToWorld(out.copy(local)); }

// Where his root stands on a step (the step tread, his body out from the cab side, a ladder's way: at 0.1 his thighs were in the steps and the tank
// under them all the way down, 2.3 s at the wrecker, BUG-521)
const KELO_STEP_OUT = 0.3, KELO_STEP_TURN = 0.8;   // (further out his legs no longer reach the first tread; TURN: how much of the way up and the way in overlap)
const KELO_STEP_NEAR = new Set(['helicopter', 'combine', 'tractor4wd']);   // (their grab bar is out of his reach from there, the big tractor's two rails too; the combine's as well)
const KELO_STEP_ASIDE = { graintruck: 0.042, helicopter: -0.046, paver: 0.122, grader: 0.017, tractor: 0.032, forklift: -0.119, tandemroller: 0.048, excavator: 0.013, lowloader: -0.11, tractor4wd: 0.12, combine: 0.066 };   // (the big tractor and the combine: his arm was in the open door's glass; on its steps he stands this far to the bar's side of their middle: its bar is 1.2 u behind them, and his hand stayed 8 to 10 cm short of it; further aside his foot misses the tread)
function keloCabStepRoot(C, name, out) {
      const s = C.A[name];
      return out.set(s.x + (C.aside || 0), s.y, s.z + C.side * (C.near ? 0.1 : KELO_STEP_OUT));
    }
// His root with his hip joints on the (slid) H-point, model frame
function keloCabSeatRoot(C, out) {
      C.hp.getWorldPosition(out);
      C.wrap.worldToLocal(out);
      return out.set(out.x, out.y - KELO_LEG_Y, out.z);
    }
// How far the seat is turned from the vehicle (the excavator's house swings it), radians about up
function keloCabSeatTurn(C) {
      const host = C.hp.parent;
      if (host === C.wrap) return 0;
      C.wrap.getWorldQuaternion(_kcbQ).invert();
      const q = host.getWorldQuaternion(_kcbQ2).premultiply(_kcbQ);
      return _kcbE.setFromQuaternion(q, 'YXZ').y;
    }

// The climb path (model frame) at u (0-1) through pts at the key times ks
// (cab: up a step and in over it, out and then down: straight from the seat to the top step his legs went through the sill)
function keloCabPath(pts, ks, u, out, cab = false) {
      let i = 0;
      while (i < ks.length - 2 && u > ks[i + 1]) i++;
      if (cab && pts.length > 2) {
        const a = pts[i], b = pts[i + 1], t = (u - ks[i]) / Math.max(1e-6, ks[i + 1] - ks[i]), soon = smoothstep(t / KELO_STEP_TURN), late = smoothstep((t - 1 + KELO_STEP_TURN) / KELO_STEP_TURN), up = b.y >= a.y;
        out.copy(a).lerp(b, up ? late : soon);
        out.y = a.y + (b.y - a.y) * (up ? soon : late);
        return out;
      }
      const k = smoothstep((u - ks[i]) / Math.max(1e-6, ks[i + 1] - ks[i]));
      return out.copy(pts[i]).lerp(pts[i + 1], k);
    }
// Key times: up the n steps over the first 60%, into the seat over the rest; down to the top step by 45%,
// the bottom step by 70%, then to the ground
// Astride (over: a saddle to swing a leg over), up the steps by 45%, standing over the saddle by 72%, then down
// into the seat; out, standing up over it by 25% first.
// Over a basket's rim (over 'rim'): up to the toe hole by 30%, hips up outside the rim by 42%, astride it with the
// inside leg swung in by 60%, hips in over the floor with the outside leg in by 78%, then down onto the floor; out,
// the reverse: hips up inside by 16%, astride with the outside leg out by 36%, the inside one by 56%, down to the toe
// hole by 72%, then to the ground.
// (m steps inside as well: each stretch its share, the first up from the ground and the last into the seat more)
function keloCabInsideKeys(n, m, out) {
      const w = Array(n + m + 1).fill(1); w[0] = 1.5; w[n + m] = 1.5;
      if (out) w.reverse()[n + m] = 1.8;
      const all = w.reduce((a, b) => a + b, 0); let at = 0; return [0, ...w.map(x => (at += x) / all)];
    }
// How far he has turned at u: from one of the points' own turn to the next
function keloCabInsideTurn(ts, ks, u, quick = 1) { let i = 0; while (i < ks.length - 2 && u > ks[i + 1]) i++; return ts[i] + (ts[i + 1] - ts[i]) * smoothstep(Math.min(1, (u - ks[i]) / Math.max(1e-6, ks[i + 1] - ks[i]) / (i === ks.length - 2 ? quick : 1))); }
const KELO_FOLD_S = 0.7;   // s for the folding
const KELO_IN_STEP = 0.55;   // s more for each step inside
function keloCabInKeys(n, over, m = 0) {
      if (m) return keloCabInsideKeys(n, m, false);
      const k = [0];
      if (over === 'rim') { for (let i = 1; i <= n; i++) k.push(0.3 * i / n); k.push(0.42, 0.6, 0.78, 1); return k; }
      // (the first step, up from the ground, gets one and a half shares: the combine's, 0.62 m up, in a sixth of the
      // steps' time took a foot 9-17 cm a frame)
      for (let i = 1; i <= n; i++) k.push((over ? 0.45 : 0.6) * (i + 0.5) / (n + 0.5)); if (over) k.push(0.72); k.push(1); return k;
    }
function keloCabOutKeys(n, over, m = 0) {
      if (m) return keloCabInsideKeys(n, m, true);
      const k = [0];
      if (over === 'rim') { k.push(0.16, 0.36, 0.56); for (let i = 0; i < n; i++) k.push(n === 1 ? 0.72 : 0.64 + 0.16 * i / (n - 1)); k.push(1); return k; }
      if (over) k.push(0.25); for (let i = 0; i < n; i++) k.push(n === 1 ? 0.55 : 0.45 + 0.25 * i / (n - 1)); k.push(1); return k;
    }
// What he goes over getting in: a saddle (astride), a basket's rim, or nothing
function keloCabOverKind(C) { return C.straddle ? true : C.basket ? 'rim' : false; }
// At a basket's rim (model frame), facing along it: his hip joints a thigh's thickness over its top, by the toe hole;
// at = 1 both hips just outside the wall's face, 0 astride it (on the face), -1 both just inside
function keloCabRimRoot(C, out, at = 0) {
      const s = C.A[C.steps[C.steps.length - 1]];
      return out.set(s.x, C.basket.top + KELO_THIGH_R - KELO_LEG_Y, C.basket.z + C.side * at * (C.hipX + KELO_BASKET.past));
    }
// The three points at the rim, the way in: outside, astride, inside (model frame)
function keloCabRimPts(C) { return [1, 0, -1].map(at => keloCabRimRoot(C, new THREE.Vector3(), at)); }
// Where each foot hangs at those three points (model frame ankles): under its own hip joint, the knee a little bent.
// (Left on the toe hole or the floor, out of his reach from up there, a foot swung over the rim came into reach only
// partway up its lift and rose 11-18 cm a frame.)
function keloCabRimFeet(C) {
      const drop = KELO_LEG_Y - 0.97 * (KELO_THIGH + KELO_SHIN);
      const right = C.basket.right;
      return keloCabRimPts(C).map(r => ({ L: r.clone().addScaledVector(right, C.hipX).setY(r.y + drop), R: r.clone().addScaledVector(right, -C.hipX).setY(r.y + drop) }));
    }
// Astride, his root standing over the saddle's middle (model frame): his hips as high over the seat as his legs,
// feet in the running boards' foot wells, let them (98.5% of his leg), so the leg swung over goes over it, not through it
function keloCabOverRoot(C, out) {
      keloCabSeatRoot(C, out);
      const T = keloCabAnkleTargets(C, {}), leg = (KELO_THIGH + KELO_SHIN) * 0.985;
      let hip = Infinity;
      for (const F of [T.l, T.r]) {
        const dx = F.x - out.x, dz = Math.abs(F.z - C.H.z) - C.hipX;
        hip = Math.min(hip, F.y + Math.sqrt(Math.max(0, leg * leg - dx * dx - dz * dz)));
      }
      out.y = Math.max(out.y, hip - KELO_LEG_Y);
      return out;
    }
// The climb's pace: how much of the clip's own rate (sp0) it may run at u, so that he never goes along the path faster
// than KELO_CLIMB_PACE (u/s, 1.5 m/s). Every leg has its share of the clip whatever its length: along the dozer's
// track (2.7 u between two steps, in a quarter of 2.8 s) he went 10-12 u/s, up and down (BUG-184). The clip only
// runs slower there, so his hands, feet and turn keep their places along the way. add: how fast (u per u of the
// clip's 0-1) the way's end moves itself (climbing out it goes along with his place in the game, js/vehicles.js).
const KELO_CLIMB_PACE = 1.5 * 1.6;
const _kcbPA = new THREE.Vector3(), _kcbPB = new THREE.Vector3();
function keloCabPace(pts, ks, u, sp0, dur, add = 0, max = KELO_CLIMB_PACE, cab = false) {
      const rate = sp0 / dur;   // (of the clip's 0-1, a second)
      let v = 0;
      // (now and up to a twentieth of a second on: the next frame runs at the rate set in this one)
      for (const w of [u, u + rate * 0.025, u + rate * 0.05]) {
        let i = 0;
        while (i < ks.length - 2 && w > ks[i + 1]) i++;
        const span = Math.max(1e-6, ks[i + 1] - ks[i]), x = Math.max(0, Math.min(1, (w - ks[i]) / span));
        const go = cab ? keloCabPath(pts, ks, Math.min(1, w + 0.002), _kcbPA, true).distanceTo(keloCabPath(pts, ks, Math.max(0, w - 0.002), _kcbPB, true)) / 0.004 : pts[i].distanceTo(pts[i + 1]) * 6 * x * (1 - x) / span;
        v = Math.max(v, (go + (i === ks.length - 2 ? add * x * x * (3 - 2 * x) : 0)) * rate);
      }
      return v > max ? sp0 * max / v : sp0;
    }
function keloCabDur(C, base) { return base + KELO_CAB.perStep * Math.max(0, C.steps.length - 2) + KELO_IN_STEP * C.ins.length + (C.fold ? KELO_FOLD_S : 0); }

// Where each palm was shown last frame, in his own frame: read from the world matrices the last frame drew
// (before anything this frame moves him or poses him), for a climb's hands to start from
const _kcbSM = new THREE.Matrix4(), _kcbSP = new THREE.Vector3();
function keloCabShownPalms() {
      if (!state.riding || typeof keloLeftHand === 'undefined' || !keloLeftHand) return;
      const S = keloCab.shown || (keloCab.shown = { l: new THREE.Vector3(), r: new THREE.Vector3(), L: new THREE.Vector3(), R: new THREE.Vector3() });
      // (and each ankle, in the world: where a climb's feet start)
      S.L.setFromMatrixPosition(keloLeftFoot.matrixWorld); S.R.setFromMatrixPosition(keloRightFoot.matrixWorld);
      _kcbSM.copy(keloGroup.matrixWorld).invert();
      for (const [s, h, e] of [['l', keloLeftHand, keloLeftElbow], ['r', keloRightHand, keloRightElbow]]) {
        const w = S[s].setFromMatrixPosition(h.matrixWorld), el = _kcbSP.setFromMatrixPosition(e.matrixWorld);
        w.add(el.sub(w).negate().normalize().multiplyScalar(KELO_PALM)).applyMatrix4(_kcbSM);
      }
    }

// After js/vehicles.js has placed him on the vehicle he rides: on the H-point, or on the way up the steps
if (typeof updateVehicles === 'function') {
  const keloCabBaseUpdate = updateVehicles;
  updateVehicles = function (t) {
      keloCabShownPalms();
      keloCabBaseUpdate(t);
      if (!state.riding) return;
      if (typeof llPutLoads === 'function') llPutLoads();   // (on the low-loader's ramps: where it stands there)
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null;
      const C = keloCabOf(m);
      if (!C) { keloCab.last = null; return; }
      m.updateMatrixWorld(true);
      const cur = keloClip.cur, P = keloGroup.position, rot = keloGroup.rotation;
      // (facing the cab side; a basket's side-on, facing along its wall with the toe hole beside him: facing it, his knee
      // went into the wicker as he stepped up)
      // (the house's swing is in rot already, js/vehicles.js: counted twice he sat turned 1.3 rad out of the excavator's seat as it swung 1.3, his hands 23 cm off its joysticks)
      const house = m.userData.house, turnYaw = rot.y + keloCabSeatTurn(C) - (house ? house.rotation.y : 0), seatYaw = turnYaw + C.face, faceYaw = C.basket ? turnYaw + C.basket.face : turnYaw + C.side * Math.PI / 2;
      // (from facing the cab side to the seat's facing, the short way round: a quarter turn either way)
      const sideOff = Math.atan2(Math.sin(faceYaw - seatYaw), Math.cos(faceYaw - seatYaw));
      const local = keloCabSeatRoot(C, new THREE.Vector3());
      const stepPts = () => C.steps.map(n => keloCabStepRoot(C, n, new THREE.Vector3()));
      let yawOff = 0;
      // (the way he was shown facing last frame, from the cab-side facing: he turns from there himself, over the
      // first fifth of the climb; left to the clip's own root glide, js/kelo-clips.js keloClipRoot, the turn faded
      // on the clip's timing and he went up the steps half-turned, his hand short of the grab handle)
      const shown = keloClip.lastRot && keloClip.last ? keloClip.lastRot.y : rot.y;
      const fromFace = Math.atan2(Math.sin(shown - faceYaw), Math.cos(shown - faceYaw));
      if ((!cur || cur.A.name !== 'drive') && keloClip.last) {
        // the frame he gets in (the clip starts after this): still where he stood and facing as he was, so the
        // clip's own root glide has nothing to add and the climb below starts from here
        local.copy(C.wrap.worldToLocal(keloClip.last.clone()));
        yawOff = sideOff + fromFace;
        C.climbU = 0;
      } else if (cur && cur.A.name === 'drive' && cur.phase === 'in') {
        cur.sp = cur.clip.d / keloCabDur(C, C.basket ? KELO_BASKET.inDur : KELO_CAB.inDur);
        if (!C.inFrom || C.inCur !== cur) {
          // (where he stood when he started up: the end of the last frame)
          C.inCur = cur;
          const late = cur.t > 0.15;
          cur.t = 0;   // (its first frame ran before the pace below was set: from far off he went 39 cm into the combine in that frame, BUG-465)
          C.inFrom = C.wrap.worldToLocal(keloClip.last ? keloClip.last.clone() : P.clone());
          C.turnFrom = fromFace;
          // (its seat was found only now, he already on his way by the clip's own slide: the climb goes on from where he is, that slide is over.
          // Both together threw him 3 u back, through the mixer he had just got out of, BUG-482)
          if (late && keloClip.root && keloClip.root.O) { keloClip.root.O.set(0, 0, 0); keloClip.root.ty = 0; }
        }
        const u0 = Math.min(1, cur.t / cur.clip.d), u = keloCabFoldIn(C, u0);
        C.inPts = [C.inFrom, ...stepPts(), ...C.ins.map(p => p.root.clone()), ...(C.straddle ? [keloCabOverRoot(C, new THREE.Vector3())] : []), ...(C.basket ? keloCabRimPts(C) : []), local.clone()];
        const inKeys = keloCabInKeys(C.steps.length, keloCabOverKind(C), C.ins.length);
        cur.sp = keloCabPace(C.inPts, inKeys, u, cur.sp, cur.clip.d * (C.fold ? 1 - C.fold.share : 1), 0,   /* (the way itself takes the clip less the folding's share) */ KELO_CLIMB_PACE, !C.near || C.ins.length > 0);
        keloCabPath(C.inPts, inKeys, u, local, !C.near || C.ins.length > 0);
        local.y -= keloCabKnees(C, 'in', u, t - keloKnees.t); keloKnees.t = t;
        // (astride, he faces forward before the leg goes over: still facing the side, his knees pointed across the
        // saddle and the leg on the near board folded into its pad)
        const turn = C.straddle ? smoothstep((u - 0.25) / 0.25) : C.basket ? smoothstep((u - 0.8) / 0.18) : C.ins.length ? keloCabInsideTurn([0, ...C.steps.map(() => 0), ...C.ins.map(p => p.turn), 1], inKeys, u, C.ins[C.ins.length - 1].quick) : smoothstep((u - 0.55) / 0.4);
        yawOff = sideOff * (1 - turn) + C.turnFrom * (1 - smoothstep(u / 0.2));
        C.climbU = u;
      } else { C.inCur = null; C.climbU = 1; keloCabFoldSet(C, 0); }
      // the hip joints (in his frame) go on the point: the point is his root raised by his hip height in the model
      // frame, and his root hangs below it along his own (tilted) up. (Lowered in the model frame and then corrected
      // for his own tilt, a banked or pitched vehicle counted its tilt twice: 27 cm off at 0.3 rad of bank.)
      rot.y = seatYaw + yawOff;
      // his fore-and-aft tilt is the seat's, all of it: js/vehicles.js tilts a rider by 0.65 of the vehicle's pitch,
      // so on a slope his legs turned against the seat (live, snowmobile pitched 0.2-0.33 rad: the leg on the board
      // 1.1-4.1 cm inside the saddle and tunnel, seated and as he got off). The seat's up in his own heading frame
      // gives it (YXZ: up = (-sin z, cos z cos x, cos z sin x)); his lean into turns (rot.z) stays as it is.
      const up = _kcbW.set(0, 1, 0).transformDirection(C.wrap.matrixWorld).applyAxisAngle(_kcbY, -rot.y);
      rot.x = Math.atan2(up.z, up.y);
      // (standing on a basket's floor, its sway sideways too: he stands square on it, his soles flat)
      if (C.stand) rot.z = Math.asin(Math.max(-1, Math.min(1, -up.x)));
      _kcbE.set(rot.x, rot.y, rot.z, 'YXZ');
      const hipUp = _kcbW.set(0, KELO_LEG_Y, 0).applyEuler(_kcbE);
      keloCabWorld(C, _kcbV.set(local.x, local.y + KELO_LEG_Y, local.z), P).sub(hipUp);
      // hands on the grips (they move with the controls), through the drive clip's ride reach (js/kelo-clips.js)
      const push = typeof boatPush !== 'undefined' && boatPush && boatPush.id === state.riding ? boatPush : null;   // (the oar he shoves off with, js/vehicles.js)
      keloAction('drive', { wheel: typeof keloSteeringWheelOf === 'function' ? keloSteeringWheelOf(m) : null, gripL: push ? push.l : C.hand.l, gripR: push ? push.r || (boatShipped ? null : C.hand.r) : C.hand.r });
      // remembered for climbing out (the parked vehicle may be rebuilt once he is out): world points
      const W = n => keloCabWorld(C, n, new THREE.Vector3());
      keloCab.last = {
        seat: W(keloCabSeatRoot(C, new THREE.Vector3())),
        steps: stepPts().map(W), ins: C.ins.map(p => ({ root: W(p.root), foot: W(p.foot), turn: p.back, inner: p.inner })).reverse(),
        grab: C.grab ? C.grab.getWorldPosition(new THREE.Vector3()) : null, bar: C.bar ? C.bar.map(o => o.getWorldPosition(new THREE.Vector3())) : null, bar2: C.bar2 ? C.bar2.map(o => o.getWorldPosition(new THREE.Vector3())) : null, side: C.side,
        treads: C.steps.map(n => C.wrap.localToWorld(new THREE.Vector3().copy(C.A[n]))),
        feet: keloCab.last && keloCab.last.feet || null,
        // (the seat's middle and its across axis, for a leg swung over a saddle on the way out)
        hp: C.hp.getWorldPosition(new THREE.Vector3()), across: new THREE.Vector3(0, 0, 1).transformDirection(C.wrap.matrixWorld),
        over: C.straddle ? W(keloCabOverRoot(C, new THREE.Vector3())) : null,
        // (a basket: the points at its rim the way out (inside, astride, outside); the wall's face and the rim's top, world)
        near: C.near, rim: C.basket ? keloCabRimPts(C).reverse().map(W) : null, rimFeet: C.basket ? keloCabRimFeet(C).reverse().map(f => ({ L: W(f.L), R: W(f.R) })) : null, wall: C.basket ? keloCabWallOf(C, {}) : null,
        seatYaw, faceYaw, door: C.door, side: C.side, at: t, id: state.riding, fold: Boolean(C.fold)
      };
    };
}

// Where a hand's palm is shown now, in his own frame: the palm point (js/kelo-ik.js counts KELO_PALM in the arm)
// from the matrices as last drawn, or, while a reach holds that hand, where the reach put it
const _kcbE2 = new THREE.Vector3();
function keloCabPalmNow(s, out) {
      const hand = s === 'l' ? keloLeftHand : keloRightHand, elbow = s === 'l' ? keloLeftElbow : keloRightElbow;
      hand.getWorldPosition(out);
      out.add(elbow.getWorldPosition(_kcbE2).sub(out).negate().normalize().multiplyScalar(KELO_PALM));
      const K = typeof keloIK !== 'undefined' ? keloIK : null, L = s === 'l';
      if (K && (L ? K.hasReachL : K.hasReachR)) out.lerp(L ? K.reachPosL : K.reachPosR, Math.min(1, L ? K.reachWL : K.reachWR));
      return keloGroup.worldToLocal(out);
    }
// The palm where the pose (before the reach) has it now, his own frame
function keloCabPalmRaw(s, out) {
      const hand = s === 'l' ? keloLeftHand : keloRightHand, elbow = s === 'l' ? keloLeftElbow : keloRightElbow;
      hand.getWorldPosition(out);
      out.add(elbow.getWorldPosition(_kcbE2).sub(out).negate().normalize().multiplyScalar(KELO_PALM));
      return keloGroup.worldToLocal(out);
    }
// A climb's hand starts where the palm was shown last frame (keloCabShownPalms), held there at full reach weight
// from its first frame. (Read mid-frame, and with the weight still coming in (0.15, 0.3, 0.4...), the arm's own
// pose under it showed through: live, an arm raised in front as he got on dropped 15-18 cm a frame.)
function keloCabShownOrNow(s) {
      const shown = keloCab.shown ? keloCab.shown[s] : null;
      if (typeof keloIK !== 'undefined') { if (s === 'l') keloIK.reachWL = 1; else keloIK.reachWR = 1; }
      return shown ? shown.clone() : keloCabPalmNow(s, new THREE.Vector3());
    }
// A hand's way between two points in his own frame, eased over k (0-1), round his body instead of through it:
// the angle about his upright axis and the distance from it are eased (the distance kept off his middle on the
// way, not at either end), the height straight. (Straight across, a hand went through his torso, and
// js/kelo-ik.js pushes such a target out radially, which turns fast near his middle: 16 cm in one frame.)
// memo (one per path) keeps the way round chosen at its start: the angle between the ends is followed on from
// frame to frame, so it never flips to the other way when the ends are nearly opposite and he turns.
function keloCabArc(a, b, k, out, memo) {
      const s = smoothstep(Math.max(0, Math.min(1, k)));
      const ta = Math.atan2(a.x, a.z), raw = Math.atan2(b.x, b.z) - ta;
      let dt = Math.atan2(Math.sin(raw), Math.cos(raw));          // (the shorter way round, at the start)
      if (memo) {
        if (memo.dt !== undefined) dt = memo.dt + Math.atan2(Math.sin(raw - memo.dt), Math.cos(raw - memo.dt));
        memo.dt = dt;
      }
      const t = ta + dt * s;
      const r = Math.max(Math.hypot(a.x, a.z) * (1 - s) + Math.hypot(b.x, b.z) * s, 0.3 * Math.min(1, 4 * s * (1 - s)));
      return keloGroup.localToWorld(out.set(r * Math.sin(t), a.y + (b.y - a.y) * s, r * Math.cos(t)));
    }
// A hand from where it was (kept in his own frame, so it goes along with him) to a world point
const _kcbAB = new THREE.Vector3(), _kcbAB2 = new THREE.Vector3();
function keloCabHandWay(from, to, k, out, memo) { return keloCabArc(from, keloGroup.worldToLocal(_kcbAB.copy(to)), k, out, memo); }
// While he climbs in, his hands always start from where they are: the door-side hand (keloLeftHand on the
// driver's right) reaches to the grab handle over the first third (32%; over a quarter, 10 cm a frame up to the dump truck's handle), holds it, and goes over to its grip at the
// end; the other hand goes from where it hangs to its grip over the last 30%. Each target starts on the palm, so
// the reach weight coming in never moves a hand by itself (it went to the grips only once the drive loop started,
// 35-47 cm in three frames, and to the grab handle from nowhere when he boarded mid-walk).
const _kcbH = { l: new THREE.Vector3(), r: new THREE.Vector3() }, _kcbHW = new THREE.Vector3(), _kcbHW2 = new THREE.Vector3();
if (typeof keloClipRideReach === 'function') {
  const keloCabBaseReach = keloClipRideReach;
  keloClipRideReach = function () {
      const cur = keloClip.cur;
      if (cur && cur.A.name === 'drive' && cur.phase === 'in' && state.riding) {
        const C = keloCabOf(typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null);
        // (and the frame he gets on, before the climb's first step (u 0, C.inCur not set yet): held where shown, not
        // left to the clip's own arms for that frame)
        if (C && (C.inCur === cur || (!C.inCur && !C.climbU))) {
          const u = C.climbU || 0, door = C.grab ? C.door : null;
          if (C.handCur !== cur) { C.handCur = cur; C.handFrom = { l: null, r: null }; C.handFrom0 = { l: null, r: null }; C.handArc = { l: {}, r: {}, l2: {}, r2: {} }; }
          const grip = { l: C.hand.l, r: C.hand.r };
          for (const s of ['l', 'r']) {
            // (with no grab handle, both hands go to their grips over the whole climb: left to the clip's reach for a
            // handle until 70%, the arm swung up while he turned, 10-15 cm a frame live on the snowmobile)
            const let0 = C.handArc.bar && C.handArc.bar.off, start = s === door || !C.grab ? 0 : let0 < 0.7 ? Math.max(0.5, let0) : 0.7;   // (sooner once the bar is let go)
            _kcbGrab[s] = null;
            if (u < start && grip[s]) {
              // (the other hand, until it goes to its grip: from where it was shown to where the clip's own arm has it,
              // over the first 20%; left to the clip at once, an arm raised in front dropped 14-16 cm a frame)
              if (!C.handFrom0[s]) C.handFrom0[s] = keloCabShownOrNow(s);
              if (C.bar2 && s !== door) {
                // (the rail on his other side while it is in reach, then to where the arm hangs)
                const G = C.handArc.bar2 || (C.handArc.bar2 = { other: true }), at = keloCabGrabPoint(C, s, _kcbS), k = keloCabGrabWay(G, u, keloCabGrabPast(at, s), KELO_RAIL_OVER, 0.6, 0.14);
                if (k > 0 && k <= 1) keloCabBarHeld(s);
                if (k <= 0) _kcbH[s].copy(keloGroup.localToWorld(_kcbHW2.copy(C.handFrom0[s])));
                else if (k <= 1) keloCabHandWay(C.handFrom0[s], at, k, _kcbH[s], C.handArc[s]);
                else {
                  if (!G.palm) G.palm = keloCabShownOrNow(s);
                  keloCabArc(G.palm, keloCabPalmRaw(s, _kcbHW2), k - 1, _kcbH[s], C.handArc[s + '2']);
                }
                _kcbGrab[s] = _kcbH[s];
                continue;
              }
              keloCabPalmRaw(s, _kcbH[s]).sub(C.handFrom0[s]).multiplyScalar(smoothstep(u / 0.2)).add(C.handFrom0[s]);
              _kcbGrab[s] = keloGroup.localToWorld(_kcbH[s]);
              continue;
            }
            if (u < start || (!grip[s] && s !== door)) continue;
            if (!C.handFrom[s]) C.handFrom[s] = keloCabShownOrNow(s);
            const gp = grip[s] ? grip[s].getWorldPosition(_kcbHW) : null;
            if (s === door) {
              const gr = keloCabGrabPoint(C, s, _kcbS);
              // (on the handle by 38%: by 32% the dozer's, reached for from the ground, moved 9.0 cm a frame)
              if (C.bar && gp) {
                const G = C.handArc.bar || (C.handArc.bar = { gap: () => (keloCab.shown && keloCab.shown[s] ? keloGroup.localToWorld(_kcbHW2.copy(keloCab.shown[s])).distanceTo(keloCabGrabPoint(C, s, _kcbS)) : 0) }), k = keloCabGrabWay(G, u, keloCabGrabPast(gr, s), C.bar2 ? KELO_RAIL_OVER : G.from > 0.25 ? 0.2 : 0.28, 0.78, 1 - (G.off === undefined ? u : G.off), 0.06 * 1.6);
                if (k > 0) keloCabBarHeld(s);
                if (k <= 0) _kcbH[s].copy(keloGroup.localToWorld(_kcbHW2.copy(C.handFrom[s])));
                else if (k <= 1) keloCabHandWay(C.handFrom[s], gr, k, _kcbH[s], C.handArc[s]);
                else {
                  if (!G.palm) G.palm = keloCabShownOrNow(s);
                  keloCabHandWay(G.palm, gp, k - 1, _kcbH[s], C.handArc[s + '2']);
                }
              } else if (u < 0.75 || !gp) keloCabHandWay(C.handFrom[s], gr, u / 0.38, _kcbH[s], C.handArc[s]);
              else keloCabArc(keloGroup.worldToLocal(_kcbAB2.copy(gr)), keloGroup.worldToLocal(_kcbAB.copy(gp)), (u - 0.75) / 0.25, _kcbH[s], C.handArc[s + '2']);
            } else keloCabHandWay(C.handFrom[s], gp, (u - start) / (1 - start), _kcbH[s], C.handArc[s]);
            _kcbGrab[s] = _kcbH[s];
          }
          if (_kcbGrab.l || _kcbGrab.r) return _kcbGrab;
          return null;
        }
      }
      return keloCabBaseReach();
    };
}

// Tipped out of a basket that hit the ground (js/wind.js wreckBalloon): no climb over a rim that is gone (he hung
// 3.3 u up in the air for 3 s doing it). From where he is drawn he falls to the ground under gravity, lands sitting,
// sits a moment and gets up.
const KELO_FALL_G = 9.81 * 1.6, KELO_TIP_SIT = 1.6;   // u/s2; s on the ground before he gets up
function keloCabTipOut() {
      keloCab.last = null; keloCab.out = null; keloCab.seated = null; keloCab.on = null;
      if (typeof keloClip === 'undefined' || !keloGroup) return;
      if (typeof keloReach !== 'undefined' && keloReach && keloReach.fn === keloCabGrabOut) keloReach.fn = null;
      if (keloClip.cur) keloClipEnd();
      keloCab.tip = { from: keloGroup.position.clone(), t: 0, down: 0 };
    }
// Each frame of it: P (his root, with the ground's own place in `ground`) along the fall. True while it runs.
function keloCabTipFrame(P, ground, dt) {
      const T = keloCab.tip;
      if (!T) return false;
      if (state.riding) { keloCab.tip = null; return false; }
      keloClip.req = 'sitGround';
      if (T.down > 0) { T.down += dt; if (T.down > KELO_TIP_SIT) keloCab.tip = null; return false; }
      T.t += dt;
      const h = Math.max(0, T.from.y - ground.y), fall = 0.5 * KELO_FALL_G * T.t * T.t, k = h > 0.01 ? Math.min(1, Math.sqrt(fall / h)) : 1;
      P.set(T.from.x + (ground.x - T.from.x) * k, h > 0.01 ? Math.max(ground.y, T.from.y - fall) : ground.y, T.from.z + (ground.z - T.from.z) * k);
      if (k >= 1) T.down = 1e-3;
      return true;
    }

// Climbing out: the getOut clip runs once he is no longer riding, so the path is taken from the last
// riding frame (world points): seat, down the steps, then to where the driving code stood him
if (typeof keloClipRoot === 'function') {
  const keloCabBaseRoot = keloClipRoot;
  keloClipRoot = function (dt) {
      const P = keloGroup.position, rot = keloGroup.rotation;
      const pre = _kcbW.copy(P), preYaw = rot.y;
      if (keloCab.tip && keloClip.root.O) { keloClip.root.cap = false; keloClip.root.O.set(0, 0, 0); keloClip.root.tx = keloClip.root.ty = keloClip.root.tz = 0; }
      keloCabBaseRoot(dt);
      // (a real fall, every frame of it: js/motion.js has nothing to smooth over)
      if (keloCabTipFrame(P, pre, dt) && typeof keloMotion !== 'undefined' && keloMotion.root && keloMotion.root.prev) keloMotion.root.prev.copy(P);
      const cur = keloClip.cur, L = keloCab.last;
      if (!state.riding) { keloCab.seated = null; keloCab.on = null; }
      const out = cur && cur.A.name === 'drive' && cur.phase === 'out' && !state.riding && L ? cur : null;
      if (!out) {
        if (keloCab.out) { keloCab.out = null; keloCab.last = null; if (keloReach.fn === keloCabGrabOut) keloReach.fn = null; }
        return;
      }
      out.sp = out.clip.d / ((L.rim ? KELO_BASKET.outDur : KELO_CAB.outDur) + KELO_CAB.perStep * Math.max(0, L.steps.length - 2) + KELO_IN_STEP * L.ins.length + (L.fold ? KELO_FOLD_S : 0));
      let first = false;
      if (!keloCab.out || keloCab.out.cur !== out) {
        keloCab.out = { cur: out, u: 0 };
        keloReach.fn = keloCabGrabOut; keloReach.until = Date.now() + 60000;
        first = true;
      }
      const C = L.fold && typeof vehicleMeshes !== 'undefined' ? keloCabOf(vehicleMeshes[L.id]) : null, u = keloCabFoldOut(C, Math.min(1, out.t / out.clip.d));
      keloCab.out.fold = C && u <= 0 ? C : null;
      keloCab.out.pts = [L.seat, ...(L.over ? [L.over] : []), ...(L.rim || []), ...L.ins.map(p => p.root), ...L.steps.slice().reverse(), pre.clone()];
      const outKeys = keloCabOutKeys(L.steps.length, L.rim ? 'rim' : Boolean(L.over), L.ins.length);
      const c = typeof vehClimb !== 'undefined' && vehClimb && vehClimb.dir === 'out' ? vehClimb : null;
      out.sp = keloCabPace(keloCab.out.pts, outKeys, u, out.sp, out.clip.d * (C && C.fold ? 1 - C.fold.share : 1), c ? Math.hypot(c.to.x - c.from.x, c.to.z - c.from.z) * 6 * u * (1 - u) : 0, KELO_CLIMB_PACE / 1.25, !L.near || L.ins.length > 0);   // (js/kelo-clips.js runs an out 1.25 times as fast)
      keloCabPath(keloCab.out.pts, outKeys, u, P, !L.near || L.ins.length > 0);
      P.y -= keloCabKnees(C || keloCabOf(typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[L.id] : null), 'out', u, dt);
      // turn to face the cab side going down, then to the way the driving code faces him
      // (astride, facing forward until the leg is back over the saddle, as getting on)
      // (out of a basket he turns to face along its wall as his hips come up, before a leg goes over)
      const face = L.faceYaw, a = L.over ? smoothstep((u - 0.5) / 0.25) : L.rim ? smoothstep(u / 0.14) : L.ins.length ? 1 - keloCabInsideTurn([1, ...L.ins.map(p => p.turn), ...L.steps.map(() => 0), 0], outKeys, u) : smoothstep(u / 0.35), b = smoothstep((u - 0.7) / 0.3);
      const d = Math.atan2(Math.sin(preYaw - face), Math.cos(preYaw - face));
      rot.y = L.seatYaw + Math.atan2(Math.sin(face - L.seatYaw), Math.cos(face - L.seatYaw)) * a + d * b;
      keloCab.out.u = u;
      // (js/motion.js must not ease from where the driving code stood him to here: this is the real path)
      if (first && typeof keloMotion !== 'undefined' && keloMotion.root && keloMotion.root.prev) keloMotion.root.prev.copy(P);
    };
}
// (the door-side hand on the grab handle on the way down: it goes there from where it is, off the grip, over the
// first fifth of the way, and from 50% (stepping off the top step) lets go, easing down to where his other arm hangs (mirrored, his
// own frame), so the reach that ends with the climb has nothing left to move: dropped at once at 80% it fell 13-20 cm a frame;
// let go from 65% the hand's ease met his own drop off the bottom step and the dozer's moved 11.6 cm a frame, the dump truck's 8.8)
const _kcbGrabOut = { l: null, r: null }, _kcbOutH = new THREE.Vector3(), _kcbHang = new THREE.Vector3();
function keloCabGrabOut() {
      const L = keloCab.last, O = keloCab.out;
      if (!(L && L.grab && O)) return null;
      const s = L.door || (L.side > 0 ? 'l' : 'r'), u = O.u || 0;
      if (O.fold) { for (const h of ['l', 'r']) _kcbGrabOut[h] = O.fold.hand[h] ? O.fold.hand[h].getWorldPosition(_kcbH[h]) : null; return _kcbGrabOut; }   // (he puts it away with his hands on its grips)
      if (L.bar2) {   // (a rail on each side: a hand on each as long as it is in reach, then to where the arm hangs)
        O.rail = O.rail || { l: { arc: [{}, {}] }, r: { arc: [{}, {}] } };
        for (const h of ['l', 'r']) {
          const G = O.rail[h], b = h === s ? L.bar : L.bar2, to = keloCabBarPoint(b[0], b[1], h, G.at || (G.at = new THREE.Vector3()), KELO_RAIL_DROP), H = _kcbH[h];
          G.other = h !== s;
          if (!G.hand) G.hand = keloCabPalmNow(h, new THREE.Vector3());
          const k = keloCabGrabWay(G, u, keloCabGrabPast(to, h), KELO_RAIL_OVER, 0.86, Math.min(0.2, 1 - (G.off === undefined ? u : G.off)), KELO_GRAB_SLACK);
          if (k <= 0) keloCabPalmRaw(h, H).sub(G.hand).multiplyScalar(smoothstep(u / 0.2)).add(G.hand), G.raw = H.clone(), keloGroup.localToWorld(H);
          else if (k <= 1) { keloCabBarHeld(h); keloCabHandWay(G.raw || G.hand, to, k, H, G.arc[0]); }
          else {
            if (!G.palm) G.palm = keloCabPalmNow(h, new THREE.Vector3());
            keloCabArc(G.palm, keloCabPalmRaw(h, _kcbHang), k - 1, H, G.arc[1]);
          }
          _kcbGrabOut[h] = H;
        }
        return _kcbGrabOut;
      }
      if (!O.handFrom) { O.handFrom = keloCabPalmNow(s, new THREE.Vector3()); O.arc = [{}, {}]; }
      const at = L.bar ? keloCabBarPoint(L.bar[0], L.bar[1], s, O.grab || (O.grab = new THREE.Vector3())) : L.grab;
      // (the combine's rail is within his reach only on the top step: a quick reach for it there)
      const way = L.bar ? keloCabGrabWay(O.bar || (O.bar = {}), u, keloCabGrabPast(at, s), O.bar && O.bar.from ? Math.max(0.13, Math.min(0.27, 0.5 - O.bar.from)) : 0.27, 0.62, 0.38, KELO_GRAB_SLACK) : u <= 0.5 ? u / 0.2 : 2;
      if (L.bar && way > 0) keloCabBarHeld(s);
      if (way <= 0) keloGroup.localToWorld(_kcbOutH.copy(O.handFrom));
      else if (L.bar ? way <= 1 : u <= 0.5) keloCabHandWay(O.handFrom, at, way, _kcbOutH, O.arc[0]);
      else {
        const hang = keloCabPalmNow(s === 'l' ? 'r' : 'l', _kcbHang);
        hang.x = -hang.x;
        if (L.bar && !O.bar.palm) O.bar.palm = keloCabPalmNow(s, new THREE.Vector3());
        if (L.bar) keloCabArc(O.bar.palm, hang, way - 1, _kcbOutH, O.arc[1]);
        else keloCabArc(keloGroup.worldToLocal(_kcbAB2.copy(at)), hang, (u - 0.5) / 0.5, _kcbOutH, O.arc[1]);
      }
      _kcbGrabOut.l = s === 'l' ? _kcbOutH : null; _kcbGrabOut.r = s === 'l' ? null : _kcbOutH;
      return _kcbGrabOut;
    }

// Climbing in or out of a cab with anchors: his root height is the climb path's (js/animations.js leaves out the clip's lift)
function keloCabOwnsRoot() {
      const cur = keloClip.cur;
      if (!cur || cur.A.name !== 'drive') return false;
      if (cur.phase === 'out') return Boolean(keloCab.out);
      return cur.phase === 'in' && Boolean(keloCabRiding());
    }

// He is still climbing into the cab he rides: the vehicle waits for him (js/motion.js keloLocomote). That
// starts the moment he gets on, not when the climb clip starts: the first simulation step comes before
// updateVehicles starts the clip, and moved the vehicle then. Its own parked-machine box (js/machinepark.js)
// was still an obstacle in that step and pushed it 1.6 m sideways (trial, dump truck). Without a climb
// clip (no cab, or it never plays) it waits at most KELO_CAB_BOARD_WAIT ms.
const KELO_CAB_BOARD_WAIT = 1000;
function keloCabBoarding() {
      const C = keloCabRiding();
      if (!C) return false;
      const cur = keloClip.cur, drive = cur && cur.A.name === 'drive';
      if (drive && cur.phase === 'in') return true;
      if (drive && cur.phase === 'loop') keloCab.seated = state.riding;
      if (keloCab.seated === state.riding) return false;
      const now = Date.now();
      if (keloCab.on !== state.riding) { keloCab.on = state.riding; keloCab.onAt = now; }
      return now - keloCab.onAt < KELO_CAB_BOARD_WAIT;
    }

// Where he walks to before getting on: js/vehicles.js boardingSpot stands him 1.9 u out on the model's -z side.
// A cab whose steps are in its +z side (the hot-air balloon's toe hole, the helicopter's skid step) has that spot
// mirrored across the vehicle, so he starts beside its steps. (Live, trial 2026-12-15, the balloon: from the far
// side he went up over the rim and through the basket to its toe hole, feet 10-12 cm a frame for 12 frames.)
const _kcbBS = new THREE.Vector3();
if (typeof boardingSpot === 'function') {
  const keloCabBaseSpot = boardingSpot;
  const keloCabSpot = function (v) {
      const s = keloCabBaseSpot(v);
      const m = s && v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      const T = m && typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
      const C = m && !(T && T.mode === 'water') ? keloCabOf(m) : null;
      if (!C || !C.steps.length) return s;
      m.updateMatrixWorld(true);
      const a = v.rotY || 0, seat = m.userData.seat || { x: 0, z: 0 };
      const st = C.wrap.localToWorld(_kcbBS.copy(C.A[C.steps[0]]));
      // (across the vehicle, its own frame: as boardingSpot turns its point by rotY)
      const across = p => Math.sin(a) * (p.x - v.x) + Math.cos(a) * (p.z - v.z) - seat.z;
      const sz = across(s), tz = across(st);
      if (Math.abs(tz) < 0.3 || Math.sign(tz) === Math.sign(sz)) return s;
      // (the spot's own offset along and across, the across part turned to the steps' side)
      const dx = s.x - v.x, dz = s.z - v.z, along = Math.cos(a) * dx - Math.sin(a) * dz, z2 = seat.z - sz;
      return { x: v.x + Math.cos(a) * along + Math.sin(a) * z2, z: v.z - Math.sin(a) * along + Math.cos(a) * z2 };
    };
  boardingSpot = function (v) { const p = keloCabSpot(v); return p && v && typeof vehicleMeshes !== 'undefined' && typeof boardingSpotClear === 'function' ? boardingSpotClear(v, p) : p; };
}

// The cab with anchors he is riding now, if any
function keloCabRiding() { return state.riding && typeof vehicleMeshes !== 'undefined' ? keloCabOf(vehicleMeshes[state.riding]) : null; }

// Feet while he drives (js/kelo-ik.js keloApplyPedals): world ankle targets for keloLeftLeg (L, the driver's
// right) and keloRightLeg (R, the driver's left), or null for the old pedals
const _kcbStand = { L: new THREE.Vector3(), R: new THREE.Vector3(), maxR: 0.998 };
function keloCabFeetTargets() {
      const cur = keloClip.cur;
      if (!cur || cur.A.name !== 'drive') return null;
      if (!state.riding) return cur.phase === 'out' && keloCab.out && keloCab.out.pts ? keloCabClimbFeet('out') : null;
      const C = keloCabOf(typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null);
      if (!C || !(C.pad.heel || C.pad.stand || (C.pad.right && C.pad.left))) return null;
      if (cur.phase === 'in') return C.inPts ? keloCabClimbFeet('in', C) : null;
      if (cur.phase !== 'loop') return null;
      // (standing in a basket: both soles on the floor mark, each under its own hip joint)
      if (C.pad.stand) {
        const up = _kcbW.set(0, 1, 0).transformDirection(C.wrap.matrixWorld), side = _kcbS.copy(C.right).transformDirection(C.wrap.matrixWorld);
        C.pad.stand.getWorldPosition(_kcbStand.L).addScaledVector(up, KELO_IK.ankle);
        _kcbStand.R.copy(_kcbStand.L).addScaledVector(side, -C.hipX);
        _kcbStand.L.addScaledVector(side, C.hipX);
        if (keloCab.last) { const F = keloCab.last.feet || (keloCab.last.feet = { L: new THREE.Vector3(), R: new THREE.Vector3() }); F.L.copy(_kcbStand.L); F.R.copy(_kcbStand.R); }
        return _kcbStand;
      }
      const fwd = _kcbV.copy(C.fwd).transformDirection(C.wrap.matrixWorld), up = _kcbW.set(0, 1, 0).transformDirection(C.wrap.matrixWorld);
      const side = _kcbS.copy(C.right).transformDirection(C.wrap.matrixWorld);
      const pad = (o, out) => o.getWorldPosition(out).addScaledVector(fwd, -0.75 * KELO_IK.toe).addScaledVector(up, KELO_IK.ankle);
      const heel = (dz, out) => C.pad.heel.getWorldPosition(out).addScaledVector(fwd, -KELO_IK.heel).addScaledVector(up, KELO_IK.ankle).addScaledVector(side, dz);
      const R = C.pad.right ? pad(C.pad.right, _kcbFeet.L) : heel(C.hipX, _kcbFeet.L);
      // braking (js/motion.js): the right foot goes across to the brake, lifting clear on the way
      const braking = typeof keloMotion !== 'undefined' && keloMotion.acc < -0.6 && keloMotion.speed > 0.05;
      C.brakeW = dampTo(C.brakeW || 0, braking && C.pad.brake ? 1 : 0, 7, keloAnim.dt || 1 / 60);
      if (C.pad.brake && C.brakeW > 1e-4) R.lerp(pad(C.pad.brake, _kcbBrk), C.brakeW).addScaledVector(up, 0.06 * Math.sin(Math.PI * C.brakeW));
      if (C.pad.left) pad(C.pad.left, _kcbFeet.R); else heel(-C.hipX, _kcbFeet.R);
      // (where they were, for the way out)
      if (keloCab.last) { const F = keloCab.last.feet || (keloCab.last.feet = { L: new THREE.Vector3(), R: new THREE.Vector3() }); F.L.copy(_kcbFeet.L); F.R.copy(_kcbFeet.R); }
      return _kcbFeet;
    }

// Feet on the steps while he climbs in or out: at each stretch of the climb path one foot (taking turns) goes
// up (or down) to the next tread in the first half, the other follows in the second half, each lifted clear
// on the way; in, from where his feet stood to the pedals and heel rest; out, the reverse, to the ground where
// the driving code stands him. World ankle targets, like the driving ones.
const KELO_STEP_HEEL = 0.1 * 1.6, KELO_STEP_SWING = 0.6;   // (how far out from a tread's middle his ankle is; SWING: the part of a step up or down in which the foot has gone up, or out)
const _kcbHipW = new THREE.Vector3(), _kcbSO = new THREE.Vector3();
// (climb: they start where his feet stand, so js/kelo-ik.js keloApplyPedals takes them at full weight at once)
const _kcbClimb = { L: new THREE.Vector3(), R: new THREE.Vector3(), maxR: 0.998, climb: true }, _kcbA = new THREE.Vector3(), _kcbB = new THREE.Vector3(), _kcbHip = new THREE.Vector3();
function keloCabClimbFeet(dir, C) {
      const ank = KELO_IK.ankle, yaw = keloGroup.rotation.y, hx = typeof keloLeftLeg !== 'undefined' && keloLeftLeg ? keloLeftLeg.position.x : -0.13;
      // the stations each foot stands at: [start, tread 1..n, end] (world), his hip spread across his own facing
      let st, u, ks, X = null, R = null, flat = [0, 0];   // (flat: the stations on a floor inside, no tread's edge there)
      const raw = {};
      if (dir === 'in') {
        C.wrap.updateMatrixWorld(true);
        if (!C.inFeet || C.inFeetCur !== C.inCur) {
          // (where his feet were when he started up: the ankles as drawn last frame (keloCabShownPalms), in the vehicle's
          // frame; read from this frame's pose before the leg IK, a foot of a man walking up moved 20-34 cm in the first frame)
          C.inFeetCur = C.inCur;
          keloGroup.updateMatrixWorld(true);
          const S = keloCab.shown;
          C.inFeet = { L: C.wrap.worldToLocal(S ? S.L.clone() : keloLeftFoot.getWorldPosition(new THREE.Vector3())), R: C.wrap.worldToLocal(S ? S.R.clone() : keloRightFoot.getWorldPosition(new THREE.Vector3())) };
          C.inEnd = null;
        }
        // (the end: where the driving targets will be; taken once from the loop's own sum at the seat)
        if (!C.inEnd) C.inEnd = keloCabSeatFeet(C);
        const tread = C.steps.map(n => C.wrap.localToWorld(new THREE.Vector3().copy(C.A[n])));
        X = { hp: C.hp.getWorldPosition(_kcbX.hp), across: _kcbX.across.set(0, 0, 1).transformDirection(C.wrap.matrixWorld) };
        st = {};
        for (const sd of ['L', 'R']) {
          const end = C.wrap.localToWorld(C.inEnd[sd].clone());
          // (astride, standing over the saddle: both feet in their foot wells, the one that went over on its far board)
          const over = C.straddle ? [end.clone()] : [];
          // (hanging under his hips as they come up outside the rim, the inside leg over as he sits astride it, then
          // the outside one as his hips go in over the floor)
          const rim = C.basket ? keloCabRimFeet(C).map(f => C.wrap.localToWorld(f[sd].clone())) : [];
          st[sd] = [C.wrap.localToWorld(C.inFeet[sd].clone()), ...tread.map(t => t.clone()), ...C.ins.map(p => C.wrap.localToWorld(p.foot.clone())), ...over, ...rim, end];
          raw[sd] = st[sd].map((p, i) => i === 0 || i > tread.length + C.ins.length); flat = [tread.length, tread.length + C.ins.length];
        }
        if (C.basket) R = keloCabWallOf(C, _kcbWall);
        u = Math.min(1, C.climbU || 0); ks = keloCabInKeys(C.steps.length, keloCabOverKind(C), C.ins.length);
      } else {
        const L = keloCab.last, O = keloCab.out, end = O.pts[O.pts.length - 1];
        if (!L.feet) return null;
        const tread = L.treads.slice().reverse();
        // (astride: standing up over the saddle first, the feet still where they were)
        const ov = L.over ? 1 : 0;
        st = {};
        for (const sd of ['L', 'R']) {
          // (hanging under his hips as they come up inside the rim, the outside leg out as he sits astride it, then the
          // inside one as his hips go out over the toe hole)
          const rim = L.rim ? L.rimFeet.map(f => f[sd].clone()) : [];
          st[sd] = [L.feet[sd].clone(), ...(ov ? [L.feet[sd].clone()] : []), ...rim, ...L.ins.map(p => p.foot.clone()), ...tread.map(t => t.clone()), new THREE.Vector3(end.x, end.y, end.z)];
          raw[sd] = st[sd].map((p, i) => i <= ov + rim.length); flat = [0, L.ins.length];
        }
        if (L.rim) R = L.wall;
        u = O.u || 0; ks = keloCabOutKeys(L.steps.length, L.rim ? 'rim' : Boolean(L.over), L.ins.length);
        X = L.hp ? { hp: L.hp, across: L.across } : null;
      }
      // treads and the ground are surfaces: his ankle above them, each foot its hip's width to its side
      const n = st.L.length - 1, D = dir === 'in' ? C : keloCab.last, cab = X && (!D.near || D.ins.length > 0) && !R, out1 = cab ? _kcbSO.copy(X.across).multiplyScalar(D.side) : null, heel = KELO_STEP_HEEL;
      for (const side of ['L', 'R']) {
        const sx = side === 'L' ? hx : -hx;
        _kcbHip.set(sx * Math.cos(yaw), 0, -sx * Math.sin(yaw));
        // (a basket's toe hole: each foot its hip's width along the wall, never across it into the wicker: facing along
        // the rim, his inside foot's spot was 4 cm inside the wall's face)
        const hip = R ? _kcbHipW.copy(_kcbHip).addScaledVector(R.n, -_kcbHip.dot(R.n)) : _kcbHip;
        for (let i = 0; i <= n; i++) {
          if (raw[side][i]) continue;           // (ankle points already)
          st[side][i].add(hip).y += ank;
          // (on a tread stands the ball of his foot, his heel and shin out from it: in the tread's middle his shin was in the one over it, 5 cm)
          if (out1 && i > 0 && i < n && !(i > flat[0] && i <= flat[1])) st[side][i].addScaledVector(out1, heel);
        }
      }
      let i = 0;
      while (i < ks.length - 2 && u > ks[i + 1]) i++;
      const k = Math.max(0, Math.min(1, (u - ks[i]) / Math.max(1e-6, ks[i + 1] - ks[i])));
      // the leading foot takes turns: the driver's left (R) first going up
      const sit = D.ins.length ? dir === 'in' ? (i === n - 1 && D.ins[D.ins.length - 1]) : (i === 0 && D.ins[0]) : null, swap = Boolean(sit && sit.inner === dir);
      const lead = ((i % 2 === 0) === (dir === 'in' && !(typeof keloDoorSideways === 'function' && keloDoorSideways()))) !== swap ? 'R' : 'L';   // (in by a door he goes in facing forward: the foot by the seat first, js/cabdoors.js)
      // (a foot going over a saddle takes the whole stretch: up, across, down)
      const crossing = X && ['L', 'R'].some(sd => keloCabCrosses(st[sd][i], st[sd][Math.min(n, i + 1)], X));
      for (const side of ['L', 'R']) {
        const a = st[side][i], b = st[side][Math.min(n, i + 1)];
        // (a leg swung over a basket's rim takes the whole stretch)
        const rim = R && keloCabOverWall(a, b, R);
        // (the leading foot over the first half of the stretch, more of it for a long one: the combine's first tread,
        // well up and out from where he stands, took a foot 17 cm a frame over half; the other foot over the second half)
        const w = Math.min(0.85, Math.max(0.5, a.distanceTo(b) / (1.2 * 1.6)));
        const kk = crossing || rim ? smoothstep(k) : side === lead ? smoothstep(k / w) : typeof keloDoorSideways === 'function' && dir === 'in' && keloDoorSideways() ? smoothstep((k - 0.3) / 0.45) : smoothstep((k - 0.5) / 0.5);
        const out = _kcbClimb[side].copy(a).lerp(b, kk);
        // (up first and then in over the edge, out over it and then down: straight across, the foot and the shin over it went through the sill and the floor)
        if (cab && !crossing && Math.abs(b.y - a.y) > 0.05) { const m = KELO_STEP_SWING, soon = smoothstep(kk / m), late = smoothstep((kk - 1 + m) / m), up = b.y > a.y, h = up ? late : soon; out.x = a.x + (b.x - a.x) * h; out.z = a.z + (b.z - a.z) * h; out.y = a.y + (b.y - a.y) * (up ? soon : late); }
        out.y += 0.1 * Math.sin(Math.PI * kk);
        if (X) keloCabOverSaddle(a, b, kk, out, X);
        if (rim) keloCabOverRim(a, b, kk, out, R);
      }
      return _kcbClimb;
    }
// A foot that goes from one side of a saddle to the other (a snowmobile's running boards: mounting astride, the
// right leg over): it lifts first, goes across only once it is up, and passes with the sole 10 cm over the cushion
// (the H-point's height: it is 10 cm over it), then comes down. A cab's pedals are within the seat's width, so a
// foot only counts as crossing when both ends are more than 25 cm out from the seat's middle, on opposite sides.
// (Straight across, the leg went through the saddle and the tunnel under it: 9.6 cm deep getting on, 12.3 off.)
const _kcbX = { hp: new THREE.Vector3(), across: new THREE.Vector3() }, _kcbOS = new THREE.Vector3();
function keloCabCrosses(a, b, X) {
      const za = _kcbOS.copy(a).sub(X.hp).dot(X.across), zb = _kcbOS.copy(b).sub(X.hp).dot(X.across), far = 0.25 * 1.6;
      return za * zb < 0 && Math.abs(za) > far && Math.abs(zb) > far;
    }
function keloCabOverSaddle(a, b, kk, out, X) {
      if (!keloCabCrosses(a, b, X)) return out;
      const base = out.y - 0.1 * Math.sin(Math.PI * kk);
      out.copy(a).lerp(b, smoothstep((kk - 0.2) / 0.6));
      const clear = X.hp.y + KELO_IK.ankle, up = smoothstep(kk / 0.3) * smoothstep((1 - kk) / 0.3);
      out.y = base + Math.max(0, clear - base) * up + 0.1 * Math.sin(Math.PI * kk);
      return out;
    }

// A basket's wall (world): a point on its face at the rim's top, and its outward normal (across the vehicle)
const _kcbWall = { p: new THREE.Vector3(), n: new THREE.Vector3() };
function keloCabWallOf(C, out) {
      out.p = C.wrap.localToWorld((out.p || new THREE.Vector3()).set(C.A.stand.x, C.basket.top, C.basket.z));
      out.n = (out.n || new THREE.Vector3()).set(0, 0, C.side).transformDirection(C.wrap.matrixWorld);
      return out;
    }
// A foot from one side of a basket's wall to the other (ankle points, world)
const _kcbOW = new THREE.Vector3();
function keloCabOverWall(a, b, R) { return _kcbOW.copy(a).sub(R.p).dot(R.n) * _kcbOW.copy(b).sub(R.p).dot(R.n) < 0; }
// Over the rim: the foot lifts first, goes across only once it is up, passes with the sole KELO_BASKET.clear over the
// rim's top, and comes down on the other side. (Straight across, the leg went through the wicker wall.) While it is
// low it swings out from the wall on the side it is on (KELO_BASKET.swing), so the knee folding up clears the padded
// rim: lifted straight up beside it, the knee went 3 cm into the rim roll.
function keloCabOverRim(a, b, kk, out, R) {
      const base = a.y + (b.y - a.y) * kk;
      out.copy(a).lerp(b, smoothstep((kk - 0.3) / 0.4));
      const clear = R.p.y + KELO_BASKET.clear + KELO_IK.ankle, up = smoothstep(kk / 0.35) * smoothstep((1 - kk) / 0.35);
      out.y = base + Math.max(0, clear - base) * up;
      const sa = Math.sign(_kcbOW.copy(a).sub(R.p).dot(R.n)), sb = Math.sign(_kcbOW.copy(b).sub(R.p).dot(R.n));
      const w = kk < 0.5 ? sa * Math.sin(2 * Math.PI * kk) : -sb * Math.sin(2 * Math.PI * kk);
      return out.addScaledVector(R.n, KELO_BASKET.swing * w);
    }

// Where his ankles will be once seated (model frame): the driving targets with no brake
function keloCabSeatFeet(C) {
      const T = keloCabAnkleTargets(C, {});
      const L = T.l.clone(), R = T.r.clone();
      // (the pedals hang on controls and the heel rest on the house: as they are now)
      const now = (o, v) => { if (!o) return v; const w = o.getWorldPosition(new THREE.Vector3()); C.wrap.worldToLocal(w); return w.addScaledVector(C.fwd, -0.75 * KELO_IK.toe).add(_kcbA.set(0, KELO_IK.ankle, 0)); };
      return { L: C.pad.right ? now(C.pad.right, L) : L, R: C.pad.left ? now(C.pad.left, R) : R };
    }
