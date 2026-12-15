// Live: any mesh drawn by a chunk's merged mesh while it or a group above it is hidden (world-integrity part 6).
// Usage: node scripts/soak/chunk-hidden-check.cjs <siteDir> <port> [out.png]; sets window.__keepDrawn (an old rail bridge
// test hook; harmless if absent). Prints proxies, sources, hidden (must be 0), merge build ms, page errors.
// Live: does any chunk's merged mesh hold a mesh that is hidden (itself or a group above it)?
// node hidden-check.cjs <siteDir> <port> <outPng>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, PORT, PNG] = [process.argv[2], +process.argv[3], process.argv[4]];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); }).listen(PORT);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(() => { window.__keepDrawn = true; });
  await page.route('**/*', rt => rt.request().url().startsWith(`http://localhost:${PORT}`) ? rt.continue() : rt.fulfill({ status: 404, body: '' }));
  await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 300000 });
  await page.waitForFunction(() => typeof state === 'object' && typeof chunkReady !== 'undefined' && chunkReady && typeof worldObstacles !== 'undefined' && worldObstacles.length > 20, null, { timeout: 300000 });
  await page.evaluate(() => {
    window.__builds = [];
    const orig = chunkBuildProxy;
    chunkBuildProxy = function (c, now) { const t = performance.now(); const r = orig(c, now); window.__builds.push({ ms: performance.now() - t, parts: c.proxyParts || 0 }); return r; };
    window.__cam = null;
    const oc = window.exploreCameraUpdate;
    window.exploreCameraUpdate = function (...a) { const p = window.__cam; if (p) { state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now();
      for (const k of ['cur', 'goal']) { if (!exploreCam[k]) exploreCam[k] = { target: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10 }; exploreCam[k].target.set(p.x, p.y, p.z); exploreCam[k].yaw = p.yaw; exploreCam[k].pitch = p.pitch; exploreCam[k].dist = p.dist; }
      exploreCam.driving = true; } return oc.apply(this, a); };
    if (typeof railBridgeSync === 'function') railBridgeSync(true);
  });
  // The bridge's model in and its drawn deck hidden
  await page.waitForFunction(() => railBridgeGroup && railBridgeGroup.children.some(o => o.userData.buildingModel), null, { timeout: 120000 }).catch(() => {});
  const audit = () => page.evaluate(() => {
    const shown = o => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
    let proxies = 0, sources = 0, hidden = 0; const where = [];
    chunkMap.forEach(c => { if (!c.proxy) return; proxies++; (c.proxySources || []).forEach(o => { sources++; if (!shown(o)) { hidden++; if (where.length < 6) { const ch = []; for (let a = o; a && a !== scene; a = a.parent) ch.push((a.name || a.type) + (a.visible ? '' : '(hidden)') + (a.userData.buildingModel ? '[' + a.userData.buildingModel + ']' : '')); const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); where.push(c.key + ' @' + p.x.toFixed(1) + ',' + p.z.toFixed(1) + ' ' + ch.slice(0, 5).join('<')); } } }); });
    const B = window.__builds, ms = B.map(x => x.ms).sort((a, b) => a - b);
    return { proxies, sources, hidden, where, builds: B.length, buildMsMax: +(ms[ms.length - 1] || 0).toFixed(2), buildMsP50: +(ms[Math.floor(ms.length / 2)] || 0).toFixed(2), chunkFrameMs: chunkStats().ms };
  });
  const B = await page.evaluate(() => ({ x: RAIL_BRIDGE.model.x, z: RAIL_BRIDGE.z, y: RAIL_BRIDGE.top, drawnHidden: railBridgeGroup.children.filter(o => !o.userData.buildingModel && !o.visible).length, models: railBridgeGroup.children.filter(o => o.userData.buildingModel).length }));
  // Town (lampposts, patio sets) from 40 u, then the bridge from 45 u
  const T = await page.evaluate(() => ({ x: (SITE.town.minX + SITE.town.maxX) / 2, z: (SITE.town.minZ + SITE.town.maxZ) / 2 }));
  await page.evaluate(p => { window.__cam = p; }, { x: T.x, y: 1, z: T.z, yaw: 0.5, pitch: 0.5, dist: 45 });
  await page.waitForTimeout(15000);
  const town = await audit();
  await page.evaluate(p => { window.__cam = p; }, { x: B.x, y: B.y - 4, z: B.z + 6, yaw: 0.35, pitch: 0.12, dist: 42 });
  await page.waitForTimeout(15000);
  const bridge = await audit();
  if (PNG) await page.screenshot({ path: PNG });
  const lamps = await page.evaluate(() => { let models = 0, hiddenFallback = 0; scene.traverse(o => { if (o.userData && o.userData.buildingModel && /lamppost|patio/.test(o.userData.buildingModel)) models++; }); return models; });
  console.log(JSON.stringify({ bridge: B, propModels: lamps, town, atBridge: bridge, pageErrors: errors.length, errs: errors.slice(0, 3) }));
  await b.close(); srv.close();
})();
