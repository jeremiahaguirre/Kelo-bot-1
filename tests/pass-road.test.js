'use strict';
// Pass Road (2026-12-15): two 3.25 m lanes (10.4 units) from (66, -32), where the haul road meets it,
// clear of the Workshop's south-east corner; its two turning pads on the roads' east side, joined to
// them, out of the Workshop and clear of the north building's plot (they ran into both on the west).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load() {
  const ctx = { console, Math };
  vm.createContext(ctx);
  for (const f of ['js/sitedata.js', 'js/roads.js']) vm.runInContext(src(f), ctx, { filename: f });
  const ws = src('js/workshopbuilding.js');
  const nb = ws.match(/const NORTH_BUILDING = \{[\s\S]*?\n  x: ([\d.-]+), z: ([\d.-]+), w: ([\d.]+), d: ([\d.]+),/).slice(1).map(Number);
  const plot = ws.match(/north: \{ minX: ([\d.-]+), maxX: ([\d.-]+), minZ: ([\d.-]+), maxZ: ([\d.-]+) \}/).slice(1).map(Number);
  return { R: id => vm.runInContext(`KELO_ROADS.find(r => r.id === '${id}')`, ctx), dist: (r, x, z) => vm.runInContext(`roadCentreDistance`, ctx)(r, x, z), nb, plot };
}
// every point inside a road (0.25-unit grid)
const cells = (r, dist) => { const out = [], xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]);
  for (let x = Math.min(...xs) - r.w; x <= Math.max(...xs) + r.w; x += 0.25) for (let z = Math.min(...zs) - r.w; z <= Math.max(...zs) + r.w; z += 0.25) if (dist(r, x, z) <= r.w / 2) out.push([x, z]); return out; };

test('Pass Road is two lanes (6.5 m) from (66, -32), where the haul road ends', () => {
  const { R } = load();
  const p = R('pass_road'), h = R('haul_road');
  assert.ok(Math.abs(p.w / 1.6 - 6.5) < 1e-9, `${p.w / 1.6} m`);
  assert.deepStrictEqual([...p.pts[0]], [66, -32]);
  assert.deepStrictEqual([...h.pts[h.pts.length - 1]], [66, -32]);
  assert.deepStrictEqual([...p.pts[p.pts.length - 1]], [62, -106], 'it still meets Yard Street');
});

test('the turning pads are on the roads\' east side, joined to them, the same size, clear of the north building and the Workshop', () => {
  const { R, dist, nb, plot } = load();
  const pn = R('pass_pad_north'), ps = R('pass_pad_south'), p = R('pass_road'), h = R('haul_road');
  assert.strictEqual(pn.w, 9); assert.strictEqual(ps.w, 7);
  assert.ok(Math.abs(pn.pts[1][0] - pn.pts[0][0] - 7) < 1e-9 && Math.abs(ps.pts[1][0] - ps.pts[0][0] - 6.5) < 1e-9, 'same lengths');
  // joined: the pad's west end lies inside its road
  assert.ok(dist(p, pn.pts[0][0] - pn.w / 2, pn.pts[0][1]) < p.w / 2, 'north pad meets Pass Road');
  assert.ok(dist(h, ps.pts[0][0] - ps.w / 2, ps.pts[0][1]) < h.w / 2, 'south pad meets the haul road');
  // east of the road's centre line
  assert.ok(pn.pts[0][0] > 62.2 && ps.pts[0][0] > 65.2, 'east side');
  const [bx, bz, bw, bd] = nb;
  [pn, ps, p].forEach(r => cells(r, dist).forEach(([x, z]) => {
    const g = Math.hypot(Math.max(0, Math.abs(x - bx) - bw / 2), Math.max(0, Math.abs(z - bz) - bd / 2));
    assert.ok(g >= 6, `${r.id} ${g.toFixed(2)} from the north building at ${x}, ${z}`);
    assert.ok(!(x > plot[0] && x < plot[1] && z > plot[2] && z < plot[3]), `${r.id} in the north building's plot at ${x}, ${z}`);
  }));
  // the Workshop (its main block and wing reach x 61.5 between z -10 and -27, measured live): pads stay east
  cells(ps, dist).forEach(([x]) => assert.ok(x > 63, `south pad at x ${x}`));
});
