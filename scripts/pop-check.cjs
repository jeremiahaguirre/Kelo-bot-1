// What appears, vanishes or jumps in his sight: plays the same parts of the game on the same clock as scripts/solid-check.cjs (its `run`, with
// scripts/pop-page.js as the page's side) and lists every drawn thing near him that is suddenly there, gone or somewhere else.
//   npm run build:site && node scripts/pop-check.cjs [part,part|all] [out.json]     (SITE=<_site>, JOBS=2 side by side, TOP=60)
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.join(__dirname, 'solid-check.cjs'), src = fs.readFileSync(file, 'utf8');
if (!src.includes("'solid-page.js'")) throw new Error('solid-check.cjs has changed: no solid-page.js in it');
// The same run every time: a fixed day, dice of its own for everything, and a clock that stands still while anything is still coming in, from the first moment
const EVEN = `
  { let r = seed * 7 + 1; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
    crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(rnd() * 4294967296); return a; };
    crypto.randomUUID = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(rnd() * 16).toString(16));
    window.requestIdleCallback = f => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 8 }), 20); window.cancelIdleCallback = i => window.clearTimeout(i);
    let wait = 0, due = []; const till = p => { wait++; const off = () => { wait--; }; p.then(off, off); return p; };
    // (what comes in is handed on in the order it was asked for, once all of it is there: the network's own order is never the same twice)
    const turn = p => new Promise((ok, no) => { const e = { go: null }; due.push(e); till(p).then(v => { e.go = () => ok(v); }, x => { e.go = () => no(x); }); });
    const F = window.fetch.bind(window); window.fetch = (...a) => turn(F(...a).then(q => { for (const k of ['json', 'text', 'arrayBuffer', 'blob']) { const o = q[k].bind(q); q[k] = () => turn(o()); } return q; }));
    const B = window.createImageBitmap; if (B) window.createImageBitmap = (...a) => turn(B.apply(window, a));
    const D = window.HTMLImageElement.prototype, src = Object.getOwnPropertyDescriptor(D, 'src');
    Object.defineProperty(D, 'src', { ...src, set(v) { if (v) till(new Promise(k => { this.addEventListener('load', k, { once: true }); this.addEventListener('error', k, { once: true }); st(k, 5000); })); src.set.call(this, v); } });
    const X = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (...a) { till(new Promise(k => this.addEventListener('loadend', k, { once: true }))); return X.apply(this, a); };
    const R = ReadableStreamDefaultReader.prototype.read; ReadableStreamDefaultReader.prototype.read = function (...a) { return turn(R.apply(this, a)); };
    C.waits = () => wait;
    C.quiet = async () => { for (let ok = 0, n = 0; ok < 3 && n < 20000; n++) { if (wait > 0) { ok = 0; await C.wait(1); continue; } if (due.length) { ok = 0; const d = due; due = []; for (const e of d) { if (e.go) e.go(); else due.push(e); await null; } } else ok++; await breathe(); } };
    const go = C.go; C.go = async ms => { await C.quiet(); await go(ms); };
  }`;
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('solid-check.cjs has changed: ' + a.slice(0, 60)); return t.replace(a, () => b); };
let text = swap(src, "'solid-page.js'", "'pop-page.js'");
text = swap(text, 'D0 = RD.now()', 'D0 = 1797940800000');   // (22 December 2026, noon in Kelowna's winter)
text = swap(text, '  (async function pump()', EVEN + '\n  (async function pump()');
// (the start: the same steps too, and the page itself says when it is loaded)
text = swap(text, 'const r = real(); await C.go(Math.min(50, Math.max(4, r - last))); last = r;', "if (document.readyState !== 'complete') { await C.wait(5); continue; } await C.go(1000 / 30); C.ready = (C.ready || 0) + 1; if (C.ready > 30 && typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof realModelQueue !== 'undefined' && realModelQueue.length === 0 && realModelLoading === 0) C.hand = true;");
// (asked from out here: a page whose clock stands still answers no polling of its own)
text = text.replace(/  await page\.waitForFunction\([^\n]*\n/, () => "  for (let i = 0; ; i++) { if (await page.evaluate(() => window.__clock.hand)) break; if (i > 900) throw new Error('not loaded after 90 s'); await new Promise(r => setTimeout(r, 100)); }\n");
if (text.includes('waitForFunction')) throw new Error('solid-check.cjs has changed: waitForFunction');
const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
m._compile(text, file);
const { run, CLOCK } = m.exports, PARTS = require('./solid-parts.cjs'), { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
// More parts of its own: every machine's job a few at a time, and free will for ten game minutes with other dice each time
const { job, KEYS } = { job: PARTS.jobs1.play, KEYS: ['sla', 'fdm', 'pcbmill', 'laser', 'garage', 'plasma', 'migtig', 'glassstudio', 'woodshop', 'woodturning', 'haasvs1', 'altmill', 'mjf', 'edm', 'polyjet', 'ded'] };
KEYS.forEach(k => { PARTS['job-' + k] = { play: job, arg: { jobs: [k] }, extra: true }; });
const live = async ({ step, wait }) => { for (let i = 0; i < 20; i++) await step('free will', () => wait(30000), 40000); };
for (let i = 1; i <= 6; i++) PARTS['live' + i] = { play: live, arg: { freeWill: true }, seed: 100 + i * 17, max: 100, extra: true };
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'));
module.exports = { CLOCK, run };
if (require.main === module) (async () => {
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
  const known = {}; for (const r of out) for (const k in r.known || {}) known[k] = (known[k] || 0) + r.known[k];
  console.log('TOTAL ' + list.reduce((a, h) => a + h.n, 0) + ' ' + JSON.stringify(kinds) + '; known and harmless ' + JSON.stringify(known));
  list.slice(0, +process.env.TOP || 60).forEach(h => console.log(`${h.n}x ${h.kind} ${h.extra} ${h.what} | ${h.size.join('x')} m, ${h.m} m off${h.inside ? ', inside' : ''} at ${h.at} | ${[...h.steps].slice(0, 2).join('; ')} | ${String(h.title).slice(0, 50)}`));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
  srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
