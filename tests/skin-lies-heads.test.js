'use strict';
// What stands up from his head closes or draws in as he lies down; it is never gone (js/skins.js skinRingClose)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run } = loadReal();
it('a ring of petals closes forward about its root, each as long as it was, and opens to the very shape it had', () => {
  const r = JSON.parse(run(`JSON.stringify((() => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.6, 24, 6), new THREE.MeshBasicMaterial()); g.add(m); const was = Array.from(m.geometry.attributes.position.array), shared = m.geometry;
    const see = () => { const p = m.geometry.attributes.position; let out = 0, z = 0, len = 0; for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getX(i), p.getY(i)); out = Math.max(out, q); z = Math.max(z, p.getZ(i)); len = Math.max(len, Math.hypot(q - 0.28, p.getZ(i))); } return [out, z, len]; };
    const open = see(); skinRingClose(g, 0.28, 0, 1.12); const shut = see(), n = m.geometry.attributes.normal, unit = Math.hypot(n.getX(30), n.getY(30), n.getZ(30)); skinRingClose(g, 0.28, 0, 0); const back = Math.max(...was.map((v, i) => Math.abs(v - m.geometry.attributes.position.array[i])));
    return { open, shut, unit, back, own: m.geometry !== shared && shared.attributes.position.array.every((v, i) => v === was[i]) }; })())`));
  assert.ok(Math.abs(r.open[0] - 0.6) < 1e-3 && r.shut[0] < 0.45 && r.shut[1] > 0.25, JSON.stringify(r));
  assert.ok(Math.abs(r.shut[2] - 0.32) < 1e-3 && Math.abs(r.unit - 1) < 1e-3 && r.back < 1e-6 && r.own, JSON.stringify(r));
});
