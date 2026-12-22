// A save made on one build loads on another: node scripts/live-old-save.cjs <oldSiteDir> <newSiteDir>
// Plays the old build a little with progress in it, saves, copies all of localStorage into the new build's page and
// compares the saved state after loading. HTTP cache off (the server sends no-store), GL draws skipped.
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('../../../scripts/perf-lib.cjs');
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
  const facts = p => p.evaluate(() => ({ season: currentSeason(), gear: snowGear(), snow100: snowBits[100], stuck: state.moodTitle, sinkHere: snowSink({ ...state.botPos }), wallet: state.wallet && (state.wallet.balance ?? state.wallet), la: typeof laUnlocked === 'function' ? laUnlocked() : null, projects: (state.projects || []).length, vehicles: (state.vehicles || []).map(v => v.id || v.type).sort().join(), edits: (state.worldEdits || []).length, memories: (state.memories || state.diary || []).length, keys: Object.keys(state).length }));
  const p1 = await open(a);
  await p1.evaluate(summer => { ensureCalendar(); if (summer) state.calendar.startDayOfYear = 200; else { state.knowsSnow = true; state.toolInventory.push('A pair of snowshoes', 'A snow shovel'); snowBits[100] = 255; snowStore(); } state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: Date.now(), via: 'test' } }; (state.worldEdits = state.worldEdits || []).push({ id: 'old-save-plant', type: 'plant', x: 20, z: 2 }); savePersistentBrainStateNow(); }, process.env.SUMMER);
  // (GEAR=feet|back|hands|ground: he has them there as the page is loaded again; both sites this branch's)
  if (process.env.GEAR) await p1.evaluate(at => { decideNextAction = async () => {}; state.botPos = { x: 6, z: -40 }; state.targetPos = { ...state.botPos }; state.snowGear = { snowshoes: { at, x: 6.5, y: keloFloorAt(6.5, -40), z: -40, ry: 0 } }; savePersistentBrainStateNow(); }, process.env.GEAR);
  const f1 = await facts(p1), store = await p1.evaluate(() => ({ ...localStorage }));
  console.log('old', JSON.stringify(f1), 'keys saved', Object.keys(store).length, 'fresh-start stamp', Boolean(store.kelo1_fresh_start_2026_12_14));
  const p2 = await open(b, store), f2 = await facts(p2);
  console.log('snowshoes after', await p2.evaluate(() => JSON.stringify(state.snowGear) + ' drawn ' + (typeof gearParts !== 'undefined' && gearParts.snowshoes ? gearParts.snowshoes.map(o => o.visible + '@' + o.position.toArray().map(v => v.toFixed(1))).join(' ') : 'none') + ' he is at ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1)));
  const kept = await p2.evaluate(() => (state.worldEdits || []).some(e => e.id === 'old-save-plant'));
  console.log('new', JSON.stringify(f2), 'planted edit kept', kept); console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  await browser.close(); a.close(); b.close();
  process.exit(errs.length || !kept || f1.la !== f2.la || f1.vehicles !== f2.vehicles ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
