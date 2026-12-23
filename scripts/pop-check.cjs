// What appears, vanishes or jumps in his sight: plays the same parts of the game on the same clock as scripts/solid-check.cjs (its `run`, with
// scripts/pop-page.js as the page's side) and lists every drawn thing near him that is suddenly there, gone or somewhere else.
//   npm run build:site && node scripts/pop-check.cjs [part,part|all] [out.json]     (SITE=<_site>, JOBS=2 side by side, TOP=60)
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.join(__dirname, 'solid-check.cjs'), src = fs.readFileSync(file, 'utf8');
if (!src.includes("'solid-page.js'")) throw new Error('solid-check.cjs has changed: no solid-page.js in it');
const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
// (solid-page-out.js belongs to solid-page.js: with this page's side it stopped every part at once; and the parts are solid-check.cjs's own list)
m._compile(src.replace("'solid-page.js'", "'pop-page.js'").replace("page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page-out.js'), 'utf8'))", '0') + '\nmodule.exports.PARTS = PARTS;', file);
const { run } = m.exports, PARTS = m.exports.PARTS, { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
// More parts of its own: every machine's job a few at a time, and free will for ten game minutes with other dice each time
const { job, KEYS } = { job: PARTS.jobs1.play, KEYS: ['sla', 'fdm', 'pcbmill', 'laser', 'garage', 'plasma', 'migtig', 'glassstudio', 'woodshop', 'woodturning', 'haasvs1', 'altmill', 'mjf', 'edm', 'polyjet', 'ded'] };
KEYS.forEach(k => { PARTS['job-' + k] = { play: job, arg: { jobs: [k] }, extra: true }; });
const live = async ({ step, wait }) => { for (let i = 0; i < 20; i++) await step('free will', () => wait(30000), 40000); };
for (let i = 1; i <= 6; i++) PARTS['live' + i] = { play: live, arg: { freeWill: true }, seed: 100 + i * 17, max: 100, extra: true };
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'));
(async () => {
  const ask = process.argv[2] || 'all', todo = ask === 'all' ? Object.keys(PARTS).filter(n => !PARTS[n].extra) : ask.split(',').flatMap(a => (PARTS[a] ? [a] : Object.keys(PARTS).filter(n => n.startsWith(a)))), out = [];
  const srv = await serve(SITE), base = `http://127.0.0.1:${srv.address().port}`;
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 2, todo.length) }, async () => {
    const browser = await chromium.launch();
    while (todo.length) {
      const n = todo.shift(); let r;
      try { r = await run(browser, base, n); } catch (e) { r = { name: n, fail: String(e.message || e).slice(0, 300), hits: [], errors: [], log: [] }; }
      out.push(r);
      console.log(`${n}: ${r.hits.length} kinds, ${r.hits.reduce((a, h) => a + h.n, 0)} times; ${r.game} game s in ${r.real} s, ${r.walked} m walked; page errors ${r.errors.length} ${r.errors[0] || ''} ${r.fail || ''}`);
      if (process.env.LOG) r.log.forEach(l => console.log(`   ${l.s} s ${l.what}: ${l.end}`));
    }
    await browser.close();
  }));
  const by = new Map();
  for (const r of out) for (const h of r.hits) { const k = h.kind + '|' + h.what.replace(/\d+/g, '#'), e = by.get(k); if (e) { e.n += h.n; e.m = Math.min(e.m, h.m); e.steps.add(h.step); } else by.set(k, { ...h, steps: new Set([h.step]) }); }
  const list = [...by.values()].sort((a, b) => b.n - a.n), kinds = {};
  list.forEach(h => { kinds[h.kind] = (kinds[h.kind] || 0) + h.n; });
  console.log('TOTAL ' + JSON.stringify(kinds));
  list.slice(0, +process.env.TOP || 60).forEach(h => console.log(`${h.n}x ${h.kind} ${h.extra} ${h.what} | ${h.size.join('x')} m, ${h.m} m off${h.inside ? ', inside' : ''} at ${h.at} | ${[...h.steps].slice(0, 2).join('; ')} | ${String(h.title).slice(0, 50)}`));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
  srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
