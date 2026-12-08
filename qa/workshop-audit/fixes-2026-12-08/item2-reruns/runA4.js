// Gate run A (built _site): a 3D print and a Haas job on the world clock, from Jeremiah's UI only; a reload while the print runs.
// Look-only aid: window.__wsHold = 'Cutting with flood' holds the Haas cut a moment for one screenshot, then is released.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/282494990728/scratchpad/runA';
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
    const w = workshopState();
    const ready = k => !!(WORKSHOP_MACHINES[k] && machineKnown(k) && !missingSupplies(WORKSHOP_MACHINES[k]).length);
    return { s, t, mood: state.moodTitle, speech: state.speechBubble, mail: state.mailbox.map(m => m.name), unstored: state.unstoredItems.length,
      reqs: state.requestsToUser.filter(r => !r.fulfilled && !r.declined).map(r => [r.id, r.category, r.requestedGear || r.title, !!r.isToolRequest]),
      known: Object.keys(w.known), ready: { fdm: ready('fdm'), haasvs1: ready('haasvs1') }, made: w.made.map(m => m.name), cycles: w.cycles.map(c => ({ key: c.key, product: c.product, alone: c.alone, startAt: c.startAt, durMs: c.durMs, left: wsCycleLeft(c) })),
      kept: w.kept, shelf: typeof storedItems === 'function' ? storedItems().map(i => i.name) : [], running: (typeof workshopJobRunning !== 'undefined' && workshopJobRunning) ? workshopJobRunning.key : null,
      busy: [state.isBusy, state.isPracticing, state.isCollectingMail, state.isBrowsing, state.isBuilding], panel: (wsCyclesSummary() || []).map(c => c.machine + ': ' + c.text) };
  });
  let lastMood = '', lastPos = null, jumps = 0, sent = new Set(), learned = false, lastBell = 0, ran = {}, held = false, reloaded = false, fdmStart = 0, haasStart = 0, done = {};
  const LIMIT = 14000000;
  while (Date.now() - T0 < LIMIT) {
    await page.waitForTimeout(3000);
    let r; try { r = await pull(); } catch (e) { log('pullfail', String(e).slice(0, 120)); continue; }
    for (const x of r.s) { if (lastPos && x[0] - lastPos[0] < 400 && Math.hypot(x[1] - lastPos[1], x[2] - lastPos[2]) > 2.5) { jumps++; log('JUMP', JSON.stringify(lastPos.slice(1, 3)), '->', JSON.stringify(x.slice(1, 3)), x[3]); } lastPos = x; }
    fs.appendFileSync(OUT + '/samples.jsonl', JSON.stringify(r.s) + '\n');
    for (const t of r.t) if (!/Graphics|Drawing less/.test(t)) log('TOAST', t);
    if (r.mood !== lastMood) { log('MOOD', r.mood, '| SAY', String(r.speech).slice(0, 170)); lastMood = r.mood; }
    if (r.mail.length && Date.now() - lastBell > 60000 && !r.busy.some(Boolean)) { lastBell = Date.now(); await page.evaluate(() => ringPostOfficeBell()); log('ACTION bell', JSON.stringify(r.mail)); }
    for (const [id, cat, what, tool] of r.reqs) {
      if (sent.has(id) || !(tool || cat === 'joblist')) continue;
      await openPost();
      const ok = await page.evaluate(([id, cat]) => { const b = document.querySelector(cat === 'joblist' ? `.rw-send-all[data-req-id="${id}"]` : `.deliver-request-btn[data-req-id="${id}"]`); if (!b) return false; b.click(); return true; }, [id, cat]);
      await closeUI(); log('ACTION send', cat, what, ok ? 'clicked' : 'NO BUTTON'); if (ok) sent.add(id);
    }
    const click = (act, k) => page.evaluate(([act, k]) => { renderWorkshopBrain(); const b = document.querySelector(`button[data-ws-act="${act}"][data-ws-key="${k}"]`); if (!b) return 'nobtn'; b.click(); return 'clicked'; }, [act, k]);
    if (!learned && Date.now() - T0 > 30000) { learned = true; log('ACTION Learn fdm', await click('learn', 'fdm')); log('ACTION Learn haasvs1', await click('learn', 'haasvs1')); }
    const free = !r.busy.some(Boolean) && !r.running;
    // The printer first (it runs by itself), then the Haas while it prints
    if (r.ready.fdm && !ran.fdm && free && !r.mail.length) { ran.fdm = Date.now(); log('ACTION Run fdm', await click('run', 'fdm'), 'shelf=', JSON.stringify(r.shelf)); }
    if (r.ready.haasvs1 && !ran.haasvs1 && free && !r.mail.length && (ran.fdm && r.cycles.some(c => c.key === 'fdm'))) {
      ran.haasvs1 = Date.now(); await page.evaluate(() => { window.__wsHold = 'Cutting with flood'; });
      log('ACTION Run haasvs1 (hold for one look-only shot)', await click('run', 'haasvs1'), 'shelf=', JSON.stringify(r.shelf));
    }
    if (!held && (await page.evaluate(() => window.__wsHeld || null))) { held = true; await page.waitForTimeout(2000); await snap('haas-midcut'); await page.evaluate(() => { window.__wsHold = null; }); log('released hold'); }
    for (const c of r.cycles) {
      if (c.key === 'fdm' && !fdmStart) { fdmStart = Date.now(); log('CYCLE fdm started', JSON.stringify(c), 'made=', JSON.stringify(r.made), 'kept=', JSON.stringify(r.kept)); await snap('fdm-started'); }
      if (c.key === 'haasvs1' && !haasStart) { haasStart = Date.now(); log('CYCLE haas started', JSON.stringify(c), 'made=', JSON.stringify(r.made)); }
    }
    for (const m of r.made) if (!done[m]) { done[m] = Date.now(); log('MADE', m, 'after start (s):', Math.round((Date.now() - (/Haas/.test(m) ? haasStart : fdmStart)) / 1000), 'cycles=', JSON.stringify(r.cycles), 'kept=', JSON.stringify(r.kept)); await snap('made-' + m.replace(/\W+/g, '_').slice(0, 24)); }
    if (fdmStart && !reloaded && Date.now() - fdmStart > 30 * 60000) {
      reloaded = true; log('RELOAD while printing', JSON.stringify(r.cycles), 'made', JSON.stringify(r.made));
      await page.reload({ waitUntil: 'load', timeout: 120000 }); await page.waitForTimeout(20000); await install();
      const a = await pull(); log('AFTER-RELOAD', JSON.stringify({ cycles: a.cycles, made: a.made, panel: a.panel, mood: a.mood }));
    }
    if (Math.floor((Date.now() - T0) / 300000) !== Math.floor((Date.now() - T0 - 3000) / 300000)) log('STATUS', JSON.stringify({ mail: r.mail, reqs: r.reqs.map(x => x[2]), known: r.known, ready: r.ready, cycles: r.cycles, made: r.made, kept: r.kept, panel: r.panel, busy: r.busy }));
    if (r.made.some(m => /Haas/.test(m)) && r.made.some(m => /FDM/.test(m))) { log('BOTH DONE'); break; }
  }
  log('END jumps', jumps, 'pageerrors', JSON.stringify(errors.slice(0, 5)), 'consoleErr', JSON.stringify(consoleErr.filter(e => !/ERR_FAILED/.test(e)).slice(0, 5)));
  await browser.close();
})();
