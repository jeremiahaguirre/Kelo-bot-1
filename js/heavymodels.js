// Kelo-bot-1 — js/heavymodels.js
// Loaded after heavykit.js. Modern models of the four earthmovers, built with the kit at their real size
// (metres x 1.6 units, next to Kelo-1) and replacing the older box models:
//   - crawler bulldozer (rwDozerModel): a Cat D6 (D6_DIM: 2.69 m over the tracks, 3.31 m SU blade, 5.44 m long)
//     with elevated-sprocket tracks, the blade on push arms with lift rams, a drawbar, a ROPS cab;
//   - motor grader (rwGraderModel): a Cat 140 (CAT140_DIM: 10.1 m with the ripper, 6.123 m front axle to tandem)
//     with a tandem drive, an articulated front frame (userData.front, pivot at the articulation), the circle and a
//     3.7 m (12 ft) moldboard;
//   - excavator (excavatorModel): an 8 t KX308 with a swinging house, banana boom, stick and bucket, each
//     on its own pin with hydraulic rams, a backfill blade;
//   - dump truck (dumpTruckModel): a tandem-axle KT12 with a sloped hood, chrome grille, dual rear wheels
//     and a tipping box with a front-mounted hoist.
// The moving parts keep the names the game already drives: userData.blade, .bed, .loadMesh, .house, .boom
// (plus .stick, .bucket, .front, .ripper). Static parts are merged per material (a machine draws in about
// 15-30 calls); Low builds fewer segments and leaves the tread lugs and hoses out (js/heavykit.js).

const HV_YELLOW = 'f2a900', HV_YELLOW_C = 'f5b20c';
const HV_SEAT = (x, yCushion, z) => ({ x: x * HV_U, y: yCushion * HV_U - KELO_SIT_OFFSET, z: z * HV_U });
// The cab marks of a cab drawn in code (metres; the driver's side is z -), as the Blender ones have them: what js/kelo-cab.js puts his seat,
// hands and feet on, and climbs him in and out by. Without them the tow truck's and the low-loader's driver slid from the ground into his
// seat with nothing to hold, 15 to 21 cm a frame (BUG-251). sx, sy, sz: the seat's cushion; steps: [x, y] each, at z -1.24 (or [x, y, how far out his ankles are]); bar: the grab
// bar's x (it runs from 1.6 to 2.5 m up at z -1.28, KELO_GRAB_BARS)
const hvCabMarks = (sx, sy, sz, floor, steps, bar) => {
  const V = (x, y, z) => new THREE.Vector3(x * HV_U, y * HV_U, z * HV_U), hx = sx - 0.05, hy = sy + 0.1;
  // (the wheel's rim, js/cabs.js: 0.35 m ahead of the seat and 0.45 over where he sits on it)
  const A = { hpoint: V(hx, hy, sz), grip_L: V(sx + 0.344, sy + 0.264, sz - 0.19), grip_R: V(sx + 0.344, sy + 0.264, sz + 0.19), pedal_brake: V(sx + 0.56, floor + 0.06, sz - 0.05), pedal_throttle: V(sx + 0.56, floor + 0.06, sz + 0.05), floor_heel: V(sx + 0.42, floor, sz - 0.17), grab_L: V(bar, 2.2, -1.28) };
  steps.forEach(([x, y, out = 1.24], i) => { A['step_' + (i + 1)] = V(x, y, -out); });
  return A;
};

// A curved plate (blade, moldboard, bucket shell): an arc of radius r round (cx, cy) from angle a0 to a1,
// t thick (outward), as a closed profile
function hvArcPlate(cx, cy, r, a0, a1, t, n = 12) {
      const pts = [];
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + (r + t) * Math.cos(a), cy + (r + t) * Math.sin(a)]); }
      return pts;
    }
// A thick bent beam through points [[x, y], ...]: half-height h at each point (a box-section boom)
function hvBeamProfile(pts, hs) {
      const up = [], dn = [];
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
        const h = hs[i];
        up.push([p[0] - ty * h, p[1] + tx * h]); dn.push([p[0] + ty * h, p[1] - tx * h]);
      });
      return up.concat(dn.reverse());
    }
const hvDeg = d => d * Math.PI / 180;

// ======================================== Crawler bulldozer =========================================
// A Cat D6 (2019 on, SU blade): the parts are laid out at D6_DRAW and the finished model is scaled by D6_DIM.k, so
// it stands at the D6's size (Cat D6/D6 XE technical specifications AEXQ2470: track gauge 2.08 m, 2.69 m over the
// 610 mm shoes, 2.96 m of track on the ground, 3.19 m to the cab top, 5.44 m long with the SU blade and drawbar;
// SU blade 3.31 m wide). Blade height, cab and seat sizes are estimates from pictures.
const D6_DIM = { k: 1.15, gauge: 2.08, overTracks: 2.69, shoe: 0.61, trackOnGround: 2.96, height: 3.19, len: 5.44, blade: 3.312 };
const D6_DRAW = { tz: D6_DIM.gauge / 2 / D6_DIM.k, shoe: D6_DIM.shoe / D6_DIM.k, bladeHalf: D6_DIM.blade / 2 / D6_DIM.k, bx: 0.36 };
// Scale a finished heavy-kit model by k (parts, pivots, wheel radii; the rams re-aim between their scaled ends)
function hvScaleModel(root, k) {
      const rams = [], ramMeshes = new Set(), geos = new Map();
      root.traverse(o => { const r = hvRamsOf.get(o); if (r) rams.push(...r); });
      rams.forEach(r => { ramMeshes.add(r.barrel); ramMeshes.add(r.rod); });
      root.traverse(o => {
        if (o === root) return;
        o.position.multiplyScalar(k);
        if (o.userData.wheelRadius) o.userData.wheelRadius *= k;
        if (o.isMesh && o.geometry && !ramMeshes.has(o)) {
          let g = geos.get(o.geometry);
          if (!g) { g = o.geometry.clone(); g.scale(k, k, k); geos.set(o.geometry, g); }
          o.geometry = g;
        }
      });
      rams.forEach(hvRamUpdate);
    }
function hvDozerModel() {
      const root = new THREE.Group(), P = hvParts(), low = hvLow();
      const TZ = D6_DRAW.tz, BX = D6_DRAW.bx, BH = D6_DRAW.bladeHalf;
      const paint = 'paint:' + HV_YELLOW, paintC = 'paintc:' + HV_YELLOW_C;
      // --- Undercarriage: elevated-sprocket tracks either side
      const circles = [{ x: -1.3, y: 0.34, r: 0.3 }, { x: 1.3, y: 0.34, r: 0.3 }, { x: -0.82, y: 1.08, r: 0.4 }];
      [-TZ, TZ].forEach(z => {
        hvTrackChain(P, circles, z, D6_DRAW.shoe, 0.19);
        P.add(hvRBox(2.5, 0.32, 0.3, 0.07), paint, 0.05, 0.46, z);                          // track roller frame
        P.add(hvExt([[-0.95, 0.5], [-0.55, 0.5], [-0.75, 1.0]], 0.26, 0.03), paint, 0, 0, z); // sprocket support
        [-1.3, 1.3].forEach(x => { const g = hvCyl(0.3, 0.3, 0.34, low ? 12 : 22); g.rotateX(Math.PI / 2); P.add(g, 'iron', x, 0.34, z); const h = hvCyl(0.16, 0.16, 0.4, 12); h.rotateX(Math.PI / 2); P.add(h, 'steel', x, 0.34, z); });
        for (let i = 0; i < 6; i++) { const g = hvCyl(0.1, 0.1, 0.36, 12); g.rotateX(Math.PI / 2); P.add(g, 'steel', -0.95 + i * 0.38, 0.16, z); }
        const fd = hvCyl(0.3, 0.3, 0.22, 18); fd.rotateX(Math.PI / 2); P.add(fd, 'steel', -0.82, 1.08, z * 0.82);   // final drive
        // guards over the front idler and the track top
      });
      // --- Main frame, fenders, engine hood
      P.add(hvRBox(2.7, 0.5, 1.32, 0.08), 'steel', 0.1, 0.72, 0);
      [-TZ, TZ].forEach(z => {
        P.add(hvRBox(1.6, 0.07, 0.62, 0.025), paint, -0.62, 1.47, z);                    // fender deck by the cab
        P.add(hvUV(new THREE.BoxGeometry(1.2, 0.012, 0.5), 'tread'), 'atlas', -0.6, 1.51, z);
        P.add(hvRBox(0.05, 0.42, 0.62, 0.02), paint, -1.4, 1.28, z);
      });
      const hood = [[-0.18, 0.92], [1.5, 0.92], [1.62, 1.18], [1.6, 1.7], [1.42, 1.9], [0.2, 1.96], [-0.18, 1.98]];
      P.add(hvExt(hood, 1.08, 0.07), paint, 0, 0, 0);
      P.add(hvRBox(1.3, 0.06, 0.8, 0.03), paintC, 0.62, 1.97, 0);                             // hood top panel
      [-1, 1].forEach(s => {
        P.add(hvDecalGeo(0.95, 0.42, 'louvre'), 'atlas', 0.72, 1.36, s * 0.542, 0, s > 0 ? 0 : Math.PI, 0);
        P.add(hvDecalGeo(0.62, 0.155, 'logo'), 'decal', 0.42, 1.76, s * 0.546, 0, s > 0 ? 0 : Math.PI, 0);
        P.add(hvDecalGeo(0.36, 0.135, 'KD5'), 'decal', 1.1, 1.76, s * 0.546, 0, s > 0 ? 0 : Math.PI, 0);
        P.add(hvDecalGeo(0.11, 0.11, 'warn'), 'decal', 1.42, 1.46, s * 0.546, 0, s > 0 ? 0 : Math.PI, 0);
      });
      // grille and a guard of round bars round it
      P.add(hvDecalGeo(0.86, 0.6, 'grille'), 'atlas', 1.625, 1.42, 0, 0, Math.PI / 2, 0);
      P.add(hvTubeGeo([[1.66, 1.1, -0.48], [1.7, 1.75, -0.48], [1.7, 1.75, 0.48], [1.66, 1.1, 0.48]], 0.035, false), 'steel');
      [-0.24, 0, 0.24].forEach(z => P.add(hvRodGeo([1.66, 1.1, z], [1.7, 1.75, z], 0.022), 'steel'));
      hvWorkLight(P, 1.55, 1.86, -0.42, 1); hvWorkLight(P, 1.55, 1.86, 0.42, 1);
      // exhaust stack and the pre-cleaner on the hood
      hvExhaust(P, 1.05, 1.96, 0.3, 0.6, 0.065, 'steel');
      P.add(hvCyl(0.11, 0.11, 0.2, 16), 'black', 1.05, 2.08, -0.28);
      P.add(hvCyl(0.13, 0.1, 0.06, 16), 'black', 1.05, 2.21, -0.28);
      // --- Cab (ROPS), the seat and consoles inside, handholds and steps
      const dz = {};
      // (cab top 2.77 m like a Cat D5's 9 ft 1 in; seat cushion 1.53 m, so adult Kelo, about 1.03 m tall seated, fits)
      hvCab(P, { x0: -1.42, x1: -0.16, z0: -0.7, z1: 0.7, y0: 1.35, y1: 2.6, paint, roof: paintC, frontTilt: 0.06, seat: [-0.8, 1.88 / D6_DIM.k, 0], consoles: true, backGlass: 0.6, doorInto: dz });
      [-0.72, 0.72].forEach(z => P.add(hvTubeGeo([[-1.36, 1.7, z * 1.04], [-1.42, 1.72, z * 1.1], [-1.42, 2.5, z * 1.1], [-1.36, 2.52, z * 1.04]], 0.018), 'black'));
      hvSteps(P, -0.9, 0.72, -1.3, 2, 0.36, 0.36, 0.2);
      // --- Rear: fuel tank, lights, the drawbar (no ripper: the SU-blade length is with the drawbar)
      P.add(hvRBox(0.42, 0.7, 1.7, 0.08), paint, -1.62, 1.18, 0);
      P.add(hvDecalGeo(1.4, 0.16, 'hazard'), 'atlas', -1.836, 0.92, 0, 0, -Math.PI / 2, 0);
      [-0.62, 0.62].forEach(z => hvWorkLight(P, -1.86, 1.42, z, -1, 0.9));
      P.add(hvRBox(0.45, 0.25, 1.2, 0.06), 'iron', -1.98, 0.72, 0);
      P.add(hvRBox(0.3, 0.08, 0.36, 0.02), 'iron', -2.1, 0.62, 0);
      P.build(root);
      root.add(dz.door);
      // --- Sprockets turn as it drives
      [-TZ, TZ].forEach(z => root.add(hvSprocket(-0.82, 1.08, z, 0.4, 0.3, 11, paint)));
      // --- The six-way blade on push arms, pivoting at the track frames
      const blade = hvGroup(0.15, 0.4, 0), B = hvParts();
      B.add(hvExt(hvArcPlate(2.55 + BX, 0.08, 0.86, hvDeg(143), hvDeg(217), 0.07, low ? 6 : 14), 2 * BH - 0.02, 0.02), paint + '@2.0', 0, 0, 0);
      B.add(hvRBox(0.07, 0.13, 2 * BH - 0.02, 0.02), 'iron', 1.9 + BX, -0.37, 0, 0, 0, 0.6);              // cutting edge
      [-BH + 0.025, BH - 0.025].forEach(z => { B.add(hvRBox(0.3, 1.02, 0.05, 0.02), paint + '@2.0', 1.73 + BX, 0.08, z); B.add(hvRBox(0.18, 0.2, 0.08, 0.03), 'iron', 1.88 + BX, -0.36, z * (BH - 0.04) / (BH - 0.025)); });
      [-0.22, 0.2].forEach(y => B.add(hvRBox(0.1, 0.12, 2 * BH - 0.2, 0.03), paint + '@2.0', 1.62 + BX, y, 0));     // back ribs
      [-1.1, -0.4, 0.4, 1.1].forEach(z => B.add(hvRBox(0.16, 0.85, 0.06, 0.02), paint + '@2.0', 1.6 + BX, 0.05, z));
      [-1, 1].forEach(s => {
        // push arm from the trunnion to the blade, with the tilt brace above it
        const a = [0, 0, s * 1.2], b = [1.62 + BX, 0.02, s * 1.0], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const g = hvRBox(L, 0.2, 0.14, 0.05); g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); g.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0]));
        B.add(g, paint + '@2.0', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
        const trun = hvCyl(0.13, 0.13, 0.16, 16); trun.rotateX(Math.PI / 2); B.add(trun, 'iron', 0, 0, s * 1.2);
        B.add(hvRodGeo([0.75, 0.22, s * 1.12], [1.58 + BX, 0.42, s * 1.05], 0.05), s > 0 ? 'steel' : 'chrome');
        if (!low) B.add(hvTubeGeo([[0.8, 0.3, s * 1.05], [1.2 + BX, 0.45, s * 0.95], [1.55 + BX, 0.5, s * 0.8]], 0.018), 'rubber');
      });
      B.build(blade);
      root.add(blade);
      // lift rams from the hood sides down to the blade
      [-0.58, 0.58].forEach(z => hvRam(root, root, root, [1.3, 1.62, z], blade, [1.58 + BX, 0.42, z], 0.075, 0.045, 'paint:' + HV_YELLOW + '@0.3', 0.6));
      hvScaleModel(root, D6_DIM.k);
      // the cutting edge in the blade's own frame (units): js/earthworks.js cuts and spills along it
      const k = D6_DIM.k, bladeEdge = { x: (1.9 + BX) * k * HV_U, y: -0.37 * k * HV_U, half: BH * k * HV_U };
      return miniature(root, { seat: HV_SEAT(-0.8 * k, 1.88, 0), blade, bladeEdge, door: dz.door });
    }

// ========================================== Motor grader ============================================
// A Cat 140 (lever steer, 2019 on) at its size (Cat 140 / 140 AWD technical specifications, quoted from Cat and dealer
// copies: 6.123 m front axle to mid tandem, tandem wheels 1.523 m apart, 3.308 m to the cab top, 2.511 m over the front
// tyres, 10.1 m long push plate to ripper, 3.7 m (12 ft) x 610 mm moldboard; 14.0-24 tyres). The front frame keeps its
// drawn layout, shortened (CAT140_DIM.fsc) so its axle lands 6.123 m ahead of the tandem; push plate and ripper est.
const CAT140_DIM = { frontAxle: 3.523, tandemMid: -2.6, tandem: 1.523, cabTop: 3.308, overFront: 2.511, len: 10.1, moldboard: 3.658,
  fsc: (3.523 + 0.375) / (4.45 + 0.375), tyreR: 0.66, tyreW: 0.37 };
function hvGraderModel() {
      const root = new THREE.Group(), P = hvParts(), low = hvLow();
      const paint = 'paint:' + HV_YELLOW, paintC = 'paintc:' + HV_YELLOW_C, rim = 'paint:' + HV_YELLOW + '@1.4';
      const PIV = -0.375;                                // the articulation joint (x, metres)
      // --- Rear frame: tandem drive, engine module, counterweight
      [-1, 1].forEach(s => {
        P.add(hvRBox(2.1, 0.46, 0.22, 0.09), paint, -2.6, 0.7, s * 0.72);                  // tandem housings
        P.add(hvDecalGeo(0.34, 0.11, 'warn'), 'decal', -2.6, 0.74, s * 0.832, 0, s > 0 ? 0 : Math.PI, 0);
      });
      P.add(hvRBox(4.1, 0.34, 0.86, 0.06), 'steel', -2.85, 0.98, 0);
      const eng = [[-4.78, 0.95], [-1.55, 0.95], [-1.55, 2.18], [-1.78, 2.38], [-4.5, 2.38], [-4.78, 2.16]];
      P.add(hvExt(eng, 1.6, 0.08), paint, 0, 0, 0);
      P.add(hvRBox(2.6, 0.06, 1.3, 0.03), paintC, -3.15, 2.39, 0);
      [-1, 1].forEach(s => {
        [-3.85, -2.7].forEach(x => P.add(hvDecalGeo(0.98, 0.7, 'louvre'), 'atlas', x, 1.6, s * 0.802, 0, s > 0 ? 0 : Math.PI, 0));
        P.add(hvDecalGeo(0.78, 0.19, 'logo'), 'decal', -3.6, 2.12, s * 0.805, 0, s > 0 ? 0 : Math.PI, 0);
      });
      P.add(hvDecalGeo(1.25, 1.0, 'grille'), 'atlas', -4.79, 1.62, 0, 0, -Math.PI / 2, 0);
      P.add(hvRBox(0.32, 0.48, 1.95, 0.1), paint, -4.95, 0.98, 0);                          // rear counterweight / bumper
      P.add(hvDecalGeo(1.7, 0.2, 'hazard'), 'atlas', -5.115, 0.98, 0, 0, -Math.PI / 2, 0);
      [-0.82, 0.82].forEach(z => { P.add(hvRBox(0.05, 0.12, 0.16, 0.02), 'lamp:ff2a1a', -5.12, 1.2, z); P.add(hvRBox(0.05, 0.08, 0.16, 0.02), 'lamp:ffa31a', -5.12, 1.36, z); });
      hvExhaust(P, -2.05, 2.38, 0.42, 0.72, 0.07);
      P.add(hvCyl(0.13, 0.13, 0.26, 16), 'black', -2.1, 2.52, -0.42);
      P.add(hvCyl(0.15, 0.11, 0.07, 16), 'black', -2.1, 2.68, -0.42);
      // rear axles (two, each turning both sides)
      const C = CAT140_DIM;
      const rearAxles = [C.tandemMid + C.tandem / 2, C.tandemMid - C.tandem / 2].map(x => hvAxle(x, C.tyreR, C.tyreR, C.tyreW, C.overFront - C.tyreW, rim, 'chevron', false));
      // the ripper behind the counterweight (est.: Cat's rear ripper, 10.1 m push plate to ripper)
      P.add(hvRBox(0.5, 0.22, 1.5, 0.05), paint, -5.35, 0.95, 0);
      [-0.55, 0, 0.55].forEach(z => P.add(hvExt([[0, 0.25], [0.16, 0.25], [0.14, -0.35], [0.06, -0.62], [-0.03, -0.6], [0.02, -0.3]], 0.1, 0.02), 'iron', -5.55, 0.82, z));
      P.add(hvRBox(0.1, 0.5, 1.4, 0.03), 'iron', -5.62, 1.0, 0);
      // --- Cab over the articulation, steps and rails up the left side
      const dg = {};
      hvCab(P, { x0: -1.55, x1: 0.3, z0: -0.78, z1: 0.78, y0: 1.5, y1: 3.15, paint, roof: paintC, frontTilt: 0.22, seat: [-0.75, 2.0, 0], consoles: true, backGlass: 0.7, midPillar: 0.45, frontHinge: [0.05, -0.90], doorInto: dg });
      P.add(hvRBox(2.0, 0.08, 1.9, 0.03), 'steel', -0.62, 1.44, 0);                            // cab deck
      P.add(hvUV(new THREE.BoxGeometry(1.7, 0.012, 0.3), 'tread'), 'atlas', -0.6, 1.49, -0.95);
      hvSteps(P, -1.02, 0.5, -1.0, 3, 0.32, 0.4, 0.2);
      P.add(hvTubeGeo([[-1.3, 1.5, -1.05], [-1.3, 2.4, -1.05], [-1.6, 2.4, -1.05], [-1.6, 1.5, -1.05]], 0.02, false), 'black');   // (behind the door)
      hvMirror(P, 0.45, 2.65, -0.98, 0.3, 2.85, -0.78); hvMirror(P, 0.45, 2.65, 0.98, 0.3, 2.85, 0.78);
      // the articulation joint
      P.add(hvCyl(0.12, 0.12, 0.7, 14), 'iron', PIV, 1.05, 0);
      P.add(hvRBox(0.5, 0.22, 0.6, 0.05), 'steel', PIV - 0.1, 0.92, 0);
      P.build(root);
      root.add(dg.door);
      rearAxles.forEach(a => root.add(a));
      // --- Front frame (articulates): arch, front axle and wheels, drawbar, circle, moldboard
      const front = hvGroup(PIV, 0, 0), F = hvParts(), fx = x => (x - PIV) * CAT140_DIM.fsc;
      const arch = hvBeamProfile([[fx(-0.35), 1.18], [fx(0.4), 1.72], [fx(1.4), 1.96], [fx(3.2), 1.98], [fx(4.2), 1.62], [fx(4.62), 1.05]], [0.2, 0.22, 0.24, 0.24, 0.22, 0.2]);
      F.add(hvExt(arch, 0.44, 0.05), paint, 0, 0, 0);
      [-1, 1].forEach(s => {
        F.add(hvDecalGeo(0.66, 0.16, 'KG140'), 'decal', fx(2.6), 1.98, s * 0.224, 0, s > 0 ? 0 : Math.PI, 0);
        F.add(hvDecalGeo(0.8, 0.13, 'stripe'), 'decal', fx(1.2), 1.78, s * 0.224, 0, s > 0 ? 0 : Math.PI, 0.22);
      });
      F.add(hvRBox(0.32, 0.26, 2.0, 0.07), paint, fx(4.45), 0.7, 0);                          // front axle beam
      F.add(hvRBox(0.32, 0.5, 1.2, 0.08), paint, 4.25 - PIV, 1.0, 0);                          // push plate, ahead of the tyres
      F.add(hvRBox(0.75, 0.3, 0.42, 0.06), paint, 3.85 - PIV, 1.02, 0);                        // the nose out to it
      F.add(hvDecalGeo(1.0, 0.16, 'hazard'), 'atlas', 4.412 - PIV, 1.0, 0, 0, Math.PI / 2, 0);
      [-0.38, 0.38].forEach(z => { hvWorkLight(F, fx(4.05), 1.96, z, 1); F.add(hvRodGeo([fx(4.0), 1.7, z], [fx(4.02), 1.9, z], 0.02), 'black'); });
      [-0.52, 0.52].forEach(z => F.add(hvRBox(0.05, 0.08, 0.18, 0.02), 'lamp:ffa31a', 4.42 - PIV, 1.2, z));
      // lift-arm saddle on top of the arch, the drawbar back to the circle, the circle itself
      F.add(hvRBox(0.42, 0.22, 0.95, 0.06), paint, fx(1.55), 2.05, 0);
      [-1, 1].forEach(s => F.add(hvRodGeo([fx(4.0), 1.08, 0], [fx(1.35), 0.82, s * 0.78], 0.09), paint));
      F.add(hvRBox(0.5, 0.12, 1.66, 0.04), paint, fx(1.5), 0.82, 0);
      const ring = new THREE.TorusGeometry(0.88, 0.055, low ? 6 : 8, low ? 24 : 44); ring.rotateX(Math.PI / 2);
      F.add(ring, 'iron', fx(1.5), 0.74, 0);
      if (!low) for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, t = new THREE.BoxGeometry(0.05, 0.08, 0.04); t.rotateY(-a); F.add(t, 'iron', fx(1.5) + Math.cos(a) * 0.82, 0.74, Math.sin(a) * 0.82); }
      F.build(front);
      // front wheels steer (their own nodes)
      [-1, 1].forEach(s => { const w = hvWheel(C.tyreR, C.tyreW, rim, 'chevron', s); w.position.set(fx(4.45) * HV_U, C.tyreR * HV_U, s * (C.overFront - C.tyreW) / 2 * HV_U); w.userData.wheelAxis = 'z'; front.add(w); });
      // the moldboard (grading.js moves it: origin 0.28 m up, cutting edge 0.225 m below that)
      const board = hvGroup(fx(1.5), 0.28, 0), M = hvParts();
      const MB = C.moldboard;
      M.add(hvExt(hvArcPlate(0.56, 0.06, 0.5, hvDeg(143), hvDeg(217), 0.045, low ? 6 : 12), MB - 0.01, 0.015), paint + '@2.1', 0, 0, 0);
      M.add(hvRBox(0.05, 0.11, MB, 0.015), 'iron', 0.17, -0.2, 0, 0, 0, 0.6);
      [-MB / 2 + 0.02, MB / 2 - 0.02].forEach(z => { M.add(hvRBox(0.2, 0.64, 0.04, 0.015), paint + '@2.1', 0.12, 0.06, z); M.add(hvRBox(0.16, 0.16, 0.06, 0.02), 'iron', 0.17, -0.18, z); });
      [0.2, -0.05].forEach(y => M.add(hvCyl(0.035, 0.035, MB - 0.6, 10), 'chrome', -0.02, y, 0, Math.PI / 2, 0, 0));   // slide rails
      [-0.55, 0.55].forEach(z => M.add(hvRBox(0.12, 0.42, 0.1, 0.03), paint + '@2.1', -0.06, 0.25, z));                 // hangers
      M.build(board);
      board.rotation.y = 0.45;
      // its rest pose: js/grading.js lifts it to carry, the GLB is matched where it was built (js/vehicleglb.js)
      board.userData.restPos = board.position.clone();
      board.userData.restQuat = board.quaternion.clone();
      front.add(board);
      root.add(front);
      // lift rams from the saddle down to the blade hangers, the side-shift ram
      [-0.42, 0.42].forEach(z => hvRam(root, front, front, [fx(1.55), 2.1, z], board, [-0.06, 0.42, z * 1.3], 0.07, 0.042, paint + '@0.3', 0.55));
      return miniature(root, { seat: HV_SEAT(-0.75, 2.0, 0), blade: board, front, bladeLen: C.moldboard * HV_U, door: dg.door, doorHinge: 'front', doorOpen: 0.95 });
    }

// ============================================ Excavator =============================================
function hvExcavatorModel() {
      const root = new THREE.Group(), P = hvParts(), low = hvLow();
      const paint = 'paint:' + HV_YELLOW, paintC = 'paintc:' + HV_YELLOW_C;
      // --- Undercarriage: 450 mm tracks on a 1.75 m gauge, 2.2 m over the tracks (Kubota KX080-4: width 2.2 m, track 450 mm)
      const circles = [{ x: -1.15, y: 0.33, r: 0.31 }, { x: 1.15, y: 0.33, r: 0.29 }];
      [-0.875, 0.875].forEach(z => {
        hvTrackChain(P, circles, z, 0.45, 0.17);
        P.add(hvRBox(2.2, 0.34, 0.3, 0.08), 'steel', 0, 0.38, z);
        P.add(hvRBox(1.6, 0.05, 0.36, 0.02), 'steel', 0.05, 0.57, z, 0, 0, 0);
        const id = hvCyl(0.29, 0.29, 0.3, low ? 12 : 22); id.rotateX(Math.PI / 2); P.add(id, 'iron', 1.15, 0.33, z);
        for (let i = 0; i < 4; i++) { const g = hvCyl(0.09, 0.09, 0.3, 12); g.rotateX(Math.PI / 2); P.add(g, 'steel', -0.68 + i * 0.45, 0.13, z); }
        const cr = hvCyl(0.07, 0.07, 0.2, 10); cr.rotateX(Math.PI / 2); P.add(cr, 'steel', 0, 0.62, z);
        const md = hvCyl(0.22, 0.22, 0.22, 16); md.rotateX(Math.PI / 2); P.add(md, 'steel', -1.15, 0.33, z * 0.8);
      });
      P.add(hvRBox(1.4, 0.42, 1.5, 0.08), 'steel', 0, 0.40, 0);
      P.add(hvCyl(0.78, 0.8, 0.14, 32), 'steel', 0, 0.66, 0);
      // the backfill blade at the front
      P.add(hvExt(hvArcPlate(2.25, 0.12, 0.42, hvDeg(140), hvDeg(222), 0.04, 8), 2.3, 0.015), paint, 0, 0, 0);
      P.add(hvRBox(0.05, 0.08, 2.3, 0.015), 'iron', 1.97, -0.15, 0);
      [-0.6, 0.6].forEach(z => P.add(hvRodGeo([0.6, 0.42, z], [1.85, 0.2, z], 0.07), paint));
      P.add(hvDecalGeo(1.9, 0.12, 'hazard'), 'atlas', 1.83, 0.32, 0, 0, -Math.PI / 2, 0);
      hvRam(root, root, root, [0.75, 0.6, 0], root, [1.8, 0.35, 0], 0.06, 0.035, 'steel', 0.6);
      P.build(root);
      [-0.875, 0.875].forEach(z => root.add(hvSprocket(-1.15, 0.33, z, 0.31, 0.3, 10, 'steel')));
      // --- The house swings on the slew ring, 0.73 m up: the cab roof at 2.54 m like the Kubota KX080-4's
      const house = hvGroup(0, 0.73, 0), H = hvParts();
      H.add(hvRBox(2.55, 0.16, 2.24, 0.05), 'steel', -0.12, 0.08, 0);
      // a curved counterweight round the back
      const cw = [];
      for (let i = 0; i <= 14; i++) { const a = hvDeg(132 + i * (96 / 14)); cw.push([1.45 * Math.cos(a), 1.45 * Math.sin(a)]); }
      cw.push([-0.7, -1.08], [-0.7, 1.08]);
      const cwg = hvExt(cw, 0.72, 0.06); cwg.rotateX(-Math.PI / 2);
      H.add(cwg, paint + '@1.1', 0, 0.52, 0);
      H.add(hvDecalGeo(0.7, 0.17, 'logo'), 'decal', -1.452, 0.6, 0, 0, -Math.PI / 2, 0);
      [-0.8, 0.8].forEach(z => H.add(hvRBox(0.05, 0.08, 0.14, 0.02), 'lamp:ff2a1a', -1.25 + Math.abs(z) * 0.14, 0.72, z * 1.04, 0, z > 0 ? -0.7 : 0.7, 0));
      // engine hood (right rear) and the tank and tool box ahead of it
      H.add(hvRBox(0.95, 0.7, 1.0, 0.09), paint + '@1.1', -0.62, 0.52, 0.6);
      H.add(hvRBox(0.8, 0.06, 0.85, 0.03), paintC, -0.62, 0.88, 0.6);
      H.add(hvDecalGeo(0.55, 0.5, 'vent'), 'atlas', -0.6, 0.915, 0.6, -Math.PI / 2, 0, 0);
      H.add(hvDecalGeo(0.7, 0.42, 'louvre'), 'atlas', -0.62, 0.5, 1.102);
      hvExhaust(H, -0.45, 0.9, 0.85, 0.32, 0.045);
      H.add(hvRBox(0.92, 0.66, 0.56, 0.08), paint + '@1.1', 0.52, 0.5, 0.82);
      H.add(hvDecalGeo(0.36, 0.18, 'placard'), 'decal', 0.6, 0.55, 1.102);
      H.add(hvDecalGeo(0.11, 0.11, 'warn'), 'decal', 0.25, 0.6, 1.102);
      H.add(hvUV(new THREE.BoxGeometry(0.8, 0.012, 0.5), 'tread'), 'atlas', 0.52, 0.84, 0.82);
      H.add(hvTubeGeo([[0.1, 0.84, 1.08], [0.1, 1.18, 1.08], [0.95, 1.18, 1.08], [0.95, 0.84, 1.08]], 0.018, false), 'black');
      // boom foot
      [-1, 1].forEach(s => H.add(hvExt([[0.55, 0.15], [1.18, 0.15], [1.2, 0.82], [0.85, 0.82]], 0.07, 0.015), paint + '@1.1', 0, 0, 0.22 + s * 0.2));
      // cab on the left, with joystick consoles
      const dx = {};
      hvCab(H, { x0: -0.48, x1: 0.98, z0: -1.12, z1: -0.14, y0: 0.2, y1: 1.65, paint: paint + '@1.1', roof: paintC, frontTilt: 0.06, seat: [0.04, 0.55, -0.63], consoles: true, backGlass: 0.5, lights: false, doorInto: dx });
      hvWorkLight(H, 1.08, 1.71, -0.25, 1); hvWorkLight(H, 1.08, 1.71, -1.0, 1); hvBeacon(H, -0.35, 1.79, -0.3);
      hvMirror(H, 1.02, 1.25, -1.24, 0.95, 1.1, -1.12, 0.14, 0.22);
      H.build(house);
      house.add(dx.door);
      // --- Boom, stick and bucket, each on its own pin
      const boom = hvGroup(1.05, 0.62, 0.22), BM = hvParts();
      const bp = [[-0.1, 0], [0.9, 0.2], [1.7, 0.34], [2.25, 0.18], [2.85, -0.25], [3.15, -0.5]];
      BM.add(hvExt(hvBeamProfile(bp, [0.18, 0.2, 0.22, 0.2, 0.16, 0.14]), 0.3, 0.035), paint + '@0.3', 0, 0, 0);
      [[0, 0, 0.36, 0.14], [3.12, -0.48, 0.36, 0.11], [1.7, 0.5, 0.2, 0.08]].forEach(([x, y, w, r]) => { const g = hvCyl(r, r, w, 16); g.rotateX(Math.PI / 2); BM.add(g, 'iron', x, y, 0); });
      [-1, 1].forEach(s => {
        BM.add(hvDecalGeo(0.75, 0.13, 'KX308'), 'decal', 1.1, 0.18, s * 0.152, 0, s > 0 ? 0 : Math.PI, 0.18);
        BM.add(hvDecalGeo(0.7, 0.09, 'stripe'), 'decal', 2.55, -0.05, s * 0.152, 0, s > 0 ? 0 : Math.PI, -0.62);
      });
      if (!low) [-0.07, 0.07].forEach(z => BM.add(hvTubeGeo([[0.15, 0.24, z], [1.0, 0.44, z], [1.75, 0.58, z], [2.4, 0.38, z], [2.9, -0.05, z]], 0.024), 'rubber'));
      hvWorkLight(BM, 1.0, 0.36, 0, 1);
      BM.build(boom);
      boom.rotation.z = 0.75;
      house.add(boom);
      const stick = hvGroup(3.12, -0.48, 0), SK = hvParts();
      SK.add(hvExt([[-0.38, 0.14], [0, 0.17], [1.72, 0.08], [1.78, -0.03], [1.72, -0.09], [0, -0.14], [-0.38, -0.04]], 0.24, 0.03), paint + '@0.3', 0, 0, 0);
      [[1.74, -0.02, 0.3, 0.07], [-0.34, 0.08, 0.2, 0.06]].forEach(([x, y, w, r]) => { const g = hvCyl(r, r, w, 14); g.rotateX(Math.PI / 2); SK.add(g, 'iron', x, y, 0); });
      if (!low) [-0.05, 0.05].forEach(z => SK.add(hvTubeGeo([[-0.25, 0.2, z], [0.4, 0.2, z], [1.2, 0.14, z]], 0.02), 'rubber'));
      SK.build(stick);
      stick.rotation.z = -1.55;
      boom.add(stick);
      const bucket = hvGroup(1.74, -0.02, 0), BK = hvParts();
      // the shell: an arc round (0.22, -0.32), mouth up and forward; side plates; teeth on the lip
      const sh = hvArcPlate(0.22, -0.32, 0.4, hvDeg(105), hvDeg(330), 0.03, low ? 8 : 16);
      BK.add(hvExt(sh, 0.6, 0.012), 'iron', 0, 0, 0);
      const side = [];
      for (let i = 0; i <= 12; i++) { const a = hvDeg(105 + i * (225 / 12)); side.push([0.22 + 0.43 * Math.cos(a), -0.32 + 0.43 * Math.sin(a)]); }
      [-1, 1].forEach(s => BK.add(hvExt(side, 0.03, 0.008), paint + '@0.6', 0, 0, s * 0.31));
      BK.add(hvRBox(0.16, 0.12, 0.66, 0.03), paint + '@0.6', 0.06, 0.06, 0);
      const lip = [0.22 + 0.4 * Math.cos(hvDeg(330)), -0.32 + 0.4 * Math.sin(hvDeg(330))];
      for (let i = 0; i < 5; i++) { const t = new THREE.ConeGeometry(0.035, 0.15, 4); t.rotateZ(-hvDeg(30)); BK.add(t, 'iron', lip[0] + 0.06, lip[1] + 0.1, -0.24 + i * 0.12); }
      BK.add(hvRBox(0.08, 0.04, 0.62, 0.01), 'iron', lip[0] + 0.01, lip[1] + 0.02, 0, 0, 0, hvDeg(60));
      BK.build(bucket);
      bucket.rotation.z = 0.35;
      stick.add(bucket);
      root.add(house);
      // the rams: boom (house to boom), crowd (boom to stick), bucket (stick to bucket)
      hvRam(root, house, house, [1.05, 0.28, 0.22], boom, [1.1, -0.16, 0], 0.085, 0.05, paint + '@0.3', 0.58);
      hvRam(root, boom, boom, [1.6, 0.48, 0], stick, [-0.34, 0.1, 0], 0.075, 0.045, paint + '@0.3', 0.6);
      hvRam(root, stick, stick, [0.05, 0.2, 0], bucket, [0.06, 0.12, 0], 0.065, 0.04, paint + '@0.3', 0.58);
      return miniature(root, { seat: HV_SEAT(0.04, 0.73 + 0.55, -0.63), house, boom, stick, bucket, door: dx.door, doorOpen: 2.7, boardX: 0.75 * HV_U });
    }

// ============================================= Dump truck ===========================================
function hvDumpTruckModel() {
      const root = new THREE.Group(), P = hvParts(), low = hvLow();
      const red = 'paint:a3121a', redC = 'paintc:a8151d', bedP = 'paint:34373c@0.8';
      // --- Chassis: frame rails, axles, tanks, steps
      [-0.46, 0.46].forEach(z => P.add(hvRBox(7.3, 0.26, 0.1, 0.02), 'steel', -0.15, 0.95, z));
      [-3.0, -0.5, 1.6, 3.2].forEach(x => P.add(hvRBox(0.1, 0.18, 0.92, 0.02), 'steel', x, 0.95, 0));
      P.add(hvRBox(0.26, 0.32, 2.5, 0.07), 'steel', 4.0, 0.78, 0);                                   // bumper
      [-0.7, 0.7].forEach(z => P.add(hvTubeGeo([[4.14, 0.68, z - 0.06], [4.2, 0.62, z], [4.14, 0.68, z + 0.06]], 0.02), 'black'));
      const tank = hvCyl(0.3, 0.3, 1.1, low ? 14 : 28); tank.rotateZ(Math.PI / 2);
      P.add(tank, 'alu', 0.1, 0.75, -0.82);
      [-0.3, 0.5].forEach(x => P.add(hvCyl(0.315, 0.315, 0.05, 28), 'black', x, 0.75, -0.82, 0, 0, Math.PI / 2));
      P.add(hvRBox(0.55, 0.5, 0.5, 0.05), 'steel', 0.2, 0.78, 0.86);                                    // battery box
      P.add(hvUV(new THREE.BoxGeometry(0.52, 0.012, 0.48), 'tread'), 'atlas', 0.2, 1.035, 0.86);
      [-1.2, 1.2].forEach(z => { hvSteps(P, 1.32, 0.55, z, 2, 0.36, 0.42, 0.22); });
      // rear: cross member, lights, mud flaps, conspicuity tape
      P.add(hvRBox(0.12, 0.24, 2.3, 0.03), 'steel', -3.58, 0.86, 0);
      [-0.95, 0.95].forEach(z => { P.add(hvRBox(0.04, 0.14, 0.24, 0.03), 'lamp:ff2414', -3.65, 0.92, z); P.add(hvRBox(0.04, 0.1, 0.1, 0.03), 'lamp:ffa31a', -3.65, 0.92, z * 0.8); });
      P.add(hvDecalGeo(1.4, 0.07, 'reflect'), 'decal', -3.645, 0.79, 0, 0, -Math.PI / 2, 0);
      [-0.95, 0.95].forEach(z => P.add(hvRBox(0.03, 0.55, 0.5, 0.02), 'rubber', -3.45, 0.55, z));
      // --- Hood, fenders, grille, lights
      const hood = [[2.05, 1.08], [3.88, 1.08], [4.0, 1.32], [3.95, 1.96], [3.7, 2.08], [2.05, 2.2]];
      P.add(hvExt(hood, 1.86, 0.13), red, 0, 0, 0);
      [-1, 1].forEach(s => {
        const arch = hvArcPlate(2.95, 0.52, 0.64, hvDeg(-8), hvDeg(188), 0.06, low ? 8 : 16);
        P.add(hvExt(arch, 0.42, 0.02), red, 0, 0, s * 1.0);
        P.add(hvRBox(1.2, 0.08, 0.36, 0.03), red, 2.95 + 0.25, 1.2, s * 1.0, 0, 0, 0);
        P.add(hvDecalGeo(0.66, 0.15, 'logo'), 'decal', 2.6, 1.86, s * 0.932, 0, s > 0 ? 0 : Math.PI, -0.04);
        P.add(hvDecalGeo(0.36, 0.13, 'KT12'), 'decal', 3.35, 1.86, s * 0.932, 0, s > 0 ? 0 : Math.PI, -0.04);
        P.add(hvDecalGeo(0.34, 0.15, 'louvre'), 'atlas', 3.4, 1.55, s * 0.932, 0, s > 0 ? 0 : Math.PI, 0);
        // headlights in the hood corners, turn signals, the side marker
        P.add(hvRBox(0.08, 0.17, 0.42, 0.05), 'black', 3.95, 1.36, s * 0.68);
        P.add(new THREE.PlaneGeometry(0.38, 0.13), 'lens', 3.995, 1.36, s * 0.68, 0, Math.PI / 2, 0);
        P.add(hvRBox(0.05, 0.08, 0.1, 0.02), 'lamp:ffa31a', 3.98, 1.36, s * 0.92);
        P.add(hvRBox(0.08, 0.05, 0.03, 0.01), 'lamp:ffa31a', 3.4, 1.18, s * 0.94);
      });
      P.add(hvDecalGeo(1.05, 0.62, 'grille'), 'atlas', 4.005, 1.62, 0, 0, Math.PI / 2, 0, 1, 1, 1);
      P.add(hvTubeGeo([[3.98, 1.29, -0.56], [4.02, 1.95, -0.56], [4.02, 1.95, 0.56], [3.98, 1.29, 0.56], [3.98, 1.29, -0.56]], 0.035, false), 'chrome');
      P.add(hvRBox(0.03, 0.08, 0.32, 0.02), 'chrome', 4.03, 1.62, 0);
      // --- Cab: painted walls with window openings, glass, roof with marker lights
      const x0 = 0.62, x1 = 2.08, zw = 1.15, fl = 1.32, belt = 1.98, roofY = 2.9;   // roof underside 2.9 m: adult Kelo seated on the 1.83 m cushion clears it
      const cx = (x0 + x1) / 2, L = x1 - x0;
      P.add(hvRBox(L, 0.08, zw * 2, 0.03), 'steel', cx, fl - 0.04, 0);
      const tdoor = hvGroup(x1 - 0.05, 0, -zw), TD = hvParts();
      [-1, 1].forEach(s => {
        const Q = s < 0 ? { add: (g, m, x = 0, y = 0, z = 0, ...r) => TD.add(g, m, x - (x1 - 0.05), y, z + zw, ...r) } : P;   // the left door's parts go on the door
        Q.add(hvRBox(L - 0.1, belt - fl + 0.12, 0.07, 0.035), red, cx, (fl + belt) / 2 - 0.06, s * zw);       // door panel
        P.add(hvRBox(0.08, roofY - belt, 0.08, 0.03), red, x0 + 0.04, (belt + roofY) / 2, s * (zw - 0.02));    // B pillar
        P.add(hvRodGeo([x1 - 0.02, belt, s * (zw - 0.04)], [x1 - 0.2, roofY, s * (zw - 0.06)], 0.045), red);  // A pillar
        Q.add(new THREE.PlaneGeometry(L - 0.12, roofY - belt - 0.04), 'glass', cx - 0.03, (belt + roofY) / 2, s * zw);
        Q.add(hvTubeGeo([[x0 + 0.1, belt + 0.02, s * zw * 1.01], [x0 + 0.1, roofY - 0.04, s * zw * 1.01], [x1 - 0.22, roofY - 0.04, s * zw * 1.01], [x1 - 0.06, belt + 0.02, s * zw * 1.01]], 0.015, false), 'black');
        Q.add(hvRBox(0.03, 0.03, 0.2, 0.01), 'chrome', x0 + 0.3, belt - 0.12, s * (zw + 0.04));                // door handle
        if (s < 0) TD.add(hvRBox(0.03, 0.03, 0.16, 0.01), 'chrome', x0 + 0.3 - (x1 - 0.05), belt - 0.12, 0.07); // inside handle
        P.add(hvRodGeo([x0 + 0.05, 1.45, s * (zw + 0.06)], [x0 + 0.05, 2.5, s * (zw + 0.06)], 0.018), 'chrome'); // grab handle (up to 2.5 m: held high from the top step)
        hvMirror(P, x1 + 0.12, 2.25, s * 1.48, x1 - 0.05, 2.3, s * zw, 0.18, 0.38);
        P.add(hvRodGeo([x1 + 0.12, 2.0, s * 1.45], [x1 - 0.05, 1.9, s * zw], 0.012), 'black');
      });
      P.add(hvRBox(0.07, belt - fl + 0.12, zw * 2, 0.03), red, x1, (fl + belt) / 2 - 0.06, 0);               // firewall/cowl
      P.add(hvRBox(0.07, roofY - fl, zw * 2, 0.03), red, x0, (fl + roofY) / 2, 0);                            // back wall
      P.add(new THREE.PlaneGeometry(1.0, 0.36), 'glass', x0 + 0.04, 2.38, 0, 0, Math.PI / 2, 0);
      // windscreen leaning back
      const ws = new THREE.PlaneGeometry(zw * 2 - 0.1, Math.hypot(roofY - belt, 0.18)); ws.rotateY(Math.PI / 2); ws.rotateZ(Math.atan2(0.18, roofY - belt));
      P.add(ws, 'glass', x1 - 0.1, (belt + roofY) / 2, 0);
      P.add(new THREE.BoxGeometry(0.012, 0.5, 0.012), 'black', x1 - 0.06, belt + 0.25, -0.35, 0.5, 0, 0.2);
      P.add(new THREE.BoxGeometry(0.012, 0.5, 0.012), 'black', x1 - 0.06, belt + 0.25, 0.35, 0.5, 0, 0.2);
      P.add(hvRBox(L + 0.1, 0.12, zw * 2 + 0.06, 0.06), redC, cx - 0.04, roofY + 0.06, 0);
      P.add(hvRBox(0.3, 0.04, zw * 2 - 0.1, 0.02), 'black', x1 - 0.12, roofY + 0.02, 0);                   // sun visor
      for (let i = 0; i < 5; i++) P.add(hvRBox(0.05, 0.04, 0.09, 0.015), 'lamp:ffa31a', x1 - 0.12, roofY + 0.13, -0.5 + i * 0.25);
      // inside: two seats, the dash top
      [[-0.5, 1], [0.5, 0]].forEach(([z]) => {
        P.add(hvRBox(0.5, 0.13, 0.5, 0.06), 'seat', 0.98, 1.765, z);
        P.add(hvRBox(0.12, 0.66, 0.5, 0.06), 'seat', 0.72, 2.12, z, 0, 0, 0.14);
        P.add(hvRBox(0.32, 0.36, 0.32, 0.05), 'black', 0.98, 1.52, z);
      });
      P.add(hvRBox(0.42, 0.14, zw * 2 - 0.15, 0.06), 'interior', x1 - 0.25, belt + 0.02, 0, 0, 0, 0.18);
      P.add(new THREE.BoxGeometry(L - 0.1, 0.012, zw * 2 - 0.1), 'black', cx, fl + 0.006, 0);
      // exhaust stack and air cleaner behind the cab
      hvExhaust(P, x0 - 0.02, 1.2, 1.36, 1.95, 0.075);
      P.add(hvRBox(0.2, 0.7, 0.05, 0.02), 'alu', x0 - 0.02, 2.0, 1.44);                                        // heat shield
      P.add(hvCyl(0.18, 0.18, 0.55, 20), 'black', x0 - 0.04, 1.75, -1.38);
      P.build(root);
      TD.build(tdoor); root.add(tdoor);
      // --- Wheels: steered fronts, two driven rear axles with duals
      [-1, 1].forEach(s => { const w = hvWheel(0.52, 0.3, 'alu', 'block', s); w.position.set(2.95 * HV_U, 0.52 * HV_U, s * 1.02 * HV_U); root.add(w); });
      [-1.32, -2.68].forEach(x => root.add(hvAxle(x, 0.52, 0.52, 0.28, 1.56, 'alu', 'block', true)));
      // --- The tipping box, hinged at the back (userData.bed), with its load
      const bed = hvGroup(-3.42, 1.12, 0), D = hvParts();
      D.add(hvRBox(3.95, 0.1, 2.36, 0.03), bedP, 1.98, 0.07, 0);
      [-1, 1].forEach(s => {
        D.add(hvRBox(3.95, 1.06, 0.06, 0.02), bedP, 1.98, 0.62, s * 1.2);
        D.add(hvRBox(4.0, 0.12, 0.14, 0.05), bedP, 1.98, 1.15, s * 1.22);                             // top rail
        D.add(hvRBox(3.95, 0.16, 0.1, 0.03), bedP, 1.98, 0.08, s * 1.22);                             // bottom sill
        for (let i = 0; i < 5; i++) D.add(hvRBox(0.08, 0.98, 0.07, 0.02), bedP, 0.35 + i * 0.83, 0.6, s * 1.25);
        D.add(hvDecalGeo(3.4, 0.07, 'reflect'), 'decal', 1.98, 0.08, s * 1.272, 0, s > 0 ? 0 : Math.PI, 0);
        D.add(hvDecalGeo(1.9, 0.1, 'stripe'), 'decal', 2.4, 0.95, s * 1.234, 0, s > 0 ? 0 : Math.PI, 0);
        D.add(hvRBox(3.9, 0.14, 0.12, 0.02), 'steel', 1.95, -0.04, s * 0.46);                        // sub-frame
      });
      D.add(hvRBox(0.08, 1.95, 2.48, 0.03), bedP, 3.95, 0.98, 0);                                    // headboard
      D.add(hvRBox(0.7, 0.06, 2.48, 0.03), bedP, 4.28, 1.92, 0, 0, 0, -0.05);                         // cab shield
      for (let i = 0; i < 4; i++) D.add(hvRBox(0.08, 1.8, 0.08, 0.02), bedP, 3.99, 0.98, -0.9 + i * 0.6);
      D.add(hvRBox(0.08, 1.06, 2.36, 0.03), bedP, -0.04, 0.62, 0);                                   // tailgate
      [-1.05, 1.05].forEach(z => { const g = hvCyl(0.05, 0.05, 0.14, 10); g.rotateX(Math.PI / 2); D.add(g, 'iron', -0.06, 1.18, z); });
      D.add(hvDecalGeo(0.8, 0.08, 'hazard'), 'atlas', -0.085, 0.95, 0, 0, -Math.PI / 2, 0);
      D.build(bed);
      // the load: a heap of earth (its own material, recoloured for gravel by js/roadworks.js)
      // (poured: it lies against the box's four sides, highest in the middle)
      const heap = new THREE.PlaneGeometry(2, 2, low ? 12 : 24, low ? 8 : 14), hp = heap.attributes.position; heap.rotateX(-Math.PI / 2);
      for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i), top = Math.max(0, 1 - Math.hypot(x * 0.98, z * 0.8) ** 1.25); hp.setY(i, 0.34 + 0.66 * top + (Math.sin(x * 9.1 + z * 4.3) + Math.sin(z * 11.7 - x * 3.1)) * 0.022); }
      heap.computeVertexNormals();
      const load = new THREE.Mesh(heap, hvGrime(new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 1 }), { top: 0.1, dirt: 0, wear: 0, mottle: 0.5, scale: 1.4 }));
      load.scale.set(1.93 * HV_U, 0.72 * HV_U, 1.165 * HV_U);
      load.position.set(1.95 * HV_U, 0.12 * HV_U, 0); load.userData.rockSize = { x: 1.85 * HV_U, y: 0.62 * HV_U, z: 1.12 * HV_U };   // (js/shotrock.js)
      load.castShadow = load.receiveShadow = true;
      load.visible = false;
      bed.add(load);
      root.add(bed);
      // the front-mounted hoist (telescopic ram from the frame to the box)
      hvRam(root, root, root, [0.42, 0.9, 0], bed, [3.85, 0.0, 0], 0.12, 0.09, 'steel', 0.92);
      return miniature(root, { seat: HV_SEAT(0.98, 1.83, -0.5), bed, loadMesh: load, door: tdoor, doorHinge: 'front' });
    }

// The game's model rules call these by name: point them at the new models
rwDozerModel = hvDozerModel;
rwGraderModel = hvGraderModel;
excavatorModel = hvExcavatorModel;
dumpTruckModel = hvDumpTruckModel;
