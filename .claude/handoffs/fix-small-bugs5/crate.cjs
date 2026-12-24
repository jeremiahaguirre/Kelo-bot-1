// A Post Office crate by forklift right after another pallet (BUG-409): node crate.cjs <site>
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../scripts/'); process.argv[1] = D + 'all-jobs.cjs';
const SITE = process.argv[2], src = fs.readFileSync(D + 'all-jobs.cjs', 'utf8'), a = src.indexOf('const PAGE = '), z = src.indexOf('const one = ');
const { serve } = require(D + 'perf-lib.cjs'), { CLOCK } = require(D + 'solid-check.cjs'), L = require(D + 'all-jobs-list.cjs'), { chromium } = require('playwright');
const open = new Function('L', 'CLOCK', 'serve', src.slice(a, z) + '; return open;')(L, CLOCK, serve);
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 200, hour: 9, prep: '' });
  page.on('console', m => { if (m.text().startsWith('P ')) console.log(m.text().slice(0, 260)); });
  const r = await page.evaluate(async () => {
    const C = window.__clock, t0 = C.now, v = theForklift(), say = s => console.log('P ' + ((C.now - t0) / 1000).toFixed(0) + ' s ' + s), out = []; let last = '', done = false; __put(4, -9);
    (async () => { for (const [n, f] of [['a pallet moved', () => forkliftMovePallet()], ['the crate', () => forkliftFetchPoCrate()], ['the crate again', () => forkliftFetchPoCrate()]]) {
      if (n === 'the crate' && !state.poCrate) { poCratePadPut('milling blanks', 'milling blanks'); await wait(500); } v.charge = Math.max(v.charge || 0, 80); await free(); const t = C.now; let r = await f(); r = typeof r === 'object' ? JSON.stringify(r) : r; out.push(n + ': ' + r + ' ' + ((C.now - t) / 1000).toFixed(0) + ' s, crate on the pad ' + Boolean(state.poCrate) + ', on the forks ' + v.flCrate + ', ' + state.speechBubble.slice(0, 80)); say(out.at(-1)); } done = true; })().catch(e => { out.push('ERR ' + e.stack); done = true; });
    while (!done && C.now - t0 < 1500000) { await C.go(1000 / 30); const s = state.moodTitle; if (s !== last) { last = s; say(s + ' @ ' + v.x.toFixed(1) + ',' + v.z.toFixed(1) + ' ' + v.rotY.toFixed(2)); } } return out; });
  console.log(r.join(' ; '), '; errors', page.errs.length, page.errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
