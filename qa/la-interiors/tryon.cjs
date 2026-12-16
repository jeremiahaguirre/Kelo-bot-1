// Night in LA with full traffic: frame times, shader programs, and shots of a car behind another.
// node carlights.cjs <siteRoot> <tag> <port> [gfx]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, TAG, PORT, GFX = 'balanced', WANT = 'st-jacket-denim', FORCE = ''] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5], process.argv[6], process.argv[7]];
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
  await page.evaluate(() => { trySetHour(12); renderer.domElement.dataset.main = '1'; const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st); });
  const shot = async (n, view) => {
    await page.evaluate(v => { const k = keloGroup.position; state.cameraMode = 'none'; laTrip.camFree = true; const [dx, dy, dz] = v || [3.2, 3.4, 3.2];
      const yaw = indoorTrip.rotY, c = Math.cos(yaw), s = Math.sin(yaw);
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
  await page.evaluate(() => { window.__go = laGoTo('sunsetThreads').then(() => 'there'); });
  await page.waitForFunction(() => laLifeNow && 1, null, { timeout: 5000 }).catch(() => {});
  for (let i = 0; i < 300; i++) { const d = await page.evaluate(() => { const S = laWorld.shops.sunsetThreads, p = laShopToLocal(S, S.door.x, S.door.z + 2.2), h = laHere(); return { d: Math.hypot(h.x - p.x, h.z - p.z), mood: state.moodTitle, fps: typeof perfFps !== 'undefined' ? perfFps : null }; }); if (i % 5 === 0) log('walking', JSON.stringify(d)); if (d.d < 1.5) break; await page.waitForTimeout(2000); }
  log('at the door; stock', JSON.stringify(await page.evaluate(() => { const st = laWorld.shops.sunsetThreads.stock; return { ready: st.ready, slots: st.slots.length, meshes: Object.fromEntries(Object.entries(st.meshes).map(([k, v]) => [k, v.length])) }; })));
  if (FORCE) await page.evaluate(f => { const r = Math.random; window.__rnd = r; Math.random = () => (new Error().stack.includes('laShopTryOn') ? (f === 'buy' ? 0.1 : 0.95) : r()); }, FORCE);
  await page.evaluate(() => { const o = laStockTake; window.__takes = []; laStockTake = async function (st, slot) { const r = await o.apply(this, arguments); window.__takes.push({ id: slot && slot.id, mesh: r && r.name, slotEmpty: slot && slot.mesh ? !slot.mesh.visible : null }); return r; }; });
  await page.evaluate(w => { window.__visit = laShopVisit('sunsetThreads', w).then(b => (window.__done = { bought: b })); }, WANT);
  const seen = {};
  for (let i = 0; i < 400; i++) {
    const s = await page.evaluate(() => ({ carry: carriedObject ? carriedObject.name : null, trying: laTrying ? laTrying.id : null, wearing: (state.la.wearing || {}).top || null, bal: walletBalance(), done: window.__done || null,
      cur: laWorld.shops.sunsetThreads.fitting.booths.map(b => +b.curtain.scale.x.toFixed(2)).join(','), bubble: state.speechBubble, mood: state.moodTitle }));
    const key = [s.carry, s.trying, s.wearing, s.bubble].join('|');
    if (!seen[key]) { seen[key] = 1; log(JSON.stringify(s)); }
    if (s.carry && s.carry.startsWith('la-garment') && !s.trying && !seen.c1) { seen.c1 = 1; await shot('1-carry', [1.2, 2.0, 2.4]); }
    if (s.trying && !seen.t1) { seen.t1 = 1; await page.waitForTimeout(400); await shot('2-trying', 'booth'); }
    if (s.trying && !seen.tf) { seen.tf = 1; await page.waitForTimeout(1500); await shot('2b-trying-front', 'front'); }
    if (s.wearing && !seen.w1) { seen.w1 = 1; await shot('3-paid', [0.6, 2.2, 2.4]); await shot('3b-paid-front', 'front'); await shot('3c-paid-front2', 'front2'); }
    if (s.done) { await shot('4-done', [1.5, 2.4, 3.2]); await shot('4b-done-front', 'front'); break; }
    await page.waitForTimeout(700);
  }
  log('stockTake', typeof laStockTake, JSON.stringify(await page.evaluate(() => { const st = laWorld.shops.sunsetThreads.stock; return Object.fromEntries(Object.entries(st.meshes).map(([k, v]) => [k, v.filter(m => m.visible).length])); })));
  log('takes', JSON.stringify(await page.evaluate(() => window.__takes)));
  log('ledger', JSON.stringify(await page.evaluate(() => state.wallet.ledger.slice(-2))));
  log('page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.close(); process.exit(0);
});
