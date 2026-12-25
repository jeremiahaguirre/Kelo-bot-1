// A save made on the live main with money, LA, vehicles, a spent sum and a planted edit, loaded on this build: node oldsave-money.cjs <old _site> <new _site>
const path = require('path'), { chromium } = require('playwright'), { serve } = require('../../../scripts/perf-lib.cjs');
const FACTS = () => JSON.stringify({ wallet: walletBalance(), ledger: state.wallet.ledger.length, spent: state.wallet.ledger.filter(l => l.amount < 0).map(l => l.amount), la: Boolean((state.unlockedFeatures || {}).laExpansion), vehicles: state.vehicles.map(v => v.name + ':' + Math.round(v.fuel)).sort(), tools: state.toolInventory.length, skill: state.practiceSkills, diary: state.diaryEntries.some(d => /PLANTED/.test(d.text)), depot: state.fuelDepot });
(async () => {
  const [, , A, B] = process.argv, b = await chromium.launch(); let store = null, seen = [];
  for (const [n, dir] of [['old', A], ['new', B]]) {
    const s = await serve(path.resolve(dir)), base = `http://127.0.0.1:${s.address().port}`, c = await b.newContext({ viewport: { width: 480, height: 270 }, serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); const cd = await c.newCDPSession(p); await cd.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (store) await p.addInitScript(q => { if (!sessionStorage.getItem('put')) { for (const k in q) localStorage.setItem(k, q[k]); sessionStorage.setItem('put', '1'); } }, store);
    await p.goto(base + '/index.html', { timeout: 120000 }); await p.waitForFunction(() => typeof state !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof walletBalance === 'function', null, { timeout: 120000 }); await p.waitForTimeout(8000);
    if (!store) {
      await p.evaluate(() => { walletEarn(12345.5, 'workshop', 'check'); walletSpend(345.25, 'a thing', 'la'); state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: Date.now(), via: 'test' } }; for (const n of ['A dump truck', 'A pickup truck', 'A KX308 excavator']) if (!state.vehicles.some(v => v.name === n)) { state.toolInventory.push(n); registerVehicle(n); } state.vehicles.find(v => /pickup/i.test(v.name)).fuel = 61; state.diaryEntries.unshift({ time: 't', location: 'x', mood: 'm', vitals: '', text: 'PLANTED' }); fuelDepotState().diesel = 22222; });
      await p.waitForTimeout(3000); seen.push(await p.evaluate(FACTS)); store = await p.evaluate(() => { savePersistentBrainStateNow(); return { ...localStorage }; });
    } else { await p.waitForTimeout(4000); seen.push(await p.evaluate(FACTS)); }
    console.log(n, 'page errors', errs.length, errs.join(' | ')); console.log('  ', seen.at(-1)); await c.close(); s.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
