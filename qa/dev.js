// Dev driver: node dev.js <steps.js>  — steps file exports async (page, h) => {}
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = process.env.KELO_ROOT || '/home/user/Kelo-bot-1';
const PORT = +process.env.PORT || 8911;
const OUT = process.env.OUT || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(data); });
});
(async () => {
  await new Promise(r => srv.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: +process.env.VW || 1280, height: +process.env.VH || 800 }, deviceScaleFactor: +process.env.DSF || 1 });
  if (process.env.STORAGE) await ctx.addInitScript(s => { if (!sessionStorage.getItem('__seeded')) { const o = JSON.parse(s); localStorage.clear(); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); sessionStorage.setItem('__seeded', '1'); } }, fs.readFileSync(process.env.STORAGE, 'utf8'));
  // GFX=high|balanced|fast: the game's graphics setting for this run (High draws at the device's 2x, Medium caps at 1.5)
  if (process.env.GFX) await ctx.addInitScript(g => { try { localStorage.setItem('kelo-graphics', g); } catch (e) {} }, process.env.GFX);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') console.log('console.error:', m.text().slice(0, 300)); });
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(__dirname, 'vendor', 'tailwind.js'), contentType: 'application/javascript' });
    if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
    if (u.startsWith(`http://localhost:${PORT}`)) return route.continue();
    if (u.includes('wikipedia.org')) return route.fulfill({ body: '{"query":{"search":[]}}', contentType: 'application/json' });
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 420000 });
  await page.waitForTimeout(4000);
  await page.evaluate(() => { state.isCollectingMail = true; });
  const h = {
    shot: async name => { const box = await page.evaluate(() => { const r = renderer.domElement.getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 10); const q = renderer.domElement.getBoundingClientRect(); return { x: q.left, y: q.top, width: q.width, height: q.height }; }); const hi = +process.env.SHOTDSF || 0; if (hi) { await cdp.send('Emulation.setDeviceMetricsOverride', { width: +process.env.VW || 1280, height: +process.env.VH || 800, deviceScaleFactor: hi, mobile: false }); await page.waitForTimeout(1500); } await page.screenshot({ path: path.join(OUT, name + '.png'), timeout: 300000, clip: box }); if (hi) await cdp.send('Emulation.setDeviceMetricsOverride', { width: +process.env.VW || 1280, height: +process.env.VH || 800, deviceScaleFactor: 1, mobile: false }); console.log('shot', name); },
    ev: (fn, a) => page.evaluate(fn, a), wait: ms => page.waitForTimeout(ms), errors
  };
  try { await require(path.resolve(process.argv[2]))(page, h); } catch (e) { console.log('STEP ERROR', e.message); }
  console.log('page errors:', errors.length ? errors.slice(0, 10) : 'none');
  await browser.close(); srv.close();
})();
