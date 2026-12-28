'use strict';
// What Jeremiah watches is his head and his hands (js/followcam.js): a door that shut between them fades whatever its building says, what he tows never goes, welding is
// work, and where his own back or what he works with hides both hands the view swings to a side that shows them.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), THREE = require('../node_modules/three');
const fn = n => { const i = src.indexOf('function ' + n + '('), l = src.indexOf('\n', i), one = src.slice(i, l); return (one.endsWith('}') ? one : src.slice(i, src.indexOf('\n}', i) + 2)) + '\n'; };
test("a door's leaf fades though its building says never; the building's frame stays; what hangs behind the tractor stays, unhitched it fades", () => {
  const mesh = (u = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); Object.assign(m.userData, u); return m; }, door = new THREE.Group(), slide = new THREE.Group(), leaf = mesh({ fcamKeep: true }), leaf2 = mesh({ fcamKeep: true }), frame = mesh({ fcamKeep: true });
  door.userData.fadeWhole = true; door.add(leaf); slide.userData.solidDoor = true; slide.add(leaf2); const mixer = new THREE.Group(), drum = mesh(), trailer = new THREE.Group(), box = mesh(); mixer.add(drum); trailer.add(box); mixer.userData.vsVehicle = true;
  const state = { riding: 'tractor', tripState: { hitch: { tow: 'tractor', trailer: 't1' } } }, can = vm.runInNewContext(fn('fcamTowed') + fn('fcamFadeable') + 'fcamFadeable', { state, vehicleMeshes: { t1: trailer } });
  assert.ok(can(leaf)); assert.ok(can(leaf2)); assert.ok(!can(frame)); assert.ok(!can(drum)); assert.ok(!can(box)); state.riding = null; assert.ok(can(drum)); assert.ok(can(box));
});
function sight(state, hide) {
  let now = 1000; const at = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.updateMatrixWorld(true); return o; }, V = { on: true, s: { x: 0, y: 1.7, z: 0 }, p: { x: 0, y: 2.3, z: -3.6 }, base: 3.7, zoom: 1, basePitch: 0.15, box: null };
  const ctx = vm.createContext({ THREE, Math, Infinity, state, performance: { now: () => now }, fcamView: V, fcamNear: [], fcamFades: new Map(), exploreCam: { cur: { yaw: Math.PI } }, keloGroup: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } },
    keloHead: at(0, 2, 0), keloRightHand: at(-0.15, 1.4, 0.6), keloLeftHand: at(0.15, 1.4, 0.6), fcamCast: hide, fcamMeshHit: () => Infinity, FCAM_BOX_KEEP: 0.6, FCAM_NEED: 2.8, fcamWrapAngle: a => Math.atan2(Math.sin(a), Math.cos(a)) });
  vm.runInContext(src.slice(src.indexOf('function fcamAtWork('), src.indexOf('\n', src.indexOf('function fcamAtWork('))) + '\n' + src.slice(src.indexOf('const FCAM_SIGHT_S'), src.indexOf('// The electronics line and its benches')) + '; globalThis.go = () => fcamSightYaw(fcamView, 0.21);', ctx);
  const out = []; for (let i = 0; i < 40; i++) { now += 210; out.push(ctx.go()); } return { out, V, ctx };
}
test('his back hides both hands at the lathe: after two seconds the view belongs to one side of him, and stays there; walking, idle and driving it does not', () => {
  const free = () => Infinity, { out } = sight({ isPracticing: true }, free), first = out.findIndex(y => y !== null);
  assert.ok(first * 0.21 > 1.5 && first * 0.21 < 2.6, 'after ' + first * 0.21 + ' s'); const side = Math.abs(Math.atan2(Math.sin(out[first] - Math.PI), Math.cos(out[first] - Math.PI)));
  assert.ok(side >= 0.45 && side <= 1.4, 'nearest side that shows them, ' + side);
  for (const s of [{ isPracticing: true, isWalking: true }, {}, { isPracticing: true, riding: 'v' }]) assert.ok(sight(s, free).out.every(y => y === null));
});
test('a wall close on one side: it goes to the other', () => { const wall = (o, d) => (d.x > 0.2 ? 1 : Infinity), y = sight({ isBusy: true }, wall).out.find(v => v !== null); assert.ok(Math.sin(y) < 0); });
test('welding is work, though the game calls it building', () => {
  const w = (state, weldRig) => vm.runInNewContext(src.slice(src.indexOf('function fcamAtWork('), src.indexOf('\n', src.indexOf('function fcamAtWork('))) + '; fcamAtWork()', { state, weldRig });
  assert.ok(w({ isBuilding: true }, { active: true })); assert.ok(!w({ isBuilding: true }, { active: false })); assert.ok(!w({ isWalking: true }, { active: true }));
});
