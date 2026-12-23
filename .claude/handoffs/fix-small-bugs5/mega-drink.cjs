// A big build at 99 %, broken off for a drink, on High: does he go back and finish it? node mega-drink.cjs <site> foothill_bridge
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../scripts/'), SITE = process.argv[2], KEY = process.argv[3] || 'mjf'; process.argv[1] = D + 'all-jobs.cjs';
const src = fs.readFileSync(D + 'all-jobs.cjs', 'utf8'), { serve } = require(D + 'perf-lib.cjs'), { CLOCK } = require(D + 'solid-check.cjs'), L = require(D + 'all-jobs-list.cjs'), { chromium } = require('playwright');
const open = new Function('L', 'CLOCK', 'serve', src.slice(src.indexOf('const PAGE = '), src.indexOf('const one = ')) + '; return open;')(L, eval('(' + CLOCK.toString().replace("'kelo-graphics', 'fast'", "'kelo-graphics', 'high'") + ')'), serve);
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 200, hour: 9, prep: '' });
  page.on('console', m => { if (m.text().startsWith('P ')) console.log(m.text().slice(0, 240)); });
  await page.evaluate(async key => {
    const C = window.__clock, t0 = C.now, say = s => console.log('P ' + ((C.now - t0) / 1000).toFixed(0) + ' s ' + s); let last = '', a = null, p = null, err = '';
    (async () => { p = planFor('mega_' + key + '_1') || MEGA_BUILD_PLANS.find(q => q.mega.id === key); const r = await startProject(p.key); await free(); a = activeProject(); if (!a) throw new Error('not started ' + r); a.have = {}; (state.requestsToUser || []).forEach(q => { q.fulfilled = true; });
      allocateMaterials(p).forEach(x => { if (!x.item) state.belongings.push({ name: x.m.ask, category: 'tool', at: Date.now() }); }); if (typeof invalidateStoreCache === 'function') invalidateStoreCache(); const W = megaWork(a); W.carried = true; W.sessions = 1; W.workedMs = p.mega.hours * MEGA_HOUR_MS * 0.99 ; state.knownNeeds = Object.assign(state.knownNeeds || {}, { water: true, food: true });
      if (missingFor(p).tools.length) { state.toolInventory.push('A cordless drill'); if (typeof invalidateStoreCache === 'function') invalidateStoreCache(); } say('ready: missing ' + JSON.stringify(missingFor(p)).slice(0, 120) + ', ' + p.mega.hours + ' h, level ' + graphicsLevel); state.fullness = 90; state.health = 90; state.hydration = 45.3; })().catch(e => { err = e.stack; });
    while (!err && !(a && a.status === 'built') && C.now - t0 < 3600000) { await C.go(1000 / 30); const m = state.moodTitle.replace(/\d+%/, '%'); if (m !== last) { last = m; say(state.moodTitle + ' | water ' + state.hydration.toFixed(1) + (a && p ? ' done ' + (megaStageProgress(a, p).frac * 100).toFixed(1) : '') + ' @ ' + state.botPos.x.toFixed(0) + ',' + state.botPos.z.toFixed(0)); } }
    say(err || (a.status + ', water ' + state.hydration.toFixed(1) + ', ' + JSON.stringify(a.work)));
  }, KEY);
  console.log('errors', page.errs.length, page.errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
