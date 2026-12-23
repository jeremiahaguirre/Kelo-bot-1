// Starts beside the red buoy and the way home from there: node .claude/handoffs/fix-small-bugs4/buoy-probe.cjs --site _site --cases '[[-17.1,26.1,3.14]]' (x, z, heading)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs');
const A = { site: '_site', seed: '1', trips: '4', cap: '400', boat: 'A rowboat', spots: '' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
(async () => {
  const srv = await serve(path.resolve(A.site)), base = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: 'block' })).newPage(), errs = [];
  page.on('console', m => { if (m.text().startsWith('CASE')) console.log(m.text().slice(0, 1000)); }); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 200)));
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
    vsMoversNear = function (x, z, r, out) { const n = out.length; mn.call(this, x, z, r, out); if (out.length > n) { const R = [...vsRecsOver(x - r, z - r, x + r, z + r, getIslandGroundHeight(x, z))].filter(q => (!vsStill(q) || vsDoorway(q)) && q.o !== keloGroup); R.forEach((q, i) => { if (out[n + i]) out[n + i].name = nm(q.o); }); } };
    const st = vsStopped; vsStopped = function (v, hit) { const h = window.__held, k = hit.name + (hit.at ? ' at ' + hit.at.map(q => q.toFixed(1)) : ''), t = (C.now - window.__t0) / 1000, e = h[k] = h[k] || { n: 0, first: +t.toFixed(1), at: [state.botPos.x, state.botPos.z, state.botRotY].map(q => +q.toFixed(2)) }; e.n++; e.last = +t.toFixed(1); return st.apply(this, arguments); };
  }, { boat: A.boat });
  const cases = JSON.parse(A.cases);
  const r = await page.evaluate(async ({ boat, cases }) => {
    const C = window.__clock, v = state.vehicles.find(q => q.name === boat), bs = boardingSpot(v), out = []; window.__held = {}; window.__t0 = C.now;
    for (let i = 0; i < 3000 && !keloIsFree(); i++) await C.go(1000 / 30);
    state.botPos = { x: bs.x, z: bs.z - 0.6 }; state.targetPos = { ...state.botPos }; keloSimSnap(); for (let i = 0; i < 60; i++) await C.go(1000 / 30);
    const wf = waitForArrival; let hit = false, res = null; waitForArrival = function (ms) { if (state.riding === v.id && ms === 60000 && !hit) { hit = true; return new Promise(() => {}); } return wf.apply(this, arguments); };
    goBoating('x', v).then(q => { res = q; }, e => { res = e.stack; });
    for (let i = 0; i < 6000 && !hit && res === null; i++) await C.go(1000 / 30); if (!hit) return 'never out: ' + res;
    for (const [x, z, h] of cases) { let sx = x, sz = z, st = C.now;
      const p = vehicleMeshes[v.id].position; state.botPos = { x, z }; state.botRotY = keloMotion.heading = h; keloMotion.speed = 0; keloGroup.position.x = x; keloGroup.position.z = z; p.x = x; p.z = z; vehicleMeshes[v.id].rotation.y = h - Math.PI / 2; Object.assign(boatSteer, { at: -1e9, back: null, p: null }); vsHeld.by = null; delete vsDeep[v.id];
      state.targetPos = { x: 2.2, z: 26.15 }; window.__held = {}; window.__t0 = C.now; const way = []; let n = 0;
      while (C.now - window.__t0 < 60000 && Math.hypot(state.botPos.x - 2.2, state.botPos.z - 26.15) > 3 && C.now - st < 25000) { if (Math.hypot(state.botPos.x - sx, state.botPos.z - sz) > 1.5) { sx = state.botPos.x; sz = state.botPos.z; st = C.now; } await C.go(1000 / 30); if (n++ % 60 === 0) way.push(state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1) + ',' + state.botRotY.toFixed(1)); }
      console.log('CASE ' + JSON.stringify([[x, z, +h.toFixed(1)].join(), +((C.now - window.__t0) / 1000).toFixed(0), window.__held, way.slice(0, 14).join(' ')])); out.push([[x, z, +h.toFixed(1)].join(), +((C.now - window.__t0) / 1000).toFixed(0), window.__held, window.__zero || 0, way.slice(0, 14).join(' ')]);
    }
    return out;
  }, { boat: A.boat, cases });

  console.log('page errors ' + errs.length + ' ' + errs.slice(0, 3)); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
