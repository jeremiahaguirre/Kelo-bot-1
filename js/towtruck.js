// Kelo-bot-1 — js/towtruck.js
// Loaded after js/machinepark.js, before js/maintenance.js. A heavy tow truck (a "wrecker"), the machine
// maintenance.js sends for a broken-down vehicle away from the shop. Like the other heavy machines he asks
// for one at the Post Office, learns it (know-how, diesel) and parks it with the heavy machines.
// Built with js/heavykit.js like the other heavy machines, in metres at a heavy wrecker's real size: about 10 m long, 2.5 m wide, 3.8 m tall to its exhaust
// stacks (3.4 m to the light bar), with a 6.5 m wheelbase (steer axle to the middle of the tandem), then scaled to world units
// (1.6 a metre, HV_U, like the modern dump truck, dozer, grader and excavator in js/heavymodels.js); +x is
// forward. Three axles, a rotating recovery boom with its winch, and a hydraulic wheel-lift (underlift) at the
// back whose arm lowers, reaches under a vehicle's front wheels and lifts them clear (maintenance.js
// animates it, in the model's own metres).
const WRECKER_U = typeof HV_U === 'number' ? HV_U : 1.6;

const WRECKER_RE = /\b(tow ?truck|wrecker|recovery truck|rotator truck)\b/i;
const WRECKER_ASK = 'A heavy wrecker tow truck';   // (with a recovery boom and a wheel-lift: the model below)
// The wheel-lift arm's angles (radians about the truck's width axis): stowed folded up against the back (its
// reach slid in), lowered with its cradles on the ground, and lifting with the cradles' tops 0.42 m up (the
// cradles are 2.95 m out from the hinge, 0.75 m up, with the reach slid out: asin(0.69 / 2.95) and
// asin(0.33 / 2.95)). `reach`: how far the inner arm slides out (model units)
const WRECKER_LIFT = { stowed: 1.35, down: -0.236, up: -0.112 };
const WRECKER_LIFT_TOP = 0.42 * WRECKER_U;   // units: the cradles' tops (so the lifted tyres' bottoms) when lifted
const WRECKER_LEVERS = { x: -4.45, y: 1.13, z: 1.3 };   // the wheel-lift's levers, on either side (metres)
const WRECKER_REACH = { in: -0.2, out: -1.4 };

function wreckerModel() {
      // Built like the other heavy machines (js/heavykit.js): metres at HV_U, static parts merged per material,
      // clear-coated paint with dirt low down and worn edges (hvGrime), rubber, chrome, glass, lamps, decals.
      // A real heavy wrecker for reference: about 10 m long, 2.5 m wide, 3.3 m to the cab's light bar and about
      // 3.8 m to its exhaust stacks, a 6.5 m wheelbase (steer axle to the middle of the tandem), 1.1 m tyres.
      const root = new THREE.Group(), P = hvParts(), low = hvLow();
      const red = 'paint:b91c1c', redC = 'paintc:bd2020', white = 'paint:eef1f4', amber = 'paint:f59e0b';
      // --- Chassis: frame rails, cross members, the push bumper, tanks, battery box, steps
      [-0.5, 0.5].forEach(z => P.add(hvRBox(8.9, 0.3, 0.12, 0.02), 'steel', 0.2, 0.98, z));
      [-4.1, -1.5, 0.9, 2.6, 4.4].forEach(x => P.add(hvRBox(0.1, 0.2, 1.0, 0.02), 'steel', x, 0.98, 0));
      P.add(hvRBox(0.36, 0.46, 2.5, 0.08), 'steel', 4.85, 0.82, 0);                                    // push bumper
      [-0.85, 0.85].forEach(z => P.add(hvRBox(0.12, 0.34, 0.16, 0.03), 'rubber', 5.06, 0.82, z));      // push pads
      [-0.6, 0.6].forEach(z => P.add(hvTubeGeo([[4.98, 0.62, z - 0.07], [5.06, 0.55, z], [4.98, 0.62, z + 0.07]], 0.025), 'black'));   // tow hooks
      const tank = hvCyl(0.3, 0.3, 1.58, low ? 14 : 28); tank.rotateZ(Math.PI / 2);
      [-1, 1].forEach(s => {
        P.add(tank, 'steel', 1.41, 0.8, s * 0.86);                                                       // twin saddle tanks
        [0.85, 1.97].forEach(x => P.add(hvCyl(0.315, 0.315, 0.05, 28), 'black', x, 0.8, s * 0.86, 0, 0, Math.PI / 2));
        hvSteps(P, 1.62, 0.6, s * 1.24, 2, 0.4, 0.42, 0.22);
      });
      // --- Hood, front fenders, grille and lights (a long conventional nose)
      const hood = [[2.95, 1.18], [4.72, 1.18], [4.84, 1.46], [4.8, 2.16], [4.52, 2.3], [2.95, 2.42]];
      P.add(hvExt(hood, 2.0, 0.13), red, 0, 0, 0);
      [-1, 1].forEach(s => {
        const arch = hvArcPlate(3.55, 0.55, 0.68, hvDeg(-8), hvDeg(188), 0.06, low ? 8 : 16);
        P.add(hvExt(arch, 0.46, 0.02), red, 0, 0, s * 1.06);
        P.add(hvRBox(1.3, 0.08, 0.38, 0.03), red, 3.8, 1.26, s * 1.06);
        P.add(hvDecalGeo(0.34, 0.15, 'louvre'), 'atlas', 4.2, 1.62, s * 1.002, 0, s > 0 ? 0 : Math.PI, 0);
        P.add(hvRBox(0.08, 0.18, 0.44, 0.05), 'black', 4.8, 1.42, s * 0.72);
        P.add(new THREE.PlaneGeometry(0.4, 0.14), 'lens', 4.846, 1.42, s * 0.72, 0, Math.PI / 2, 0);
        P.add(hvRBox(0.05, 0.08, 0.1, 0.02), 'lamp:ffa31a', 4.83, 1.42, s * 0.97);
      });
      P.add(hvDecalGeo(1.1, 0.66, 'grille'), 'atlas', 4.855, 1.72, 0, 0, Math.PI / 2, 0);
      P.add(hvTubeGeo([[4.83, 1.37, -0.58], [4.87, 2.07, -0.58], [4.87, 2.07, 0.58], [4.83, 1.37, 0.58], [4.83, 1.37, -0.58]], 0.035, false), 'chrome');
      // --- Cab: painted walls, glass, roof, the amber light bar; a door on the driver's (left) side
      const x0 = 1.42, x1 = 2.95, zw = 1.22, fl = 1.5, belt = 2.24, roofY = 3.12;
      const cx = (x0 + x1) / 2, L = x1 - x0;
      P.add(hvRBox(L, 0.08, zw * 2, 0.03), 'steel', cx, fl - 0.04, 0);
      const tdoor = hvGroup(x1 - 0.05, 0, -zw), TD = hvParts();
      [-1, 1].forEach(s => {
        const Q = s < 0 ? { add: (g, m, x = 0, y = 0, z = 0, ...r) => TD.add(g, m, x - (x1 - 0.05), y, z + zw, ...r) } : P;
        Q.add(hvRBox(L - 0.1, belt - fl + 0.12, 0.07, 0.035), red, cx, (fl + belt) / 2 - 0.06, s * zw);
        P.add(hvRBox(0.08, roofY - belt, 0.08, 0.03), red, x0 + 0.04, (belt + roofY) / 2, s * (zw - 0.02));
        P.add(hvRodGeo([x1 - 0.02, belt, s * (zw - 0.04)], [x1 - 0.2, roofY, s * (zw - 0.06)], 0.045), red);
        Q.add(new THREE.PlaneGeometry(L - 0.12, roofY - belt - 0.04), 'glass', cx - 0.03, (belt + roofY) / 2, s * zw);
        Q.add(hvTubeGeo([[x0 + 0.1, belt + 0.02, s * zw * 1.01], [x0 + 0.1, roofY - 0.04, s * zw * 1.01], [x1 - 0.22, roofY - 0.04, s * zw * 1.01], [x1 - 0.06, belt + 0.02, s * zw * 1.01]], 0.015, false), 'black');
        if (s > 0) Q.add(hvRBox(0.03, 0.03, 0.2, 0.01), 'chrome', x0 + 0.3, belt - 0.12, s * (zw + 0.04));
        if (s < 0) {   // (the door comes down over the top step; its handle low on it, worked from the ground, and inside the pull along the sill: js/cabdoors.js)
          const dx = x => x - (x1 - 0.05), lo = fl - 0.23;
          TD.add(hvRBox(1.4, 0.17, 0.02, 0.008), red, dx(2.17), lo + 0.085, -0.03); TD.add(hvRBox(0.17, 0.056, 0.008, 0.004), 'black', dx(1.56), fl - 0.165, -0.043); TD.add(hvRBox(0.13, 0.022, 0.024, 0.008), 'chrome', dx(1.56), fl - 0.16, -0.058);
          TD.add(hvRBox(0.52, 0.026, 0.026, 0.01), 'black', dx(1.915), belt + 0.10, 0.15); [1.68, 2.15].forEach(x => { TD.add(hvRBox(0.022, 0.15, 0.022, 0.008), 'black', dx(x), belt + 0.03, 0.15); TD.add(hvRBox(0.022, 0.022, 0.12, 0.008), 'black', dx(x), belt - 0.05, 0.095); });
        }
        Q.add(hvDecalGeo(0.7, 0.16, 'logo'), 'decal', cx, fl + 0.32, s * (zw + 0.04), 0, s > 0 ? 0 : Math.PI, 0);
        P.add(hvRodGeo([1.405, 1.56, s * 1.28], [1.405, 2.56, s * 1.28], 0.018), 'chrome'); [1.6, 2.52].forEach(y => P.add(hvRodGeo([1.405, y, s * 1.28], [1.46, y, s * 1.2], 0.014), 'chrome'));   // (clear of the door's free edge)
        hvMirror(P, x1 + 0.12, 2.5, s * 1.52, x1 - 0.05, 2.55, s * zw, 0.18, 0.38);
        hvExhaust(P, x0 - 0.12, 1.3, s * 1.3, 2.45, 0.08);                                              // stacks to 3.75 m
      });
      P.add(hvRBox(0.07, belt - fl + 0.12, zw * 2, 0.03), red, x1, (fl + belt) / 2 - 0.06, 0);
      P.add(hvRBox(0.07, roofY - fl, zw * 2, 0.03), red, x0, (fl + roofY) / 2, 0);
      P.add(new THREE.PlaneGeometry(1.0, 0.36), 'glass', x0 + 0.04, 2.62, 0, 0, Math.PI / 2, 0);
      const ws = new THREE.PlaneGeometry(zw * 2 - 0.1, Math.hypot(roofY - belt, 0.18)); ws.rotateY(Math.PI / 2); ws.rotateZ(Math.atan2(0.18, roofY - belt));
      P.add(ws, 'glass', x1 - 0.1, (belt + roofY) / 2, 0);
      P.add(hvRBox(L + 0.1, 0.12, zw * 2 + 0.06, 0.06), redC, cx - 0.04, roofY + 0.06, 0);
      P.add(hvRBox(0.32, 0.1, 1.9, 0.04), 'black', x1 - 0.35, roofY + 0.17, 0);                          // light bar base
      for (let i = 0; i < 6; i++) P.add(hvRBox(0.26, 0.1, 0.26, 0.04), 'lamp:ffa31a', x1 - 0.35, roofY + 0.25, -0.8 + i * 0.32);
      // inside: two seats, the dash
      [-0.5, 0.5].forEach(z => {
        P.add(hvRBox(0.5, 0.13, 0.5, 0.06), 'seat', 1.95, 1.965, z);
        P.add(hvRBox(0.12, 0.7, 0.5, 0.06), 'seat', 1.68, 2.34, z, 0, 0, 0.14);
        P.add(hvRBox(0.32, 0.42, 0.32, 0.05), 'black', 1.95, 1.7, z);
      });
      P.add(hvRBox(0.42, 0.14, zw * 2 - 0.15, 0.06), 'interior', x1 - 0.25, belt + 0.02, 0, 0, 0, 0.18);
      P.add(new THREE.BoxGeometry(L - 0.1, 0.012, zw * 2 - 0.1), 'black', cx, fl + 0.006, 0);
      // --- Recovery body: side toolboxes, the deck, rear fenders, the boom's turret
      [-1, 1].forEach(s => {
        P.add(hvRBox(4.84, 0.89, 0.47, 0.04), white, -1.86, 1.715, s * 0.975); P.add(hvRBox(1.68, 0.66, 0.47, 0.04), white, -0.28, 0.99, s * 0.975);
        for (let i = 0; i < 5; i++) P.add(hvRBox(0.56, 0.62, 0.02, 0.02), 'paint:d6dbe1', -1.41 - i * 0.602, 1.65, s * 1.21);   // locker doors
        [0.15, -0.67].forEach(x => P.add(hvRBox(0.77, 1.25, 0.02, 0.02), 'paint:d6dbe1', x, 1.345, s * 1.21));
        P.add(hvDecalGeo(3.0, 0.06, 'reflect'), 'decal', -2.75, 1.31, s * 1.222, 0, s > 0 ? 0 : Math.PI, 0);
        P.add(hvRBox(0.03, 0.62, 0.5, 0.02), 'rubber', -4.24, 0.52, s * 0.8);                             // mud flaps
      });
      // the wheel-lift's valve box at the back corner on each side, two levers standing up from it (WRECKER_LEVERS)
      [-1, 1].forEach(s => {
        P.add(hvRBox(0.2, 0.2, 0.3, 0.02), 'steel', WRECKER_LEVERS.x, 0.92, s * 1.2);
        [-0.06, 0.06].forEach(x => { P.add(hvCyl(0.008, 0.008, 0.12, 6), 'chrome', WRECKER_LEVERS.x + x, 1.07, s * WRECKER_LEVERS.z); P.add(hvCyl(0.02, 0.02, 0.045, 8), 'black', WRECKER_LEVERS.x + x, WRECKER_LEVERS.y, s * WRECKER_LEVERS.z); });
      });
      P.add(hvUV(new THREE.BoxGeometry(4.8, 0.06, 1.5), 'tread'), 'atlas', -1.86, 1.15, 0);
      P.add(hvRBox(0.05, 1.2, 2.04, 0.01), white, 0.535, 1.74, 0); P.add(hvRBox(0.6, 0.95, 0.47, 0.03), red, -1.5, 1.65, 0);            // headboard, the mast under the boom
      [-0.256, 0.256].forEach(z => P.add(hvRBox(0.52, 1.56, 0.05, 0.02), red, -1.5, 1.96, z)); P.add(hvRBox(0.24, 0.26, 2.0, 0.02), 'steel', -1.3, 0.72, 0);
      // rear: cross member, lamps, conspicuity tape, the hazard chevrons
      P.add(hvRBox(0.14, 0.3, 2.4, 0.03), 'steel', -4.5, 1.0, 0);
      [-1.0, 1.0].forEach(z => { P.add(hvRBox(0.05, 0.3, 0.14, 0.03), 'lamp:ff2414', -4.32, 1.68, z); P.add(hvRBox(0.05, 0.13, 0.14, 0.03), 'lamp:ffa31a', -4.32, 1.45, z); });
      P.add(hvDecalGeo(1.8, 0.1, 'hazard'), 'atlas', -4.575, 1.0, 0, 0, -Math.PI / 2, 0);
      P.build(root);
      TD.build(tdoor); root.add(tdoor);
      // --- Wheels: steered fronts, a tandem drive with duals
      [-1, 1].forEach(s => { const w = hvWheel(0.55, 0.32, 'alu', 'block', s); w.position.set(3.55 * HV_U, 0.55 * HV_U, s * 1.04 * HV_U); root.add(w); });
      [-2.25, -3.6].forEach(x => root.add(hvAxle(x, 0.55, 0.55, 0.3, 1.6, 'alu', 'block', true)));
      // --- The moving parts are built in metres in a group scaled to the world (maintenance.js animates them in
      // the model's metres): the recovery boom on its turret, and the wheel-lift hinged under the back
      const mg = new THREE.Group();
      mg.scale.setScalar(HV_U);
      root.add(mg);
      // the boom (wreckerBoomPose): the outer beam with its winches, the beam that slides out of it with the head, the ropes along its top, the
      // two lines and the hooks that hang from the head; its lift rams re-aim by themselves (js/heavykit.js hvRam), beside the file's model too
      const part = (x, y, z, to, fill) => { const g = new THREE.Group(), Q = hvParts(1); fill(Q); Q.build(g); g.position.set(x, y, z); to.add(g); return g; };
      const boom = part(-1.5, 2.55, 0, mg, Q => { Q.add(hvRBox(2.94, 0.42, 0.43, 0.04), red, -1.21, 0, 0); Q.add(hvCyl(0.12, 0.12, 0.6, 12), 'steel', -0.45, 0.37, 0, Math.PI / 2); });
      const boomExt = part(-2.7, 0, 0, boom, Q => { Q.add(hvRBox(1.98, 0.3, 0.33, 0.02), white, 0.79, 0, 0); Q.add(hvRBox(0.32, 0.42, 0.4, 0.04), 'steel', -0.21, 0.06, 0); });
      const ropes = part(-0.45, 0.25, 0, boom, Q => [-0.13, 0.13].forEach(z => Q.add(hvRodGeo([0, 0, z], [-2.48, 0, z], 0.01), 'black')));
      const lines = part(-0.35, 0.13, 0, boomExt, Q => [-0.13, 0.13].forEach(z => Q.add(hvRodGeo([0, 0, z], [0, -0.8, z], 0.01), 'black')));
      const hook = part(-0.35, -0.67, 0, boomExt, Q => [-0.13, 0.13].forEach(z => Q.add(hvRBox(0.1, 0.32, 0.07, 0.02), 'iron', 0, -0.17, z)));
      [-0.4, 0.4].forEach(z => hvRam(root, root, root, [-1.76, 1.29, z], boom, [-1.35 / HV_U, -0.18 / HV_U, z / HV_U], 0.06, 0.04, 'steel', 0.58));
      // the outriggers: the beam out of its housing, the jack down to the ground
      const [outrig_L, outrig_R] = [-1, 1].map(i => part(-1.3, 0.72, i * 1.11, mg, Q => { Q.add(hvRBox(0.17, 0.19, 0.95, 0.01), 'steel', 0, 0, -i * 0.475); Q.add(hvRBox(0.2, 0.68, 0.17, 0.02), red, 0, 0.1, 0); }));
      const [jack_L, jack_R] = [outrig_L, outrig_R].map(o => part(0, -0.2, 0, o, Q => { Q.add(hvRBox(0.13, 0.6, 0.1, 0.01), 'steel', 0, 0.2, 0); Q.add(hvCyl(0.15, 0.15, 0.04, 12), 'black', 0, -0.16, 0); }));
      const lift = new THREE.Group(), LA = hvParts(1);
      LA.add(hvRBox(1.6, 0.22, 0.34, 0.04), 'steel', -0.8, 0, 0);
      LA.build(lift);
      const reach = new THREE.Group(), R = hvParts(1);
      R.add(hvRBox(1.2, 0.18, 0.28, 0.03), 'iron', -0.6, 0, 0);
      R.add(hvRBox(0.22, 0.2, 2.2, 0.04), 'steel', -1.2, 0, 0);                                           // crossbar
      [-0.95, 0.95].forEach(z => {
        R.add(hvRBox(0.75, 0.12, 0.2, 0.03), amber, -1.55, 0, z * 0.85);                                  // wheel cradles
        R.add(hvRBox(0.12, 0.25, 0.32, 0.03), amber, -1.9, 0.1, z * 0.85);
      });
      R.build(reach);
      reach.position.set(WRECKER_REACH.in, 0, 0);
      lift.add(reach);
      lift.position.set(-4.6, 0.75, 0);
      lift.rotation.z = -WRECKER_LIFT.stowed;   // (+x forward: the arm points back, so tipping it up is negative z)
      mg.add(lift);
      // (as they are built: the file's parts are matched to them there, also when it comes in the middle of a tow, js/vehicleglb.js vglbPlan)
      [lift, reach, boom, boomExt, ropes, lines, hook, outrig_L, outrig_R, jack_L, jack_R].forEach(o => { o.userData.restPos = o.position.clone(); o.userData.restQuat = o.quaternion.clone(); });
      const w = miniature(root, { seat: HV_SEAT(1.95, 2.03, -0.5), lift, liftReach: reach, boom, boomExt, ropes, lines, hook, outrig_L, outrig_R, jack_L, jack_R, wrecker: true, door: tdoor, doorHinge: 'front',
        // (its steps are straight over each other: he stands on the balls of his feet, his ankles 5 cm outside the treads' edge, 1.35 m out. With his
        // feet in their middle his shins went through the upper step, 1.3 s getting in and 1.5 s getting out)
        anchors: hvCabMarks(1.95, 2.03, -0.5, 1.5, [[1.62, 0.615, 1.4], [1.62, 1.015, 1.4]], 1.405) });
      // (the file's cab has its own wheel, dash and levers: js/cabs.js then builds none in it)
      Object.defineProperty(w.userData, 'cabDrawn', { get() { return this.glbModel ? undefined : 'wrecker'; }, enumerable: true, configurable: true });
      return w;
    }
// The recovery boom and the outriggers, set by hand (metres and radians): lift 0 (at rest) to 0.9 up, out 0 to 1.6, drop how far the hooks hang
// under the head (0.8 at rest), legs 0 to 1 (the beams 0.8 m out first, then the jacks 0.34 m down to the ground). The lines hang straight down
const WRECKER_BOOM = { lift: 0.9, out: 1.6, drop: 0.8, legOut: 0.8, legDown: 0.34 };
function wreckerBoomPose(u, p) {
      if (!u || !u.boom || !u.boomExt) return false;
      const W = WRECKER_BOOM, to = (v, hi) => Math.max(0, Math.min(hi, Number(v) || 0)), a = to(p.lift, W.lift), out = to(p.out, W.out), drop = Math.max(0.3, Number.isFinite(p.drop) ? p.drop : W.drop), legs = to(p.legs, 1);
      u.boom.rotation.z = -a; u.boomExt.position.x = -2.7 - out; u.ropes.scale.x = (2.48 + out) / 2.48;
      u.lines.rotation.z = a; u.lines.scale.y = drop / W.drop; u.hook.rotation.z = a; u.hook.position.set(-0.35 + Math.sin(a) * drop, 0.13 - Math.cos(a) * drop, 0);
      [['L', -1], ['R', 1]].forEach(([n, i]) => { u['outrig_' + n].position.z = i * (1.11 + W.legOut * Math.min(1, legs * 2)); u['jack_' + n].position.y = -0.2 - W.legDown * Math.max(0, legs * 2 - 1); });
      return true;
    }

// --- One of his vehicles: type, know-how (diesel), skill, model, parking, driving size, cab --------------
if (typeof VEHICLE_TYPES !== 'undefined' && !VEHICLE_TYPES.some(t => t.kind === 'wrecker')) {
  VEHICLE_TYPES.unshift({ kind: 'wrecker', re: WRECKER_RE, mode: 'land', speed: 1.9, scale: 1, seatY: 1.3 });
}
if (typeof GEAR_KNOWHOW !== 'undefined' && !GEAR_KNOWHOW.some(r => r.key === 'wrecker')) {
  GEAR_KNOWHOW.unshift({ key: 'wrecker', re: WRECKER_RE, label: 'a heavy tow truck', wiki: 'Tow truck', fuel: 'diesel',
    how: 'Back square up to the casualty, lower the wheel-lift under its front tyres, strap both wheels, lift them clear, take it out of gear and brakes off, then drive smoothly with wide turns: it swings behind you.' });
}
if (typeof SKILL_WORDS !== 'undefined') SKILL_WORDS.unshift({ kind: 'wrecker', re: WRECKER_RE, verb: 'driving', noun: 'tow truck' });
// (from Blender: assets/models/vehicles/wrecker.glb, tools/blender/vehicles/wrecker.py; the one above stands there until it is loaded)
if (typeof vglbWrapBuilder === 'function') wreckerModel = vglbWrapBuilder(wreckerModel, () => 'wrecker.glb');
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift([/\b(tow ?truck|wrecker|recovery truck|rotator truck)\b/, () => wreckerModel()]);
if (typeof DRV_WIDTH_M !== 'undefined') DRV_WIDTH_M.wrecker = 2.5;
if (typeof PARK_HEAVY !== 'undefined') PARK_HEAVY.add('wrecker');
if (typeof PARK_KIND_LEN !== 'undefined') PARK_KIND_LEN.wrecker = 16.4;   // (its drawn length, 10.25 m: too long for the west bays)
if (typeof CAB_SPECS !== 'undefined' && !CAB_SPECS.wrecker) CAB_SPECS.wrecker = { steer: 'wheel', ctrls: ['gear', 'boom'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true };
