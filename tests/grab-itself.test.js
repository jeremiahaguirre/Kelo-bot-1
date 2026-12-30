// His fist closes by itself on the handle a step sends his hand to, and stays open on a sheet, a wall and a big thing (js/kelo-grip.js, BUG-744)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/kelo-grip.js'), 'utf8'), U = 1.6;
const make = () => { const scene = new THREE.Scene(), keloGroup = new THREE.Group(), held = { obj: null }; scene.add(keloGroup); return { scene, keloGroup, held, ...new Function('THREE', 'scene', 'keloGroup', 'keloHeldTool', 'carriedObject', src + '; return { keloGrabFor, keloGrab, KELO_GRAB };')(THREE, scene, keloGroup, held, null) }; };
const mesh = (G, geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.position.set(x, y, z); G.scene.add(m); return m; };
const hold = (G, p, n = 90, fn = 'step') => { G.scene.updateMatrixWorld(true); let o = null; for (let i = 0; i < n; i++) o = G.keloGrabFor('R', fn, p, 1 / 60, 1); return o; };
const P = (x, y, z) => new THREE.Vector3(x, y, z);
test('a broom handle: a fist, the way it runs, his palm on it when the point is 3 cm beside it', () => {
  const G = make(), m = mesh(G, new THREE.CylinderGeometry(0.014 * U, 0.014 * U, 1.4 * U, 12)); m.rotation.z = 0.7;
  const o = hold(G, P(0, 0, 0.03 * U)); assert.ok(o && o.g > 0.75 && o.w > 0.95, JSON.stringify(o));
  assert.ok(Math.abs(o.axis.dot(P(-Math.sin(0.7), Math.cos(0.7), 0))) > 0.99); assert.ok(o.shift && Math.abs(o.shift.z + 0.03 * U) < 0.004 * U, JSON.stringify(o.shift));
});
test('a square bar and a thick one: less shut the thicker', () => {
  const a = make(), b = make(); mesh(a, new THREE.BoxGeometry(0.02 * U, 0.02 * U, 0.5 * U)); mesh(b, new THREE.BoxGeometry(0.06 * U, 0.06 * U, 0.5 * U));
  const x = hold(a, P(0, 0, 0)), y = hold(b, P(0, 0, 0)); assert.ok(x.g > y.g + 0.1 && y.g >= 0.5); assert.ok(Math.abs(x.axis.z) > 0.99 && Math.abs(y.axis.z) > 0.99);
});
test('a sheet, a wall, a barrel, thin air: his hand stays as it is', () => {
  for (const [g, p] of [[new THREE.BoxGeometry(1.2 * U, 0.018 * U, 0.8 * U), P(0, 0.009 * U, 0)], [new THREE.BoxGeometry(3 * U, 3 * U, 0.2 * U), P(0, 0, 0.1 * U)], [new THREE.CylinderGeometry(0.28 * U, 0.28 * U, 0.8 * U, 32), P(0.28 * U, 0, 0)], [new THREE.BoxGeometry(0.1, 0.1, 0.1), P(5, 5, 5)]]) { const G = make(); mesh(G, g); assert.equal(hold(G, p), null); }
});
test('a knob is shut round, without a way of its own', () => { const G = make(); mesh(G, new THREE.SphereGeometry(0.025 * U, 16, 12)); const o = hold(G, P(0, 0, 0)); assert.ok(o && o.g >= 0.5 && o.axis === null); });
test('it goes with the tool he holds, and lets go when his hand is sent away', () => {
  const G = make(), t = mesh(G, new THREE.CylinderGeometry(0.015 * U, 0.015 * U, 0.6 * U, 10)); G.held.obj = t; hold(G, P(0, 0, 0));
  t.position.x = 2; t.rotation.x = 1; const o = hold(G, P(2, 0, 0), 2); assert.ok(o && Math.abs(o.axis.dot(P(0, Math.cos(1), Math.sin(1)))) > 0.99);
  assert.equal(hold(G, P(0, 3, 0)), null);
});
test('a gun in the hand that carries it is not run after', () => {
  const G = make(), t = mesh(G, new THREE.CylinderGeometry(0.015 * U, 0.015 * U, 0.3 * U, 10)); G.keloGroup.add(t); G.held.obj = t; const o = hold(G, P(0.03, 0, 0)); assert.ok(o && o.g > 0.7 && o.shift === null);
});
test('a big thing is looked through some thousand faces a frame, not at once', () => {
  const G = make(); mesh(G, new THREE.TorusGeometry(0.5 * U, 0.015 * U, 60, 400)); const at = P(0.5 * U, 0, 0); G.scene.updateMatrixWorld(true); let most = 0, o = null;
  for (let i = 0; i < 200; i++) { const t = performance.now(); o = G.keloGrabFor('R', 'f', at, 1 / 60, 1); if (i > 20) most = Math.max(most, performance.now() - t); }
  assert.ok(o && o.g > 0.7 && Math.abs(o.axis.y) > 0.98); assert.ok(most < 6, most + ' ms');
});
