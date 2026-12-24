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
it('its edge has a corner wherever the valley\'s bends, every 8 units: no step along it', () => {
  const skirt = new Function('THREE', 'FAR_LANDS_SKIRT', 'FAR_LANDS_RIM', src.match(/function farLandsSkirt\([\s\S]*?\n    \}/)[0] + '; return farLandsSkirt;')(THREE, 6, 8);
  const xs = [-60, 0, 60, 120, 180], zs = [-60, 0, 60, 120, 180], h = (x, z) => Math.sin(x / 20) + Math.cos(z / 15), m = grid(xs, zs, h, () => {}, null), g = m.geometry, V = { minX: 0, maxX: 120, minZ: 0, maxZ: 180 };
  const area = () => { const P = g.attributes.position, I = g.index.array; let a = 0; for (let i = 0; i < I.length; i += 3) { const [p, q, r] = [I[i], I[i + 1], I[i + 2]], s = (P.getZ(q) - P.getZ(p)) * (P.getX(r) - P.getX(p)) - (P.getX(q) - P.getX(p)) * (P.getZ(r) - P.getZ(p)); if (Math.abs(s) > 1e-3) assert.ok(s > 0, 'turned over'); a += s / 2; } return a; };
  assert.ok(Math.abs(area() - 240 * 240) < 1); skirt(g, xs, zs, V, () => false, h); assert.ok(Math.abs(area() - 240 * 240) < 1, 'no hole and nothing twice');
  const P = g.attributes.position; for (let z = 0; z <= 176; z += 8) { let top = -9; for (let i = 0; i < P.count; i++) if (P.getX(i) === 120 && P.getZ(i) === z) top = Math.max(top, P.getY(i)); assert.ok(Math.abs(top - h(120, z)) < 1e-6, 'z ' + z); }
});
