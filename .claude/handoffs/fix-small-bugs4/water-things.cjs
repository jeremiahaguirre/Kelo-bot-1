// What counts as solid on the water, and where it is: node .claude/handoffs/fix-small-bugs4/water-things.cjs --site _site [--level low]
const path = require('path'), { chromium } = require('playwright'), { serve } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs');
const A = { site: '_site', seed: '1', trips: '4', cap: '400', boat: 'A rowboat', spots: '' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
(async () => {
  const srv = await serve(path.resolve(A.site)), base = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: 'block' })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, +A.seed); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); }, A.level || 'balanced');   // (the buoy, the mist and the foam are not there at the level the checks play at, fast, the menu's Low)
  await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' });
  await page.evaluate(async ({ boat }) => {
    const C = window.__clock; window.alert = () => {}; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 200 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; ensureCalendar().epoch -= ((9 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 15000) await C.go(50);
    for (let i = 0; i < 3000 && !keloIsFree(); i++) await C.go(1000 / 30);
    if (!state.vehicles.some(v => v.name === boat)) { state.belongings.push({ name: boat, category: 'vehicle' }); registerVehicle(boat); }
    const kr = knowHowRule(boat); if (kr) state.knowHow[kr.key] = { at: Date.now() }; state.knowsLakeDanger = true; readyToOperate = () => true; renderVehicles3D(); for (let i = 0; i < 300; i++) await C.go(1000 / 30);
    // what a mover is: its own name, its kind, its place
    const nm = o => { const p = []; let q = o; while (q && p.length < 5) { p.push(q.name || q.type + (q.geometry ? ':' + q.geometry.type : '')); q = q.parent; } return p.join('<'); }, mn = vsMoversNear;
    vsMoversNear = function (x, z, r, out) { const n = out.length; mn.call(this, x, z, r, out); if (out.length > n) { const R = [...vsRecsOver(x - r, z - r, x + r, z + r, getIslandGroundHeight(x, z))].filter(q => (!vsStill(q) || vsDoorway(q)) && q.o !== keloGroup); R.forEach((q, i) => { if (out[n + i]) out[n + i].name = nm(q.o) + ' at ' + [(q.b[0] + q.b[3]) / 2, q.b[1], q.b[4], (q.b[2] + q.b[5]) / 2].map(v => v.toFixed(1)).join(','); }); } };
    const st = vsStopped; vsStopped = function (v, hit) { const h = window.__held, k = hit.name + (hit.at ? ' at ' + hit.at.map(q => q.toFixed(1)) : ''), t = (C.now - window.__t0) / 1000, e = h[k] = h[k] || { n: 0, first: +t.toFixed(1), at: [state.botPos.x, state.botPos.z, state.botRotY].map(q => +q.toFixed(2)) }; e.n++; e.last = +t.toFixed(1); return st.apply(this, arguments); };
  }, { boat: A.boat });
  console.log(await page.evaluate(() => { const nm = o => { const p = []; let q = o; while (q && p.length < 5) { p.push(q.name || q.type + (q.geometry ? ':' + q.geometry.type : '')); q = q.parent; } return p.join('<'); };
    const L = []; scene.traverse(o => { if (o.isMesh && Math.hypot(o.position.x + 14, o.position.z - 24) < 0.1) L.push(nm(o) + ' vis ' + o.visible + ' solid ' + solidThing(o) + ' rec ' + solid.recs.has(o)); });
    const near = new Map(); for (const S of solid.grid.values()) for (const r of S) { const b = r.b; if (b[3] > -28 && b[0] < 26 && b[5] > 12 && b[2] < 42 && b[4] > WATER_LEVEL + 0.05 && b[1] < 4 && b[3] - b[0] < 30) near.set(r, nm(r.o) + ' [' + [b[0], b[3], b[1], b[4], b[2], b[5]].map(v => v.toFixed(1)).join(' ') + '] still ' + vsStill(r)); }
    return [graphicsLevel, L.join('; '), getIslandGroundHeight(-14, 24), ...near.values()].join('\n'); }));
  console.log('page errors ' + errs.length + ' ' + errs.slice(0, 3)); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
