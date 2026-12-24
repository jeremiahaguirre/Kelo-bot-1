// machine-twice.cjs <site> <key>: a job at an unattended machine, collected to its end, the list of machines still running printed at every change (BUG-238, 271)
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../scripts/'), SITE = process.argv[2], KEY = process.argv[3] || 'mjf'; process.argv[1] = D + 'all-jobs.cjs';
const src = fs.readFileSync(D + 'all-jobs.cjs', 'utf8'), { serve } = require(D + 'perf-lib.cjs'), { CLOCK } = require(D + 'solid-check.cjs'), L = require(D + 'all-jobs-list.cjs'), { chromium } = require('playwright');
const open = new Function('L', 'CLOCK', 'serve', src.slice(src.indexOf('const PAGE = '), src.indexOf('const one = ')) + '; return open;')(L, CLOCK, serve);
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 200, hour: 9, prep: '' });
  page.on('console', m => { if (m.text().startsWith('P ')) console.log(m.text().slice(0, 240)); });
  await page.evaluate(async key => {
    const C = window.__clock, t0 = C.now, say = s => console.log('P ' + ((C.now - t0) / 1000).toFixed(0) + ' s ' + s), w = workshopState(), def = WORKSHOP_MACHINES[key]; let done = false, last = '';
    w.kept = w.kept || {}; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; for (const k of jobNeeds(def, {})) { const q = WORKSHOP_SUPPLIES[k]; if (q && !supplyOwned(k)) { state.toolInventory.push(q.ask); w.kept[q.ask.toLowerCase()] = 1; } } wsHeavyForJob(def, {}).forEach(h => { wsUpstairs()[h.name.toLowerCase()] = 1; });
    const tick = wsCycleTick; const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); __put(o.x, o.z);
    (async () => { for (let n = 1; n <= 1; n++) { let r = await runMachineJob(key, {}); say('job ' + n + ' gives ' + JSON.stringify(r) + ' cycles ' + JSON.stringify(w.cycles.map(c => c.title + '/' + c.stopIdx)) + ' says ' + state.speechBubble); await free();
      for (let i = 0; i < 8 && w.cycles.length; i++) { w.cycles.forEach(c => { if (c.alone) c.startAt = Date.now() - c.durMs - 1000; }); const had = w.cycles.length; await wait(1000); if (!keloIsFree()) await free(600); if (w.cycles.length && w.cycles.length >= had) { r = await wsCollectCycle(w.cycles[0]); say('collect gives ' + r + ', ' + w.cycles.length + ' left'); await free(300); } }
      say('after job ' + n + ': ' + JSON.stringify(w.log.slice(0, 2).map(l => [l.what, l.ok])) + ' ' + w.cycles.length + ' cycles'); } done = true; })().catch(e => { say('ERR ' + e.stack); done = true; });
    while (!done && C.now - t0 < 2400000) { for (const c of w.cycles) if (!c.alone && c.durMs - (c.doneMs || 0) > 6000) c.doneMs = c.durMs - 6000; await C.go(1000 / 30); { const q = w.cycles.map(c => c.title + (c.alone ? ' alone' : ' by hand')).join(' + '); if (q !== window.__cq) { window.__cq = q; say('LIST ' + (q || 'empty')); } } if (state.moodTitle !== last) { last = state.moodTitle; say(last); } }
  }, KEY);
  console.log('errors', page.errs.length, page.errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
