// Is the low-loader's place to load the same as in another build? Every machine that goes on it, from its own place and from two sites, to two places:
//   node scripts/same-load.cjs <site> <other site> [prep='quarry'] ['1' for no LA] [real: on the real clock, one build after the other, of these kinds only (paver,dozer): the seconds he waits]
// Prints each place that differs and the seconds (of play) each search took; exit 1 when one differs. Both games stand still with the same things in them.
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), L = require('./all-jobs-list.cjs'), { PAGE } = require('./all-jobs.cjs');
const [SITE, OTHER, PREP = 'quarry', NOLA = '', REAL = ''] = process.argv.slice(2);
const run = async (b, site) => {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, page = await (await b.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, 7); await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' }); await page.evaluate(PAGE); await page.evaluate('window.__prepare = ' + L.prepare.toString() + '; 0');
  const out = await page.evaluate(async ({ prep, nola, real }) => {
    const C = window.__clock; window.alert = () => {}; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; vsSendHome = undefined;
    while (C.now < 15000) await C.go(50); window.__done = 0; const R = [];
    (async () => { await free(60); if (!nola) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); } await wait(3000); await __prepare(prep, wait, __put, {}); for (let n = -1, k = 0; k < 20;) { await wait(1000); if (worldObstacles.length === n) k++; else { n = worldObstacles.length; k = 0; } } state.isBusy = true; if (real) { C.base = C.real(); C.honest = true; }
      const ll = state.vehicles.find(v => v.kind === 'lowloader'), TO = [{ x: -150, z: -100 }, { x: 300, z: -160 }], FROM = [null, [-34, -6, 0], [100, -22, 1.2]];
      for (const v of state.vehicles.filter(q => DRV_TRACKED.has(q.kind) && (!real || real.split(',').includes(q.kind)))) { const home = { x: v.x, z: v.z, rotY: v.rotY };
        for (const f of FROM) { Object.assign(v, f ? { x: f[0], z: f[1], rotY: f[2] } : home); renderVehicles3D(); await wait(1500); for (const to of TO) { const t = C.now, r = await llLoadPlace(v, ll, to); R.push([v.kind + ' from ' + Math.round(v.x) + ',' + Math.round(v.z) + ' to ' + to.x + ',' + to.z, JSON.stringify(r, (k, q) => (typeof q === 'number' ? +q.toFixed(3) : q)), Math.round((C.now - t) / 100) / 10]); } }
        Object.assign(v, home); renderVehicles3D(); await wait(1500); }
      window.__done = 1; })().catch(e => { window.__done = 'failed ' + e.stack; });
    for (let i = 0; i < 120000 && !window.__done; i++) await C.go(1000 / (real ? 60 : 30)); if (window.__done !== 1) throw new Error(window.__done || 'no end: ' + JSON.stringify(R)); return { R, n: worldObstacles.length };
  }, { prep: PREP, nola: Boolean(NOLA), real: REAL });
  await page.context().close(); srv.close(); return out;
};
(async () => {
  const b = await chromium.launch(), [X, Y] = REAL ? [await run(b, SITE), await run(b, OTHER)] : await Promise.all([run(b, SITE), run(b, OTHER)]); let bad = 0; console.log(`obstacles ${X.n} and ${Y.n}`);
  X.R.forEach((q, i) => { const o = Y.R[i] || [], same = q[1] === o[1]; if (!same) bad++; console.log(`${same ? 'same  ' : 'DIFFER'} ${q[0]}: ${q[1]}${same ? '' : '\n   the other: ' + o[1]} (${q[2]} s, the other ${o[2]} s)`); });
  console.log(`${X.R.length} places, ${bad} differ`); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(3); });
