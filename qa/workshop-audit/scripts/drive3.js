// Weld test: gear delivered via Post Office and shelved; FDM mid-print screenshot (game's own __wsHold pause, disclosed);
// then weldAndPlace(creation) called directly (the function his brain calls; forced, disclosed) to test the Storehouse-fetch-inside-Workshop-trip path.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/drive3';
fs.mkdirSync(OUT, { recursive: true });
let T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
(async () => {
  const { browser, page, errors, consoleErr } = await open({ dsf: 2, w: 960, h: 600 });
  T0 = Date.now();
  const install = () => page.evaluate(() => {
    if (window.__T) return; window.__T = [];
    const ot = window.showToast; window.showToast = function (m, ...r) { window.__T.push(String(m)); return ot.call(this, m, ...r); };
  });
  await page.waitForTimeout(15000); await install();
  let shot = 0;
  const closeMenu = () => page.evaluate(() => { const m = document.getElementById('sideMenu'); if (!m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); });
  const snap = async (name) => { try { await closeMenu(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 120000 }); log('shot', name); } catch (e) { log('shotfail', name, String(e).slice(0, 80)); } };
  const openPost = () => page.evaluate(() => { const m = document.getElementById('sideMenu'); if (m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); document.querySelector('[data-tab="requests"]').click(); renderAllUI(); });
  const pull = () => page.evaluate(() => {
    const t = window.__T || []; window.__T = [];
    const wm = typeof makerShopMissing === 'function' ? makerShopMissing('weldstudio', { make: 'steel bracket' }) : null;
    return { t, mood: state.moodTitle, speech: state.speechBubble, mail: state.mailbox.map(m => m.name), unstored: state.unstoredItems.slice(),
      reqs: state.requestsToUser.filter(r => !r.fulfilled && !r.declined).map(r => [r.id, r.category, r.requestedGear || r.title, !!r.isToolRequest]),
      fdmKnown: machineKnown('fdm'), fdmReady: machineKnown('fdm') && !missingSupplies(WORKSHOP_MACHINES.fdm).length, made: workshopState().made.map(m => m.name),
      weldKnown: typeof makerShopKnown === 'function' && makerShopKnown('weldstudio', { make: 'steel bracket' }), weldMissing: wm ? wm.map(m => m.ask) : wm,
      held: window.__wsHeld || null, running: (typeof workshopJobRunning !== 'undefined' && workshopJobRunning) ? workshopJobRunning.key : null,
      busy: [state.isBusy, state.isPracticing, state.isCollectingMail, state.isBrowsing, state.isBuilding],
      trip: { indoor: typeof indoorTrip !== 'undefined' && indoorTrip ? !!indoorTrip.active : null, ws: typeof workshopTrip !== 'undefined' && workshopTrip ? !!workshopTrip.active : null },
      pending: (state.pendingBuilds || []).length, creations: (state.inventedCreations || []).length, pos: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)],
      kept: state.weldSetup && state.weldSetup.kept, qDone: window.__qDone };
  });
  let lastMood = '', sent = new Set(), learnF = false, learnW = false, lastBell = 0, lastRun = 0, midShot = false, forcedAt = 0, reloaded = false, lastSnap = 0, lastWeldRun = 0;
  const LIMIT = 1750000;
  while (Date.now() - T0 < LIMIT) {
    await page.waitForTimeout(2000);
    let r; try { r = await pull(); } catch (e) { log('pullfail', String(e).slice(0, 120)); continue; }
    for (const t of r.t) if (!/Graphics|Drawing less/.test(t)) log('TOAST', t);
    if (r.mood !== lastMood) { log('MOOD', r.mood, '| SAY', String(r.speech).slice(0, 170)); lastMood = r.mood; }
    // Mid-print screenshot through the game's own debug hold, then release
    if (r.held && !midShot) { midShot = true; await page.waitForTimeout(2500); await snap('midprint-' + r.held.replace(/\W+/g, '_').slice(0, 30)); await page.evaluate(() => { window.__wsHold = null; }); log('released hold'); }
    if (forcedAt) {
      if (Date.now() - lastSnap > 60000) { lastSnap = Date.now(); log('WELDSTATE', JSON.stringify({ mood: r.mood, busy: r.busy, trip: r.trip, pending: r.pending, creations: r.creations, pos: r.pos, kept: r.kept, qDone: r.qDone, mail: r.mail.length })); await snap('weld-' + Math.round((Date.now() - forcedAt) / 1000) + 's'); }
      if (!reloaded && Date.now() - forcedAt > 420000) {
        reloaded = true; log('RELOAD after 7 min of forced weld');
        await page.reload({ waitUntil: 'load', timeout: 120000 }); await page.waitForTimeout(15000); await install();
      }
      if (reloaded && Date.now() - forcedAt > 840000) break;
      continue;
    }
    if (r.mail.length && Date.now() - lastBell > 60000 && !r.busy.some(Boolean)) { lastBell = Date.now(); await page.evaluate(() => ringPostOfficeBell()); log('ACTION bell; mail=', JSON.stringify(r.mail)); }
    for (const [id, cat, what, tool] of r.reqs) {
      if (sent.has(id) || !(tool || cat === 'joblist')) continue;
      await openPost();
      const ok = await page.evaluate(([id, cat]) => { const b = document.querySelector(cat === 'joblist' ? `.rw-send-all[data-req-id="${id}"]` : `.deliver-request-btn[data-req-id="${id}"]`); if (!b) return false; b.click(); return true; }, [id, cat]);
      await closeMenu(); log('ACTION send', cat, what, ok ? 'clicked' : 'NO BUTTON'); if (ok) sent.add(id);
    }
    if (!learnF && Date.now() - T0 > 30000) { learnF = true; log('ACTION Learn fdm', await page.evaluate(() => { renderWorkshopBrain(); const b = document.querySelector('button[data-ws-act="learn"][data-ws-key="fdm"]'); if (!b) return 'nobtn'; b.click(); return 'clicked'; })); }
    if (!learnW && Date.now() - T0 > 45000) { learnW = true; log('ACTION Learn weldstudio', await page.evaluate(() => { renderWorkshopBrain(); const b = document.querySelector('button[data-ws-act="learn"][data-ws-key="weldstudio"]'); if (!b) return 'nobtn'; b.click(); return 'clicked'; })); }
    // Ask for the weld gear the way Jeremiah would see it asked: the Run button (he asks for what's missing)
    if (r.weldKnown && r.weldMissing && r.weldMissing.length && Date.now() - lastWeldRun > 300000) { lastWeldRun = Date.now(); log('ACTION Run weldstudio (to ask for gear)', await page.evaluate(() => { renderWorkshopBrain(); const b = document.querySelector('button[data-ws-act="run"][data-ws-key="weldstudio"]'); if (!b) return 'nobtn'; b.click(); return 'clicked'; }), JSON.stringify(r.weldMissing)); }
    if (r.fdmKnown && !r.made.length && r.fdmReady && !r.running && !r.busy.some(Boolean) && Date.now() - lastRun > 60000) {
      lastRun = Date.now(); await page.evaluate(() => { window.__wsHold = 'Printing'; });
      log('ACTION Run fdm (with __wsHold=Printing for one screenshot)', await page.evaluate(() => { renderWorkshopBrain(); const b = document.querySelector('button[data-ws-act="run"][data-ws-key="fdm"]'); if (!b) return 'nobtn'; b.click(); return 'clicked'; }));
    }
    const gearShelved = r.weldKnown && r.weldMissing && r.weldMissing.length === 0 && !r.mail.length && !r.unstored.length;
    if (gearShelved && r.made.length && !r.busy.some(Boolean) && !r.running) {
      forcedAt = Date.now(); lastSnap = 0;
      const info = await page.evaluate(() => {
        window.__qDone = false; indoorQueue.then(() => { window.__qDone = true; });
        const spot = (typeof openGroundNear === 'function' && openGroundNear({ x: state.botPos.x, z: state.botPos.z }, 3)) || { x: state.botPos.x + 2, z: state.botPos.z };
        const shelved = (state.storehouse && JSON.stringify(state.storehouse).match(/(gas cylinder|MIG wire|welding hood|welding gloves)/gi)) || [];
        const creation = { title: 'Audit test sculpture', actionVerb: 'Welded a test sculpture', emoji: '🔥', x: spot.x, z: spot.z, archetype: 'kinetic_spire', colorHex: '#38bdf8', secondaryColorHex: '#f59e0b', parts: null, createdTime: 'Just built in 3D', philosophy: 'audit' };
        weldAndPlace(creation);
        return { spot, shelved: shelved.slice(0, 8), kept: state.weldSetup && state.weldSetup.kept };
      });
      log('FORCED weldAndPlace (direct call, audit only)', JSON.stringify(info));
    }
    if (Math.floor((Date.now() - T0) / 180000) !== Math.floor((Date.now() - T0 - 2000) / 180000)) log('STATUS', JSON.stringify({ mail: r.mail, unstored: r.unstored, reqs: r.reqs.map(x => x[2]), fdm: [r.fdmKnown, r.fdmReady, r.made], weld: [r.weldKnown, r.weldMissing], busy: r.busy }));
  }
  log('END pageerrors', JSON.stringify(errors.slice(0, 5)), 'consoleErr', JSON.stringify(consoleErr.filter(e => !/ERR_FAILED/.test(e)).slice(0, 5)));
  await browser.close();
})();
