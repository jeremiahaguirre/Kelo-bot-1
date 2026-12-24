'use strict';
// js/scene.js siteTileLines, siteTileGround: where the home ground's own mesh ends, the valley's tile goes on at the same height, at every
// level of detail. (A straight step in the winter snow at x 90 to 92, z -8 to -45: the tile lay 10 to 20 cm too low for a metre.)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run, ctx } = loadBundle();
// The tile's own height by its corners (rectangular cells, the same diagonal as drawn), against the real ground there
const gaps = step => JSON.parse(run(`(() => {
  const xs = siteTileLines(0, 120, ${step}, 'X'), zs = siteTileLines(-60, 40, ${step}, 'Z'), cell = Math.max(3, ${step}), find = (l, v) => { let i = 0; while (i < l.length - 2 && l[i + 1] <= v) i++; return i; };
  const at = (x, z) => { const q = find(xs, x), r = find(zs, z), h = (i, j) => siteTileGround(xs[i], zs[j], cell), u = (x - xs[q]) / (xs[q + 1] - xs[q]), v = (z - zs[r]) / (zs[r + 1] - zs[r]);
    return u + v <= 1 ? h(q, r) + (h(q + 1, r) - h(q, r)) * u + (h(q, r + 1) - h(q, r)) * v : h(q + 1, r + 1) + (h(q, r + 1) - h(q + 1, r + 1)) * (1 - u) + (h(q + 1, r) - h(q + 1, r + 1)) * (1 - v); };
  // (north of the shore's patch, which covers the tile from z -12 on)
  let low = 0, over = 0; for (let z = -44; z <= -16; z += 0.5) { for (let x = 90.05; x < 93; x += 0.25) low = Math.min(low, at(x, z) - getAnalyticalGroundHeight(x, z)); for (let x = 84; x < 90; x += 0.25) over = Math.max(over, at(x, z) - getAnalyticalGroundHeight(x, z)); }
  return JSON.stringify([low, over, xs.includes(90), xs.length, rangeSteps(0, 120, ${step}).length, xs.every((v, i) => !i || v > xs[i - 1])]); })()`));
for (const step of [3, 4, 6]) it(`cells of ${step} units: no step past the edge, nothing through the home ground before it, no corner more`, () => {
  const [low, over, on, n, was, up] = gaps(step);
  assert.ok(on && up); assert.equal(n, was); assert.ok(low > -0.05, 'too low by ' + low); assert.ok(over < 0.05, 'through it by ' + over);
});
it('his floor is read from the moved corners', () => {
  assert.ok(run(`(() => { const was = siteValleyTiles, xs = siteTileLines(0, 120, 4, 'X'), zs = siteTileLines(-60, 40, 4, 'Z'), g = { attributes: { position: { array: zs.flatMap(z => xs.flatMap(x => [x, x + z * 0.5, z])) } }, userData: { siteGrid: { x0: 0, z0: -60, step: 4, W: xs.length, H: zs.length } } }, m = { visible: true, geometry: g }; siteValleyTiles = [{ x0: 0, x1: 120, z0: -60, z1: 40, shown: 0, levels: [m] }];
    let worst = 0; for (let x = 0.3; x < 120; x += 0.7) for (let z = -59; z < 40; z += 3.1) worst = Math.max(worst, Math.abs(siteTileHeightAt(x, z) - (x + z * 0.5))); siteValleyTiles = was; return worst; })()`) < 1e-6);
});
it('beside the home ground the tile leans as the ground does: no green line in the snow at x 90, where it lies thinner the steeper', () => {
  ctx.THREE = require('three');
  for (const step of [3, 4, 6]) {
    const [worst, seen] = JSON.parse(run(`(() => { const g = siteValleyTileGeometry(0, 120, -60, 60, ${step}, siteTileGround), p = g.attributes.position, m = g.attributes.normal, G = g.userData.siteGrid, d = 0.5, h = getAnalyticalGroundHeight; let worst = 0, seen = 0;
      for (let i = 0; i < G.n; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(x - 90) > 0.01 || z > -16 || z < -44) continue; seen++; const v = new THREE.Vector3(h(x - d, z) - h(x + d, z), 2 * d, h(x, z - d) - h(x, z + d)).normalize(); worst = Math.max(worst, v.angleTo(new THREE.Vector3(m.getX(i), m.getY(i), m.getZ(i)))); }
      return JSON.stringify([worst, seen]); })()`));
    assert.ok(seen > 3 && worst < 0.12, step + ': ' + worst + ' rad off, ' + seen + ' corners');
  }
});
