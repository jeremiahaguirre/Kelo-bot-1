// Open the side menu, visit every tab, list elements whose right edge goes past the menu (or the screen)
const { chromium } = require('playwright'); const path = require('path'), http = require('http'), fs = require('fs');
const V = path.join(__dirname, 'vendor'), ROOT = process.env.KELO_ROOT, PORT = +process.env.PORT || 8950;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' };
(async () => {
  const srv = http.createServer((req, r) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(ok => srv.listen(PORT, ok));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: vp });
    await page.route('**/*', route => { const u = route.request().url();
      if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(V, 'tailwind.js'), contentType: 'application/javascript' });
      if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
      if (u.startsWith(`http://localhost:${PORT}`)) return route.continue(); return route.fulfill({ status: 404, body: '' }); });
    await page.addInitScript(() => { try { localStorage.setItem('kelo1_fresh_world_2026_11_17', '1'); } catch (e) {} });
    await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 600000 });
    await page.waitForFunction(() => typeof state !== 'undefined' && document.getElementById('sideMenu'), null, { timeout: 600000 });
    await page.waitForTimeout(8000);
    await page.evaluate(() => document.getElementById('btnToggleMenu').click()); await page.waitForTimeout(1500);
    const tabs = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-tab]')].map(b => b.getAttribute('data-tab')))]);
    for (const t of tabs) {
      const r = await page.evaluate(t => {
        const btn = document.querySelector(`[data-tab="${t}"]`); btn && btn.click(); document.getElementById('sideMenu').style.transition = 'none'; void document.body.offsetWidth;
        const menu = document.getElementById('sideMenu').getBoundingClientRect();
        const pane = document.getElementById('tab-' + t); if (!pane) return null;
        pane.querySelectorAll('details').forEach(d => d.open = true);
        const right = Math.min(menu.right, window.innerWidth) + 1, out = [];
        pane.querySelectorAll('*').forEach(el => { const b = el.getBoundingClientRect(); if (b.width && b.right > right && !out.some(o => o.el.contains && false)) out.push({ el, b }); });
        // report the outermost overflowing elements only
        const top = out.filter(o => !out.some(p => p !== o && p.el.contains(o.el)));
        return top.slice(0, 6).map(o => `${o.el.tagName.toLowerCase()}${o.el.id ? '#' + o.el.id : ''}.${String(o.el.className).split(' ').slice(0, 3).join('.')} right=${Math.round(o.b.right)} limit=${Math.round(right)} w=${Math.round(o.b.width)}`);
      }, t);
      if (r && r.length) console.log(vp.width, t, JSON.stringify(r));
    }
    console.log(vp.width, 'done');
    await page.close();
  }
  await browser.close(); srv.close();
})();
