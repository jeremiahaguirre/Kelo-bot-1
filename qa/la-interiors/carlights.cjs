// Night in LA with full traffic: frame times, shader programs, and shots of a car behind another.
// node carlights.cjs <siteRoot> <tag> <port> [gfx]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, TAG, PORT, GFX = 'balanced'] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5]];
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream' };
const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 800, height: 450 } });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(`http://localhost:${PORT}`) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await page.addInitScript(g => { try { localStorage.setItem('kelo-graphics', g); } catch (e) {} }, GFX);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 300000 });
  await page.waitForFunction(() => typeof state !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof scene !== 'undefined', null, { timeout: 300000 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => ensureLaLoaded()); await page.waitForFunction(() => typeof laSetUnlocked === 'function' && typeof laTripTeleport === 'function', null, { timeout: 120000 });
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  console.log('teleport', await page.evaluate(() => laTripTeleport()));
  await page.waitForFunction(() => typeof laWorld !== 'undefined' && laWorld && laWorld.traffic && laWorld.traffic.cars.length, null, { timeout: 180000 });
  await page.evaluate(() => trySetHour(22.5));
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => ({ gfx: graphicsLevel, cars: laWorld.traffic.cars.length, dark: skyDarkness(), spots: laWorld.carSpots ? laWorld.carSpots.length : 0 }));
  console.log(TAG, 'info', JSON.stringify(info));
  // a car close behind another on the same road; the camera beside and behind them, low
  const pick = () => page.evaluate(() => {
    const C = laWorld.traffic.cars, O = laWorld.group.position; let best = null;
    C.forEach((a, i) => C.forEach((c, j) => { if (i === j) return; const ya = a.car.rotation.y, fx = Math.cos(ya), fz = -Math.sin(ya);
      const dx = c.car.position.x - a.car.position.x, dz = c.car.position.z - a.car.position.z, along = dx * fx + dz * fz, across = Math.abs(-dx * fz + dz * fx);
      if (along > 8 && along < 40 && across < 3 && Math.abs(Math.cos(c.car.rotation.y - ya)) > 0.95 && (!best || along < best.along)) best = { i, j, along }; }));
    return best;
  });
  let pr = null; for (let k = 0; k < 60 && !pr; k++) { pr = await pick(); if (!pr) await page.evaluate(() => { for (let n = 0; n < 50; n++) laWorld.traffic.cars.forEach(d => laDrive(laWorld, d, 0.1)); }); }
  console.log(TAG, 'pair', JSON.stringify(pr));
  const camOn = async () => page.evaluate(pr => {
    const C = laWorld.traffic.cars, a = C[pr.i], O = laWorld.group.position, wp = new THREE.Vector3(); a.car.getWorldPosition(wp);
    const ya = a.car.rotation.y, fx = Math.cos(ya), fz = -Math.sin(ya);
    state.cameraMode = 'none'; if (typeof laTrip !== 'undefined') laTrip.camFree = true;
    camera.position.set(wp.x - fx * 12 + fz * 7, 4.2, wp.z - fz * 12 - fx * 7); controls.target.set(wp.x + fx * 14, 1.2, wp.z + fz * 14); controls.update();
    // pause the traffic so the shot is of this pair
    window.__ld = laDrive; laDrive = () => {};
  }, pr);
  await page.evaluate(() => { renderer.domElement.dataset.main = '1'; const st = document.createElement('style'); st.id = 'qahide'; st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st); });
  if (pr) { await camOn(); await page.setViewportSize({ width: 800, height: 450 }); await page.waitForTimeout(3000); await page.screenshot({ path: path.join(OUT, `${TAG}-behind.png`) }); }
  await page.evaluate(() => document.getElementById('qahide').remove());
  // frame times with traffic moving, camera on the street
  await page.evaluate(() => { if (window.__ld) laDrive = window.__ld; });
  const cnt = await page.evaluate(() => new Promise(done => { const out = []; let n = 0; const f = () => { const ri = renderer.info.render; out.push(ri.calls); if (++n < 20) requestAnimationFrame(f); else { let lights = 0, spots = 0, cones = 0; scene.traverse(o => { if (o.isLight && o.layers.test(camera.layers)) { lights++; if (o.isSpotLight) spots++; } if (o.isMesh && o.geometry && o.geometry.type === 'ConeGeometry' && o.parent && o.parent.parent && o.parent.parent.name === 'la-traffic') cones++; }); out.sort((a, b) => a - b); done({ callsMedian: out[10], lights, spots, trafficCones: cones }); } }; requestAnimationFrame(f); }));
  console.log(TAG, 'counts', JSON.stringify(cnt));
  const progs0 = await page.evaluate(() => renderer.info.programs.length);
  const ft = await page.evaluate(() => new Promise(done => { const t = []; let last = performance.now(); const end = last + 15000;
    const f = now => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else done(t); }; requestAnimationFrame(f); }));
  ft.sort((a, b) => a - b); const med = ft[ft.length >> 1], p95 = ft[Math.floor(ft.length * 0.95)], mean = ft.reduce((s, x) => s + x, 0) / ft.length;
  const progs1 = await page.evaluate(() => renderer.info.programs.length);
  console.log(TAG, 'frames', ft.length, 'mean', mean.toFixed(1), 'median', med.toFixed(1), 'p95', p95.toFixed(1), 'programs', progs0, '->', progs1);
  console.log(TAG, 'page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.close(); process.exit(0);
});
