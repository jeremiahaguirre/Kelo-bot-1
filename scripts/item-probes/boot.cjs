// Shared boot (from fix/world-integrity scripts/soak/boot.cjs): serves a built folder, opens the game headless; __warp(k) speeds up all time.
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const T = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ktx2': 'application/octet-stream' };
async function boot({ root, port, seed = 42, clock = false, w = 640, h = 400, init, localStorageInit }) {
  const srv = http.createServer((q, r) => {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); });
  }).listen(port);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 240)));
  await page.addInitScript(([s, ls]) => {
    let a = s >>> 0;
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    if (ls && !sessionStorage.getItem('__lsdone')) { sessionStorage.setItem('__lsdone', '1'); for (const k in ls) localStorage.setItem(k, ls[k]); }
    // Time warp: everything the page sees of time runs __warp(k) times faster (Date, performance, timers, frames)
    const rn = Date.now.bind(Date), rp = performance.now.bind(performance), RD = Date;
    let K = 1, bD = rn(), vD = bD, bP = rp(), vP = bP;
    const nowD = () => vD + (rn() - bD) * K, nowP = () => vP + (rp() - bP) * K;
    window.__warp = k => { vD = nowD(); vP = nowP(); bD = rn(); bP = rp(); K = k; };
    window.__warpK = () => K;
    class WD extends RD { constructor(...a) { if (a.length === 0) super(nowD()); else super(...a); } static now() { return nowD(); } }
    window.Date = WD;
    performance.now = nowP;
    const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame;
    window.setTimeout = (f, d, ...a) => st(f, (+d || 0) / K, ...a);
    window.setInterval = (f, d, ...a) => si(f, Math.max(4, (+d || 0) / K), ...a);
    const held = [];
    window.__hide = on => { window.__hidden = on; Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => on ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); if (!on) { const q = held.splice(0); q.forEach(f => raf(() => f(nowP()))); } };
    window.requestAnimationFrame = f => { if (window.__hidden) { held.push(f); return 0; } return raf(() => f(nowP())); };
  }, [seed, localStorageInit || null]);
  if (clock) await page.clock.install({ time: new Date('2026-06-01T08:00:00Z') });
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(`http://localhost:${port}`)) return route.continue();
    if (u.includes('wikipedia.org')) return route.fulfill({ body: '{"query":{"search":[]}}', contentType: 'application/json' });
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto(`http://localhost:${port}/index.html`, { timeout: 420000, waitUntil: 'domcontentloaded' });
  if (clock) { for (let i = 0; i < 40; i++) { await page.clock.runFor(250); await page.waitForTimeout(150); } }
  else await page.waitForTimeout(8000);

  await page.waitForFunction(() => typeof state === 'object' && typeof worldObstacles !== 'undefined' && worldObstacles.length > 20, null, { timeout: 300000 });
  if (init) await page.evaluate(init);
  return { srv, browser, ctx, page, errors, close: async () => { await browser.close(); srv.close(); } };
}
module.exports = { boot };
