'use strict';
// The forklift in the freight lift, 2026-12-30: the lens hung on floor 3 while he rode down (the getting-in view stayed in force and was never asked again), and as he backed out it went round
// before the mast. Fruit picking: beside him, not beyond the row. At rest it looks every third frame only (js/followcam.js, js/explore.js)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), F = read('followcam.js'), X = read('explore.js');
const fn = (s, name) => { const i = s.indexOf(`function ${name}(`); assert.ok(i >= 0, name); return s.slice(i, s.indexOf('\n}', i) + 2) + '\n'; };
test('driving on a trip he backs out: behind his seat; going forward, and on foot, by the way he came', () => {
  const ctx = vm.createContext({ Math, Boolean, indoorTrip: { active: true }, forkliftBusy: true, fcamSits: () => false });
  vm.runInContext(fn(F, 'fcamWrapAngle') + fn(F, 'fcamBacksOut') + fn(F, 'fcamBehind') + 'globalThis.go = fcamBehind;', ctx);
  const drive = dz => { const V = { trail: [], last: null, still: 0, yaw: 0 }; let r; for (let i = 0; i < 40; i++) r = ctx.go(V, { x: 0, y: 1, z: i * dz }, 0, 0.05); return Math.abs(Math.atan2(Math.sin(r), Math.cos(r))); };   // (he faces +z)
  assert.ok(drive(0.15) > 3, 'forward: the lens behind him'); assert.ok(drive(-0.15) > 3, 'backing out: still behind his seat'); ctx.forkliftBusy = false; assert.ok(drive(-0.15) < 0.1, 'on foot: the way he came');
});
test('a trip has him: the place for getting in is given up before it is asked again', () => {
  const i = X.indexOf('if (typeof fcamCab !== \'undefined\' && fcamCab.on && fcamIsYielded()) fcamCabEnd();'), j = X.indexOf('fcamCabStep(dt)) { fcamCabGoal(goal)'); assert.ok(i > 0 && j > i);
});
test('nothing has moved for a while: two frames of three it does not look round, what fades goes on; the least step and it looks at once', () => {
  let fades = 0; const V = { on: true, p: { x: 1, y: 2, z: 3 }, lookK: 1, side: 0.7, inK: 0 }, T = { x: 0, y: 1, z: 0 };
  const ctx = vm.createContext({ Math, Boolean, Float64Array, camera: { fov: 45, position: { x: 1, y: 2, z: 3 } }, exploreCam: { cur: { yaw: 0, pitch: 0.2, dist: 6 }, drag: null }, fcamRide: () => null, fcamRig: { root: null }, fcamCab: { on: false }, fcamFadeStep: () => { fades++; } });
  vm.runInContext(F.slice(F.indexOf('const FCAM_REST_S'), F.indexOf('// Called by exploreCameraUpdate (js/explore.js) once exploreCam.cur')) + 'globalThis.rest = fcamAtRest;', ctx);
  const run = n => { let k = 0; for (let i = 0; i < n; i++) if (ctx.rest(V, T, 1 / 60)) k++; return k; };
  run(20); fades = 0; const skipped = run(30); assert.equal(skipped, 20); assert.equal(fades, 20); T.x = 0.01; assert.equal(ctx.rest(V, T, 1 / 60), false); assert.equal(run(10), 0, 'only after a quarter of a second again');
  run(20); ctx.fcamRide = () => 'v1'; assert.equal(run(6), 0, 'never as he drives'); ctx.fcamRide = () => null; ctx.fcamRig.root = {}; assert.equal(run(30), 0, 'nor as a Kuber carries him'); ctx.fcamRig.root = null; ctx.fcamRide = () => 'v1';
});
