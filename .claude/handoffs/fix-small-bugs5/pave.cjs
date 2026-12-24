// Paving with his own asphalt, the mix ready, to its end (BUG-391): node pave.cjs <site> [x,z,toX,toZ] [most game s]. Prints each new title or line he says, with where he and the truck are
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../scripts/'); process.argv[1] = D + 'all-jobs.cjs';
const [, , SITE, ROAD = '-46,-40,-46,-54', CAP = '2400'] = process.argv, src = fs.readFileSync(D + 'all-jobs.cjs', 'utf8'), a = src.indexOf('const PAGE = '), z = src.indexOf('const one = ');
const { serve } = require(D + 'perf-lib.cjs'), { CLOCK } = require(D + 'solid-check.cjs'), L = require(D + 'all-jobs-list.cjs'), { chromium } = require('playwright');
const open = new Function('L', 'CLOCK', 'serve', src.slice(a, z) + '; return open;')(L, CLOCK, serve);
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 200, hour: 9, prep: '' });
  page.on('console', m => { if (m.text().startsWith('P ')) console.log(m.text().slice(0, 260)); });
  const r = await page.evaluate(async ([road, cap]) => {
    const C = window.__clock; __put(4, -9); state.worldEdits = state.worldEdits.filter(e => e.type !== 'road'); const [x, z, toX, toZ] = road, e = { id: 'r1', type: 'road', x, z, toX, toZ, surface: 'gravel', at: Date.now() }; state.worldEdits.push(e); renderEdit(e);
    if (!hotMixName()) { state.belongings.unshift({ name: 'A load of hot-mix asphalt', category: 'material' }); invalidateStoreCache && invalidateStoreCache(); }
    const t0 = C.now, say = s => console.log('P ' + ((C.now - t0) / 1000).toFixed(0) + ' s ' + s), tr = findVehicle('truck'); say('mix: ' + hotMixName() + ', known ' + jobKnown('paving') + ', missing ' + missingForJob('paving').map(m => m.ask));
    let r = null, last = ''; paveWithOwnAsphalt().then(q => { r = String(q); }, q => { r = 'ERR ' + q.stack; });
    while (r === null && C.now - t0 < cap * 1000) { await C.go(1000 / 30); const s = state.moodTitle + ' | ' + state.speechBubble.slice(0, 90); if (s !== last) { last = s; say(s + ' @ ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1) + ' truck ' + tr.x.toFixed(1) + ',' + tr.z.toFixed(1)); } }
    return [r, e.surface, 'after ' + ((C.now - t0) / 1000).toFixed(0) + ' s', state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1), 'mix left: ' + hotMixName()];
  }, [ROAD.split(',').map(Number), +CAP]);
  console.log(r.join(' ; '), '; errors', page.errs.length, page.errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
