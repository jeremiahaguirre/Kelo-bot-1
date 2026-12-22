'use strict';
// Soft things give under him (js/softrest.js): the cloth goes down to his underside and no further than it can, slopes
// back up around him, keeps its underside where it was, and has its own shape back when he is gone.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run, ctx } = loadReal(); ctx.queueMicrotask = () => {};
run('keloGroup = new THREE.Group(); terrainSwapGroup = new THREE.Group(); scene.add(keloGroup, terrainSwapGroup); buildKeloHouse3D()');
const press = (y, thick) => JSON.parse(run(`(() => {
  const root = new THREE.Group(); scene.add(root); root.position.set(3, 1, 2); const m = new THREE.Mesh(softBoxGeometry(2, 0.3, 2), new THREE.MeshStandardMaterial()); root.add(m); root.updateMatrixWorld(true);
  const first = m.geometry, copy = Array.from(first.attributes.position.array); let on = true;
  const P = softRestPlace('test', root, [m], ${thick}, () => on), kids = keloGroup.children.slice(), was = keloGroup.position.clone(), rot = keloGroup.rotation.clone(); kids.forEach(k => keloGroup.remove(k));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshStandardMaterial()); keloGroup.add(ball); keloGroup.position.set(3, 1 + 0.15 + 0.3 - ${y}, 2); keloGroup.rotation.set(0, 0, 0); keloGroup.updateMatrixWorld(true);
  const L = P.live = softRestBegin(P); softRestBody(P, L); softRestWant(P, L); L.d.set(L.want); softRestDraw(P, L);
  const p = m.geometry.attributes.position; let mid = 1e9, edge = 1e9, low = 1e9, into = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), up = copy[i * 3 + 1] > 0.1; if (up && r < 0.06) mid = Math.min(mid, y); if (up && r > 0.75 && r < 0.9) edge = Math.min(edge, y); low = Math.min(low, y); if (up && r < 0.28) into = Math.max(into, y - (0.15 + 0.3 - ${y} - Math.sqrt(0.09 - r * r))); }
  on = false; softRestEnd(P); softRests.pop(); keloGroup.remove(ball); kids.forEach(k => keloGroup.add(k)); keloGroup.position.copy(was); keloGroup.rotation.copy(rot); scene.remove(root);
  return JSON.stringify({ mid, edge, low, into, back: m.geometry === first && copy.every((v, i) => v === first.attributes.position.array[i]) }); })()`));

it('the cloth goes down to his underside, slopes away and comes back', () => {
  const r = press(0.1, 0.2);
  assert.ok(Math.abs(r.mid - 0.05) < 0.02, `under him ${r.mid}`);
  assert.ok(r.into < 0.02, `cloth in him ${r.into}`);
  assert.ok(r.edge > 0.11 && Math.abs(r.low + 0.15) < 1e-3, JSON.stringify(r));
  assert.ok(r.back);
});
it('it never gives more than it is thick', () => { const r = press(0.29, 0.12); assert.ok(r.mid > 0.15 - 0.12, `${r.mid}`); });
it('his bed and the sofa seat are places that give', () => { assert.deepEqual(JSON.parse(run('JSON.stringify(softRests.map(p => [p.name, p.meshes.length]))')), [['bed', 4], ['sofa', 1]]); });
