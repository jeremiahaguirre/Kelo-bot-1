// NODE_PATH=$(npm root -g) node scripts/item-probes/grip.cjs SITE PORT "A watering can|A post driver" [out.jpg]: palms to the surface of what he holds
// (rendering off, free will paused, the page's own clock). The measuring itself: grip.js.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), clock = require('../live-clock.cjs');
const [, , ROOT, PORT, NAMES, OUT] = process.argv;
const T = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); }).listen(+PORT);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 160, height: 100 }, serviceWorkers: 'block' })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  await p.addInitScript(clock);
  await p.route('**/*', r => r.request().url().startsWith(`http://localhost:${PORT}`) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await p.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof state === 'object' && typeof worldObstacles !== 'undefined' && worldObstacles.length > 20 && typeof keloGroup !== 'undefined' && keloGroup && typeof preloadRealModel === 'function', null, { timeout: 90000 });
  await p.evaluate(() => {
    window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {}; window.snowLies = () => false;
    ensureCalendar(); state.calendar.startHour = 11 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay();
    window.__f = () => new Promise(r => requestAnimationFrame(r)); window.__warp = true;
    window.__shot = (from, at, w, h, fov) => { const c = new THREE.PerspectiveCamera(fov, w / h, 0.05, 500); c.position.set(...from); c.lookAt(...at); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(scene, c); return renderer.domElement.toDataURL('image/jpeg', 0.85); };
  });
  const r = await p.evaluate(([s, n, shots]) => new Function('NAMES', 'SHOTS', 'return (async () => {' + s + '\n})()')(n, shots), [fs.readFileSync(path.join(__dirname, 'grip.js'), 'utf8'), NAMES.split('|'), Boolean(OUT)]);
  for (const o of r.out) console.log(o.name, `(${o.tris} triangles)`, JSON.stringify(o.phases));
  if (OUT) {
    const u = await p.evaluate(async shots => { const W = 420, n = shots.length, cols = 6, cv = document.createElement('canvas'); cv.width = Math.min(n, cols) * W; cv.height = Math.ceil(n / cols) * W; const c = cv.getContext('2d'); for (let i = 0; i < n; i++) { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = shots[i]; }); c.drawImage(im, i % cols * W, Math.floor(i / cols) * W); } return cv.toDataURL('image/jpeg', 0.85); }, r.shots);
    fs.writeFileSync(OUT, Buffer.from(u.split(',')[1], 'base64'));
  }
  console.log('errors', errs.length, errs[0] || ''); await b.close(); srv.close();
})().catch(e => { console.log(String(e.stack).slice(0, 700)); process.exit(1); });
