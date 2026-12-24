// LA's lamp count and the shaders it rebuilds: npm run build:site && node scripts/la-lamps-probe.cjs [--graphics high]
// He is put at each of LA's places in turn (and into rooms), the camera looking at him; the lamps the renderer counts
// there, and the shader programs made meanwhile. A lit shader is rebuilt whenever the count differs from its last draw.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site')), a = process.argv.indexOf('--graphics'), GFX = a > 0 ? process.argv[a + 1] : 'high';
require('./perf-lib.cjs').levelOf(GFX);   // (an unknown name is refused, not played as balanced)
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
/* global state, scene, camera, renderer, laTrip, laWorld, laLife:writable, ensureLaLoaded, laTripTeleport, indoorTrip, LA_ORIGIN, laShowRoomOf, worldNow:writable, laBuildTrain, laDisposeTrain */
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 128, height: 80 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(g => { localStorage.setItem('kelo-graphics', g); const f = () => { try { if (laTrip.phase === 'home') state.isBusy = true; } catch (e) { try { state.isBusy = true; } catch (e2) {} } requestAnimationFrame(f); }; f(); }, GFX);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 8000));
  await p.evaluate(async () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); laLife = () => {}; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 22, isNight: true }; }; state.isBusy = false; laTripTeleport(); });
  await new Promise(r => setTimeout(r, 14000));
  const r = await p.evaluate(async () => {
    const nap = ms => new Promise(q => setTimeout(q, ms)), out = [], W = laWorld;
    const drawn = () => { let c = 0; const real = { p: 0, s: 0 }, all = { p: 0, s: 0 }; let sp = 0; scene.traverse(o => { if (o.isLight && (o.isPointLight || o.isSpotLight) && !o.userData.keloStandIn && o.layers.test(camera.layers)) all[o.isPointLight ? 'p' : 's']++; });
      const go = o => { if (!o.visible) return; if (o.isLight && (o.isPointLight || o.isSpotLight) && o.layers.test(camera.layers)) { if (o.userData.keloStandIn) c++; else real[o.isPointLight ? 'p' : 's']++; if (o.isPointLight) sp++; } o.children.forEach(go); }; go(scene); return { real: real.p + 'p' + real.s + 's', standIns: c, counted: sp + 'p' + (real.p + real.s + c - sp) + 's', exist: all.p + 'p' + all.s + 's' }; };
    const at = async (name, fn) => { const n = renderer.info.programs.length; await fn(); let worst = 0, last = performance.now(); const t = last; while (performance.now() - t < 1800) { await new Promise(q => requestAnimationFrame(q)); const m = performance.now(); worst = Math.max(worst, m - last); last = m; } out.push({ name, ...drawn(), madePrograms: renderer.info.programs.length - n, worstFrameMs: Math.round(worst) }); };
    const put = pl => { const d = pl.door; indoorTrip.path = null; Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, y: d.y || 0.15, z: d.z + LA_ORIGIN.z }); };
    await at('station', () => put(W.places.station));
    for (const id of ['plaza', 'cafe', 'bank', 'skyLounge', 'penthouse', 'casting', 'stage2', 'motors', 'wheel', 'beach', 'sunsetThreads', 'station']) if (W.places[id]) await at(id, () => put(W.places[id]));
    for (const id of ['sunsetThreads', 'officeTower', 'motors']) { const s = W.shops[id]; if (!s) continue; await at('in ' + id, () => { put(W.places[id]); laShowRoomOf(s, true); }); await at('out of ' + id, () => laShowRoomOf(s, false)); }
    laTrip.train = laBuildTrain(); await at('train in', () => { laTrip.walkRoot.add(laTrip.train.group); }); await at('train out', () => { laDisposeTrain(laTrip.train); laTrip.train = null; });
    await nap(10); return out;
  });
  console.log(GFX, 'page errors', errs.length); r.forEach(q => console.log(JSON.stringify(q)));
  await b.close(); process.exit(0);
});
