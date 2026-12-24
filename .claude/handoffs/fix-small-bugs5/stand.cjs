// How long he stands with empty hands: node stand.cjs <site> plant|bank (BUG-326, 327)
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../scripts/'), SITE = process.argv[2], KEY = process.argv[3] || 'mjf'; process.argv[1] = D + 'all-jobs.cjs';
const src = fs.readFileSync(D + 'all-jobs.cjs', 'utf8'), { serve } = require(D + 'perf-lib.cjs'), { CLOCK } = require(D + 'solid-check.cjs'), L = require(D + 'all-jobs-list.cjs'), { chromium } = require('playwright');
const open = new Function('L', 'CLOCK', 'serve', src.slice(src.indexOf('const PAGE = '), src.indexOf('const one = ')) + '; return open;')(L, CLOCK, serve);
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 200, hour: 9, prep: KEY === 'plant' ? '' : 'la' });
  page.on('console', m => { if (m.text().startsWith('P ')) console.log(m.text().slice(0, 240)); });
  await page.evaluate(async key => {
    const C = window.__clock, t0 = C.now, say = s => console.log('P ' + ((C.now - t0) / 1000).toFixed(0) + ' s ' + s); let done = false, last = '', bare = 0, most = 0;
    (async () => { let r; if (key === 'plant') r = await runBatchPlant('path', 'for the path'); else { walletEarn(3000, 'test', 'test'); laLifeNow.arrivedInAct = false; const a = LA_ACTIVITIES.find(q => /bank/i.test(q.key)); say('activity ' + a.key); r = await a.run(laWorld); } say('gives ' + JSON.stringify(r)); done = true; })().catch(e => { say('ERR ' + e.stack); done = true; });
    let p = { ...state.botPos }, still = 0; while (!done && C.now - t0 < 600000) { await C.go(1000 / 30); const m = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) > 0.003; p = { ...state.botPos }; still = m ? 0 : still + 1;
      if (still > 30 && !(keloReach && keloReach.fn) && !state.riding && !carriedObject) { bare++; most = Math.max(most, bare); } else bare = 0;
      if (state.moodTitle !== last) { say('(stood with empty hands up to ' + (most / 30).toFixed(0) + ' s) ' + state.moodTitle + ' @ ' + p.x.toFixed(1) + ',' + p.z.toFixed(1) + (state.riding ? ' riding' : '') + ' hands on: ' + Boolean(keloReach && keloReach.fn)); last = state.moodTitle; most = bare = 0; } }
    say('last title: stood with empty hands up to ' + (most / 30).toFixed(0) + ' s');
  }, KEY);
  console.log('errors', page.errs.length, page.errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
