// An old save made on another build with electronics jobs half done on Workshop floor 2 (the mill milling, an enclosure
// printing on the SLA printer): loaded here, he collects and finishes both.
//   node scripts/live-electronics-oldsave.cjs <old _site> <new _site>    (free will paused; nothing drawn)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
(async () => {
  const [a, b] = await Promise.all(process.argv.slice(2, 4).map(d => serve(path.resolve(d)))), browser = await chromium.launch(), errs = [];
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, page = await (await browser.newContext({ viewport: { width: 240, height: 160 } })).newPage();
    page.on('pageerror', e => errs.push((store ? 'new: ' : 'old: ') + e.message));
    await page.addInitScript(s => { if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; }, store || null);
    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { timeout: 60000, polling: 20 });
    await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof wsGroup !== 'undefined' && wsGroup, null, { timeout: 90000 });
    return page;
  };
  const one = await open(a); await one.waitForTimeout(12000); const store = await one.evaluate(() => {
    const w = workshopState(), S = WORKSHOP_SITE, hour = wsWorldHourMs(), mk = (id, key, stopIdx, title, durH, product) => ({ id, key, job: { product }, product, title, alone: false, startAt: Date.now(), durMs: durH * hour, doneMs: durH * hour * 0.9, stopIdx, stopKey: key, floor: 2, collect: null });
const old = (id, key, stopIdx, stopKey, title, durH, product, job) => ({ ...mk(id, key, stopIdx, title, durH, product), job: { product, ...job }, stopKey, alone: true, startAt: Date.now() - durH * hour * 0.98, doneMs: 0 });
    w.cycles = [old('cyc-a', 'pcbmill', 1, 'pcbmill', 'Milling the traces', 0.75, 'A PCB-milled prototype board', {}), old('cyc-b', 'pcbline', 10, 'encbench', 'Printing the enclosure on the SLA printer', 2, 'A homemade weather station', { make: 'a weather station in clear resin' })];
    state.botPos = { x: S.x + 1.4, z: S.z + 9.5 }; state.targetPos = { ...state.botPos }; savePersistentBrainStateNow();
    const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; });
  await one.close(); const p = await open(b, store), t0 = Date.now(), says = [];
  console.log('loaded', await p.evaluate(() => JSON.stringify({ cycles: state.workshop.cycles.map(c => [c.key, c.floor]), at: [state.botPos.x - WORKSHOP_SITE.x, state.botPos.z - WORKSHOP_SITE.z].map(v => +v.toFixed(1)), bike: (v => v && [v.x - WORKSHOP_SITE.x, v.z - WORKSHOP_SITE.z].map(n => +n.toFixed(1)))(state.vehicles.find(v => v.id === 'veh-old')) })));
  while (Date.now() - t0 < 1000 * +(process.env.MAX_S || 240)) {
    const s = await p.evaluate(() => ({ say: state.moodTitle, floor: workshopTrip && workshopTrip.stop && workshopTrip.stop.floor, left: state.workshop.cycles.length, at: [state.botPos.x - WORKSHOP_SITE.x, state.botPos.z - WORKSHOP_SITE.z].map(v => +v.toFixed(1)) }));
    const k = JSON.stringify([s.say, s.floor, s.left]); if (says[says.length - 1] !== k) { says.push(k); console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', k, s.at.join(',')); } if (!s.left) break; await p.waitForTimeout(500);
  }
  await p.waitForTimeout(3000); console.log('end', await p.evaluate(() => JSON.stringify({ cycles: state.workshop.cycles.length, made: (state.workshop.made || []).slice(0, 3).map(m => m.name), say: state.moodTitle, balance: state.wallet && state.wallet.balance }))); console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  await browser.close(); a.close(); b.close();
})();
