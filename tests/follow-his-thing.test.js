'use strict';
// THE VEHICLE RULE (js/followcam.js, BUG-662): what he works at, sits on or rides in never fades, whole or in parts, however big it is; another vehicle between the
// lens and him at his work is a wall until the lens has looked round; and the view follows him over the map's border.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), THREE = require('../node_modules/three');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j) + '\n'; }, line = a => cut(a, '\n');
const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); return m; };
const at = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; };
function play(state, tops, extra = {}) {
  const scene = new THREE.Scene(); Object.values(tops).forEach(t => scene.add(t)); scene.updateMatrixWorld(true);
  const ctx = vm.createContext({ THREE, Math, Infinity, WeakMap, Map, Set, Float32Array, Date, Array, Object, state, scene, performance: { now: () => 1000 }, camera: new THREE.PerspectiveCamera(56, 1.6), vehicleMeshes: tops.vehicles || {},
    keloGroup: { position: new THREE.Vector3(), rotation: { y: 0 } }, keloHead: at(0, 1.6, 0), keloRightHand: at(-0.2, 1.3, 0.5), keloLeftHand: at(0.2, 1.3, 0.5), exploreArmShownSolid: () => true, fcamBoxes: [], fcamOwn: null,
    EXPLORE_ARM_AXES: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => ({ x, y, z })), fcamState: { lastUserOrbitAt: 0 }, FCAM_ORBIT_MS: 3000, fcamView: { stuckT: 0, round: false }, fcamSightW: new THREE.Vector3(),
    fcamRay: new THREE.Raycaster(), fcamRayO: new THREE.Vector3(), fcamRayD: new THREE.Vector3(), fcamHits: [], fcamSight: { none: false }, FCAM_FADE_HOLD_S: 1.2, ...extra });
  vm.runInContext(cut('const fcamGeos', '// The distance along d (a unit direction) from o') + 'function fcamSolid() { return true; }\n' + line('function fcamAtWork(') + 'const fcamFades = new Map();\n' + cut('// THE VEHICLE RULE', 'function fcamFadeCopy(') + line('function fcamShell(')
    + cut('function fcamFadeThing(', 'function fcamFadeEnd(') + cut('const _fcamHand', 'function fcamHands(') + cut('const FCAM_HAND_ON', 'function fcamWorksWith(') + `
    function fcamTowed() { return false; } fcamFadeStart = o => { fcamFades.set(o, { ready: true, k: 0, hold: 1.2 }); };
    globalThis.go = () => { const l = []; scene.traverse(o => { if (o.isMesh) l.push(o); }); fcamHis.at = -1e9; fcamLook(l); fcamHisLook(1000); }; globalThis.R = { his: fcamIsHis, can: fcamFadeable, keep: fcamFadeKeep, fades: fcamFades };`, ctx);
  ctx.go(); return ctx;
}
const truck = z => { const g = new THREE.Group(), body = box(9, 1.5, 2, 0, 1.6, z), wheel = box(1, 1, 0.4, 3, 0.5, z); g.add(body, wheel); return { g, body, wheel }; };
test('the pickup he welds at, longer than 6 u, never fades, nor any part of it; as he walks by it still does', () => {
  const T = truck(1.8), c = play({ isBusy: true }, { t: T.g, vehicles: undefined }, { vehicleMeshes: { v1: T.g } });
  assert.ok(c.R.his(T.body) && c.R.his(T.wheel)); assert.ok(!c.R.can(T.wheel)); assert.equal(c.R.keep(T.body, 1000), 0); assert.equal(c.R.fades.size, 0);
  const T2 = truck(1.8), w = play({ isBusy: true, isWalking: true }, { t: T2.g }, { vehicleMeshes: { v1: T2.g } });
  assert.ok(!w.R.his(T2.body)); w.R.keep(T2.body, 1000); assert.equal(w.R.fades.size, 2);
});
test('one that had begun to fade as he came comes back at once', () => {
  const T = truck(1.8), c = play({ isBusy: true }, { t: T.g }, { vehicleMeshes: { v1: T.g } }), f = { hold: 1.2, k: 1 }; c.R.fades.set(T.body, f);
  c.keloGroup.position.x = 1.5; c.keloRightHand = at(1.3, 1.3, 0.5); c.keloLeftHand = at(1.7, 1.3, 0.5); c.go(); assert.equal(f.hold, 0);
});
test('a trailer behind him at his work is a wall, until the lens found no side without it, is cut off from him, or he walks', () => {
  const mk = (state, extra) => { const T = truck(-3); return [T, play(state, { t: T.g }, { vehicleMeshes: { v1: T.g }, ...extra })]; };
  let [T, c] = mk({ isBusy: true }); assert.ok(!c.R.his(T.body)); c.R.keep(T.body, 1000); assert.equal(c.R.fades.size, 0);
  for (const [s, e] of [[{ isBusy: true }, { fcamSight: { none: true } }], [{ isBusy: true }, { fcamView: { stuckT: 0.2 } }], [{ isWalking: true }, {}]]) { [T, c] = mk(s, e); c.R.keep(T.body, 1000); assert.equal(c.R.fades.size, 2); }
});
test('the chair he sits on stays, one across the table may fade; all of the gondola he rides in stays', () => {
  const sit = { cur: { A: { name: 'sit' } } }, chair = box(0.5, 0.9, 0.5, 0, 0.5, -0.1), other = box(0.5, 0.9, 0.5, 0, 0.5, 2.5), c = play({}, { chair, other }, { keloClip: sit });
  assert.ok(c.R.his(chair)); assert.ok(!c.R.his(other)); assert.ok(c.R.can(other));
  const row = box(14, 0.4, 0.5, 5, 0.5, 0), wall = box(14, 3, 0.2, 0, 1.5, -0.5), q = play({}, { row, wall }, { keloClip: sit }); assert.ok(q.R.his(row), 'a row of seats in one mesh'); assert.ok(!q.R.his(wall));
  const G = new THREE.Group(), roof = box(2, 0.1, 2, 0, 2.6, 0); G.add(roof); const r = play({}, { G }, { indoorTrip: { active: true, into: G } }); assert.ok(r.R.his(roof));
  const c0 = new THREE.Group(), c1 = new THREE.Group(), nose = box(1, 1, 1, 0, 1, 3); c1.add(nose); const t = play({}, { c0, c1 }, { indoorTrip: { active: true, into: c0 }, laWorld: { coaster: { cars: [c0, c1] } } }); assert.ok(t.R.his(nose), 'the other cars of his train');
});
test('the followed point goes over the map border with him, and in the free view it does not', () => {
  const ex = fs.readFileSync(path.join(__dirname, '../js/explore.js'), 'utf8'), i = ex.indexOf('function exploreClampState('), clamp = (mode, z) => { const s = { target: { x: 0, z }, dist: 9, pitch: 0.3 };
    vm.runInNewContext(ex.slice(i, ex.indexOf('\n    }', i) + 6) + '; exploreClampState(s)', { s, state: { cameraMode: mode }, Math, keloGroup: { position: { x: 0, z: 40 } }, exploreClamp: (v, a, b) => Math.max(a, Math.min(b, v)), EXPLORE_BOUNDS: { minX: -9, maxX: 9, minZ: -30, maxZ: 30 }, EXPLORE_LIMITS: { minFollow: 2, minDist: 5, maxDist: 99, minPitch: 0, maxPitch: 1 } }); return s.target.z; };
  assert.equal(clamp('follow', 40), 40); assert.equal(clamp('explore', 40), 30);
});
