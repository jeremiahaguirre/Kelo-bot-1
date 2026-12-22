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
