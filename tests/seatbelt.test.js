'use strict';
// His belt in the helicopter (js/seatbelt.js, tools/blender/vehicles/helicopter.py): pulled taut round him and never through him, on before the rotor starts, off before
// he climbs out, and every place his hands go for it within his reach.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), src = read('js/seatbelt.js');
function world() {
  const ctx = vm.createContext({ THREE, Math, Float32Array, Float64Array, Map, Set, Object, performance: { now: () => 0 }, state: { riding: 'h', ridingMode: 'air' }, vehicleMeshes: { h: { userData: { alt: 0 } }, car: { userData: {} } }, keloCabBoarding: () => false,
    keloCabOf: m => (m === ctx.vehicleMeshes.h ? { A: { belt_reel: 1, belt_low: 1, belt_buckle: 1 } } : { A: {} }) });
  vm.runInContext(src + '\n;globalThis.X = { round: seatbeltRound, along: seatbeltAlong, ready: seatbeltReady, S: seatbelt, on: seatbeltOn, off: seatbeltOff, past: seatbeltPast, SB: SEATBELT };', ctx); return ctx;
}
const X = world().X, hang = f => f.map((q, i) => [q[0], q[1], i]);
const left = (H, q) => H.slice(1).every((b, i) => { const a = H[i]; return (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 1e-9; });
test('the band goes round what sticks out most, straight in between, and leaves no point of him outside', () => {
  const P = hang([[0.2, 0.1], [0.5, 0.3], [0.6, 0.05], [0.8, 0.2]]), H = X.round(P, 1);
  assert.deepEqual([...H].map(q => q[2]), [-1, 1, 3, -1]); assert.deepEqual([H[0][0], H[H.length - 1][0]], [0, 1]); P.forEach(q => assert.ok(left(H, q), q.join()));
  assert.equal(X.round([], 1).length, 2, 'nothing in the way: straight');
  let k = 7; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let n = 0; n < 50; n++) { const Q = hang(Array.from({ length: 40 }, () => [0.03 + rnd() * 0.94, rnd() * 0.4])), G = X.round(Q, 1); Q.forEach(q => assert.ok(left(G, q))); }
});
test('a belly that stands out over the buckle: round it and then in, not through it', () => {
  const P = hang([[0.3, 0.2], [0.7, 0.35], [1.1, 0.25], [1.12, 0.1]]), H = X.round(P, 1); assert.equal(H[H.length - 1][0], 1); assert.ok([...H].some(q => q[0] > 1.05)); P.forEach(q => assert.ok(left(H.slice(0, -1), q)));
});
test('a hand\'s way begins and ends where it should and passes its points', () => {
  const P = [[0, 0, 0], [1, 2, 0], [3, 0, 1]].map(q => new THREE.Vector3(...q)), o = new THREE.Vector3(), at = u => X.along(P, u, o).clone();
  assert.ok(at(0).distanceTo(P[0]) < 1e-9 && at(1).distanceTo(P[2]) < 1e-9 && at(0.5).distanceTo(P[1]) < 1e-9 && at(-1).distanceTo(P[0]) < 1e-9);
  assert.equal(X.past(P[0], P[0], P[2]), 0); assert.equal(X.past(P[2], P[0], P[2]), 1);
});
test('the rotor waits for the belt; a vehicle without one waits for nothing', async () => {
  const c = world(), { ready, S, on, off } = c.X; assert.equal(ready('h'), false); assert.equal(ready('car'), true);
  Object.assign(S, { id: 'h', busy: true, k: 0.5 }); assert.equal(ready('h'), false); Object.assign(S, { busy: false, k: 1 }); assert.equal(ready('h'), true);
  assert.equal(await on('car'), true); assert.equal(await off('car'), true); assert.equal(await on('h'), true, 'on already');
  Object.assign(S, { id: null, k: 0 }); c.vehicleMeshes.h.userData.alt = 8; assert.equal(ready('h'), true, 'up already');
  const v = read('js/vehicles.js'), i = v.indexOf('await seatbeltOn(v.id)'), j = v.indexOf('await seatbeltOff(v.id)'); assert.ok(i > v.indexOf('await vehWaitBoarded();\n') && v.indexOf('mesh.userData.landing = false;', i) - i < 200);
  assert.ok(j > v.indexOf('waitForAltitude(v, a => a < 0.05)') && v.indexOf('state.riding = null;', j) - j < 60); assert.match(v, /seatbeltReady\(state\.riding\)/); assert.match(read('js/kelo-cab.js'), /belt\('l'\) \|\| C\.hand\.l.*belt\('r'\) \|\| C\.hand\.r/);
});
test('the model has the reel, the bolt, the buckle, the hanging strap and the tongue, each within reach of the hand that goes there', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles/helicopter.glb')), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), at = n => { const d = J.nodes.find(q => q.name === n); assert.ok(d, n); return new THREE.Vector3(...(d.translation || [0, 0, 0])); };
  // (his joints as he sits in it, metres, measured in the built game with the plain skin; an arm is 0.46 with its palm. His seat has slid 0.148 ahead, and the buckle with it)
  const R = new THREE.Vector3(0.281, 1.349, 0.461), L = new THREE.Vector3(0.275, 1.322, 0.049), tongue = at('ctl_tongue'), buckle = at('mark_belt_buckle').add(new THREE.Vector3(0.148, 0, 0)), reel = at('mark_belt_reel'), low = at('mark_belt_low'); at('ctl_belt');
  assert.ok(R.distanceTo(tongue) < 0.45, 'tongue ' + R.distanceTo(tongue)); assert.ok(L.distanceTo(buckle) < 0.45, 'buckle ' + L.distanceTo(buckle));
  assert.ok(reel.y < 1.40, 'no higher than under his head: from 1.55 it went through the back of it'); assert.ok(low.z > 0.48 && buckle.z < 0.07 && low.y < buckle.y);
});
test('a big head that rests on his shoulders: how deep the strap would lie in its underside is told, so that it goes further out there', () => {
  const c = world(); c.keloHead = { matrixWorld: new THREE.Matrix4() }; vm.runInContext('_sbU.set(1, 0, 0); _sbO.set(0, 1, 0); _sbN.set(0, 0, 1); globalThis.deep = (H, head) => seatbeltInHead(H, new THREE.Vector3(), new Float32Array(head), new THREE.Matrix4());', c);
  const H = [[0, 0], [0.5, 0.3], [1, 0]], under = (h, z = 0) => [0.4, h, z - 0.1, 0.6, h, z - 0.1, 0.5, h, z + 0.2];
  assert.ok(c.deep(H, under(0.25)) > 0.04, 'in it'); assert.equal(c.deep(H, under(0.5)), 0, 'clear over it'); assert.equal(c.deep(H, under(0.25, 1)), 0, 'beside the strap'); assert.ok(X.SB.shares.every((f, i, L) => !i || f < L[i - 1]), 'further out each time');
});
