// A save made on one build loads on another: node scripts/live-old-save.cjs <oldSiteDir> <newSiteDir>
// Plays the old build a little with progress in it, saves, copies all of localStorage into the new build's page and
// compares the saved state after loading. IN_LA=1: the save is made while he is in LA. NO_LA=1: one without the LA expansion. HTTP cache off (the server sends no-store), GL draws skipped.
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./perf-lib.cjs');
(async () => {
  const [a, b] = await Promise.all(process.argv.slice(2, 4).map(d => serve(path.resolve(d))));
  const browser = await chromium.launch(), errs = [];
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, page = await (await browser.newContext({ viewport: { width: 480, height: 300 } })).newPage();
    page.on('pageerror', e => errs.push(String(e.message)));
    await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
    await page.addInitScript(s => {
      if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {};
    }, store || null);
    await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 20, null, { timeout: 120000 });
    await page.waitForTimeout(12000);
    return page;
  };
  const facts = p => p.evaluate(() => ({ wallet: state.wallet && (state.wallet.balance ?? state.wallet), la: typeof laUnlocked === 'function' ? laUnlocked() : null, projects: (state.projects || []).length, vehicles: (state.vehicles || []).map(v => v.id || v.type).sort().join(), edits: (state.worldEdits || []).length, memories: (state.memories || state.diary || []).length, keys: Object.keys(state).length }));
  const p1 = await open(a);
  await p1.evaluate(noLa => { if (!noLa) state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: Date.now(), via: 'test' } }; (state.worldEdits = state.worldEdits || []).push({ id: 'old-save-plant', type: 'plant', x: 20, z: 2 }); savePersistentBrainStateNow(); }, Boolean(process.env.NO_LA));
  // SHORE=1: boats, a trailer and a land fill saved where the lake was before the shore moved out (js/sitedata.js southShore)
  const lie = p => p.evaluate(() => ({ things: state.vehicles.map(v => { const w = vehicleTypeFor(v.name).mode === 'water', y = getAnalyticalGroundHeight(v.x, v.z); return `${v.name} ${v.x.toFixed(1)},${v.z.toFixed(1)} ${w ? (y < WATER_LEVEL - 0.3 ? 'afloat' : 'AGROUND') : (y > WATER_LEVEL ? 'dry' : 'IN THE LAKE')}`; }), fill: (f => f && [f.x, f.z, f.volume, f.done])(activeLandFill()), fills: state.landFills.length, he: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(1)) }));
  if (process.env.SHORE) {
    await p1.evaluate(() => { decideNextAction = async () => {}; const put = (n, x, z) => { state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n); v.x = x; v.z = z; }; put('Rowboat', 2.2, 13.2); put('Cedar canoe', 30, 21); put('Kayak', 14, 20); put('Boat trailer', 46.5, 10.8);
      state.landFills.push({ id: 'fill-old', x: 24, z: 10.6, r: 3, volume: 6, done: false, startedAt: Date.now(), why: 'old' }); savePersistentBrainStateNow(); });
    console.log('shore, old', JSON.stringify(await lie(p1)));
  }
  if (process.env.IN_LA) {
    const at = await p1.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await ensureLaLoaded(); for (let i = 0; i < 960 && !laTripTeleport(); i++) await wait(250); await wait(5000); savePersistentBrainStateNow(); return laTrip.phase; });
    console.log('saved while', at); if (at !== 'la') process.exit(1);
  }
  const f1 = await facts(p1), store = await p1.evaluate(() => ({ ...localStorage }));
  console.log('old', JSON.stringify(f1), 'keys saved', Object.keys(store).length, 'fresh-start stamp', Boolean(store.kelo1_fresh_start_2026_12_14));
  const p2 = await open(b, store), f2 = await facts(p2);
  const kept = await p2.evaluate(() => (state.worldEdits || []).some(e => e.id === 'old-save-plant'));
  console.log('new', JSON.stringify(f2), 'trip', await p2.evaluate(() => (typeof laTrip === 'undefined' ? 'LA not loaded' : laTrip.phase)), 'body', await p2.evaluate(() => [state.botPos.x, state.botPos.z].map(Math.round).join('/')), 'planted edit kept', kept); console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  if (process.env.SHORE) console.log('shore, new', JSON.stringify(await lie(p2)));
  await browser.close(); a.close(); b.close();
  process.exit(errs.length || !kept || f1.la !== f2.la || f1.vehicles !== f2.vehicles ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
