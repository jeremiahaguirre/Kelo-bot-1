'use strict';

// The roads in the player's view are drawn in stretches (js/roads.js roadSeenSteps): the same triangles as the whole mesh has, those out
// of view left out and none in view missing; the whole mesh stays as it was for every other camera and for whoever reads it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/roads.js'), 'utf8');
const i = src.indexOf('const ROAD_SEEN_PIECE'), j = src.indexOf('// --- The ground stays under the roads (BUG-236)');
assert.ok(i > 0 && j > i);

const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 400), window = {};
const ctx = vm.createContext({ THREE, camera, window, Map, Math });
vm.runInContext(src.slice(i, j) + '\nthis.steps = roadSeenSteps;', ctx);

function roads() {
  // (twelve roads over 300 x 300 units in two kinds, the second over the first: 100 rows of ten cells each, row by row)
  const pos = [], idx = [[], []], G = new THREE.BufferGeometry();
  for (let k = 0; k < 2; k++) for (let s = 0; s < 12; s++) for (let t = 0; t < 100; t++) for (let c = 0; c < 10; c++) {
    const x = s % 2 ? -150 + t * 3 : -140 + s * 25 + c * 0.4, z = s % 2 ? -140 + s * 25 + c * 0.4 : -150 + t * 3, a = pos.length / 3, w = s % 2 ? [3, 0.4] : [0.4, 3];
    pos.push(x, k * 0.1, z, x + w[0], k * 0.1, z, x, k * 0.1, z + w[1], x + w[0], k * 0.1, z + w[1]); idx[k].push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.setIndex(idx.flat()); G.addGroup(0, idx[0].length, 0); G.addGroup(idx[0].length, idx[1].length, 1); G.computeBoundingSphere();
  const m = new THREE.Mesh(G, [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()]);
  const it = ctx.steps(m); let r, n = 0; do { r = it.next(); n++; } while (!r.done);
  return { m, G, S: r.value, seen: m.children[0], n };
}
const list = (geo, groups) => groups.flatMap(g => { const o = [], a = geo.index.array; for (let i = g.start; i < g.start + g.count; i += 3) o.push(g.materialIndex + ':' + [a[i], a[i + 1], a[i + 2]].join()); return o; });
const look = (x, y, z, tx, ty, tz) => { camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); };

describe('roads in view', () => {
  it('the companion has every triangle of the roads once, each in its own kind, on the same points', () => {
    const { G, seen } = roads();
    assert.deepEqual(list(seen.geometry, G.groups).sort(), list(G, G.groups).sort());
    assert.equal(seen.geometry.attributes.position, G.attributes.position); assert.equal(seen.geometry.index, G.index);
  });
  it('nothing in view is missing, from anywhere, and what is far out of view is not drawn', () => {
    const { m, G, seen } = roads(), p = G.attributes.position, whole = list(G, G.groups); let fewest = Infinity, s = 3; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let n = 0; n < 60; n++) {
      look(rnd() * 300 - 150, 2 + rnd() * 60, rnd() * 300 - 150, rnd() * 300 - 150, 0, rnd() * 300 - 150);
      const any = seen.layers.test(camera.layers), drawn = new Set(any ? list(seen.geometry, seen.geometry.groups) : []), F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), v = new THREE.Vector3();
      for (const t of whole) if (!drawn.has(t) && t.split(':')[1].split(',').some(q => F.containsPoint(v.fromBufferAttribute(p, +q)))) assert.fail('in view and not drawn: ' + t);
      assert.equal(m.layers.test(camera.layers), false, 'not drawn twice');
      fewest = Math.min(fewest, drawn.size);
      const G2 = any ? seen.geometry.groups : []; for (let k = 1; k < G2.length; k++) assert.ok(G2[k].start >= G2[k - 1].start + G2[k - 1].count, 'in the order they always had');
    }
    // (three cuts at most, js/roads.js ROAD_SEEN_CUTS: some of what lies between two pieces in view goes along)
    assert.ok(fewest < whole.length / 3, `${fewest} of ${whole.length}`);
  });
  it('another camera, and the old way, get the whole mesh and not the companion', () => {
    const { m, seen } = roads(), other = new THREE.PerspectiveCamera();
    assert.deepEqual([m.layers.test(other.layers), seen.layers.test(other.layers)], [true, false]);
    window.KELO_ROADS_WHOLE = true;
    assert.deepEqual([m.layers.test(camera.layers), seen.layers.test(camera.layers)], [true, false]);
    window.KELO_ROADS_WHOLE = false;
    const la = new THREE.Layers(); la.set(5); camera.layers.set(5); look(0, 30, 0, 10, 0, 10);
    assert.deepEqual([m.layers.test(camera.layers), seen.layers.test(camera.layers)], [false, false], 'in Los Angeles neither');
    camera.layers.set(0);
  });
  it('a ray meets the roads once, and a new material is the companion\'s too', () => {
    const { m, seen } = roads(); m.updateMatrixWorld(true);
    const hits = new THREE.Raycaster(new THREE.Vector3(-138, 5, -100), new THREE.Vector3(0, -1, 0)).intersectObject(m, true);
    assert.ok(hits.length && hits.every(h => h.object === m));
    m.material = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()]; look(0, 60, 0, 5, 0, 5); assert.ok(seen.layers.test(camera.layers)); assert.equal(seen.material, m.material);
    assert.ok('value' in Object.getOwnPropertyDescriptor(seen, 'material'), 'a plain field: a getter here slows the drawing of everything');
  });
});
