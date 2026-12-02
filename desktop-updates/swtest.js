// The service worker on the built site (localhost with ?sw=1): first visit registers it and fills the
// cache; a second visit's bytes from the server; an offline visit (server shut); an update waiting.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const SITE = process.env.SITE, PORT = +process.env.PORT || 8975;
let served = { n: 0, bytes: 0, urls: [] }, up = true;
const sockets = new Set();
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  if (!up) { res.destroy(); return; }
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    const ext = path.extname(p); let body = data; const h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
    if (/\.(html|js|css|json|svg|hdr)$/.test(p)) { body = zlib.gzipSync(data); h['Content-Encoding'] = 'gzip'; }
    served.n++; served.bytes += body.length; served.urls.push(req.url);
    res.writeHead(200, h); res.end(body);
  });
});
srv.on('connection', s => { sockets.add(s); s.on('close', () => sockets.delete(s)); });
(async () => {
  await new Promise(r => srv.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 640 }, serviceWorkers: 'allow' });
  const page = await ctx.newPage(); page.setDefaultTimeout(900000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem('kelo-graphics', 'fast'); } catch (e) {} });
  await ctx.route('**/*', route => { const u = route.request().url(); if (u.startsWith(`http://localhost:${PORT}`)) return route.continue(); return route.fulfill({ status: 404, body: '' }); });
  const url = `http://localhost:${PORT}/index.html?sw=1`;
  const ready = () => page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 0, null, { timeout: 900000 });
  // 1. first visit
  await page.goto(url); await ready();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(15000);   // (the warm list caches in the background)
  const first = await page.evaluate(async () => ({ sw: keloSW, controlled: Boolean(navigator.serviceWorker.controller), caches: await caches.keys(), cached: (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).length))) }));
  console.log('FIRST', JSON.stringify({ ...first, served: { n: served.n, kB: Math.round(served.bytes / 1024) } }));
  // 2. second visit
  served = { n: 0, bytes: 0, urls: [] };
  await page.reload(); await ready(); await page.waitForTimeout(8000);
  console.log('SECOND', JSON.stringify({ served: { n: served.n, kB: Math.round(served.bytes / 1024), urls: served.urls.slice(0, 12) }, errors: errors.length }));
  // 3. offline: the server refuses everything
  up = false; sockets.forEach(s => s.destroy());
  served = { n: 0, bytes: 0, urls: [] };
  await page.reload(); await ready(); await page.waitForTimeout(8000);
  const off = await page.evaluate(() => ({ frame: renderer.info.render.frame, textures: renderer.info.memory.textures, kelo: Boolean(keloGroup) }));
  console.log('OFFLINE', JSON.stringify({ ...off, errors: errors.length, errs: errors.slice(0, 3) }));
  up = true;
  // 4. an update: sw.js changes on the server; the new worker installs and waits; the page offers a reload
  fs.appendFileSync(path.join(SITE, 'sw.js'), '\n// test update ' + Date.now() + '\n');
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await page.waitForTimeout(8000);
  const upd = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { waiting: Boolean(r.waiting), updateReady: keloSW.updateReady, notice: Boolean(document.getElementById('keloSwUpdate')) }; });
  console.log('UPDATE', JSON.stringify(upd));
  // the notice's Reload: the waiting worker takes over and the page reloads on it
  await page.evaluate(() => { window.__beforeReload = true; });
  await Promise.all([page.waitForEvent('load', { timeout: 120000 }), page.click('#keloSwUpdate button')]);
  await ready();
  const after = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { reloaded: !window.__beforeReload, waiting: Boolean(r.waiting), activeIsNew: Boolean(r.active && navigator.serviceWorker.controller && r.active.scriptURL === navigator.serviceWorker.controller.scriptURL) }; });
  console.log('ACTIVATED', JSON.stringify(after));
  console.log('page errors:', errors.length ? errors.slice(0, 5) : 'none');
  await browser.close(); srv.close(); process.exit(0);
})();
