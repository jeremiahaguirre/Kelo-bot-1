// Night in LA with full traffic: frame times, shader programs, and shots of a car behind another.
// node carlights.cjs <siteRoot> <tag> <port> [gfx]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, TAG, PORT, GFX = 'balanced', WANT = 'ps-board', SHOP = 'pacificSurf', MODE = 'visit'] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5], process.argv[6], process.argv[7], process.argv[8], process.argv[9]];
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream' };
const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 640, height: 360 } });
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

  await page.evaluate(() => { walletEarn(300, 'test', 'QA test money'); });
  const t0 = Date.now(), log = (...a) => console.log(TAG, ((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  await page.evaluate(() => { trySetHour(12); window.__takes = []; const o = laStockTake; laStockTake = async function (st, slot) { window.__lastSlot = slot; window.__lastSt = st; const r = await o.apply(this, arguments); window.__takes.push({ id: slot.id, kind: slot.kind, k: slot.k, taken: slot.taken, mesh: r && r.name }); return r; }; renderer.domElement.dataset.main = '1'; const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st); });
  const shot = async (n, view) => { await page.evaluate(s => { window.SHOPID = s; }, SHOP);
    await page.evaluate(v => { const k = keloGroup.position; state.cameraMode = 'none'; laTrip.camFree = true; const [dx, dy, dz] = Array.isArray(v) ? v : [3.2, 3.4, 3.2];
      const yaw = indoorTrip.rotY, c = Math.cos(yaw), s = Math.sin(yaw);
      if (v && v.slot) { const st = window.__lastSt || laWorld.shops[SHOPID].stock, inner = st.group.parent, sl = v.slot; inner.updateMatrixWorld(true); const p = inner.localToWorld(new THREE.Vector3(sl.x, sl.y, sl.z)), c2 = inner.localToWorld(new THREE.Vector3(sl.x + (v.dx || 0), sl.y + (v.dy || 0.6), sl.z + (v.dz || 3.2))); camera.position.copy(c2); controls.target.copy(p); controls.update(); camera.lookAt(p); return; }
      if (v === 'booth') { const S = laWorld.shops.sunsetThreads, B = S.fitting.booths.find(b => b.busy) || S.fitting.booths[2], inner = S.stock.group.parent; inner.updateMatrixWorld(true);
        const p = inner.localToWorld(new THREE.Vector3(B.x + laM(0.35), laM(1.75), B.back + laM(0.3))); camera.position.copy(p); controls.target.set(k.x, k.y + 1.2, k.z); controls.update(); return; }
      if (v === 'front' || v === 'front2') { const f = new THREE.Vector3(); keloGroup.getWorldDirection(f); f.y = 0; f.normalize(); const bb = new THREE.Box3().setFromObject(keloGroup), h = bb.max.y - bb.min.y, d = h * (v === 'front' ? 1.5 : 2.1);
        camera.position.set(k.x + f.x * d, bb.min.y + h * 0.7, k.z + f.z * d); controls.target.set(k.x, bb.min.y + h * 0.5, k.z); controls.update(); camera.lookAt(controls.target); window.__cam = { h: +h.toFixed(2), d: +d.toFixed(2) }; return; }
      camera.position.set(k.x + dx * c + dz * s, k.y + dy, k.z - dx * s + dz * c); controls.target.set(k.x, k.y + 1.3, k.z); controls.update(); }, view);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 2, mobile: false });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, `${TAG}-${n}.png`) });
    await cdp.send('Emulation.clearDeviceMetricsOverride');
    await page.evaluate(() => { laTrip.camFree = false; state.cameraMode = 'follow'; });
    log('shot', n, JSON.stringify(await page.evaluate(() => window.__cam || null))); };
  await page.evaluate(() => walletEarn(300, 'test', 'QA money for a longboard'));
  const slotOf = id => page.evaluate(id => { const st = laWorld.shops[SHOPID || 'pacificSurf'].stock; const s = st.slots.find(x => x.id === id && !x.taken); return s ? { x: s.x, y: s.y, z: s.z, k: s.k, id: s.id } : null; }, id);
  await page.evaluate(s => { window.SHOPID = s; }, SHOP);
  const want = MODE === 'rent' ? 'ps-rental' : MODE === 'rentbike' ? 'sb-rental' : WANT;
  await page.evaluate(m => { window.STK = m === 'rentbike' ? 'rackStock' : 'stock'; }, MODE);
  const before = await page.evaluate(id => laWorld.shops[SHOPID][STK].slots.filter(s => s.id === id && !s.taken).length, want);
  log('free slots before', want, before);
  if (MODE === 'rent' || MODE === 'rentbike') await page.evaluate(m => { window.__visit = (m === 'rent' ? laRentSurfboard : laRentBike)(laWorld).then(() => (window.__done = { rented: true }), e => (window.__done = { err: String(e) })); }, MODE);
  else { await page.evaluate(s => { window.__go = laGoTo(s).then(() => (window.__there = 1)); }, SHOP);
    for (let i = 0; i < 300 && !(await page.evaluate(() => window.__there)); i++) { if (i % 10 === 0) log('going', await page.evaluate(() => state.moodTitle)); await page.waitForTimeout(2000); }
    log('at', SHOP, 'stock', JSON.stringify(await page.evaluate(() => { const st = laWorld.shops[SHOPID].stock; return { ready: st.ready, slots: st.slots.length }; })));
    await page.evaluate(w => { window.__visit = laShopVisit(SHOPID, w).then(b => (window.__done = { bought: b })); }, WANT); }
  const seen = {};
  for (let i = 0; i < 900; i++) {
    const s = await page.evaluate(() => ({ carry: carriedObject ? carriedObject.name : null, bal: walletBalance(), done: window.__done || null, bubble: state.speechBubble, mood: state.moodTitle, takes: window.__takes.length, rides: (() => { const b = carriedObject || keloGroup.children.find(c => /la-garment-cruiser/.test(c.name)); return b ? b.name + '@' + (b.parent === keloGroup ? 'kelo' : b.parent && b.parent.type) : null; })() }));
    const key = [s.carry, s.bubble, s.mood, s.takes].join('|');
    if (!seen[key]) { seen[key] = 1; log(JSON.stringify(s)); }
    if (s.takes && !seen.c1) { seen.c1 = 1; const sl = await page.evaluate(() => { const s = window.__lastSlot; return { x: s.x, y: s.y, z: s.z }; }); await shot('1-display-after-take', { slot: sl }); await shot('2-holding-front', 'front'); await shot('2b-holding-side', [1.2, 2.0, 2.4]); }
    if (s.done) { await page.waitForTimeout(1500); await shot('3-done', 'front2'); break; }
    await page.waitForTimeout(700);
  }
  log('free slots after', want, await page.evaluate(id => laWorld.shops[SHOPID][STK].slots.filter(s => s.id === id && !s.taken).length, want));
  log('takes', JSON.stringify(await page.evaluate(() => window.__takes)));
  log('ledger', JSON.stringify(await page.evaluate(() => state.wallet.ledger.slice(0, 3))));
  log('page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.close(); process.exit(0);
});
