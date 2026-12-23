// A save made on an old build in the middle of a weld at the table (part 2 of 3 under the arc) loads here, and he finishes the piece.
//   node scripts/live-weld-oldsave.cjs <old _site> <new _site>            Then once more with a save that knows nothing of a welding set-up (as from before the studio)
// The page's own fast clock, nothing drawn, his own decisions off; the welding supplies are his in the old save.
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), clock = require('./live-clock.cjs');
(async () => {
  const [a, b] = await Promise.all(process.argv.slice(2, 4).map(d => serve(path.resolve(d)))), browser = await chromium.launch(), errs = [], t0 = Date.now(), say = (...q) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...q);
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, page = await (await browser.newContext({ viewport: { width: 240, height: 160 } })).newPage(); page.on('pageerror', e => errs.push((store ? 'new: ' : 'old: ') + e.message));
    await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(clock);
    await page.addInitScript(s => { localStorage.setItem('kelo-graphics', 'fast'); if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; }, store || null);
    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { timeout: 60000, polling: 20 });
    await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof wsGroup !== 'undefined' && wsGroup && typeof weldRig !== 'undefined', null, { timeout: 90000 });
    await page.evaluate(() => { inSnow = () => false; readyToOperate = () => true; weldingReady = () => true; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; }); return page;
  };
  const watch = async (p, ok, ms) => { let was = '', e = Date.now() + ms; while (Date.now() < e) { const s = await p.evaluate(ok); if (s.say !== was) say(was = s.say); if (s.ok) return true; await p.waitForTimeout(250); } return false; };
  const one = await open(a); await one.evaluate(() => { __warp = true;
    ['A welding hood with an auto-darkening lens', 'A pair of leather welding gloves', ...Object.values(WELD_CONSUMABLES).flatMap(q => Object.values(q)).flat().map(c => c.ask)].forEach(n => { if (!state.toolInventory.includes(n)) state.toolInventory.push(n); });
    const S = weldSetupState(), C = WELD_CONSUMABLES.mig.steel; Object.assign(S, { cylinder: C.find(c => /cylinder/.test(c.ask)).ask, wire: C.find(c => /spool/.test(c.ask)).ask, regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 20, hoodAt: 'cart', glovesAt: 'cart' }); if (typeof syncWeldRig === 'function') syncWeldRig();   // (the studio set up already; without this he does it all first, about 3 minutes here)
    window.__c = { title: 'Old save stool', emoji: '', x: 0, z: 0, parts: [{ type: 'box', color: 0x888888, sx: 0.8, sy: 0.12, sz: 0.5, x: 0, y: 0.06, z: 0 }, { type: 'box', color: 0x666666, sx: 0.2, sy: 0.5, sz: 0.2, x: 0, y: 0.37, z: 0 }, { type: 'box', color: 0x777777, sx: 0.5, sy: 0.12, sz: 0.4, x: 0, y: 0.68, z: 0 }] }; weldAndPlace(__c, 'x'); });
  const mid = await watch(one, () => ({ say: state.moodTitle.replace(/ · .*/, ''), ok: /welding part 2/.test(state.moodTitle) && weldRig.arc }), 420000); if (!mid) { say('never got to part 2'); process.exit(1); }
  const store = await one.evaluate(() => { savePersistentBrainStateNow(); const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; }), had = await one.evaluate(() => ({ balance: state.wallet && state.wallet.balance, tools: state.toolInventory.length, pending: state.pendingBuilds.map(j => j.creation.title) })); await one.close();
  for (const bare of [false, true]) { if (bare) for (const k in store) { try { const v = JSON.parse(store[k]); if (v && typeof v === 'object' && 'weldSetup' in v) { delete v.weldSetup; store[k] = JSON.stringify(v); say('no welding set-up in', k); } } catch (e) { /* not ours */ } }
  const p = await open(b, store); say(bare ? 'loaded, no welding set-up in it' : 'loaded', JSON.stringify(had), JSON.stringify(await p.evaluate(() => ({ balance: state.wallet && state.wallet.balance, tools: state.toolInventory.length, pending: state.pendingBuilds.map(j => j.creation.title), setup: state.weldSetup && [state.weldSetup.hoodAt, state.weldSetup.glovesAt] })))); await p.evaluate(() => { __warp = true; });
  const done = await watch(p, () => ({ say: state.moodTitle.replace(/ · .*/, ''), ok: !state.pendingBuilds.length && !workshopRunning }), 700000);
  say(done ? 'FINISHED' : 'NOT FINISHED', JSON.stringify(await p.evaluate(() => ({ pending: state.pendingBuilds.length, say: state.moodTitle })))); await p.close(); }
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); a.close(); b.close();
})().catch(e => { console.error(e); process.exit(1); });
