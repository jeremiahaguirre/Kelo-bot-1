// Kelo-bot-1 — js/lowloader.js
// Loaded after js/maintenance.js. A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy
// trailer, the only way a tracked machine (an excavator, a dozer) that has broken down away from the shop is
// moved (Jeremiah, 2026-12-07: never dragged on a chain). He asks for one at the Post Office; until it comes a
// broken tracked machine waits where it is, and he says why.
//   - Real size, built with js/heavykit.js like the other heavy machines (metres at HV_U, paint with dirt and
//     wear, rubber, chrome, glass, lamps): a 6.6 m three-axle tractor and a trailer whose deck is 0.85 m high
//     and 9 m long between the gooseneck and the folding ramps; 15.4 m overall, 2.6 m wide.
//   - The trailer turns on its kingpin (the fifth wheel) and follows like a real semi-trailer: its axles are
//     pulled toward the kingpin, and it never folds more than LL_MAX_ARTIC against the tractor.
//   - The recovery (lowloaderRecover): the rig drives to the casualty with the manoeuvre planner and stops with
//     its ramps at it, the ramps come down, the machine goes up them (under its own power if only its battery
//     is flat, with a booster pack; otherwise on the winch cable, slowly), it is chained down at four points, the
//     ramps go up, he drives it to the garage hall and it comes off the same way, backwards.
//   - Saved on the machines: the casualty on the deck (broken.onLowloader) and the rig's load (load); a save made
//     during a haul carries on from there.
const LOWLOADER_ASK = 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer';
const LOWLOADER_RE = /heavy-haul tractor unit|\blow-?loader:/i;
const LL_KINGPIN = -0.6;               // metres: the fifth wheel, from the tractor's origin
const LL_AXLE = -9.65;                 // metres: the middle of the trailer's three axles, from the tractor's origin
const LL_DECK_FRONT = -2.6, LL_DECK_REAR = -11.6, LL_DECK_Y = 0.85;   // the deck well, metres
const LL_RAMP_LEN = 2.6;               // metres: each folding ramp
// The well is telescopic, as on the lowbeds that carry tracked crushers and screens (Faymonville MegaMAX, double
// extendable, faymonville.com: a 6.85 m well out to 17.45 m on two stages of 5.5 and 5.1 m): here two stages of
// LL_EXT_STAGE (est. 5.0 m each, the most that nests under the fixed well) slide out behind LL_EXT_SPLIT, taking the
// rear deck, the bogie and the ramps back with them: the 9.0 m well opens to 19.0 m. Per rig, ll.llExt (metres, saved;
// none in an old save is closed)
const LL_EXT_SPLIT = -7.6, LL_EXT_STAGE = 5.0, LL_EXT_MAX = 2 * LL_EXT_STAGE;
function llExt(ll) { const e = Number(ll && ll.llExt); return Number.isFinite(e) ? Math.max(0, Math.min(LL_EXT_MAX, e)) : 0; }
function llDeckRear(ll) { return LL_DECK_REAR - llExt(ll); }
function llAxleX(ll) { return LL_AXLE - llExt(ll); }
// the stages' slides for an extension e (the first stage goes out first)
// Extended, its rear axles are steered (forced steering, as such lowbeds have): it tracks as a trailer half the
// extension shorter (est.), the point lowloaderFrame pulls toward the kingpin
// The rig as two straight boxes, tractor and trailer, where its trailer stands turned to it: [{ x, z, a, hl }] (null: in line). x0, x1: its two ends
// along itself, units from the tractor's origin. As one straight box its tail was 1.7 u beside where it is drawn: his way to the cab led through the
// trailer, he stood there and the rig never got home (BUG-630)
const LL_IN_LINE = 0.02;   // radians
function llTwoBoxes(ll, x, z, a, x0, x1) {
      const yaw = Number(ll.trailerYaw) || 0;
      if (Math.abs(yaw) < LL_IN_LINE) return null;
      const kp = LL_KINGPIN * HV_U, kx = x + Math.cos(a) * kp, kz = z - Math.sin(a) * kp, t = a + yaw, f = LL_DECK_FRONT * HV_U, c = (f + x1) / 2, b = (x0 - kp) / 2;
      return [{ x: x + Math.cos(a) * c, z: z - Math.sin(a) * c, a, hl: (x1 - f) / 2 }, { x: kx + Math.cos(t) * b, z: kz - Math.sin(t) * b, a: t, hl: -b }];
    }
function llTrackX(ll) { return LL_AXLE - llExt(ll) / 2; }
function llExtSlides(e) { const a = Math.min(e, LL_EXT_STAGE); return [a, Math.max(0, e - a)]; }
const LL_RAMP = { up: -1.35, down: Math.asin(LL_DECK_Y / LL_RAMP_LEN) };   // ramp angles (radians about the width)
const LL_MAX_ARTIC = 1.05;             // radians (60°): the most the trailer folds against the tractor
const LL_LOADED_SPEED = 0.7;           // loaded, it goes at 70% of its empty speed (gentler braking too)
const LL_WINCH_MS = 0.25, LL_CRAWL_MS = 0.4;   // metres a second up the ramps: on the winch, under its own power
// units of straight driving before it stops or backs up: driving straight, a trailer's fold halves about every
// 0.7 trailer lengths, so 36 units (22 m) takes it from the 60° limit to under 6°
const LL_RUN_IN = 36;
const LL_SHORT_RUN = 24;   // units: enough for the trailer to come in line behind it
const LL_NOSE = 3.8 * 1.6 + 1.5;   // units: the tractor's nose ahead of its origin (3.8 m), and a margin
// The record of a machine's time on the rig, saved on the machine: a recovery's is its breakdown (v.broken), a
// working machine moved site to site has its own (v.llHaul, lowloaderTransport), so it never reads as broken
// (readyToOperate treats a broken machine as unusable). Both hold loadedBack, loadingOnto, loadFrom, onLowloader,
// tied and unloadTo.
function llRec(v) { return v ? (v.llHaul || v.broken || null) : null; }

function lowloaderModel() {
      const root = new THREE.Group(), P = hvParts(), low = hvLow();
      const blue = 'paint:1d4ed8', blueC = 'paintc:1e40af', trailerP = 'paint:30343b@0.9';
      // --- Tractor chassis, bumper, tanks, steps, the fifth wheel
      [-0.5, 0.5].forEach(z => P.add(hvRBox(6.6, 0.3, 0.12, 0.02), 'steel', 0.5, 0.98, z));
      [-2.6, -1.2, 0.6, 2.2, 3.6].forEach(x => P.add(hvRBox(0.1, 0.2, 1.0, 0.02), 'steel', x, 0.98, 0));
      P.add(hvRBox(0.32, 0.42, 2.5, 0.07), 'steel', 3.75, 0.8, 0);
      const tank = hvCyl(0.32, 0.32, 1.2, low ? 14 : 28); tank.rotateZ(Math.PI / 2);
      [-1, 1].forEach(s => { P.add(tank, 'alu', 0.55, 0.78, s * 0.86); hvSteps(P, 1.3, 0.6, s * 1.24, 2, 0.4, 0.42, 0.22); });
      P.add(hvCyl(0.85, 0.85, 0.12, low ? 14 : 28), 'steel', LL_KINGPIN, 1.22, 0);                          // fifth wheel plate
      // --- Hood, fenders, grille, lights
      const hood = [[2.0, 1.18], [3.62, 1.18], [3.74, 1.46], [3.7, 2.1], [3.44, 2.24], [2.0, 2.36]];
      P.add(hvExt(hood, 2.0, 0.13), blue, 0, 0, 0);
      [-1, 1].forEach(s => {
        P.add(hvExt(hvArcPlate(3.0, 0.55, 0.68, hvDeg(-8), hvDeg(188), 0.06, low ? 8 : 16), 0.46, 0.02), blue, 0, 0, s * 1.06);
        P.add(hvRBox(0.08, 0.18, 0.44, 0.05), 'black', 3.7, 1.42, s * 0.72);
        P.add(new THREE.PlaneGeometry(0.4, 0.14), 'lens', 3.746, 1.42, s * 0.72, 0, Math.PI / 2, 0);
        P.add(hvRBox(0.05, 0.08, 0.1, 0.02), 'lamp:ffa31a', 3.73, 1.42, s * 0.97);
      });
      P.add(hvDecalGeo(1.1, 0.62, 'grille'), 'atlas', 3.755, 1.68, 0, 0, Math.PI / 2, 0);
      // --- Cab with a door on the driver's (left) side, glass, roof lamps, two stacks
      const x0 = 0.5, x1 = 2.0, zw = 1.22, fl = 1.5, belt = 2.24, roofY = 3.1, cx = (x0 + x1) / 2, L = x1 - x0;
      P.add(hvRBox(L, 0.08, zw * 2, 0.03), 'steel', cx, fl - 0.04, 0);
      const tdoor = hvGroup(x1 - 0.05, 0, -zw), TD = hvParts();
      [-1, 1].forEach(s => {
        const Q = s < 0 ? { add: (g, m, x = 0, y = 0, z = 0, ...r) => TD.add(g, m, x - (x1 - 0.05), y, z + zw, ...r) } : P;
        Q.add(hvRBox(L - 0.1, belt - fl + 0.12, 0.07, 0.035), blue, cx, (fl + belt) / 2 - 0.06, s * zw);
        P.add(hvRBox(0.08, roofY - belt, 0.08, 0.03), blue, x0 + 0.04, (belt + roofY) / 2, s * (zw - 0.02));
        P.add(hvRodGeo([x1 - 0.02, belt, s * (zw - 0.04)], [x1 - 0.2, roofY, s * (zw - 0.06)], 0.045), blue);
        Q.add(new THREE.PlaneGeometry(L - 0.12, roofY - belt - 0.04), 'glass', cx - 0.03, (belt + roofY) / 2, s * zw);
        if (s > 0) Q.add(hvRBox(0.03, 0.03, 0.2, 0.01), 'chrome', x0 + 0.3, belt - 0.12, s * (zw + 0.04));
        else {   // (as on its file: the door comes down over the top step, its handle low on it, and inside the pull along the sill: js/cabdoors.js)
          const dx = x => x - (x1 - 0.05), lo = fl - 0.23;
          TD.add(hvRBox(1.32, 0.17, 0.02, 0.008), blue, dx(1.27), lo + 0.085, -0.012); TD.add(hvRBox(0.17, 0.056, 0.008, 0.004), 'black', dx(0.75), fl - 0.175, -0.025); TD.add(hvRBox(0.13, 0.022, 0.024, 0.008), 'chrome', dx(0.75), fl - 0.17, -0.036);
          TD.add(hvRBox(0.46, 0.026, 0.026, 0.01), 'black', dx(1.18), belt + 0.10, 0.15); [0.97, 1.39].forEach(x => { TD.add(hvRBox(0.022, 0.15, 0.022, 0.008), 'black', dx(x), belt + 0.03, 0.15); TD.add(hvRBox(0.022, 0.022, 0.12, 0.008), 'black', dx(x), belt - 0.05, 0.095); });
        }
        P.add(hvRodGeo([x0 + 0.05, 1.6, s * (zw + 0.06)], [x0 + 0.05, 2.5, s * (zw + 0.06)], 0.018), 'chrome');   // (grab bar)
        hvMirror(P, x1 + 0.12, 2.5, s * 1.52, x1 - 0.05, 2.55, s * zw, 0.18, 0.38);
        hvExhaust(P, x0 - 0.12, 1.3, s * 1.3, 2.4, 0.08);
      });
      P.add(hvRBox(0.07, belt - fl + 0.12, zw * 2, 0.03), blue, x1, (fl + belt) / 2 - 0.06, 0);
      P.add(hvRBox(0.07, roofY - fl, zw * 2, 0.03), blue, x0, (fl + roofY) / 2, 0);
      const ws = new THREE.PlaneGeometry(zw * 2 - 0.1, Math.hypot(roofY - belt, 0.18)); ws.rotateY(Math.PI / 2); ws.rotateZ(Math.atan2(0.18, roofY - belt));
      P.add(ws, 'glass', x1 - 0.1, (belt + roofY) / 2, 0);
      P.add(hvRBox(L + 0.1, 0.12, zw * 2 + 0.06, 0.06), blueC, cx - 0.04, roofY + 0.06, 0);
      for (let i = 0; i < 5; i++) P.add(hvRBox(0.05, 0.04, 0.09, 0.015), 'lamp:ffa31a', x1 - 0.12, roofY + 0.13, -0.5 + i * 0.25);
      [-0.5, 0.5].forEach(z => { P.add(hvRBox(0.5, 0.13, 0.5, 0.06), 'seat', 1.0, 1.965, z); P.add(hvRBox(0.12, 0.7, 0.5, 0.06), 'seat', 0.73, 2.34, z, 0, 0, 0.14); });
      P.add(hvRBox(0.42, 0.14, zw * 2 - 0.15, 0.06), 'interior', x1 - 0.25, belt + 0.02, 0, 0, 0, 0.18);
      P.build(root);
      TD.build(tdoor); root.add(tdoor);
      [-1, 1].forEach(s => { const w = hvWheel(0.55, 0.32, 'alu', 'block', s); w.position.set(3.0 * HV_U, 0.55 * HV_U, s * 1.04 * HV_U); root.add(w); });
      [-0.2, -1.5].forEach(x => root.add(hvAxle(x, 0.55, 0.55, 0.3, 1.6, 'alu', 'block', true)));
      // --- The trailer, turning on the kingpin (its own group, in units, its origin at the kingpin)
      const trailer = hvGroup(LL_KINGPIN, 0, 0), T = hvParts(), k = x => x - LL_KINGPIN;
      // the gooseneck: over the fifth wheel, then down to the deck
      T.add(hvRBox(2.2, 0.5, 2.5, 0.05), trailerP, k(-1.4), 1.55, 0);
      T.add(hvExt([[k(-0.3), 1.3], [k(-2.4), 1.3], [k(-2.7), 0.75], [k(-2.7), 0.55], [k(-2.3), 1.05], [k(-0.3), 1.05]], 2.5, 0.03), trailerP, 0, 0, 0);
      // the deck well, telescopic (js/lowloader.js LL_EXT_*): the fixed well from the gooseneck to LL_EXT_SPLIT, then
      // two sliding stages, deck_ext1 and deck_ext2 inside it, each with a filler deck that lies under the one before
      // it when closed; the rear section (the rear deck, the bogie over the axles, lamps, the ramps) rides on deck_ext2
      const well = (Q, x0, x1, y0, kx) => {
        const L = x0 - x1, c = kx((x0 + x1) / 2);
        Q.add(hvRBox(L, 0.2, 2.6, 0.04), trailerP, c, LL_DECK_Y - 0.1 + y0, 0);
        Q.add(hvUV(new THREE.BoxGeometry(L - 0.1, 0.02, 2.4), 'tread'), 'atlas', c, LL_DECK_Y + 0.005 + y0, 0);
        [-1, 1].forEach(s => {
          Q.add(hvRBox(L, 0.32, 0.1, 0.03), trailerP, c, LL_DECK_Y - 0.12 + y0, s * 1.25);
          Q.add(hvDecalGeo(L - 0.4, 0.08, 'reflect'), 'decal', c, LL_DECK_Y - 0.12 + y0, s * 1.302, 0, s > 0 ? 0 : Math.PI, 0);
        });
      };
      well(T, LL_DECK_FRONT, LL_EXT_SPLIT, 0, k);
      [-1, 1].forEach(s => { for (let i = 0; i < 2; i++) T.add(hvRBox(0.12, 0.06, 0.12, 0.02), 'iron', k(LL_DECK_FRONT - 0.6 - i * 2.6), LL_DECK_Y + 0.03, s * 1.18); });   // chain anchors
      // the winch at the front of the deck (its cable is drawn while it pulls)
      T.add(hvCyl(0.18, 0.18, 0.7, 16), 'steel', k(LL_DECK_FRONT - 0.3), LL_DECK_Y + 0.3, 0, Math.PI / 2);
      T.add(hvRBox(0.3, 0.4, 0.9, 0.04), 'black', k(LL_DECK_FRONT - 0.3), LL_DECK_Y + 0.2, 0);
      T.build(trailer);
      // the stages: each its own group on the split line, slid back by the extension (lowloaderFrame); a filler deck
      // LL_EXT_STAGE long in front of the split line, a little lower and narrower than the deck it slides under
      const e1 = hvGroup(k(LL_EXT_SPLIT), 0, 0), E1 = hvParts(), e2 = hvGroup(0, 0, 0), E2 = hvParts(), r = x => x - LL_EXT_SPLIT;
      const filler = (Q, y0, w) => {
        Q.add(hvRBox(LL_EXT_STAGE, 0.16, w, 0.03), trailerP, LL_EXT_STAGE / 2, LL_DECK_Y - 0.09 + y0, 0);
        Q.add(hvUV(new THREE.BoxGeometry(LL_EXT_STAGE - 0.1, 0.02, w - 0.2), 'tread'), 'atlas', LL_EXT_STAGE / 2, LL_DECK_Y - 0.005 + y0, 0);
      };
      filler(E1, -0.02, 2.5); E1.build(e1);
      filler(E2, -0.04, 2.4);
      well(E2, LL_EXT_SPLIT, LL_DECK_REAR, 0, r);
      [-1, 1].forEach(s => {
        for (let i = 2; i < 4; i++) E2.add(hvRBox(0.12, 0.06, 0.12, 0.02), 'iron', r(LL_DECK_FRONT - 0.6 - i * 2.6), LL_DECK_Y + 0.03, s * 1.18);   // chain anchors
        E2.add(hvRBox(3.4, 0.08, 0.5, 0.03), 'steel', r(-9.65), 1.12, s * 1.1);                                   // fenders
      });
      [-1.0, 1.0].forEach(z => { E2.add(hvRBox(0.04, 0.16, 0.28, 0.03), 'lamp:ff2414', r(LL_DECK_REAR) - 0.02, LL_DECK_Y - 0.1, z); });
      E2.add(hvDecalGeo(2.0, 0.12, 'hazard'), 'atlas', r(LL_DECK_REAR) - 0.03, LL_DECK_Y - 0.2, 0, 0, -Math.PI / 2, 0);
      E2.build(e2);
      const trailerAxles = [-8.6, -9.65, -10.7].map(x => { const a = hvAxle(r(x), 0.4, 0.4, 0.26, 1.8, 'alu', 'block', true); a.userData.noSteer = true; e2.add(a); return a; });
      // the folding ramps, hinged at the back of the deck
      const ramps = hvGroup(r(LL_DECK_REAR), LL_DECK_Y, 0), RP = hvParts();
      [-0.75, 0.75].forEach(z => { RP.add(hvRBox(LL_RAMP_LEN, 0.08, 0.6, 0.02), 'steel', -LL_RAMP_LEN / 2, 0, z); for (let i = 1; i < 8; i++) RP.add(hvRBox(0.04, 0.05, 0.6, 0.01), 'iron', -i * LL_RAMP_LEN / 8, 0.05, z); });
      RP.build(ramps);
      ramps.rotation.z = LL_RAMP.up;
      e2.add(ramps);
      e1.add(e2);
      trailer.add(e1);
      // the winch cable and the four tie-down chains (shown while used)
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * HV_U, 0.012 * HV_U, 1, 6), hvMat('black'));
      cable.visible = false; cable.name = 'winch cable';
      root.add(cable);
      const chains = new THREE.Group();
      chains.visible = false;
      trailer.add(chains);
      root.add(trailer);
      return miniature(root, { seat: HV_SEAT(1.0, 2.03, -0.5), door: tdoor, doorHinge: 'front', trailer, deck_ext1: e1, deck_ext2: e2, trailerAxles, ramps, cable, chains, lowloader: true,
        cabDrawn: 'lowloader', cabFile: true, anchors: hvCabMarks(1.0, 2.03, -0.5, 1.5, [[1.15, 0.615], [1.15, 1.015]], 0.55) });
    }

// --- One of his vehicles: type, know-how (diesel), skill, model, parking, driving size, cab ---------------
// Driven as an articulated rig (js/driving.js drvArticStep). The reference rig: a three-axle tractor with a
// 4.9 m wheelbase (for the planning; drawn, the drive axles stand at -0.2 and -1.5 m, clear of the trailer's neck), the kingpin at -0.6 m, and the trailer
// 9.05 m from the kingpin to the middle of its axles. Planned at its whole length (15.4 m) with a 15 m turning
// circle (radius at the kingpin: there the trailer settles at asin(9.05 / 15) = 37° on the tightest turn, well
// under the 60° limit) and 0.6 m each side of its 2.6 m for the trailer cutting in.
const LL_U = typeof HV_U === 'number' ? HV_U : 1.6;
const LL_ARTIC = {
  len: (3.8 - LL_DECK_REAR) * LL_U, cx: ((3.8 + LL_DECK_REAR) / 2) * LL_U, planWidth: (2.6 + 2 * 0.6) * LL_U, turnR: 15 * LL_U, runIn: LL_RUN_IN,
  // (extended: longer, and a wider turning circle that keeps the trailer at the same settled angle on the tightest turn)
  sized(v) {
    const e = llExt(v);
    if (!e) return this;
    const rear = LL_DECK_REAR - e, R = 15 * (LL_KINGPIN - llTrackX(v)) / (LL_KINGPIN - LL_AXLE);
    return Object.assign(Object.create(this), { len: (3.8 - rear) * LL_U, cx: ((3.8 + rear) / 2) * LL_U, turnR: R * LL_U });
  },
  // the points checked every step: the tractor's front corners, the trailer's front, middle and rear corners
  corners(v, p, heading) {
    const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, u = m && m.userData;
    const fx = Math.sin(heading), fz = Math.cos(heading), out = [];
    [-1, 1].forEach(s => out.push([p.x + fx * 3.8 * LL_U + fz * s * 1.25 * LL_U, p.z + fz * 3.8 * LL_U - fx * s * 1.25 * LL_U]));
    if (u && u.llAxle) {
      const kx = p.x + fx * LL_KINGPIN * LL_U, kz = p.z + fz * LL_KINGPIN * LL_U;
      const tx = kx - u.llAxle.x, tz = kz - u.llAxle.z, L = Math.hypot(tx, tz) || 1, ux = tx / L, uz = tz / L;
      const rear = llDeckRear(v);
      [LL_DECK_FRONT, (LL_DECK_FRONT + rear) / 2, rear].forEach(x => {
        const d = (LL_KINGPIN - x) * LL_U;
        [-1, 1].forEach(s => out.push([kx - ux * d + uz * s * 1.3 * LL_U, kz - uz * d - ux * s * 1.3 * LL_U]));
      });
    }
    return out;
  }
};
// --- Forward-only routes for an articulated rig (Dubins paths) -------------------------------------------
// The shortest forward path from one pose to another for a vehicle that can't turn tighter than R: a turn,
// a straight and a turn (LSL, RSR, LSR, RSL). Poses: { x, z, h } with h the motion heading (forward is
// (sin h, cos h)). Returns the points along it every `step` units, or null.
const DUBINS_MOD = a => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
function dubinsWords(a, b, R) {
      // in standard maths axes: X = x, Y = z, theta = pi/2 - h (forward (cos theta, sin theta))
      const t0 = Math.PI / 2 - a.h, t1 = Math.PI / 2 - b.h, dx = b.x - a.x, dy = b.z - a.z;
      const d = Math.hypot(dx, dy) / R, phi = Math.atan2(dy, dx);
      const al = DUBINS_MOD(t0 - phi), be = DUBINS_MOD(t1 - phi);
      const sa = Math.sin(al), sb = Math.sin(be), ca = Math.cos(al), cb = Math.cos(be), cab = Math.cos(al - be);
      const out = [];
      let p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb);
      if (p2 >= 0) { const tmp = Math.atan2(cb - ca, d + sa - sb); out.push({ w: 'LSL', s: [DUBINS_MOD(-al + tmp), Math.sqrt(p2), DUBINS_MOD(be - tmp)] }); }
      p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
      if (p2 >= 0) { const tmp = Math.atan2(ca - cb, d - sa + sb); out.push({ w: 'RSR', s: [DUBINS_MOD(al - tmp), Math.sqrt(p2), DUBINS_MOD(-be + tmp)] }); }
      p2 = -2 + d * d + 2 * cab + 2 * d * (sa + sb);
      if (p2 >= 0) { const p = Math.sqrt(p2), tmp = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p); out.push({ w: 'LSR', s: [DUBINS_MOD(-al + tmp), p, DUBINS_MOD(-DUBINS_MOD(be) + tmp)] }); }
      p2 = d * d - 2 + 2 * cab - 2 * d * (sa + sb);
      if (p2 >= 0) { const p = Math.sqrt(p2), tmp = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p); out.push({ w: 'RSL', s: [DUBINS_MOD(al - tmp), p, DUBINS_MOD(be - tmp)] }); }
      out.forEach(o => { o.len = (o.s[0] + o.s[1] + o.s[2]) * R; });
      return out.sort((x, y) => x.len - y.len);
    }
function dubinsSample(a, word, R, step) {
      let x = a.x, z = a.z, th = Math.PI / 2 - a.h;
      const pts = [], ds = 0.5;
      let since = 0;
      for (let k = 0; k < 3; k++) {
        const kind = word.w[k], L = word.s[k] * R;
        for (let s = 0; s < L; s += ds) {
          const q = Math.min(ds, L - s);
          // (an arc step moves along its chord, at the mid heading: exact on a circle)
          const dth = kind === 'L' ? q / R : kind === 'R' ? -q / R : 0, chord = dth ? 2 * R * Math.sin(Math.abs(dth) / 2) : q;
          x += Math.cos(th + dth / 2) * chord; z += Math.sin(th + dth / 2) * chord; th += dth;
          since += q;
          if (since >= step) { pts.push({ x, z, h: Math.PI / 2 - th, k: kind === 'L' ? 1 : kind === 'R' ? -1 : 0 }); since = 0; }
        }
      }
      pts.push({ x, z, h: Math.PI / 2 - th });
      return pts;
    }
// The rig's route from where it stands to a pose: the shortest forward path whose every point is open ground for
// its planning width, planned at 1.15 times its turning radius (for room). First a single Dubins path; when none
// fits (a yard too small for the loop it needs), two joined at a pose on open ground between (headings every
// 45 degrees, on a 12-unit grid round the trip), shortest first. [] if nothing fits within 160 units (the route
// planner takes over then).
// opts.skip: a machine whose parked footprint doesn't count (it will have moved); opts.extra: obstacles that will be
// there (that machine where it will stand)
// Is anything drawn within r of (x, z) as high as this rig is? (js/vehiclesolid.js: the last check holds it at what is drawn. Street lamps and
// trees are in no list: its run-in was laid past a lamp at (59.4, -41.4) with the nose in it, and the haul ended there.) By the grid of
// distances, close by the squares themselves; beyond the grid only what is made (`make`: made now)
const LL_DRAWN = 2.6;   // units either side of its line: half its width and half a unit of air
function llDrawnNear(v, x, z, r, make, high = 0) {
      if (typeof vsReady !== 'function' || !vsReady() || typeof drvCell !== 'function') return false;
      high = high || vsHigh(v);
      const i = drvCell(x, z), D = i >= 0 ? vsNearGrid(high) : null;
      if (D && r + 0.54 < VS_FAR) { if (D[i] - 0.54 >= r) return false; if (D[i] + 0.54 < r) return true; }
      if (i < 0 && make) vsLookAt([{ x, z }], r);
      return vsDrawnNear(x, z, r, high);
    }
function articRoute(v, A, from, goal, opts = {}) { return articAtOnce(articRouteJob(v, A, from, goal, opts)); }
// The same route a few milliseconds a frame (js/vehicles.js driveVehicle): in one go it held the picture 100 to 200 ms
let articRouteSlow = (v, A, from, goal, opts = {}) => articInSlices(articRouteJob(v, A, from, goal, opts));
const ARTIC_SLICE_MS = 6;
function articAtOnce(job) { let q; do { q = job.next(); } while (!q.done); return q.value; }
// (most: ms he looks at the longest; nothing found by then: none)
async function articInSlices(job, most = Infinity) {
      const began = performance.now();
      for (;;) {
        const t0 = performance.now();
        let q;
        do { q = job.next(); } while (!q.done && performance.now() - t0 < ARTIC_SLICE_MS);
        if (q.done) return q.value;
        if (performance.now() - began > most) return Object.assign([], { cut: true });
        await new Promise(done => (typeof requestAnimationFrame === 'function' && !(typeof document !== 'undefined' && document.hidden) ? requestAnimationFrame(() => done()) : setTimeout(done, 16)));
      }
    }
// A planned way as the rig steers along it (js/driving.js drvArticTrack): points a unit apart, with the heading at each; what was added to it
// after (a straight run-in) is laid on at its end
function articDense(pts) {
      if (!pts.dense) return null;
      const out = pts.dense.slice();
      for (const q of pts.slice(pts.dense.n)) {
        const a = out[out.length - 1], L = Math.hypot(q.x - a.x, q.z - a.z), h = Math.atan2(q.x - a.x, q.z - a.z);
        for (let s = 1; s <= L; s++) out.push({ x: a.x + (q.x - a.x) * s / L, z: a.z + (q.z - a.z) * s / L, h });
      }
      return { pts: out, i: 0 };
    }
// Is the rig's whole body clear when it is driven along this way ([{ x, z, h }], a unit apart)? Driven through here, tractor and trailer: on a
// curve the nose swings out and the trailer cuts in, further than the band beside the line knew. (The loaded rig was held with its nose at the
// Workshop's east corner, or drew its trailer through it.) clear(x, z): room for a round as wide
const LL_ROUND = 2.35;   // units: rounds 2.4 apart along its middle cover it
function* articBodyClear(v, A, from, way, clear) {
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, ax = m && m.userData && m.userData.llAxle, U = LL_U, Lt = (LL_KINGPIN - llTrackX(v)) * U;
      const kx0 = from.x + Math.sin(from.h) * LL_KINGPIN * U, kz0 = from.z + Math.cos(from.h) * LL_KINGPIN * U;
      let bx = kx0 - Math.sin(from.h) * Lt, bz = kz0 - Math.cos(from.h) * Lt;
      if (ax && Math.hypot(ax.x - kx0, ax.z - kz0) < Lt * 1.5) { bx = ax.x; bz = ax.z; }
      const front = [], back = [];
      for (let a = 3.8 * U - 1.2; a > LL_DECK_FRONT * U; a -= 2.4) front.push(a);
      for (let a = (LL_KINGPIN - LL_DECK_FRONT) * U + 1.2, e = (LL_KINGPIN - llDeckRear(v)) * U - 1.2; ; a += 2.4) { back.push(Math.min(a, e)); if (a >= e) break; }
      for (let n = 0; n < way.length; n++) {
        const { x, z, h } = way[n], sx = Math.sin(h), sz = Math.cos(h), kx = x + sx * LL_KINGPIN * U, kz = z + sz * LL_KINGPIN * U;
        const L = Math.hypot(kx - bx, kz - bz) || 1, ux = (kx - bx) / L, uz = (kz - bz) / L;
        bx = kx - ux * Lt; bz = kz - uz * Lt;
        if (n % 24 === 23) yield;
        if (n < 6) continue;   // (where it stands is its own room)
        for (const a of front) if (!clear(x + sx * a, z + sz * a)) return false;
        for (const a of back) if (!clear(kx - ux * a, kz - uz * a)) return false;
      }
      return true;
    }
function* articRouteJob(v, A, from, goal, opts = {}) {
      const R = A.turnR * 1.15, D = Math.hypot(goal.x - from.x, goal.z - from.z);
      if (D > 160) return [];
      // (its own parked footprint, still in the obstacles the moment he climbs in, and its load don't count)
      const seen = typeof vsReady === 'function' && vsReady();   // (then what is drawn is asked itself: the squares round him hold the rig and its load)
      const own = o => (o.drawn && seen) || (o.parkedMachine && (o.parkedMachine === v.id || o.parkedMachine === v.load || (opts.skip && o.parkedMachine === opts.skip)));
      const extra = opts.extra || [];
      const cache = new Map(), half = A.planWidth / 2, drawn = Math.min(half - 0.45, LL_DRAWN) - half;
      // (only what stands where any of its curves can go: no leg is longer than the longest way allowed)
      const far = D / 2 + 1.5 * D + (2 * Math.PI + 4) * R + A.planWidth, mx = (from.x + goal.x) / 2, mz = (from.z + goal.z) / 2;
      const near = (typeof worldObstacles !== 'undefined' ? worldObstacles : []).filter(o => !own(o) && Math.hypot(o.x - mx, o.z - mz) - (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0) < far);
      // (and what is parked and too light to be in that list: a way was laid through the balloon, and the loaded rig stood against its basket
      // at every try, BUG-572)
      const me = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id] && vehicleMeshes[v.id].rotation && typeof drvOtherVehicles === 'function' && typeof drvSize === 'function' && typeof obstacleBox === 'function' ? drvSize(v, vehicleMeshes[v.id]) : null;
      if (me) for (const b of drvOtherVehicles(me)) if (!(b.v && (b.v.id === v.load || b.v.id === opts.skip)) && Math.hypot(b.x - mx, b.z - mz) - Math.hypot(b.hl, b.hw) < far) near.push(obstacleBox(b.x, b.z, b.hl, b.hw, { rot: b.a }));
      const open = (x, z, rad = A.planWidth / 2) => {
        const k = (Math.round(x) * 100003 + Math.round(z)) * 8 + Math.round(rad);
        let r = cache.get(k);
        if (r === undefined) {
          r = !(typeof drvBadGround === 'function' && drvBadGround(x, z)) &&
            !by(x, z).some(o => obstacleProbe(o, x, z).d < rad) &&
            !extra.some(o => obstacleProbe(o, x, z).d < rad) &&
            // (where it stands is its own room)
            (Math.hypot(x - from.x, z - from.z) < 5 || !llDrawnNear(v, x, z, rad + drawn));
          cache.set(k, r);
        }
        return r;
      };
      // On a turn the trailer cuts inside the tractor's line: settled on a circle of radius R its axles run at
      // sqrt(R^2 - Lt^2) (Lt kingpin to axles), and it stays cut in for about Lt after the turn. There the band
      // checked is widened inward by that much (the drive step checks the trailer's corners: what it clips on,
      // the plan must have left room for).
      const Lt = (LL_KINGPIN - (typeof llTrackX === 'function' ? llTrackX(v) : LL_AXLE)) * LL_U;
      const cut = R > Lt ? R - Math.sqrt(R * R - Lt * Lt) : Lt;
      const by = typeof obstacleSquares === 'function' ? obstacleSquares(near, Math.max(LL_ROUND, half + cut / 2)) : () => near;
      const clear = (a, word) => {
        let k = 0, after = Infinity;
        return dubinsSample(a, word, R, 1).every(p => {
          if (p.k) { k = p.k; after = 0; } else after += 1;
          if (!k || after > Lt) return open(p.x, p.z);
          const th = Math.PI / 2 - p.h, c = cut / 2;
          return open(p.x, p.z) && open(p.x - k * Math.sin(th) * c, p.z + k * Math.cos(th) * c, A.planWidth / 2 + c);
        });
      };
      // (the first way whose line is clear, but not all of the rig on it: taken where there is no better one, as before; `tight`)
      let first = null;
      const rounds = new Map(), whole = v.kind === 'lowloader' && typeof A.corners === 'function';
      const fits = (x, z) => {
        const k = Math.round(x * 2) * 100003 + Math.round(z * 2);
        let r = rounds.get(k);
        if (r === undefined) { r = !(typeof drvBadGround === 'function' && drvBadGround(x, z)) && !by(x, z).some(o => obstacleProbe(o, x, z).d < LL_ROUND) && !extra.some(o => obstacleProbe(o, x, z).d < LL_ROUND) && !llDrawnNear(v, x, z, LL_ROUND); rounds.set(k, r); }
        return r;
      };
      const take = function* (pts, dense, note) {
        dense.n = pts.length; pts.dense = dense;
        // (beyond the route grid nothing was looked at yet: what is drawn along the way there, now, a little at a time. The
        // loaded rig was laid through the quarry's topsoil berms, which nobody had looked at, and held at them for good: BUG-362)
        if (whole && typeof vsLookAt === 'function' && typeof vsReady === 'function' && vsReady() && typeof drvCell === 'function') {
          const ver = vsMap.ver;
          for (let n = 0; n < dense.length; n += 3) if (drvCell(dense[n].x, dense[n].z) < 0) { vsLookAt([dense[n]], LL_ROUND + cut + 1.5); yield; }
          if (vsMap.ver !== ver) { cache.clear(); rounds.clear(); }
        }
        // (and on along its run-in, the trailer still coming round: looked at only as far as the pose, it caught the Workshop's corner behind it)
        const on = []; for (let s = 1; s <= (goal.on || 0); s++) on.push({ x: goal.x + Math.sin(goal.h) * s, z: goal.z + Math.cos(goal.h) * s, h: goal.h });
        const ok = !whole || (yield* articBodyClear(v, A, from, on.length ? pts.dense.concat(on) : pts.dense, fits));
        if (!ok) { if (!first) first = { pts, note }; return false; }
        if (typeof maintNote === 'function') maintNote('artic-route', note);
        return true;
      };
      const why = [];
      for (const word of dubinsWords(from, goal, R)) {
        yield;
        if (word.len > 3 * D + (2 * Math.PI + 4) * R) { why.push(word.w + ':long'); continue; }
        if (clear(from, word)) {
          const pts = dubinsSample(from, word, R, 8);
          if (yield* take(pts, dubinsSample(from, word, R, 1), { word: word.w, len: +word.len.toFixed(1) })) return pts;
        }
        why.push(word.w);
      }
      // two legs through a pose between
      const cands = [], minX = Math.min(from.x, goal.x) - 2.5 * R, maxX = Math.max(from.x, goal.x) + 2.5 * R;
      const minZ = Math.min(from.z, goal.z) - 2.5 * R, maxZ = Math.max(from.z, goal.z) + 2.5 * R;
      for (let x = minX; x <= maxX; x += 12) for (let z = minZ; z <= maxZ; z += 12) {
        yield;
        if (!open(x, z)) continue;
        for (let k = 0; k < 8; k++) {
          const mid = { x, z, h: k * Math.PI / 4 };
          const w1 = dubinsWords(from, mid, R)[0], w2 = dubinsWords(mid, goal, R)[0];
          if (w1 && w2) cands.push({ mid, w1, w2, len: w1.len + w2.len });
        }
      }
      cands.sort((p, q) => p.len - q.len);
      for (let i = 0; i < cands.length && i < 900; i++) {
        const c = cands[i];
        if (c.len > 3 * D + 4 * Math.PI * R) break;
        yield;
        if (!clear(from, c.w1) || !clear(c.mid, c.w2)) continue;
        const pts = dubinsSample(from, c.w1, R, 8).concat(dubinsSample(c.mid, c.w2, R, 8));
        if (yield* take(pts, dubinsSample(from, c.w1, R, 1).concat(dubinsSample(c.mid, c.w2, R, 1)), { word: c.w1.w + '+' + c.w2.w, via: [Math.round(c.mid.x), Math.round(c.mid.z)], len: +c.len.toFixed(1) })) return pts;
      }
      if (first) { if (typeof maintNote === 'function') maintNote('artic-route', { ...first.note, tight: true }); first.pts.tight = true; return first.pts; }
      if (typeof maintNote === 'function') maintNote('artic-route-none', { to: [+goal.x.toFixed(1), +goal.z.toFixed(1)], why, tried: Math.min(cands.length, 900) });
      return [];
    }
// A leg too long for articRoute (over 160 u) whose route sets off the other way from where the rig faces: the route
// planner's first point behind it is a wide forward loop the plain step can't measure progress on. Live: loaded at
// (11.3,-86.3) facing west, the route's first point (25.4,-100.4) was behind it; it swung wide, crawling, its
// distance to it did not shrink and the walk's stuck watch gave up after 4 s ('stuck'). Instead: a forward route at
// its turning circle (articRoute, checked for room) onto the route, at a pose 60 to 150 units along it, facing
// along it; the route planner takes over from there. [] when it faces the route's way already, or none fits.
const ARTIC_LEAD_FROM = 60, ARTIC_LEAD_TO = 150, ARTIC_LEAD_ERR = 0.85;
function articLeadIn(v, A, from, route, minErr = ARTIC_LEAD_ERR) { return articAtOnce(articLeadInJob(v, A, from, route, minErr)); }
const articLeadInSlow = (v, A, from, route, minErr = ARTIC_LEAD_ERR) => articInSlices(articLeadInJob(v, A, from, route, minErr));
function* articLeadInJob(v, A, from, route, minErr) {
      if (!route || route.length < 2) return [];
      const pts = [{ x: from.x, z: from.z }, ...route];
      // (the route's first direction: to its first point at least 4 units off)
      const first = pts.find((p, i) => i > 0 && Math.hypot(p.x - from.x, p.z - from.z) >= 4);
      if (!first) return [];
      const err = Math.atan2(Math.sin(Math.atan2(first.x - from.x, first.z - from.z) - from.h), Math.cos(Math.atan2(first.x - from.x, first.z - from.z) - from.h));
      if (Math.abs(err) < minErr) return [];
      // (poses along the route every 15 units from ARTIC_LEAD_FROM, each facing the route's way over the next 8 units)
      const at = s => {
        let acc = 0;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
          if (acc + L >= s && L > 0) { const k = (s - acc) / L; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; }
          acc += L;
        }
        return null;
      };
      // (the first that is not much longer than the piece of route it leads onto; else the shortest. The first that fitted
      // at all took the loaded rig 347 u round by the lake to a point 60 u on)
      let best = null;
      for (let s = ARTIC_LEAD_FROM; s <= ARTIC_LEAD_TO; s += 15) {
        const p = at(s), q = at(s + 8);
        if (!p || !q) break;
        const lead = yield* articRouteJob(v, A, from, { x: p.x, z: p.z, h: Math.atan2(q.x - p.x, q.z - p.z) });
        // (one the whole rig fits along before a shorter one it does not)
        if (lead.length && (!best || (best.lead.tight && !lead.tight) || (Boolean(best.lead.tight) === Boolean(lead.tight) && lead.length * 8 - s < best.lead.length * 8 - best.s))) best = { lead, s, p };
        if (lead.length && !lead.tight && lead.length * 8 < s * 2.2) break;
      }
      if (best) {
        const { lead, s, p } = best;
        if (typeof maintNote === 'function') maintNote('artic-lead-in', { err: +err.toFixed(2), at: [+p.x.toFixed(1), +p.z.toFixed(1)], along: s });
        // (and the route on from where it joins it)
        let acc = 0;
        lead.rest = [];
        for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (acc > s + 8) lead.rest.push(pts[i]); }
        return lead;
      }
      if (typeof maintNote === 'function') maintNote('artic-lead-in-none', { err: +err.toFixed(2) });
      return [];
    }
// The rig's whole way, tractor and trailer, searched forward from where it stands: short pieces straight on or on its circle, the trailer
// drawn after it, every piece asked of the whole body. The curves above know one turn, a line and a turn; into the lane north of the
// Workshop (7 u wide, its corner at (64, -111)) it has to go out past the lane first and come back, and it stood at that corner for good
// (BUG-471). route: the route planner's way, no further than ARTIC_BAND from it; goal { x, z, h }: h left out, any heading will do. goal.on: units it drives straight on
// from there, the trailer still coming round behind it (a run-in): a way that goes there too is taken first. [] if none
const LL_EASY = 0.5;   // units
const ARTIC_GATE = 10, ARTIC_BEND = [1], ARTIC_BAND = 110, ARTIC_CELL = 1.5, ARTIC_PIECE = 4, ARTIC_LOOKS = 120000, ARTIC_EAGER = 1.8, ARTIC_BACK = 60, ARTIC_GRIDS = [[1.5, 32, 1], [1.5, 24, 2], [1, 48, 3]], LL_WAY_LOOKS = 40000, LL_ON_LOOKS = 20000, LL_NIGH_LOOKS = 4000, LL_BESIDE = 10, LL_RAIL = 2.6;   // (LL_RAIL: from the track's middle to a train's side)
function articRoom(v, from, route, round = LL_ROUND, high = 0) {
      if (!high && typeof vsHigh === 'function') high = vsHigh(v);   // (worked out once, not at each look)
      const own = o => o.parkedMachine && (o.parkedMachine === v.id || o.parkedMachine === v.load), B = new Map(), got = new Map(), wide = round + 0.6, S = 8, seen = typeof vsReady === 'function' && vsReady();
      for (const o of typeof worldObstacles !== 'undefined' ? worldObstacles : []) {
        // (the squares drawn round him as he stands there: the rig and its load are among them. What is drawn is asked itself, below)
        if (own(o) || (o.drawn && seen)) continue;
        const r = (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0) + wide;
        for (let i = Math.floor((o.x - r) / S); i <= Math.floor((o.x + r) / S); i++) for (let j = Math.floor((o.z - r) / S); j <= Math.floor((o.z + r) / S); j++) { const k = i * 4096 + j; if (B.has(k)) B.get(k).push(o); else B.set(k, [o]); }
      }
      // (and everything else on wheels as it stands now: the fuel trailer is in no list of obstacles)
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, others = m && m.rotation && typeof drvOtherVehicles === 'function' && typeof drvSize === 'function' ? drvOtherVehicles(drvSize(v, m)) : [];
      const line = [from, ...route], town = typeof drvInTown === 'function' && !drvInTown(from.x, from.z);
      const beside = (x, z) => {
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1], b = line[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < ARTIC_BAND) return true;
        }
        return false;
      };
      // (nor on the LA line's track, which no list of obstacles knows: its ways ran along the rails between the platforms, where the train
      // goes through it. Over the bridge it may. BUG-502. A tow's last curve before the garage hall lies 2.5 u beside the track: that one may)
      const R = v.kind === 'lowloader' && typeof laExpansionOn === 'function' && laExpansionOn() && typeof sitePolylineDistance === 'function' ? SITE.railCorridor : null;
      const onRails = (x, z) => R && z < R.end.z + round && Math.abs(x - R.pts[0][0]) < 60 && sitePolylineDistance(R.pts, x, z) < round + LL_RAIL && !(typeof railBridgeRawSurfaceAt === 'function' && railBridgeRawSurfaceAt(x, z) !== null);
      // (the ground under its sides too: asked only under its middle, a way along the lake had its trailer's corner on the bank, where it stopped for good)
      const RIM = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]], land = typeof drvBadGround === 'function' && typeof drvTerrain === 'function' ? drvTerrain() : undefined;   // (the grid once: asked for at each of the nine, a look cost six times as much)
      const met = typeof drvState !== 'undefined' && drvState.articSolo === v.id && drvState.articMet || [];   // (what held it on this way already)
      // 0: no room for a round as wide as the rig; 1: just; 2: with half a unit to spare
      return (x, z) => {
        const k = Math.round(x * 2) * 100003 + Math.round(z * 2);
        let r = got.get(k);
        if (r === undefined) {
          r = 2;
          if ((typeof drvBadGround === 'function' && RIM.some(q => drvBadGround(x + q[0] * round, z + q[1] * round, land))) || (typeof drvOffGridGrade === 'function' && drvCell(x, z) < 0 && drvOffGridGrade(x, z)) || (town && drvInTown(x, z)) || !beside(x, z) || onRails(x, z) || llDrawnNear(v, x, z, round, true, high) || met.some(o => Math.hypot(o.x - x, o.z - z) < o.r + round)) r = 0;
          else {
            // (by the rail bridge as the rig meets it, he on foot or not: chosen on foot, the excavator's loading place beside its span was shut to the
            // rig once he sat in it, and it was not fetched from (100,-22) at all, nor on live)
            const was = typeof railBridgeForMotor === 'function' && railBridgeForMotor(true);
            for (const o of B.get(Math.floor(x / S) * 4096 + Math.floor(z / S)) || []) { const d = obstacleProbe(o, x, z).d; if (d < round) { r = 0; break; } if (d < wide) r = 1; }
            if (typeof railBridgeForMotor === 'function') railBridgeForMotor(was);
            for (const b of others) if (r && drvInBox(b, x, z, wide)) r = drvInBox(b, x, z, round) ? 0 : 1;
            if (r === 2 && llDrawnNear(v, x, z, wide, false, high)) r = 1;
          }
          got.set(k, r);
        }
        return r;
      };
    }
// Where along the rig its rounds sit (front: ahead of the tractor's origin; back: behind its hitch, which is at kp), and where the trailer's axles are now
function articBody(v, from) {
      const U = LL_U, Lt = (LL_KINGPIN - llTrackX(v)) * U, m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, ax = m && m.userData && m.userData.llAxle, front = [], back = [];
      for (let a = 3.8 * U - 1.2; a > LL_DECK_FRONT * U; a -= 2.4) front.push(a);
      for (let a = (LL_KINGPIN - LL_DECK_FRONT) * U + 1.2, e = (LL_KINGPIN - llDeckRear(v)) * U - 1.2; ; a += 2.4) { back.push(Math.min(a, e)); if (a >= e) break; }
      const kx = from.x + Math.sin(from.h) * LL_KINGPIN * U, kz = from.z + Math.cos(from.h) * LL_KINGPIN * U;
      const near = ax && !from.straight && Math.hypot(ax.x - kx, ax.z - kz) < Lt * 1.5;
      return { kp: LL_KINGPIN * U, Lt, front, back, bx: near ? ax.x : kx - Math.sin(from.h) * Lt, bz: near ? ax.z : kz - Math.cos(from.h) * Lt };
    }
// One step on to (x, z, h) with the trailer's axles at (bx, bz): where they are then, how far it is folded, and the least room any of it has
// (from: the pose { x, z, h } it comes from, backwards: the trailer rolls along its own length only, so it is pushed round, not pulled straight)
function articOn(B, room, x, z, h, bx, bz, look = true, from = null) {
      const sx = Math.sin(h), sz = Math.cos(h), kx = x + sx * B.kp, kz = z + sz * B.kp;
      if (from) { const k0x = from.x + Math.sin(from.h) * B.kp, k0z = from.z + Math.cos(from.h) * B.kp, l = Math.hypot(k0x - bx, k0z - bz) || 1, vx = (k0x - bx) / l, vz = (k0z - bz) / l, by = (kx - k0x) * vx + (kz - k0z) * vz; bx += vx * by; bz += vz * by; }
      const L = Math.hypot(kx - bx, kz - bz) || 1; let ux = (kx - bx) / L, uz = (kz - bz) / L;
      // (B.swing: a load on a wheel-lift is held at that angle to the truck and comes round with it, js/maintenance.js maintLiftFrame)
      if (B.swing) { const off = Math.atan2(sz * ux - sx * uz, sx * ux + sz * uz); if (Math.abs(off) > B.swing) { const g = Math.sign(off) * B.swing, c = Math.cos(g), n = Math.sin(g); ux = sx * c + sz * n; uz = sz * c - sx * n; } }
      const out = { bx: kx - ux * B.Lt, bz: kz - uz * B.Lt, fold: Math.acos(Math.max(-1, Math.min(1, ux * sx + uz * sz))), side: sz * ux < sx * uz ? -1 : 1, room: 2 };
      if (!look) return out;
      for (const a of B.front) { out.room = Math.min(out.room, room(x + sx * a, z + sz * a)); if (!out.room) return out; }
      for (const a of B.back) { out.room = Math.min(out.room, room(kx - ux * a, kz - uz * a)); if (!out.room) return out; }
      return out;
    }
// goal.shunt: backwards too, turning as a lorry driver does in a yard, back and on and back again. The last leg is forward and is the way given back;
// what comes before it is way.before, pose for pose, tractor and trailer (articShunt drives it)
const ARTIC_SHUNT = { times: 2, gear: 14, legs: 7, grids: [[1.5, 32, 2], [1, 48, 3]] };   // times: a unit backwards costs so many; gear: each change of direction; legs: at most
// (B: another tractor and trailer, js/fueldepot.js, js/maintenance.js, fits: its own closer look at a pose; looks: how long it may look)
function* articWayJob(v, A, from, goal, route, room = articRoom(v, from, route), B = articBody(v, from), looks = ARTIC_LOOKS) {
      const R = A.turnR * 1.08, steps = Math.max(2, Math.min(ARTIC_PIECE, Math.round(R * 0.3))), cell = steps / 2, C = ARTIC_CELL, posed = Number.isFinite(goal.h), t0 = performance.now();
      // (how far it is from everywhere to the goal, for a round as wide as the rig)
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const q of [from, goal, ...route]) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
      x0 -= ARTIC_BAND; z0 -= ARTIC_BAND; const W = Math.ceil((x1 + ARTIC_BAND - x0) / C) + 1, H = Math.ceil((z1 + ARTIC_BAND - z0) / C) + 1, D = new Float32Array(W * H).fill(Infinity);
      const at = (x, z) => { const c = Math.round((x - x0) / C), r = Math.round((z - z0) / C); return c < 0 || r < 0 || c >= W || r >= H ? -1 : r * W + c; };
      const heap = () => { const a = []; return { get n() { return a.length; }, put(f, q) { let i = a.length; a.push([f, q]); for (; i;) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }, take() { const top = a[0], e = a.pop(); if (a.length) { a[0] = e; for (let i = 0; ;) { let k = 2 * i + 1; if (k >= a.length) break; if (k + 1 < a.length && a[k + 1][0] < a[k][0]) k++; if (a[i][0] <= a[k][0]) break; [a[k], a[i]] = [a[i], a[k]]; i = k; } } return top[1]; } }; };
      { const Q = heap(), g = at(goal.x, goal.z); D[g] = 0; Q.put(0, g);
        for (let n = 0; Q.n; n++) {
          if (n % 20 === 19) yield;
          const i = Q.take(), c = i % W, r = (i - c) / W, d = D[i];
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            if (!a && !b || c + a < 0 || c + a >= W || r + b < 0 || r + b >= H) continue;
            const j = i + a + b * W, e = d + C * (a && b ? 1.4142 : 1);
            if (e >= D[j] || !room(x0 + (c + a) * C, z0 + (r + b) * C) && Math.hypot(x0 + (c + a) * C - from.x, z0 + (r + b) * C - from.z) > 6 && e > 6) continue;
            D[j] = e; Q.put(e, j);
          }
        } }
      const roads = typeof drvRoads === 'function' && typeof drvCell === 'function' ? drvRoads() : null, onRoad = (x, z) => { const i = drvCell(x, z); return i < 0 || roads[i]; };
      const start = { x: from.x, z: from.z, h: from.h, bx: B.bx, bz: B.bz, fold: articOn(B, room, from.x, from.z, from.h, B.bx, B.bz, false).fold, g: 0, d: 0, k: 0, up: null, pts: [], legs: 0, side: 1, free: false };
      if (goal.shunt) { const s = articOn(B, room, from.x, from.z, from.h, B.bx, B.bz); start.free = s.room > 0; start.side = s.side; }
      // (on along a curve [{ x, z, h }] from q: the trailer's axles and the cost at its end, or null where it does not go)
      const run = (q, pts, back = false) => {
        let { bx, bz } = q, side = 1, cost = 0, fold = q.fold, d = q.d, p = q, least = 2;   // (folded as it stands: it may straighten out from more than it is ever let fold to)
        for (const o of pts) {
          const L = Math.hypot(o.x - p.x, o.z - p.z); d += L; const s = articOn(B, room, o.x, o.z, o.h, bx, bz, d > 6 || start.free, back ? p : null);
          if (!s.room || (s.fold > LL_MAX_ARTIC * 0.9 && s.fold > fold - 1e-4) || (B.fits && d > 6 && !B.fits(o.x, o.z, o.h, s))) return null;
          bx = s.bx; bz = s.bz; fold = s.fold; side = s.side; o.ax = bx; o.az = bz; if (d > 6) least = Math.min(least, s.room); cost += L * (back ? ARTIC_SHUNT.times : 1) * (s.room < 2 ? 1.6 : 1) * (roads && !onRoad(o.x, o.z) ? 1.25 : 1); p = o;
        }
        return { bx, bz, fold, side, cost, d, least };
      };
      const past = []; for (let s = 1; posed && s <= (goal.on || 0); s++) past.push({ x: goal.x + Math.sin(goal.h) * s, z: goal.z + Math.cos(goal.h) * s, h: goal.h });
      let last = null, into = null;   // (last: beside it. into: a way into the pose, but not on from it, or on only by a hair, which the rig as it steers does not keep: taken where there is no better one)
      const done = (q, tail, looks) => {
        const dense = tail.slice(), before = []; let a = q;
        for (; a && !a.back; a = a.up) dense.unshift(...a.pts);
        for (; a; a = a.up) before.unshift(...a.pts.map(p => ({ ...p, back: Boolean(a.back) })));
        const pts = dense.filter((p, i) => i % 8 === 7 || i === dense.length - 1).map(p => ({ ...p }));
        dense.n = pts.length; pts.dense = dense;
        if (before.length) pts.before = [{ x: from.x, z: from.z, h: from.h, ax: B.bx, az: B.bz, back: before[0].back }, ...before];
        if (typeof maintNote === 'function') maintNote('artic-way', { to: [+goal.x.toFixed(1), +goal.z.toFixed(1)], len: dense.length, looks, ms: Math.round(performance.now() - t0) });
        return pts;
      };
      // (`last`: driven right up to, js/vehicles.js articFollowPts; else it turns off 8 u before it)
      const beside = (N, looks) => { const w = done(N.q, [], looks); w[w.length - 1].last = true; return Object.assign(w, { beside: N.left }); };
      // (as good as the same place, facing and fold: roughly first, which finds most ways in a tenth of the steps, then finely. Finely alone, 0.3 u
      // beside made 3,000 steps into 118,000, and a way home there was not found)
      for (const [wide, heads, folds] of goal.shunt ? ARTIC_SHUNT.grids : ARTIC_GRIDS) {
        start.old = false;
        let nigh = null;
        const seen = new Map(), Q = heap(), key = q => `${Math.round(q.x / cell / wide)},${Math.round(q.z / cell / wide)},${Math.round(DUBINS_MOD(q.h) / (2 * Math.PI) * heads) % heads},${Math.round(q.fold * (goal.shunt ? q.side : 1) * folds)}`;
        Q.put(0, start);
        for (let n = 0; Q.n && n < looks; n++) {
          yield;   // (one look is a millisecond and more: by eights a slice of 6 ms was one of 40)
          const q = Q.take();
          if (q.old) continue;
          const left = Math.hypot(goal.x - q.x, goal.z - q.z);
          if (!posed && left < (goal.near || 0)) return done(q, [], n);
          // (nearest it can stand to a place that it can't stand on itself: goal.beside, how far off will do; goal.taken: something stands there, known before)
          if (goal.beside && left < goal.beside && q.up && (!nigh || left < nigh.left - 0.5)) nigh = { q, left, n };
          if (nigh && goal.taken && n > nigh.n + LL_NIGH_LOOKS) return beside(nigh, n);
          // (any heading will do there: round toward it and straight on)
          if (!posed && left < 90 && (n % 4 === 0 || left < 12)) {
            const pts = []; let { x, z, h } = q, L;
            while ((L = Math.hypot(goal.x - x, goal.z - z)) > 0.6 && pts.length < left * 1.6 + 8) { const e = Math.atan2(goal.x - x, goal.z - z) - h, dh = Math.max(-1 / R, Math.min(1 / R, Math.atan2(Math.sin(e), Math.cos(e)))), l = Math.min(1, L); x += Math.sin(h + dh / 2) * l; z += Math.cos(h + dh / 2) * l; h += dh; pts.push({ x, z, h }); }
            if (L <= 0.6 && run(q, pts)) return done(q, pts, n);
          }
          // (near the pose it is to stand in: one curve into it, if all of the rig fits along that)
          // (B.bends: wider curves too, times its own turning circle. A short trailer on a truck's back folds too far on its tightest one)
          if (posed && left < 90 && (n % 6 === 0 || left < 20)) for (const wider of B.bends || ARTIC_BEND) for (const w of dubinsWords(q, goal, R * wider)) {
            if (w.len > left * 2 + R * wider) break;
            const pts = dubinsSample(q, w, R * wider, 1);
            if (!run(q, pts)) continue;
            const on = past.length ? run(q, pts.concat(past)) : { least: 2 }, good = on ? on.least : 0;
            if (good === 2) return done(q, pts, n);
            if (!into || good > into.good) into = { q, pts, n: into ? into.n : n, good };
          }
          if (into && n > into.n + LL_ON_LOOKS) return Object.assign(done(into.q, into.pts, n), { hair: into.good });
          for (const way of goal.shunt ? [1, -1] : [1]) for (const k of [0, 1, -1, 0.5, -0.5]) {
            const pts = [], turned = way < 0 !== Boolean(q.back); let { x, z, h } = q;
            if (turned && q.legs >= ARTIC_SHUNT.legs) continue;
            for (let s = 0; s < steps; s++) { const dh = way * k / R; x += way * Math.sin(h + dh / 2); z += way * Math.cos(h + dh / 2); h += dh; pts.push({ x, z, h }); }
            const i = at(x, z); if (i < 0 || D[i] === Infinity) continue;
            const e = run(q, pts, way < 0); if (!e) continue;
            const p = { x, z, h, bx: e.bx, bz: e.bz, fold: e.fold, side: e.side, back: way < 0, legs: q.legs + (turned ? 1 : 0), d: e.d, k, up: q, pts, g: q.g + e.cost + Math.abs(k) * 0.15 + Math.abs(k - q.k) * 0.3 + (turned ? ARTIC_SHUNT.gear : 0) }, id = key(p), o = seen.get(id);
            if (o && o.g <= p.g) continue;
            if (o) o.old = true;
            seen.set(id, p); Q.put(p.g + ARTIC_EAGER * D[i], p);
          }
        }
        if (nigh && goal.taken) return beside(nigh, 0);
        last = nigh || last;
      }
      if (into) return Object.assign(done(into.q, into.pts, into.n), { hair: into.good });
      if (last) return beside(last, last.n);
      if (typeof maintNote === 'function') maintNote('artic-way-none', { to: [+goal.x.toFixed(1), +goal.z.toFixed(1)], ms: Math.round(performance.now() - t0) });
      // (from = the ground round that place is joined to the goal's; past what was looked over: nobody knows, so yes)
      const joined = p => { for (let a = -9; a <= 9; a += C) for (let b = -9; b <= 9; b += C) { const i = at(p.x + a, p.z + b); if (i < 0 || D[i] < Infinity) return true; } return false; };
      return Object.assign([], { joined });
    }
// Would the rig get along the route planner's way (after `lead`, a curve onto it) as it steers there: toward the next point, no tighter than its circle?
function* articGoesJob(v, A, from, route, lead, room, B = null) {
      const spare = !B; B = B || articBody(v, from);
      let { x, z, h } = from, { bx, bz } = B, d = 0;
      // (the low-loader with the half unit to spare: steered it is not so exact. Counted as going, by a hair, the empty rig turned out of Pass Road beside the
      // bridge into its abutment and stood there across the yard's street for good, the dump truck shut in behind it, BUG-502)
      const step = look => { const s = articOn(B, room, x, z, h, bx, bz, look); bx = s.bx; bz = s.bz; return s.room > (look && spare ? 1 : 0) && (!look || !B.fits || B.fits(x, z, h, s)); };
      for (const p of (lead && lead.dense) || []) { x = p.x; z = p.z; h = p.h; step(false); d++; }
      for (const p of route) for (let n = 0, L; (L = Math.hypot(p.x - x, p.z - z)) > (p === route[route.length - 1] ? 3 : 1.5); n++) {
        if (n % 24 === 23) yield;
        if (n > 400) return false;
        const e = Math.atan2(Math.sin(Math.atan2(p.x - x, p.z - z) - h), Math.cos(Math.atan2(p.x - x, p.z - z) - h));
        if (L < 6 && Math.abs(e) > 1.2 && p !== route[route.length - 1]) break;   // (past it)
        const dh = Math.max(-1 / A.turnR, Math.min(1 / A.turnR, e)); x += Math.sin(h + dh / 2); z += Math.cos(h + dh / 2); h += dh;
        if (!step(++d > 6)) return false;
      }
      return true;
    }
// From where it would let its load down ({ x, z } facing rotY): does it get out again, back to its own place? (true where that is not known)
// How high the rig is with nothing on it, and with machine v on it (its arm down for the road)
function llHighEmpty(ll) { const m = vehicleMeshes[ll.id]; return typeof vsBoxes === 'function' && m && m.isObject3D ? Math.max(1, ...vsBoxes(ll.id, m).out.map(b => b.y1)) : 0; }
function llHighWith(ll, v) {
      const own = llHighEmpty(ll), m = v && vehicleMeshes[v.id];
      if (!own || !m || !m.isObject3D) return own;
      const house = m.userData.house, B = vsBoxes(v.id, m).out;
      return Math.max(own, LL_DECK_Y * LL_U + Math.max(0, ...B.filter(b => !house || b.part === m || b.part === house).map(b => b.y1)));
    }
// A way planned over ground nobody has driven by lately is looked at again, all of it, and planned anew where something stands on it now. Off the route
// planner's grid a square was looked at once, before the gravel plant was built, and counted as clear from then on: the rig was sent home round the plant,
// through its light mast at (190, -47.5) and its fence, seen only once it stood in the blind lane before it, where it stayed (BUG-588)
const LL_LOOKS_AGAIN = 5;
async function articLookAlong(way) {
      if (typeof vsTileJob !== 'function' || typeof vsReady !== 'function' || !vsReady()) return true;
      const done = new Set(); let same = true, t0 = performance.now();
      for (const p of way.dense || way) for (const a of [-4, 4]) for (const b of [-4, 4]) {
        const i = Math.floor((p.x + a) / VS_TILE), j = Math.floor((p.z + b) / VS_TILE), k = vsKey(i, j);
        if (done.has(k)) continue;
        done.add(k);
        const had = vsMap.tiles.get(k), J = vsTileJob(i, j);
        if (J) { let r; do { r = J.steps.next(); if (performance.now() - t0 > 3) { await keloNextFrame(); t0 = performance.now(); } } while (!r.done); vsTilePut(J, r.value); if (vsMap.tiles.get(k) !== had && (r.value || (had && had.cells))) same = false; }
        else if (performance.now() - t0 > 3) { await keloNextFrame(); t0 = performance.now(); }
      }
      return same;
    }
async function articWayLooked(plan, most) {
      for (let n = 0; n < LL_LOOKS_AGAIN; n++) { const way = await articInSlices(plan(), most); if (!way.length || await articLookAlong(way)) return way; }
      return [];
    }
// Loaded where this place has it (q: { spot, face }), does it get on toward dest? (Far off it has the road: then only out of there)
async function llWayOn(ll, q, dest, v) {
      if (!dest || !Number.isFinite(dest.x) || typeof drvCell !== 'function' || !vehicleMeshes[ll.id]) return true;
      const d = Math.hypot(dest.x - q.spot.x, dest.z - q.spot.z), from = { x: q.spot.x, z: q.spot.z, h: q.face + Math.PI / 2, straight: true };
      if (d > 200 || d < 10) return true;
      const room = articRoom(ll, from, [dest], LL_ROUND, llHighWith(ll, v));
      return (await articInSlices(articWayJob(ll, LL_ARTIC, from, { x: dest.x, z: dest.z, near: 25 }, [dest], room, undefined, LL_WAY_LOOKS))).length > 0;
    }
// The route the rig's own drive from pose from to that place looks along (articWholeWay): the planner's by the roads, or straight there
async function llRouteTo(ll, from, to) {
      const way = typeof drvPlanFor === 'function' ? await drvPlanFor({ ...ll, x: from.x, z: from.z, rotY: from.h - Math.PI / 2 }, { x: to.x, z: to.z }, { grid: true }) : null;
      return way && way.length ? way : [to];
    }
async function llWayOut(ll, d, rotY, turns = false) {
      const bay = typeof homeBayFor === 'function' ? homeBayFor(ll) : null;
      if (!bay || typeof drvCell !== 'function') return true;
      const a = bay.rotY || 0, from = { x: d.x, z: d.z, h: rotY + Math.PI / 2, straight: true }, goal = { x: bay.x - Math.cos(a) * LL_RUN_IN, z: bay.z + Math.sin(a) * LL_RUN_IN, h: a + Math.PI / 2 };
      // (however far off: from 420 u the look takes under a second. It was taken for granted from 200, then from 260 u on, for the road there. 269 u off, with
      // LA, the paver was let down before the gravel plant, where the rig can't turn, while its own place had two ways home, BUG-630)
      const route = turns ? await llRouteTo(ll, from, goal) : [goal];
      if (turns) goal.shunt = true;
      return (await articWayLooked(() => articWayJob(ll, LL_ARTIC, from, goal, route, articRoom(ll, from, route, LL_ROUND, llHighEmpty(ll)), undefined, turns ? undefined : LL_WAY_LOOKS), turns ? ARTIC_SEEK.back : undefined)).length > 0;
    }
// Before a drive of the rig (js/vehicles.js): the whole way planned here where the ways it had do not take all of it there; null: they do, or there is none
// How far back along these poses [{ x, z, h, ax, az, d }] its trailer has room: what it has driven over was free then, and may not be now. (It backed
// into the excavator it had just let down there)
function articBackClear(v, W) {
      if (W.length < 2) return 0;
      const l = W[W.length - 1], B = articBody(v, W[0]), room = articRoom(v, W[0], [{ x: l.x, z: l.z }]), n = B.back.length;
      const shut = q => { const kx = q.x + Math.sin(q.h) * B.kp, kz = q.z + Math.cos(q.h) * B.kp, L = Math.hypot(kx - q.ax, kz - q.az) || 1, ux = (kx - q.ax) / L, uz = (kz - q.az) / L; return B.back.map(a => !room(kx - ux * a, kz - uz * a)); };
      const at0 = shut(W[0]);
      for (let i = 1; i < W.length; i++) { const s = shut(W[i]); if (s[n - 1] || s.some((q, k) => q && !at0[k])) return W[i - 1].d; }
      return l.d;
    }
// The poses straight back, tractor and trailer in line
function articBackLine(v, far) {
      const u = vehicleMeshes[v.id].userData, fx = Math.sin(state.botRotY), fz = Math.cos(state.botRotY), out = [];
      for (let d = 0; u.llAxle && d <= far; d += 0.5) out.push({ x: state.botPos.x - fx * d, z: state.botPos.z - fz * d, h: state.botRotY, ax: u.llAxle.x - fx * d, az: u.llAxle.z - fz * d, d });
      return out;
    }
// Back out along its own tracks (js/driving.js drvArticTrail) by so many units; with none of those left, straight back. False: it did not get there
const ARTIC_TURN = { far: 160, step: 4, off: 10 };   // units
// Straight on back from pose e of its way back, where the trailer stands in line behind it
function articBackOn(e, far) {
      const fx = Math.sin(e.h), fz = Math.cos(e.h), kx = e.x + fx * LL_KINGPIN * LL_U - e.ax, kz = e.z + fz * LL_KINGPIN * LL_U - e.az, out = [];
      if (Math.abs(Math.atan2(kx * fz - kz * fx, kx * fx + kz * fz)) < 0.12) for (let d = 0.5; d < far + 0.5; d += 0.5) out.push({ x: e.x - fx * d, z: e.z - fz * d, h: e.h, ax: e.ax - fx * d, az: e.az - fz * d, d: e.d + d });
      return out;
    }
// Its ways back: along its tracks; and straight on from any of the first places on them where it stands in line (they bend off to where the bulldozer it
// brought stands now, and straight back there was room)
function articWaysBack(v) {
      const T = articTracks(v, ARTIC_TURN.far), own = T.length > 1 && T[T.length - 1].d >= 2;
      if (!own) return Math.abs(vehicleMeshes[v.id].userData.llArtic || 0) > 0.12 ? [] : [articBackLine(v, ARTIC_BACK)];
      const out = [T];
      for (let i = 0; i < T.length && T[i].d <= ARTIC_BACK; i += Math.max(1, T.findIndex(q => q.d >= T[i].d + ARTIC_TURN.off) - i)) { const on = articBackOn(T[i], ARTIC_BACK); if (on.length) out.push(Object.assign(T.slice(0, i + 1).concat(on), { from: T[i].d })); if (!T.some(q => q.d >= T[i].d + ARTIC_TURN.off)) break; }
      return out;
    }
function articTracks(v, far) {
      const T = drvState.articTrail && drvState.articTrail.id === v.id ? drvState.articTrail : [], u = vehicleMeshes[v.id].userData, last = T[T.length - 1], B = state.botPos, W = [];
      if (last && u.llAxle && Math.hypot(last.x - B.x, last.z - B.z) < 1) {
        W.push({ x: B.x, z: B.z, h: state.botRotY, ax: u.llAxle.x, az: u.llAxle.z, d: 0 });
        for (let i = T.length - 1; i >= 0 && W[W.length - 1].d < far; i--) { const l = W[W.length - 1], q = T[i], d = Math.hypot(q.x - l.x, q.z - l.z); if (d > 0.05) W.push({ ...q, d: l.d + d }); }
        // (and straight on back from where they begin: the first metres on from a stop are all the tracks it has)
        W.push(...articBackOn(W[W.length - 1], Math.min(ARTIC_BACK, far - W[W.length - 1].d)));
      }
      return W;
    }
async function articBackOut(v, far, speed = 1.3, way = null) {
      const T = drvState.articTrail && drvState.articTrail.id === v.id ? drvState.articTrail : [], u = vehicleMeshes[v.id].userData, B = state.botPos, W = way || articTracks(v, far);
      const clear = articBackClear(v, W), len = clear;
      if (typeof maintNote === 'function') maintNote('artic-back-out', { by: +(len || far).toFixed(1), tracks: W.length, straight: Boolean(way && way.from >= 0) });
      if (len < 2 && W.length && W[W.length - 1].d >= 2) return false;   // (something stands behind it now)
      if (len < 2) { const line = articBackLine(v, far); if (line.length && articBackClear(v, line) < far - 1) return false; const fx = Math.sin(state.botRotY), fz = Math.cos(state.botRotY); return tripReverse(v, { x: B.x - fx * far, z: B.z - fz * far }, speed); }
      const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      const at = share => {
        const d = share * len; let i = 1; while (i < W.length - 1 && W[i].d < d) i++;
        const a = W[i - 1], b = W[i], k = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d)));
        return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: a.h + wrap(b.h - a.h) * k, axle: { x: a.ax + (b.ax - a.ax) * k, z: a.az + (b.az - a.az) * k } };
      };
      try { return await tripReverse(v, null, speed, [], { ms: len / speed * 1000, at, each: q => { u.llBack = q.axle; } }); }
      finally { delete u.llBack; T.length = Math.max(0, T.length - W.filter(q => q.d <= len).length); }
    }
// Turning round where there is no loop to drive (BUG-753): the poses before the last leg on (way.before, articWayJob goal.shunt), one leg at a time, back
// or on, slow at both ends of each, tractor and trailer where the plan has them. False: something stood in the way for good
const ARTIC_SHUNT_SPEED = 1.3, ARTIC_SHUNT_EASE = 1500;   // units a second; ms
async function articShunt(v, before) {
      const u = vehicleMeshes[v.id].userData, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), T = drvState.articTrail && drvState.articTrail.id === v.id ? drvState.articTrail : [], legs = [];
      for (let i = 1; i < before.length; i++) { const b = before[i]; let l = legs[legs.length - 1]; if (!l || l.back !== b.back) legs.push(l = Object.assign([{ ...before[i - 1], d: 0 }], { back: b.back })); const a = l[l.length - 1]; l.push({ ...b, d: a.d + Math.hypot(b.x - a.x, b.z - a.z) }); }
      if (typeof maintNote === 'function') maintNote('artic-shunt', { legs: legs.map(l => Math.round(l[l.length - 1].d) * (l.back ? -1 : 1)) });
      T.length = 0;
      try {
        for (const W of legs) {
          const len = W[W.length - 1].d, ms = len / ARTIC_SHUNT_SPEED * 1000 + ARTIC_SHUNT_EASE, e = Math.min(0.5, ARTIC_SHUNT_EASE / ms), top = 1 / (1 - e);
          const at = share => {
            const d = len * (share < e ? top * share * share / (2 * e) : share > 1 - e ? 1 - top * (1 - share) * (1 - share) / (2 * e) : top * (share - e / 2)); let i = 1; while (i < W.length - 1 && W[i].d < d) i++;
            const a = W[i - 1], b = W[i], k = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1)));
            return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: a.h + wrap(b.h - a.h) * k, axle: { x: a.ax + (b.ax - a.ax) * k, z: a.az + (b.az - a.az) * k } };
          };
          if (state.riding !== v.id || !(await tripReverse(v, null, ARTIC_SHUNT_SPEED, [], { ms, at, each: q => { u.llBack = q.axle; } }))) return false;
        }
        return true;
      } finally { delete u.llBack; }
    }
// How long he looks for a way back out before he looks for one to turn on, how long from one place, and how long in all for one place to go to while nothing has
// moved (`none`: then he may look again): he sat in it for a quarter of an hour, and his card said "Parking the low-loader"
const ARTIC_NIGH = { from: 70, near: [45, 70], least: 20 };   // units: so far off and more it goes near the place first; how near; and at least so far on the way
const ARTIC_SEEK = { ahead: 45000, back: 20000, turn: 100000, all: 60000, sum: 120000, none: 300000 };   // ms
let articSought = null;
function articSoughtFor(v, goal) {
      const key = [v.id, ...[goal.x, goal.z, goal.h || 0].map(q => Math.round(q * 4)), typeof obstacleSignature === 'function' ? obstacleSignature() : '', (state.vehicles || []).map(q => (q.id === v.id ? '' : `${Math.round(q.x)},${Math.round(q.z)}`)).join('|')].join(), now = performance.now();
      if (!articSought || articSought.key !== key || now - articSought.at > ARTIC_SEEK.none) articSought = { key, at: now, ms: 0, from: new Set() };
      return articSought;
    }
// Past the planner's grid, to a place farther than one curve is planned: by a point of a road out there (the Quarry Haul Road), curve upon curve, both
// looked at. Sent straight over the slopes at it instead, the loaded rig with LA stuck at (-100, -128) and the quarry's shift was given up
const ARTIC_OVER = { near: 25, tries: 6 };
// (ons: the second curves already looked for, by point: they hang on the point alone, not on where the rig sets off from. easy: none that just fits)
async function articOver(v, A, from, goal, ons = new Map(), easy = false) {
      const mids = [];
      for (const r of (typeof SITE !== 'undefined' && SITE.roads) || []) for (let i = 0; i < r.pts.length; i++) {
        const [x, z] = r.pts[i], a = Math.hypot(x - from.x, z - from.z), b = Math.hypot(goal.x - x, goal.z - z), p = r.pts[Math.max(0, i - 1)], q = r.pts[Math.min(r.pts.length - 1, i + 1)];
        if (!pathOffGrid({ x, z }) || a > ARTIC_NEAR || b > ARTIC_NEAR || a < ARTIC_OVER.near || b < ARTIC_OVER.near) continue;
        const h = Math.atan2(q[0] - p[0], q[1] - p[1]), way = Math.cos(h - Math.atan2(goal.x - from.x, goal.z - from.z)) < 0 ? h + Math.PI : h;
        mids.push({ x, z, h: way, d: a + b });
      }
      mids.sort((p, q) => p.d - q.d);
      let just = null;
      for (const m of mids.slice(0, ARTIC_OVER.tries)) {
        const k = [m.x, m.z, m.h].join(), had = ons.get(k); if (had && (!had.length || (easy && had.tight))) continue;
        const one = await articRouteSlow(v, A, from, m); if (!one.length || (easy && one.tight)) continue;
        const two = had || await articRouteSlow(v, A, m, goal); ons.set(k, two); if (!two.length || (easy && two.tight)) continue;
        const way = one.concat(two);
        // (joined, the curve it steers along goes with it: without it it aimed from point to point and stuck at (-64,-122), the quarry shift with LA never ended, BUG-586)
        if (one.dense && two.dense) { way.dense = one.dense.concat(two.dense); way.dense.n = one.length + two.dense.n; }
        if (!one.tight && !two.tight) { maintNote('artic-over', { by: [Math.round(m.x), Math.round(m.z)] }); return way; }
        just = just || way;
      }
      return just || [];
    }
// (whole: the ways by the roads are not asked, it has just been held on one)
// on: units it drives straight on past the pose (a run-in's via)
// (a long look: the card says he is at it, not that he drives)
const ARTIC_THINKS = { after: 4000, card: 'Working out a way for the low-loader' };
async function articWholeWay(v, ...a) {
      const title = state.moodTitle, t = setTimeout(() => { if (state.riding === v.id && state.moodTitle === title) state.moodTitle = ARTIC_THINKS.card; }, ARTIC_THINKS.after);
      try { return await articWholeWayRun(v, ...a); } finally { clearTimeout(t); if (state.moodTitle === ARTIC_THINKS.card) state.moodTitle = title; }
    }
async function articWholeWayRun(v, A, to, rotY, whole = false, on = 0) {
      const from = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, posed = Number.isFinite(rotY), goal = { x: to.x, z: to.z }, D = Math.hypot(to.x - from.x, to.z - from.z);
      if (D < 6) return null;
      if (posed) { goal.h = rotY + Math.PI / 2; goal.on = on; const r = await articRouteSlow(v, A, from, goal, { extra: drvState.articSolo === v.id && drvState.articMet || [] }); if (r.length && !r.tight) return r; }
      const out0 = typeof pathOffGrid === 'function' && pathOffGrid(goal);
      const ons = new Map(), over = posed && out0 && D > ARTIC_NEAR;
      if (over) { const r = await articOver(v, A, from, goal, ons); if (r.length) return r; }
      const partial0 = currentPathPartial; let route, ok = false;
      if (typeof drvState !== 'undefined') drvState.noLeadIn = true;
      try { route = findPath({ x: from.x, z: from.z }, { x: to.x, z: to.z }); ok = !currentPathPartial; } finally { if (typeof drvState !== 'undefined') drvState.noLeadIn = false; currentPathPartial = partial0; currentPathKey = ''; }
      // (the planner gets only part of the way there: the rig's own search has the last word, and the way back out below)
      if (!route || !route.length) return null;
      if (!ok) route = [goal];
      const room0 = () => articRoom(v, from, route), room = room0();
      // (sent to a place a wall's breadth from the Workshop no way of its could end there: a minute's search, and again from every few units further back, the rig
      // standing at home all the while. As near to it as it can stand then: there, as for every other machine, js/vehicles.js vehicleDestination, BUG-751)
      if (!posed) { goal.beside = LL_BESIDE; goal.taken = !room(goal.x, goal.z); }
      const lead = !ok ? [] : await articLeadInSlow(v, A, from, route, v.llExt > 0 ? 0 : undefined);
      if (ok && !whole && !(lead.tight) && await articInSlices(articGoesJob(v, A, from, lead.length ? lead.rest : route, lead, room))) return null;
      const far = posed && D > ARTIC_NIGH.from;
      // (what comes before a way's last leg on: back, on and back again. False: it did not get there)
      const turnRound = async w => {
        if (!w.before) return true;
        const said = state.moodTitle; state.moodTitle = 'Turning the low-loader round'; state.speechBubble = 'There is no way on ahead. Back, forward and back again: I\'ll turn the rig round.';
        try { return state.riding === v.id && (await articShunt(v, w.before)); } finally { if (state.moodTitle === 'Turning the low-loader round') state.moodTitle = said; }
      };
      let way = await articWayLooked(() => articWayJob(v, A, from, goal, route, room0()), far ? ARTIC_SEEK.ahead : undefined);
      if (way.length) return way;
      // (into its pose only back and on, and that far off: first to near it, if it can turn in from there. Searched from here such a turn is not found.
      // turns: it has to turn round to get near it at all, looked at only where backing out finds nothing)
      const nigh = async turns => {
        for (const near of ARTIC_NIGH.near) {
          if (near > D - ARTIC_NIGH.least) break;
          const to = await articWayLooked(() => articWayJob(v, A, from, { x: goal.x, z: goal.z, near, shunt: turns }, route, room0()), ARTIC_SEEK.back), e = to.dense && to.dense[to.dense.length - 1];
          if (!e || !Number.isFinite(e.ax)) continue;
          const in_ = await articInSlices(articWayJob(v, A, e, { ...goal, shunt: true }, [goal], articRoom(v, e, [goal]), Object.assign(articBody(v, { ...e, straight: true }), { bx: e.ax, bz: e.az })), ARTIC_SEEK.back);
          if (in_.length) { if (typeof maintNote === 'function') maintNote('artic-nigh', { near, at: [Math.round(e.x), Math.round(e.z)], legs: in_.before ? 'turns' : 'ahead' }); return Object.assign(to, { gate: true }); }
        }
        return null;
      };
      const cutOff = way.joined && !way.joined(from);
      if (far && !cutOff) {
        const on = await nigh(false); if (on) return on;
        if (way.cut) { way = await articWayLooked(() => articWayJob(v, A, from, goal, route, room0())); if (way.length) return way; }
      }
      // (a place past the planner's grid that nothing here reaches: then the whole way to where the route leaves the grid, `gate`, and on from there as
      // before. Point by point along the route the loaded rig came south on Pass Road, turned too late into the yard road and stood nose on to
      // the parked grader: the haul to the quarry, BUG-547)
      if (typeof pathOffGrid === 'function' && pathOffGrid(goal)) {
        const g = route.filter(q => !pathOffGrid(q)).pop();
        const out = g && Math.hypot(g.x - from.x, g.z - from.z) > ARTIC_GATE * 2 ? await articInSlices(articWayJob(v, A, from, { x: g.x, z: g.z, near: ARTIC_GATE }, route, room)) : [];
        if (out.length) return Object.assign(out, { gate: true });
      }
      // (no way on ahead: back first, along the tracks it came in on, or straight back where it has none, its trailer in line behind it, to the
      // first place it finds one from. Facing the lane north of the Workshop, which is shut to it at the far end, it had no other; nor in the blind lane
      // between the gravel plant and the water, 54 u from where it can turn, BUG-588)
      if (!vehicleMeshes[v.id] || typeof tripReverse !== 'function') return null;
      const back = articWaysBack(v).map(W => ({ W, free: articBackClear(v, W), d: Math.max(ARTIC_TURN.step, (W.from || 0) + (W.from >= 0 ? ARTIC_TURN.step : 0)) })), room1 = room0();
      const N = articSoughtFor(v, goal), here = [from.x, from.z, from.h].map(q => Math.round(q * 4)).join() + (drvState.articMet || []).length, title = state.moodTitle, t0 = performance.now(), sought = () => { N.ms += performance.now() - t0; };
      if (N.from.has(here) || N.ms > ARTIC_SEEK.sum) return null;
      state.moodTitle = 'Looking for a way to turn the low-loader';
      try {
        // (past the planner's grid: from the first place on its way back that it gets on to a road's point from, curve upon curve. It is looked at in a moment. Only
        // after all the searches below had failed twice, 72 s each on open grass with the excavator on, did it back out far enough and find that way, BUG-786)
        if (over) for (const b of back) for (let d = ARTIC_TURN.step * 2; d < b.free - 1 && d <= ARTIC_BACK && performance.now() - t0 < ARTIC_SEEK.back; d += ARTIC_TURN.step * 2) {
          const p = b.W.find(q => q.d >= d); if (!p) break;
          if (articOn(articBody(v, { ...p, straight: true }), room1, p.x, p.z, p.h, p.ax, p.az, false).fold > 0.12) continue;
          const on = await articOver(v, A, p, goal, ons, true);
          if (!on.length || !(await articLookAlong(on))) continue;
          if (typeof maintNote === 'function') maintNote('artic-back', { by: Math.round(p.d), over: true });
          const cut = b.W.filter(q => q.d <= p.d); cut.from = b.W.from; sought(); state.moodTitle = 'Turning the low-loader round';
          return state.riding === v.id && (await articBackOut(v, p.d, 1.3, cut.length > 1 ? cut : null)) ? on : null;
        }
        // (the least way back first, whichever that is; then turning round, back and on; then further back)
        for (let turned = false; ;) {
          const b = performance.now() - t0 < ARTIC_SEEK.all && back.filter(q => q.d - ARTIC_TURN.step < q.free - 1).sort((p, q) => p.d - q.d)[0];
          if (!turned && (!b || performance.now() - t0 > ARTIC_SEEK.back) && !(way.joined && !way.joined(from))) {
            turned = true;
            const on = (far && await nigh(true)) || await articWayLooked(() => articWayJob(v, A, from, { ...goal, shunt: true }, route, room1), ARTIC_SEEK.turn);
            if (on.length) { sought(); return (await turnRound(on)) ? on : null; }
          }
          if (!b) { sought(); N.from.add(here); return null; }
          const p = b.W.find(q => q.d >= Math.min(b.d, b.free)) || b.W[b.W.length - 1], B = Object.assign(articBody(v, { ...p, straight: true }), { bx: p.ax, bz: p.az });
          b.d += ARTIC_TURN.step;
          // (what shuts the way shuts it from there too: each such look took four seconds, and with the road shut there were thirty before he waited, BUG-657)
          if (way.joined && !way.joined(p)) continue;
          const on = await articInSlices(articWayJob(v, A, p, goal, route, room1, B), ARTIC_SEEK.back);
          if (!on.length || !(await articLookAlong(on))) continue;
          if (typeof maintNote === 'function') maintNote('artic-back', { by: Math.round(p.d), straight: b.W.from >= 0 });
          const cut = b.W.filter(q => q.d <= p.d); cut.from = b.W.from; sought();
          return state.riding === v.id && (await articBackOut(v, p.d, 1.3, cut.length > 1 ? cut : null)) ? on : null;
        }
      } finally { if (/^(Looking for a way to turn|Turning) the low-loader/.test(state.moodTitle)) state.moodTitle = title; }
    }

if (typeof VEHICLE_TYPES !== 'undefined' && !VEHICLE_TYPES.some(t => t.kind === 'lowloader')) {
  VEHICLE_TYPES.unshift({ kind: 'lowloader', re: LOWLOADER_RE, mode: 'land', speed: 1.5, scale: 1, seatY: 1.3, articulated: LL_ARTIC });
}
if (typeof GEAR_KNOWHOW !== 'undefined' && !GEAR_KNOWHOW.some(r => r.key === 'lowloader')) {
  GEAR_KNOWHOW.unshift({ key: 'lowloader', re: LOWLOADER_RE, label: 'a low-loader', wiki: 'Lowboy (trailer)', fuel: 'diesel',
    how: 'Swing wide: the trailer cuts inside the tractor on every corner. Ramps down on firm level ground, the machine up slowly and centred, four chains with binders, ramps up, then gentle on the brakes.' });
}
if (typeof SKILL_WORDS !== 'undefined') SKILL_WORDS.unshift({ kind: 'lowloader', re: LOWLOADER_RE, verb: 'driving', noun: 'low-loader' });
// (the trailer and its telescope from Blender, assets/models/vehicles/lowloader.glb; the tractor stays drawn)
if (typeof vglbWrapBuilder === 'function') lowloaderModel = vglbWrapBuilder(lowloaderModel, () => 'lowloader.glb');
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift([/heavy-haul tractor unit|\blow-?loader:/, () => lowloaderModel()]);
if (typeof DRV_WIDTH_M !== 'undefined') DRV_WIDTH_M.lowloader = 2.6;
if (typeof PARK_HEAVY !== 'undefined') PARK_HEAVY.add('lowloader');
if (typeof PARK_KIND_LEN !== 'undefined') PARK_KIND_LEN.lowloader = 24.6;   // (15.4 m)
if (typeof CAB_SPECS !== 'undefined' && !CAB_SPECS.lowloader) CAB_SPECS.lowloader = { steer: 'wheel', ctrls: ['gear'], dials: ['speed', 'rpm'], screen: 'basic', pedals: true };
if (typeof FUEL_RATE_KIND !== 'undefined') FUEL_RATE_KIND.lowloader = 0.1;   // (twin saddle tanks, like the wrecker)

// --- Every frame: the trailer follows the kingpin, the load rides on the deck --------------------------
const llV = typeof THREE !== 'undefined' ? new THREE.Vector3() : null, llW = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
const llAnim = {};   // per rig id: a load or unload in progress (the machine's pose comes from it, not the deck)
// Hauled the way a machine really goes on a lowboy: an excavator's boom lowered and the stick tucked under,
// the bucket curled and resting on the deck (measured on the KX308: nothing past the deck front or rear,
// bucket 0.03 m above the deck, 3.99 m to the top; at its work pose the boom stood 0.57 m past the deck front
// over the gooseneck, the bucket 1.42 m up). Set while it rides on the deck, its own pose back once it is off.
// (measured again on the Blender model 2026-12-22: at -0.3 / -2.8 / 0.8 the bucket hung 1.03 u under its tracks, so the
// whole machine rode that much over the deck; now it just clears the deck, 2.70 m to the top of the machine)
const LL_HAUL_POSE = { excavator: { boom: -0.1, stick: -2.8, bucket: -0.4 } };
const llHaulSaved = {};   // machine id -> its pose before the haul pose
const llLive = new Set();   // machines going up or down the ramps in this session (not saved)
// After a reload: a machine whose loading or unloading was cut off part way (marked in the save, not going on
// now) is put back where it stood before the loading, or at the foot of the ramps after the unloading, so it
// never sits on the ground under the trailer; the job is tried again from there
let llResumed = false;
function llResumeLoads() {
      if (!Array.isArray(state.vehicles) || typeof vehicleMeshes === 'undefined') return;
      llResumed = true;
      for (const v of state.vehicles) {
        const b = llRec(v);
        if (!b || llLive.has(v.id)) continue;
        const rig = state.vehicles.find(r => r.kind === 'lowloader' && r.load === v.id);
        let at = null;
        if (b.loadingOnto && !rig && b.loadFrom) at = b.loadFrom;
        else if (b.onLowloader && !rig && b.unloadTo) at = b.unloadTo;
        else if (b.onLowloader && !rig) delete b.onLowloader;
        if (at) {
          Object.assign(v, { x: at.x, z: at.z, rotY: at.rotY });
          const m = vehicleMeshes[v.id];
          if (m) { m.position.x = at.x; m.position.z = at.z; m.position.y = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(at.x, at.z) : m.position.y; m.rotation.y = at.rotY; }
          if (b.onLowloader) delete b.onLowloader;
          if (typeof maintNote === 'function') maintNote('lowloader-resume', { id: v.id, at: [+at.x.toFixed(1), +at.z.toFixed(1)] });
        }
        delete b.loadingOnto; delete b.loadFrom; delete b.unloadTo;
      }
    }
function llHaulPose(cargo, cm, on) {
      const u = cm && cm.userData, P = cargo && LL_HAUL_POSE[cargo.kind];
      if (!u || !P) return;
      // (its measured body changes with the pose: measured again for the new one, js/machinepark.js parkBody)
      if (typeof parkBodies !== 'undefined' && ((on && !llHaulSaved[cargo.id]) || (!on && llHaulSaved[cargo.id]))) delete parkBodies[cargo.id];
      if (on && !llHaulSaved[cargo.id]) {
        llHaulSaved[cargo.id] = { boom: u.boom && u.boom.rotation.z, stick: u.stick && u.stick.rotation.z, bucket: u.bucket && u.bucket.rotation.z };
        if (u.boom) u.boom.rotation.z = P.boom; if (u.stick) u.stick.rotation.z = P.stick; if (u.bucket) u.bucket.rotation.z = P.bucket;
      } else if (!on && llHaulSaved[cargo.id]) {
        const S = llHaulSaved[cargo.id];
        if (u.boom && S.boom !== undefined) u.boom.rotation.z = S.boom;
        if (u.stick && S.stick !== undefined) u.stick.rotation.z = S.stick;
        if (u.bucket && S.bucket !== undefined) u.bucket.rotation.z = S.bucket;
        delete llHaulSaved[cargo.id];
      }
    }
// The trailer rides on its kingpin and its own axles, so its slope is its own: how far it is turned up or down at the kingpin, in the tractor's frame.
// (It lay in one plane with the tractor: a degree of the tractor's slope put its tail 17 u behind 0.3 u into the ground, and into the deck of the
// quarry's weighbridge, BUG-558.) It takes a kerb with its wheels as it rolls on, not in one frame. The slope in the world stays in u.llPitch
const LL_TRAIL_CLIMB = 0.5;   // units up or down for each unit rolled
function llTrailerPitch(m, rel, Lt, moved) {
      const u = m.userData, p = m.rotation.z || 0, ky = m.position.y + Math.sin(p) * LL_KINGPIN * HV_U;
      const want = ky - wheelFloorAt(u.llAxle.x, u.llAxle.z), was = u.llRise;
      const step = Number.isFinite(was) && moved < 5 ? Math.max(0.02, moved * LL_TRAIL_CLIMB) : Infinity;
      u.llRise = Number.isFinite(was) ? was + Math.max(-step, Math.min(step, want - was)) : want;
      const s = Math.max(-0.35, Math.min(0.35, u.llRise / Lt)), A = Math.sin(p) * Math.cos(rel), B = Math.cos(p);
      u.llPitch = Math.asin(s);
      return Math.asin(Math.max(-1, Math.min(1, s / Math.hypot(A, B)))) - Math.atan2(A, B);
    }
function lowloaderFrame() {
      if (typeof state === 'undefined' || !Array.isArray(state.vehicles)) return;
      if (!llResumed) llResumeLoads();
      // (a machine that came off the deck, and down the ramps, gets its own pose back)
      for (const id in llHaulSaved) {
        if (llLive.has(id) || state.vehicles.some(r => r.kind === 'lowloader' && r.load === id)) continue;
        const c = state.vehicles.find(x => x.id === id);
        if (c && vehicleMeshes[id]) llHaulPose(c, vehicleMeshes[id], false); else delete llHaulSaved[id];
      }
      for (const ll of state.vehicles) {
        if (ll.kind !== 'lowloader') continue;
        const m = vehicleMeshes[ll.id], u = m && m.userData;
        if (!u || !u.trailer) continue;
        // the trailer's axles are pulled toward the kingpin (only while the tractor moves)
        const a = m.rotation.y, kx = m.position.x + Math.cos(a) * LL_KINGPIN * HV_U, kz = m.position.z - Math.sin(a) * LL_KINGPIN * HV_U;
        const Lt = (LL_KINGPIN - llTrackX(ll)) * HV_U;
        // the telescope's stages where the extension has them
        if (u.deck_ext1 && u.deck_ext2) { const [a1, a2] = llExtSlides(llExt(ll)); u.deck_ext1.position.x = (LL_EXT_SPLIT - LL_KINGPIN - a1) * HV_U; u.deck_ext2.position.x = -a2 * HV_U; }
        if (!u.llAxle) {
          const t = a + (Number(ll.trailerYaw) || 0);
          u.llAxle = { x: kx - Math.cos(t) * Lt, z: kz + Math.sin(t) * Lt };
        }
        // (backing out along its own tracks: the axles go back where they came from)
        if (u.llBack) { u.llAxle.x = u.llBack.x; u.llAxle.z = u.llBack.z; u.llLastK = null; }
        let dx = kx - u.llAxle.x, dz = kz - u.llAxle.z;
        const d = Math.hypot(dx, dz) || 1;
        dx /= d; dz /= d;
        let rel = Math.atan2(-dz, dx) - a;
        rel = Math.atan2(Math.sin(rel), Math.cos(rel));
        // Backing up, a semi-trailer's angle grows unless the driver counter-steers; he does (a short straight
        // reverse, js/lowloader.js lowloaderRecover), which brings it back in line over about a trailer length
        // of travel (the tractor's small steering corrections are not drawn). Pushing the trailer back alone grows the
        // fold by about exp(-back / Lt), so the counter-steer takes twice that off: the net decay is exp(back / Lt)
        if (u.llLastK) {
          const mvx = kx - u.llLastK.x, mvz = kz - u.llLastK.z, back = mvx * Math.cos(a) - mvz * Math.sin(a);
          if (back < -1e-4 && back > -5) {
            rel *= Math.exp(2 * back / Lt);
            const tt = a + rel;
            u.llAxle.x = kx - Math.cos(tt) * Lt; u.llAxle.z = kz + Math.sin(tt) * Lt;
          }
        } else u.llLastK = { x: kx, z: kz };
        const moved = Math.hypot(kx - u.llLastK.x, kz - u.llLastK.z);
        u.llLastK.x = kx; u.llLastK.z = kz;
        if (Math.abs(rel) > LL_MAX_ARTIC) rel = Math.sign(rel) * LL_MAX_ARTIC;
        const t = a + rel;
        u.llAxle.x = kx - Math.cos(t) * Lt; u.llAxle.z = kz + Math.sin(t) * Lt;
        u.trailer.rotation.y = rel;
        u.trailer.rotation.z = typeof wheelFloorAt === 'function' ? llTrailerPitch(m, rel, Lt, moved) : 0;
        u.llArtic = rel;
        ll.trailerYaw = Math.round(rel * 1000) / 1000;
        if (typeof llAnim[ll.id] === 'function') llAnim[ll.id]();
        // the load on the deck (not while it goes up or down the ramps)
        const cargo = ll.load ? state.vehicles.find(v => v.id === ll.load) : null, cm = cargo && vehicleMeshes[cargo.id];
        if (cm && !llAnim[ll.id]) llHaulPose(cargo, cm, true);
        { const tied = Boolean(llRec(cargo) && llRec(cargo).tied); if (u.chains && u.chains.visible !== tied) u.chains.visible = tied; }
        if (cm && !llAnim[ll.id]) {
          u.trailer.updateMatrixWorld(true);
          const spot = lowloaderDeckSpot(cargo, cm, ll);
          llV.set(spot.x, spot.y, 0);
          u.trailer.localToWorld(llV);
          cm.position.copy(llV);
          // (leaning as the deck does)
          const turned = Boolean(llRec(cargo) && llRec(cargo).loadedBack);
          cm.rotation.set(0, m.rotation.y + rel + (turned ? Math.PI : 0), (u.llPitch || 0) * (turned ? -1 : 1));
          cargo.x = Math.round(cm.position.x * 100) / 100; cargo.z = Math.round(cm.position.z * 100) / 100; cargo.rotY = cm.rotation.y;
        }
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(lowloaderFrame);
// (and on the ramps or the deck already before he is posed in its cab: js/kelo-cab.js calls this between the two. Put there
// only after it, he sat as high as if the machine were on the ground, his hands up to 78 cm short of its levers, BUG-143)
function llPutLoads() { for (const id in llAnim) if (typeof llAnim[id] === 'function') llAnim[id](); }
if (typeof updateVehicles === 'function') {
  const llBaseUpdate = updateVehicles;
  updateVehicles = function (t) {
      const r = llBaseUpdate(t);
      llPutLoads();
      return r;
    };
}
// Where a machine stands on the deck, in the trailer's own units: its middle over the middle of the well, its
// tracks on the deck
function lowloaderDeckSpot(cargo, cm, ll) {
      if (!ll && typeof state !== 'undefined') ll = (state.vehicles || []).find(r => r.kind === 'lowloader' && (r.load === cargo.id || (llRec(cargo) && llRec(cargo).loadingOnto === r.id)));
      const vb = typeof parkBody === 'function' ? parkBody(cargo, cm) : { cx: 0 };
      const box = typeof tripCargoBox === 'function' ? tripCargoBox(cargo) : { bottom: 0 };
      const back = llRec(cargo) && llRec(cargo).loadedBack;
      const mid = ((LL_DECK_FRONT + llDeckRear(ll)) / 2 - LL_KINGPIN) * HV_U;
      return { x: mid + (back ? vb.cx : -vb.cx), y: LL_DECK_Y * HV_U - box.bottom };
    }
// (a machine on the deck is not a parked obstacle, and not one for the rig carrying it)
if (typeof drvOtherVehicles === 'function') {
  const llBaseOthers = drvOtherVehicles;
  drvOtherVehicles = function (me) {
      const list = llBaseOthers(me), on = new Set(state.vehicles.filter(v => v.kind === 'lowloader' && v.load).map(v => v.load));
      return on.size ? list.filter(b => !on.has(b.v ? b.v.id : b.id)) : list;
    };
}

// --- The recovery -------------------------------------------------------------------------------------
// A rig ready to go (not broken down); for a given machine, one that is empty or already carries that machine
// (a loaded rig delivers its load before it fetches another)
function lowloaderFor(cargo) {
      const rigs = (state.vehicles || []).filter(v => v.kind === 'lowloader' && !v.broken);
      if (!cargo) return rigs[0] || null;
      return rigs.find(r => !r.load || r.load === cargo.id) || null;
    }
// He asks for one (once: the request stays in the inbox until it comes)
function lowloaderAsk(v) {
      if (lowloaderFor() || typeof addItemRequest !== 'function') return false;
      if ((state.requestsToUser || []).some(r => !r.fulfilled && r.requestedGear === LOWLOADER_ASK)) return true;
      const plain = typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
      addItemRequest(LOWLOADER_ASK, 'tool', `My ${plain} runs on tracks and has broken down away from the shop. It can't be towed: it has to go on a low-loader, up the ramps, chained down and driven in.`, 'Maintenance');
      return (state.requestsToUser || []).some(r => !r.fulfilled && r.requestedGear === LOWLOADER_ASK);
    }
// The ramps (or the winch cable) move over `ms`; resolves when done
function lowloaderRampsTo(ll, to, ms) {
      const u = vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData;
      if (!u || !u.ramps) return Promise.resolve();
      const from = u.ramps.rotation.z, goal = LL_RAMP[to], ran = keloClock();
      return new Promise(res => {
        const step = () => {
          const kk = Math.min(1, ran() / ms), e = kk * kk * (3 - 2 * kk);
          u.ramps.rotation.z = from + (goal - from) * e;
          if (kk < 1) (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 33))).then(step); else res();
        };
        step();
      });
    }
// The machine moves along a path of points (world units, with heights) at `speed` metres a second, facing
// `rotY` (backwards when it is loaded rear first), pitched along the slope; the winch cable is drawn from the
// winch to it when `winch`
// On its way over the ramps a machine rests on its tracks' two ends: over the foot of the ramps they bridge the corner, over
// the top it tips across the edge. The height of its middle and the slope (rise over run along the path) `d` units along the
// path. By the piece of path under its middle alone it tipped 20 degrees in one frame, his hands left behind (BUG-143)
const LL_TRACK_HALF = 1.0;   // metres
function lowloaderRest(pts, d) {
      const half = LL_TRACK_HALF * HV_U;
      const H = t => {
        for (let i = 1; i < pts.length; i++) {
          const L = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
          if (t <= L || i === pts.length - 1) return pts[i - 1].y + (pts[i].y - pts[i - 1].y) * (L > 0 ? Math.max(0, Math.min(1, t / L)) : 1);
          t -= L;
        }
        return pts[0].y;
      };
      const a = H(d - half), b = H(d + half);
      return { y: Math.max((a + b) / 2, H(d)), slope: (b - a) / (2 * half) };
    }
// The underside of a machine: the lowest point of each 0.4 units of its length, over the ground it stands on (x along its nose)
function llUnderside(cm) {
      const low = new Map(), v = new THREE.Vector3(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(); cm.updateMatrixWorld(true); inv.copy(cm.matrixWorld).invert();
      cm.traverseVisible(o => {
        const P = o.isMesh && !o.isBatchedMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position; if (!P) return;
        M.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const k = Math.round(v.x / 0.4), was = low.get(k); if (!was || v.y < was.y) low.set(k, { x: v.x, y: v.y }); }
      });
      const out = [...low.values()], floor = out.reduce((m, q) => Math.min(m, q.y), Infinity);
      return out.map(q => ({ x: q.x, y: q.y - floor }));
    }
// How it lies on the way over the ramps with that underside (under: [{ t: along the path from its middle, y }]): as low as it can, none of it in the ground, a ramp or the
// deck's edge, and it tips over a corner within the length of its tracks. On lowloaderRest's two metres of track alone the paver's end went 40 cm into the ground
// as it came off the ramps, seen on the plant's yard. Worked out once for the whole way; then asked for `d`, as lowloaderRest
function lowloaderPoses(pts, under) {
      const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
      const all = at[at.length - 1], H = t => { if (t <= 0) return pts[0].y; for (let i = 1; i < pts.length; i++) if (t < at[i]) return pts[i - 1].y + (pts[i].y - pts[i - 1].y) * (t - at[i - 1]) / (at[i] - at[i - 1]); return pts[pts.length - 1].y; };
      const low = under.filter(u => u.y < 0.1), mid = low.reduce((n, u) => n + u.t, 0) / (low.length || 1);   // (its weight: over the middle of what it stands on)
      const STEP = 0.2, n = Math.ceil(all / STEP) + 1, h = new Float64Array(under.length), high = s => { let m = -Infinity; for (let i = 0; i < h.length; i++) { const y = h[i] - s * under[i].t; if (y > m) m = y; } return m; };
      const over = d => { for (let i = 0; i < h.length; i++) h[i] = H(d + under[i].t) - under[i].y; };
      const lies = d => { over(d); let a = -0.7, b = 0.7; for (let i = 0; i < 18; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (high(p) + p * mid < high(q) + q * mid) b = q; else a = p; } return (a + b) / 2; };
      const raw = Array.from({ length: n }, (_, i) => lies(i * STEP)), w = Math.round(LL_TRACK_HALF * HV_U / STEP);
      const slopes = raw.map((_, i) => { let sum = 0; for (let k = -w; k <= w; k++) sum += raw[Math.max(0, Math.min(n - 1, i + k))]; return sum / (2 * w + 1); });
      return d => { const i = Math.max(0, Math.min(n - 1, d / STEP)), k = Math.floor(i), slope = slopes[k] + (slopes[Math.min(n - 1, k + 1)] - slopes[k]) * (i - k); over(d); return { y: high(slope), slope }; };
    }
async function lowloaderMove(ll, cargo, pts, speed, rotY, winch) {
      const cm = vehicleMeshes[cargo.id], u = vehicleMeshes[ll.id].userData;
      if (!cm) return;
      const under = cm.isObject3D && cm.traverseVisible ? llUnderside(cm) : []; let poses = null;
      llAnim[ll.id] = true;
      let total = 0;
      for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      const ms = total / HV_U / speed * 1000;
      // (where it is t ms on its way: what else stands there is looked at before each step, js/vehiclesolid.js. When nothing gives way
      // it goes back the way it came, and false: not loaded, or still on the deck)
      const on = t => {
        const kk = Math.min(1, t / ms);
        let s = kk * total, i = 1;
        while (i < pts.length - 1 && s > Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)) { s -= Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); i++; }
        const p = pts[i - 1], q = pts[i], f = Math.min(1, s / (Math.hypot(q.x - p.x, q.z - p.z) || 1));
        return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, rotY: rotY - dr * (1 - Math.min(1, kk * total / easeL)) };
      };
      const ran = typeof vsClock === 'function' ? vsClock(cargo, on) : keloClock();
      let back = null, gone = 0;   // (back: the clock of its way back)
      // (from the way it stands to rotY over the first stretch of the path, never in one frame: a machine 0.15 rad off
      // the rig's line pivots onto it on its tracks as it sets off up the ramps)
      const r0 = cm.rotation.y, dr = Math.atan2(Math.sin(rotY - r0), Math.cos(rotY - r0));
      const easeL = Math.max(1, pts.length > 1 ? Math.hypot(pts[1].x - pts[0].x, pts[1].z - pts[0].z) : 1);
      try {
        for (;;) {
          if (!back && ran.over && ran.over()) back = keloClock();
          if (!back) gone = Math.min(ms, ran());
          const kk = back ? Math.max(0, gone - back()) / ms : gone / ms;
          let s = kk * total, i = 1;
          while (i < pts.length - 1 && s > Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)) { s -= Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); i++; }
          const p = pts[i - 1], q = pts[i], seg = Math.hypot(q.x - p.x, q.z - p.z) || 1, f = Math.min(1, s / seg);
          const yaw = rotY - dr * (1 - Math.min(1, kk * total / easeL));
          // (nose up or down by the slope along its own facing)
          const way = Math.cos(yaw) * (q.x - p.x) - Math.sin(yaw) * (q.z - p.z) < 0 ? -1 : 1;
          if (under.length > 1 && !poses) poses = lowloaderPoses(pts, under.map(w => ({ t: w.x * way, y: w.y })));
          const rest = poses ? poses(kk * total) : lowloaderRest(pts, kk * total);
          const pitch = Math.atan(rest.slope) * way;
          // (set again each frame after the ride's own drawing, lowloaderFrame: with him in the cab js/vehicles.js put it on
          // the ground under it, facing as he climbed in, so it crawled through the trailer and stood on the deck in one frame)
          const put = llAnim[ll.id] = () => { cm.position.set(p.x + (q.x - p.x) * f, rest.y, p.z + (q.z - p.z) * f); cm.rotation.set(0, yaw, pitch); };
          put();
          cargo.x = cm.position.x; cargo.z = cm.position.z; cargo.rotY = yaw;
          if (state.riding === cargo.id) { state.botPos = { x: cargo.x, z: cargo.z }; state.targetPos = { ...state.botPos }; state.botRotY = yaw + Math.PI / 2; }
          if (winch && u.cable) {
            u.trailer.updateMatrixWorld(true);
            llV.set((LL_DECK_FRONT - 0.3 - LL_KINGPIN) * HV_U, (LL_DECK_Y + 0.3) * HV_U, 0); u.trailer.localToWorld(llV);
            llW.copy(cm.position); llW.y += 0.6 * HV_U;
            u.cable.visible = true;
            vehicleMeshes[ll.id].worldToLocal(llV); vehicleMeshes[ll.id].worldToLocal(llW);
            u.cable.position.copy(llV).add(llW).multiplyScalar(0.5);
            llW.sub(llV);
            const L = llW.length();
            u.cable.scale.set(1, Math.max(0.01, L), 1);
            if (L > 1e-6) u.cable.quaternion.setFromUnitVectors(LL_UP, llW.multiplyScalar(1 / L));
          }
          if (back ? kk <= 0 : kk >= 1) return !back;
          await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 33)));
        }
      } finally {
        if (u.cable) u.cable.visible = false;
        delete llAnim[ll.id];
      }
    }
const LL_UP = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 1, 0) : null;
// The ramp path in world units (the machine's middle, with its height): the foot of the ramps, their top, and
// its place on the deck. The caller adds where it stands now (loading) or where it ends on the ground (unloading).
function lowloaderRampPath(ll, cargo) {
      const m = vehicleMeshes[ll.id], u = m.userData, cm = vehicleMeshes[cargo.id];
      u.trailer.updateMatrixWorld(true);
      const loc = (x, y) => { llV.set((x - LL_KINGPIN) * HV_U, y * HV_U, 0); u.trailer.localToWorld(llV); return { x: llV.x, y: llV.y, z: llV.z }; };
      const box = typeof tripCargoBox === 'function' ? tripCargoBox(cargo) : { bottom: 0 };
      const foot = llDeckRear(ll) - Math.cos(LL_RAMP.down) * LL_RAMP_LEN, lift = -box.bottom;
      const g = (x, z) => (typeof wheelFloorAt === 'function' ? wheelFloorAt : getIslandGroundHeight)(x, z);
      const pRamp = loc(foot, 0), pTop = loc(llDeckRear(ll), LL_DECK_Y), deck = lowloaderDeckSpot(cargo, cm, ll);
      llV.set(deck.x, LL_DECK_Y * HV_U, 0); u.trailer.localToWorld(llV);
      const pDeck = { x: llV.x, y: llV.y, z: llV.z };
      pRamp.y = g(pRamp.x, pRamp.z);
      return [pRamp, pTop, pDeck].map(p => ({ x: p.x, z: p.z, y: p.y + lift }));
    }
// Where it ends on the ground behind the ramps when it comes off: its middle half its length and a little more
// beyond the ramps' foot, on the ground there
function lowloaderGroundEnd(ll, cargo, path) {
      const cm = vehicleMeshes[cargo.id], vb = parkBody(cargo, cm);
      const r = path[0], t = path[1], dx = r.x - t.x, dz = r.z - t.z, L = Math.hypot(dx, dz) || 1, d = vb.len / 2 + 0.8 * HV_U;
      const x = r.x + dx / L * d, z = r.z + dz / L * d;
      return { x, z, y: (typeof wheelFloorAt === 'function' ? wheelFloorAt : getIslandGroundHeight)(x, z) };   // (as js/vehicles.js draws it standing: no step at the end)
    }
// Recover a broken-down tracked machine to the garage hall on the low-loader. Returns 'towed' when it is there.
// He walks to a spot to work there; true only if he really got to it (waitForArrival gives up silently)
// How far out from the rig's centre line he stands to work it (levers, chains, the winch hook): clear of the
// rig's own parked footprint (js/machinepark.js, its measured half-width), so the spot is somewhere he can walk to.
// At 1.9 m the lever spot lay inside that footprint and he never got there (live run 20: 12.5 u short).
function llSideOff(ll) {
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[ll.id] : null;
      const half = m && typeof drvSize === 'function' ? drvSize(ll, m).half : 0;
      return Math.max(1.9 * HV_U, half + (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.4) + 0.6);
    }
// A spot beside the rig he can stand on: moved out from the rig (ox, oz: the way out) until nothing holds it, at most
// 3.6 u. Loaded, the rig's footprint is the machine's too: live, the first chain spot was against it and his walk
// ended 11.7 u away.
// Beside the deck, level with a machine on it, on its door's side, at the rig's working distance (llSideOff)
// The line of its deck: the trailer's, not the tractor's. Bent by 0.1 rad where it stopped, the deck's end is 1.7 u off the tractor's line: at the levers
// beside that he stood before the ramps, and the excavator stayed on the deck, waiting for him (BUG-801). at(along): the point of it, along in units from the rig's origin
function llDeckLine(ll) {
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[ll.id] : null, a = ll.rotY || 0, h = a + ((m && m.userData && m.userData.llArtic) || 0), K = LL_KINGPIN * HV_U;
      const fx = Math.cos(h), fz = -Math.sin(h), kx = ll.x + Math.cos(a) * K, kz = ll.z - Math.sin(a) * K;
      return { h, fx, fz, at: along => ({ x: kx + fx * (along - K), z: kz + fz * (along - K) }) };
    }
function llDeckSideSpot(ll, v) {
      const cm = vehicleMeshes[v.id], c = cm ? { x: cm.position.x, z: cm.position.z } : { x: v.x, z: v.z };
      const { fx, fz } = llDeckLine(ll), b = boardingSpot(v);
      const s = (b.x - c.x) * fz - (b.z - c.z) * fx < 0 ? -1 : 1, off = llSideOff(ll);
      return llClearSide({ x: c.x + fz * s * off, z: c.z - fx * s * off }, fz * s, -fx * s);
    }
function llClearSide(q, ox, oz) {
      for (let k = 0; k < 6 && typeof pointBlocked === 'function' && pointBlocked(q.x, q.z, q); k++) q = { x: q.x + ox * 0.6, z: q.z + oz * 0.6 };
      return q;
    }
let llGoOff = 0;   // how far from the spot his last walk ended (for the note when he is not there)
async function llGo(p, ms = 60000) {
      state.targetPos = { x: p.x, z: p.z };
      // (game time, and as long as he is still getting closer: a slow frame rate does not cut the walk short.
      // waitForArrival's timeout is the wall clock: in a slow browser it gave up 12 u short of the lever)
      // (round a 15.4 m rig to its far side the straight-line distance can stay put for 20 s while he walks: live, he
      // was stopped 21.4 u from the ramp lever, still walking. Waited for again while he keeps moving, up to 4 times)
      if (typeof waitForDriveArrival === 'function') {
        // (his walk target changed by something else on the way (live: stuck in the quarry's snow, js/seasons.js
        // getStuckInSnow stopped him 243 ms into the walk to the ramp lever, 33.6 u short, and the unload failed): he
        // sets off for the spot again, up to 3 times)
        let again = 0;
        for (let i = 0; i < 4 + again; i++) {
          const was = { x: state.botPos.x, z: state.botPos.z };
          const there = await waitForDriveArrival(Math.max(ms, 240000), 20000);
          const elsewhere = Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z) > 0.01;
          if (elsewhere && again < 3 && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) >= 2.5) {
            again++;
            await new Promise(r => setTimeout(r, 4000));   // (his stop where he is: the snow's 3.5 s)
            state.targetPos = { x: p.x, z: p.z };
            continue;
          }
          if (there) break;
          if (Math.hypot(state.botPos.x - was.x, state.botPos.z - was.z) < 3 || elsewhere) break;
        }
      } else await waitForArrival(ms);
      llGoOff = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z);
      if (llGoOff >= 2.5) {
        // (what stopped him, for the note: the walk's own reason, and anything standing on the spot)
        const near = typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function'
          ? worldObstacles.filter(o => obstacleProbe(o, p.x, p.z).d < 1.2).map(o => o.parkedMachine || o.building || o.part || o.kind || ('r' + (o.r || '?'))).slice(0, 6) : [];
        maintNote('lowloader-walk', { to: [+p.x.toFixed(1), +p.z.toFixed(1)], off: +llGoOff.toFixed(2), why: state.walkBlocked ? state.walkBlocked.why : null, blocked: typeof pointBlocked === 'function' ? !!pointBlocked(p.x, p.z, p) : null, near });
      }
      return llGoOff < 2.5;
    }
// How far the well must open for this machine (metres, 0 when it fits closed; null when it is too long even
// opened right out): its whole length on the deck with 0.15 m spare at each end (the 18.7 m screen just fits)
function llExtNeed(v, cm) {
      const vb = typeof parkBody === 'function' ? parkBody(v, cm) : { len: 7 * HV_U };
      const need = Math.round((vb.len / HV_U + 0.3 - (LL_DECK_FRONT - LL_DECK_REAR)) * 100) / 100;
      if (need <= 0) return 0;
      return need > LL_EXT_MAX ? null : need;
    }
// Opening or closing the telescope, as it is done: the pins pulled at the side of the well, the trailer's brakes on,
// and he drives the tractor slowly forward (out) or back (in); the rear with its bogie stays where it stands. The
// extension follows the tractor, frame by frame, and is saved as it goes (ll.llExt)
async function llTelescope(ll, to, plain) {
      to = Math.max(0, Math.min(LL_EXT_MAX, to));
      const from = llExt(ll), d = to - from, a = ll.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a);
      if (Math.abs(d) < 0.01) return true;
      const pins = { x: ll.x + fx * (LL_EXT_SPLIT - 0.4) * HV_U + fz * llSideOff(ll), z: ll.z + fz * (LL_EXT_SPLIT - 0.4) * HV_U - fx * llSideOff(ll) };
      if (!(await llGo(llClearSide(pins, fz, -fx)))) { maintNote('lowloader-not-there', { id: ll.id, step: 'telescope pins', off: +llGoOff.toFixed(2) }); return false; }
      state.speechBubble = d > 0 ? `The ${plain ? plain(ll) : 'low-loader'}'s well is too short: telescope pins out, trailer brakes on. I'll pull it out ${d.toFixed(1)} m.` : 'Telescope pins out, trailer brakes on: closing the well again.';
      await new Promise(r => setTimeout(r, 1500));
      if (!(await llGo(boardingSpot(ll)))) { maintNote('lowloader-not-there', { id: ll.id, step: 'telescope cab' }); return false; }
      state.riding = ll.id; state.ridingMode = 'land'; state.ridingSpeed = 0.3;
      state.botRotY = a + Math.PI / 2;
      await vehClimbIn(ll);
      const x0 = ll.x, z0 = ll.z, ms = Math.max(1500, Math.abs(d) / LL_CRAWL_MS * 1000);
      // (the tractor rolls ahead of its trailer, or back to it: what stands in its way is looked at before each step, BUG-267. When nothing
      // gives way it stays open as far as it is, and goes on from there another time)
      const on = t => { const k = d * Math.min(1, t / ms) * HV_U; return { x: x0 + fx * k, z: z0 + fz * k, rotY: a }; };
      const ran = typeof vsClock === 'function' ? vsClock(ll, on) : keloClock();
      let done = true;
      try {
        for (;;) {
          const p = Math.min(1, ran() / ms), e = from + d * p;
          ll.llExt = Math.round(e * 1000) / 1000;
          state.botPos = { x: x0 + fx * d * p * HV_U, z: z0 + fz * d * p * HV_U };
          state.targetPos = { ...state.botPos }; state.botRotY = a + Math.PI / 2;
          ll.x = state.botPos.x; ll.z = state.botPos.z;
          if (p >= 1) break;
          if (ran.over && ran.over()) { done = false; break; }
          await keloNextFrame();
        }
      } finally {
        state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
        ll.x = Math.round(ll.x * 100) / 100; ll.z = Math.round(ll.z * 100) / 100; ll.rotY = a;
        if (typeof drvDims !== 'undefined') delete drvDims[ll.id];   // (planned at its new length)
        await vehClimbOut(ll);
        state.targetPos = { ...state.botPos };
      }
      if (!done) { maintNote('lowloader-telescope-held', { id: ll.id, ext: +llExt(ll).toFixed(2), by: ran.by ? ran.by.name : null }); return false; }
      if (!to) delete ll.llExt;
      maintNote('lowloader-telescope', { id: ll.id, ext: +llExt(ll).toFixed(2) });
      state.speechBubble = to ? `Well open ${to.toFixed(1)} m longer, pins back in.` : 'Well closed, pins back in.';
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// 4. The machine chained down at four points, the ramps up and pinned: its record's tied (llRec), saved (the haul
// never starts without it; the chains are drawn from it, lowloaderFrame)
// Where he can stand to chain down one end from (along the deck, units from the rig's origin; side: +1 or -1), best first: there, a step or two along the deck, and
// then the other side: the chain goes over the deck. (Between the rig and the end of the track there was no way for him: the excavator stayed on it unchained)
const LL_CHAIN_STEPS = [0, 2.5, -2.5, 5, -5];
function llBesideSpots(ll, along, side) {
      const { fx, fz, at } = llDeckLine(ll), out = [];
      for (const s of [side, -side]) for (const d of LL_CHAIN_STEPS) {
        const p = at(along + d), w = s * llSideOff(ll), q = llClearSide({ x: p.x + fz * w, z: p.z - fx * w }, fz * s, -fx * s);
        out.push({ ...q, over: s !== side });
      }
      return out;
    }
// Has his route planner a way to p on foot? (yes where there is no planner to ask)
function llOnFootTo(p) {
      if (typeof findPath !== 'function') return true;
      const was = currentPathPartial; let r; try { r = findPath({ ...state.botPos }, { x: p.x, z: p.z }); return Boolean(r && r.length) && !currentPathPartial; } finally { currentPathPartial = was; currentPathKey = ''; }
    }
// He walks to beside the rig, to the first of those spots he gets to: that spot, or null
async function llGoBeside(ll, along, side) {
      const spots = llBesideSpots(ll, along, side);
      let open = false;
      for (const q of spots) if (llOnFootTo(q)) { open = true; if (await llGo(q)) return q; }
      return !open && (await llGo(spots[0])) ? spots[0] : null;   // (none has a way as the planner sees it: he tries, and waits there for one)
    }
async function llTieDown(ll, v, plain) {
      const m = vehicleMeshes[ll.id], u = m && m.userData, ffx = Math.cos(ll.rotY || 0), ffz = -Math.sin(ll.rotY || 0);
      const rear = (llDeckRear(ll) - 0.8) * HV_U;
      for (let i = 0; i < 4; i++) {
        const along = (LL_DECK_FRONT - 0.6 - (i < 2 ? 0 : 7.8 + llExt(ll))) * HV_U, at = await llGoBeside(ll, along, i % 2 ? 1 : -1);
        if (!at) { maintNote('lowloader-not-there', { id: v.id, step: 'chain ' + (i + 1) }); return false; }
        state.speechBubble = at.over ? `No room on that side. Chain ${i + 1} of 4 goes over the deck from here, binder tightened.` : `Chain ${i + 1} of 4: hooked to the ${plain(v)}, binder tightened.`;
        await new Promise(r => setTimeout(r, 900));
      }
      if (u && u.chains) u.chains.visible = true;
      if (!(await llGoBeside(ll, rear, 1))) { maintNote('lowloader-not-there', { id: v.id, step: 'ramps up', off: +llGoOff.toFixed(2), at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }); return false; }
      llRec(v).tied = true;
      state.speechBubble = 'Ramps up and pinned. Load checked.';
      await lowloaderRampsTo(ll, 'up', 2400);
      maintNote('lowloader-tied', { id: v.id });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// The carrying itself, for a recovery and for a move between sites: the rig to the machine, ramps down, the machine
// up them (he rides it up under its own power when K.crawl; else on the winch), chained down (llTieDown), hauled to
// K.foot (where the ramps' foot ends up: the rig pulls up there in a straight run of LL_RUN_IN units, K.heads the
// headings tried) and unloaded the same way, backwards (he rides it down when K.ride). K.rec is the machine's
// record on the rig (llRec), K.to the destination ({ x, z, name }), K.fail() what a stop part way returns (the
// recovery tries again later; the caller is told). Returns 'carried' with the machine on the ground at K.to.
// Does one of his spoil piles or holes reach into that run? (The driving stops at them, js/driving.js drvTerrainCells, and the run was planned past them all
// the same: with the excavator on it the rig came at the pile it was to load, stood 2 u beside it, backed out and came again)
function llRunOnDig(p, h, n) {
      const near = (x, z, r) => { const dx = x - p.x, dz = z - p.z, k = Math.max(0, Math.min(n, dx * Math.cos(h) - dz * Math.sin(h))); return Math.hypot(dx - Math.cos(h) * k, dz + Math.sin(h) * k) < r + LL_DRAWN; };
      return (state.digSites || []).some(q => (q.depth > 0 && near(q.x, q.z, 1.1 + q.depth * 0.35)) || (q.dirt > 0 && typeof pileShape === 'function' && (o => near(o.x, o.z, pileShape(q).r))(pileOffset(q))));
    }
// A straight run of n units from p along the heading h, clear of what is drawn beside it
function llRunClear(ll, p, h, n, high = 0) {
      if (llRunOnDig(p, h, n)) return false;
      for (let k = 0; k <= n; k += 2.5) if (llDrawnNear(ll, p.x + Math.cos(h) * k, p.z - Math.sin(h) * k, LL_DRAWN + 0.2, true, high)) return false;
      return true;
    }
// Ground no rig drives on: too steep or under water, beyond the route grid too (there only the sea was asked for)
function llBadGround(x, z) { return (typeof drvBadGround === 'function' && drvBadGround(x, z)) || (typeof drvOffGridGrade === 'function' && typeof drvCell === 'function' && drvCell(x, z) < 0 && drvOffGridGrade(x, z)); }
// A straight run of n units from p along the heading h on ground it drives on, under both its sides. (Only what stands in the way was asked: to a
// place in the quarry the run-in of the loaded rig began up on the rock west of the pit, and it dropped 2.2 u off it in one frame, BUG-785)
const LL_GROUND = { step: 1.5, half: 1.6 };   // units
function llRunLevel(p, h, n) {
      const fx = Math.cos(h), fz = -Math.sin(h);
      for (let k = 0; ; k = Math.min(n, k + LL_GROUND.step)) {
        for (const s of [0, LL_GROUND.half, -LL_GROUND.half]) if (llBadGround(p.x + fx * k + fz * s, p.z + fz * k - fx * s)) return false;
        if (k >= n) return true;
      }
    }
// Where the rig can stand to let a machine down at foot, for each of these headings [{ d: its stop, w: the start of its straight run in, h }]: room
// for the run, and past the stop to the tractor's nose (LL_NOSE). gl: how far past the ramps the machine stands
// (what is within 2.2 u of a spot, by squares, as long as everything stands where it stood: a place is asked for hundreds of times in a row)
const llSquares = { of: null, sig: '', near: null };
function llSquaresNow() {
      const S = llSquares, sig = obstacleSignature(); if (S.of !== worldObstacles || S.sig !== sig) { S.of = worldObstacles; S.sig = sig; S.near = obstacleSquares(worldObstacles, 2.2); }
      return S.near;
    }
function llUnloadPoses(ll, foot, gl, heads, run, look, v) {
      const high = look ? llHighWith(ll, v) : 0;   // (as high as it comes there, with the machine on it)
      const rampFoot = (llDeckRear(ll) - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U, out = [];
      // (not the rig itself and its load, where they stand now, nor the squares drawn round him, which are the two of them: from beside the place
      // it was going to, it found it taken by itself)
      const seen = look && typeof vsReady === 'function' && vsReady(), me = o => (o.drawn && seen) || (o.parkedMachine && (o.parkedMachine === ll.id || o.parkedMachine === ll.load));
      const list = typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function' ? typeof obstacleSquares === 'function' ? llSquaresNow() : () => worldObstacles : null;
      // (nor in the town or within half its width of it: the drive moves such a goal off, and it stood across its run-in, BUG-496)
      const inTown = (x, z) => typeof inTownNoVehicles === 'function' && inTownNoVehicles(x, z, LL_DRAWN);
      const openAt = (x, z) => llOffRunway(x, z) && !inTown(x, z) && (list ? !list(x, z).some(o => obstacleProbe(o, x, z).d < 2.2 && !me(o)) : typeof obstacleClearAt !== 'function' || obstacleClearAt(x, z, 2.2));
      // (the fuel trailer is in no list of obstacles, the drive alone knew it: on the last straight to a place by the depot the loaded rig was held by it four times, and the bulldozer stayed on the deck, BUG-818)
      const bowser = look && typeof DRV_BOWSER !== 'undefined' && typeof drvOtherVehicles === 'function' ? drvOtherVehicles(null).find(o => o.v === DRV_BOWSER) : null;
      const byBowser = (p, h, n) => { if (!bowser) return false; for (let k = 0; k <= n; k += 1.2) if (drvInBox(bowser, p.x + Math.cos(h) * k, p.z - Math.sin(h) * k, LL_DRAWN + 0.2)) return true; return false; };
      for (const h of heads) {
        const fx2 = Math.cos(h), fz2 = -Math.sin(h), ft = { x: foot.x + fx2 * gl, z: foot.z + fz2 * gl };
        const d = { x: ft.x - fx2 * rampFoot, z: ft.z - fz2 * rampFoot }, w = { x: d.x - fx2 * run, z: d.z - fz2 * run };
        if ([0, 0.25, 0.5, 0.75, 1].every(k => openAt(d.x + (w.x - d.x) * k, d.z + (w.z - d.z) * k)) && [LL_NOSE / 2, LL_NOSE].every(k => openAt(d.x + fx2 * k, d.z + fz2 * k)) && llRunLevel(w, h, Math.hypot(d.x - w.x, d.z - w.z) + LL_NOSE) && !byBowser(w, h, Math.hypot(d.x - w.x, d.z - w.z) + LL_NOSE) && (!look || llRunClear(ll, w, h, Math.hypot(d.x - w.x, d.z - w.z) + LL_NOSE, high))) out.push({ d, w, h });
      }
      return out;
    }
// Would the rig have room to let machine v down here? (js/trips.js asks before it plans a trip there)
function llUnloadRoom(ll, v, foot) {
      const cm = vehicleMeshes[v.id];
      return !cm || typeof parkBody !== 'function' || llUnloadPoses(ll, foot, parkBody(v, cm).len / 2 + 0.8 * HV_U, LL_TRANSPORT_HEADS, LL_SHORT_RUN, true, v).length > 0;
    }
// Where the rig could let machine v down round a place it is bound for, the nearest first: room for its run there, and a way for the machine to
// go the rest on its own tracks, as real ones do (BUG-496: on the slope behind the town there is no run, and it stayed on the deck for good)
// KNOWN: open ground it was let down on (played), the first of all: that there is no way to a place takes the search seconds to find out. LA's
// railway cuts the west field off from the yard: there only those east of it. Third: the rig's heading there, worked out for all eight: the
// one it gets in and home again from, so that he need not try them all while he waits
const LL_DROP = { NEAR: 60, STEP: 8, APART: 20, TRIES: 8, KNOWN: [[-3.7, -62, Math.PI], [-48, -31, Math.PI], [72, -35, Math.PI / 2], [88, -35.5, Math.PI / 2], [72, -53, Math.PI / 2]], EAST: 60,
      // with LA, for the row of machines in the north yard: the railway on its east side, his runway along the south, and at the row itself no place where the rig gets in and
      // out again (looked for at 60 places round it): the lane behind the row, else the field west of it, and on from there on its own tracks (BUG-786)
      YARD: { x: [0, 112], z: [-180, -140], at: [[45, -148, 0], [-30, -128, Math.PI / 2]] } };
function llYardDrops(at) { const Y = LL_DROP.YARD; return typeof laExpansionOn === 'function' && laExpansionOn() && at.x > Y.x[0] && at.x < Y.x[1] && at.z > Y.z[0] && at.z < Y.z[1] ? Y.at.map(([x, z, h]) => ({ x, z, h, r: Math.hypot(x - at.x, z - at.z) })) : []; }
function llDropsKnown(at, near = LL_DROP.NEAR) {
      const la = typeof laExpansionOn === 'function' && laExpansionOn();
      return LL_DROP.KNOWN.filter(([x]) => !la || x > LL_DROP.EAST).map(([x, z, h]) => ({ x, z, h, r: Math.hypot(x - at.x, z - at.z) })).filter(p => p.r <= near).concat(llYardDrops(at)).sort((p, q) => p.r - q.r);
    }
// The headings to try at a place: the known one first
function llHeadsAt(at, heads) {
      const k = [...LL_DROP.KNOWN, ...LL_DROP.YARD.at].find(([x, z]) => Math.hypot(x - at.x, z - at.z) < 0.5);
      return k ? [k[2], ...heads.filter(h => Math.abs(h - k[2]) > 0.01)] : heads;
    }
function llDropsNear(ll, v, at, from = 0) { return articAtOnce(llDropsSteps(ll, v, at, from)); }
// (a place at a time: for who can wait, a few ms a frame, js/lowloader.js articInSlices; all of them were 100 ms and more)
function* llDropsSteps(ll, v, at, from = 0) {
      const shut = p => (typeof drvBadGround === 'function' && drvBadGround(p.x, p.z)) || (typeof inTownNoVehicles === 'function' && inTownNoVehicles(p.x, p.z)), out = from ? [] : [{ x: at.x, z: at.z, r: 0 }].filter(p => !shut(p) && llUnloadRoom(ll, v, p));
      for (const p of llDropsKnown(at)) { yield; if (llUnloadRoom(ll, v, p)) out.push(p); } const most = out.length + LL_DROP.TRIES;
      for (let r = LL_DROP.STEP; r <= LL_DROP.NEAR && out.length < most; r += LL_DROP.STEP) for (let a = 0; a < 16 && out.length < most; a++) {
        const p = { x: at.x + Math.cos(a * Math.PI / 8) * r, z: at.z + Math.sin(a * Math.PI / 8) * r, r };
        if (out.some(q => Math.hypot(q.x - p.x, q.z - p.z) < LL_DROP.APART) || shut(p)) continue;
        yield; if (llUnloadRoom(ll, v, p)) out.push(p);
      }
      return out;
    }
// (a copy of it stands there for the question: js/driving.js drvPlanFor asks from where the machine is)
async function llTracksOn(v, p, at) { return !p.r || typeof drvPlanFor !== 'function' || Boolean(await drvPlanFor({ ...v, x: p.x, z: p.z }, at)); }
// The first of these places where the rig, coming from its own, can let machine v down and drive on home again; null: none of them
async function llUnloadSpot(ll, v, spots) {
      const cm = vehicleMeshes[v.id], bay = typeof homeBayFor === 'function' ? homeBayFor(ll) : null;
      if (!cm || !bay || typeof drvCell !== 'function') return spots[0] || null;
      const from = { x: bay.x, z: bay.z, h: (bay.rotY || 0) + Math.PI / 2, straight: true }, gl = parkBody(v, cm).len / 2 + 0.8 * HV_U;
      const known = c => Number.isFinite(c.h);
      for (const c of spots) for (const q of llUnloadPoses(ll, c, gl, known(c) ? [c.h] : LL_TRANSPORT_HEADS, LL_SHORT_RUN, true, v)) {
        if (!(await llWayOut(ll, q.d, q.h))) continue;
        if (known(c)) return c;   // (that it gets in there is known too)
        const to = { x: q.w.x, z: q.w.z, h: q.h + Math.PI / 2 };
        if (Math.hypot(to.x - from.x, to.z - from.z) > 260 || (await articWayLooked(() => articWayJob(ll, LL_ARTIC, from, to, [to], articRoom(ll, from, [to], LL_ROUND, llHighWith(ll, v)), undefined, LL_WAY_LOOKS))).length) return c;
      }
      return null;
    }
// Has the rig room on the whole line it loads machine v on, from the ramps' foot to its nose at the run-in's end (q: llCarryRun's plan)?
function llRunOpen(ll, v, q) {
      const room = articRoom(Object.assign({}, ll, { load: v.id }), { x: q.spot.x, z: q.spot.z, h: q.face + Math.PI / 2 }, [q.fwd]), to = (q.fwd.x - q.spot.x) * q.ffx + (q.fwd.z - q.spot.z) * q.ffz + LL_NOSE;
      for (let k = llDeckRear(ll) * HV_U; k <= to; k += 1.2) if (!room(q.spot.x + q.ffx * k, q.spot.z + q.ffz * k)) return false;
      return true;
    }
// Where the rig, standing at `here` with machine v on it, lets it down for K.foot: of K.heads the first it can also get to and drive on from, back to its own
// place (llWayOut); with a shorter run-in where the long one leaves none. North of the park at (72, -60) it let the excavator down facing a lane that is shut
// to it: BUG-471. K.drops: none there, then the nearest place it can, no farther than K.reach, the machine goes on from there by itself. K.turns: where it only
// gets in or out by turning back and on, that too (a broken-down machine, and no other place). null: nowhere
// (from LL_FAR_PLACE.from units off on a place was taken with no look at whether the rig gets into it: home from the quarry with the excavator on it was sent to one with
// no way in, stood 109 s at the quarry's edge and four times 20 to 65 s on the way, and let it down 78 u off. A short look each, ms in all; none by then: the first, as before)
const LL_FAR_PLACE = { from: 260, looks: 12000, ms: 20000, near: 70 };   // (near: units)
async function llPlaceFor(ll, v, K, foot, gl, here) {
      const far = { first: null, at: performance.now() };
      // (from where it stands no way on to anywhere near there: it has to turn or back out first, and from here no place at all has a way in. Asked place by place all the same,
      // he stood 26 s before he set out to the quarry, and found none. Then the first it gets out of again)
      const shut = !K.turns && Math.hypot(foot.x - here.x, foot.z - here.z) > LL_FAR_PLACE.near * 1.5 && !(await articInSlices(articWayJob(ll, LL_ARTIC.sized(ll), here, { x: foot.x, z: foot.z, near: LL_FAR_PLACE.near }, [foot]), LL_FAR_PLACE.ms)).length;
      if (shut) far.shut = true;
      return (await llPlaceForRun(ll, v, K, foot, gl, here, far)) || far.first;
    }
async function llPlaceForRun(ll, v, K, foot, gl, here, far) {
      const rampFoot = (llDeckRear(ll) - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U, heads = llHeadsAt(foot, K.heads);
      const poses = (list, run, at = foot) => llUnloadPoses(ll, at, gl, list, run, true, v);
      // (easy: with LL_EASY to spare on both sides all the way. A place it only gets to by a hair is the last choice: the paver's haul to a road by the
      // Workshop was held by the street lamp at (59, -41) at every try, BUG-572)
      const late = () => K.most > 0 && performance.now() - far.at > K.most;
      const pick = async (list, how) => {
        for (const q of list) {
          if (late()) return null;
          if (!(await llWayOut(ll, q.d, q.h, how === 'turns'))) continue;
          const to = { x: q.w.x, z: q.w.z, h: q.h + Math.PI / 2 };
          const route = how === 'turns' ? await llRouteTo(ll, here, to) : [to]; if (how === 'turns') to.shunt = true;
          if (far.shut) return q;
          const off = Math.hypot(to.x - here.x, to.z - here.z) >= LL_FAR_PLACE.from, looks = off ? LL_FAR_PLACE.looks : undefined;
          if (off) { far.first = far.first || Object.assign(q, { how }); if (performance.now() - far.at > LL_FAR_PLACE.ms) return far.first; }
          if (!(await articWayLooked(() => how === 'easy' ? articWayJob(ll, LL_ARTIC.sized(ll), here, to, [to], articRoom(ll, here, [to], LL_ROUND + LL_EASY, llHighWith(ll, v)), undefined, looks || LL_WAY_LOOKS) : articWayJob(ll, LL_ARTIC.sized(ll), here, to, route, undefined, undefined, looks), how === 'turns' ? ARTIC_SEEK.back : undefined)).length) continue;
          return q;
        }
        return null;
      };
      const known = heads !== K.heads ? poses(heads.slice(0, 1), LL_SHORT_RUN) : [], list = [...known, ...poses(heads, LL_RUN_IN - rampFoot), ...poses(heads, LL_SHORT_RUN)];
      const drop = async (c, how) => {
        const P = await pick(poses(llHeadsAt(c, heads), LL_SHORT_RUN, c), how);
        if (P) maintNote('lowloader-drop', { id: v.id, at: [+c.x.toFixed(1), +c.z.toFixed(1)], off: c.r, how });
        return P;
      };
      // (the machine's own way on from there asked for once a place, and only for those it comes to)
      const goesOn = new Map(), drops = async () => (K.drops ? (await articInSlices(llDropsSteps(ll, v, foot, LL_DROP.STEP))).filter(c => c.r <= (K.reach || Infinity)) : []);
      const on = async c => { if (!goesOn.has(c)) goesOn.set(c, await llTracksOn(v, c, foot)); return goesOn.get(c); };
      if (K.turns) {
        // (place by place, the turning too: every other place first, straight on only, was minutes of looking while the first had a way with one turn. The one
        // found before he set out first of all)
        const hows = ['easy', 'just', 'turns'], say = (P, how) => P && Object.assign(P, { how });
        if (K.place) { const P = await pick([K.place], K.place.how); if (P) return P; }
        for (const how of hows) { const P = say(await pick(list, how), how); if (P) return P; }
        for (const c of await drops()) if (await on(c)) for (const how of hows) { const P = say(await drop(c, how), how); if (P) return P; }
        return null;
      }
      let near = null;
      // (the one found while the rig was fetched, before all others)
      if (K.place) { const P = await pick([K.place], 'just'); if (P) return P; }
      for (const how of ['easy', 'just']) {
        let P = await pick(list, how);
        if (!P && !late()) for (const c of near = near || await drops()) if (late() || ((await on(c)) && (P = await drop(c, how)))) break;
        if (P) return P;
      }
      return null;
    }
// Machine v standing at `at` ({ x, z, rotY }), loaded front first or back first: which way the rig faces, where it stands for it (spot), and its run past it to
// back up from (via, fwd)
function llLoadSide(v, at, backSide) {
      const vb = parkBody(v, vehicleMeshes[v.id]), rampFoot = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U;   // from the tractor's origin (negative)
      const face = backSide ? at.rotY + Math.PI : at.rotY, ffx = Math.cos(face), ffz = -Math.sin(face);
      const end = backSide ? -(vb.cx - vb.len / 2) : vb.cx + vb.len / 2;   // its end that goes up first
      const ahead = end + 1.5 * HV_U - rampFoot;
      const spot = { x: at.x + ffx * ahead, z: at.z + ffz * ahead };
      const via = { x: spot.x + ffx * 6, z: spot.z + ffz * 6 }, fwd = { x: via.x + ffx * LL_RUN_IN, z: via.z + ffz * LL_RUN_IN };
      return { back: backSide, face, ffx, ffz, spot, via, fwd };
    }
// Does the rig, from where it stands, get to pose to ({ x, z, h })? As the drive itself would go (articWholeWay): on, or first near it and turning in from there
async function llGetsTo(ll, to) {
      const from = { x: ll.x, z: ll.z, h: (ll.rotY || 0) + Math.PI / 2 }, route = await llRouteTo(ll, from, to);
      const look = (a, g, B) => { const on = a === from ? route : [g]; return articWayLooked(() => articWayJob(ll, LL_ARTIC, a, g, on, articRoom(ll, a, on), B), ARTIC_SEEK.back); };
      if ((await look(from, to)).length) return true;
      for (const near of ARTIC_NIGH.near) for (const shunt of [false, true]) {
        const w = await look(from, { x: to.x, z: to.z, near, shunt }), e = w.dense && w.dense[w.dense.length - 1];
        if (e && Number.isFinite(e.ax) && (await look(e, { ...to, shunt: true }, Object.assign(articBody(ll, { ...e, straight: true }), { bx: e.ax, bz: e.az }))).length) return true;
      }
      return (await look(from, { ...to, shunt: true })).length > 0;
    }
// Of these sides to load machine v from (llCarryRun's plans) the first the rig gets to and gets on from, loaded, to a place to let it down (llPlaceFor)
async function llFetchSide(ll, v, K, sides) {
      if (!K.foot || typeof drvCell !== 'function') return sides[0] || null;
      const card = state.moodTitle, gl = K.atGround ? parkBody(v, vehicleMeshes[v.id]).len / 2 + 0.8 * HV_U : 0;
      state.moodTitle = `Working out how to fetch the ${K.plain(v)}`;
      try {
        // (the ground there and round where the rig stands as it is now: a fence that is gone since LA came still shut its own place, and there was no way at all)
        for (const p of [ll, K.foot, v]) await llLookOver(p);
        for (const q of sides) {
          const h = q.face + Math.PI / 2;
          if ((await llGetsTo(ll, { x: q.via.x, z: q.via.z, h, on: LL_RUN_IN })) && (K.place = await llPlaceFor(Object.assign({}, ll, { load: v.id }), v, K, K.foot, gl, { x: q.spot.x, z: q.spot.z, h, straight: true }))) return q;
        }
        return null;
      } finally { state.moodTitle = card; }
    }
// Where it stands there is none: the open place near it (llLoadPlace) the rig can fetch it from all the way, or null
async function llFetchOut(ll, v, K, prefer) {
      const p = typeof llLoadPlace === 'function' && K.to ? await llLoadPlace(v, ll, K.to) : null;
      if (!p || !p.move || Math.hypot(p.x - v.x, p.z - v.z) > LL_LOAD_REACH) return null;
      return (await llFetchSide(ll, v, K, [prefer, !prefer].map(b => llLoadSide(v, p, b)).filter(q => llRunOpen(ll, v, q)))) ? p : null;
    }
async function llCarryRun(v, ll, K) {
      const R = K.rec, to = K.to, plain = K.plain, m = vehicleMeshes[ll.id], cm = vehicleMeshes[v.id];
      const loaded = ll.load === v.id;
      if (!loaded) {
        // 1. the rig to it: ramps at the machine, facing the way it will set off (toward the shop: the machine
        // goes up front first, or back first when the shop is behind it)
        // (K.heading: the heading its load place was checked for, open ground along the rig's run-in; it stands a little
        // off it after its turn there. Live: the screen 0.15 rad off, its 80 u run-in planned along the way it stood
        // drifted 6 u into the workshop's corner)
        const a = Number.isFinite(K.heading) ? K.heading : (v.rotY || 0), fx = Math.cos(a), fz = -Math.sin(a);
        // As a driver loads a ramp trailer: it pulls up past the machine and drives on straight for LL_RUN_IN units
        // (from just ahead of the loading spot, clear of the machine, so the trailer is straight behind it), then
        // reverses straight back to the loading spot. An articulated rig is never backed and filled into place.
        const plan = backSide => llLoadSide(v, { x: v.x, z: v.z, rotY: a }, backSide);
        // the machine goes up front first, or back first when the shop is behind it; if the rig has no forward
        // route to that side of it (js/lowloader.js articRoute), the other side
        const prefer = Boolean(to && ((to.x - v.x) * fx + (to.z - v.z) * fz) < 0);
        let P = plan(K.side ? K.side === 'back' : prefer);
        if (!K.side && typeof articRoute === 'function' && LL_ARTIC) {
          const from = { x: ll.x, z: ll.z, h: (ll.rotY || 0) + Math.PI / 2 };
          const ok = q => articRoute(ll, LL_ARTIC, from, { x: q.via.x, z: q.via.z, h: q.face + Math.PI / 2 }).length > 0;
          const Q = plan(!prefer);
          if (K.turns) {
            // (only a side its run lies open on: broken down at (100,-22) the excavator was to be loaded with the rig's run through the Workshop, and was never fetched)
            const open = q => llRunOpen(ll, v, q);
            // (a broken-down one: before he sets out, a side the rig gets to and from which it gets on to a place to let it down and out of there again.
            // Neither: he stays at home. It was fetched on to the deck, and rig and machine stood on the road for good, BUG-757)
            P = await llFetchSide(ll, v, K, [P, Q].filter(open));
            // (only its battery flat: with the booster pack it goes on its own tracks to where the rig can load it, as a working one does, llTransportRun)
            const out = P || !K.crawl || K.out ? null : await llFetchOut(ll, v, K, prefer);
            if (out) {
              maintNote('lowloader-load-place', { id: v.id, at: [+out.x.toFixed(1), +out.z.toFixed(1)], rotY: +out.rotY.toFixed(2) });
              v.broken.boost = { x: out.x, z: out.z };
              let went; try { went = await driveVehicle(v, { x: out.x, z: out.z }, `Bringing the ${plain(v)} out to where the low-loader can load it`, { rotY: out.rotY, ownPower: true }); } finally { delete v.broken.boost; }
              if (went === false || Math.hypot(v.x - out.x, v.z - out.z) > 4) return K.fail();
              Object.assign(v.broken, { x: v.x, z: v.z });
              return llCarryRun(v, ll, Object.assign(K, { out: true }));
            }
            if (!P) {
              state.speechBubble = `I can't fetch the ${plain(v)} yet: there is no way for the low-loader to it and out again with it on. I'll look again later.`;
              maintNote('lowloader-no-way', { id: v.id, open: [open(plan(prefer)), open(Q)] }); return K.fail();
            }
          } else if (!ok(P) && ok(Q)) P = Q;
        }
        const { back, face, ffx, ffz, spot, via, fwd } = P;
        // (no place by the site to let it down: it is not loaded at all. Known by now, or once the rig has come)
        const none = async wait => {
          const A = K.ahead; if (!A || (!wait && !A.done)) return false; if (!A.done) await A.ready;
          if (A.place) K.place = A.place; if (A.place || A.failed) return false;
          state.speechBubble = `The low-loader gets in nowhere near ${to.name} with the ${plain(v)} on it, so it goes there on its own tracks. Slowly.`; maintNote('lowloader-no-place-ahead', { id: v.id }); return true;
        };
        if (await none(false)) return 'tracks';
        maintNote('lowloader-start', { id: v.id, ll: ll.id, spot: [+spot.x.toFixed(1), +spot.z.toFixed(1)], via: [+via.x.toFixed(1), +via.z.toFixed(1)], fwd: [+fwd.x.toFixed(1), +fwd.z.toFixed(1)], back });
        if ((await driveVehicle(ll, fwd, `Bringing the low-loader to the ${plain(v)}`, { rotY: face, via })) === false) { return K.fail(); }
        if (await none(true)) return 'tracks';
        // back in the cab, and straight back to the loading spot, slowly, mirrors on the ramps
        state.targetPos = boardingSpot(ll); await waitForArrival(60000);
        // (only from where the drive really stopped on the run-in line: within 1.5 units of it, past the loading
        // spot; a drive that gave up anywhere else is not reversed sideways into place: it fails and is retried)
        const along = (ll.x - spot.x) * ffx + (ll.z - spot.z) * ffz, across = Math.abs(-(ll.x - spot.x) * ffz + (ll.z - spot.z) * ffx);
        const onLine = across <= 1.5 && along >= 2 && along <= Math.hypot(fwd.x - spot.x, fwd.z - spot.z) + 4;
        if (!onLine) maintNote('lowloader-offline', { id: v.id, along: +along.toFixed(1), across: +across.toFixed(1) });
        if (onLine && Math.hypot(state.botPos.x - state.targetPos.x, state.botPos.z - state.targetPos.z) < 3 && Math.abs(Math.atan2(Math.sin((ll.rotY || 0) - face), Math.cos((ll.rotY || 0) - face))) < 0.2 && typeof tripReverse === 'function') {
          state.riding = ll.id; state.ridingMode = 'land'; state.ridingSpeed = 0.5;
          state.botRotY = (ll.rotY || 0) + Math.PI / 2;
          await vehClimbIn(ll);   // (into the cab along the climb, js/vehicles.js: not set into the seat at once)
          state.moodTitle = `Backing the low-loader up to the ${plain(v)}`;
          state.speechBubble = 'Reversing slowly, straight back, watching the ramps in the mirrors.';
          try { await tripReverse(ll, spot, 1.3); } finally {
            state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
            ll.x = Math.round(ll.x * 100) / 100; ll.z = Math.round(ll.z * 100) / 100;
            await vehClimbOut(ll);
            state.targetPos = { ...state.botPos };
          }
        }
        const off = Math.hypot(ll.x - spot.x, ll.z - spot.z), turn = Math.abs(Math.atan2(Math.sin((ll.rotY || 0) - face), Math.cos((ll.rotY || 0) - face)));
        const artic = Math.abs(m.userData.llArtic || 0);
        maintNote('lowloader-reach', { id: v.id, off: +off.toFixed(2), turn: +turn.toFixed(3), artic: +artic.toFixed(3) });
        if (state.riding || off > 2.5 || turn > 0.2 || artic > 0.15) {
          state.speechBubble = `I couldn't line the low-loader up with the ${plain(v)}. I'll try again later.`;
          maintNote('tow-failed', { id: v.id, tow: ll.id, step: 'reach', off: +off.toFixed(2), turn: +turn.toFixed(3), artic: +artic.toFixed(3) });
          return K.fail();
        }
        // 1b. a machine longer than the well: the telescope out first (its rear stays where it was backed to)
        const need = llExtNeed(v, cm);
        if (need === null) {
          state.speechBubble = `The ${plain(v)} is too long even for the low-loader's well opened right out. It stays where it is.`;
          maintNote('lowloader-too-long', { id: v.id });
          return K.fail();
        }
        if (need > llExt(ll) + 0.05 && !(await llTelescope(ll, need, plain))) return K.fail();
        // 2. ramps down (he works the levers at the back of the trailer)
        const rear = (llDeckRear(ll) - 0.8) * HV_U;
        state.moodTitle = `Loading the ${plain(v)} on the low-loader`;
        if (!(await llGoBeside(ll, rear, 1))) { maintNote('lowloader-not-there', { id: v.id, step: 'ramps down', off: +llGoOff.toFixed(2), at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }); return K.fail(); }
        state.speechBubble = 'Pins out, ramps down onto firm ground.';
        await lowloaderRampsTo(ll, 'down', 2600);
        // 3. up the ramps: under its own power with a booster pack on a flat battery, else on the winch
        Object.assign(R, { loadedBack: back });
        let up = true;
        // (the operator stows the boom for the haul before it goes up, so its place on the deck is worked out for
        // the pose it rides in: no jump when it arrives; and the loading is marked in the save, so a reload part way
        // through puts it back where it stood, llResumeLoads)
        llHaulPose(v, cm, true);
        Object.assign(R, { loadingOnto: ll.id, loadFrom: { x: v.x, z: v.z, rotY: v.rotY || 0 } });
        llLive.add(v.id);
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        // (from where it stands now: no jump)
        const path = [{ x: cm.position.x, z: cm.position.z, y: cm.position.y }, ...lowloaderRampPath(ll, v)], rotY = face + (back ? Math.PI : 0);
        const crawl = K.crawl;
        const notThere = step => { maintNote('lowloader-not-there', { id: v.id, step, off: +llGoOff.toFixed(2), at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }); llHaulPose(v, cm, false); delete R.loadingOnto; delete R.loadFrom; llLive.delete(v.id); return K.fail(); };
        if (crawl) {
          if (!(await llGo(boardingSpot(v)))) return notThere('booster and cab');
          state.speechBubble = `${K.ride ? `In the ${plain(v)}'s cab` : `Booster pack on the ${plain(v)}'s flat battery`}. Up the ramps slowly, centred, ${back ? 'backwards, boom to the rear' : 'nose first'}.`;
          state.riding = v.id; state.ridingMode = 'land'; state.ridingSpeed = 0.3;
          state.botRotY = (v.rotY || 0) + Math.PI / 2;   // (it faces the way it stands while he climbs in)
          await vehClimbIn(v);   // (into its cab from beside it, along the climb)
          try { up = await lowloaderMove(ll, v, path, LL_CRAWL_MS, rotY, false); } finally {
            state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
            // (down beside the deck, clear of the rig: its door spot on the deck was 0.6 u inside the rig's own parked
            // footprint, and the next step pushed him out of it, 0.65-0.8 u in a frame, live runs 5, 6 and 8)
            vehClimbStart(v, 'out', state.botPos, llDeckSideSpot(ll, v)); await vehWaitClimb();
            state.targetPos = { ...state.botPos };
          }
        } else {
          if (!(await llGo({ x: path[1].x + ffz * llSideOff(ll), z: path[1].z - ffx * llSideOff(ll) }))) return notThere('winch hook-up');
          state.speechBubble = `Winch cable out to the ${plain(v)}'s tow point, hooked on. Winching it up the ramps, slowly.`;
          up = await lowloaderMove(ll, v, path, LL_WINCH_MS, rotY, true);
        }
        // (something stood in its way and it is back where it was: nothing is loaded)
        if (up === false) { delete R.loadingOnto; delete R.loadFrom; llLive.delete(v.id); maintNote('tow-failed', { id: v.id, tow: ll.id, step: 'up the ramps' }); return K.fail(); }
        ll.load = v.id;
        R.onLowloader = ll.id;
        delete R.loadingOnto; delete R.loadFrom;
        llLive.delete(v.id);
        maintNote('lowloader-loaded', { id: v.id, crawl, back });
        if (!(await llTieDown(ll, v, plain))) { return K.fail(); }
      }
      // (loaded but not chained yet: a reload between the loading and the last chain. The chaining is done again
      // before it moves, never hauled loose)
      if (loaded && !R.tied && !(await llTieDown(ll, v, plain))) { return K.fail(); }
      // 5. to the shop, loaded: slower, wide turns (the trailer cuts in)
      if (!to || !K.foot) return K.fail();
      const type = vehicleTypeFor(ll.name), speed0 = type.speed;
      // It pulls up along the apron in front of the bay (east or west, whichever way is open), driving in straight
      // over the last LL_RUN_IN units; the machine comes off its ramps onto the apron beside the bay, and the
      // garage job moves it the last metres in (MAINT_CRAWL)
      const rampFoot = (llDeckRear(ll) - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U;
      const foot = K.foot;
      let dest = null, via = null, headRot = 0;
      // (K.atGround: the machine itself is to come down onto the spot, not the ramps' foot: it comes off past the foot
      // by lowloaderGroundEnd's length. Live: the ramps' foot on the excavator's spot at the quarry, it came off 6.2 u
      // past it, had to drive back onto the ramps' foot and gave up, 'no-room-to-turn')
      const gl = K.atGround ? parkBody(v, cm).len / 2 + 0.8 * HV_U : 0;
      await llLookOver(foot);   // (again: the loading took minutes)
      // (clear of what is drawn there too; where no heading is, as before)
      const heads = llHeadsAt(foot, K.heads || [0, Math.PI]);
      const poses = (list, run, look, at = foot) => llUnloadPoses(ll, at, gl, list, run, look, v);
      const long = LL_RUN_IN - rampFoot, first = poses(heads, long, true);
      // (let down where the rig stands now: the trailer straight behind it, room for the machine at the ramps' foot, and a way on from there on its own tracks)
      const downHere = async () => {
        const a = ll.rotY || 0, x = ll.x + Math.cos(a) * (rampFoot - gl), z = ll.z - Math.sin(a) * (rampFoot - gl);
        return K.drops && Math.hypot(x - foot.x, z - foot.z) < (K.reach || Infinity) - 1 && Math.abs(m.userData.llArtic || 0) <= 0.2 && !llUnderHall(x, z) && llStandsFree(v, x, z, a + Math.PI / 2) && (await llTracksOn(v, { x, z, r: 1 }, foot)) ? { x, z } : null;
      };
      let P = null;
      if (K.heads && typeof articWayJob === 'function' && typeof drvCell === 'function') {
        // (left on the deck from another time and it could come down here: looked for no longer than LL_DECK_MS. He stood 285 s over it with the paver up there, and let it down here then, BUG-821)
        const brief = loaded && !K.most && K.mustOpen && Boolean(await downHere());
        if (brief) { state.moodTitle = `Looking for a place to let the ${plain(v)} down`.slice(0, 80); state.speechBubble = `The ${plain(v)} is still on the low-loader. Is there room by ${to.name} for the whole rig?`; renderAllUI(); }
        P = await llPlaceFor(ll, v, brief ? Object.assign({}, K, { most: LL_DECK_MS }) : K, foot, gl, { x: ll.x, z: ll.z, h: (ll.rotY || 0) + Math.PI / 2 });
        maintNote('lowloader-unload-place', { id: v.id, way: Boolean(P), rotY: P ? +P.h.toFixed(2) : null, run: P ? Math.round(Math.hypot(P.d.x - P.w.x, P.d.z - P.w.z)) : null });
      }
      // (on the deck, and no place to let it down any more: with it to the rig's own place then, off the road, and from there another time)
      if (!P && K.turns && typeof drvCell === 'function' && typeof homeBayFor === 'function') {
        const bay = homeBayFor(ll), a = bay.rotY || 0;
        state.speechBubble = `There is no way to ${to.name} with the ${plain(v)} just now. It waits on the low-loader, at the rig's own place.`;
        maintNote('lowloader-waits', { id: v.id });
        if (Math.hypot(ll.x - bay.x, ll.z - bay.z) > 2.2) await driveVehicle(ll, { x: bay.x, z: bay.z }, `Taking the ${plain(v)} off the road on the low-loader`, { rotY: a, via: { x: bay.x - Math.cos(a) * LL_RUN_IN, z: bay.z + Math.sin(a) * LL_RUN_IN } });
        return K.fail();
      }
      P = P || first[0] || poses(heads, long, false)[0];
      if (P) { dest = P.d; via = P.w; headRot = P.h; }
      // (no place for it, or no way there for the loaded rig, its nose 12 u from the fuel depot, and the machine is on the deck: down it comes here, and on by itself.
      // It stayed up there for good, every next try the same, 24 u from its own bay, BUG-807, 818)
      const stay = !dest && K.mustOpen ? await downHere() : null;
      if (stay) { dest = { x: ll.x, z: ll.z }; headRot = ll.rotY || 0; maintNote('lowloader-down-here', { id: v.id, at: [+stay.x.toFixed(1), +stay.z.toFixed(1)] }); }
      if (!dest && K.mustOpen) { maintNote('lowloader-no-room', { id: v.id, at: [+foot.x.toFixed(1), +foot.z.toFixed(1)] }); state.speechBubble = `There's no straight open run for the low-loader by ${to.name}. The ${plain(v)} stays where it is.`; return K.fail(); }
      if (!dest) { const h = 0; dest = { x: foot.x - rampFoot, z: foot.z }; via = { x: dest.x - LL_RUN_IN, z: dest.z }; headRot = h; }
      let drove;
      // (still his job: the tow holds isPracticing, js/maintenance.js; run 10 found it cleared by the time of the
      // haul and the place-noticing walk, js/plants.js noticeNewPlaces, took him off across the yard)
      state.isPracticing = true;
      type.speed = speed0 * LL_LOADED_SPEED;
      try { drove = stay ? true : await driveVehicle(ll, dest, `Hauling the ${plain(v)} to ${to.name} on the low-loader`, { rotY: headRot, via }); } finally { type.speed = speed0; }
      maintNote('tow-arrive', { id: v.id, towOff: +Math.hypot(ll.x - dest.x, ll.z - dest.z).toFixed(2), lowloader: true });
      // (there, but across it: let down from there the machine stands 33 u from its place. The heading counts too)
      const askew = K.heads ? Math.abs(Math.sin(((ll.rotY || 0) - headRot) / 2)) > 0.2 : false;
      const short = drove === false || askew || Math.hypot(ll.x - dest.x, ll.z - dest.z) > 4 || Math.abs(m.userData.llArtic || 0) > 0.2;
      // (stopped short with the trailer straight behind it, and the machine can go on from there by itself: down it comes. It stayed on the
      // deck, and every next try stopped at the same place, BUG-572)
      const here = short ? await downHere() : null;
      if (here) maintNote('lowloader-drop-here', { id: v.id, at: [+here.x.toFixed(1), +here.z.toFixed(1)] });
      if (short && !here) {
        state.speechBubble = `The low-loader stopped short of ${to.name}. The ${plain(v)} stays chained on it; I'll finish the haul later.`;
        maintNote('tow-failed', { id: v.id, tow: ll.id, step: 'haul', at: [+ll.x.toFixed(1), +ll.z.toFixed(1)] });
        return K.fail();
      }
      // 6. off again, backwards: ramps down, chains off, down the ramps (on the winch's brake, or crawling)
      const { h: deckH, fx: f2x, fz: f2z } = llDeckLine(ll);
      const rear = (llDeckRear(ll) - 0.8) * HV_U;
      state.moodTitle = stay ? `Letting the ${plain(v)} down again` : `Unloading the ${plain(v)} at ${to.name}`;
      if (!(await llGoBeside(ll, rear, 1))) { maintNote('lowloader-not-there', { id: v.id, step: 'unload ramps down', off: +llGoOff.toFixed(2), at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }); return K.fail(); }
      state.speechBubble = 'Ramps down.';
      await lowloaderRampsTo(ll, 'down', 2600);
      state.speechBubble = 'Chains off, one at a time.';
      await new Promise(r => setTimeout(r, 2200));
      if (m.userData.chains) m.userData.chains.visible = false;
      delete R.tied;
      const ramp = lowloaderRampPath(ll, v), path = [{ x: cm.position.x, z: cm.position.z, y: cm.position.y }, ramp[1], ramp[0], lowloaderGroundEnd(ll, v, ramp)];
      const rotY = deckH + (R.loadedBack ? Math.PI : 0);
      const crawl = K.crawl;
      state.speechBubble = crawl ? `Down the ramps under its own power, slowly.` : `Easing the ${plain(v)} down the ramps on the winch brake.`;
      // (marked in the save: a reload part way down puts it on the ground at the foot of the ramps)
      const groundEnd = path[path.length - 1];
      R.unloadTo = { x: +groundEnd.x.toFixed(2), z: +groundEnd.z.toFixed(2), rotY };
      llLive.add(v.id);
      // (a working machine he drives down himself: from beside the deck into its cab, along the climb, and out
      // again at the foot of the ramps; if he can't get beside it, it comes down on the winch brake instead)
      // (on the side its steps are on: one loaded backwards has them on the rig's other side, and he went up through the excavator, BUG-666)
      const rideDown = K.ride && crawl && ((await llGo(llDeckSideSpot(ll, v))) || (await llGo({ x: cm.position.x + f2z * llSideOff(ll), z: cm.position.z - f2x * llSideOff(ll) })));
      ll.load = null;
      if (rideDown) {
        state.riding = v.id; state.ridingMode = 'land'; state.ridingSpeed = 0.3;
        state.botRotY = (v.rotY || 0) + Math.PI / 2;
        // (it stays up on the deck while he climbs in: it was drawn on the ground until it set off)
        const { x: px, y: py, z: pz } = cm.position, { x: rx, y: ry, z: rz } = cm.rotation;
        llAnim[ll.id] = () => { cm.position.set(px, py, pz); cm.rotation.set(rx, ry, rz); };
        await vehClimbIn(v);
      }
      let down = true;
      try { down = await lowloaderMove(ll, v, path, crawl && (rideDown || !K.ride) ? LL_CRAWL_MS : LL_WINCH_MS, rotY, !(crawl && (rideDown || !K.ride))); } finally {
        llLive.delete(v.id);
        if (rideDown) { state.riding = null; state.ridingMode = null; state.ridingSpeed = 1; await vehClimbOut(v); state.targetPos = { ...state.botPos }; }
      }
      // (something stands at the foot of the ramps and does not go away: it is back on the deck, and comes off another time)
      if (down === false) { ll.load = v.id; R.onLowloader = ll.id; delete R.unloadTo; maintNote('tow-failed', { id: v.id, tow: ll.id, step: 'down the ramps' }); return K.fail(); }
      delete R.onLowloader; delete R.unloadTo;
      // (the ramps go up only once he is at the levers; if he can't get there they stay down until next time)
      if (await llGoBeside(ll, rear, 1)) {
        await lowloaderRampsTo(ll, 'up', 2400);
        // (and the telescope closed again for the road home)
        if (llExt(ll) > 0) await llTelescope(ll, 0, plain);
      } else maintNote('lowloader-not-there', { id: v.id, step: 'unload ramps up', off: +llGoOff.toFixed(2), at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] });
      return 'carried';
    }
// A recovery in progress (the agent's busy watchdog, js/agent.js, leaves his lock flags alone meanwhile: the
// ramps, the winch and the chains keep him standing at the rig for minutes, which it took for a stuck lock)
var llRecovering = false;   // (var: read by js/agent.js keloIsFree, which can run before this file has loaded)
async function lowloaderRecover(v, service) {
      llRecovering = true;
      try { return await llRecoverRun(v, service); } finally { llRecovering = false; }
    }
async function llRecoverRun(v, service) {
      const plain = n => (typeof plainItem === 'function' ? plainItem(n.name) : n.name).toLowerCase();
      const ll = lowloaderFor(v);
      if (!ll && lowloaderFor()) {
        const busy = lowloaderFor(), on = state.vehicles.find(x => x.id === busy.load);
        state.speechBubble = `The low-loader is still carrying the ${on ? plain(on) : 'last machine'}: that one goes in first, then I'll fetch the ${plain(v)}.`;
        maintNote('lowloader-busy', { id: v.id, ll: busy.id, load: busy.load });
        maintTowLater(v);
        return 'tow-failed';
      }
      if (!ll) {
        const asked = lowloaderAsk(v);
        state.speechBubble = `The ${plain(v)} runs on tracks and can't be towed: it has to go on a low-loader, and I don't have one.${asked ? ' I\'ve asked you for one.' : ''} It waits where it is.`;
        maintNote('lowloader-none', { id: v.id, asked });
        v.broken.towRetryAt = Date.now() + worldHoursMs(24);
        return 'no-tow';
      }
      if (typeof readyToOperate === 'function' && !readyToOperate(ll.name, ll)) { maintTowLater(v); return 'no-tow'; }
      const to = maintTowSpot(v, null, service);
      const fuelWhy = await maintTowFuel(ll, v, to);
      if (fuelWhy) { maintNote('tow-no-fuel', { id: v.id, tow: ll.id, why: fuelWhy }); maintTowLater(v); return 'no-fuel'; }
      const m = vehicleMeshes[ll.id], cm = vehicleMeshes[v.id];
      if (!m || !cm) { maintTowLater(v); return 'tow-failed'; }
      const carried = await llCarryRun(v, ll, { rec: v.broken, to, foot: to ? { x: to.x, z: to.z + 6 } : null, heads: LL_TRANSPORT_HEADS, drops: true, turns: true, reach: to && to.lane ? MAINT_CRAWL_LANE : MAINT_CRAWL, crawl: v.broken.part === 'battery', ride: false, plain, fail: () => { maintTowLater(v); return 'tow-failed'; } });
      if (carried !== 'carried') return carried;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      state.speechBubble = `The ${plain(v)} is off the low-loader at ${to.name} for its repair.`;
      Object.assign(v.broken, { towed: true, towedTo: { x: +v.x.toFixed(2), z: +v.z.toFixed(2), ...(to.lane ? { lane: true } : {}) } });
      delete v.broken.towRetryAt;
      maintNote('towed-in', { id: v.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)], to: [to.x, to.z], lowloader: true });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return 'towed';
    }

// --- A working tracked machine moved between sites ------------------------------------------------------
// Jeremiah's rule: a tracked machine (an excavator, a dozer, a paver: js/driving.js DRV_TRACKED) is not driven
// across the island on its tracks. Farther than LL_TRANSPORT_MIN it goes on the low-loader: he drives the
// tractor unit to it, rides the machine up the ramps himself (under its own power, slowly), chains it down,
// drives the rig to the new site and rides it down the ramps there; only the last few metres at each end are
// on its tracks. Its own record on the rig is v.llHaul (llRec), saved: a reload part way through puts it back
// where it stood (llResumeLoads), or carries on with it chained on the deck.
const LL_TRANSPORT_MIN = 60;   // units (37.5 m): farther than this between sites, it goes on the low-loader
const LL_TRANSPORT_HEADS = [0, Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI * 3 / 4, -Math.PI * 3 / 4];
var llHauling = null;   // (the machine on its way: its own short drives on and off the rig are not sent round again)
function llTransportWanted(v, target, opts) {
      if (!v || !target || !Number.isFinite(target.x) || !Number.isFinite(target.z) || v.broken || llHauling === v.id || (typeof state !== 'undefined' && state.riding === v.id)) return false;
      if (v.llHaul && v.llHaul.onLowloader) return true;   // (still chained on the deck: it never drives off it by itself, however near, and whoever wants it there on its own tracks: a practice drive took it off still chained, and the rig had it back as he got out, BUG-817)
      if ((opts && opts.ownPower) || typeof DRV_TRACKED === 'undefined' || !DRV_TRACKED.has(v.kind)) return false;
      return Math.hypot(target.x - v.x, target.z - v.z) > LL_TRANSPORT_MIN;
    }
async function lowloaderTransport(v, to, job) {
      // (the haul holds isPracticing, llCarryRun: left on after a drive that was no job's of his, he was never free again and the paver was not fetched home, BUG-630)
      const held = state.isPracticing;
      llRecovering = true; llHauling = v.id;
      try { return await llTransportRun(v, to, job); } finally { llRecovering = false; llHauling = null; state.isPracticing = held; }
    }
// The land round the place it goes to, looked over before the way there is planned: what was built there since is on the map then
const LL_LAND = 90;
// Room there for the whole machine, by what is drawn: stopped short, the rig let the excavator down into the wall of the rail bridge's ramp
function llStandsFree(v, x, z, h) {
      const cm = vehicleMeshes[v.id]; if (!cm || typeof vsPoseHits !== 'function' || !vsReady()) return true;
      if (typeof vsLookAt === 'function') vsLookAt([{ x, z }], 12);
      const s = drvSize(v, cm); return vsPoseHits(v, x, z, h, { len: s.len, half: s.half, cx: s.cx || 0 }, 0.1) === 0;
    }
async function llLookOver(p) { if (typeof vsLandAgain === 'function') await vsLandAgain(p.x - LL_LAND, p.z - LL_LAND, p.x + LL_LAND, p.z + LL_LAND); }
// Is there a place by the new site that the rig, loaded where this loading place has it, gets in to and out of? Looked for while the machine is brought out, for so long at
// the most (ms). { done, place }. He loaded the paver first and looked then: near a road by the Workshop there is none, he stood for four minutes, gave up with it on
// the deck, and did the same at every try; the road was never paved (BUG-807)
const LL_AHEAD_MS = 90000, LL_DECK_MS = 20000;
function llLookAhead(ll, v, to, place) {
      if (typeof articWayJob !== 'function' || typeof drvCell !== 'function' || !vehicleMeshes[v.id]) return null;
      const A = { done: false, place: null }, q = llLoadSide(v, place, Boolean(place.back)), foot = { x: to.x, z: to.z };
      const K = { foot, atGround: true, heads: LL_TRANSPORT_HEADS, mustOpen: true, drops: true, most: LL_AHEAD_MS }, gl = parkBody(v, vehicleMeshes[v.id]).len / 2 + 0.8 * HV_U;
      A.ready = llPlaceFor(Object.assign({}, ll, { load: v.id }), v, K, foot, gl, { x: q.spot.x, z: q.spot.z, h: q.face + Math.PI / 2, straight: true }).then(P => { A.place = P || null; }, () => { A.failed = true; }).then(() => { A.done = true; return A; });
      return A;
    }
const LL_HAUL_LEAST = 70;   // units: the loading alone takes four minutes
const LL_TRACKS_SHARE = 2 / 3;   // of the way to the site (that haul: 0.73 at the least; the excavator with LA: 0.61)
async function llTransportRun(v, to, job) {
      const plain = n => (typeof plainItem === 'function' ? plainItem(n.name) : n.name).toLowerCase();
      const ll = lowloaderFor(v);
      if (!ll) {
        const busy = lowloaderFor(), on = busy && state.vehicles.find(x => x.id === busy.load);
        if (busy) state.speechBubble = `The low-loader is still carrying the ${on ? plain(on) : 'last machine'}. The ${plain(v)} waits for it.`;
        else {
          const asked = typeof addItemRequest === 'function' && !(state.requestsToUser || []).some(r => !r.fulfilled && r.requestedGear === LOWLOADER_ASK)
            ? (addItemRequest(LOWLOADER_ASK, 'tool', `My ${plain(v)} runs on tracks: to move it to another site it has to go on a low-loader, up the ramps, chained down and driven there.`, 'Machines'), true) : false;
          state.speechBubble = `The ${plain(v)} runs on tracks: it goes to another site on a low-loader, and I don't have one.${asked ? ' I\'ve asked you for one.' : ''} It stays where it is.`;
        }
        maintNote('lowloader-move-none', { id: v.id, busy: Boolean(busy) });
        return false;
      }
      if (typeof readyToOperate === 'function' && !readyToOperate(ll.name, ll)) return false;
      const dest = { x: to.x, z: to.z, name: 'the new site' };
      if (typeof maintTowFuel === 'function') {
        const why = await maintTowFuel(ll, v, dest);
        if (why) { maintNote('lowloader-move-fuel', { id: v.id, ll: ll.id, why }); return false; }
      }
      if (!vehicleMeshes[ll.id] || !vehicleMeshes[v.id]) return false;
      v.llHaul = Object.assign(v.llHaul || {}, { to: { x: +to.x.toFixed(2), z: +to.z.toFixed(2) }, job: String(job || '').slice(0, 80) });
      maintNote('lowloader-move', { id: v.id, ll: ll.id, from: [+v.x.toFixed(1), +v.z.toFixed(1)], to: v.llHaul.to });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      await llLookOver(to);
      // (not on the rig yet: out on its tracks to where the rig can load it, if it can't where it stands)
      let side = null, heading = null, ahead = null;
      if (ll.load !== v.id && !v.llHaul.onLowloader) {
        const place = await llLoadPlace(v, ll, to);
        // (none, or only so far off that it is most of the way to the site on its tracks already: all the way on its tracks then, as the
        // excavator to the dig. It stayed where it was and the road was never built, or went 160 u to be hauled 60, BUG-572. At half the way
        // the excavator with LA, 156 of 255 u from its loading place, crawled all of it: the rig hauls it the rest)
        // (nor out to a place to be hauled less than LL_HAUL_LEAST from there: the excavator crawled 84 u to one beside the rail bridge for a haul of 61, and the
        // loaded rig could not turn out of that yard)
        if (!place || Math.hypot(place.x - v.x, place.z - v.z) > Math.hypot(to.x - v.x, to.z - v.z) * LL_TRACKS_SHARE || (place.move && Math.hypot(to.x - place.x, to.z - place.z) < LL_HAUL_LEAST)) {
          state.speechBubble = `There's no open ground near the ${plain(v)} for the low-loader to load it, so it goes there on its own tracks. Slowly.`;
          maintNote('lowloader-no-load-place', { id: v.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)] });
          delete v.llHaul;
          return true;
        }
        ahead = llLookAhead(ll, v, to, place);
        if (place.move) {
          maintNote('lowloader-load-place', { id: v.id, at: [+place.x.toFixed(1), +place.z.toFixed(1)], rotY: +place.rotY.toFixed(2) });
          if ((await driveVehicle(v, { x: place.x, z: place.z }, `Bringing the ${plain(v)} out to where the low-loader can load it`, { rotY: place.rotY, ownPower: true })) === false) { delete v.llHaul; return false; }
        }
        side = place.back ? 'back' : 'front';
        // (it stands the other way round from the place's heading (live: its turn there failed, 'manoeuvre-failed',
        // and it stood facing east, so the rig went east, 76 u off the route grid, and could not set off): the other
        // end goes up first, and the rig stands where the search placed it, its run-in the one checked)
        const dh = Math.atan2(Math.sin((v.rotY || 0) - place.rotY), Math.cos((v.rotY || 0) - place.rotY));
        heading = place.rotY + (Math.abs(dh) > Math.PI / 2 ? Math.PI : 0);
        if (Math.abs(dh) > Math.PI / 2) { side = side === 'back' ? 'front' : 'back'; maintNote('lowloader-load-flip', { id: v.id, dh: +dh.toFixed(2), side }); }
        else if (Math.abs(dh) > 0.5) maintNote('lowloader-load-heading', { id: v.id, dh: +dh.toFixed(2) });
      }
      const r = await llCarryRun(v, ll, { rec: v.llHaul, to: dest, foot: { x: to.x, z: to.z }, atGround: true, heading, heads: LL_TRANSPORT_HEADS, mustOpen: true, drops: true, crawl: true, ride: true, plain, side, ahead, fail: () => 'failed' });
      if (r === 'tracks') { delete v.llHaul; if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); return true; }   // (no place to let it down: all the way by itself)
      // (stopped part way: still chained on the deck, the record stays and the next move carries on from there;
      // anything else, it is where it stood and the record goes)
      if (r !== 'carried') {
        if (v.llHaul && !v.llHaul.onLowloader) delete v.llHaul;
        maintNote('lowloader-move-failed', { id: v.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)] });
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        return false;
      }
      delete v.llHaul;
      llLastRig = ll.id;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      maintNote('lowloader-moved', { id: v.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)], to: [+to.x.toFixed(1), +to.z.toFixed(1)] });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// Where it goes up the ramps: where it stands if the rig can load it there (the rig's straight run-in, from the
// ramps' foot to LL_RUN_IN past the loading spot, on open ground, and a forward route for the rig to it), else the
// nearest open place within LL_LOAD_REACH, which he drives it to on its tracks first. A machine park bay is too tight
// for a 15.4 m rig: live, the rig sent into the park stuck on its run-in, beside the workshop and south of the park.
const LL_LOAD_REACH = 72, LL_LOAD_FAR = 156, LL_FAR_TRIES = 14;   // units; far: only where nothing nearer will do
const LL_LOAD_ARTIC = typeof LL_ARTIC !== 'undefined' && LL_ARTIC ? Object.assign({}, LL_ARTIC, { planWidth: LL_ARTIC.planWidth * 2 }) : null;
const LL_TIGHT_COST = 400;   // (a place the rig only gets to along a way it does not wholly fit: the last choice)
var llLoadPlaceMaxMs = 0;   // (the longest single route check, for the live measure)
// With a destination: as a driver loads for the road, the rig should already face its way out. A rig that would
// set off away from the destination pays LL_TURN_COST more (up to that, scaled by how far round it would have to
// come): live, a rig loaded facing east in the north yard for a haul west had nowhere to turn round loaded and
// stood ('tow-failed' 'haul'). Every heading is tried at each place, not only the first that fits.
const LL_TURN_COST = 240;
function llTurnCost(face, from, dest) {
      if (!dest || !Number.isFinite(dest.x) || !Number.isFinite(dest.z)) return 0;
      const dx = dest.x - from.x, dz = dest.z - from.z, d = Math.hypot(dx, dz);
      if (d < 1) return 0;
      const c = (Math.cos(face) * dx - Math.sin(face) * dz) / d;   // (the rig's forward is (cos, -sin) of its heading)
      return LL_TURN_COST * (1 - c) / 2;
    }
// Ground a rig's straight run may use: never the runway and its taxiway (js/agent.js runwayKeepOff moves any drive
// target off them, so a run-in ending there was turned aside at its via: live, the rig stalled 2 u past it)
function llOffRunway(x, z) {
      return typeof onRunwayReserve !== 'function' || (typeof runwayJobActive !== 'undefined' && runwayJobActive) || !onRunwayReserve(x, z, 1);
    }
// Under the roof of one of his halls: no place to load a machine. Only the walls are listed as in the way, not the floor, so a point a metre
// inside the big hangar's front wall counted as open ground, and the bulldozer drove against that wall for good (BUG-572)
function llUnderHall(x, z, pad = 1) {
      return [typeof NORTH_HANGAR !== 'undefined' && NORTH_HANGAR, typeof GARAGE_HALL !== 'undefined' && GARAGE_HALL, typeof WORKSHOP_HANGAR !== 'undefined' && WORKSHOP_HANGAR]
        .some(H => H && Math.abs(x - H.x) < H.w / 2 + pad && Math.abs(z - H.z) < H.d / 2 + pad);
    }
// Is this way more to the side of machine v than ahead of it or behind, once it is its own length off?
function llSetsOffAside(v, way, len) {
      let x = v.x, z = v.z, left = len;
      for (const p of way) { const L = Math.hypot(p.x - x, p.z - z); if (L >= left) { x += (p.x - x) * left / L; z += (p.z - z) * left / L; break; } left -= L; x = p.x; z = p.z; }
      return Math.abs(Math.sin(Math.atan2(-(z - v.z), x - v.x) - (v.rotY || 0))) > 0.8;
    }
async function llLoadPlace(v, ll, dest, look = true, plain = false, far = false) {
      const cm = vehicleMeshes[v.id], vb = typeof parkBody === 'function' ? parkBody(v, cm) : { len: 7, cx: 0 };
      const rampFoot = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U;
      // (open as the drive itself sees it, js/driving.js drvSpotBlocked: ground it can't use, anything solid, another
      // machine; the rig's width either side of the line. Without the driving code: open ground)
      const me = typeof drvSpotBlocked === 'function' && typeof drvSize === 'function' && vehicleMeshes[ll.id] ? drvSize(ll, vehicleMeshes[ll.id]) : null;
      const half = me ? me.half + 0.3 : 2.2;
      // (the same tests as drvSpotBlocked, with the other machines listed once and each spot (to 0.5 u) worked out once)
      const others = me && typeof drvOtherVehicles === 'function' ? drvOtherVehicles(me) : [], memo = new Map();
      const asRig = f => { const was = typeof railBridgeForMotor === 'function' && railBridgeForMotor(true); try { return f(); } finally { if (typeof railBridgeForMotor === 'function') railBridgeForMotor(was); } };
      const by = me && typeof worldObstacles !== 'undefined' ? typeof obstacleSquares === 'function' ? obstacleSquares(worldObstacles, 0.4) : () => worldObstacles : null, blocked = (x, z) => !llOffRunway(x, z) || llBadGround(x, z) || (by !== null && by(x, z).some(o => !(o.parkedMachine && (o.parkedMachine === ll.id || o.parkedMachine === v.id)) && obstacleProbe(o, x, z).d < 0.4)) || others.some(b => drvInBox(b, x, z, 0.4));
      const open1 = (x, z) => {
        if (!me) return llOffRunway(x, z) && (typeof openGroundAt === 'function' ? openGroundAt(x, z, 2.2) : (typeof obstacleClearAt !== 'function' || obstacleClearAt(x, z, 2.2)));
        const k = Math.round(x * 2) * 100003 + Math.round(z * 2);
        let r = memo.get(k);
        if (r === undefined) { r = !asRig(() => blocked(x, z)); memo.set(k, r); }
        return r;
      };
      // (room for all of the machine where it is to stand, not only for its middle: with LA the excavator was sent to a place 3.6 u from the parked
      // paver, "the way is blocked", BUG-547)
      const stands = (c, h) => {
        const hx = Math.cos(h), hz = -Math.sin(h), hw = vb.half || 1.5 * HV_U;
        // (nor on what is drawn and in no list: the paver's place beside Pass Road was right on a street lamp, at (67.9, -66), and it was held there)
        if (look) for (let t = vb.cx - vb.len / 2 + hw; t <= vb.cx + vb.len / 2 - hw + 1.4; t += 1.5) if (llDrawnNear(ll, c.x + hx * t, c.z + hz * t, hw + 0.2, true)) return false;
        for (let t = vb.cx - vb.len / 2; ; t = Math.min(t + 1.5, vb.cx + vb.len / 2)) { for (const sd of [0, -1, 1]) if (!open1(c.x + hx * t + hz * sd * hw, c.z + hz * t - hx * sd * hw)) return false; if (t >= vb.cx + vb.len / 2 - 1e-6) return true; }
      };
      const route = typeof articRoute === 'function' && LL_ARTIC;
      // (the machine at c facing h, up the ramps front first, or back first; as llCarryRun plans it)
      const fits = (c, h, back) => {
        const face = back ? h + Math.PI : h, fx = Math.cos(face), fz = -Math.sin(face);
        const ahead = (back ? -(vb.cx - vb.len / 2) : vb.cx + vb.len / 2) + 1.5 * HV_U - rampFoot;
        const spot = { x: c.x + fx * ahead, z: c.z + fz * ahead }, foot = { x: spot.x + fx * rampFoot, z: spot.z + fz * rampFoot };
        // (to the tractor's nose and a little past it at the run-in's end, not only to its origin: live, the screen's
        // run-in ended 6 u short of a wall, the nose clipped it, and the rig gave up 3 u off its line, 'no-room-for-the-rig')
        const run = -rampFoot + 6 + LL_RUN_IN + LL_NOSE;
        // (every 1.2 u: at 3 u a step a wall 0.6 thick was stepped over)
        for (let k = 2; k <= run; k += 1.2) for (const sd of me ? [0, -1, 1] : [0]) if (!open1(foot.x + fx * k + fz * sd * half, foot.z + fz * k - fx * sd * half)) return false;
        if (look && !llRunClear(ll, { x: foot.x + fx * 2, z: foot.z + fz * 2 }, face, run - 2)) return false;
        const via = { x: spot.x + fx * 6, z: spot.z + fz * 6 };
        // (the loaded leg is planned from the run-in's end: farther off the route grid than the driving's grid exit
        // reaches (js/driving.js DRV_EXIT_LEAD), it has no way on. Live: loaded at (126.2,-161) facing east, the rig
        // stood at (164,-161), 76 u past the grid's edge, and stopped at once, 'stuck')
        const end = { x: via.x + fx * LL_RUN_IN, z: via.z + fz * LL_RUN_IN };
        if (typeof pathOffGrid === 'function' && typeof pathGridEdge === 'function' && typeof DRV_EXIT_LEAD === 'number' && pathOffGrid(end)) {
          const e = pathGridEdge(end);
          if (Math.hypot(e.x - end.x, e.z - end.z) > DRV_EXIT_LEAD) return false;
        }
        return { via, face, spot };
      };
      // (with room for the trailer cutting in on the turns: articRoute checks the centre line at planWidth). The
      // route's length: its points are 8 units apart
      // (the machine is driven to its place before the rig comes: planned with it standing there, not where it is
      // now. Live, a route planned past its old spot was shut by it at the new one: 'artic-route-none' at the cab)
      let hair = false, spare = null;   // (hair: into the pose, but on along the run-in only by a hair or not at all. Such a place is taken where there is no better one)
      const routeLen = async (q, c) => {
        hair = false;
        if (!route) return 1;
        const hx = Math.cos(c.rotY || 0), hz = -Math.sin(c.rotY || 0), r = (vb.half || 1.5 * HV_U), at = [];
        for (let t = -vb.len / 2; t <= vb.len / 2 + 1e-6; t += r) at.push({ x: c.x + hx * ((vb.cx || 0) + t), z: c.z + hz * ((vb.cx || 0) + t), r });
        if (far) {   // (all of the way searched, tractor and trailer, as js/lowloader.js articWholeWay will drive it)
          const from = { x: ll.x, z: ll.z, h: (ll.rotY || 0) + Math.PI / 2, straight: !ll.trailerYaw }, goal = { x: q.via.x, z: q.via.z, h: q.face + Math.PI / 2, on: LL_RUN_IN }, room = articRoom(Object.assign({}, ll, { load: v.id }), from, [goal]);
          const way = await articInSlices(articWayJob(ll, LL_ARTIC, from, goal, [goal], (x, z) => (at.some(o => Math.hypot(o.x - x, o.z - z) < o.r + LL_ROUND) ? 0 : room(x, z)), undefined, LL_WAY_LOOKS));
          hair = way.hair !== undefined;
          return way.length ? way.dense.length : false;
        }
        const pts = await articRouteSlow(ll, plain ? LL_ARTIC : LL_LOAD_ARTIC, { x: ll.x, z: ll.z, h: (ll.rotY || 0) + Math.PI / 2 }, { x: q.via.x, z: q.via.z, h: q.face + Math.PI / 2, on: LL_RUN_IN }, { skip: v.id, extra: at });
        return pts.length ? pts.length * 8 + (pts.tight ? LL_TIGHT_COST : 0) : false;
      };
      // The place with the least rig route plus twice the machine's own drive to it: a long winding route for the rig
      // into a tight corner (live: 198 u into the machine park, clipping the workshop's corner) loses to a short one in
      // the open with the machine driven a little further on its tracks
      // (the open lines first, which is quick; the routes, which are not, best first by the least they could cost: a
      // route is never shorter than the straight line to it. All of them at once held the page 7 s, live)
      const a = v.rotY || 0, cands = [];
      const add = (c, h, back, r) => {
        if (r > 0 && (llUnderHall(c.x, c.z) || !stands(c, h))) return false;
        const q = fits(c, h, back);
        if (q) { const t = llTurnCost(q.face, q.via, dest); cands.push({ x: c.x, z: c.z, rotY: h, back, move: r > 0, r, q, t, lb: 2 * r + t + Math.hypot(q.via.x - ll.x, q.via.z - ll.z) }); }
        return Boolean(q);
      };
      // (far off nobody knows the place: with room for the machine to turn round on it. Beside the fuel depot's roof it stuck)
      const roomy = far ? articRoom(v, { x: v.x, z: v.z }, [{ x: ll.x, z: ll.z }], vb.len / 2 + 0.5) : null;
      // (a few ms of a frame, then the next: all of the places in one go held the picture for 0.8 s, and once for 7.7)
      let t1 = performance.now();
      const rest = async () => { if (performance.now() - t1 < ARTIC_SLICE_MS || typeof keloNextFrame !== 'function') return; await keloNextFrame(); t1 = performance.now(); };
      for (const back of [false, true]) add(v, a, back, 0);
      for (let r = 12; r <= (far ? LL_LOAD_FAR : LL_LOAD_REACH); r += 12) {
        for (let i = 0, n = far ? 40 : 8; i < n; i++) {
          await rest();
          const c = { x: v.x + Math.cos(i * 2 * Math.PI / n) * r, z: v.z + Math.sin(i * 2 * Math.PI / n) * r };
          if (!open1(c.x, c.z) || (roomy && !roomy(c.x, c.z))) continue;
          // (toward a destination, the one heading at each place that sets off most nearly its way: every heading
          // as its own candidate made the search 8 times longer, 11.8 s live)
          if (!dest) { for (const h of LL_TRANSPORT_HEADS) { if (add(c, h, false, r)) break; await rest(); } continue; }
          const order = LL_TRANSPORT_HEADS.slice().sort((p, q) => llTurnCost(p, c, dest) - llTurnCost(q, c, dest));
          for (const h of order) { if (add(c, h, false, r) && !far) break; await rest(); }
        }
      }
      // (far: where the rig has the room to line up counts most, near its own place; of places close together one is tried)
      if (far) cands.forEach(c => { c.lb = c.t + 0.5 * c.r + 2 * Math.hypot(c.q.via.x - ll.x, c.q.via.z - ll.z); });
      cands.sort((p, q) => p.lb - q.lb);
      if (far) for (let i = 0; i < cands.length; i++) for (let k = cands.length - 1; k > i; k--) if (cands[k].rotY === cands[i].rotY && Math.hypot(cands[k].x - cands[i].x, cands[k].z - cands[i].z) < 15) cands.splice(k, 1);
      if (far) maintNote('lowloader-far-places', { n: cands.length, first: cands.slice(0, 3).map(c => [c.x, c.z, c.rotY].map(q => +q.toFixed(1))) });
      // (a way that sets off sideways from a machine in its bay with no room to turn round there is none: in the Machine Park the excavator was
      // sent to a place straight east of it, turned against its neighbour until it gave up, and was not hauled)
      let tight = null;
      const getsOut = way => {
        if (!way || !way.length) return way !== null;
        // (only in its bay, its neighbours beside it: beside the garage hall it does get round, and was hauled from there)
        const bay = tight === null && typeof homeBayFor === 'function' ? homeBayFor(v) : null;
        if (tight === null) tight = Boolean(bay) && Math.hypot(v.x - bay.x, v.z - bay.z) < 3 && typeof articRoom === 'function' && !articRoom(v, { x: v.x, z: v.z }, [{ x: v.x, z: v.z }], vb.len / 2 + 0.5)(v.x + Math.cos(a) * (vb.cx || 0), v.z - Math.sin(a) * (vb.cx || 0));
        return !tight || !llSetsOffAside(v, way, vb.len);
      };
      let best = null, tries = 0;
      for (const c of cands) {
        if ((best && c.lb >= best.cost) || (far && (best || tries++ >= LL_FAR_TRIES)) || (!far && spare && !best && tries++ >= LL_FAR_TRIES)) break;
        // (a frame between route checks: they are tens to hundreds of ms each)
        const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
        const L = await routeLen(c.q, c), byHair = hair;
        if (byHair && spare) continue;
        if (typeof performance !== 'undefined') llLoadPlaceMaxMs = Math.max(llLoadPlaceMaxMs, performance.now() - t0);
        if (typeof keloNextFrame === 'function' && cands.length > 1) await keloNextFrame();
        // (and the machine gets there on its own tracks: with LA he was sent to a place beside the parked paver, "the way is blocked", BUG-547;
        // and on from there with the machine on it: it loaded the excavator in the garage yard and did not get out of it again, BUG-337)
        if (L !== false && (!best || L + 2 * c.r + c.t < best.cost) && (!c.move || typeof drvPlanFor !== 'function' || getsOut(await drvPlanFor(v, c)))) {
          // (plain: a place it does not get on from is kept too, but looked past: the paver was loaded beside the rig's own place and stood there on its deck)
          const on = !look || await llWayOn(ll, c.q, dest, v);
          if (!on && !plain) continue;
          const p = { x: c.x, z: c.z, rotY: c.rotY, back: c.back, move: c.move, cost: L + 2 * c.r + c.t }; if (byHair || !on) spare = spare || Object.assign(p, { spare: true }); else best = p;
        }
      }
      // (no way twice as wide as the rig to any of them: then one it fits along with its whole body, which articRoute looks at. The paver
      // in the machine park was refused at once, for the lane north of the Workshop is no wider: BUG-283.
      // Last the open ground farther off, all of the rig's way there searched: with LA the yard is all lanes with one end, and the machine
      // tracks out to the field, BUG-480)
      best = best || spare;
      if (best || plain || !LL_ARTIC) return best;
      const near = await llLoadPlace(v, ll, dest, look, true);
      if (near && !near.spare) return near;
      const off = await llLoadPlace(v, ll, dest, look, true, true);
      return off && !off.spare ? off : near || off;
    }
// The empty rig back to its place once the machine is off and on its spot: he walks back to the cab and drives it
// through its place (in straight from behind, as returnVehicleHome does). Not left standing at the site: the quarry
// job never sends a vehicle home (js/vehicles.js scheduleReturnHome)
var llLastRig = null;
// Its ramps still down (the machine it let down stood between him and the levers): up now, before it drives
async function llRampsUp(ll) {
      const m = vehicleMeshes[ll.id], u = m && m.userData;
      if (!u || !u.ramps || !u.ramps.rotation || u.ramps.rotation.z < LL_RAMP.up + 0.1) return true;
      const fx = Math.cos(ll.rotY || 0), fz = -Math.sin(ll.rotY || 0), rear = (llDeckRear(ll) - 0.8) * HV_U, side = llSideOff(ll);
      for (const k of [1, -1]) {
        if (!(await llGo(llClearSide({ x: ll.x + fx * rear + fz * side * k, z: ll.z + fz * rear - fx * side * k }, fz * k, -fx * k)))) continue;
        await lowloaderRampsTo(ll, 'up', 2400);
        return !(llExt(ll) > 0) || llTelescope(ll, 0);
      }
      maintNote('lowloader-not-there', { id: ll.id, step: 'ramps up before the road home', off: +llGoOff.toFixed(2) });
      return false;
    }
// No way home from where it is at all: it does not stay in the way. To the nearest open ground it does get to where all of it stands clear of every road and
// of the works, and it is fetched from there another time (js/vehicles.js scheduleReturnHome). BUG-588: left on the road it held the mixer, and the road was
// never built
const LL_ASIDE = { near: 24, far: 130, step: 12, off: 7, tries: 3 };   // units (off: from the edge of a road he builds: his machines pass there)
function llClearOfWorks(x, z) {
      const c = typeof drvCell === 'function' ? drvCell(x, z) : -1;
      if (c >= 0 && typeof drvRoads === 'function' && drvRoads()[c]) return false;
      return !(state.worldEdits || []).some(e => e.type === 'road' && Number.isFinite(e.toX) && typeof segDist === 'function' && segDist(x, z, e) < (e.width || 5.6) / 2 + LL_ASIDE.off);
    }
function llStandsClear(ll, x, z, h) {
      for (let a = 3.8 * LL_U; a >= llDeckRear(ll) * LL_U; a -= 2) if (!llClearOfWorks(x + Math.sin(h) * a, z + Math.cos(h) * a)) return false;
      return true;
    }
async function llAside(ll, tries = 1) {
      if (ll.load || typeof articWayJob !== 'function' || typeof drvCell !== 'function') return false;
      const h = (ll.rotY || 0) + Math.PI / 2, from = { x: ll.x, z: ll.z, h };
      if (llStandsClear(ll, ll.x, ll.z, h)) { maintNote('lowloader-aside', { ll: ll.id, at: [+ll.x.toFixed(1), +ll.z.toFixed(1)], moved: false }); return true; }
      const spots = [];
      for (let r = LL_ASIDE.near; r <= LL_ASIDE.far; r += LL_ASIDE.step) for (let k = 0; k < 16; k++) { const p = { x: ll.x + Math.cos(k * Math.PI / 8) * r, z: ll.z + Math.sin(k * Math.PI / 8) * r }; if (llClearOfWorks(p.x, p.z) && drvCell(p.x, p.z) >= 0 && !(typeof inTownNoVehicles === 'function' && inTownNoVehicles(p.x, p.z, LL_DRAWN))) spots.push(p); }
      const blind = [], room = articRoom(ll, from, spots, LL_ROUND, llHighEmpty(ll)), A = LL_ARTIC.sized(ll);
      for (const p of spots) {
        if (room(p.x, p.z) < 2) continue;
        const way = await articWayLooked(() => articWayJob(ll, A, from, { x: p.x, z: p.z, near: 3 }, [p], articRoom(ll, from, [p], LL_ROUND, llHighEmpty(ll)), undefined, LL_WAY_LOOKS)), e = way[way.length - 1];
        // (as it comes to stand at the end of that way, its trailer near enough in line)
        if (!e) { if (blind.length < LL_ASIDE.tries - 1 && !blind.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 30) && [0, 1, 2, 3].every(k => llStandsClear(ll, p.x, p.z, k * Math.PI / 2))) blind.push(p); continue; }
        if (!llStandsClear(ll, e.x, e.z, e.h)) continue;
        await driveVehicle(ll, { x: e.x, z: e.z }, 'Taking the low-loader out of the way of the work', { oneOf: true });
        const clear = llStandsClear(ll, ll.x, ll.z, (ll.rotY || 0) + Math.PI / 2);
        maintNote('lowloader-aside', { ll: ll.id, at: [+ll.x.toFixed(1), +ll.z.toFixed(1)], moved: true, clear });
        if (clear || tries >= LL_ASIDE.tries) return clear;
        return llAside(ll, tries + 1);
      }
      // (none ahead of it: to one it may get to once it has backed out)
      if (tries < LL_ASIDE.tries) for (const p of blind) { await driveVehicle(ll, p, 'Taking the low-loader out of the way of the work', { oneOf: true }); if (llStandsClear(ll, ll.x, ll.z, (ll.rotY || 0) + Math.PI / 2)) { maintNote('lowloader-aside', { ll: ll.id, at: [+ll.x.toFixed(1), +ll.z.toFixed(1)], moved: true, clear: true }); return true; } }
      maintNote('lowloader-aside-none', { ll: ll.id, at: [+ll.x.toFixed(1), +ll.z.toFixed(1)] });
      return false;
    }
async function llRigHome(ll) {
      llLastRig = null;
      if (!ll || ll.load || typeof homeBayFor !== 'function') return false;
      const bay = homeBayFor(ll);
      if (!bay || Math.hypot(ll.x - bay.x, ll.z - bay.z) < 2.2) return false;
      await llRampsUp(ll);
      const ax = Math.cos(bay.rotY || 0), az = -Math.sin(bay.rotY || 0);
      maintNote('lowloader-home', { ll: ll.id, from: [+ll.x.toFixed(1), +ll.z.toFixed(1)], to: [bay.x, bay.z] });
      const ok = await driveVehicle(ll, { x: bay.x, z: bay.z }, 'Taking the low-loader back to its place', { rotY: bay.rotY, via: { x: bay.x - ax * LL_RUN_IN, z: bay.z - az * LL_RUN_IN } });
      const off = Math.hypot(ll.x - bay.x, ll.z - bay.z), turn = Math.abs(Math.atan2(Math.sin((ll.rotY || 0) - bay.rotY), Math.cos((ll.rotY || 0) - bay.rotY)));
      maintNote('lowloader-parked', { ll: ll.id, ok: ok !== false, off: +off.toFixed(2), turn: +turn.toFixed(3) });
      const home = ok !== false && off < 2.2 && turn < 0.2;
      if (!home && off > LL_RUN_IN) { await llAside(ll); if (typeof scheduleReturnHome === 'function') scheduleReturnHome(ll); }
      return home;
    }
// Does v stand as near to a place that something fixed takes as a drive counts as there (js/vehicles.js DRIVE_BESIDE)?
function llBesideTaken(v, target, opts) {
      const m = vehicleMeshes[v.id];
      if (!m || (opts && (Number.isFinite(opts.rotY) || opts.via)) || typeof drvSize !== 'function' || typeof worldObstacles === 'undefined' || typeof DRIVE_BESIDE !== 'number') return false;
      if (Math.hypot(v.x - target.x, v.z - target.z) > DRIVE_BESIDE) return false;
      const half = drvSize(v, m).half;
      if (!worldObstacles.some(o => !o.parkedMachine && !o.drawn && obstacleProbe(o, target.x, target.z).d < half)) return false;
      maintNote('lowloader-beside', { id: v.id, off: +Math.hypot(v.x - target.x, v.z - target.z).toFixed(1) });
      if (typeof scheduleReturnHome === 'function') scheduleReturnHome(v);
      return true;
    }
// Has v, just let down, so far to go still and so much to turn for it that the rig is in its way? (On the spot itself it only shifts a little)
const LL_TURNS = { off: 8, by: 0.6 };   // units, radians
function llTurnsBeside(v, target) {
      const dx = target.x - v.x, dz = target.z - v.z, a = Math.atan2(-dz, dx) - (v.rotY || 0);
      return Math.hypot(dx, dz) > LL_TURNS.off && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > LL_TURNS.by;
    }
// Every drive of a tracked machine farther than that goes this way; the last metres on its own tracks
if (typeof driveVehicle === 'function') {
  const llBaseDrive = driveVehicle;
  driveVehicle = async function (v, target, label, opts) {
      if (llTransportWanted(v, target, opts)) {
        if (typeof vehDriveRunning !== 'undefined' && vehDriveRunning) return false;
        llLastRig = null;
        if (!(await lowloaderTransport(v, target, label))) return false;
        // (let down beside a place that is taken, a wall 2 u from it: that is as near as it gets. Driven on, the paver turned in the corner of the
        // garage hall until it stood wedged there, the haul was "not there" and it did not get out again for the way home)
        const beside = llBesideTaken(v, target, opts), last = () => driveVehicle(v, target, label, Object.assign({}, opts || {}, { ownPower: true })), off = () => Math.hypot(v.x - target.x, v.z - target.z);
        // (let down away from its place and facing another way: it would turn round beside the rig's tail, and the paver got free there or not by a hand's
        // breadth, BUG-630. The rig goes home first)
        const first = !beside && !(opts && opts.keepRig) && llTurnsBeside(v, target) && state.vehicles.find(x => x.id === llLastRig);
        if (first) await llRigHome(first);
        let r = beside || await last();
        // (opts.keepRig: the caller has more to do at the machine first, and sends the rig home itself, llRigHome)
        if (!(opts && opts.keepRig)) {
          const rig = state.vehicles.find(x => x.id === llLastRig);
          if (!first) await llRigHome(rig);
          // (the rig itself stood in the way of the last metres: once more, now that it is gone. The excavator stayed 1.7 u short, and no ditch was dug, BUG-572)
          if (!beside && !first && rig && r === false && !v.broken && off() < LL_TRANSPORT_MIN && Math.hypot(rig.x - v.x, rig.z - v.z) > 20) r = await last();
        }
        return r;
      }
      return llBaseDrive(v, target, label, opts);
    };
}

// A low-loader arrives: a tracked machine waiting for one is looked at again straight away
if (typeof registerVehicle === 'function') {
  const llBaseRegister = registerVehicle;
  registerVehicle = function (name) {
    const v = llBaseRegister(name);
    if (v && v.kind === 'lowloader') (state.vehicles || []).forEach(o => { if (o.broken && typeof MAINT_TRACKED !== 'undefined' && MAINT_TRACKED.has(o.kind)) delete o.broken.towRetryAt; });
    return v;
  };
}
// Its parking place: too long for any Machine Park bay (15.4 m), it stands on the open ground west of the Workshop's
// north building, heading east, as a drive-through place: straight in from the west, and out ahead with room for its
// wide turn north to the yard street. (At (40, -86) the bay for the Haas VS-3 was built over it: every route from there
// began inside a wall and it never left.) A rig saved at the old place is set at the new one when the game is loaded.
const LL_PARK = [[-5, -84, 0]], LL_PARK_OLD = [40, -86];
// (with LA the railway shuts that ground off: the one way out was west over the bridge, 24 u circle and all, and every machine it is for
// stands on the other side. Its place is in the open field west of the yard's street then, beside Bridge Lane, BUG-480)
const LL_PARK_LA = [[-45, -140, 0]];
function llPark() { return typeof laExpansionOn === 'function' && laExpansionOn() ? LL_PARK_LA : LL_PARK; }
// Parked at a place that is not its own any more (loaded so, or LA has just come or gone)
function llLeaveOldPark() {
      const P = llPark()[0], other = llPark() === LL_PARK ? LL_PARK_LA[0] : LL_PARK[0];
      for (const v of state.vehicles || []) {
        if (v.kind !== 'lowloader' || v.load || state.riding === v.id || ![LL_PARK_OLD, other].some(q => Math.hypot(v.x - q[0], v.z - q[1]) < 3)) continue;
        Object.assign(v, { x: P[0], z: P[1], rotY: P[2], trailerYaw: 0 });
        const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
        if (m && m.userData) { m.userData.llAxle = null; m.userData.llArtic = 0; }
      }
    }
window.addEventListener('DOMContentLoaded', () => setTimeout(llLeaveOldPark, 50));
window.addEventListener('kelo:la', () => { llLeaveOldPark(); if (typeof renderVehicles3D === 'function') renderVehicles3D(); });
if (typeof parkingSlotsFor === 'function') {
  const llBaseSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name = '') { return type && type.kind === 'lowloader' ? llPark() : llBaseSlots(type, name); };
}
