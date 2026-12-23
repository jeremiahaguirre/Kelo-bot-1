'use strict';
// BUG-242: the far land is sunk out of sight under the near ground, and its slopes at the seam are still the real ground's.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
const grid = new Function('THREE', src.match(/function groundGridMesh\([\s\S]*?\n    \}/)[0] + '; return groundGridMesh;')(THREE);
it('flat ground beside the hidden drop is not taken for a cliff', () => {
  const xs = [0, 10, 20, 30], zs = [0, 10, 20, 30], seen = [], colour = (c, x, y) => { seen.push(y); };
  const sink = (x, z) => (z < 15 ? 80 : 0), m = grid(xs, zs, () => 5, colour, null, sink), p = m.geometry.attributes.position, n = m.geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) { assert.equal(p.getY(i), p.getZ(i) < 15 ? -75 : 5); assert.ok(n.getY(i) > 0.999); assert.equal(seen[i], p.getY(i)); }
  assert.ok(m.geometry.boundingSphere.radius > 40, 'its bounds take in the sunk part');
  const plain = grid(xs, zs, x => x, colour, null).geometry.attributes.normal;
  assert.ok(Math.abs(plain.getY(5) - Math.SQRT1_2) < 1e-6, 'a real slope stays one');
});
it('a skirt closes the slit between the far land\'s edge and the valley\'s (BUG-275)', () => {
  const skirt = new Function('THREE', 'FAR_LANDS_SKIRT', src.match(/function farLandsSkirt\([\s\S]*?\n    \}/)[0] + '; return farLandsSkirt;')(THREE, 6);
  const xs = [0, 10, 20, 30, 40], zs = [0, 10, 20, 30, 40], m = grid(xs, zs, x => x / 10, () => {}, null), g = m.geometry, n = g.attributes.position.count, faces = g.index.count;
  skirt(g, xs, zs, { minX: 10, maxX: 30, minZ: 10, maxZ: 40 }, (x, z) => x === 10 && z === 40);
  const P = g.attributes.position, added = P.count - n;
  assert.equal(added, 2 * (2 + 3 + 2), 'the west side (one hidden piece left out), the east side, the north side');
  assert.equal(g.index.count - faces, added / 2 * 12);
  for (let i = n; i < P.count; i++) { assert.ok(P.getX(i) === 10 || P.getX(i) === 30 || P.getZ(i) === 10); assert.ok(Math.abs(P.getY(i) - (P.getX(i) / 10 - 6)) < 1e-6); }
  assert.equal(g.attributes.normal.count, P.count); assert.equal(g.attributes.uv.count, P.count); assert.equal(g.attributes.color.count, P.count);
});
