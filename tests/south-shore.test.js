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
  it('has level land for a full turn of the pickup with the trailer, and gravel under it', () => {
    const r = q(`(() => { let m = 9, off = 0; for (let a = 0; a < 6.283; a += 0.05) for (const r of [4, 8, 12, 14]) { const x = 53.5 + Math.cos(a) * r, z = 11.8 + Math.sin(a) * r; if (z < 7) continue; m = Math.min(m, getAnalyticalGroundHeight(x, z)); if (!onKeloRoad(x, z)) off++; } return [m, off]; })()`);
    assert.ok(r[0] > -0.05, `the lowest ground in the circle is ${r[0]}`); assert.strictEqual(r[1], 0, 'points off the gravel');
  });
  it('follows the red line Jeremiah drew, and is the old shore on both sides of it', () => {
    for (const [x, z] of [[-4, 10], [3, 12.5], [10, 15], [16, 18], [23, 22.5], [29, 25.5], [34, 26.5], [45, 27.5], [55, 30], [65, 31], [75, 30.5], [81, 29], [87, 27.5], [93, 25], [100, 21], [108, 17], [117, 12.5]]) assert.ok(Math.abs(q(`siteShoreZ(${x})`) - z) < (x < 0 ? 2.6 : 1.5), `at x ${x}: ${q(`siteShoreZ(${x})`)}, his line ${z}`);
    for (const x of [-30, -10, -6, 125, 200]) assert.strictEqual(q(`siteShoreZ(${x})`), 7.5, `shore at x ${x}`);
    const d = q(`[[-10, 9], [-9, 8.75], [-20, 8]].map(([x, z]) => getAnalyticalGroundHeight(x, z) - plantOrigGround(x, z))`);
    assert.ok(d.every(v => Math.abs(v) < 1e-9), `ground west of it changed by ${d}`);
  });
  it('no corner in it: the line turns by less than 15 degrees a unit', () => {
    const t = q(`(() => { let w = 0; for (let x = -6; x < 126; x += 1) { const a = Math.atan(siteShoreZ(x + 1) - siteShoreZ(x)), b = Math.atan(siteShoreZ(x + 2) - siteShoreZ(x + 1)); w = Math.max(w, Math.abs(b - a)); } return w * 57.3; })()`);
    assert.ok(t < 15, `turns by ${t.toFixed(1)} degrees`);
  });
  it('the ground meets the water where siteShoreZ says', () => {
    const off = q(`(() => { const out = []; for (let x = 0; x <= 120; x += 1) { let z = 8; while (getAnalyticalGroundHeight(x, z) > -0.18) z += 0.02; out.push([x, z - siteShoreZ(x)]); } return out; })()`);
    for (const [x, d] of off) assert.ok(Math.abs(d) < 0.8, `at x ${x} the water starts ${d.toFixed(2)} from the line`);
  });
  it('the boat launch and the lake spots lie in water deep enough, as far out as before', () => {
    runInCtx(ctx, `var LAUNCH = ${require('fs').readFileSync(require('path').join(__dirname, '../js/trips.js'), 'utf8').match(/const BOAT_LAUNCH = (\{[^}]*\})/)[1]};`);
    assert.ok(Math.abs(q('siteShoreZ(LAUNCH.x) - LAUNCH.shoreZ')) < 1); assert.ok(q('getAnalyticalGroundHeight(LAUNCH.x, LAUNCH.waterZ)') < -1.2);
    for (const [x, z] of [[2.2, 18.2], [5.4, 18.2], [-1, 18.2], [14, 30]]) assert.ok(q(`getAnalyticalGroundHeight(${x}, ${z})`) < -1, `the lake bed at ${x}, ${z}`);
  });
});
