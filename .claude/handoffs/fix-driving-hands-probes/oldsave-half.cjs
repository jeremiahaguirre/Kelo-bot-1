// A save from an older build with a pour (or a tow) half done, loaded in a newer one: node oldsave-half.cjs <old _site> <new _site> <pour|tow> [seconds in the new build]
const { chromium } = require('playwright'), path = require('path'), { serve } = require(path.join(__dirname, '../../../scripts/perf-lib.cjs'));
(async () => {
  const a = await serve(path.resolve(process.argv[2])), b = await serve(path.resolve(process.argv[3])), KIND = process.argv[4], SECS = +(process.argv[5] || 60);
  const br = await chromium.launch();
  const open = async (srv, ls) => {
    const c = await br.newContext({ viewport: { width: 320, height: 240 } }), p = await c.newPage(), e = []; p.setDefaultTimeout(0); p.on('pageerror', x => e.push(x.message));
    const cdp = await c.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const u = 'http://127.0.0.1:' + srv.address().port; await p.route('**/*', r => r.request().url().startsWith(u) ? r.continue() : r.fulfill({ status: 404, body: '' }));
    if (ls) await p.addInitScript(o => { if (!sessionStorage.__in) { sessionStorage.__in = 1; for (const k in o) localStorage.setItem(k, o[k]); } }, ls);
    await p.addInitScript(() => { window.alert = () => {}; });
    await p.goto(u + '/index.html'); await p.waitForFunction(() => typeof state !== 'undefined' && typeof vehicleMeshes !== 'undefined' && state.vehicles && keloGroup, null, { timeout: 90000 }); await p.waitForTimeout(6000);
    await p.evaluate(() => { renderer.render = () => {}; });
    return { c, p, e };
  };
  const V = `state.vehicles.map(v => v.name.slice(0, 22) + ' ' + [v.x, v.z].map(n => (+n).toFixed(1)).join() + (v.broken ? ' BROKEN' : '') + (v.load || v.concrete || v.drum ? ' loaded' : '')).join(' | ') + ' || pours ' + JSON.stringify((state.concretePours || []).map(p => p.stage)) + ' riding ' + state.riding + ' wallet ' + (state.wallet && state.wallet.balance !== undefined ? state.wallet.balance : JSON.stringify(state.wallet)) + ' diary ' + state.diaryEntries.length + ' at ' + [state.botPos.x, state.botPos.z].map(n => n.toFixed(1)).join()`;
  const o = await open(a);
  const saved = await o.p.evaluate(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms)), REG = n => { if (!state.vehicles.some(v => v.name === n)) { state.toolInventory.push(n); registerVehicle(n); } const v = state.vehicles.find(v => v.name === n), r = knowHowRule(n); if (r) (state.knowHow = state.knowHow || {})[r.key] = { at: 1 }; v.fuel = 100; return v; };
    decideNextAction = async () => {}; for (let i = 0; i < 1200 && !(keloIsFree() && !vehDriveRunning && !state.riding); i++) await sleep(50); state.isPracticing = true; scheduleReturnHome = () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; inSnow = () => false; doWhenFree = () => false; readyToOperate = () => true; state.placesNoticed = { workshop: 1, plant: 1 };
    let stage = '';
    if ('${KIND}' === 'pour') {
      const v = REG('A concrete mixer truck'); await sleep(2500); plantReadyForService = async () => true; plantPreflight = () => true; groundworkReady = () => true; ensureAggregatePlantState();
      Object.assign(state.batchPlant.stock, { cement: 50, sand: 50, stone: 50, water: 8000, admix: 100 }); state.batchPlant.stage = 'done'; jobMinutesMs = m => m * 100;
      Object.assign(v, { x: 118, z: -16, rotY: Math.PI }); renderVehicles3D(); await sleep(400); state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos };
      state.isPracticing = false; pourConcrete('path', ...CONCRETE_PATH_SEEDS[0]).catch(e => console.warn(e));
      let was = false; for (let i = 0; i < 2400; i++) { await sleep(100); const L = state.concretePours[0]; stage = (L ? L.stage : '-') + ' / ' + state.moodTitle; if (state.riding === v.id && v.x < 100) { was = true; break; } }
      stage += was ? ' (on the road)' : ' (never on the road)';
    } else {
      const t = REG('A heavy wrecker tow truck'), v = REG('A pickup truck with a tow hitch'); await sleep(2500);
      Object.assign(v, { x: 63.5, z: -44, rotY: 1.776, broken: { at: Date.now(), why: 'test', part: 'battery', x: 63.5, z: -44 } }); renderVehicles3D(); await sleep(500); state.botPos = { ...boardingSpot(t) }; state.targetPos = { ...state.botPos };
      missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => [];
      state.isPracticing = false; state.isBusy = true; maintTowIn(v, 'battery').then(r => { window.__jr = r; }).catch(e => { window.__jr = String(e); });
      let was = false; for (let i = 0; i < 2400; i++) { await sleep(100); stage = state.moodTitle; if (window.__jr !== undefined) break; if (typeof maintTow !== 'undefined' && maintTow && Math.hypot(v.x - 63.5, v.z + 44) > 6 || maintTow && Math.hypot(vehicleMeshes[v.id].position.x - 63.5, vehicleMeshes[v.id].position.z + 44) > 6) { was = true; break; } }
      stage += was ? ' (under tow)' : ' (never towed, job: ' + JSON.stringify(window.__jr) + ')';
    }
    (typeof savePersistentBrainStateNow === 'function' ? savePersistentBrainStateNow : savePersistentBrainState)(); await sleep(1200);
    const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
    return { ls, stage, v: ${V} };
  })()`);
  await o.c.close(); console.log('OLD', KIND, saved.stage, '\n ', saved.v.slice(0, 900), 'errors', o.e.length);
  const n = await open(b, saved.ls);
  const v0 = await n.p.evaluate(V);
  const r = await n.p.evaluate(`(async () => { const seen = [], J = []; let L = null; keloFrameHooks.push({ fn: () => { const p = keloGroup.position, t = performance.now(); if (L) { const d = Math.hypot(p.x - L.x, p.z - L.z); if (d > 0.45 && d / (t - L.t) * 1000 > 26) J.push([+d.toFixed(2), Math.round(t - L.t)]); } L = { x: p.x, z: p.z, t }; } });
    for (let i = 0; i < ${SECS} * 4; i++) { await new Promise(r => setTimeout(r, 250)); if (seen[seen.length - 1] !== state.moodTitle) seen.push(state.moodTitle); } return { seen: seen.map(s => String(s).slice(0, 60)), jumps: J.length, J: J.slice(0, 4), v: ${V} }; })()`);
  console.log('NEW', v0.slice(0, 900)); console.log('AFTER', SECS + ' s', r.v.slice(0, 900), '\n  did', JSON.stringify(r.seen), 'jumps', r.jumps, JSON.stringify(r.J), 'errors', n.e.length, n.e.slice(0, 2)); await br.close(); process.exit(0);
})();
