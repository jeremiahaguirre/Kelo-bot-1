'use strict';
// Snow on the farm's roofs (js/farmsnow.js): it lies on the sheets, not in them, and not where a roof is too steep; no part of it hangs in the air
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmsnow.js'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const { S, heights, blanket } = new Function(cut('const FARM_SNOW =', 'const farmSnow =') + cut('function farmSnowHeights', 'function farmSnowMake') + 'return { S: FARM_SNOW, heights: farmSnowHeights, blanket: farmSnowBlanket };')();
const slab = (x0, x1, z0, y0, z1, y1) => [[[x0, y0, z0], [x0, y1, z1], [x1, y0, z0]], [[x1, y0, z0], [x0, y1, z1], [x1, y1, z1]]];
const gable = [...slab(-5, 5, -4, 4, 0, 5.3), ...slab(-5, 5, 0, 5.3, 4, 4)], roofAt = z => 5.3 - Math.abs(z) * 1.3 / 4;
test('a gable roof is covered whole, the snow over its sheets by its depth, its ridge too, its rims down on the sheets', () => {
  const B = blanket(heights(gable)), n = B.pos.length / 3; let low = 0, ridge = 0; assert.ok(n > 300);
  for (let i = 0; i < n; i++) { const [x, y, z] = B.pos.slice(i * 3, i * 3 + 3), d = y - roofAt(z); assert.ok(Math.abs(x) < 5 && Math.abs(z) < 4 && d > -0.03 && d < S.deep * 1.15, [x, y, z, d].join()); if (d < 0) low++; if (Math.abs(z) < 1e-6 && d > S.edge) ridge++; }
  assert.ok(low > 100 && ridge > 10, low + ' ' + ridge);
});
test('it faces up', () => { const B = blanket(heights(gable)), p = i => B.pos.slice(i * 3, i * 3 + 3); let up = 0; for (let k = 0; k < B.idx.length; k += 3) { const [a, b, c] = [p(B.idx[k]), p(B.idx[k + 1]), p(B.idx[k + 2])], ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); assert.ok(ny > -1e-6, 'turned down'); if (ny > 0.01) up++; } assert.ok(up > 300); });
test('none on a slope too steep to hold it, none across a step between two roofs', () => {
  assert.equal(blanket(heights(slab(-5, 5, -2, 2, 0, 5))).idx.length, 0);
  const B = blanket(heights([...slab(-5, 5, -4, 6, 0, 6), ...slab(-5, 5, 0.3, 3, 4, 3)])); for (let i = 1; i < B.pos.length; i += 3) assert.ok(Math.min(Math.abs(B.pos[i] - 6), Math.abs(B.pos[i] - 3)) < 0.16, String(B.pos[i]));
});
test('the bins\' cones: snow all round on the sheets, facing up and out, its rim no farther than the eave', () => {
  const cone = new Function(cut('const FARM_SNOW =', 'const farmSnow =') + cut('function farmSnowCone', '// Two blankets') + 'return farmSnowCone;')(), B = cone(3, 0, 4.75, 8.96, 11.76, 0.61), p = i => B.pos.slice(i * 3, i * 3 + 3); let low = 0;
  for (let i = 0; i < B.pos.length / 3; i++) { const [x, y, z] = p(i), r = Math.hypot(x - 3, z), d = y - (11.76 - 2.8 * r / 4.75); assert.ok(r < 4.75 && r > 0.6 && d > -0.03 && d < S.deep * 1.15); if (d < 0) low++; }
  assert.equal(low, 48);
  for (let k = 0; k < B.idx.length; k += 3) { const [a, b, c] = [p(B.idx[k]), p(B.idx[k + 1]), p(B.idx[k + 2])], u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; assert.ok(n[1] + (n[0] * (a[0] - 3) + n[2] * a[2]) / 4.75 > 0, k); }
});
