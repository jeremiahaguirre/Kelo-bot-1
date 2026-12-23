// Does he get to the snow blower from anywhere (BUG-370)? In snow he sets off for it from many places, takes hold, lets go: node blower.cjs <site> [seed]
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../scripts/'), [, , SITE, SEED = '7'] = process.argv; process.argv[1] = D + 'all-jobs.cjs';
const src = fs.readFileSync(D + 'all-jobs.cjs', 'utf8').replace('addInitScript(CLOCK, 7)', 'addInitScript(CLOCK, ' + +SEED + ')'), { serve } = require(D + 'perf-lib.cjs'), { CLOCK } = require(D + 'solid-check.cjs'), L = require(D + 'all-jobs-list.cjs'), { chromium } = require('playwright');
const open = new Function('L', 'CLOCK', 'serve', src.slice(src.indexOf('const PAGE = '), src.indexOf('const one = ')) + '; return open;')(L, CLOCK, serve);
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 15, hour: 11, prep: '' });
  const r = await page.evaluate(async () => {
    const C = window.__clock, out = []; for (const n of ['A battery snow blower', 'A snow shovel', 'A pair of leather work gloves']) if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'tool', at: Date.now() });
    let done = false; (async () => { await wait(1500); const M = choreMachines.blower; if (!M) throw new Error('no blower'); out.push('blower at ' + M.x.toFixed(1) + ',' + M.z.toFixed(1)); state.isBusy = true;
      for (const [x, z] of [[4, -9], [-20, 3], [-10.9, -8.9], [-6, -11], [-14, -16], [0, -16], [12, 2], [-26, -8], [-8, -12.5], [20, -6], [-17, -10], [2, -13]]) { __put(x, z); await wait(300); const t = C.now, ok = await choreGrab(M); out.push([x, z] + ' from ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1) + ' ' + ok + ' ' + ((C.now - t) / 1000).toFixed(0) + ' s'); if (ok) { choreRelease(M, 'shelter'); await wait(400); } } done = true; })().catch(e => { out.push('ERR ' + e.stack); done = true; });
    while (!done && C.now < 1500000) await C.go(1000 / 30); return out; });
  console.log(r.join('\n'), '\nerrors', page.errs.length, page.errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
