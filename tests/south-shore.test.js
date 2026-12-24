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
    runInCtx(ctx, src.match(/const iceBig = [\s\S]*?(?=if \(typeof keloEveryFrame)/)[0] + src.match(/function iceBigTexture\(\)[\s\S]*?\n    }\n/)[0] + src.match(/function\* iceBigSteps\([\s\S]*?\n    }\n/)[0] + src.match(/function iceRandom[^\n]*/)[0]);
    const r = q(`(() => { const tex = iceBigTexture(); iceBigReady(true); const t = tex.image, N = t.width, at = (i, j, c) => t.data[((j % N) * N + i % N) * 4 + c]; const out = []; for (let c = 0; c < 4; c++) { let seam = 0, inner = 0; for (let k = 0; k < N; k++) { seam = Math.max(seam, Math.abs(at(N - 1, k, c) - at(N, k, c)), Math.abs(at(k, N - 1, c) - at(k, N, c))); inner = Math.max(inner, Math.abs(at(100, k, c) - at(101, k, c)), Math.abs(at(k, 100, c) - at(k, 101, c))); } out.push([seam, inner]); } return out; })()`);
    for (const [seam, inner] of r) assert.ok(seam <= inner * 1.8 + 2, `a step of ${seam} at the seam, ${inner} inside`);
    assert.ok(!/repeat\.set/.test(src.slice(src.indexOf('// Lake ice'), src.indexOf('function buildIceSheet'))), 'no picture laid out in rows');
  });
  it('the lake counts as deep all along the edge of its depth map: no line on the water', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../js/realism.js'), 'utf8');
    runInCtx(ctx, `state.landFills = []; var seaDepthSig = '';` + src.match(/const SEA_DEPTH_BOX = [^\n]*/)[0] + `var seaDepthTexture = { image: { data: new Uint8Array(SEA_DEPTH_BOX.cols * SEA_DEPTH_BOX.rows * 4) } };` + src.match(/function bakeSeaDepth\(\)[\s\S]*?\n    }\n/)[0]);
    const r = q(`(() => { bakeSeaDepth(); const b = SEA_DEPTH_BOX, d = seaDepthTexture.image.data, at = (i, j) => d[(j * b.cols + i) * 4]; let edge = 255, step = 0; for (let i = 0; i < b.cols; i++) { edge = Math.min(edge, at(i, b.rows - 1)); for (let j = b.rows - 26; j < b.rows; j++) step = Math.max(step, Math.abs(at(i, j) - at(i, j - 1))); } return { edge, step }; })()`);
    assert.strictEqual(r.edge, 255); assert.ok(r.step < 20, `a step of ${r.step} in the last rows`);
  });
  it('everything inside the outline Jeremiah drew is gravel, down to the water; outside it grass and sand stay', () => {
    // (his second red line, 2026-12-23, about half a unit exact)
    const O = [[21.7, 2.2], [20.9, 6.6], [19.7, 12.7], [21.3, 18.3], [24.7, 21.9], [28, 24.5], [31.6, 26], [37.7, 27.6], [42.7, 28.5], [47.3, 29.4], [52.3, 30.5], [55, 30.7], [58, 30.6], [61.3, 30.1], [64.8, 28.7], [67.4, 25.4], [69.5, 21.1], [70.6, 16], [71.2, 10.9], [71.6, 5.8]];
    const r = q(`(() => { const O = ${JSON.stringify(O)}, bare = [], over = []; const inside = (x, z) => { let c = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) if ((O[i][1] > z) !== (O[j][1] > z) && x < (O[j][0] - O[i][0]) * (z - O[i][1]) / (O[j][1] - O[i][1]) + O[i][0]) c = !c; return c; };
      const far = (x, z) => Math.min(...O.map((a, i) => { const b = O[(i + 1) % O.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }));
      let n = 0; for (let x = 16; x < 78; x += 0.5) for (let z = 2.5; z < 34; z += 0.5) { if (getAnalyticalGroundHeight(x, z) < -0.18 || far(x, z) < 1.4) continue; const road = keloRoadAt(x, z); if (inside(x, z)) { n++; if (!road || (road.kind !== 'gravel' && road.id !== 'east_road')) bare.push([x, z]); } else if (road && road.area) over.push([x, z]); } return { n, bare: bare.slice(0, 5), over: over.slice(0, 5) }; })()`);
    assert.ok(r.n > 3800, `${r.n} points`); assert.deepStrictEqual(r.bare, [], 'not gravel'); assert.deepStrictEqual(r.over, [], 'gravel outside the line');
    const w = q(`(() => { let gap = 0; for (let x = 27; x < 62; x += 0.5) gap = Math.max(gap, shoreGroundEdge(x, siteShoreZ(x) - 0.1)); return gap; })()`);
    assert.ok(w < 0.3, `sand left before the water: ${w}`);
  });
  it('where the ground counts as the shore gravel it is drawn, and none of it comes up through the hangar slab', () => {
    const r = q(`(() => { const L = roadLayout(KELO_ROADS.find(r => r.area)), R = L.r, A = { minX: 23.4, maxX: 42.8, maxZ: 0 }, T = new Map(), key = (x, z) => Math.floor(x) * 1000 + Math.floor(z);
      for (let i = 0; i < L.n - 1; i++) for (let j = 0; j < L.m - 1; j++) { const p = i * L.m + j, Q = [p, p + 1, p + L.m + 1, p + L.m].map(k => [L.x[k], L.z[k]]), xs = Q.map(v => v[0]), zs = Q.map(v => v[1]);
        for (let a = Math.floor(Math.min(...xs)); a <= Math.floor(Math.max(...xs)); a++) for (let b = Math.floor(Math.min(...zs)); b <= Math.floor(Math.max(...zs)); b++) { const k = key(a, b); if (!T.has(k)) T.set(k, []); T.get(k).push([Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]); } }
      const drawn = (x, z) => (T.get(key(x, z)) || []).some(t => { const s = t.map((a, i) => { const b = t[(i + 1) % 3]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); }); return s.every(v => v >= -1e-5) || s.every(v => v <= 1e-5); });
      const holes = [], slab = []; for (let x = 19.013; x < 72; x += 0.25) for (let z = -7.483; z < 31.5; z += 0.25) { const d = drawn(x, z); if (!d && roadCovers(R, x, z, 0.06)) holes.push([x, z]); if (d && x > A.minX && x < A.maxX - 0.05 && z < A.maxZ - 0.05) slab.push([x, z]); }
      return { holes: holes.length, slab: slab.length, back: drawn(44, -6.8) }; })()`);
    assert.deepStrictEqual(r, { holes: 0, slab: 0, back: true });
  });
  // (north of z 2 it lies under the hangar's slab and the Workshop's plinth)
  it('the gravel lies on the ground without a gap and the turning circle and the launch stay free of parked trucks', () => {
    const r = q(`(() => { const L = roadLayout(KELO_ROADS.find(r => r.area)); let worst = 0, at = null; for (let i = 0; i < L.n - 1; i++) for (let j = 0; j < L.m - 1; j++) { const a = i * L.m + j, b = a + L.m + 1, x = (L.x[a] + L.x[b]) / 2, z = (L.z[a] + L.z[b]) / 2; const e = Math.abs((L.g[a] + L.g[b]) / 2 - getAnalyticalGroundHeight(x, z)); if (z > 2 && j >= SHORE_GROUND.notch.cols && e > worst) { worst = e; at = [x, z]; } } return { worst, at, ways: [[53.5, 20], [24, 15], [40, 18]].map(([x, z]) => onShoreWay(x, z)), free: onShoreWay(33, 11) }; })()`);
    assert.ok(r.worst < 0.05, `off the ground inside a cell: ${JSON.stringify(r)}`); assert.deepStrictEqual(r.ways, [true, true, true]); assert.strictEqual(r.free, false);
  });
});
