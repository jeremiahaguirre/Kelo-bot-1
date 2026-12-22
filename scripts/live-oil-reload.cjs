// Live check, a garage job gone on with after the page is loaded again (js/oilchange.js, js/garage.js, js/machines.js wsCollectCycle).
// One run of the job is saved as it comes to each stage; then every save is loaded in a page of its own and he does the rest: the job booked
// once in all, each supply taken once in all, nothing left in his hands or on them, the vehicle with its new state and home again.
//   node scripts/live-oil-reload.cjs [site]     SERVICE=oil|hydraulics|brakes.. NAME='A pickup truck' STAGES='Old oil draining,The old filter off' TOGETHER=3 MAX_S=600 SAVES=<file>
// Setup (said in every report): free will paused but for what he goes back for, July, supplies said to be had, the vehicle on its lift from the start,
// job minutes / 8 (CYCLE=60: the long steps / 60), nothing drawn, its own clock (scripts/live-clock.cjs).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./perf-lib.cjs'), liveClock = require('./live-clock.cjs');
const E = process.env, SERVICE = E.SERVICE || 'oil', NAME = E.NAME || 'A pickup truck', MAX = +(E.MAX_S || 600) * 1000, t0 = Date.now(), late = () => Date.now() - t0 > MAX;
const STAGES = (E.STAGES || 'Old oil draining,New washer. drain plug,The old filter off,Opening the hood,Refilling,Dipstick,Peeling the gloves,Reversing the').split(',');
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || path.join(__dirname, '..', '_site'))), b = await chromium.launch(); let bad = 0;
  const open = async (store, errs) => { const p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(liveClock);
    await p.addInitScript(c => localStorage.setItem('__cycle', c), E.CYCLE || '1');
    await p.addInitScript(st => { if (st && !localStorage.getItem('__in')) { for (const k in st) localStorage.setItem(k, st[k]); localStorage.setItem('__in', '1'); } const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {};
      window.__use = {}; window.__jump = [];
      document.addEventListener('DOMContentLoaded', () => { decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; const q = doWhenFree; doWhenFree = (f, o = {}) => /^ws-(collect|go-on)/.test(o.key || '') ? q(f, o) : false; freeQueue.length = 0;
        missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => []; const J = jobMinutesMs; jobMinutesMs = m => J(m) / 8; { const H = wsWorldHourMs, by = +localStorage.getItem('__cycle') || 1; wsWorldHourMs = () => H() / by; }
        // (what is really used up is counted, one of each being there: a stop done again gives back what it had used, js/machines.js wsPaidTake)
        let at = null; const U = useWorkshopSupply, O = supplyOwned, C = isConsumableItem, X = useUpItem;
        useWorkshopSupply = (k, n = 1, ...a) => { const was = at; at = k; try { return U(k, n, ...a); } finally { at = was; } };
        supplyOwned = k => (at === k ? O(k) || 'Test supply ' + k : O(k)); isConsumableItem = n => /^Test supply/.test(n) || C(n);
        useUpItem = (n, m = 1, ...a) => { if (at) __use[at] = (__use[at] || 0) + m; return /^Test supply/.test(n) ? { used: m, left: 1 } : X(n, m, ...a); };
        let last = null; const step = () => { requestAnimationFrame(step); if (typeof keloGroup === 'undefined' || !keloGroup || !window.__warp) return; const k = keloGroup.position, n = oilKit && oilKit.pan, now = [k.x, k.y, k.z, n ? n.x : 0, n ? n.z : 0, Boolean(n), state.riding || '']; if (last && last[6] === now[6]) { const d = Math.hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]), e = now[5] && last[5] ? Math.hypot(now[3] - last[3], now[4] - last[4]) : 0; if (!now[6] && d > 0.35) __jump.push(['kelo', +d.toFixed(2), state.moodTitle]); if (e > 0.25) __jump.push(['pan', +e.toFixed(2), state.moodTitle]); } last = now; }; step(); }); }, store);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load', timeout: 120000 }); await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 10, null, { timeout: 120000 }); return p; };
  let saves = E.SAVES && fs.existsSync(E.SAVES) ? JSON.parse(fs.readFileSync(E.SAVES)) : null;
  if (!saves) {
    saves = []; const errs = [], a = await open(null, errs);
    await a.evaluate(async ([name, service]) => { const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay(); state.isBusy = state.isPracticing = state.isBuilding = false;
      state.belongings.push({ name, category: 'vehicle' }); const v = registerVehicle(name); v.charge = v.fuel = 90; vehicleService(v); maintService(v); if (service in v.service) v.service[service] = 72; if (service in v.maint) v.maint[service] = 72; if (service === 'oil') v.maint.oilLevel = 0.6;
      renderVehicles3D(); await new Promise(r => setTimeout(r, 3000)); const lift = garageLiftFor(v, service), q = hallLiftSpot(lift), at = hallToWorld(q.x, q.z); Object.assign(v, { x: at.x, z: at.z, rotY: Math.PI / 2, hallStay: { x: 104, z: -80, rotY: Math.PI / 2 } }); renderVehicles3D(); buildGarageHall3D(); await oilKitBuild();
      const o = { x: GARAGE_HALL.x + 12, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 2.5 }; state.botPos = { ...o }; state.targetPos = { ...o }; window.__v = v.id; window.__warp = true; window.__run = 1; runMachineJob('garage', { vehicle: v, service, supplied: true }).then(r => { __run = JSON.stringify(r) || 'end'; }); }, [NAME, SERVICE]);
    let last = ''; const want = STAGES.slice();
    while (want.length && !late()) {
      const r = await a.evaluate(want => { const t = state.moodTitle, i = want.findIndex(w => new RegExp(w).test(t)); if (i < 0) return { t, run: __run }; savePersistentBrainStateNow(); const v = state.vehicles.find(q => q.id === __v), c = workshopState().cycles; return { t, i, use: { ...__use }, cyc: c.map(q => [q.title, Math.round(q.doneMs), q.durMs]).concat(workshopState().going ? [['going at stop ' + workshopState().going.at]] : []), done: v.oilDone || v.hydDone || v.hallWork, store: { ...localStorage } }; }, want);
      if (r.t !== last) { console.log(Math.round((Date.now() - t0) / 1000) + 's', r.t); last = r.t; }
      if (r.i >= 0) { console.log('   saved', want[r.i], JSON.stringify([r.cyc, r.done])); saves.push({ stage: want[r.i], ...r }); want.splice(r.i, 1); }
      if (r.run !== undefined && r.run !== 1) break; await a.waitForTimeout(25);
    }
    console.log('first page errors', errs.length, errs[0] || '', '| jumps', JSON.stringify(await a.evaluate(() => __jump.slice(0, 8)))); if (want.length) { console.log('never came to', want); bad++; } await a.close(); if (E.SAVES) fs.writeFileSync(E.SAVES, JSON.stringify(saves));
  }
  const todo = saves.filter(s => !E.ONLY || new RegExp(E.ONLY).test(s.stage));
  const one = async s => {
    const errs = [], warns = [], p = await open(s.store, errs); p.on('console', m => { if (m.type() === 'warning' && /garage|hall|walk|oil|way|glove/i.test(m.text())) warns.push(m.text().slice(0, 200)); });
    const log0 = await p.evaluate(() => { window.__warp = true; return workshopState().log.length; }); let r = null, last = ''; const steps = [], ts = Date.now();
    for (;;) {
      r = await p.evaluate(([name, use]) => { const v = state.vehicles.find(q => q.name === name), w = workshopState(), sum = { ...use }; for (const k in __use) sum[k] = (sum[k] || 0) + __use[k]; return { step: state.moodTitle.replace(/ · .*/, ''), cyc: w.cycles.length + (w.going ? 1 : 0), stay: Boolean(v.hallStay), log: w.log.length, diary: state.diaryEntries.filter(d => /garage hall/.test(d.location || '')).length, use: sum, wear: { ...v.service, ...v.maint }, left: [v.oilDone || v.hydDone, v.hallDone, v.hallWork], at: [Math.round(v.x), Math.round(v.z)], carry: Boolean(carriedObject), gloves: nitrileWorn(), jump: __jump.slice(0, 6), pan: oilKit && [+oilKit.pan.x.toFixed(1), +oilKit.pan.z.toFixed(1), oilKit.pan.level, oilKit.filterNew.visible, oilKit.filterOld.visible], busy: Boolean(workshopJobRunning) }; }, [NAME, s.use]);
      if (r.step !== last) { steps.push(r.step); last = r.step; } if (!r.cyc && !r.busy && steps.length > 1) break; if (late()) break; await p.waitForTimeout(100);
    }
    const twice = Object.entries(r.use).filter(([k, n]) => k !== 'wheelWeights' && n > 1 && !(k === 'airToolOil')).map(q => q.join(' ')), w = SERVICE in r.wear ? r.wear[SERVICE] : 0;
    const ok = !r.cyc && r.log === log0 + 1 && r.diary === 1 && !r.carry && !r.gloves && !twice.length && w === 0 && !errs.length && !r.stay && !r.jump.length && (SERVICE !== 'oil' || r.wear.oilLevel === 1) && !r.left[0] && !r.left[1]; if (!ok) bad++;
    console.log(`\n${ok ? 'OK ' : 'BAD'} ${s.stage} | ${Math.round((Date.now() - ts) / 1000)}s | booked ${r.log - log0}, diary ${r.diary} | supplies ${JSON.stringify(r.use)} | wear ${w}, oil ${r.wear.oilLevel} | hands ${r.carry ? 'FULL' : 'empty'}, gloves ${r.gloves ? 'ON' : 'off'} | at ${r.at}, in the hall ${r.stay} | left ${JSON.stringify(r.left)} | pan ${JSON.stringify(r.pan)} | jumps ${JSON.stringify(r.jump)} | page errors ${errs.length} ${errs[0] || ''} | warnings ${warns.slice(0, 3).join(' || ')}\n   ${steps.join(' > ')}`);
    await p.close();
  };
  await Promise.all(Array.from({ length: Math.min(+(E.TOGETHER || 3), todo.length) }, async () => { while (todo.length) await one(todo.shift()); }));
  await b.close(); srv.close(); console.log(`\n${bad ? 'FAILED ' + bad : 'all fine'}, ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
