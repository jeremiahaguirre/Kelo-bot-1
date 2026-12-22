// The land pushed out south of the Workshop (PLANE-1): room for the pickup with the aircraft trailer to turn, the town's
// beach and the trips' boat launch as they were, one shore line for the ground and everything that asks for it.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const THREE = require('three');
const { createGameContext, loadScript, runInCtx } = require('./harness.js');

function ground() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, `var document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, getImageData: () => ({ data: [] }), putImageData() {} }) }), addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };`);
  ['js/siteterrain.js', 'js/scene.js', 'js/perf.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, 'var GROUND_JOBS = {}; var WATER_LEVEL = -0.18;');
  loadScript(ctx, 'js/plants.js');
  return ctx;
}

describe('The shore south of the Workshop', () => {
  const ctx = ground(), q = s => JSON.parse(runInCtx(ctx, `JSON.stringify(${s})`));
  it('has level land for a full turn of the pickup with the trailer (a circle of 31.5 units)', () => {
    const low = q(`(() => { let m = 9; for (let a = 0; a < 6.283; a += 0.05) for (const r of [4, 8, 12, 15.75]) { const x = 49.5 + Math.cos(a) * r, z = 13 + Math.sin(a) * r; if (z > 1) m = Math.min(m, getAnalyticalGroundHeight(x, z)); } return m; })()`);
    assert.ok(low > -0.05, `the lowest ground in the circle is ${low}`);
  });
  it('leaves the town beach, the dock and the boat launch at x 24 as they were', () => {
    for (const x of [-30, -10, 2, 14, 24, 26]) assert.strictEqual(q(`siteShoreZ(${x})`), 7.5, `shore at x ${x}`);
    // (the new bank runs down under the water there, well below any keel)
    const deep = q(`[22.6, 24, 25.4].map(x => getAnalyticalGroundHeight(x, 13.5))`);
    assert.ok(deep.every(h => h < -1.6), `the lake bed at the boat launch: ${deep}`);
    const d = q(`[[2.2, 13.2], [5.4, 13.2], [14, 20], [10, 11]].map(([x, z]) => getAnalyticalGroundHeight(x, z) - plantOrigGround(x, z))`);
    assert.ok(d.every(v => Math.abs(v) < 1e-9), `ground changed by ${d}`);
  });
  it('the ground meets the water where siteShoreZ says', () => {
    const off = q(`(() => { const out = []; for (let x = 38; x <= 66; x += 1) { let z = 12; while (getAnalyticalGroundHeight(x, z) > -0.18) z += 0.02; out.push([x, z - siteShoreZ(x)]); } return out; })()`);
    for (const [x, d] of off) assert.ok(Math.abs(d) < 0.6, `at x ${x} the water starts ${d.toFixed(2)} from the line`);
  });
  it('is no ruler\'s edge', () => {
    const z = q(`Array.from({ length: 21 }, (_, i) => siteShoreZ(40 + i))`);
    assert.ok(Math.max(...z) - Math.min(...z) > 0.8, 'bays and points');
  });
});
