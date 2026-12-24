// Rowboat trips one after another on the check's own clock, and what held the boat, by name and place:
//   node .claude/handoffs/fix-small-bugs4/boat-trips.cjs --site _site --seed 1 [--trips 4] [--boat "A rowboat"] [--spots "-19,27;-19,30"] (the last spots before home)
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
    vsMoversNear = function (x, z, r, out) { const n = out.length; mn.call(this, x, z, r, out); if (out.length > n) { const R = [...vsRecsOver(x - r, z - r, x + r, z + r, getIslandGroundHeight(x, z))].filter(q => (!vsStill(q) || vsDoorway(q)) && q.o !== keloGroup); R.forEach((q, i) => { if (out[n + i]) out[n + i].name = nm(q.o); }); } };
    const st = vsStopped; vsStopped = function (v, hit) { const h = window.__held, k = hit.name + (hit.at ? ' at ' + hit.at.map(q => q.toFixed(1)) : ''), t = (C.now - window.__t0) / 1000, e = h[k] = h[k] || { n: 0, first: +t.toFixed(1), at: [state.botPos.x, state.botPos.z, state.botRotY].map(q => +q.toFixed(2)) }; e.n++; e.last = +t.toFixed(1); return st.apply(this, arguments); };
  }, { boat: A.boat });
  for (let k = 0; k < +A.trips; k++) {
    const r = await page.evaluate(async ({ boat, cap, spots }) => {
      const C = window.__clock, v = state.vehicles.find(q => q.name === boat), b = boardingSpot(v); window.__held = {}; window.__t0 = C.now;
      state.botPos = { x: b.x, z: b.z - 0.6 }; state.targetPos = { ...state.botPos }; keloSimSnap(); state.energy = 100; for (let i = 0; i < 60; i++) await C.go(1000 / 30);
      const wf = waitForArrival; let pick = spots.slice(); if (spots.length) waitForArrival = function (ms) { if (state.riding === v.id && pick.length) { const g = pick.shift(); state.targetPos = { x: g[0], z: g[1] }; } return wf.apply(this, arguments); };
      const f0 = [v.x, v.z, boatOnLand(v), lakeFrozen(), keloIsFree(), state.isBusy, state.isBuilding, state.isPracticing, state.isSleeping, worldNow().dayOfYear, state.speechBubble.slice(0, 80)];
      for (let i = 0; i < 3000 && !keloIsFree(); i++) await C.go(1000 / 30);
      let res = null, still = 0, last = null; const stood = [], way = []; goBoating('x', v).then(q => { res = String(q); }, e => { res = 'ERR ' + e.stack; });
      const t0 = C.now; let n = 0; while (res === null && C.now - t0 < cap * 1000) { await C.go(1000 / 30); const p = vehicleMeshes[v.id].position; if (++n % 90 === 0) way.push(p.x.toFixed(1) + ',' + p.z.toFixed(1)); if (last && state.riding && Math.hypot(p.x - last.x, p.z - last.z) < 0.003) still++; else { if (still > 90) stood.push([+((C.now - t0) / 1000 - still / 30).toFixed(0), +(still / 30).toFixed(0), +p.x.toFixed(1), +p.z.toFixed(1)]); still = 0; } last = { x: p.x, z: p.z }; }
      if (spots.length) waitForArrival = wf; const s = Math.round((C.now - t0) / 1000), out = { res: res || 'STILL OUT', s, held: window.__held, stood, way: way.join(' '), f0, said: String(state.speechBubble).slice(0, 90), at: [state.botPos.x, state.botPos.z].map(q => +q.toFixed(1)) };
      if (!res) out.held.now = still; return out;
    }, { boat: A.boat, cap: +A.cap, spots: A.spots ? A.spots.split(';').map(s => s.split(',').map(Number)) : [] });
    console.log(`seed ${A.seed} trip ${k + 1}: ` + JSON.stringify(r)); if (r.res === 'STILL OUT') break;
  }
  console.log('page errors ' + errs.length + ' ' + errs.slice(0, 3)); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
