'use strict';
// Kelo-1 in every real Blender cab (GEMINI.md section 3 "Real cab interiors"; js/kelo-cab.js). The anchors
// are read from each assets/models/vehicles/*.glb itself (mark_* nodes, the vehicles-models machine's), set
// on a vehicle the way js/vehicleglb.js does (userData.anchors in units, controls on their own pivots, the
// excavator's on its house with userData.anchorOn), and Kelo's real pose code runs frame by frame: he climbs
// in, drives (controls moving, braking), and climbs out. Measured per cab: the seat slid on its rail so his
// legs reach, hip joints on the H-point, each hand on its own side's grip, each foot on its own side's pedal or
// the heel rest (never crossed), every step on the way up, the grab handle, and no snapping.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

// The GLB's nodes (metres), model frame: name -> { t, r, s, children }
function glbNodes(file) {
  const b = fs.readFileSync(file), len = b.readUInt32LE(12);
  return JSON.parse(b.slice(20, 20 + len).toString()).nodes;
}

// (canoe, kayak, mixer and dozer: on fix/std-blender-vehicles until it merges; skipped without the GLB. The rowboat:
// he rows facing the stern (Jeremiah, 2026-12-15: "Face the back like a real rower"), its H-point turned to the stern
// on fix/std-blender-vehicles aef1eaa; skipped with an older rowboat.glb, whose H-point faces the bow)
const CABS = ['dumptruck', 'combine', 'graintruck', 'tractor4wd', 'tractor', 'excavator', 'roller', 'tandemroller', 'forklift', 'pickup', 'helicopter', 'snowmobile', 'ultralight',
  'canoe', 'kayak', 'mixer', 'dozer', 'rowboat', 'grader', 'paver', 'lowloader', 'wrecker'];
// The seat meshes' own triangles (metres, a list of corners), for how his legs lie on the cushion
function glbSeats(file) {
  const b = fs.readFileSync(file), len = b.readUInt32LE(12), g = JSON.parse(b.slice(20, 20 + len).toString()), bin = 28 + len, out = {};
  const read = i => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = a.type === 'VEC3' ? 3 : 1, size = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], step = v.byteStride || size * n, r = [];
    const at = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) r.push(b[at](bin + (v.byteOffset || 0) + (a.byteOffset || 0) + k * step + c * size));
    return r;
  };
  g.nodes.filter(n => n.mesh !== undefined && /^body_seat/.test(n.name || '')).forEach(n => {
    out[n.name] = g.meshes[n.mesh].primitives.flatMap(p => { const P = read(p.attributes.POSITION); return (p.indices !== undefined ? read(p.indices) : P.slice(0, P.length / 3).map((_, i) => i)).flatMap(i => P.slice(i * 3, i * 3 + 3)); });
  });
  return out;
}
function cabSkip(file) {
  const f = path.join(__dirname, '..', 'assets/models/vehicles/' + file + '.glb');
  if (!fs.existsSync(f)) return file + '.glb not on this branch';
  if (file !== 'rowboat') return false;
  const hp = glbNodes(f).find(n => n.name === 'mark_hpoint');
  return hp && hp.rotation && Math.abs(hp.rotation[1]) > 0.99 ? false : 'rowboat.glb on this branch is the older one (he faced the bow)';
}

function setup(search, file = 'dumptruck', before = '') {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  ctx.NODES = glbNodes(path.join(__dirname, '..', 'assets/models/vehicles/' + file + '.glb'));
  ctx.SEAT_GEO = glbSeats(path.join(__dirname, '..', 'assets/models/vehicles/' + file + '.glb'));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    // the truck as js/vehicles.js buildVehicleMesh + js/vehicleglb.js leave it: a group holding the model, the
    // model's anchors (units, its own frame) and its controls (Groups on their pivots at their rest turn)
    var U = 1.6, truckM = new THREE.Group(), wrap = new THREE.Group(); truckM.add(wrap); scene.add(truckM);
    (() => {
      const objs = NODES.map(n => { const o = new THREE.Object3D(); o.name = n.name || ''; o.userData.isMesh = n.mesh !== undefined;
        if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
      const root = new THREE.Object3D();
      NODES.forEach((n, i) => (n.children || []).forEach(c => objs[i].add(objs[c])));
      objs.forEach(o => { if (!o.parent) root.add(o); });
      root.updateMatrixWorld(true);
      wrap.userData.glbModel = '${file}.glb'; wrap.userData.anchors = {}; wrap.userData.controls = {};
      // a moving part with controls and marks in it (the excavator's house): a Group on its pivot
      const house = objs.find(o => o.name === 'house'), inHouse = o => { for (let p = o.parent; p; p = p.parent) if (p === house) return true; return false; };
      if (house) { const g = new THREE.Group(); const p = new THREE.Vector3(), q = new THREE.Quaternion(); house.matrixWorld.decompose(p, q, new THREE.Vector3()); g.position.copy(p.multiplyScalar(U)); g.quaternion.copy(q); wrap.add(g); wrap.userData.house = g; wrap.userData.anchorOn = {}; }
      const isCtl = o => /^ctl_/.test(o.name) && !o.userData.isMesh;
      // (any other moving part that carries marks, as js/vehicleglb.js hangs them: the canoe and kayak paddle, the
      // rowboat's oars; a Group on its pivot, the marks in its own frame)
      const parts = {};
      objs.forEach(o => { const pa = o.parent; if (/^mark_/.test(o.name) && pa && pa.name && pa !== house && pa.parent === root && !/^(ctl_|mark_|body$|seat$|hitch$|steeringWheel$|wheel_|drum_|steer_)/.test(pa.name) && !parts[pa.name]) {
        const g = new THREE.Group(), p = new THREE.Vector3(), q = new THREE.Quaternion(); pa.matrixWorld.decompose(p, q, new THREE.Vector3()); g.position.copy(p.multiplyScalar(U)); g.quaternion.copy(q);
        wrap.add(g); wrap.userData[pa.name] = g; parts[pa.name] = pa; if (/^oar/.test(pa.name)) g.userData.stroke = true; wrap.userData.anchorOn = wrap.userData.anchorOn || {}; } });
      objs.forEach(o => {
        const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, new THREE.Vector3()); p.multiplyScalar(U);
        const onH = house && inHouse(o), lm = onH ? new THREE.Matrix4().copy(house.matrixWorld).invert().multiply(o.matrixWorld) : null;
        const lp = new THREE.Vector3(), lq = new THREE.Quaternion(); if (lm) { lm.decompose(lp, lq, new THREE.Vector3()); lp.multiplyScalar(U); }
        if (/^mark_/.test(o.name)) { wrap.userData.anchors[o.name.slice(5)] = p; (wrap.userData.anchorRot || (wrap.userData.anchorRot = {}))[o.name.slice(5)] = q.clone(); if (onH) wrap.userData.anchorOn[o.name.slice(5)] = { part: 'house', pos: lp };
          else if (o.parent && parts[o.parent.name] === o.parent) wrap.userData.anchorOn[o.name.slice(5)] = { part: o.parent.name, pos: o.position.clone().multiplyScalar(U) }; }
        if (isCtl(o)) { const h = new THREE.Group(); h.position.copy(onH ? lp : p); h.quaternion.copy(onH ? lq : q); h.userData.restQuaternion = h.quaternion.clone(); (onH ? wrap.userData.house : wrap).add(h); wrap.userData.controls[o.name.slice(4)] = h; }
        // the drawn steering wheel the GLB's wheel is hung on (the row-crop tractor), turning about its own axis
        if (o.name === 'steeringWheel' && !o.userData.isMesh) { const h = new THREE.Group(); h.position.copy(p); h.quaternion.copy(q); h.userData.steeringWheel = true; wrap.add(h); }
        // the seat cushion and back (js/vehicleglb.js keeps the mesh's name), to see it slide with him
        if (/^body_seat/.test(o.name) && o.userData.isMesh) { const s = new THREE.Object3D(); s.name = o.name; s.position.copy(p); s.quaternion.copy(q); if (SEAT_GEO[o.name]) { const g = s.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(SEAT_GEO[o.name].map(v => v * U), 3)); } wrap.add(s); }
      });
    })();
    var vehicleMeshes = { truck: truckM };
    state.vehicles = [{ id: 'truck', name: 'Dump Truck', x: 20, z: -10, rotY: 0.4 }];
    state.botPos = { x: 20, z: -10 }; state.botRotY = 0.4 + Math.PI / 2;
    // js/cabs.js's code-made cab is still built round the old seat point, with its own pedals
    var codeCab = { pedals: [0.08, -0.08].map(z => { const p = new THREE.Group(); p.position.set(0.98 * U + 0.9, 1.83 * U - 0.3 - 0.55, -0.5 * U + z); truckM.add(p); return p; }) };
    function cabRiding() { return state.riding ? codeCab : null; }
    // the old js/vehicles.js updateVehicles in short: the truck where he is, him on the old seat point, 'drive'
    function updateVehicles(t) {
      if (!state.riding) return;
      truckM.position.set(state.botPos.x, 0, state.botPos.z); truckM.rotation.set(0, state.botRotY - Math.PI / 2, 0);
      keloGroup.position.set(state.botPos.x, 1.5, state.botPos.z);
      keloGroup.rotation.order = 'YXZ'; keloGroup.rotation.set(0, state.botRotY, 0);
      // (banking and pitching as js/vehicles.js does in flight: the vehicle by the full bank, him by the bank and
      // 0.65 of the pitch)
      if (TILT) { const k = TILT(T); truckM.rotation.order = 'YXZ'; truckM.rotation.x = k.bank; truckM.rotation.z = k.pitch;
        keloGroup.rotation.set(k.pitch * 0.65, state.botRotY, k.bank); }
      keloAction('drive', { wheel: null });
    }
    var TILT = null, MODE = null;
    if (typeof carriedObject === 'undefined') globalThis.carriedObject = null;`);
  if (before) runInCtx(ctx, before);
  loadScript(ctx, 'js/kelo-cab.js');
  runInCtx(ctx, `
    var REC = [], T = 0, PU = 1.6, G = [];
    const W = o => o.getWorldPosition(new THREE.Vector3());
    function frame(tag) {
      T += 1 / (globalThis.FPS || 60);
      beginKeloPose(T);
      keloAnim.mode = MODE || (state.riding ? 'other' : 'idle');
      updateVehicles(T);
      finishKeloPose(T);
      keloGroup.updateMatrixWorld(true); truckM.updateMatrixWorld(true);
      const w = o => W(o).toArray();
      const C0 = keloCabOf(truckM);
      // (the IK puts the middle of the palm on the grip: KELO_PALM on from the wrist, along the forearm)
      const palm = (h, e) => { const w = W(h), el = W(e); return w.clone().add(w.clone().sub(el).normalize().multiplyScalar(KELO_PALM)).toArray(); };
      REC.push({ tag, ph: keloClip.cur && keloClip.cur.A.name === 'drive' ? keloClip.cur.phase : '', holds: Boolean(keloCab.holding), yaw: keloGroup.rotation.y, u: tag === 'out' ? (keloCab.out ? keloCab.out.u : null) : C0 ? C0.climbU : null, rSh: W(keloRightArm).toArray(), lSh: W(keloLeftArm).toArray(), root: keloGroup.position.toArray(),
        j: { lFoot: w(keloLeftFoot), rFoot: w(keloRightFoot), lHand: palm(keloLeftHand, keloLeftElbow), rHand: palm(keloRightHand, keloRightElbow) },
        hip: W(keloLeftLeg).add(W(keloRightLeg)).multiplyScalar(0.5).toArray(), sole: Math.min(W(keloLeftFoot).y, W(keloRightFoot).y) - KELO_IK.ankle });
    }
    function snaps() {
      const R = REC, out = [], d = (i, k) => { const a = R[i - 1].j[k], b = R[i].j[k]; return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / PU * 100; };
      for (let i = 3; i < R.length - 2; i++) for (const k in R[i].j) {
        const s = d(i, k), nb = Math.max(d(i - 2, k), d(i - 1, k), d(i + 1, k), d(i + 2, k));
        if (s > 6 && s > 3 * nb) out.push(R[i].tag + ' ' + k + '@' + i + ' ' + s.toFixed(1) + ' cm (next to ' + nb.toFixed(1) + ')');
      }
      return out;
    }
    // he walks up to the door side and stands beside the steps, then gets in
    function rideAll(brakeAt, side = 0) {
      truckM.position.set(20, 0, -10); truckM.rotation.set(0, 0.4, 0); truckM.updateMatrixWorld(true);
      // (beside the bottom step, or the grab handle or door with no step, out from the cab side)
      const A0 = wrap.userData.anchors, s0 = A0.step_1 || A0.grab_L || A0.grab_R || A0.door_L || A0.door, sd = Math.sign(s0.z - (A0.hpoint || A0.stand).z) || -1;
      const start = truckM.localToWorld(new THREE.Vector3(s0.x, 0, s0.z + sd * (0.7 + side)));
      state.riding = null; state.isWalking = false;
      // (he walked up from an angle: facing 57 degrees off the cab)
      for (let i = 0; i < 40; i++) { state.botPos = { x: start.x, z: start.z }; keloGroup.position.copy(start); keloGroup.rotation.set(0, 0.4 + 1.0, 0); frame('stand'); }
      state.riding = 'truck'; state.botPos = { x: 20, z: -10 };
      for (let i = 0; i < 520; i++) {
        if (brakeAt && i === brakeAt) { keloMotion.acc = -2; keloMotion.speed = 1.5; }
        if (brakeAt && i === brakeAt + 90) { keloMotion.acc = 0; keloMotion.speed = 0; }
        frame(i < 300 ? 'in' : 'drive');
      }
      return start;
    }`);
  return ctx;
}

describe('Kelo in every real cab (js/kelo-cab.js on the GLB anchors)', () => {
  // BUG-91: his thigh and shin went through the front of the cushion, 8-15 cm in nearly every cab. Along each leg as
  // posed: how far its skin is under the cushion's top and behind its front edge at once.
  for (const who of [0, 1]) for (const file of ['dumptruck', 'combine', 'graintruck', 'tractor4wd', 'tractor', 'roller', 'tandemroller', 'forklift', 'pickup', 'helicopter', 'paver', 'dozer'])
    it(file + (who ? ' (adult)' : ' (classic)') + ': his legs lie on the seat, not in it', { skip: cabSkip(file) }, () => {
      const r = JSON.parse(runInCtx(setup('?keloadult=' + who, file), `(() => {
        rideAll();
        const C = keloCabOf(truckM), seat = C.model.getObjectByName('body_seat') || C.model.getObjectByName('body_seat_cloth');
        const f = keloCabCushion(C, seat), rel = o => { const p = truckM.worldToLocal(W(o)).sub(C.H); return [p.dot(C.fwd), p.y]; };
        const worst = { thigh: 0, shin: 0 };
        for (const [h, k, a] of [[keloLeftLeg, keloLeftKnee, keloLeftFoot], [keloRightLeg, keloRightKnee, keloRightFoot]]) for (const [n, p, q] of [['thigh', rel(h), rel(k)], ['shin', rel(k), rel(a)]]) for (let i = 0; i <= 40; i++) {
          const x = p[0] + (q[0] - p[0]) * i / 40, y = p[1] + (q[1] - p[1]) * i / 40;
          if (y + KELO_THIGH_R < f.bottom) continue;
          worst[n] = Math.max(worst[n], Math.min(f.top - (y - KELO_THIGH_R), f.front - (x - KELO_THIGH_R)) / PU * 100);
        }
        return JSON.stringify({ worst, ahead: (f.front - C.slide) / PU * 100, slide: C.slide / PU * 100, by: C.seatBy / PU * 100 });
      })()`));
      console.log('SEAT ' + file + ' ' + who + ' ' + JSON.stringify(r));
      assert.ok(r.worst.shin < 4, `a shin ${r.worst.shin.toFixed(1)} cm in the cushion`);
      assert.ok(r.worst.thigh < 11, `a thigh ${r.worst.thigh.toFixed(1)} cm in the cushion`);
      assert.ok(r.ahead > 5, `he sits on it: ${r.ahead.toFixed(1)} cm of the cushion ahead of his hips`);
      assert.ok(r.by >= -0.01 && r.slide <= 19.01, `seat ${r.by.toFixed(1)} cm, he ${r.slide.toFixed(1)} cm`);
    });
  // BUG-184: down from the bulldozer he went 10-12 u/s: each leg of the way had its share of the climb's time, however long
  for (const file of CABS) it(file + ': he climbs in and out at a natural pace', { skip: cabSkip(file) }, () => {
    const r = JSON.parse(runInCtx(setup('?keloadult=1', file), `(() => {
      const start = rideAll(), pace = tag => { let v = 0, n = 0; for (let i = 1; i < REC.length; i++) { const a = REC[i - 1], b = REC[i]; if (b.tag !== tag || a.tag !== tag || b.ph !== tag) continue; n++;
        v = Math.max(v, Math.hypot(b.root[0] - a.root[0], b.root[1] - a.root[1], b.root[2] - a.root[2]) * 60); } return { v, s: n / 60 }; };
      // (his place in the game goes along with the climb-out from the vehicle's middle to beside the door, js/vehicles.js vehClimbFrame)
      state.riding = null; const mid = { x: 20, z: -10 }; globalThis.vehClimb = { dir: 'out', from: mid, to: { x: start.x, z: start.z } };
      for (let i = 0; i < 720; i++) { const u = keloCab.out ? keloCab.out.u : i > 60 ? 1 : 0, k = u * u * (3 - 2 * u);
        state.botPos = { x: mid.x + (start.x - mid.x) * k, z: mid.z + (start.z - mid.z) * k }; keloGroup.position.set(state.botPos.x, 0, state.botPos.z); frame('out'); }
      return JSON.stringify({ in: pace('in'), out: pace('out') });
    })()`));
    console.log('PACE ' + file + ' in ' + r.in.v.toFixed(1) + ' u/s ' + r.in.s.toFixed(1) + ' s, out ' + r.out.v.toFixed(1) + ' u/s ' + r.out.s.toFixed(1) + ' s');
    for (const w of ['in', 'out']) assert.ok(r[w].s > 1 && r[w].s < 11 && r[w].v < 2.8, w + ': ' + JSON.stringify(r[w]));
  });
  // BUG-465: beside the combine on the far side of its steps (its near side was shut) the climb's first frame ran before its pace was set, 39 cm in one
  it('from far off the steps the first frames of a climb are no faster than the rest', { skip: cabSkip('combine') }, () => {
    const most = runInCtx(setup('?keloadult=1', 'combine'), `(() => { globalThis.FPS = 30; rideAll(0, -5.5); let d = 0;
      for (let i = 1; i < REC.length; i++) { const a = REC[i - 1], b = REC[i]; if (b.tag === 'in' && a.tag === 'in') d = Math.max(d, Math.hypot(b.root[0] - a.root[0], b.root[1] - a.root[1], b.root[2] - a.root[2]) / 1.6 * 100); } return d; })()`);
    assert.ok(most < 12, most.toFixed(1) + ' cm in a frame');
  });
  // BUG-482: the seat is looked for once a second; found with him already on his way, the clip's slide and the climb both moved him and he went 3 u back in one frame
  it('a seat found half a second into the climb does not throw him back', { skip: cabSkip('combine') }, () => {
    const most = runInCtx(setup('?keloadult=1', 'combine'), `(() => { globalThis.FPS = 30; const k0 = keloCabOf; let t0 = null; keloCabOf = m => { if (state.riding && t0 === null) t0 = T; return t0 !== null && T - t0 < 0.5 ? null : k0(m); };
      rideAll(0); let d = 0; for (let i = 1; i < REC.length; i++) { const a = REC[i - 1], b = REC[i]; if (b.tag === 'in' && a.tag === 'in') d = Math.max(d, Math.hypot(b.root[0] - a.root[0], b.root[2] - a.root[2]) / 1.6 * 100); } return d; })()`);
    assert.ok(most < 30, most.toFixed(1) + ' cm in a frame');
  });
  // BUG-195: a hand of his went 31 to 40 cm in one frame climbing out. At 30 frames a second, in his own frame
  for (const who of [1, 0]) for (const file of CABS) it(file + (who ? ' (adult)' : ' (classic)') + ': climbing out his hands never jump', { skip: cabSkip(file) }, () => {
    const r = JSON.parse(runInCtx(setup('?keloadult=' + who, file), `(() => { globalThis.FPS = 30;
      const start = rideAll(), mid = { x: 20, z: -10 }, most = [0, 0]; let L = null;
      state.riding = null; globalThis.vehClimb = { dir: 'out', from: mid, to: { x: start.x, z: start.z } };
      const pm = (h, e) => { const w = W(h); return keloGroup.worldToLocal(w.add(w.clone().sub(W(e)).normalize().multiplyScalar(KELO_PALM))); };
      for (let i = 0; i < 220; i++) { const u = keloCab.out ? keloCab.out.u : i > 30 ? 1 : 0, k = u * u * (3 - 2 * u);
        state.botPos = { x: mid.x + (start.x - mid.x) * k, z: mid.z + (start.z - mid.z) * k }; keloGroup.position.set(state.botPos.x, 0, state.botPos.z); frame('out');
        const q = [pm(keloLeftHand, keloLeftElbow), pm(keloRightHand, keloRightElbow)]; if (L) [0, 1].forEach(n => { most[n] = Math.max(most[n], q[n].distanceTo(L[n]) / 1.6 * 100); }); L = q; }
      return JSON.stringify(most); })()`));
    assert.ok(r[0] < 16 && r[1] < 16, 'cm in a frame, left and right: ' + r.map(x => x.toFixed(1)));
  });
  // (one arm hung beside him all the way up the big tractor, and the other had no rail at the lowest steps nor on the way down below the second)
  for (const who of [1, 0]) it('tractor4wd' + (who ? ' (adult)' : ' (classic)') + ': on its steps a hand is on a rail all the way up and down, on the lower steps both', { skip: cabSkip('tractor4wd') }, () => {
    const r = JSON.parse(runInCtx(setup('?keloadult=' + who, 'tractor4wd'), `(() => {
      const start = rideAll(), C = keloCabOf(truckM), bars = [C.bar, C.bar2].map(b => b.map(W)), y0 = start.y, mid = { x: 20, z: -10 };
      state.riding = null; globalThis.vehClimb = { dir: 'out', from: mid, to: { x: start.x, z: start.z } };
      for (let i = 0; i < 520; i++) { const u = keloCab.out ? keloCab.out.u : i > 60 ? 1 : 0, k = u * u * (3 - 2 * u);
        state.botPos = { x: mid.x + (start.x - mid.x) * k, z: mid.z + (start.z - mid.z) * k }; keloGroup.position.set(state.botPos.x, 0, state.botPos.z); frame('out'); }
      const off = (p, [a, b]) => { const P = new THREE.Vector3().fromArray(p), d = b.clone().sub(a), t = Math.max(0, Math.min(1, P.clone().sub(a).dot(d) / d.lengthSq())); return P.distanceTo(a.clone().addScaledVector(d, t)) / PU * 100; };
      const res = {}; for (const tag of ['in', 'out']) { const on = REC.filter(f => f.tag === tag && f.root[1] - y0 > 0.4 * PU && (tag === 'in' ? f.u < 0.6 : f.u > 0.47))   /* (in the seat his feet's place is as low) */, h = on.map(f => [off(f.j.rHand, bars[0]), off(f.j.lHand, bars[1])]);
        res[tag] = { n: on.length, worst: Math.max(...h.map(q => Math.min(...q))), both: on.filter((f, i) => f.root[1] - y0 < 1.0 * PU && Math.max(...h[i]) < 20).length / on.filter(f => f.root[1] - y0 < 1.0 * PU).length }; }
      return JSON.stringify(res); })()`));
    console.log('RAILS ' + who + ' ' + JSON.stringify(r));
    for (const w of ['in', 'out']) { assert.ok(r[w].n > 20 && r[w].worst < 20, w + ', cm from the nearer rail at the worst: ' + JSON.stringify(r[w])); if (who) assert.ok(r[w].both > 0.7, w + ', both hands low down: ' + JSON.stringify(r[w])); }
  });
  // (BUG-142: 45 cm off the dump truck's bar, 70 off the dozer's, 34 off the combine's. He holds a bar only where his arm
  // reaches it. The body he starts with has arms a third shorter than the adult's)
  const holds = (climb, file) => {
    if (!climb.hold.in) return;
    const off = q => Math.max(0, ...Object.values(q));
    assert.ok(Object.keys(climb.hold.in).length, 'he holds the bar on the way up');
    assert.ok(Object.keys(climb.hold.out).length, 'he holds the bar on the way down');
    assert.ok(off(climb.hold.in) < 20 && off(climb.hold.out) < 20, file + ', cm from the bar he holds: up ' + JSON.stringify(climb.hold.in) + ' down ' + JSON.stringify(climb.hold.out));
  };
  for (const file of CABS) for (const who of [1, 0]) it(file + (who ? ' (adult): seat slid so he reaches, hip on the H-point, hands and feet each on their own side, up every step to the grab handle, out the same way, never snapping' : ' (classic): he holds the bar going up and coming down (BUG-142)'), { skip: cabSkip(file) }, () => {
    const ctx = setup('?keloadult=' + who, file);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const start = rideAll(260);
      const C = keloCabOf(truckM), A = C.A;
      const d = (a, b) => Math.hypot(a[0] - b.x, a[1] - b.y, a[2] - b.z) / PU * 100;
      const last = REC.filter(f => f.tag === 'drive').slice(-1)[0];
      const reachArm = (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965, leg = (KELO_THIGH + KELO_SHIN) * 0.985;
      const T = (o) => o ? W(o) : null, Ml = p => truckM.worldToLocal(new THREE.Vector3().fromArray(p));
      // seated: hip joints on the (slid) H-point; the seat cushion slid the same
      const seat = { slide: C.slide / PU * 100, hip: d(last.hip, W(C.hp)), seatMoved: C.slid ? (truckM.worldToLocal(W(C.slid)).x - A[C.slid.name === 'body_seat' ? 'hpoint' : 'hpoint'].x * 0) : null };
      const hands = {};
      for (const [k, o, arm] of [['l', C.hand.l, keloLeftArm], ['r', C.hand.r, keloRightArm]]) {
        if (!o) continue;
        const past = Math.max(0, W(arm).distanceTo(W(o)) - reachArm) / PU * 100;
        hands[k] = { gap: d(last.j[k + 'Hand'], W(o)), past };
      }
      // each limb stays on its own side (keloLeft* on the driver's right: the vehicle's +z side, -z on a seat facing the stern)
      const right = C.right || new THREE.Vector3(0, 0, 1), cface = C.face || 0;
      const zs = k => Ml(last.j[k]).dot(right);
      // and he faces the way the seat does (the rowboat's: the stern)
      const facing = Math.abs(Math.atan2(Math.sin(last.yaw - state.botRotY - cface), Math.cos(last.yaw - state.botRotY - cface))) * 180 / Math.PI;
      const sides = { hands: C.hand.l && C.hand.r ? zs('lHand') - zs('rHand') : 1, feet: zs('lFoot') - zs('rFoot') };
      const fT = keloCabFeetTargets(), past = (hipO, P) => Math.max(0, W(hipO).distanceTo(P) - leg) / PU * 100;
      const feet = { l: d(last.j.lFoot, fT.L), r: d(last.j.rFoot, fT.R), lPast: past(keloLeftLeg, fT.L), rPast: past(keloRightLeg, fT.R) };
      // on the way up: his root at each step's tread, the door-side hand toward the grab handle
      // (the frame he is right over each step: how far across, and how far his lower sole is from its tread)
      const over = (fs, n) => { const P = truckM.localToWorld(keloCabStepRoot(C, n, new THREE.Vector3())), y = truckM.localToWorld(A[n].clone()).y;
        let b = null; fs.forEach(f => { const a = Math.hypot(f.root[0] - P.x, f.root[1] - P.y, f.root[2] - P.z); if (!b || a < b.a) b = { a, h: Math.hypot(f.root[0] - P.x, f.root[2] - P.z), sole: f.sole - y }; });
        return { across: b.h / PU * 100, sole: b.sole / PU * 100 }; };
      const ins = REC.filter(f => f.tag === 'in');
      const steps = C.steps.map(n => over(ins, n));
      const gh = (C.door ? C.door === 'l' : C.side > 0) ? 'lHand' : 'rHand', sh = gh === 'lHand' ? 'lSh' : 'rSh';
      const climb = { steps, grab: 0,
        grabPast: C.grab ? Math.min(...ins.filter(f => f.u < 0.8).map(f => Math.max(0, d(f[sh], W(C.grab)) - reachArm / PU * 100))) : 0 };
      // (BUG-142) while he holds the bar, on the way up and down: how far his palm is from it, in tenths of the climb
      const bar = C.grab ? (C.bar ? C.bar.map(W) : [W(C.grab), W(C.grab)]) : null;
      const toBar = p => { const P = new THREE.Vector3().fromArray(p), a = bar[0], b = bar[1], L2 = a.distanceToSquared(b); const t = L2 ? Math.max(0, Math.min(1, P.clone().sub(a).dot(b.clone().sub(a)) / L2)) : 0; return P.distanceTo(a.clone().lerp(b, t)) / PU * 100; };
      const held = tag => { if (!bar) return null; const by = {}; REC.filter(f => f.tag === tag && f.holds).forEach(f => { const k = (Math.floor(f.u * 10) / 10).toFixed(1); by[k] = Math.max(by[k] || 0, Math.round(toBar(f.j[gh]))); }); return by; };
      if (bar) climb.grab = Math.min(...ins.filter(f => f.u < 0.8).map(f => toBar(f.j[gh])));
      climb.hold = { in: held('in') };
      // driving at a truck's speed (6 m/s), forward and back: his hands stay on the grips (eased in the world, they
      // trailed behind by speed / their easing rate, 15-25 cm live)
      let speedGap = 0, speedFeet = 0;
      for (const dir of [1, -1]) for (let i = 0; i < 40; i++) {
        state.botPos = { x: state.botPos.x + dir * Math.sin(state.botRotY) * 9.6 / 60, z: state.botPos.z + dir * Math.cos(state.botRotY) * 9.6 / 60 };
        frame('speed');
        const f = REC[REC.length - 1];
        if (i > 10) speedGap = Math.max(speedGap, C.hand.l ? d(f.j.lHand, W(C.hand.l)) : 0, C.hand.r ? d(f.j.rHand, W(C.hand.r)) : 0);
        if (i > 10 && keloIK.pedalHas) speedFeet = Math.max(speedFeet, d(f.j.lFoot, keloIK.pedalT.L), d(f.j.rFoot, keloIK.pedalT.R));
      }
      // the wheel (or joystick, cyclic) moves: each hand goes with its grip
      const steer = {};
      const hosts = [...new Set([C.hand.l && C.hand.l.parent, C.hand.r && C.hand.r.parent])].filter(h => h && h !== wrap && h !== wrap.userData.house);
      const q0 = hosts.map(h => h.quaternion.clone());
      // (an oar sweeps about its oarlock's upright in a stroke, js/vehicles.js; the others turn about X)
      const turn = (h, a) => h.userData.stroke ? h.rotateY(a) : h.rotateX(a);
      hosts.forEach(h => turn(h, 0.5));
      for (let i = 0; i < 60; i++) frame('steer');
      const sf = REC[REC.length - 1];
      if (C.hand.l) steer.l = d(sf.j.lHand, W(C.hand.l)); if (C.hand.r) steer.r = d(sf.j.rHand, W(C.hand.r));
      steer.moved = hosts.length;
      hosts.forEach((h, i) => h.quaternion.copy(q0[i]));
      for (let i = 0; i < 40; i++) frame('steer');
      // the control swept back and forth (0.4 rad at 1 Hz, a rowing stroke's pace): the hands go with the grips
      // (eased alone, a hand trailed a moving grip by speed / its easing rate: 10-14 cm on a rowboat's oars live)
      let sweep = 0;
      for (let i = 0; i < 150; i++) {
        hosts.forEach((h, k) => { h.quaternion.copy(q0[k]); turn(h, 0.4 * Math.sin(2 * Math.PI * i / 60)); });
        frame('steer');
        const f = REC[REC.length - 1];
        if (i > 30) sweep = Math.max(sweep, C.hand.l ? d(f.j.lHand, W(C.hand.l)) : 0, C.hand.r ? d(f.j.rHand, W(C.hand.r)) : 0);
      }
      steer.sweep = sweep;
      hosts.forEach((h, i) => h.quaternion.copy(q0[i]));
      for (let i = 0; i < 40; i++) frame('steer');
      // the control let go back to the middle (a wheel spun back after a turn): it starts fast and slows a little
      // every frame (live row-crop: the grip 8.2 cm a frame, then 0.9 of that each frame; here it gets up to speed over
      // three frames, as a wheel does); the hands go with the grips
      // (eased, they trailed by up to 15 cm: each frame's move differed from the last by more than 'steady' allowed)
      // (a steering wheel turned most of a turn; a stick, lever or handlebar only as far as it goes)
      const wheel = hosts.some(h => h === wrap.userData.controls.steering || h.userData.steeringWheel);
      let back = 0, a = wheel ? 3 : 0.6, v = 0;
      hosts.forEach((h, k) => { h.quaternion.copy(q0[k]); turn(h, a); });
      for (let i = 0; i < 60; i++) frame('steer');
      for (let i = 0; i < 60; i++) {
        v = Math.min(0.1 * a, v + (wheel ? 0.08 : 0.02)); a -= v; hosts.forEach((h, k) => { h.quaternion.copy(q0[k]); turn(h, a); });
        frame('steer');
        const f = REC[REC.length - 1];
        back = Math.max(back, C.hand.l ? d(f.j.lHand, W(C.hand.l)) : 0, C.hand.r ? d(f.j.rHand, W(C.hand.r)) : 0);
      }
      steer.back = back;
      hosts.forEach((h, i) => h.quaternion.copy(q0[i]));
      for (let i = 0; i < 40; i++) frame('steer');
      // braking: the right foot (keloLeftLeg) across to the brake pad
      let brake = null;
      if (C.pad.brake) {
        keloMotion.acc = -2; keloMotion.speed = 1.5;
        for (let i = 0; i < 60; i++) frame('brake');
        const b = REC[REC.length - 1], bp = W(C.pad.brake);
        brake = Math.hypot(b.j.lFoot[0] - bp.x, b.j.lFoot[2] - bp.z) / PU * 100;
        keloMotion.acc = 0; keloMotion.speed = 0;
        for (let i = 0; i < 60; i++) frame('drive');
      }
      // out: down the steps to the ground beside the door
      state.riding = null; const end = start.clone();
      for (let i = 0; i < 330; i++) { state.botPos = { x: end.x, z: end.z }; keloGroup.position.copy(end); keloGroup.rotation.set(0, 0.4 + Math.PI / 2, 0); frame('out'); }
      const outs = REC.filter(f => f.tag === 'out');
      climb.hold.out = held('out');
      const down = C.steps.map(n => over(outs, n));
      const fin = REC[REC.length - 1];
      // the hands' fastest one-frame move getting in, driving and getting out (1/60 s frames; the wheel turned by hand
      // in one frame and the brake are left out): never a jump, even where a reach starts or ends
      let handStep = { cm: 0, at: '' };
      for (let i = 1; i < REC.length; i++) { const a = REC[i - 1], b = REC[i]; if (!/^(in|drive|out)$/.test(b.tag) || a.tag === 'steer' || a.tag === 'brake' || a.tag === 'speed') continue;
        for (const k of ['lHand', 'rHand']) { const m = Math.hypot(b.j[k][0] - a.j[k][0], b.j[k][1] - a.j[k][1], b.j[k][2] - a.j[k][2]) / PU * 100; if (b.tag === 'in' && m > (handStep.in || 0)) handStep.in = m; if (m > handStep.cm) handStep = { in: handStep.in, cm: m, at: b.tag + ' ' + k + '@' + i + (b.u !== null ? ' u ' + b.u.toFixed(2) : '') }; } }
      // his facing: never turned more than a few degrees in a frame getting in or out
      let yawStep = { deg: 0, at: '' };
      for (let i = 1; i < REC.length; i++) { const a = REC[i - 1], b = REC[i]; if (!/^(stand|in|out)$/.test(b.tag) || a.tag === 'steer' || a.tag === 'brake' || a.tag === 'speed' || (a.tag === 'drive' && b.tag === 'out')) continue;
        const dg = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))) * 180 / Math.PI; if (dg > yawStep.deg) yawStep = { deg: dg, at: a.tag + '>' + b.tag + '@' + i }; }
      // on the steps (25-50% of the climb) he faces the cab, though he walked up 57 degrees off (astride, only until
      // 25%: then he turns to face forward before his leg goes over the saddle)
      const C1 = keloCabOf(truckM), face = (f) => { const want = Math.atan2(Math.sin(f.yaw - (state.botRotY + C1.side * Math.PI / 2)), Math.cos(f.yaw - (state.botRotY + C1.side * Math.PI / 2))); return Math.abs(want) * 180 / Math.PI; };
      const stepFace = Math.max(...REC.filter(f => f.tag === 'in' && f.u >= (C1.straddle ? 0.2 : 0.25) && f.u <= (C1.straddle ? 0.25 : C1.ins.length ? keloCabInKeys(C1.steps.length, false, C1.ins.length)[C1.steps.length] : 0.5)).map(face));
      return JSON.stringify({ face: cface, facing, stepFace, yawStep, speedGap, speedFeet, handStep, seat, steer, hands, sides, feet, climb, brake, down, endGap: Math.hypot(fin.root[0] - end.x, fin.root[2] - end.z) / PU * 100, snaps: snaps(), nSteps: C.steps.length, grab: Boolean(C.grab) });
    })()`));
    const { seat, hands, sides, feet, climb } = r;
    if (!who) { holds(climb, file); assert.ok(r.handStep.cm < 12, `a hand moved ${r.handStep.cm.toFixed(1)} cm in one frame (${r.handStep.at})`); assert.deepEqual(r.snaps, [], 'snaps'); return; }
    const row = file + ': slide ' + seat.slide.toFixed(1) + ' cm, hip ' + seat.hip.toFixed(1) + ' cm, hands ' + Object.entries(hands).map(([k, h]) => k + ' ' + h.gap.toFixed(1) + (h.past > 0.05 ? ' (past reach ' + h.past.toFixed(1) + ')' : '')).join(' / ')
      + ', feet ' + feet.l.toFixed(1) + ' / ' + feet.r.toFixed(1) + ' (past ' + feet.lPast.toFixed(1) + ' / ' + feet.rPast.toFixed(1) + '), steps ' + r.nSteps + ' up ' + climb.steps.map(x => x.across.toFixed(1) + '/' + x.sole.toFixed(1)).join(',') + ' down ' + r.down.map(x => x.across.toFixed(1) + '/' + x.sole.toFixed(1)).join(',') + ', grab past reach ' + climb.grabPast.toFixed(1) + (r.brake !== null ? ', brake ' + r.brake.toFixed(1) : '') + ', turn ' + r.yawStep.deg.toFixed(1) + ' deg (' + r.yawStep.at + ')' + ', hands at speed ' + r.speedGap.toFixed(1) + ', feet at speed ' + r.speedFeet.toFixed(1) + ', hand step ' + r.handStep.cm.toFixed(1) + ' (' + r.handStep.at + '; getting in ' + (r.handStep.in || 0).toFixed(1) + ')' + ', swept ' + r.steer.sweep.toFixed(1) + ', spun back ' + r.steer.back.toFixed(1);
    console.log('# CAB ' + row);
    assert.ok(seat.slide <= 15.01, `seat slid ${seat.slide.toFixed(1)} cm: more than the rail`);
    assert.ok(seat.hip < 1, `hip joints ${seat.hip.toFixed(2)} cm from the H-point`);
    for (const k in hands) assert.ok(hands[k].gap < hands[k].past + 3, `${k} hand ${hands[k].gap.toFixed(1)} cm from its grip (past his reach ${hands[k].past.toFixed(1)} cm)`);
    for (const k in hands) assert.ok(hands[k].past < 2, `${k} grip ${hands[k].past.toFixed(1)} cm past his reach`);
    assert.ok(r.steer.moved > 0 || !Object.keys(hands).length, 'the grips hang on the wheel or levers');
    for (const k of ['l', 'r']) if (r.steer[k] !== undefined) assert.ok(r.steer[k] < 3, `${k} hand ${r.steer[k].toFixed(1)} cm from its grip with the control turned`);
    assert.ok(r.steer.sweep < 2, `a hand ${r.steer.sweep.toFixed(1)} cm from its grip with the control swept back and forth`);
    assert.ok(r.speedFeet < 2, `a foot ${r.speedFeet.toFixed(1)} cm off its pedal at a truck's speed`);
    assert.ok(r.steer.back < 3, `a hand ${r.steer.back.toFixed(1)} cm from its grip with the control spun back to the middle`);
    assert.ok(sides.hands > 0 && sides.feet > 0, `limbs crossed: hands ${sides.hands.toFixed(3)}, feet ${sides.feet.toFixed(3)} (keloLeft* must stay on the driver's right)`);
    assert.ok(r.facing < 1, `seated ${r.facing.toFixed(1)} degrees off the way the seat faces`);
    if (file === 'rowboat') assert.ok(Math.abs(Math.abs(r.face) - Math.PI) < 1e-3, `the rowing thwart faces the stern (${r.face.toFixed(3)})`);
    // with the seat slid, both feet reach what they rest on
    assert.ok(feet.lPast < 1 && feet.rPast < 1, `feet past reach ${feet.lPast.toFixed(1)} / ${feet.rPast.toFixed(1)} cm`);
    assert.ok(feet.l < 2 && feet.r < 2, `ankles ${feet.l.toFixed(1)} / ${feet.r.toFixed(1)} cm from their targets`);
    climb.steps.forEach((s, i) => assert.ok(s.across < 3 && Math.abs(s.sole) < 2.5, `up by step ${i + 1}: ${s.across.toFixed(1)} cm across, sole ${s.sole.toFixed(1)} cm from its tread`));
    r.down.forEach((s, i) => assert.ok(s.across < 3 && Math.abs(s.sole) < 2.5, `down by step ${i + 1}: ${s.across.toFixed(1)} cm across, sole ${s.sole.toFixed(1)} cm from its tread`));
    holds(climb, file);
    assert.ok(climb.grab < 4, `door-side hand ${climb.grab.toFixed(1)} cm more from the grab handle than his reach allows`);
    if (r.brake !== null) assert.ok(r.brake < 12, `right foot ${r.brake.toFixed(1)} cm from the brake pad`);
    assert.ok(r.endGap < 1, `ends where the driving code stood him: ${r.endGap.toFixed(2)} cm across`);
    assert.deepEqual(r.snaps, [], 'snaps');
    // (boarding, a hand went 14-31 cm in the first frame to the grab handle; getting out it fell off the handle 13-27 cm a frame)
    assert.ok(r.stepFace < 3, `on the steps he faces ${r.stepFace.toFixed(1)} degrees off the cab`);
    assert.ok(r.yawStep.deg < 6, `he turned ${r.yawStep.deg.toFixed(1)} degrees in one frame (${r.yawStep.at})`);
    assert.ok(r.speedGap < 2, `driving at 6 m/s a hand trails ${r.speedGap.toFixed(1)} cm behind its grip`);
    assert.ok(r.handStep.cm < 9, `a hand moved ${r.handStep.cm.toFixed(1)} cm in one frame (${r.handStep.at})`);
    // (no grab handle: both hands go to the grips over the whole climb; left to the clip's reach for a handle until
    // 70%, the snowmobile's moved 6.6 cm a frame here and 10-15 live)
    if (!r.grab) assert.ok(r.handStep.in < 4, `no grab handle: a hand moved ${r.handStep.in.toFixed(1)} cm in one frame getting in`);
  });

  it('banking and pitching in flight (the ultralight): his hip joints stay on the H-point every frame', () => {
    const ctx = setup('?keloadult=1', 'ultralight');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      rideAll(0);
      // (a turn in and out, nose up and down; the vehicle and his own tilt change every frame)
      const t0 = T; TILT = t => ({ bank: 0.45 * Math.sin((t - t0) * 1.6), pitch: 0.12 * Math.sin((t - t0) * 0.9) });
      let hip = 0, at = 0;
      for (let i = 0; i < 300; i++) {
        state.botPos = { x: state.botPos.x + Math.sin(state.botRotY) * 17.6 / 60, z: state.botPos.z + Math.cos(state.botRotY) * 17.6 / 60 };
        frame('fly');
        const C = keloCabOf(truckM), f = REC[REC.length - 1];
        const d = Math.hypot(f.hip[0] - W(C.hp).x, f.hip[1] - W(C.hp).y, f.hip[2] - W(C.hp).z) / PU * 100;
        if (d > hip) { hip = d; at = i; }
      }
      TILT = null;
      return JSON.stringify({ hip, at });
    })()`));
    console.log('# CAB ultralight banking: hip max ' + r.hip.toFixed(2) + ' cm (frame ' + r.at + ')');
    assert.ok(r.hip < 1, `hip joints ${r.hip.toFixed(1)} cm from the H-point while banking (frame ${r.at})`);
  });

  // (live, trial 2026-12-15: the snowmobile was moved 1.5 m in each of two frames by the driving code while he sat on it;
  // js/motion.js keloSmoothRoot took that for a pop of his own and eased him after it: his hips 149-286 cm off the seat
  // for 130 frames. Seated in a cab the seat is where he is, every frame.)
  it('the vehicle moved a long way in one frame: his hip joints stay on the H-point (no pop smoothing in a cab)', () => {
    const ctx = setup('?keloadult=1', 'snowmobile');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      rideAll(0);
      for (let i = 0; i < 60; i++) frame('drive');
      let hip = 0, at = 0;
      for (let i = 0; i < 120; i++) {
        if (i === 10 || i === 11) state.botPos = { x: state.botPos.x + 2.4, z: state.botPos.z + 0.4 };
        frame('drive');
        const C = keloCabOf(truckM), f = REC[REC.length - 1];
        const d = Math.hypot(f.hip[0] - W(C.hp).x, f.hip[1] - W(C.hp).y, f.hip[2] - W(C.hp).z) / PU * 100;
        if (d > hip) { hip = d; at = i; }
      }
      return JSON.stringify({ hip, at });
    })()`));
    console.log('# CAB snowmobile moved 2.4 u in a frame: hip max ' + r.hip.toFixed(2) + ' cm (frame ' + r.at + ')');
    assert.ok(r.hip < 1, `hip joints ${r.hip.toFixed(1)} cm from the H-point after the vehicle moved (frame ${r.at})`);
  });

  // (live, the hands jumped 17-56 cm between the first two climb frames when he got on mid-walk: his ground speed was
  // dropped at 30/s, which flipped the walk cycle to the stroll in a frame while its arm swing was still fading)
  // (and the feet: live, trial 2026-12-15, the balloon's first boarding frame moved a foot 22-34 cm: the climb started
  // the feet from where his pose had them mid-frame, before the walking leg IK, not where they were drawn)
  for (const file of ['combine', 'pickup', 'ultralight', 'dumptruck', 'snowmobile', 'balloon']) it(file + ': getting on mid-walk with an arm raised in front (carrying), no hand or foot jumps in the first second of the climb', { skip: cabSkip(file) }, () => {
    const ctx = setup('?keloadult=1', file);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      truckM.position.set(20, 0, -10); truckM.rotation.set(0, 0.4, 0); truckM.updateMatrixWorld(true);
      const A0 = wrap.userData.anchors, s0 = A0.step_1 || A0.grab_L || A0.grab_R || A0.door_L || A0.door, sd = Math.sign(s0.z - (A0.hpoint || A0.stand).z) || -1;
      const end = truckM.localToWorld(new THREE.Vector3(s0.x, 0, s0.z + sd * 0.7));
      const dir = new THREE.Vector3(Math.sin(1.4), 0, Math.cos(1.4));
      // (walking up at 2.2 units/s, 57 degrees off the cab, and getting on without stopping)
      state.riding = null; state.isWalking = true;
      for (let i = 0; i < 90; i++) { const p = end.clone().addScaledVector(dir, -(89 - i) * 2.2 / 60); state.botPos = { x: p.x, z: p.z }; keloGroup.position.copy(p); keloGroup.rotation.set(0, 1.4, 0); if (i === 0) { carriedObject = new THREE.Object3D(); keloGroup.add(carriedObject); } MODE = 'walk'; keloMotion.lastCall = T + 1 / 60; keloMotion.speed = 2.2; frame('walk'); }
      state.isWalking = false; state.riding = 'truck'; state.botPos = { x: 20, z: -10 };
      let worst = { cm: 0, at: '' };
      // (live the walk mode and its arm swing stay on into the climb's first frames: the clip's arms then dropped
      // under a reach weight still coming in, 15-27 cm a frame on the snowmobile)
      keloGroup.remove(carriedObject); carriedObject = null;
      for (let i = 0; i < 60; i++) { if (i === 20) MODE = null; frame('in'); const a = REC[REC.length - 2], b = REC[REC.length - 1];
        for (const k of ['lHand', 'rHand', 'lFoot', 'rFoot']) { const m = Math.hypot(b.j[k][0] - a.j[k][0], b.j[k][1] - a.j[k][1], b.j[k][2] - a.j[k][2]) / PU * 100; if (m > worst.cm) worst = { cm: m, at: k + ' frame ' + i + ' u ' + (b.u || 0).toFixed(3) }; } }
      MODE = null;
      return JSON.stringify(worst);
    })()`));
    console.log('# CAB ' + file + ' mid-walk boarding: fastest hand or foot ' + r.cm.toFixed(1) + ' cm a frame (' + r.at + ')');
    assert.ok(r.cm < 9, `a hand or foot moved ${r.cm.toFixed(1)} cm in one frame getting on mid-walk (${r.at})`);
  });

  // (tools/blender/vehicles/README.md: he gets on from the left board and swings his right leg over the saddle.
  // Straight across, that leg went through the saddle and the tunnel under it: 9.6 cm deep getting on, 12.3 off.)
  it('snowmobile: the leg swung over the saddle never goes through it or the tunnel, on or off', () => {
    const ctx = setup('?keloadult=1', 'snowmobile');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // (the saddle pad and the tunnel under it, model frame metres: snowmobile.py seat_pad, tunnel, tunnel_side)
      const BOX = [{ min: [-1.005, 0.54, -0.23], max: [0.045, 0.69, 0.23] }, { min: [-1.445, 0.18, -0.28], max: [0.405, 0.55, 0.28] }];
      const depth = p => { let d = 0; for (const b of BOX) { let m = Infinity; for (let k = 0; k < 3; k++) { const v = p.getComponent(k); if (v < b.min[k] || v > b.max[k]) { m = 0; break; } m = Math.min(m, v - b.min[k], b.max[k] - v); } d = Math.max(d, m); } return d; };
      // (keloLeft* is his right leg: on the left board to start, on the right one seated)
      const legs = { over: [[keloLeftLeg, keloLeftKnee], [keloLeftKnee, keloLeftFoot]], near: [[keloRightLeg, keloRightKnee], [keloRightKnee, keloRightFoot]] };
      const worst = {};
      const fr = frame; frame = tag => { fr(tag); if (!/^(in|drive|out)$/.test(tag)) return; scene.updateMatrixWorld(true);
        for (const k in legs) for (const [a, b] of legs[k]) { const A = W(a), B = W(b); for (let i = 0; i <= 8; i++) { const d = depth(truckM.worldToLocal(A.clone().lerp(B, i / 8)).divideScalar(PU)) * 100;
          const key = tag + ' ' + k; worst[key] = Math.max(worst[key] || 0, d); } } };
      rideAll(0);
      state.riding = null; const end = truckM.localToWorld(new THREE.Vector3(-0.35 * PU, 0, -0.4 * PU - 0.7));
      for (let i = 0; i < 330; i++) { state.botPos = { x: end.x, z: end.z }; keloGroup.position.copy(end); keloGroup.rotation.set(0, 0.4 + Math.PI / 2, 0); frame('out'); }
      return JSON.stringify({ worst, straddle: keloCabOf(truckM).straddle });
    })()`));
    console.log('# CAB snowmobile legs inside the saddle/tunnel (cm): ' + Object.entries(r.worst).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '));
    assert.ok(r.straddle, 'the snowmobile counts as astride');
    for (const tag of ['in', 'drive', 'out']) assert.ok((r.worst[tag + ' over'] || 0) < 0.5, `${tag}: the leg swung over is ${r.worst[tag + ' over'].toFixed(1)} cm inside the saddle or tunnel`);
    assert.ok((r.worst['drive near'] || 0) < 0.5, 'seated, the left leg is inside the saddle');
    // (facing the side while the leg went over, his knees pointed across the saddle: the left leg, on its board, folded
    // into the pad, 3.4 cm getting on and 7.4 getting off)
    for (const tag of ['in', 'out']) assert.ok((r.worst[tag + ' near'] || 0) < 0.5, `${tag}: the left leg is ${(r.worst[tag + ' near'] || 0).toFixed(1)} cm inside the saddle or tunnel`);
  });

  // (live, the sled pitched 0.2-0.33 rad on a slope: his legs were 1.1-4.1 cm inside the saddle and tunnel, seated
  // and as he got off. js/vehicles.js tilts a rider by 0.65 of the pitch; on a seat he now tilts with it all.)
  it('snowmobile pitched up or down a slope: his legs stay out of the saddle and tunnel, getting on and seated', () => {
    const worst = {};
    for (const pitch of [0.3, -0.3]) {
      const ctx = setup('?keloadult=1', 'snowmobile');
      const r = JSON.parse(runInCtx(ctx, `(() => {
        const BOX = [{ min: [-1.005, 0.54, -0.23], max: [0.045, 0.69, 0.23] }, { min: [-1.445, 0.18, -0.28], max: [0.405, 0.55, 0.28] }];
        const depth = p => { let d = 0; for (const b of BOX) { let m = Infinity; for (let k = 0; k < 3; k++) { const v = p.getComponent(k); if (v < b.min[k] || v > b.max[k]) { m = 0; break; } m = Math.min(m, v - b.min[k], b.max[k] - v); } d = Math.max(d, m); } return d; };
        const legs = [[keloLeftLeg, keloLeftKnee], [keloLeftKnee, keloLeftFoot], [keloRightLeg, keloRightKnee], [keloRightKnee, keloRightFoot]];
        const worst = {};
        TILT = () => ({ bank: 0, pitch: ${pitch} });
        const fr = frame; frame = tag => { fr(tag); if (!/^(in|drive)$/.test(tag)) return; scene.updateMatrixWorld(true);
          for (const [a, b] of legs) { const A = W(a), B = W(b); for (let i = 0; i <= 8; i++) worst[tag] = Math.max(worst[tag] || 0, depth(truckM.worldToLocal(A.clone().lerp(B, i / 8)).divideScalar(PU)) * 100); } };
        rideAll(0);
        return JSON.stringify(worst);
      })()`));
      for (const k in r) worst[k + ' ' + pitch] = r[k];
    }
    console.log('# CAB snowmobile pitched, legs inside the saddle/tunnel (cm): ' + Object.entries(worst).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '));
    for (const k in worst) assert.ok(worst[k] < 0.5, `${k}: a leg ${worst[k].toFixed(1)} cm inside the saddle or tunnel`);
  });

  // (live, trial 2026-12-15, the row-crop tractor: his throttle foot 5.7 cm and the other 4.2 cm off their pedals
  // already as js/kelo-ik.js keloApplyPedals left them, nothing moved after; it turned the world targets into his
  // frame by his heading alone, and on a slope he tilts with the seat)
  it('row-crop tractor on a slope (adult): his feet stay on their pedals while he sits tilted with the seat', { skip: cabSkip('tractor') }, () => {
    const worst = {};
    for (const [bank, pitch] of [[0.05, 0.04], [-0.06, -0.03]]) {
      const ctx = setup('?keloadult=1', 'tractor');
      const r = JSON.parse(runInCtx(ctx, `(() => {
        let gap = 0;
        TILT = () => ({ bank: ${bank}, pitch: ${pitch} });
        const fr = frame; frame = tag => { fr(tag); if (tag !== 'drive' || !keloIK.pedalHas || keloIK.pedalW < 0.999) return;
          const T = keloIK.pedalT; gap = Math.max(gap, W(keloLeftFoot).distanceTo(T.L) / PU * 100, W(keloRightFoot).distanceTo(T.R) / PU * 100); };
        rideAll(0);
        return JSON.stringify({ gap });
      })()`));
      worst[bank + '/' + pitch] = r.gap;
    }
    console.log('# CAB row-crop tilted, feet off their pedals (cm): ' + Object.entries(worst).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '));
    for (const k in worst) assert.ok(worst[k] < 1, `bank/pitch ${k}: a foot ${worst[k].toFixed(1)} cm off its pedal`);
  });

  // (a kayak: he sits on the floor with his legs out. Knee-forward alone runs along a level leg, and his knees fell
  // down or in, level with his ankles; they bend up now. The model is on fix/std-blender-vehicles until it merges.)
  it('kayak: sitting with the legs out, each knee bends up, above its hip and its ankle', { skip: !fs.existsSync(path.join(__dirname, '..', 'assets/models/vehicles/kayak.glb')) && 'kayak.glb not on this branch' }, () => {
    const ctx = setup('?keloadult=1', 'kayak');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      rideAll(0);
      const L = o => truckM.worldToLocal(W(o)).divideScalar(PU);
      const knee = [[keloLeftLeg, keloLeftKnee, keloLeftFoot], [keloRightLeg, keloRightKnee, keloRightFoot]].map(([h, k, f]) => { const H = L(h), K = L(k), F = L(f); return Math.min(K.y - H.y, K.y - F.y) * 100; });
      return JSON.stringify({ knee });
    })()`));
    console.log('# CAB kayak: knees above hip and ankle (cm) ' + r.knee.map(v => v.toFixed(1)).join(' / '));
    for (const k of r.knee) assert.ok(k > 3, `a knee ${k.toFixed(1)} cm above the lower of its hip and ankle`);
  });

  it('the vehicle waits, still, while he climbs in (js/motion.js keloLocomote)', () => {
    const ctx = setup('?keloadult=1');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // (only the moving: no path finding or obstacles in this sandbox)
      nextPathDirection = (x, z, t) => { const l = Math.hypot(t.x - x, t.z - z) || 1; return [(t.x - x) / l, (t.z - z) / l]; };
      var obstacles = []; walkGoalFor = t => t; pushOutOfObstacles = () => {};
      state.riding = 'truck'; state.ridingSpeed = 1.5; state.ridingMode = 'land';
      state.targetPos = { x: state.botPos.x + 30 * Math.sin(state.botRotY), z: state.botPos.z + 30 * Math.cos(state.botRotY) };   // (straight ahead)
      const p0 = { ...state.botPos }, yaw0 = state.botRotY, out = [];
      // (the first step after he gets on comes before updateVehicles starts the climb clip: it waits too)
      const pre = { ...state.botPos }, preBoarding = keloCabBoarding();
      keloLocomote(Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z), 1 / 60, T);
      const preMoved = Math.hypot(state.botPos.x - pre.x, state.botPos.z - pre.z);
      for (let i = 0; i < 420; i++) {
        frame('in');
        const cur = keloClip.cur, boarding = keloCabBoarding();
        const before = { ...state.botPos };
        keloLocomote(Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z), 1 / 60, T);
        out.push({ boarding, phase: cur && cur.phase, moved: Math.hypot(state.botPos.x - before.x, state.botPos.z - before.z) });
      }
      const inF = out.filter(f => f.boarding);
      // (no climb clip ever comes: it waits one second at most)
      // (on a clock that stands still: with the real one a busy machine lost the millisecond between the two looks)
      state.riding = null; frame('off'); state.riding = 'truck'; const now0 = Date.now(), dn = Date.now; keloClip.cur = null; Date.now = () => now0;
      const w0 = keloCabBoarding(); Date.now = () => now0 + KELO_CAB_BOARD_WAIT + 1; const w1 = keloCabBoarding(); Date.now = dn;
      return JSON.stringify({ preBoarding, preMoved, w0, w1, nIn: inF.length, movedIn: Math.max(...inF.map(f => f.moved)), yawIn: Math.abs(state.botRotY - yaw0), after: out.filter(f => !f.boarding && f.phase === 'loop').reduce((a, f) => a + f.moved, 0) });
    })()`));
    assert.ok(r.preBoarding, 'he counts as climbing in from the moment he gets on');
    assert.equal(r.preMoved, 0, 'the vehicle moved in the step before the climb clip started');
    assert.ok(r.w0 && !r.w1, 'with no climb clip the vehicle waits one second, then goes: ' + r.w0 + ' ' + r.w1);
    assert.ok(r.nIn > 100, 'he climbed in for ' + r.nIn + ' frames');
    assert.equal(r.movedIn, 0, 'the vehicle moved while he climbed in');
    assert.ok(r.yawIn < 1e-9, 'the vehicle turned while he climbed in');
    // (this sandbox has no game loop, so the mover sets off from rest every call: it only has to move at all)
    assert.ok(r.after > 0.005, 'and sets off once he is in the seat: ' + r.after.toFixed(3));
  });

  it('a finished build (the ultralight) has its anchors deeper in the mesh: found there too', () => {
    const ctx = setup('?keloadult=1', 'ultralight');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // (as js/buildmodels.js leaves a finished build: the vehicle's group, a miniature, the staged model)
      truckM.remove(wrap); const mini = new THREE.Group(); mini.add(wrap); truckM.add(mini); delete truckM.userData.keloCab;
      const C = keloCabOf(truckM);
      return JSON.stringify({ found: Boolean(C), wrap: C ? C.wrap === wrap : false, hands: C ? Boolean(C.hand.l && C.hand.r) : false });
    })()`));
    assert.deepEqual(r, { found: true, wrap: true, hands: true });
  });

  it('a finished build drawn in metres at 1.6x (the staged ultralight): every anchor lands where it is at full size', () => {
    const ctx = setup('?keloadult=1', 'ultralight');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      truckM.remove(wrap); const mini = new THREE.Group(); mini.add(wrap); truckM.add(mini); delete truckM.userData.keloCab;
      wrap.scale.setScalar(1.6); truckM.position.set(20, 0, -10); truckM.rotation.y = 0.4; truckM.updateMatrixWorld(true);
      const C = keloCabOf(truckM), A = wrap.userData.anchors, cm = (a, b) => a.distanceTo(b) / PU * 100;
      const want = n => truckM.localToWorld(A[n].clone());
      const steps = C.steps.map(n => cm(C.wrap.localToWorld(A[n].clone()), want(n)));
      return JSON.stringify({ frame: C.wrap !== wrap, hp: cm(C.hp.getWorldPosition(new THREE.Vector3()), want('hpoint').add(new THREE.Vector3(C.slide, 0, 0).applyQuaternion(truckM.quaternion))), steps: Math.max(0, ...steps), again: keloCabOf(truckM) === C });
    })()`));
    assert.ok(r.frame, 'works in a frame at the vehicle scale');
    assert.ok(r.hp < 0.01, 'H-point ' + r.hp.toFixed(2) + ' cm from where it is at full size');
    assert.ok(r.steps < 0.01, 'steps ' + r.steps.toFixed(2) + ' cm off');
    assert.ok(r.again);
  });

  // The hot-air balloon (tools/blender/vehicles/balloon.py): he stands in the basket, no seat. Live (machine #11,
  // scripts/live-balloon.cjs, 2 runs) before the standing-basket path: soles 6.1 cm median / 11.2 max under the
  // basket floor while flying, the first boarding frame moved a foot 20-28 cm and a hand 14-16 cm, and his hands were
  // 117-148 cm from the blast-valve and vent-line grips (js/kelo-cab.js took only cabs with a seat, mark_hpoint).
  const BALLOON = fs.existsSync(path.join(__dirname, '..', 'assets/models/vehicles/balloon.glb')) ? false : 'balloon.glb not on this branch';
  // (the basket's wall face and the rim's top, from balloon.py: BW 0.97 m, WALL 1.195 m, rim rod 5 cm round at WALL + 0.03)
  const BASKET_M = { hz: 0.97 / 2, rimTop: 1.195 + 0.08 };
  function balloonRide(ctx) {
    return JSON.parse(runInCtx(ctx, `(() => {
      const C0 = keloCabOf(truckM);
      if (!C0) return JSON.stringify({ cab: false });
      const start = rideAll(0);
      const C = keloCabOf(truckM), A = C.A, ank = KELO_IK.ankle;
      // (the balloon sways a little in flight, js/vehicles.js: about 0.03 rad each way)
      const t0 = T; TILT = t => ({ bank: 0.032 * Math.sin((t - t0) * 0.85), pitch: 0.026 * Math.cos((t - t0) * 0.68) });
      let sole = 0, across = 0, grip = 0;
      const M = p => truckM.worldToLocal(new THREE.Vector3().fromArray(p));
      for (let i = 0; i < 120; i++) {
        frame('fly');
        const f = REC[REC.length - 1];
        for (const k of ['lFoot', 'rFoot']) sole = Math.max(sole, Math.abs(M(f.j[k]).y - ank - A.stand.y) / PU * 100);
        const r = M(f.root); across = Math.max(across, Math.hypot(r.x - A.stand.x, r.z - A.stand.z) / PU * 100);
        for (const [k, o] of [['lHand', C.hand.l], ['rHand', C.hand.r]]) if (o) grip = Math.max(grip, new THREE.Vector3().fromArray(f.j[k]).distanceTo(W(o)) / PU * 100);
      }
      TILT = null;
      // (each on its own side of him: keloLeft* on his right, C.right, which faces between the two grips)
      const f = REC[REC.length - 1], sides = { hands: M(f.j.lHand).sub(M(f.j.rHand)).dot(C.right), feet: M(f.j.lFoot).sub(M(f.j.rFoot)).dot(C.right) };
      // the blast valve pulled down and the vent line drawn: each hand goes with its grip
      const ctl = wrap.userData.controls, q = [ctl.blast_valve, ctl.vent_line].map(h => h.quaternion.clone());
      ctl.blast_valve.rotateZ(0.1);   /* (as far as js/cabcontrols.js turns it) */ ctl.vent_line.rotateX(0.2);
      let pulled = 0;
      for (let i = 0; i < 60; i++) { frame('fly'); const g = REC[REC.length - 1];
        if (i > 20) for (const [k, o] of [['lHand', C.hand.l], ['rHand', C.hand.r]]) pulled = Math.max(pulled, new THREE.Vector3().fromArray(g.j[k]).distanceTo(W(o)) / PU * 100); }
      ctl.blast_valve.quaternion.copy(q[0]); ctl.vent_line.quaternion.copy(q[1]);
      for (let i = 0; i < 40; i++) frame('drive');
      // out: over the rim and down to where the driving code stood him
      state.riding = null; const end = start.clone();
      for (let i = 0; i < 330; i++) { state.botPos = { x: end.x, z: end.z }; keloGroup.position.copy(end); keloGroup.rotation.set(0, 0.4 + Math.PI / 2, 0); frame('out'); }
      const fin = REC[REC.length - 1];
      return JSON.stringify({ cab: true, hands: [Boolean(C.hand.l), Boolean(C.hand.r)], sole, across, grip, pulled, sides, snaps: snaps(),
        endGap: Math.hypot(fin.root[0] - end.x, fin.root[2] - end.z) / PU * 100,
        rec: REC.map((f, i) => ({ i, tag: f.tag, u: f.u, root: f.root, j: f.j, legs: f.legs })).filter(f => /^(stand|in|drive|out)$/.test(f.tag)) });
    })()`));
  }
  function balloonSetup() {
    const ctx = setup('?keloadult=1', 'balloon');
    // (each frame also his knees and hip joints, for the legs going over the rim)
    runInCtx(ctx, `const _frame0 = frame; frame = function (tag) { _frame0(tag); REC[REC.length - 1].legs = [[keloLeftLeg, keloLeftKnee, keloLeftFoot], [keloRightLeg, keloRightKnee, keloRightFoot]].map(l => l.map(o => W(o).toArray())); };`);
    return ctx;
  }

  it('balloon (adult): stands with his soles on the basket floor and his hands on the blast-valve and vent-line grips, the balloon swaying', { skip: BALLOON }, () => {
    const r = balloonRide(balloonSetup());
    assert.ok(r.cab, 'the balloon is a standing basket js/kelo-cab.js takes (mark_stand)');
    console.log('# CAB balloon: soles ' + r.sole.toFixed(1) + ' cm off the floor, root ' + r.across.toFixed(1) + ' cm across, hands ' + r.grip.toFixed(1) + ' cm from the grips (' + r.pulled.toFixed(1) + ' pulled)');
    assert.ok(r.sole < 1, `soles ${r.sole.toFixed(1)} cm off the basket floor (mark_stand)`);
    assert.ok(r.across < 1, `root ${r.across.toFixed(1)} cm across from the floor mark`);
    assert.deepEqual(r.hands, [true, true], 'a hand on each grip');
    assert.ok(r.grip < 3, `a hand ${r.grip.toFixed(1)} cm from its grip`);
    assert.ok(r.pulled < 3, `a hand ${r.pulled.toFixed(1)} cm from its grip with the blast valve pulled and the vent line drawn`);
    assert.ok(r.sides.hands > 0 && r.sides.feet > 0, `limbs crossed: hands ${r.sides.hands.toFixed(3)}, feet ${r.sides.feet.toFixed(3)}`);
  });

  it('balloon (adult): climbs in from the toe hole over the rim and out again, his legs never through the wicker wall, never snapping', { skip: BALLOON }, () => {
    const ctx = balloonSetup();
    const r = balloonRide(ctx);
    assert.ok(r.cab, 'the balloon is a standing basket js/kelo-cab.js takes (mark_stand)');
    // in the basket's own frame: a leg (hip to knee, knee to ankle) that crosses the wall's face under the rim's top
    const M = JSON.parse(runInCtx(ctx, `JSON.stringify(truckM.matrixWorld.clone().invert().elements)`));
    const loc = p => { const e = M; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; };
    const U = 1.6, wz = BASKET_M.hz * U, top = BASKET_M.rimTop * U;
    let through = { cm: 0, at: '' }, step = { cm: 0, at: '' }, first = null;
    r.rec.forEach((f, i) => {
      if (f.tag !== 'in' && f.tag !== 'out' && f.tag !== 'drive') return;
      for (const leg of f.legs) for (const [a, b] of [[leg[0], leg[1]], [leg[1], leg[2]]]) {
        const A = loc(a), B = loc(b);
        if ((A[2] - wz) * (B[2] - wz) >= 0) continue;
        const k = (wz - A[2]) / (B[2] - A[2]), y = A[1] + (B[1] - A[1]) * k, x = A[0] + (B[0] - A[0]) * k;
        if (Math.abs(x) > 1.37 / 2 * U) continue;
        const d = (top - y) / U * 100;
        if (d > through.cm) through = { cm: d, at: f.tag + '@' + i + ' u ' + (f.u === null ? '-' : f.u.toFixed(2)) };
      }
      const p = r.rec[i - 1];
      if (!p || p.i !== f.i - 1) return;      // (frames next to each other only: the flying ones are left out)
      for (const k of ['lFoot', 'rFoot', 'lHand', 'rHand']) {
        const d = Math.hypot(f.j[k][0] - p.j[k][0], f.j[k][1] - p.j[k][1], f.j[k][2] - p.j[k][2]) / U * 100;
        if (f.tag === 'in' && first === null) first = d;
        if (d > step.cm) step = { cm: d, at: f.tag + ' ' + k + '@' + i + ' u ' + (f.u === null ? '-' : f.u.toFixed(2)) };
      }
      if (f.tag === 'in' && p.tag !== 'in') first = Math.max(...['lFoot', 'rFoot', 'lHand', 'rHand'].map(k => Math.hypot(f.j[k][0] - p.j[k][0], f.j[k][1] - p.j[k][1], f.j[k][2] - p.j[k][2]) / U * 100));
    });
    console.log('# CAB balloon climb: leg under the rim top ' + through.cm.toFixed(1) + ' cm (' + through.at + '), biggest one-frame move ' + step.cm.toFixed(1) + ' cm (' + step.at + '), first frame in ' + (first || 0).toFixed(1) + ' cm, end ' + r.endGap.toFixed(1) + ' cm');
    assert.ok(through.cm <= 0, `a leg went through the wicker wall ${through.cm.toFixed(1)} cm under the rim's top (${through.at})`);
    assert.ok(first < 6, `the first frame getting in moved a hand or foot ${first.toFixed(1)} cm`);
    assert.ok(step.cm < 9, `a hand or foot moved ${step.cm.toFixed(1)} cm in one frame (${step.at})`);
    assert.deepEqual(r.snaps, [], 'snaps');
    assert.ok(r.endGap < 1, `ends where the driving code stood him: ${r.endGap.toFixed(2)} cm across`);
  });

  // (live, trial 2026-12-15, the balloon: for the first 40 frames of boarding his feet were left to the walking leg IK
  // while it faded out, js/kelo-ik.js ran keloApplyPedals only once its own weight was up, and that weight only rises
  // inside it; then both feet jumped 21-30 cm a frame to the climb, already 14% of the way up)
  for (const file of ['dumptruck', 'balloon']) it(file + ' (adult): his feet are on the climb from the first frames he gets on', { skip: cabSkip(file) }, () => {
    const ctx = setup('?keloadult=1', file);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const gaps = []; const f0 = frame;
      frame = function (tag) { f0(tag);
        if (tag !== 'in' || !state.riding) return;
        const T = keloCabFeetTargets(); if (!T) { gaps.push(-1); return; }
        const leg = (KELO_THIGH + KELO_SHIN) * (T.maxR || 0.985);
        // (a target out of his reach: as near as his leg gets to it)
        const reach = (hip, t) => { const h = W(hip), d = t.clone().sub(h), n = d.length(); return n > leg ? h.add(d.multiplyScalar(leg / n)) : t.clone(); };
        gaps.push(Math.max(W(keloLeftFoot).distanceTo(reach(keloLeftLeg, T.L)), W(keloRightFoot).distanceTo(reach(keloRightLeg, T.R))) / PU * 100); };
      rideAll(0);
      const first = gaps.slice(10, 90);
      return JSON.stringify({ max: Math.max(...first), at: 10 + first.indexOf(Math.max(...first)) });
    })()`));
    console.log('# CAB ' + file + ' boarding: feet off the climb up to ' + r.max.toFixed(1) + ' cm (frame ' + r.at + ')');
    assert.ok(r.max < 2, `a foot ${r.max.toFixed(1)} cm off the climb at boarding frame ${r.at}`);
  });

  // (live, trial 2026-12-15, the balloon: js/vehicles.js boardingSpot stood him 1.9 u out on the model's -z side,
  // the toe hole is in its +z wall, so he went up over the rim and through the basket to it: feet 10-12 cm a frame
  // for frames 38-50 of boarding, his root through the wicker)
  // (boats board from the dock or the shore, boardingSpot's own water branch; their step is on the middle line)
  for (const file of CABS.filter(f => !['canoe', 'kayak', 'rowboat'].includes(f)).concat('balloon')) it(file + ': the spot he walks to for getting on is on the side of its steps', { skip: cabSkip(file) }, () => {
    // (js/vehicles.js's own boardingSpot, loaded before js/kelo-cab.js as in the bundle)
    // (with its helper boardingSpotInside, fix/std-vehicles2: the other side when the door side is in a building)
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/vehicles.js'), 'utf8'), at = src.indexOf('function boardingSpot(v) {');
    const fn = name => { const i = src.indexOf('function ' + name + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n    }\n', i) + 6); };
    const ctx = setup('?keloadult=1', file, `var vehicleMeshes = {}; var vehicleTypeFor = () => ({ mode: 'land' }); ${src.slice(at, src.indexOf('\n    }\n', at) + 6)} ${fn('boardingSpotInside')}`);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const out = [];
      for (const rotY of [0, 1.1, -2.6]) {
        const v = { id: 'v1', name: 'test', x: 12, z: -7, rotY };
        truckM.position.set(v.x, 0, v.z); truckM.rotation.set(0, rotY, 0); vehicleMeshes.v1 = truckM; truckM.updateMatrixWorld(true);
        delete truckM.userData.keloCab; const C = keloCabOf(truckM);
        if (!C || !C.steps.length) return JSON.stringify({ none: true });
        const s = boardingSpot(v), st = C.wrap.localToWorld(C.A[C.steps[0]].clone());
        const lz = p => Math.sin(rotY) * (p.x - v.x) + Math.cos(rotY) * (p.z - v.z);
        out.push({ spot: lz(s), step: lz(st), d: Math.hypot(s.x - st.x, s.z - st.z) / PU });
      }
      return JSON.stringify(out);
    })()`));
    if (r.none) return;
    for (const o of r) {
      console.log('# CAB ' + file + ' boarding spot ' + o.spot.toFixed(2) + ' u across, its first step ' + o.step.toFixed(2) + ' u, ' + o.d.toFixed(2) + ' m apart');
      assert.ok(Math.sign(o.spot) === Math.sign(o.step), `the boarding spot (${o.spot.toFixed(2)} u) is across the vehicle from its steps (${o.step.toFixed(2)} u)`);
    }
  });

  it('a truck without anchors (no GLB yet) is placed exactly as before', () => {
    const ctx = setup('');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      delete wrap.userData.anchors; delete truckM.userData.keloCab;
      state.riding = 'truck'; frame('in');
      return JSON.stringify({ root: keloGroup.position.toArray(), feet: keloCabFeetTargets() });
    })()`));
    assert.ok(Math.abs(r.root[1] - 1.5) < 0.05, 'the old seat height: ' + r.root[1]);
    assert.equal(r.feet, null);
  });
});
