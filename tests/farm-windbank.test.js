'use strict';
// js/farmland.js: the earth the farm's level leaves over lies in a bank outside its north and east fence (BUG-286).
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
it('cut = fill + bank, none of it inside the fence, in the lake, by the plants or past the farm\'s own ground; it grows with the grading', () => {
  const r = JSON.parse(run(`(() => { const F = farmState(), c = FARM_SITE_CANDIDATES[0]; F.site = null; const over = (() => { const q = farmSurveySite(c); return [q.y, q.cutM3 - q.fillM3]; })();
    F.site = { ...c, y: over[0] }; const S = farmSite(), C = farmCoverage(), pk = farmWindbankPeak(S); let v = 0, bad = 0, top = 0;
    for (let x = 200; x < 760; x += 4) for (let z = -480; z < 60; z += 4) { const k = farmWindbankShape(S, x, z); if (!k) continue; v += k * pk * 16 / 4.096; top = Math.max(top, k * pk);
      if ((x > S.minX && x < S.maxX && z > S.minZ && z < S.maxZ) || z > -20 || x < S.minX || x >= C.maxX || z <= C.minZ) bad++; }
    const h = g => { F.land.graded = g; return getAnalyticalGroundHeight(683, -200); }, grow = [h(0), h(0.5), h(1)], level = getAnalyticalGroundHeight(500, -100); F.site = null; F.land.graded = 0;
    return JSON.stringify({ over: over[1], v, bad, top, grow, level, y: over[0] }); })()`));
  assert.ok(r.over > 30000, 'left over ' + r.over); assert.ok(Math.abs(r.v / r.over - 1) < 0.02, `${r.v} m3 in the bank, ${r.over} left over`);
  assert.equal(r.bad, 0); assert.ok(r.top / 1.6 < 6, 'at most 6 m high'); assert.ok(r.grow[0] < r.grow[1] && r.grow[1] < r.grow[2]); assert.ok(Math.abs(r.level - r.y) < 0.01, 'the farm itself stays flat');
});
