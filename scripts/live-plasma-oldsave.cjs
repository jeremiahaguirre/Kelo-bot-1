// An old save made on another build with a plasma cut and a hitch's weld half done on Workshop floor 2, he standing where
// the plasma table now is, a bike beside him: loaded here, he finishes both in the wing.
//   node scripts/live-plasma-oldsave.cjs <old _site> <new _site>    (free will paused; nothing drawn)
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
    w.cycles = [mk('cyc-a', 'plasma', 0, 'Cutting a steel bracket out of the plate', 4 / 60, 'A plasma-cut steel bracket'), mk('cyc-b', 'migtig', 1, 'Tacking and MIG welding a garage-fabricated steel trailer hitch', 0.1, 'A garage-fabricated steel trailer hitch')];
    state.vehicles.push({ id: 'veh-old', kind: 'bike', name: 'A mountain bike', x: S.x + 4.6, z: S.z - 14.2, rotY: 0 });
    state.botPos = { x: S.x + 4.2, z: S.z - 14.4 }; state.targetPos = { ...state.botPos }; savePersistentBrainStateNow();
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
