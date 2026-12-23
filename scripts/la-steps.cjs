// The longest steps of the LA build (js/lamap.js laBuildWorldSteps), each on its own, and what each spends its time on.
//   node scripts/la-steps.cjs <site> [high|fast] [rounds]     JS time only, step after step with no frames between; nothing beside it on the machine
const path = require('path'), fs = require('fs'), { SourceMapConsumer } = require('source-map-js'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high', ROUNDS = '2'] = process.argv.slice(2), maps = {};
const name = f => { const file = f.url.split('/').pop(), p = path.join(SITE, 'js', file + '.map'); if (!(file in maps)) maps[file] = file && fs.existsSync(p) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(p, 'utf8'))) : null; const o = maps[file] && maps[file].originalPositionFor({ line: f.lineNumber + 1, column: f.columnNumber }); return (f.functionName || (o && o.name) || '(anon)') + (o && o.source ? ' ' + o.source + ':' + o.line : ''); };
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 3000 });
  await page.evaluate(async () => { decideNextAction = async () => {}; await ensureLaLoaded(); await new Promise(r => setTimeout(r, 6000)); window.__cal = function __cal() { const t = performance.now(); while (performance.now() - t < 20) {} return t; }; });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  for (let k = 0; k < Number(ROUNDS); k++) {
    await cdp.send('Profiler.start');
    const R = await page.evaluate(async () => { const cal = __cal(), out = [], steps = laBuildWorldSteps(); let r, W = null; laTrip.building = true; do { const t = performance.now(); r = steps.next(); out.push([t, performance.now() - t]); if (!W) W = r.value; } while (!r.done); laTrip.building = false; laWorldDispose(W); await new Promise(q => setTimeout(q, 1500)); return { cal, out }; });
    const P = (await cdp.send('Profiler.stop')).profile, N = new Map(P.nodes.map(n => [n.id, n])), up = new Map(); P.nodes.forEach(n => (n.children || []).forEach(c => up.set(c, n.id)));
    let t = P.startTime; const T = P.samples.map((s, i) => (t += P.timeDeltas[i]) / 1000), first = P.samples.findIndex(s => { for (let q = s; q; q = up.get(q)) if (N.get(q).callFrame.functionName === '__cal') return true; return false; }), off = T[first] - R.cal;
    const L = R.out.map((o, i) => ({ i, at: o[0], ms: o[1] })).sort((a, b) => b.ms - a.ms);
    console.log(`round ${k}: ${L.length} steps, ${R.out.reduce((a, o) => a + o[1], 0).toFixed(0)} ms, over 16 ms ${L.filter(l => l.ms > 16).length}, over 40 ms ${L.filter(l => l.ms > 40).length}`);
    for (const l of L.slice(0, 10)) { const tot = {}; let gc = 0;
      P.samples.forEach((s, i) => { const at = T[i] - off; if (at < l.at || at > l.at + l.ms) return; const d = (P.timeDeltas[i + 1] || 500) / 1000, seen = new Set(); if (/garbage/.test(N.get(s).callFrame.functionName)) gc += d; for (let q = s; q; q = up.get(q)) { const n = name(N.get(q).callFrame); if (!seen.has(n)) { seen.add(n); tot[n] = (tot[n] || 0) + d; } } });
      console.log(`  step ${l.i} ${l.ms.toFixed(0)} ms, gc ${gc.toFixed(0)}: ` + Object.entries(tot).filter(([n]) => !/^\(|laBuildWorldSteps/.test(n)).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(', ')); }
  }
  console.log('page errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
