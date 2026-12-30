'use strict';
// BUG-729: the ride to LA is seen from behind the whole train; out of the car by the open door, along the platform under its roof, and up only behind the tail; back the same way
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const L = read('latrip.js'), T = read('latrain.js'), R = read('followrig.js');
const world = (side, dir) => {
  const car = () => ({ group: new THREE.Group() }), scene = new THREE.Group(), ctx = vm.createContext({ THREE, scene, Math, Date: { now: () => 1e9 }, camera: Object.assign(new THREE.PerspectiveCamera(50, 1.6, 0.1, 900)), controls: { target: new THREE.Vector3() }, exploreCam: { goal: { yaw: 0, pitch: 0, dist: 9 } }, fcamState: { lastUserOrbitAt: 0 }, FCAM_ZOOM: [0.6, 2.4], fcamDamp: (k, dt) => 1 - Math.exp(-k * dt),
    LA_CAR: { len: 35.8, w: 4.64, floor: 1.76, gap: 0.8 }, LA_TRAIN_ACCEL: 1.6, laCamTmp: { p: new THREE.Vector3(), t: new THREE.Vector3() }, laTrip: {}, laCamClose() {}, indoorTrip: { pos: { x: 0, y: 0, z: 0 } }, laPlatformSide: () => side, laPlaceShade() {}, laPlaceBellows() {}, laTrainLampBy() {} });
  vm.runInContext(cut(T, 'function laMakePath(', '// A point in a car') + cut(R, 'const FCAM_RIG = {', 'const fcamRig = {') + 'const fcamRig = {};' + cut(R, 'function fcamRigDist(', '// The middle of the box') + cut(L, 'const LA_TRAIN_CAM', '// He gets up: the follow view') + '\nObject.assign(globalThis, { laMakePath, laTrainPlace, laTrainCamFrame });', ctx);
  const train = ctx.laTrip.train = { cars: [car(), car()], group: new THREE.Group() }; train.cars.forEach(c => train.group.add(c.group)); scene.add(train.group);
  const pts = []; for (let i = 0; i <= 900; i++) pts.push({ x: i, y: i > 500 ? Math.min(8, (i - 500) * 0.06) : 0, z: i > 350 ? 30 * Math.sin((i - 350) / 90) : 0 }); const rails = ctx.laMakePath(pts);
  return { ctx, train, rails };
};
test('the whole train from behind on the way, bends and slopes too; never through the platform\'s roof or the car\'s wall', () => {
  for (const side of [1, -1]) for (const dir of [1, -1]) {
    const { ctx, train, rails } = world(side, dir), A = { car: dir > 0 ? 0 : 1, door: 10.4, side, seat: {} }, cam = ctx.camera.position, tail = () => train.s - 36.6 - dir * 36.6; ctx.laTrip.camAt = A; ctx.laTrip.cam = 'ride'; ctx.laTrip.runDir = -dir;
    let s = dir > 0 ? 200 : rails.len - 60; if (dir < 0) s = 260; const g = train.cars[A.car].group; ctx.laTrainPlace(train, rails, s); const him = new THREE.Vector3(8, 1.76, side), c = { at: A, p: new THREE.Vector3(10.2, 4.2, side * 0.3), t: him.clone(), yaw: 0, pitch: 0, zoom: 1, seen: null }; let v = 0, all = 0, n = 0;
    for (let i = 0; i < 30 * 26; i++) {
      if (i > 90) v = Math.min(dir > 0 ? 30 : 12, v + 1.6 / 30); s += dir * v / 30; ctx.laTrainPlace(train, rails, s); ctx.laTrainCamFrame(1 / 30, him, c);
      const q = g.worldToLocal(cam.clone()), behind = (tail() - cam.x) * dir;
      if (i < 200) { if (Math.abs(Math.abs(q.z) - 2.32) < 0.3 && Math.abs(q.x) < 18) assert.ok(Math.abs(q.x - 10.4) < 0.8, 'through the wall'); if (cam.y > 5.5) assert.ok(behind > 1.5, `up through the roof ${behind.toFixed(1)} behind the tail`); }
      if (i > 30 * 10) { n++; ctx.camera.lookAt(ctx.controls.target); ctx.camera.updateMatrixWorld(); let in_ = true; for (const w of train.cars) for (const x of [-17.6, 17.6]) for (const y of [0.3, 6.6]) for (const z of [-2.32, 2.32]) { const p = w.group.localToWorld(new THREE.Vector3(x, y, z)).project(ctx.camera); if (Math.max(Math.abs(p.x), Math.abs(p.y)) > 1) in_ = false; } if (in_) all++; assert.ok(behind > 3 || dir < 0, 'behind the tail'); }
    }
    assert.ok(all / n > 0.98, `whole for ${(100 * all / n).toFixed(1)} % (side ${side}, dir ${dir})`);
  }
});
