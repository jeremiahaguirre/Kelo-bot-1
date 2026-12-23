// Live check, a machine job gone on with after the page is loaded again, from every stop before (and after) its long step (BUG-249, js/machines.js wsGoOn).
// One run of the job is saved a moment into each of its stops; every save is then loaded in a page of its own and he does the rest: booked once in
// all, each supply used once in all, no page error (hands: what he carries at the end, a finished piece on its way home), how far he was moved in a frame.
//   node scripts/live-job-reload.cjs <machine key> [site]     MAKE='a side table' CUT=1.2 (s into the stop) ONLY=2,3 TOGETHER=2 MAX_S=500 NEW=<site>: the saves are loaded on this other build
// Setup (said in every report): free will paused, supplies said to be had and in the Workshop, the long steps / 100, the woodshop's filling work / 60, nothing drawn, its own clock.
const { chromium } = require('playwright'), path = require('path'), { serve } = require('./perf-lib.cjs'), liveClock = require('./live-clock.cjs');
const E = process.env, KEY = process.argv[2] || 'woodshop', MAX = +(E.MAX_S || 500) * 1000, t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 1000), late = () => Date.now() - t0 > MAX;
(async () => {
  const srv1 = await serve(path.resolve(process.argv[3] || path.join(__dirname, '..', '_site'))), srv2 = E.NEW ? await serve(path.resolve(E.NEW)) : srv1, b = await chromium.launch(); let bad = 0;
  const open = async (store, errs, warns) => { const srv = store ? srv2 : srv1;
    const p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'warning' && !/WebGL|GPU|THREE/.test(m.text())) warns.push(m.text().slice(0, 140)); });
    await p.addInitScript(liveClock);
    await p.addInitScript(st => { if (st && !localStorage.getItem('__in')) { for (const k in st) localStorage.setItem(k, st[k]); localStorage.setItem('__in', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {};
      Object.assign(window, { __use: {}, __jump: [] });
      document.addEventListener('DOMContentLoaded', () => { decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false;
        const q = doWhenFree; doWhenFree = (f, o = {}) => /^ws-(collect|go-on)/.test(o.key || '') ? q(f, o) : false; freeQueue.length = 0;
        if (typeof woodFillSpeed !== 'undefined') woodFillSpeed = 60; const H = wsWorldHourMs; wsWorldHourMs = () => H() / 100; machineReady = () => true; machineKnown = () => true; wsFetchSupplies = async () => ({ ok: true, fetched: [] }); wsLiftHeavySupplies = async () => ({ ok: true, light: [] }); wsBringHeavyDown = async () => true;
        let at = null; const U = useWorkshopSupply, O = supplyOwned, C = isConsumableItem, X = useUpItem;
        useWorkshopSupply = (k, n = 1, ...a) => { const was = at; at = k; try { return U(k, n, ...a); } finally { at = was; } };
        window.__spool = { grams: 1000, color: 'orange', material: 'PETG' }; loadSpool = () => __spool; refreshPrinterSpool = () => {}; Object.defineProperty(__use, 'filament', { enumerable: true, get: () => +((1000 - __spool.grams) / 40).toFixed(2), set() {} });   // (a spool of his; counted in prints of 40 g)
        supplyOwned = k => (at === k ? O(k) || 'Test supply ' + k : O(k)); isConsumableItem = n => /^Test supply/.test(n) || C(n);
        useUpItem = (n, m = 1, ...a) => { if (at) __use[at] = (__use[at] || 0) + m; return /^Test supply/.test(n) ? { used: m, left: 1 } : X(n, m, ...a); };
        let last = null; const step = () => { requestAnimationFrame(step); if (typeof keloGroup === 'undefined' || !keloGroup || !window.__warp) return; const k = keloGroup.position, now = [k.x, k.y, k.z]; if (last) { const d = Math.hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]); if (d > 0.35) __jump.push([+d.toFixed(2), state.moodTitle.slice(0, 40)]); } last = now; }; step(); }); }, store);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load', timeout: 120000 }); await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 10, null, { timeout: 120000 }); return p;
  };
  const errs = [], warns = [], a = await open(null, errs, warns);
  await a.evaluate(async ([key, make, cut]) => { state.isBusy = state.isPracticing = state.isBuilding = false; buildWorkshop3D(); await new Promise(r => setTimeout(r, 3000));
    const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; Object.assign(window, { __saves: [], __run: 1 }); const seen = new Set();
    setInterval(() => { const w = workshopState(), L = w.going || w.cycles.find(c => c.key === key && !c.alone); if (!L || !(L.at >= 0) || seen.has(L.at) || !wsCycleRun || !(wsCycleRun.slot === String(L.at))) return; const i = L.at; seen.add(i);
      setTimeout(() => { if (__run !== 1 || w.cycles.some(c => c.alone)) return; savePersistentBrainStateNow(); __saves.push({ i, use: { ...__use }, step: state.moodTitle, by: w.going ? 'job' : 'long step', store: { ...localStorage } }); }, cut * 1000); }, 50);
    setTimeout(() => { __warp = true; }, 500); runMachineJob(key, make ? { make } : {}).then(r => { __run = JSON.stringify(r) || 'end'; }, e => { __run = 'error ' + e.message; }); }, [KEY, E.MAKE || '', +(E.CUT || 1.2)]);
  let run = 1; while (run === 1 && !late()) { await a.waitForTimeout(250); run = await a.evaluate(() => __run); }
  // (left running by itself: a save while it waits for him)
  await a.evaluate(() => { const w = workshopState(), c = w.cycles.find(q => q.alone); if (c) { savePersistentBrainStateNow(); __saves.push({ i: 'waiting', use: { ...__use }, step: state.moodTitle, by: 'alone', store: { ...localStorage } }); } });
  const saves = await a.evaluate(() => __saves), whole = await a.evaluate(() => ({ ...__use }));
  console.log(`${KEY}: first run ${run === 1 ? 'still at ' + await a.evaluate(() => state.moodTitle) : run} at ${sec()} s, ${saves.length} saves: ${saves.map(s => s.i + ' ' + s.step + ' (' + s.by + ')').join(' | ')}; used ${JSON.stringify(whole)}; page errors ${errs.length} ${errs[0] || ''}; jumps ${JSON.stringify(await a.evaluate(() => __jump.slice(1, 5)))}`);
  await a.close(); if (run === 1 || !saves.length) bad++;
  const todo = saves.filter(s => !E.ONLY || E.ONLY.split(',').includes(String(s.i)));
  const one = async s => {
    const errs = [], warns = [], p = await open(s.store, errs, warns), log0 = await p.evaluate(() => { __warp = true; return workshopState().log.length; }), ts = Date.now(), steps = []; let r = null;
    for (;;) {
      r = await p.evaluate(use => { const w = workshopState(), sum = { ...use }; for (const k in __use) sum[k] = (sum[k] || 0) + __use[k]; if (!state.isPracticing) w.cycles.forEach(c => { if (c.alone) c.startAt -= c.durMs; });   /* (its time passes) */
        return { step: state.moodTitle.replace(/ · .*/, ''), open: w.cycles.length + (w.going ? 1 : 0), busy: state.isPracticing, log: w.log.length, ok: w.log[0] && w.log[0].ok, use: sum, carry: Boolean(carriedObject), jump: __jump.slice(0, 5) }; }, s.use);
      if (r.step !== steps[steps.length - 1]) steps.push(r.step); if (!r.open && !r.busy) break; if (late()) break; await p.waitForTimeout(100);
    }
    const twice = Object.entries(r.use).filter(([k, n]) => n > 1).map(q => q.join(' ')), ok = !r.open && r.log === log0 + 1 && r.ok && !twice.length && !errs.length; if (!ok) bad++;
    console.log(`${ok ? 'OK ' : 'BAD'} stop ${s.i} ${s.step} | ${Math.round((Date.now() - ts) / 1000)}s | booked ${r.log - log0} ${r.ok} | used ${JSON.stringify(r.use)}${twice.length ? ' TWICE ' + twice : ''} | hands ${r.carry ? 'FULL' : 'empty'} | jumps ${JSON.stringify(r.jump)} | page errors ${errs.length} ${errs[0] || ''} | warnings ${warns.slice(0, 3).join(' || ')}\n   ${steps.join(' > ')}`); await p.close();
  };
  await Promise.all(Array.from({ length: Math.min(+(E.TOGETHER || 2), todo.length) }, async () => { while (todo.length && !late()) await one(todo.shift()); }));
  await b.close(); srv1.close(); srv2.close(); console.log(`${KEY} ${bad ? 'FAILED ' + bad : 'all fine'}${todo.length ? ', not run: ' + todo.map(s => s.i) : ''}, ${sec()} s`); process.exit(bad || todo.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
