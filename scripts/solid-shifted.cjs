// Trips of scripts/solid-check.cjs with their goals (a haul, a tow: where it starts) shifted by 1 u, five times over: one end of one trip can hang on a centimetre, many cannot.
//   JOBS=2 node scripts/solid-shifted.cjs <siteDir> <out.json> v2b,v4d,v7
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { serve } = require('./perf-lib.cjs'), P = require('./solid-parts-vehicles.cjs');
const [SITE, OUT, WHAT] = process.argv.slice(2), jobs = [];
// (each a part of its own, made before the checker reads the parts)
[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z], i) => WHAT.split(',').forEach(n => { const a = P[n].arg, by = q => (q === 'home' ? q : [q[0] + x, q[1] + z, ...q.slice(2)]), k = `${n}~${i}`;
  P[k] = { ...P[n], arg: { ...a, ...(a.from ? { from: by(a.from) } : {}), ...(a.trips ? { trips: a.trips.map(([v, ...g]) => [v, ...g.map(by)]) } : {}) } }; jobs.push([k, `${n} shifted ${x}, ${z}`]); }));
const { run } = require('./solid-check.cjs'), good = l => /^true/.test(l.end || '');
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, out = [];
  await Promise.all(Array.from({ length: +process.env.JOBS || 2 }, async () => { const browser = await chromium.launch();
    while (jobs.length) { const [k, what] = jobs.shift(), r = await run(browser, base, k).catch(e => ({ log: [], hits: [], fail: String(e).slice(0, 200) })), s = r.hits.filter(h => !/^(seated|lying|boarding)/.test(h.how)).reduce((a, h) => a + h.s, 0), L = r.log.filter(l => / to | home|hauled|towed/.test(l.what));
      out.push({ what, done: L.filter(good).length, of: L.length, s }); console.log(`${what}: ${L.filter(good).length} of ${L.length}, ${s.toFixed(1)} s in things, ${r.game} game s ${r.fail || ''} ${L.filter(l => !good(l)).map(l => l.what + ' ' + String(l.end).slice(0, 90)).join('; ')}`); }
    await browser.close(); }));
  const T = k => out.reduce((a, o) => a + o[k], 0); console.log(`TOTAL ${T('done')} of ${T('of')} trips, ${T('s').toFixed(1)} s in things`); fs.writeFileSync(OUT, JSON.stringify(out)); srv.close(); process.exit(0);
})();
