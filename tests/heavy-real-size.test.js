'use strict';
// The drawn heavy machines are the real named machines at their real size (their bounds are what the game measures
// for colliders and parking), their Blender GLB sits on the drawn pivots and applies with its cab anchors:
//   - crawler dozer: Cat D6 (js/heavymodels.js D6_DIM)
//   - motor grader: Cat 140 (CAT140_DIM)
//   - concrete mixer truck: Mack Granite GU813 with a McNeilus 10 yd drum (js/plantmodels.js MIXER_DIM)

const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./harness');

const ROOT = path.join(__dirname, '..');
const FILES = ['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/items3d.js', 'js/gearmodels.js', 'js/heavykit.js', 'js/roadworks.js',
  'js/heavymodels.js', 'js/plantmodels.js', 'js/vehicleglb.js'];

// the heavy kit paints its decals on a canvas: a 2D context that takes any call
const anyCtx = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : (k in t ? t[k] : anyCtx())), apply: () => anyCtx(), set: () => true });
function documentStub() {
  const el = tag => { const e = H.createElementStub(tag); e.getContext = () => anyCtx(); return e; };
  return { createElement: el, body: el('body'), head: el('head'), documentElement: el('html'), getElementById: () => null, querySelector: () => null,
    querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, createTextNode: t => ({ textContent: String(t) }) };
}

let THREE, scenes = {};
const GLBS = ['dozer.glb', 'grader.glb', 'mixer.glb'];
before(async () => {
  THREE = await import('three');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  for (const file of GLBS) {
    const buf = fs.readFileSync(path.join(ROOT, 'assets/models/vehicles', file));
    scenes[file] = await new Promise((ok, no) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => ok(g.scene), no));
  }
});

function context() {
  const warnings = [];
  const ctx = H.createGameContext(FILES, { THREE: { ...THREE }, document: documentStub(), setInterval: () => 0, clearInterval: () => {},
    console: { ...console, warn: m => warnings.push(String(m)) } });
  ctx.__scenes = scenes;
  return { ctx, warnings };
}

// Build the drawn model at full size (metres): its visible bounds, its named parts' pivots, its seat; then let the
// GLB arrive and report what applied
function build(ctx, call, file) {
  return H.runInCtx(ctx, `(() => {
    const m = ${call};
    const U = 1.6, mini = m.userData.mini, s = mini.scale.x;
    mini.scale.setScalar(1); m.updateMatrixWorld(true);
    const box = new THREE.Box3();
    m.traverse(o => { if (o.isMesh && o.visible && o.geometry) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    const at = o => { const p = new THREE.Vector3(); o.getWorldPosition(p); return [p.x / U, p.y / U, p.z / U]; };
    const parts = {};
    for (const k of ['blade', 'door', 'front', 'drum', 'chute']) if (m.userData[k] && m.userData[k].isObject3D) parts[k] = at(m.userData[k]);
    const wheels = []; m.traverse(o => { if (o.userData.wheelRadius) wheels.push({ p: at(o), r: o.userData.wheelRadius / U }); });
    const seat = m.userData.seat;
    mini.scale.setScalar(s);
    const out = { min: [box.min.x / U, box.min.y / U, box.min.z / U], max: [box.max.x / U, box.max.y / U, box.max.z / U], parts, wheels,
      seat: [seat.x / U, seat.y / U, seat.z / U], drumTilt: m.userData.drum ? m.userData.drum.parent.rotation.z : null, sitOffset: KELO_SIT_OFFSET / U, bladeEdge: m.userData.bladeEdge || null };
    vglbFiles.set(${JSON.stringify(file)}, { scene: __scenes[${JSON.stringify(file)}], failed: false });
    vglbTick();
    const A = m.userData.anchors || {};
    out.glb = m.userData.glbModel || null; out.anchors = Object.keys(A);
    return JSON.parse(JSON.stringify(out));
  })()`);
}
const node = (file, name) => { const o = scenes[file].getObjectByName(name); assert.ok(o, `${file}: node ${name}`); o.updateWorldMatrix(true, false); const p = new THREE.Vector3(); o.getWorldPosition(p); return [p.x, p.y, p.z]; };
const near = (a, b, tol, what) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < tol, `${what}: ${a.map(v => v.toFixed(3))} vs ${b.map(v => v.toFixed(3))}`);

describe('heavy machines at their real size', () => {
  it('the dozer is a Cat D6: 5.44 m long with the SU blade, 3.31 m blade, 2.08 m gauge, 2.69 m over the tracks, 3.19 m to the cab top', () => {
    const { ctx, warnings } = context();
    const r = build(ctx, 'rwDozerModel()', 'dozer.glb');
    const len = r.max[0] - r.min[0], wid = r.max[2] - r.min[2];
    assert.ok(Math.abs(len - 5.44) < 0.03, `length ${len.toFixed(3)} m (Cat: 5.44 m with the SU blade and drawbar)`);
    assert.ok(Math.abs(wid - 3.312) < 0.01, `width ${wid.toFixed(3)} m (Cat: SU blade 3.31 m)`);
    // the sprockets: on the 2.08 m gauge
    const spr = r.wheels.map(w => w.p[2]).sort((a, b) => a - b);
    assert.equal(spr.length, 2);
    assert.ok(Math.abs(spr[1] - spr[0] - 2.08) < 0.01, `track gauge ${(spr[1] - spr[0]).toFixed(3)} m`);
    const D6 = H.runInCtx(ctx, 'JSON.parse(JSON.stringify(D6_DIM))');
    assert.ok(Math.abs(D6.gauge + D6.shoe - 2.69) < 0.005, 'gauge + shoe = 2.69 m over the tracks');
    // the GLB: the cab top 3.19 m, every pivot on the drawn one, the seat the same
    const top = (() => { const b = new THREE.Box3(); scenes['dozer.glb'].getObjectByName('body').traverse(o => { if (o.isMesh && /cap/.test(o.name)) b.expandByObject(o); }); return b.max.y; })();
    assert.ok(Math.abs(top - 3.19) < 0.03, `cab top ${top.toFixed(3)} m`);
    near(node('dozer.glb', 'blade'), r.parts.blade, 0.01, 'blade pivot');
    near(node('dozer.glb', 'door'), r.parts.door, 0.01, 'door hinge');
    r.wheels.forEach(w => near(node('dozer.glb', w.p[2] < 0 ? 'wheel_SL' : 'wheel_SR'), w.p, 0.01, 'sprocket'));
    near(node('dozer.glb', 'seat'), [r.seat[0], r.seat[1] + r.sitOffset - 0.3 / 1.6, r.seat[2]], 0.01, 'seat');
    // the cutting edge the earthworks cut along is the drawn blade's (units)
    assert.ok(r.bladeEdge && Math.abs(r.bladeEdge.half / 1.6 - 3.312 / 2) < 0.005, 'the blade edge spans the 3.31 m blade');
    // the GLB applies with its cab anchors and no warning
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'dozer.glb');
    ['hpoint', 'eye', 'steer_grip', 'blade_grip', 'pedal_decel', 'pedal_brake', 'step_1', 'grab_L'].forEach(a => assert.ok(r.anchors.includes(a), `anchor ${a}`));
  });
  it('the grader is a Cat 140: 6.123 m front axle to mid tandem, 1.523 m tandem, 2.511 m over the front tyres, 10.1 m long, 3.7 m moldboard', () => {
    const { ctx, warnings } = context();
    const r = build(ctx, 'rwGraderModel()', 'grader.glb');
    const len = r.max[0] - r.min[0];
    assert.ok(Math.abs(len - 10.1) < 0.03, `length ${len.toFixed(3)} m (Cat: 10.1 m push plate to ripper)`);
    const xs = [...new Set(r.wheels.map(w => +w.p[0].toFixed(3)))].sort((a, b) => b - a);
    assert.equal(xs.length, 3, 'front axle and two tandem axles');
    assert.ok(Math.abs(xs[1] - xs[2] - 1.523) < 0.005, `tandem ${(xs[1] - xs[2]).toFixed(3)} m`);
    assert.ok(Math.abs(xs[0] - (xs[1] + xs[2]) / 2 - 6.123) < 0.005, `front axle to mid tandem ${(xs[0] - (xs[1] + xs[2]) / 2).toFixed(3)} m`);
    r.wheels.forEach(w => assert.ok(Math.abs(w.r - 0.66) < 0.005, '14.0-24 tyres, 1.32 m across'));
    const fz = r.wheels.filter(w => w.p[0] > 3).map(w => w.p[2]);
    assert.ok(Math.abs(Math.max(...fz) - Math.min(...fz) + 0.37 - 2.511) < 0.005, 'over the front tyres 2.511 m');
    assert.ok(Math.abs(H.runInCtx(ctx, 'CAT140_DIM.moldboard') - 3.658) < 0.001, 'moldboard 12 ft');
    const top = (() => { const b = new THREE.Box3(); scenes['grader.glb'].getObjectByName('body').traverse(o => { if (o.isMesh && /cap/.test(o.name)) b.expandByObject(o); }); return b.max.y; })();
    assert.ok(Math.abs(top - 3.308) < 0.03, `cab top ${top.toFixed(3)} m`);
    for (const k of ['front', 'blade', 'door']) near(node('grader.glb', k), r.parts[k], 0.01, k);
    r.wheels.forEach(w => {
      const n = w.p[0] > 3 ? (w.p[2] < 0 ? 'wheel_FL' : 'wheel_FR') : (w.p[0] > -2.6 ? 'wheel_R1' : 'wheel_R2');
      near(node('grader.glb', n), w.p, 0.01, n);
    });
    near(node('grader.glb', 'seat'), [r.seat[0], r.seat[1] + r.sitOffset - 0.3 / 1.6, r.seat[2]], 0.01, 'seat');
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'grader.glb');
    ['hpoint', 'eye', 'grip_L', 'grip_R', 'lever_L1_grip', 'lever_R4_grip', 'pedal_inch', 'pedal_brake', 'pedal_throttle', 'step_1', 'grab_L'].forEach(a => assert.ok(r.anchors.includes(a), `anchor ${a}`));
  });
  it('the mixer is a Mack Granite GU813 with a McNeilus drum: 113.5 in bumper to back of cab, 236 in wheelbase, the drum open end up', () => {
    const { ctx, warnings } = context();
    const r = build(ctx, 'mixerTruckModel()', 'mixer.glb');
    const D = H.runInCtx(ctx, 'JSON.parse(JSON.stringify(MIXER_DIM))');
    // the bumper face is the front of the drawn model; the bumper's rubber adds 0.03 m to Mack's 113.5 in (2.883 m)
    assert.ok(Math.abs(r.max[0] - D.cabBack - 2.883) < 0.04, `bumper to back of cab ${(r.max[0] - D.cabBack).toFixed(3)} m`);
    const xs = [...new Set(r.wheels.map(w => +w.p[0].toFixed(3)))].sort((a, b) => b - a);
    assert.equal(xs.length, 3);
    assert.ok(Math.abs(xs[0] - (xs[1] + xs[2]) / 2 - 5.994) < 0.005, `wheelbase ${(xs[0] - (xs[1] + xs[2]) / 2).toFixed(3)} m (236 in)`);
    r.wheels.forEach(w => assert.ok(Math.abs(w.r - 0.52) < 0.005, '11R22.5 tyres'));
    const len = r.max[0] - r.min[0];
    assert.ok(len > 9.14 && len < 9.75, `length ${len.toFixed(2)} m (30-32 ft)`);
    assert.ok(r.drumTilt < 0, 'the drum\'s open end (rear) is the higher one');
    for (const k of ['drum', 'chute', 'door']) near(node('mixer.glb', k), r.parts[k], 0.01, k);
    r.wheels.forEach(w => {
      const n = w.p[0] > 0 ? (w.p[2] < 0 ? 'wheel_FL' : 'wheel_FR') : (w.p[0] > -3.044 ? 'wheel_R1' : 'wheel_R2') + (w.p[2] < 0 ? 'L' : 'R');
      near(node('mixer.glb', n), w.p, 0.01, n);
    });
    near(node('mixer.glb', 'seat'), [r.seat[0], r.seat[1] + r.sitOffset - 0.3 / 1.6, r.seat[2]], 0.01, 'seat');
    // the drum stays behind the cab (its front tip clear of the cab's back wall)
    const drumBox = new THREE.Box3().setFromObject(scenes['mixer.glb'].getObjectByName('drum'), true);
    assert.ok(drumBox.max.x < D.cabBack - 0.05, `drum front ${drumBox.max.x.toFixed(2)} m, cab back ${D.cabBack} m`);
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'mixer.glb');
    ['hpoint', 'eye', 'grip_L', 'grip_R', 'drum_grip', 'pedal_brake', 'pedal_throttle', 'step_1', 'grab_L'].forEach(a => assert.ok(r.anchors.includes(a), `anchor ${a}`));
  });
  it('the grader GLB still applies after js/grading.js has lifted the moldboard to carry (matched at its rest pose)', () => {
    const { ctx, warnings } = context();
    const r = H.runInCtx(ctx, `(() => {
      const m = rwGraderModel(), b = m.userData.blade;
      b.position.y += 0.2; b.rotation.y = 0.7;   // what js/grading.js does to a parked grader before the file arrives
      vglbFiles.set('grader.glb', { scene: __scenes['grader.glb'], failed: false });
      vglbTick();
      return { glb: m.userData.glbModel || null, y: b.position.y, ry: b.rotation.y };
    })()`);
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'grader.glb', 'the lifted moldboard made the GLB fail');
    assert.ok(Math.abs(r.ry - 0.7) < 1e-6, 'the moldboard is put back where the routine had it');
  });
});
