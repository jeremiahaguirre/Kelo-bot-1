'use strict';
// What has a rubber foot is not a rag: only what bends hangs over one hand (js/softness.js softBends). And the watering can is held by its handle, the belt's tall things are met upright
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const S = new Function('THREE', 'SURFACES', 'keloCarrySize', 'carriedObject', 'keloGroup', 'clock', `${read('softness.js')}\n; return { softBends, softInOneHand, softPrepare, softRelease };`)(THREE, { rubber: { soft: 0.2 }, cotton: { soft: 0.035 }, steel: {} }, o => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()), null, new THREE.Group(), {});
const part = (key, w, h, d, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.material.userData.surfaceKey = key; m.position.set(x, y, z); return m; };
const thing = (...parts) => { const g = new THREE.Group(); g.add(...parts); g.userData.soft = true; g.scale.setScalar(1.6); g.updateMatrixWorld(true); return g; };
test('a frame on rubber feet is rigid, with however much rubber; a cloth hangs over one hand', () => {
  const printer = thing(part('steel', 0.42, 0.04, 0.4), part('steel', 0.02, 0.5, 0.02, -0.2, 0.25), part('steel', 0.02, 0.5, 0.02, 0.2, 0.25), ...[-1, 1].flatMap(x => [-1, 1].map(z => part('rubber', 0.3, 0.3, 0.3, x * 0.05, 0.1, z * 0.05))));
  assert.equal(S.softBends(printer), false); assert.equal(S.softInOneHand(printer), false); assert.equal(S.softPrepare(printer), null);
  const cloth = thing(part('cotton', 0.34, 0.01, 0.3)); assert.equal(S.softBends(cloth), true); assert.equal(S.softInOneHand(cloth), true); const P = S.softPrepare(cloth); assert.ok(P && P.parts.length === 1); S.softRelease(P);
  const hanger = thing(part('steel', 0.4, 0.01, 0.01), part('cotton', 0.42, 0.5, 0.05)); assert.equal(S.softBends(hanger), true, 'a shirt on its hanger still bends');
});
test('the watering can: its fist point is on the handle of the drawn can', () => {
  const src = read('plantcare.js'), C = JSON.parse(src.match(/const PC_CAN = (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":'));
  const buf = fs.readFileSync(path.join(__dirname, '../assets/models/items/watering-can.glb')), j = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)));
  const b = [1e9, -1e9, 1e9, -1e9]; for (const n of j.nodes) if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) { const a = j.accessors[p.attributes.POSITION], t = n.translation || [0, 0, 0], s = n.scale || [1, 1, 1]; b[0] = Math.min(b[0], a.min[0] * s[0] + t[0]); b[1] = Math.max(b[1], a.max[0] * s[0] + t[0]); b[2] = Math.min(b[2], a.min[1] * s[1] + t[1]); b[3] = Math.max(b[3], a.max[1] * s[1] + t[1]); }
  assert.ok(Math.abs(b[1] - b[0] - C.long) < 0.03, `long ${b[1] - b[0]}`);
  // (the handle: a ring of 0.1 m, its middle 0.11 m from the back and 0.26 m up, tools/blender/items/models/watering-can.py)
  assert.ok(Math.abs(Math.hypot(C.grip[0] - 0.11, C.grip[1] - 0.26) - 0.1) < 0.012, 'on the ring'); assert.ok(b[3] - b[2] > C.grip[1]);
});
test('at the belt he bends to the height his hands go to, and out to where the thing lies', () => {
  const src = read('basements.js'), a = src.indexOf('const ASRS_TALL'), f = src.slice(a, src.indexOf('// Animate a value from a to b', a)), seen = [];
  const trip = { pos: { x: 0, y: 0, z: 0 }, crouch: 0.1, crouchTarget: 0 }, squats = [];
  const pose = new Function('THREE', 'indoorTrip', 'reachPose', 'reachCrouch', 'keloBody', 'keloSquat', 'KELO_UPPER_ARM', 'KELO_FOREARM', 'KELO_PALM', f + '; return asrsBeltPose;')(THREE, trip, (h, out) => seen.push([+h.toFixed(3), +out.toFixed(3)]), () => 0.3, { rotation: { x: 0 } }, k => squats.push(k), 0.36, 0.32, 0.055);
  pose({ x: 0, y: 0.9, z: 0.8 }, new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.3)))(); pose({ x: 0, y: 0.9, z: 0.8 }, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)))(); assert.deepEqual(seen, [[1.35, 0.65], [0.9, 0.8]]);
  assert.equal(trip.crouchTarget, 0.3, 'down as far as his hands need, for the small one'); assert.deepEqual(squats, [0.1]);
});
test('a birdhouse on its post is made lying on the bench, over the same spot; a box stands', () => {
  const src = read('projects.js'), a = src.indexOf('const PROJECT_LIES'), f = src.slice(a, src.indexOf('// Where the forks go in under', a)), lay = new Function('THREE', f + '; return projectLayOnBench;')(THREE);
  const g = new THREE.Group(), post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1)), house = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.36)); post.position.y = 1.2; house.position.y = 2.6; g.add(post, house); g.position.set(5, 1.6, -3);
  assert.equal(lay(g), true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); assert.ok(Math.abs(b.min.y - 1.6) < 1e-6 && b.max.y < 2 && Math.abs(c.x - 5) < 0.02 /* (it leans a little: both ends on the bench) */ && Math.abs(c.z + 3) < 1e-6, JSON.stringify(b));
  const box = new THREE.Group(); box.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, 1))); assert.equal(lay(box), false);
});
