// Small Playwright kit for the LA work: serves the repo, opens the game, helpers.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.KELO_ROOT || '/home/user/Kelo-bot-1';
const OUT = process.env.OUT || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
function serve(port) {
  return new Promise(res => {
    const srv = http.createServer((req, r) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
      fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
    });
    srv.listen(port, () => res(srv));
  });
}
async function open({ port = 8911, page: pageName = 'index.html', vw = 960, vh = 600, dsf = 1, init = null, gfx = 'fast' } = {}) {
  const srv = await serve(port);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dsf });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' || /LA |LA:|la /.test(m.text())) console.log('console.' + m.type() + ':', m.text().slice(0, 300)); });
  const TW = path.join(ROOT, 'node_modules/@phosphor-icons/web/src/index.js');
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(`http://localhost:${port}`)) return route.continue();
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(__dirname, 'tailwind.js'), contentType: 'application/javascript' });
    if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
    if (u.includes('generativelanguage') || u.includes('anthropic.com')) return route.fulfill({ status: 500, body: '{}' });
    return route.fulfill({ status: 404, body: '' });
  });
  await page.addInitScript(g => { try { if (g) localStorage.setItem('kelo-graphics', g); } catch (e) {} }, gfx);
  if (init) await page.addInitScript(init);
  await page.goto(`http://localhost:${port}/${pageName}`, { timeout: 420000 });
  await page.waitForFunction(() => typeof state !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof scene !== 'undefined', null, { timeout: 300000 });
  await page.waitForTimeout(5000);
  // midday, so pictures are lit (his calendar: noon now)
  await page.evaluate(() => { try { const c = ensureCalendar(); c.epoch = Date.now() - (12 - c.startHour) / 24 * WORLD_DAY_MS; if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); } catch (e) {} });
  const shot = async name => { const f = path.join(OUT, name + '.png'); await page.screenshot({ path: f, timeout: 300000 }); console.log('shot', f); return f; };
  return { browser, page, srv, errors, shot, close: async () => { await browser.close(); srv.close(); } };
}
module.exports = { open, OUT };
