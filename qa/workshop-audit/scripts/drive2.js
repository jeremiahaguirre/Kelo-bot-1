// Haas VS-1 job end to end through the player's UI; reload mid-job once; then a sale.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/drive2';
fs.mkdirSync(OUT, { recursive: true });
let T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const MACHINE = process.argv[2] || 'haasvs1';
const LIMIT = +(process.argv[3] || 1700) * 1000;
(async () => {
  const { browser, page, errors, consoleErr } = await open({ dsf: 2, w: 960, h: 600 });
  T0 = Date.now();
  const install = () => page.evaluate(() => {
    if (window.__S) return;
    window.__S = []; window.__T = [];
    const ot = window.showToast; window.showToast = function (m, ...r) { window.__T.push([Date.now(), String(m)]); return ot.call(this, m, ...r); };
    setInterval(() => { const p = state.botPos; window.__S.push([Date.now(), +p.x.toFixed(2), +p.z.toFixed(2), state.moodTitle, (typeof workshopJobRunning !== 'undefined' && workshopJobRunning) ? workshopJobRunning.key : '']); }, 100);
  });
  await page.waitForTimeout(15000); await install();
  let shot = 0;
  const closeMenu = () => page.evaluate(() => { const m = document.getElementById('sideMenu'); if (!m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); });
  const snap = async (name) => { try { await closeMenu(); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 120000 }); log('shot', name); } catch (e) { log('shotfail', name, String(e).slice(0, 80)); } };
  const SUP = '6061|alumin|end mill|face mill|vise|coolant|safety glasses|spool|filament';
  const pull = () => page.evaluate((SUP) => { const re = new RegExp(SUP, 'i'); const f = n => re.test(n); const s = window.__S || []; window.__S = []; const t = window.__T || []; window.__T = []; return { s, t, mood: state.moodTitle, speech: state.speechBubble, mail: state.mailbox.map(m => m.name), reqs: state.requestsToUser.filter(r => !r.fulfilled && !r.declined).map(r => [r.id, r.category, r.requestedGear || r.title]), known: Object.keys(workshopState().known), made: workshopState().made.map(m => m.name), wlog: workshopState().log, queue: workshopState().queue, running: (typeof workshopJobRunning !== 'undefined' && workshopJobRunning) || null, sup: ownedItemNames().filter(f), ready: !!(WORKSHOP_MACHINES.haasvs1 && machineKnown('haasvs1') && !missingSupplies(WORKSHOP_MACHINES.haasvs1).length), busy: [state.isBusy, state.isPracticing, state.isCollectingMail, state.isBrowsing, state.isBuilding] }; }, SUP);
  const openPost = () => page.evaluate(() => { const m = document.getElementById('sideMenu'); if (m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); document.querySelector('[data-tab="requests"]').click(); renderAllUI(); });
  let lastMood = '', sent = new Set(), learned = false, lastRun = 0, runs = 0, lastBell = 0, reloaded = false, madeAt = 0, stepShot = false, phase = 'job';
  while (Date.now() - T0 < LIMIT) {
    await page.waitForTimeout(2000);
    let r; try { r = await pull(); } catch (e) { log('pullfail', String(e).slice(0, 100)); continue; }
    for (const t of r.t) log('TOAST', t[1]);
    if (r.mood !== lastMood) { log('MOOD', r.mood, '| SAY', String(r.speech).slice(0, 160), '| sup', JSON.stringify(r.sup)); lastMood = r.mood; }
    fs.appendFileSync(OUT + '/samples.jsonl', JSON.stringify(r.s) + '\n');
    if (r.mail.length && Date.now() - lastBell > 60000 && !r.busy.some(Boolean)) { lastBell = Date.now(); await page.evaluate(() => ringPostOfficeBell()); log('ACTION bell; mail=', JSON.stringify(r.mail)); }
    for (const [id, cat, what] of r.reqs) {
      if (sent.has(id) || cat === 'question') continue;
      await openPost();
      const ok = await page.evaluate(([id, cat]) => { const b = document.querySelector(cat === 'joblist' ? `.rw-send-all[data-req-id="${id}"]` : `.deliver-request-btn[data-req-id="${id}"]`); if (!b) return false; b.click(); return true; }, [id, cat]);
      await closeMenu();
      log('ACTION send', cat, what, ok ? 'clicked' : 'NO BUTTON'); if (ok) sent.add(id);
    }
    if (!learned && Date.now() - T0 > 40000) { const ok = await page.evaluate(k => { renderWorkshopBrain(); const b = document.querySelector(`button[data-ws-act="learn"][data-ws-key="${k}"]`); if (!b) return 'nobtn'; b.click(); return 'clicked'; }, MACHINE); log('ACTION Learn', MACHINE, ok); learned = true; }
    if (phase === 'job' && r.known.includes(MACHINE) && !r.running && Date.now() - lastRun > 45000 && runs < 8 && r.ready && !r.busy.some(Boolean) && !r.made.length) {
      const ok = await page.evaluate(k => { renderWorkshopBrain(); const b = document.querySelector(`button[data-ws-act="run"][data-ws-key="${k}"]`); if (!b) return 'nobtn'; b.click(); return 'clicked'; }, MACHINE);
      lastRun = Date.now(); runs++; log('ACTION Run', MACHINE, ok, 'sup=', JSON.stringify(r.sup));
    }
    if (r.running && !/Heading|Workshop$/i.test(r.mood) && !stepShot) {
      stepShot = true; await snap('step-' + r.mood.replace(/\W+/g, '_').slice(0, 30));
      if (!reloaded) {
        reloaded = true;
        log('RELOAD mid-job', JSON.stringify({ running: r.running, mood: r.mood, sup: r.sup, queue: r.queue }));
        await page.reload({ waitUntil: 'load', timeout: 120000 }); await page.waitForTimeout(20000); await install();
        const after = await pull();
        log('AFTER-RELOAD', JSON.stringify({ mood: after.mood, running: after.running, sup: after.sup, made: after.made, wlog: after.wlog, queue: after.queue, busy: after.busy }));
        stepShot = false; lastRun = Date.now() - 60000;
      }
    }
    if (r.made.length && !madeAt) {
      madeAt = Date.now(); log('MADE', JSON.stringify(r.made), 'WLOG', JSON.stringify(r.wlog), 'sup after', JSON.stringify(r.sup)); await snap('made');
      // SALE: tendShop() is his own autonomous listing routine, called directly here to save time (forced, noted in report)
      phase = 'sale';
      const before = await page.evaluate(() => JSON.stringify({ wallet: walletState(), shop: { earnings: ensureShop().earnings, listings: ensureShop().listings.length } }));
      log('BEFORE-SALE', before);
      const cand = await page.evaluate(() => sellableCandidates().map(c => c.kind + ':' + c.name).slice(0, 10)); log('SELLABLE', JSON.stringify(cand));
      await page.evaluate(() => { const made = workshopState().made[0].name; const c = sellableCandidates().find(x => x.name === made) || sellableCandidates()[0]; window.__listP = doWhenFree(() => listForSale(c, guessPrice(c), writeDescription(c), 'Audit: listing'), { key: 'audit-sell' }); });
    }
    if (phase === 'sale') {
      const st = await page.evaluate(() => ({ listings: ensureShop().listings.map(l => [l.id, l.kind, l.name, l.price]) }));
      if (st.listings.length) {
        await openPost();
        const ok = await page.evaluate(id => { const b = document.querySelector(`.listing-sold-btn[data-listing-id="${id}"]`); if (!b) return false; b.click(); return true; }, st.listings[0][0]);
        await page.waitForTimeout(3000);
        const after = await page.evaluate(() => JSON.stringify({ wallet: walletState(), shop: { earnings: ensureShop().earnings }, diary: state.diaryEntries[0] && state.diaryEntries[0].text.slice(0, 200) }));
        log('SOLD click', ok, JSON.stringify(st.listings[0]), 'AFTER', after);
        await closeMenu(); break;
      }
    }
    if (Math.floor((Date.now() - T0) / 180000) !== Math.floor((Date.now() - T0 - 2000) / 180000)) log('STATUS', JSON.stringify({ mail: r.mail, reqs: r.reqs.map(x => x[2]), known: r.known, sup: r.sup, busy: r.busy, running: r.running, queue: r.queue }));
  }
  log('END pageerrors', JSON.stringify(errors.slice(0, 5)), 'consoleErr', JSON.stringify(consoleErr.filter(e => !/ERR_FAILED/.test(e)).slice(0, 5)));
  await browser.close();
})();
