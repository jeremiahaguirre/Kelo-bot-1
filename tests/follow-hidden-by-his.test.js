'use strict';
// BUG-761: nowhere may he be hidden longer than he was. What he works at never fades (tests/follow-his-thing.test.js), but where it covers his head or both his hands it goes
// until the lens has come round; a whole vehicle begins to fade in the frames between two looks; what never fades does not go for what lies on it; and on foot the
// lens goes round a gate's pillar along his steps.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j) + '\n'; }, line = a => cut(a, '\n');
const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); return m; }, at = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
function play(tops, lens, extra = {}) {
  const scene = new THREE.Scene(); tops.forEach(t => scene.add(t)); scene.updateMatrixWorld(true);
  const ctx = vm.createContext({ THREE, Math, Infinity, WeakMap, Map, Set, Float32Array, Date, Array, Object, scene, state: { isBusy: true }, performance: { now: () => 1000 }, camera: new THREE.PerspectiveCamera(56, 1.6), vehicleMeshes: {},
    keloGroup: { position: new THREE.Vector3(), rotation: { y: 0 } }, keloHead: at(0, 1.6, 0), keloRightHand: at(-0.2, 1.2, 0.5), keloLeftHand: at(0.2, 1.2, 0.5), exploreArmShownSolid: () => true, fcamBoxes: [], fcamOwn: null,
    EXPLORE_ARM_AXES: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => ({ x, y, z })), fcamState: { lastUserOrbitAt: 0 }, FCAM_ORBIT_MS: 3000, fcamView: { stuckT: 0, round: false, p: lens }, fcamSightW: new THREE.Vector3(), fcamSightD: { x: 0, y: 0, z: 0 },
    fcamRay: new THREE.Raycaster(), fcamRayO: new THREE.Vector3(), fcamRayD: new THREE.Vector3(), fcamHits: [], fcamSight: { none: false }, FCAM_FADE_HOLD_S: 1.2, fcamLotSkip: { on: false, all: false }, ...extra });
  vm.runInContext(cut('const fcamGeos', '// The distance along d (a unit direction) from o') + 'function fcamSolid() { return true; }\n' + line('function fcamAtWork(') + 'const fcamFades = new Map();\n' + cut('// The boxes, and what never fades', 'const fcamGathered') + cut('// THE VEHICLE RULE', 'function fcamFadeCopy(') + line('function fcamShell(')
    + cut('function fcamFadeThing(', 'function fcamFadeEnd(') + cut('const _fcamHand', 'function fcamHands(') + cut('const FCAM_HAND_ON', 'function fcamWorksWith(') + `
    function fcamTowed() { return false; } fcamFadeStart = o => { fcamFades.set(o, { ready: true, k: 0, hold: 1.2 }); };
    let t = 1000; globalThis.look = () => { t += 100; const l = []; scene.traverse(o => { if (o.isMesh) l.push(o); }); fcamLook(l); fcamHisLook(t); fcamHisHides(t, 0.1); };
    globalThis.R = { his: fcamIsHis, open: fcamHisOpen, wall: o => Boolean(fcamHisTop(o)), fades: fcamFades, onIt: fcamFadeOnIt, step: fcamFadeKinStep, left: () => fcamKinLeft, walls: fcamWallsCast };`, ctx);
  return ctx;
}
const machine = (...m) => { const g = new THREE.Group(); g.userData.machineKey = 'annealer'; g.add(...m); return g; };
test('the lid of the machine he works at, across his face, fades with all of the machine, and is a wall to the lens still; not in the first moment', () => {
  const lid = box(2, 3, 0.1, 0, 1.6, 0.9), body = box(2, 0.6, 0.6, 0, 0.4, 1), c = play([machine(lid, body)], { x: 0, y: 2, z: 5 });
  c.look(); c.look(); c.look(); assert.ok(c.R.open(lid)); assert.ok(!c.R.his(lid)); assert.ok(c.R.wall(lid)); assert.equal(c.R.fades.size, 2);
  const c2 = play([machine(box(2, 3, 0.1, 0, 1.6, 0.9))], { x: 0, y: 2, z: 5 }); c2.state.isWalking = true; c2.look(); c2.look(); c2.look(); assert.equal(c2.R.fades.size, 0, 'walking by');
});
test('the bench before him that hides nothing of him stays, seen from behind him or over it', () => {
  const top = box(2, 0.1, 0.8, 0, 0.9, 0.9), c = play([machine(top)], { x: 0, y: 2.6, z: -5 }); for (let i = 0; i < 6; i++) c.look(); assert.ok(c.R.his(top)); assert.equal(c.R.fades.size, 0);
  const d = play([machine(box(2, 0.1, 0.8, 0, 0.9, 0.9))], { x: 0, y: 3, z: 5 }); for (let i = 0; i < 6; i++) d.look(); assert.equal(d.R.fades.size, 0);
});
test('it comes back once the lens has come round, and both hands hidden by the machine count too, a pan or a tool does not', () => {
  const lid = box(2, 3, 0.1, 0, 1.6, 0.9), c = play([machine(lid)], { x: 0, y: 2, z: 5 }); for (let i = 0; i < 3; i++) c.look(); assert.ok(c.R.open(lid)); Object.assign(c.fcamView.p, { x: 0, y: 2, z: -5 }); for (let i = 0; i < 9; i++) c.look(); assert.ok(!c.R.open(lid)); assert.ok(c.R.his(lid));
  const low = () => box(2, 0.5, 0.1, 0, 1.2, 0.9), m = low(), a = play([machine(m)], { x: 0, y: 1.3, z: 5 }), tool = low(), b = play([tool], { x: 0, y: 1.3, z: 5 }); for (let i = 0; i < 5; i++) { a.look(); b.look(); } assert.ok(a.R.open(m)); assert.ok(b.R.his(tool)); assert.equal(b.R.fades.size, 0);
});
test("all that is painted in the farmhouse, its walls too, does not fade for a cup on the table: what never fades has nobody it goes with", () => {
  const table = box(2, 1, 1, 0, 0.5, 3), trim = box(2, 0.05, 1, 0, 1.02, 3), c = play([table, trim], { x: 0, y: 2, z: 6 }); c.look(); assert.ok(c.R.onIt(table).includes(trim)); table.userData.fcamKeep = true; assert.equal(c.R.onIt(table), null);
});
test('a pickup of 60 parts begins to fade twelve a look, the rest in the frames after it', () => {
  const c = play([], { x: 0, y: 2, z: 5 }), kin = Array.from({ length: 60 }, () => box(1, 1, 1, 0, 0, 0)); let n = 0; do { c.R.step(c.R.left() || kin); n++; } while (c.R.left() && n < 99); assert.equal(c.R.fades.size, 60); assert.ok(n <= 60);
  assert.match(cut('function fcamFadeStep(', '\n}'), /else if \(T && fcamKinLeft\) fcamFadeKinStep\(fcamKinLeft/);
});
test("a gate's pillar in LA's joined mesh stops the lens's look at him on foot, a lamp post that fades does not", () => {
  const pillar = box(1, 6, 1, 0, 3, 2), post = box(0.2, 6, 0.2, 0, 3, 3); pillar.userData.lotWall = true; const c = play([pillar, post], { x: 0, y: 2, z: 6 }); c.look(); const d = c.R.walls({ x: 0, y: 2, z: 6 }, { x: 0, y: 0, z: -1 }, 0, 9); assert.ok(Math.abs(d - 3.5) < 0.01, String(d));
  assert.match(cut('function fcamLensStep(', '\n}'), /V\.rideT > 0 \|\| \(V\.inside && !fcamWallsStay\(S\)\) \? fcamBoxCast : fcamWallsCast/);
});
test('a vehicle he walks round fades once it has hidden his head itself, not the point beside his shoulder; one that hides nothing of him stays', () => {
  const hides = cut('function fcamBeside(o)', '// A chair or a stool'), run = (truck, lens) => {
    const c = play([truck], lens, { fcamRide: () => false, vehicleMeshes: { t: truck }, FCAM_BESIDE: 3, FCAM_BESIDE_S: 0.4, fcamBesideAt: new WeakMap() });
    c.state.isWalking = true; c.look(); return vm.runInContext(`(() => { ${hides}; return fcamBesideHides(fcamView.p); })()`, c); };
  // (the nose ends right beside his head: the line to 0.75 u beside him is free)
  const nose = box(1.6, 3, 2, -0.6, 1.5, 2); assert.equal(run(nose, { x: 0, y: 2.4, z: 6 }), nose);
  assert.equal(run(box(1.6, 3, 2, -1.6, 1.5, 2), { x: 0, y: 2.4, z: 6 }), null); assert.equal(run(box(1.6, 1, 2, 0, 0.5, 2), { x: 0, y: 2.4, z: 6 }), null, 'lower than the line');
  assert.match(cut('function fcamFadeStep(', 'function fcamFadeRest('), /fcamBesideHides\(V\.p\)/);
});
