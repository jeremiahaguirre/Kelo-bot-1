// How long LA takes to build, two builds in turns on one machine (alone on it: nothing else running):
//   node scripts/la-build-time.cjs <site before> <site now> [builds each, 8] [fast|balanced|high] [--profile]
// Both pages stand still (no frames drawn); every step of laBuildWorldSteps is timed. The total, the longest step, each
// builder's own time, and with --profile what the script did in each function (its own time, a build).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), SITES = args.slice(0, 2), N = +(args[2] || 8), GFX = args[3] || 'high', PROFILE = process.argv.includes('--profile');
require('./perf-lib.cjs').levelOf(GFX);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const serve = root => new Promise(ok => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', () => ok(s.address().port)); });
const mid = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2; };
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--expose-gc'] }), errs = [];
  const pages = await Promise.all(SITES.map(async site => {
    const p = await (await b.newContext({ viewport: { width: 240, height: 160 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(g => { localStorage.setItem('kelo-graphics', g); const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, GFX);
    await p.goto(`http://127.0.0.1:${await serve(path.resolve(site))}/`); await new Promise(r => setTimeout(r, 9000));
    await p.evaluate(async () => {
      await ensureLaLoaded(); await new Promise(r => setTimeout(r, 2500)); if (typeof laKitsReady === 'function') await laKitsReady(); if (typeof laStationModels === 'function') await laStationModels(); if (!laUnlocked()) laSetUnlocked(true, 'test');
      window.requestAnimationFrame = () => 0;
      // (the stages that are no builder of LA_BUILDERS, and the joining of meshes wherever it is called: their own steps added up)
      const S = window.__stages = {}, wrap = n => { const f = window[n]; if (typeof f !== 'function') return; window[n] = function* (...a) { const it = f.apply(this, a); for (;;) { const t = performance.now(), r = it.next(); S[n] = (S[n] || 0) + performance.now() - t; if (r.done) return r.value; yield r.value; } }; };
      ['laBuildGround', 'laBuildStation', 'laFinishInteriors', 'laDressAllSteps', 'laFrRooms', 'laSolidPieces', 'laMergeStaticSteps', 'laGroundGeometrySteps', 'laGroundUnderStreets', 'laLookFlags'].forEach(wrap);
      const plain = n => { const f = window[n]; if (typeof f !== 'function') return; window[n] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { S[n] = (S[n] || 0) + performance.now() - t; } }; };
      ['laBuildMassings', 'laBuildSurf', 'laFlatRoof', 'laPolRooftopUnits', 'laLandGeometry', 'laTrackMeshes', 'laScrubPlant', 'laSurfaceMaterials', 'laMaterials', 'laLookInit', 'laLookBakeHeights', 'laLookJoinTrees', 'laLookExtraPalms', 'laLookContact', 'laLookPuddles', 'laPalms', 'laGroundGeometry', 'laGroundSunk', 'laLookTerrain', 'laLookSeaMaterial', 'laSeaGeometry'].forEach(plain);
      LA_BUILDERS.forEach((f, i) => { if (!f.name) Object.defineProperty(f, 'name', { value: (f.toString().match(/la[A-Z]\w+/) || ['?'])[0] + ' b' + i }); });
      window.__build = () => {
        for (const k in S) delete S[k];
        gc(); const t0 = performance.now(), steps = laBuildWorldSteps(), list = []; let r, W = null, last = '';
        do { const t = performance.now(); r = steps.next(); const ms = performance.now() - t; if (!W) W = r.value; const now = Object.keys(W.buildTimes).pop() || ''; list.push([ms, now === last ? 'after ' + now : now]); last = now; } while (!r.done);
        const total = performance.now() - t0, times = { ...W.buildTimes, ...Object.fromEntries(Object.entries(S).map(([k, v]) => ['* ' + k, Math.round(v * 10) / 10])) }; laWorldDispose(W);
        return { total, longest: list.sort((x, y) => y[0] - x[0]).slice(0, 5), times };
      };
      __build();   // (the first one paints and keeps what is kept)
    });
    return { p, cdp: await p.context().newCDPSession(p), runs: [], own: {}, all: {} };
  }));
  for (let i = 0; i < N; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) {
    const q = pages[k]; if (!q) continue;
    if (PROFILE) { await q.cdp.send('Profiler.enable'); await q.cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await q.cdp.send('Profiler.start'); }
    q.runs.push(await q.p.evaluate(() => __build()));
    if (PROFILE) { const { profile } = await q.cdp.send('Profiler.stop'), nodes = new Map(profile.nodes.map(n => [n.id, n])), up = new Map(); profile.nodes.forEach(n => (n.children || []).forEach(c => up.set(c, n.id))); profile.samples.forEach((id, j) => { const n = nodes.get(id).callFrame, f = n.functionName || 'anon:' + n.lineNumber; q.own[f] = (q.own[f] || 0) + profile.timeDeltas[j] / 1000 / N; for (let i = id, seen = new Set(); i; i = up.get(i)) { const w = nodes.get(i).callFrame.functionName; if (w && !seen.has(w)) { seen.add(w); q.all[w] = (q.all[w] || 0) + profile.timeDeltas[j] / 1000 / N; } } }); }
  }
  const f = v => v.toFixed(0);
  pages.forEach((q, k) => console.log(SITES[k], 'total median', f(mid(q.runs.map(r => r.total))), 'ms', q.runs.map(r => f(r.total)).join(' '), '| longest step median', f(mid(q.runs.map(r => r.longest[0][0]))), '| longest of each', q.runs.map(r => f(r.longest[0][0]) + ' ' + r.longest[0][1]).join(', ')));
  if (pages[1]) {
    const names = new Set(pages.flatMap(q => Object.keys(q.runs[0].times))), at = (q, n) => mid(q.runs.map(r => r.times[n] || 0));
    console.log([...names].map(n => [n, at(pages[0], n), at(pages[1], n)]).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1])).filter(r => Math.abs(r[2] - r[1]) > 3).map(r => r.join(' ')).join('\n'));
    if (PROFILE) for (const own of ['own', 'all']) { const F = new Set(pages.flatMap(q => Object.keys(q[own]))); console.log(own === 'own' ? 'its own time' : 'with all it calls'); console.log([...F].map(n => [n, pages[0][own][n] || 0, pages[1][own][n] || 0]).sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])).slice(0, 28).map(r => `${r[0]} ${r[1].toFixed(1)} -> ${r[2].toFixed(1)}`).join('\n')); }
  }
  console.log('page errors', errs.length, errs[0] || ''); await b.close(); process.exit(0);
})();
