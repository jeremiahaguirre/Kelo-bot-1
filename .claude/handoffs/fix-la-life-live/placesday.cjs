// Item 2: LA as seen from home through the Places list, in daylight. node placesday.cjs <_site> [hour]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], HOUR = Number(process.argv[3] || 12), PORT = 8961;
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => typeof exploreGoToPlace === 'function' && typeof renderer !== 'undefined' && keloGroup, null, { timeout: 120000 });
  await p.waitForTimeout(12000);
  const setHour = h => p.evaluate(h => {
    const cal = ensureCalendar(), now = Date.now(), D = WORLD_DAY_MS;
    const cur = worldNow(now).hour; cal.epoch += ((cur - h) / 24) * D;   // shift the clock so it reads h now
    return worldNow().hour;
  }, h);
  await p.evaluate(async () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); });
  const hourNow = await setHour(HOUR);
  await p.waitForTimeout(6000);
  const info = [];
  for (const id of ['la-overview', 'la-lot-' + (await p.evaluate(() => LA_LOTS[0].key)), 'la-lot-' + (await p.evaluate(() => (LA_LOTS.find(l => /bank|cafe|plaza/i.test(l.name)) || LA_LOTS[3]).key))]) {
    await p.evaluate(id => { exploreTogglePlaces(true); exploreGoToPlace(id); }, id);
    await p.waitForTimeout(9000);
    const lit = await p.evaluate(() => {
      const L = []; scene.traverse(o => { if (o.isDirectionalLight || o.isHemisphereLight || o.isAmbientLight) L.push(`${o.type}:${o.intensity.toFixed(2)}${o.visible ? '' : '(off)'}`); });
      return { hour: +worldNow().hour.toFixed(2), view: typeof laView !== 'undefined' ? laView.world : null, inLA: laTrip.inLA, exposure: renderer.toneMappingExposure, lights: L.slice(0, 8), cam: [camera.position.x, camera.position.y, camera.position.z].map(v => Math.round(v)) };
    });
    const shot = path.join(OUT, `placesday-${id}.png`);
    await p.screenshot({ path: shot });
    info.push({ id, ...lit, shot });
  }
  // the same LA spot's brightness in-world is not compared here (that needs the train trip); home for reference:
  await p.evaluate(() => exploreGoToPlace('kelo')); await p.waitForTimeout(6000);
  await p.screenshot({ path: path.join(OUT, 'placesday-home-kelo.png') });
  console.log(JSON.stringify({ hourNow, info, errors: errs.length, errs: errs.slice(0, 3) }, null, 1));
  await b.close(); server.close(); process.exit(0);
});
