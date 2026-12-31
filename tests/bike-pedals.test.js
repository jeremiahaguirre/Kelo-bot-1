'use strict';
// A bicycle's pedals (js/boarding.js, js/lacoast.js), measured on the triangles of the real model files, not on the points his feet are led to: those passed for months
// while his feet went round straight across from the drawn pedals.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const root = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(root, 'js', f), 'utf8'), cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const coast = src('lacoast.js'), board = src('boarding.js'), pedals = cut(board, 'function bikePedals', '// His own bikes');
// one node of a .glb with its meshes, as drawn
function glbNode(file, name) {
  const b = fs.readFileSync(path.join(root, 'assets/models', file)), n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n)), bin = b.slice(28 + n), T = { 5120: [Int8Array, 1, 127], 5121: [Uint8Array, 1, 255], 5122: [Int16Array, 2, 32767], 5123: [Uint16Array, 2, 65535], 5125: [Uint32Array, 4, 1], 5126: [Float32Array, 4, 1] };
  const read = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], [K, size, div] = T[a.componentType], c = { SCALAR: 1, VEC3: 3 }[a.type], step = v.byteStride || c * size, out = []; for (let k = 0; k < a.count; k++) for (let q = 0; q < c; q++) { const o = (v.byteOffset || 0) + (a.byteOffset || 0) + k * step + q * size, x = new K(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + size))[0]; out.push(a.normalized ? x / div : x); } return out; };
  const make = i => { const q = J.nodes[i], g = new THREE.Group(); g.name = q.name || ''; if (q.matrix) new THREE.Matrix4().fromArray(q.matrix).decompose(g.position, g.quaternion, g.scale); if (q.translation) g.position.fromArray(q.translation); if (q.rotation) g.quaternion.fromArray(q.rotation); if (q.scale) g.scale.fromArray(q.scale);
    if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(read(p.attributes.POSITION), 3)); G.setIndex(read(p.indices)); g.add(new THREE.Mesh(G)); } (q.children || []).forEach(c => g.add(make(c))); return g; };
  return make(J.nodes.findIndex(q => q.name === name));
}
const box = g => { const b = new THREE.Box3(), v = new THREE.Vector3(); g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh) for (let k = 0; k < m.geometry.index.count; k++) b.expandByPoint(v.fromBufferAttribute(m.geometry.attributes.position, m.geometry.index.getX(k)).applyMatrix4(m.matrixWorld)); }); return b; };

test('the rented cruiser: the points his feet go to are on top of the drawn pedals, each on its side, level, at eight angles of the crank', () => {
  const crank = glbNode('items/beach-cruiser.glb', 'Crank'); assert.ok(crank); const rest = crank.position.clone(), bike = new THREE.Group(); bike.add(crank);
  const L = new Function('THREE', 'laCruisePoint', pedals + cut(coast, 'const LA_CRUISE = {', 'const laCruise = {') + cut(coast, 'function laCruisePedal', '// His seat: the bottom') + '; return { laCruisePedal, LA_CRUISE };')(THREE, (b, node, m, out) => { crank.updateWorldMatrix(true, false); return crank.localToWorld(out.set(m[0] + 0.02, m[1] - 0.27, m[2])); });
  assert.ok(Math.abs(rest.x + 0.02) < 1e-6 && Math.abs(rest.y - 0.27) < 1e-6);
  for (let i = 0; i < 8; i++) {
    crank.rotation.z = -i * Math.PI / 4; bike.updateMatrixWorld(true); const P = [1, -1].map(sd => L.laCruisePedal(bike, sd, new THREE.Vector3())); bike.updateMatrixWorld(true); const G = crank.userData.pedals; assert.strictEqual(G.length, 2);
    P.forEach(p => { p.y -= 0.01 * 0.6; const g = G.map(box).find(b => Math.sign(b.min.z) === Math.sign(p.z)); assert.ok(p.x > g.min.x && p.x < g.max.x && p.z > g.min.z && p.z < g.max.z && Math.abs(p.y - g.max.y) < 0.002, 'angle ' + i * 45); assert.ok(g.max.y - g.min.y < 0.025, 'not level'); });
  }
});
test('his own bikes: the cranks turn with the wheels, both pedals stay level on their arms, and come round for getting off', () => {
  const o = glbNode('vehicles/bike.glb', 'ctl_cranks'), wrap = new THREE.Group(); wrap.scale.setScalar(1.6); wrap.add(o); wrap.updateMatrixWorld(true); const pad = () => { const p = new THREE.Object3D(); wrap.add(p); return p; }, C = { model: { userData: { controls: { cranks: o } } }, pad: { left: pad(), right: pad() } };
  const M = new Function('THREE', '_ovrQ', '_ovrV', 'BIKE_R', pedals + cut(board, 'const BIKE_GEAR', '// What he can step over of his vehicles') + '; return { bikeRig, bikeCranksRoll, bikeCranksDue, stepOverCranks, BIKE_GEAR };')(THREE, new THREE.Quaternion(), new THREE.Vector3(), 0.346 * 1.6);
  const m = { userData: { keloCab: C } }, turn = 2 * Math.PI * 0.346 * 1.6 * M.BIKE_GEAR, bb = o.getWorldPosition(new THREE.Vector3());
  const look = () => { wrap.updateMatrixWorld(true); return [C.pad.right, C.pad.left].map((p, k) => { const w = p.getWorldPosition(new THREE.Vector3()), b = box(o.userData.pedals[k]); assert.ok(w.x > b.min.x && w.x < b.max.x && w.z > b.min.z && w.z < b.max.z && Math.abs(w.y - b.max.y) < 0.012, 'his foot is not on it'); assert.ok(b.max.y - b.min.y < 0.05, 'not level: ' + (b.max.y - b.min.y)); return Math.atan2(w.y - 0.0176 - bb.y, w.x - bb.x); }); };
  M.stepOverCranks(C, 1); const down = look(); assert.ok(Math.min(...down.map(Math.sin)) < -0.7);
  for (let i = 1; i <= 8; i++) { M.bikeCranksRoll(m, turn / 8, 5, 0, 1 / 30); M.bikeCranksDue(C); const a = look(); assert.ok(Math.abs(Math.cos(a[0] - down[0] + i * Math.PI / 4) - 1) < 1e-3, 'turned ' + i); assert.ok(Math.cos(a[0] - a[1]) < -0.999); }
  M.bikeCranksRoll(m, turn * 0.4, 5, 0, 1 / 30); for (let i = 0; i < 40; i++) M.bikeCranksRoll(m, 0.01, 0.2, -1, 1 / 30); M.bikeCranksDue(C); assert.ok(Math.abs(look()[0] - down[0]) < 1e-3);
});
