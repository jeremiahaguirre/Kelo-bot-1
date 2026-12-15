'use strict';
// The land Kelo made in the lake (js/plants.js KELO_ADDED_LAND: the aggregate plant's land and the meadow
// south of the Workshop) slopes under the water down to the lake bed. Before, the slope stopped 2.5 units
// past the beach at -1.88 and the ground dropped straight to the bed (-6.6): a 4.7-unit wall under the
// water, which the island's 0.6-unit mesh drew as a 4.1-unit slant (measured live at 85.95, 16.6).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

describe('The banks of the land made in the lake', () => {
  it('slope down to the lake bed with no wall under the water', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
    runInCtx(ctx, CANVAS);
    ['js/siteterrain.js', 'js/scene.js', 'js/perf.js'].forEach(f => loadScript(ctx, f));
    runInCtx(ctx, 'var GROUND_JOBS = {}; var WATER_LEVEL = -0.18;');   // (js/vehicles.js)
    ['js/plants.js'].forEach(f => loadScript(ctx, f));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // lines straight out from each land's south edge and its east and west ends, 0.05 units apart
      const S = 0.05, out = [];
      for (const L of KELO_ADDED_LAND) {
        const lines = [];
        for (let x = L.minX + 1; x < L.maxX - 1; x += 1.3) lines.push([x, L.maxZ, 0, 1]);
        for (let z = Math.max(L.minZ, SITE.lake.shoreZ); z < L.maxZ - 1; z += 0.9) { lines.push([L.maxX, z, 1, 0]); lines.push([L.minX, z, -1, 0]); }
        let worst = 0, at = null, n = 0;
        for (const [x0, z0, dx, dz] of lines) {
          let prev = getAnalyticalGroundHeight(x0, z0);
          for (let s = S; s < 20; s += S) {
            const x = x0 + dx * s, z = z0 + dz * s;
            if (z <= SITE.lake.bedZ) break;   // (only where the lake bed has dropped away under the bank)
            const y = getAnalyticalGroundHeight(x, z), drop = prev - y;
            n++;
            if (drop > worst) { worst = drop; at = [+x.toFixed(2), +z.toFixed(2), +prev.toFixed(2), +y.toFixed(2)]; }
            prev = y;
          }
        }
        out.push({ id: L.id, n, worst, at });
      }
      return JSON.stringify(out);
    })()`));
    assert.ok(r.length >= 2, `${r.length} lands`);
    for (const L of r) {
      assert.ok(L.n > 1000, `${L.id}: ${L.n} samples`);
      // a 0.5 slope drops 0.025 per 0.05 step; allow the bed's own fall and the corners
      assert.ok(L.worst < 0.1, `${L.id}: the ground drops ${L.worst.toFixed(2)} units in ${0.05} at ${L.at}`);
    }
  });
});
