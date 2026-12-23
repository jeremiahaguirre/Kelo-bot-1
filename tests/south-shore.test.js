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
  it('no trench beside the fine ground at any level of the tiles round it', () => {
    for (const step of [3, 12, 24]) {
      const r = q(`(() => { let worst = 0, at = null, n = 0; const near = (x, z) => [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => islandContains(x + a, z + b) || inGroundPatch(x + a, z + b));
        for (const [x0, z0] of [[0, -180], [120, -180], [120, -60], [0, -60], [-120, -60]]) { const x1 = x0 + 120, z1 = Math.min(SITE.valley.maxZ, z0 + 120), g = siteValleyTileGeometry(x0, x1, z0, z1, ${step}, siteTileGround, ${step > 6}), G = g.userData.siteGrid, p = g.attributes.position, y = (i, j) => p.getY(j * G.W + i);
          for (let x = x0 + 0.5; x < x1; x += 2) for (let z = z0 + 0.5; z < z1; z += 2) { if (islandContains(x, z) || inGroundPatch(x, z) || !near(x, z) || keloRoadAt(x, z, 2)) continue; const t = getAnalyticalGroundHeight(x, z); if (t < -0.1 || z > 0) continue;
            const u = (x - x0) / ${step}, v = (z - z0) / ${step}, i = Math.min(G.W - 2, u | 0), j = Math.min(G.H - 2, v | 0), a = u - i, b = v - j, h = a + b <= 1 ? y(i, j) + (y(i + 1, j) - y(i, j)) * a + (y(i, j + 1) - y(i, j)) * b : y(i + 1, j + 1) + (y(i, j + 1) - y(i + 1, j + 1)) * (1 - a) + (y(i + 1, j) - y(i + 1, j + 1)) * (1 - b);
            n++; if (t - h > worst) { worst = t - h; at = [x, z]; } } } return { worst, at, n }; })()`);
      assert.ok(r.n > 50, `${r.n} points`); assert.ok(r.worst < 1.3, `cells of ${step}: ${JSON.stringify(r)}`);
    }
  });
  it('asphalt that ends on gravel lies on top of it right to its end', () => {
    const r = q(`KELO_ROADS.filter(r => r.kind === 'paved' && !r.elevated && keloRoadActive(r) && Math.hypot(r.pts[0][0] - 65, r.pts[0][1] - 5.2) < 0.6).map(r => { const L = roadLayout(r); return [r.id, Math.min(...L.off.map((o, j) => (Math.abs(o) < r.w / 2 - 0.1 && KELO_ROADS.some(g => g.kind === 'gravel' && keloRoadActive(g) && roadWithin(g, L.x[j], L.z[j], g.w / 2)) ? L.lift[j] : 9)))]; })`);
    assert.ok(r.length, 'the road from the Workshop'); for (const [id, l] of r) assert.ok(l > 0.03, `${id} starts ${l} over the ground, the gravel lies at 0.024`);
  });
  it('the ice pictures close on themselves: no seam, no tiles (BUG-253)', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../js/weather.js'), 'utf8');
    runInCtx(ctx, src.match(/function iceBigTexture\(\)[\s\S]*?\n    }\n/)[0] + src.match(/function iceRandom[^\n]*/)[0]);
    const r = q(`(() => { const t = iceBigTexture().image, N = t.width, at = (i, j, c) => t.data[((j % N) * N + i % N) * 4 + c]; const out = []; for (let c = 0; c < 4; c++) { let seam = 0, inner = 0; for (let k = 0; k < N; k++) { seam = Math.max(seam, Math.abs(at(N - 1, k, c) - at(N, k, c)), Math.abs(at(k, N - 1, c) - at(k, N, c))); inner = Math.max(inner, Math.abs(at(100, k, c) - at(101, k, c)), Math.abs(at(k, 100, c) - at(k, 101, c))); } out.push([seam, inner]); } return out; })()`);
    for (const [seam, inner] of r) assert.ok(seam <= inner * 1.8 + 2, `a step of ${seam} at the seam, ${inner} inside`);
    assert.ok(!/repeat\.set/.test(src.slice(src.indexOf('// Lake ice'), src.indexOf('function buildIceSheet'))), 'no picture laid out in rows');
  });
  it('the lake counts as deep all along the edge of its depth map: no line on the water', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../js/realism.js'), 'utf8');
    runInCtx(ctx, `state.landFills = []; var seaDepthSig = '';` + src.match(/const SEA_DEPTH_BOX = [^\n]*/)[0] + `var seaDepthTexture = { image: { data: new Uint8Array(SEA_DEPTH_BOX.cols * SEA_DEPTH_BOX.rows * 4) } };` + src.match(/function bakeSeaDepth\(\)[\s\S]*?\n    }\n/)[0]);
    const r = q(`(() => { bakeSeaDepth(); const b = SEA_DEPTH_BOX, d = seaDepthTexture.image.data, at = (i, j) => d[(j * b.cols + i) * 4]; let edge = 255, step = 0; for (let i = 0; i < b.cols; i++) { edge = Math.min(edge, at(i, b.rows - 1)); for (let j = b.rows - 26; j < b.rows; j++) step = Math.max(step, Math.abs(at(i, j) - at(i, j - 1))); } return { edge, step }; })()`);
    assert.strictEqual(r.edge, 255); assert.ok(r.step < 20, `a step of ${r.step} in the last rows`);
  });
});
