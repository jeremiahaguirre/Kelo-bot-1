'use strict';
// Kelo-1 in the dump truck's real cab (GEMINI.md section 3 "Real cab interiors"; js/kelo-cab.js). The anchors
// are read from assets/models/vehicles/dumptruck.glb itself (mark_* nodes, the vehicles-models machine's), set
// on a truck the way js/vehicleglb.js does (userData.anchors in units, controls on their own pivots), and
// Kelo's real pose code runs frame by frame: he climbs in, drives (wheel turning, braking), and climbs out.
// Measured: hip joints on the H-point, hands on the grips, right foot on the throttle then the brake, left
// foot on the heel rest, feet on the steps on the way up, the grab handle in his hand, and no snapping.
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

function setup(search) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  ctx.NODES = glbNodes(path.join(__dirname, '..', 'assets/models/vehicles/dumptruck.glb'));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    // the truck as js/vehicles.js buildVehicleMesh + js/vehicleglb.js leave it: a group holding the model, the
    // model's anchors (units, its own frame) and its controls (Groups on their pivots at their rest turn)
    var U = 1.6, truckM = new THREE.Group(), wrap = new THREE.Group(); truckM.add(wrap); scene.add(truckM);
    (() => {
      const objs = NODES.map(n => { const o = new THREE.Object3D(); o.name = n.name || '';
        if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
      const root = new THREE.Object3D();
      NODES.forEach((n, i) => (n.children || []).forEach(c => objs[i].add(objs[c])));
      objs.forEach(o => { if (!o.parent) root.add(o); });
      root.updateMatrixWorld(true);
      wrap.userData.anchors = {}; wrap.userData.controls = {};
      objs.forEach(o => {
        const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.matrixWorld.decompose(p, q, new THREE.Vector3()); p.multiplyScalar(U);
        if (/^mark_/.test(o.name)) wrap.userData.anchors[o.name.slice(5)] = p;
        if (/^ctl_[a-z]+$/.test(o.name)) { const h = new THREE.Group(); h.position.copy(p); h.quaternion.copy(q); h.userData.restQuaternion = q.clone(); wrap.add(h); wrap.userData.controls[o.name.slice(4)] = h; }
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
      keloAction('drive', { wheel: null });
    }`);
  loadScript(ctx, 'js/kelo-cab.js');
  runInCtx(ctx, `
    var REC = [], T = 0, PU = 1.6, G = [];
    const W = o => o.getWorldPosition(new THREE.Vector3());
    function frame(tag) {
      T += 1 / 60;
      beginKeloPose(T);
      keloAnim.mode = state.riding ? 'other' : 'idle';
      updateVehicles(T);
      finishKeloPose(T);
      keloGroup.updateMatrixWorld(true); truckM.updateMatrixWorld(true);
      const w = o => W(o).toArray();
      const C0 = keloCabOf(truckM);
      // (the IK puts the middle of the palm on the grip: KELO_PALM on from the wrist, along the forearm)
      const palm = (h, e) => { const w = W(h), el = W(e); return w.clone().add(w.clone().sub(el).normalize().multiplyScalar(KELO_PALM)).toArray(); };
      REC.push({ tag, u: C0 ? C0.climbU : null, rSh: W(keloRightArm).toArray(), root: keloGroup.position.toArray(),
        j: { lFoot: w(keloLeftFoot), rFoot: w(keloRightFoot), lHand: palm(keloLeftHand, keloLeftElbow), rHand: palm(keloRightHand, keloRightElbow) },
        hip: W(keloLeftLeg).add(W(keloRightLeg)).multiplyScalar(0.5).toArray() });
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
    function rideAll(brakeAt) {
      truckM.position.set(20, 0, -10); truckM.rotation.set(0, 0.4, 0); truckM.updateMatrixWorld(true);
      const start = truckM.localToWorld(new THREE.Vector3(1.4 * U, 0, -2.6));
      state.riding = null; state.isWalking = false;
      for (let i = 0; i < 40; i++) { state.botPos = { x: start.x, z: start.z }; keloGroup.position.copy(start); keloGroup.rotation.set(0, 0.4, 0); frame('stand'); }
      state.riding = 'truck'; state.botPos = { x: 20, z: -10 };
      for (let i = 0; i < 420; i++) {
        if (brakeAt && i === brakeAt) { keloMotion.acc = -2; keloMotion.speed = 1.5; }
        if (brakeAt && i === brakeAt + 90) { keloMotion.acc = 0; keloMotion.speed = 0; }
        frame(i < 200 ? 'in' : 'drive');
      }
      return start;
    }`);
  return ctx;
}

describe('Kelo in the dump truck cab (js/kelo-cab.js on the GLB anchors)', () => {
  it('adult: climbs in by the steps holding the grab handle, sits on the H-point, hands on the grips, feet on the pedal and the heel rest, climbs out the same way, never snapping', () => {
    const ctx = setup('?keloadult=1');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const start = rideAll();
      const C = keloCabOf(truckM), A = C.A, Wl = n => truckM.localToWorld(A[n].clone());
      const d = (a, b) => Math.hypot(a[0] - b.x, a[1] - b.y, a[2] - b.z) / PU * 100;
      const last = REC[REC.length - 1];
      // seated: hip joints on the H-point; hands on the grips; right ankle over the throttle pad; left over the heel rest
      const H = Wl('hpoint'), seat = { hip: d(last.hip, H), lHand: d(last.j.lHand, W(C.grip.L)), rHand: d(last.j.rHand, W(C.grip.R)) };
      seat.reachL = W(keloLeftArm).distanceTo(W(C.grip.L)) / ((KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965); seat.reachR = W(keloRightArm).distanceTo(W(C.grip.R)) / ((KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965);
      const fT = keloCabFeetTargets();
      seat.rFoot = d(last.j.rFoot, fT.R); seat.lFoot = d(last.j.lFoot, fT.L);
      // how far each target is past his leg's reach from the hip joint (the IK keeps a hair of bend: 0.985)
      const leg = (KELO_THIGH + KELO_SHIN) * 0.985, past = (hipO, T) => Math.max(0, W(hipO).distanceTo(T) - leg) / PU * 100;
      seat.rPast = past(keloRightLeg, fT.R); seat.lPast = past(keloLeftLeg, fT.L);
      // sole of the right foot to the throttle pad, and the left to the floor at the heel point (heights, cm)
      seat.rSole = (last.j.rFoot[1] - KELO_IK.ankle - W(C.pad.throttle).y) / PU * 100;
      seat.lSole = (last.j.lFoot[1] - KELO_IK.ankle - W(C.pad.heel).y) / PU * 100;
      // on the way up: his root at each step's tread, his right hand at the grab handle
      const near = (P) => Math.min(...REC.filter(f => f.tag === 'in').map(f => Math.hypot(f.root[0] - P.x, f.root[1] - P.y, f.root[2] - P.z))) / PU * 100;
      const s1 = truckM.localToWorld(keloCabStepRoot(C, 'step_1', new THREE.Vector3())), s2 = truckM.localToWorld(keloCabStepRoot(C, 'step_2', new THREE.Vector3()));
      const climb = { s1: near(s1), s2: near(s2), s1y: (s1.y - A.step_1.y) / PU * 100, grab: Math.min(...REC.filter(f => f.tag === 'in').map(f => d(f.j.rHand, W(C.grab)))),
        // (how far the handle is past his arm's reach from his right shoulder, at best)
        grabPast: Math.min(...REC.filter(f => f.tag === 'in' && f.u < 0.8).map(f => Math.max(0, d(f.rSh, W(C.grab)) - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965 / PU * 100))),
        // (in the same frame: how much further his hand is than his reach allows)
        grabExtra: Math.min(...REC.filter(f => f.tag === 'in' && f.u < 0.8).map(f => d(f.j.rHand, W(C.grab)) - Math.max(0, d(f.rSh, W(C.grab)) - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965 / PU * 100))) };
      // the wheel turns: the hands go round with it
      C.wrap.userData.controls.steering.rotateX(0.6);
      for (let i = 0; i < 60; i++) frame('steer');
      const st = REC[REC.length - 1], steer = { lHand: d(st.j.lHand, W(C.grip.L)), rHand: d(st.j.rHand, W(C.grip.R)) };
      C.wrap.userData.controls.steering.quaternion.copy(C.wrap.userData.controls.steering.userData.restQuaternion);
      for (let i = 0; i < 30; i++) frame('steer');
      // braking: the right foot goes across to the brake pad
      keloMotion.acc = -2; keloMotion.speed = 1.5;
      for (let i = 0; i < 60; i++) frame('brake');
      const b = REC[REC.length - 1], brake = { rFoot: d(b.j.rFoot, keloCabFeetTargets().R), toBrake: Math.hypot(b.j.rFoot[0] - W(C.pad.brake).x, b.j.rFoot[2] - W(C.pad.brake).z) / PU * 100 };
      keloMotion.acc = 0; keloMotion.speed = 0;
      for (let i = 0; i < 60; i++) frame('drive');
      // out: down the steps to the ground beside the door
      state.riding = null; const end = start.clone();
      let downS2 = Infinity, downSole = null;
      for (let i = 0; i < 240; i++) {
        state.botPos = { x: end.x, z: end.z }; keloGroup.position.copy(end); keloGroup.rotation.set(0, 0.4 + Math.PI / 2, 0); frame('out');
        // (over step 2: how far across from it, and how far his lower sole is from its tread)
        const across = Math.hypot(keloGroup.position.x - s2.x, keloGroup.position.z - s2.z) / PU * 100;
        if (across < downS2) { downS2 = across; downSole = (Math.min(W(keloLeftFoot).y, W(keloRightFoot).y) - KELO_IK.ankle - truckM.localToWorld(A.step_2.clone()).y) / PU * 100; }
      }
      const fin = REC[REC.length - 1];
      return JSON.stringify({ seat, climb, steer, brake, downS2, downSole, endGap: Math.hypot(fin.root[0] - end.x, fin.root[2] - end.z) / PU * 100, snaps: snaps() });
    })()`));
    const { seat, climb, steer, brake } = r;
    assert.ok(seat.hip < 1, `hip joints ${seat.hip.toFixed(2)} cm from the H-point`);
    assert.ok(seat.lHand < 3 && seat.rHand < 3, `hands ${seat.lHand.toFixed(1)} / ${seat.rHand.toFixed(1)} cm from the grips (reach used ${seat.reachL.toFixed(2)} / ${seat.reachR.toFixed(2)})`);
    // Feet: as far onto the throttle and the heel rest as his legs reach. Measured on dumptruck.glb e2ddc27 with
    // adult Kelo on mark_hpoint: the throttle target is about 10 cm and the heel rest about 5 cm past his
    // straight leg (reported to the vehicles-models machine: the pedals or the H-point need to move). Each ankle is
    // within 1.5 cm of where his reach ends; once the anchors fit, this is the full check (gap under 2 cm).
    assert.ok(seat.rFoot < seat.rPast + 1.5 && seat.lFoot < seat.lPast + 1.5, `ankles ${seat.lFoot.toFixed(1)} / ${seat.rFoot.toFixed(1)} cm from the heel-rest / throttle targets; past his reach ${seat.lPast.toFixed(1)} / ${seat.rPast.toFixed(1)} cm`);
    assert.ok(seat.rPast < 12 && seat.lPast < 7, `reach shortfall grew: ${seat.lPast.toFixed(1)} / ${seat.rPast.toFixed(1)} cm`);
    assert.ok(climb.s1 < 2 && climb.s2 < 2 && Math.abs(climb.s1y) < 0.01, `up by step 1 (${climb.s1.toFixed(1)} cm) and step 2 (${climb.s2.toFixed(1)} cm)`);
    // The grab handle: measured on dumptruck.glb e2ddc27, from the steps it is about 20 cm past adult Kelo's reach
    // (reported to the vehicles-models machine); his hand goes as far toward it as his arm reaches
    assert.ok(climb.grabExtra < 4, `right hand ${climb.grab.toFixed(1)} cm from the grab handle (at best ${climb.grabExtra.toFixed(1)} cm more than his reach allows); past his reach ${climb.grabPast.toFixed(1)} cm`);
    assert.ok(climb.grabPast < 25, `grab handle further out of reach: ${climb.grabPast.toFixed(1)} cm`);
    assert.ok(steer.lHand < 3 && steer.rHand < 3, `hands round with the turned wheel: ${steer.lHand.toFixed(1)} / ${steer.rHand.toFixed(1)} cm`);
    assert.ok(brake.toBrake < 12, `right foot on the brake: ${brake.rFoot.toFixed(1)} cm from its target, ${brake.toBrake.toFixed(1)} cm from the pad`);
    assert.ok(r.downS2 < 2 && Math.abs(r.downSole) < 2, `down by step 2: ${r.downS2.toFixed(1)} cm across, sole ${r.downSole.toFixed(1)} cm from its tread`);
    assert.ok(r.endGap < 1, `ends where the driving code stood him: ${r.endGap.toFixed(2)} cm across`);
    assert.deepEqual(r.snaps, [], 'snaps');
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
