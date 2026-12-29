// The same ways as before? His ways on foot between some hundred pairs of places (town, valley, off the grid, farm, shut-in ends), asked at once and
// asked over frames (js/scene.js pathSoon), on this build, and beside another build:
//   node scripts/same-ways.cjs <site> [other site] [pairs=240] [prep=''|farm]
// Prints how many differ (0 wanted), the times, and the longest slice of a frame; exit 1 when one differs. Also the grass patch at 12 places, tuft for tuft.
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./clock-honest.cjs'), L = require('./all-jobs-list.cjs'), { PAGE } = require('./all-jobs.cjs');
const [SITE, OTHER, N = '240', PREP = ''] = process.argv.slice(2);
const run = async (b, site) => {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, page = await (await b.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, 7); await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' }); await page.evaluate(PAGE); await page.evaluate('window.__prepare = ' + L.prepare.toString() + '; 0');
  const out = await page.evaluate(async ({ N, prep }) => {
    const C = window.__clock, real = C.real; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    while (C.now < 15000) await C.go(50); window.__done = 0; (async () => { await free(60); await ensureLaLoaded(); laSetUnlocked(true, 'test'); await wait(3000); if (prep) await __prepare(prep, wait, __put, {}); for (let n = -1, k = 0; k < 20;) { await wait(1000); if (worldObstacles.length === n) k++; else { n = worldObstacles.length; k = 0; } } window.__done = 1; })().catch(e => { window.__done = 'prepare ' + e.stack; });
    for (let i = 0; i < 9000 && !window.__done; i++) await C.go(1000 / 30); if (window.__done !== 1) throw new Error(window.__done);
    let s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const boxes = prep === 'farm' ? [[290, 420, -170, 20], [290, 420, -170, 20], [60, 300, -120, 0]] : [[-40, 60, -45, 8], [-40, 60, -45, 8], [-60, 130, -170, 40], [60, 260, -260, 20], [-60, 420, -300, 20]], P = () => { const q = boxes[Math.floor(rnd() * boxes.length)]; return { x: q[0] + rnd() * (q[1] - q[0]), z: q[2] + rnd() * (q[3] - q[2]) }; };
    const f = w => w.map(q => q.x.toFixed(4) + ',' + q.z.toFixed(4)).join(' '), R = [], T = { once: 0, onceMax: 0, slice: 0, frames: 0, most: 0, differ: 0 }, slow = typeof pathSoon === 'function', W = {};
    if (slow) for (const k of ['segmentClear', 'pathGridEdge', 'pointBlocked', 'pathNearestReached', 'pathBlockedGrid', 'meadowFenceWay', 'pathPassRoute', 'pathLoadRoom', 'farmGridPath', 'farmPathBlocked', 'obstacleSignature', 'quarryFootWay', 'railBridgeWay', 'pathOffGridLeg', 'pathSnowLook', 'pathRoadCells']) { const g = window[k]; if (!g) continue; const w = function (...a) { const t = real(); try { return g.apply(this, a); } finally { W[k] = +((W[k] || 0) + real() - t).toFixed(1); } }; window[k] = w; }
    // (what is drawn round him goes with where he stands: the list of obstacles as it is now, for all of them)
    for (let i = 0; i < N; i++) { const a = P(), b = P(); pathNos = []; pathLegsKept = []; let t = real(); const w = findPath(a, b), part = currentPathPartial; t = real() - t; T.once += t; T.onceMax = Math.max(T.onceMax, t); const one = f(w) + '|' + part; R.push([f([a]), f([b]), one]);
      if (slow) { pathNos = []; pathLegsKept = []; C.honest = true; C.base = real(); let got = null, n = 0; const at = { ...a }; while (!got && n < 2000) { const t1 = real(); got = pathSoon('check ' + i, () => findPath(at, b)); { const d = real() - t1; if (d > T.slice) { T.slice = d; T.what = JSON.stringify(W); } for (const k in W) W[k] = 0; } n++; if (!got) { const t2 = real(); while (real() - t2 < 4.2); } } C.honest = false; T.frames += n; T.most = Math.max(T.most, n); if (f(got.r) + '|' + got.partial !== one) { T.differ++; if (T.differ < 4) console.log('differs', i); } } }
    // the grass
    const G = []; for (let i = 0; i < 12; i++) { const c = P(); const y = getAnalyticalGroundHeight(c.x, c.z); camera.position.set(c.x, y + 6, c.z + 8); controls.target.set(c.x, y + 1, c.z); grassState.x = 1e9; if (typeof scatGrassJob !== 'undefined') Object.assign(scatGrassJob, { steps: null, x: 1e9, z: 1e9 }); graphics().grassRadius = 40; const t = real(); updateGrassTufts(); const ms = real() - t;
      const h = (m, k) => { let q = 7; const A = m.instanceMatrix.array, B = m.instanceColor.array; for (let j = 0; j < m.count * 16; j++) q = (q * 31 + Math.round(A[j] * 1e4)) | 0; for (let j = 0; j < m.count * 3; j++) q = (q * 31 + Math.round(B[j] * 1e4)) | 0; return q; }; G.push([grassTufts.count, h(grassTufts), scatFlowers.count, h(scatFlowers), Math.round(ms)]); }
    return { R, T, G, n: worldObstacles.length };
  }, { N: +N, prep: PREP });
  await page.context().close(); srv.close(); return out;
};
(async () => {
  const b = await chromium.launch(), A = await run(b, SITE), T = A.T; let bad = T.differ; console.log(`${N} ways, ${A.n} obstacles: at once mean ${(T.once / N).toFixed(1)} ms, longest ${T.onceMax.toFixed(0)}; over frames: longest slice ${T.slice.toFixed(1)} ms, ${(T.frames / N).toFixed(1)} frames a way, most ${T.most}; differ ${T.differ}\n  in the longest slice: ${T.what}`);
  if (OTHER) { const B = await run(b, OTHER), d = A.R.map((q, i) => [q, B.R[i]]).filter(([p, q]) => p[2] !== q[2]); bad += d.length; console.log(`the other build (${B.n} obstacles): mean ${(B.T.once / N).toFixed(1)} ms, longest ${B.T.onceMax.toFixed(0)}; ways that differ from it: ${d.length}`); d.slice(0, 4).forEach(([p, q]) => console.log(' ', p[0], '->', p[1], '\n   ', p[2].slice(0, 200), '\n   ', q[2].slice(0, 200)));
    const g = A.G.filter((q, i) => q.slice(0, 4).join() !== B.G[i].slice(0, 4).join()).length; bad += g; console.log(`grass at 12 places: ${g} differ; tufts ${A.G.map(q => q[0]).join(' ')}; ms at once ${A.G.map(q => q[4]).join(' ')}, the other ${B.G.map(q => q[4]).join(' ')}`); }
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(3); });
