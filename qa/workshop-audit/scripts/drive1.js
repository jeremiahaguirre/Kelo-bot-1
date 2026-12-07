// Drive a 3D-print job end to end through the player's UI only. Observers: a 100 ms in-page sampler and a showToast wrapper (record only).
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/drive1';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
let T0 = Date.now();
(async () => {
  const MACHINE = process.argv[2] || 'fdm';
  const LIMIT = +(process.argv[3] || 1500) * 1000;
  const { browser, page, errors, consoleErr } = await open({ dsf: 2, w: 960, h: 600 });
  T0 = Date.now();
  await page.waitForTimeout(15000);
  await page.evaluate(() => {
    window.__S = []; window.__T = []; window.__D = 0;
    const ot = window.showToast; window.showToast = function (m, ...r) { window.__T.push([Date.now(), String(m)]); return ot.call(this, m, ...r); };
    setInterval(() => { const p = state.botPos; window.__S.push([Date.now(), +p.x.toFixed(2), +p.z.toFixed(2), +(state.botPos.y || 0).toFixed(2), state.moodTitle, state.isPracticing ? 1 : 0, (typeof workshopJobRunning !== 'undefined' && workshopJobRunning) ? workshopJobRunning.key : '', state.currentLocKey]); }, 100);
  });
  let shot = 0;
  const snap = async (name) => { try { await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`, timeout: 120000 }); log('shot', name); } catch (e) { log('shotfail', name, String(e).slice(0, 80)); } };
  const pull = async () => page.evaluate(() => { const s = window.__S; window.__S = []; const t = window.__T; window.__T = []; return { s, t, mood: state.moodTitle, speech: state.speechBubble, mail: state.mailbox.map(m => m.name), reqs: state.requestsToUser.filter(r => !r.fulfilled && !r.declined).map(r => [r.id, r.requestedGear]), known: Object.keys(workshopState().known), made: workshopState().made.map(m => m.name), log: workshopState().log, diary: state.diaryEntries.slice(0, 3).map(d => d.mood + ' | ' + String(d.text).slice(0, 160)), running: typeof workshopJobRunning !== 'undefined' && workshopJobRunning, printer: JSON.stringify({ setUp: printerState().setUp, prints: printerState().prints, spools: printerState().spools.length }), busy: [state.isBusy, state.isPracticing, state.isCollectingMail, state.isBrowsing] }; });
  let phase = 'pickup', lastMood = '', moods = [], lastPos = null, jumps = [], sent = new Set(), learnClicked = false, runClicked = 0, lastBell = 0, lastRun = 0;
  const all = [];
  while (Date.now() - T0 < LIMIT) {
    await page.waitForTimeout(2000);
    const r = await pull();
    for (const s of r.s) {
      all.push(s);
      if (lastPos && s[0] - lastPos[0] < 400) { const d = Math.hypot(s[1] - lastPos[1], s[2] - lastPos[2]); if (d > 2.5) { jumps.push([s[0] - T0, d.toFixed(1), lastPos.slice(1, 3), s.slice(1, 3), s[4]]); log('JUMP', d.toFixed(1), JSON.stringify(lastPos.slice(1, 3)), '->', JSON.stringify(s.slice(1, 3)), s[4]); } }
      lastPos = s;
    }
    for (const t of r.t) log('TOAST', t[1]);
    if (r.mood !== lastMood) { log('MOOD', r.mood, '| SAY', String(r.speech).slice(0, 140)); lastMood = r.mood; moods.push([Date.now() - T0, r.mood]); }
    // Jeremiah's actions (UI only)
    if (r.mail.length && Date.now() - lastBell > 60000 && !r.busy.some(Boolean)) { lastBell = Date.now(); await page.evaluate(() => ringPostOfficeBell()); log('ACTION bell; mail=', JSON.stringify(r.mail)); }
    for (const [id, gear] of r.reqs) {
      if (sent.has(id)) continue;
      const ok = await page.evaluate(id => { const m = document.getElementById('sideMenu'); if (m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); document.querySelector('[data-tab="requests"]').click(); renderAllUI(); const b = document.querySelector(`.deliver-request-btn[data-req-id="${id}"]`); if (!b) return false; b.click(); return true; }, id);
      await page.evaluate(() => { const m = document.getElementById('sideMenu'); if (!m.classList.contains('translate-x-full')) document.getElementById('btnToggleMenu').click(); }); log('ACTION send request', gear, ok ? 'clicked Send' : 'NO BUTTON'); if (ok) sent.add(id);
    }
    if (!learnClicked && r.printer.includes('"setUp":true') || (!learnClicked && Date.now() - T0 > 240000)) {
      const ok = await page.evaluate(k => { renderWorkshopBrain(); const b = document.querySelector(`button[data-ws-act="learn"][data-ws-key="${k}"]`); if (!b) return 'nobtn'; b.click(); return 'clicked'; }, MACHINE);
      log('ACTION Learn', MACHINE, ok); learnClicked = true;
    }
    if (learnClicked && r.known.includes(MACHINE) && !r.running && Date.now() - lastRun > 90000 && runClicked < 6 && !r.mail.length) {
      const ok = await page.evaluate(k => { renderWorkshopBrain(); const b = document.querySelector(`button[data-ws-act="run"][data-ws-key="${k}"]`); if (!b) return 'nobtn'; b.click(); return 'clicked'; }, MACHINE);
      lastRun = Date.now(); runClicked++; log('ACTION Run', MACHINE, ok, 'known=', r.known.join(','));
    }
    if (r.running && !fs.existsSync(`${OUT}/running-${runClicked}`)) { fs.writeFileSync(`${OUT}/running-${runClicked}`, ''); await snap('running-start'); }
    if (r.made.length) { log('MADE', JSON.stringify(r.made), 'LOG', JSON.stringify(r.log)); log('DIARY', JSON.stringify(r.diary)); await snap('made'); break; }
    if (Math.floor((Date.now() - T0) / 60000) !== Math.floor((Date.now() - T0 - 2000) / 60000) && Math.floor((Date.now() - T0) / 60000) % 3 === 1) { log('STATUS', JSON.stringify({ mail: r.mail, reqs: r.reqs, known: r.known, printer: r.printer, busy: r.busy, running: r.running })); if (Math.floor((Date.now() - T0) / 60000) % 6 === 1) await snap('t' + Math.round((Date.now() - T0) / 60000) + 'm'); }
  }
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(all));
  fs.writeFileSync(OUT + '/moods.json', JSON.stringify(moods));
  log('JUMPS', jumps.length, 'pageerrors', JSON.stringify(errors.slice(0, 5)), 'consoleErr', JSON.stringify(consoleErr.slice(0, 5)));
  await browser.close();
})();
