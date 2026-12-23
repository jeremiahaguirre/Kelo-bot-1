// Trips of scripts/solid-check.cjs with their goals on clear ground and shifted a little, several times over: one end of one trip can hang on a centimetre, many cannot.
//   JOBS=2 node scripts/solid-shifted.cjs <siteDir> <out.json> v2b,v4d,v5a    (goals (30, -4) and (30, -8) lie in and beside the parked row-crop tractor: moved to (30, 1) and (30, -12))
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { run } = require('./solid-check.cjs'), { serve } = require('./perf-lib.cjs'), P = require('./solid-parts-vehicles.cjs');
const [SITE, OUT, WHAT] = process.argv.slice(2), SHIFT = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]], MOVE = { '30,-4': [30, 1], '30,-8': [30, -12] };
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, out = [], jobs = SHIFT.flatMap((s, i) => WHAT.split(',').map(n => [n, s, i])), good = l => /^true/.test(l.end || '');
  for (const n of WHAT.split(',')) P[n].arg.trips0 = P[n].arg.trips;
  await Promise.all(Array.from({ length: +process.env.JOBS || 2 }, async () => { const browser = await chromium.launch();
    while (jobs.length) { const [n, s, i] = jobs.shift(); P[n].arg.trips = P[n].arg.trips0.map(([v, ...g]) => [v, ...g.map(q => (q === 'home' ? q : (([x, z, ...r]) => [x + s[0], z + s[1], ...r])(MOVE[q.slice(0, 2).join()] || q)))]);
      const r = await run(browser, base, n).catch(e => ({ log: [], hits: [], fail: String(e).slice(0, 200) })), bad = r.hits.filter(h => !/^(seated|lying|boarding)/.test(h.how)).reduce((a, h) => a + h.s, 0); const L = r.log.filter(l => / to | home/.test(l.what));
      out.push({ n, i, done: L.filter(good).length, of: L.length, game: r.game, bad, not: L.filter(l => !good(l)).map(l => l.what + ' ' + String(l.end).slice(0, 60)) }); console.log(`${n} shift ${s}: ${L.filter(good).length} of ${L.length}, ${bad.toFixed(1)} s in things, ${r.game} game s ${r.fail || ''} ${out[out.length - 1].not.join('; ')}`); }
    await browser.close(); }));
  console.log(`TOTAL ${out.reduce((a, o) => a + o.done, 0)} of ${out.reduce((a, o) => a + o.of, 0)} trips, ${out.reduce((a, o) => a + o.bad, 0).toFixed(1)} s in things`); fs.writeFileSync(OUT, JSON.stringify(out)); srv.close(); process.exit(0);
})();
