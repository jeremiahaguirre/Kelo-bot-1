// Gate run B (built _site): a Welding Studio job from Jeremiah's UI, then a website sale with LA locked.
// The listing step calls listForSale (his own listing routine; he would choose it himself at random), marked as forced.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/runB4';
fs.mkdirSync(OUT, { recursive: true });
let T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
(async () => {
  const { browser, page, errors, consoleErr } = await open({ dsf: 2, w: 960, h: 600 });
  T0 = Date.now();
  const install = () => page.evaluate(() => {
    if (window.__S) return; window.__S = []; window.__T = [];
    const ot = window.showToast; window.showToast = function (m, ...r) { window.__T.push(String(m)); return ot.call(this, m, ...r); };
    setInterval(() => { const p = state.botPos; window.__S.push([Date.now(), +p.x.toFixed(2), +p.z.toFixed(2), state.moodTitle]); }, 100);
  });
  await page.waitForTimeout(15000); await install();
  let shot = 0;
  const closeUI = () => page.evaluate(() => { const m = document.getElementById('sideMenu'); if (m && !m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); });
  const snap = async (name) => { try { await closeUI(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 120000 }); log('shot', name); } catch (e) { log('shotfail', name, String(e).slice(0, 80)); } };
  const openPost = () => page.evaluate(() => { const m = document.getElementById('sideMenu'); if (m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); document.querySelector('[data-tab="requests"]').click(); renderAllUI(); });
  const pull = () => page.evaluate(() => {
    const s = window.__S || []; window.__S = []; const t = window.__T || []; window.__T = [];
    const wm = makerShopMissing('weldstudio', { make: 'steel bracket' });
    return { s, t, mood: state.moodTitle, speech: state.speechBubble, mail: state.mailbox.map(m => m.name),
      reqs: state.requestsToUser.filter(r => !r.fulfilled && !r.declined).map(r => [r.id, r.category, r.requestedGear || r.title, !!r.isToolRequest]),
      wKnown: makerShopKnown('weldstudio', { make: 'steel bracket' }), wMissing: wm ? wm.map(m => m.ask) : wm, made: workshopState().made.map(m => m.name),
      rig: typeof weldRigOwner !== 'undefined' && weldRigOwner ? weldRigOwner.who : null, unstored: state.unstoredItems.length,
      busy: [state.isBusy, state.isPracticing, state.isCollectingMail, state.isBrowsing, state.isBuilding], kept: state.weldSetup && state.weldSetup.kept };
  });
  let lastMood = '', lastPos = null, jumps = 0, sent = new Set(), learned = false, lastBell = 0, lastAsk = 0, ran = 0, welded = false, saleDone = false, lastShot = 0;
  while (Date.now() - T0 < 14000000) {
    await page.waitForTimeout(3000);
    let r; try { r = await pull(); } catch (e) { log('pullfail', String(e).slice(0, 120)); continue; }
    for (const x of r.s) { if (lastPos && x[0] - lastPos[0] < 400 && Math.hypot(x[1] - lastPos[1], x[2] - lastPos[2]) > 2.5) { jumps++; log('JUMP', JSON.stringify(lastPos.slice(1, 3)), '->', JSON.stringify(x.slice(1, 3)), x[3]); } lastPos = x; }
    for (const t of r.t) if (!/Graphics|Drawing less/.test(t)) log('TOAST', t);
    if (r.mood !== lastMood) { log('MOOD', r.mood, '| SAY', String(r.speech).slice(0, 170), '| rig', r.rig); lastMood = r.mood; }
    if (r.mail.length && Date.now() - lastBell > 60000 && !r.busy.some(Boolean)) { lastBell = Date.now(); await page.evaluate(() => ringPostOfficeBell()); log('ACTION bell', JSON.stringify(r.mail)); }
    for (const [id, cat, what, tool] of r.reqs) {
      if (sent.has(id) || !(tool || cat === 'joblist')) continue;
      await openPost();
      const ok = await page.evaluate(([id, cat]) => { const b = document.querySelector(cat === 'joblist' ? `.rw-send-all[data-req-id="${id}"]` : `.deliver-request-btn[data-req-id="${id}"]`); if (!b) return false; b.click(); return true; }, [id, cat]);
      await closeUI(); log('ACTION send', cat, what, ok ? 'clicked' : 'NO BUTTON'); if (ok) sent.add(id);
    }
    const click = (act, k) => page.evaluate(([act, k]) => { renderWorkshopBrain(); const b = document.querySelector(`button[data-ws-act="${act}"][data-ws-key="${k}"]`); if (!b) return 'nobtn'; b.click(); return 'clicked'; }, [act, k]);
    if (!learned && Date.now() - T0 > 30000) { learned = true; log('ACTION Learn weldstudio', await click('learn', 'weldstudio')); }
    const free = !r.busy.some(Boolean);
    if (r.wKnown && r.wMissing && r.wMissing.length && free && Date.now() - lastAsk > 240000) { lastAsk = Date.now(); log('ACTION Run weldstudio (asks for gear)', await click('run', 'weldstudio'), JSON.stringify(r.wMissing)); }
    if (r.wKnown && r.wMissing && !r.wMissing.length && free && !r.mail.length && !r.unstored && !ran) { ran = Date.now(); log('ACTION Run weldstudio', await click('run', 'weldstudio')); }
    if (ran && r.rig && Date.now() - lastShot > 300000) { lastShot = Date.now(); await snap('weld-' + Math.round((Date.now() - ran) / 60000) + 'min'); }
    if (!welded && r.made.length) { welded = true; log('MADE', JSON.stringify(r.made), 'after run (s):', Math.round((Date.now() - ran) / 1000), 'kept', JSON.stringify(r.kept)); await snap('welded'); }
    if (welded && !saleDone && free) {
      saleDone = true;
      const before = await page.evaluate(() => JSON.stringify({ la: typeof laUnlocked === 'function' && laUnlocked(), wallet: walletState(), earnings: ensureShop().earnings }));
      log('BEFORE-SALE', before);
      log('FORCED listForSale (his own routine)', await page.evaluate(async () => { const name = workshopState().made[0].name; const c = sellableCandidates().find(x => x.name === name); if (!c) return 'not sellable: ' + JSON.stringify(sellableCandidates().map(x => x.name).slice(0, 5)); return String(await listForSale(c, guessPrice(c), writeDescription(c), 'Audit: listing')); }));
      const id = await page.evaluate(() => (ensureShop().listings[0] || {}).id || null);
      if (id) {
        await openPost();
        const ok = await page.evaluate(id => { const b = document.querySelector(`.listing-sold-btn[data-listing-id="${id}"]`); if (!b) return false; b.click(); return true; }, id);
        await page.waitForTimeout(8000);
        log('SOLD click (Jeremiah)', ok, 'AFTER', await page.evaluate(() => JSON.stringify({ la: laUnlocked(), wallet: walletState(), earnings: ensureShop().earnings })));
        await closeUI();
      }
      break;
    }
    if (Math.floor((Date.now() - T0) / 300000) !== Math.floor((Date.now() - T0 - 3000) / 300000)) log('STATUS', JSON.stringify({ mail: r.mail, reqs: r.reqs.map(x => x[2]), wKnown: r.wKnown, wMissing: r.wMissing, made: r.made, rig: r.rig, busy: r.busy, kept: r.kept }));
  }
  log('END jumps', jumps, 'pageerrors', JSON.stringify(errors.slice(0, 5)), 'consoleErr', JSON.stringify(consoleErr.filter(e => !/ERR_FAILED/.test(e)).slice(0, 5)));
  await browser.close();
})();
