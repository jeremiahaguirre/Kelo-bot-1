// Plants-from-afar shot (world-integrity part 6): the rail bridge ramp-top viewpoint of qa-results-blender-buildings
// 14c785e, LA on, clock ~13:15, camera pinned in camera.updateMatrixWorld (chunks.js culls with the game camera).
// Usage: npm run build:site; node scripts/soak/plant-far-shot.cjs _site 8981 out.png [dsf=2] (CHUNKS_OFF=1 to compare)
// (fix/std-blender-plant: NEAR=1 forces both plants' close-up models; CAM=x,y,z,lookX,lookY,lookZ moves the camera;
// it also prints the plant files loaded and the gap from each plant's base to the drawn ground under its footings)
// node shot.cjs <siteDir> <port> <out.png> [dsf]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, PORT, PNG, DSF] = [process.argv[2], +process.argv[3], process.argv[4], +(process.argv[5] || 2)];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); }).listen(PORT);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block', deviceScaleFactor: DSF });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  await page.route('**/*', rt => rt.request().url().startsWith(`http://localhost:${PORT}`) ? rt.continue() : rt.fulfill({ status: 404, body: '' }));
  if (process.env.CHUNKS_OFF) await page.addInitScript(() => { window.__chunksOff = true; });
  if (process.env.NEAR) await page.addInitScript(() => { window.__near = true; });
  if (process.env.CAM) await page.addInitScript(c => { window.__cam = c; }, process.env.CAM.split(',').map(Number));
  await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded', timeout: 300000 });
  await page.waitForFunction(() => typeof state === 'object' && typeof chunkReady !== 'undefined' && chunkReady && typeof worldObstacles !== 'undefined' && worldObstacles.length > 20, null, { timeout: 300000 });
  await page.evaluate(() => {
    state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; if (typeof railSync === 'function') railSync();
    if (window.__chunksOff) window.KELO_CHUNKS_OFF = true;
    ensureCalendar(); state.calendar.startHour = 13.15 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24;
    if (typeof applyTimeOfDay === 'function') applyTimeOfDay();
    state.cameraMode = 'explore';
    // (pinned wherever the game reads the camera: chunks.js and the renderer both update its matrix first)
    const C = (window.__cam || [85.2, 17, -92.5, 157.2, 14.8, -92.5]);
    const u0 = camera.updateMatrixWorld, P = new THREE.Vector3(C[0], C[1], C[2]), Q = new THREE.Quaternion();
    { const m = new THREE.Matrix4().lookAt(P, new THREE.Vector3(C[3], C[4], C[5]), new THREE.Vector3(0, 1, 0)); Q.setFromRotationMatrix(m); }
    if (window.__near) perfWatched.filter(w => /^plant-/.test(w.key)).forEach(w => { w.forced = () => true; });
    camera.updateMatrixWorld = function (f) { THREE.Vector3.prototype.copy.call(this.position, P); this.quaternion.copy(Q); return u0.call(this, f); };
  });
  await page.waitForFunction(() => typeof railBridgeGroup !== 'undefined' && railBridgeGroup && railBridgeGroup.children.some(o => o.userData.buildingModel), null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(20000);
  const info = await page.evaluate(() => new Promise(res => { const t = []; let last = performance.now(); let n = 0;
    const f = now => { t.push(now - last); last = now; if (++n < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b);
      const sv = {}; ['batch', 'asphalt'].forEach(k => { const s = plantStandInMeshes[k]; sv[k] = s ? { shown: s.visible, meshes: s.children.length, near: Boolean(plantModels[k]) } : null;
        if (typeof PLANT_SOLIDS !== 'undefined') { const O = plantOrigin(k), base = aggregatePlantSite().y + PLANT_SLAB_TOP;
          const g = PLANT_SOLIDS[k].filter(q => (q.y0 || 0) < 0.1).map(q => base - terrainMeshHeightAt(O.x + q.x, O.z + q.z));
          sv[k].baseMinusGround = [+Math.min(...g).toFixed(3), +Math.max(...g).toFixed(3)]; } });
      if (typeof plantGlbCache !== 'undefined') sv.files = [...plantGlbCache.entries()].map(([f, r]) => f + (r.scene ? ':ok' : r.failed ? ':FAILED' : ':pending'));
      res({ clock: clockLabel(worldNow().hour), cam: camera.position.toArray().map(v => +v.toFixed(2)), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, frameP50: +t[60].toFixed(1), frameP90: +t[108].toFixed(1), standIns: sv }); } };
    requestAnimationFrame(f); }));
  await page.screenshot({ path: PNG });
  console.log(JSON.stringify({ ...info, pageErrors: errors.length, errs: errors.slice(0, 3) }));
  await b.close(); srv.close();
})();
