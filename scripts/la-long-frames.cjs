// The longest frames in LA and what runs in them (the drawing on the card left out): node scripts/la-long-frames.cjs <siteDir> [high|balanced|fast] [street|beach] [seconds=20]
const path = require('path'), fs = require('fs'), { serve, boot, levelOf } = require('./perf-lib.cjs'), { SourceMapConsumer } = require('source-map-js');
const [SITE, LEVEL = 'high', AREA = 'street', SEC = '20'] = process.argv.slice(2), EYES = { street: [[0, 14, 3], [-60, 12, 2]], beach: [[-250, 40, 4], [-200, 0, 3]] }; levelOf(LEVEL);
const maps = {}, name = f => { if (!f.url) return f.functionName || '(program)'; const file = path.join(SITE, 'js', f.url.split('/').pop().split('?')[0] + '.map'); if (!(file in maps)) maps[file] = fs.existsSync(file) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(file, 'utf8'))) : null; const o = maps[file] && maps[file].originalPositionFor({ line: f.lineNumber + 1, column: f.columnNumber }); return `${f.functionName || 'anon'}${o && o.source ? ' ' + o.source.split('/').pop() + ':' + o.line : ''}`; };
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 1000, seed: 7 });
  await page.evaluate(async ([a, b]) => {
    decideNextAction = async () => {}; state.isBusy = true; await ensureLaLoaded(); if (typeof laScrubLoad === 'function') await Promise.all([laRoofKitLoad(), laScrubLoad()]); laSetUnlocked(true, 'test'); laSceneEnter(); laShowLayers(true);
    const p = q => new THREE.Vector3(LA_ORIGIN.x + q[0], laGroundLocal(q[0], q[1]) + q[2], LA_ORIGIN.z + q[1]), e = p(a), t = p(b); exploreCameraUpdate = () => { camera.position.copy(e); controls.target.copy(t); camera.lookAt(t); camera.updateMatrixWorld(); return true; };
    window.__rows = []; const an = animateDiorama; animateDiorama = function (...q) { state.isBusy = true; const s = performance.now(); try { return an.apply(this, q); } finally { __rows.push([s, performance.now()]); } };
  }, EYES[AREA]);
  await page.waitForTimeout(12000);
  const c = await page.context().newCDPSession(page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 250 });
  await c.send('Profiler.start'); await page.evaluate(() => { __rows.length = 0; window.__t0 = performance.now(); (function __mark() { const t = performance.now(); while (performance.now() - t < 12); })(); window.__t1 = performance.now(); });
  await page.waitForTimeout(+SEC * 1000); const { profile: P } = await c.send('Profiler.stop'), { rows, t0 } = await page.evaluate(() => ({ rows: __rows, t0: __t0 }));
  const N = new Map(P.nodes.map(n => [n.id, n])); P.nodes.forEach(n => (n.children || []).forEach(k => { N.get(k).up = n; }));
  let t = P.startTime / 1000; const at = P.samples.map((s, i) => (t += (P.timeDeltas[i] || 0) / 1000)), k = P.samples.findIndex(s => N.get(s).callFrame.functionName === '__mark'), off = at[k] - t0;
  const d = rows.map(r => r[1] - r[0]), sorted = d.slice().sort((x, y) => x - y); console.log(`${LEVEL} ${AREA}: ${d.length} frames, median ${sorted[d.length >> 1].toFixed(1)}, 99 of 100 under ${sorted[Math.floor(d.length * .99)].toFixed(1)}, longest ${sorted.slice(-6).map(v => v.toFixed(0)).join(' ')} ms; errors ${errors.length}`);
  rows.map((r, i) => [r, d[i], i]).sort((x, y) => y[1] - x[1]).slice(0, 6).forEach(([r, ms, i]) => {
    const T = new Map(), S = new Map(); at.forEach((a, j) => { if (a < r[0] + off || a > r[1] + off) return; const w = (P.timeDeltas[j] || 0) / 1000, seen = new Set(); let n = N.get(P.samples[j]); const s = name(n.callFrame); S.set(s, (S.get(s) || 0) + w); for (; n; n = n.up) { const q = name(n.callFrame); if (!seen.has(q)) { seen.add(q); T.set(q, (T.get(q) || 0) + w); } } });
    const top = (M, m) => [...M].sort((x, y) => y[1] - x[1]).slice(0, m).map(q => q[0] + ' ' + q[1].toFixed(1)).join(' | '); console.log(`#${i} at ${((r[0] - t0) / 1000).toFixed(1)} s: ${ms.toFixed(1)} ms\n   all: ${top(T, 22)}\n   self: ${top(S, 7)}`);
  });
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
