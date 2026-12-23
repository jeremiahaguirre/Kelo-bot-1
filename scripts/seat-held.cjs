// BUG-259: what he sits or lies on, does he get onto it? Parts of scripts/solid-check.cjs (default: all he does in Los Angeles), and in every frame in which he sits or
// lies how far js/solid.js moves him off the place he was put: over 1 cm is said, with the place; and the longest solidFrame.   JOBS=3 node scripts/seat-held.cjs <site> [parts]
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { run } = require('./solid-check.cjs'), PARTS = { ...require('./solid-parts.cjs'), ...require('./solid-parts-out.cjs') };
const [SITE, ASK = 'lado-'] = process.argv.slice(2), names = ASK.split(',').flatMap(a => (PARTS[a] ? [a] : Object.keys(PARTS).filter(n => n.startsWith(a))));
const watch = () => window.addEventListener('load', () => {
  const f = window.solidFrame, sits = new Set(['sit', 'read', 'type', 'eat', 'sitGround', 'sleep', 'doze']), T = window.__seats = {}; if (!f) return;
  window.solidFrame = function () {
    const q = keloClip.req, on = keloGroup && sits.has(q) && !state.riding, p = on && keloGroup.position, x = p && p.x, z = p && p.z, t = window.__clock.real(), r = f.apply(this, arguments), ms = window.__clock.real() - t, L = window.__slow = window.__slow || { n: 0, ms: 0, step: '' };
    if (ms > 30) L.n++; if (ms > L.ms) { L.ms = ms; L.step = String(window.__solid && window.__solid.step || 'loading').slice(0, 50); }
    if (on) { const k = q + ' | ' + String(window.__solid && window.__solid.step || '').slice(0, 50), S = T[k] = T[k] || { frames: 0, off: 0, sum: 0, at: '', what: '' }, d = Math.hypot(p.x - x, p.z - z) * 100 / 1.6; S.frames++; S.sum += d; if (d > S.off) { S.off = d; S.at = [x, z].map(v => v.toFixed(2)).join(); const h = solid.hit; S.what = h ? String(h.name || (h.o && h.o.name) || (h.mesh && h.mesh.name) || Object.keys(h).join()).slice(0, 60) : ''; } }
    return r;
  };
});
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, todo = names.slice(); let held = 0; console.log(names.length + ' parts, ' + SITE);
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 3, todo.length) }, async () => {
    const browser = await chromium.launch(); let seats = null, slow = null;
    const with_ = { newContext: async o => { const c = await browser.newContext(o); await c.addInitScript(watch); const close = c.close.bind(c); c.close = async () => { [seats, slow] = await c.pages()[0].evaluate(() => [window.__seats, window.__slow]).catch(() => [null, null]); return close(); }; return c; } };
    while (todo.length) { const n = todo.shift(); seats = null; let r; try { r = await run(with_, base, n); } catch (e) { console.log(`${n}: FAIL ${String(e.message || e).slice(0, 200)}`); continue; }
      const l = Object.entries(seats || {}); held += l.filter(([, s]) => s.off > 1).length;
      console.log(`${n}: ${r.log.map(q => `${q.what} ${q.s} s: ${q.end}`).join('; ').slice(0, 200)}; page errors ${r.errors.length}${slow ? `; solidFrame longest ${slow.ms.toFixed(0)} ms (${slow.step}), over 30 ms ${slow.n} x` : ''}${r.fail ? ' FAIL ' + r.fail : ''}`);
      l.forEach(([k, s]) => console.log(`   ${s.off > 1 ? 'HELD OFF' : 'on it'}  ${k}: ${s.frames} frames, most ${s.off.toFixed(1)} cm, all together ${s.sum.toFixed(0)} cm${s.off > 1 ? `, put at ${s.at}, by ${s.what}` : ''}`)); }
    await browser.close();
  }));
  console.log(`${held} seats he is held off`); srv.close(); process.exit(0);
})();
