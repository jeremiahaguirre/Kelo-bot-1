// Compare live r128 main with the r187 merge: errors/warnings, mist, post chain, and mean colour of fixed views per level
const { chromium } = require('playwright'); const path = require('path'), http = require('http'), fs = require('fs');
const V = path.join(__dirname, 'vendor'); const OUT = process.env.OUT; const PORT = +process.env.PORT || 8920;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.woff2': 'font/woff2' };
const roots = { r128: '/home/user/wt/main', r187: '/home/user/wt/tj' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const res = {};
  for (const [tag, ROOT] of Object.entries(roots)) {
    const srv = http.createServer((req, r) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
    await new Promise(ok => srv.listen(PORT, ok));
    for (const level of ['balanced', 'high']) {
      const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
      const errs = [], warns = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') warns.push(m.text().slice(0, 160)); });
      await page.route('**/*', route => { const u = route.request().url();
        if (u.includes('three.min.js')) return route.fulfill({ path: path.join(V, 'three.min.js'), contentType: 'application/javascript' });
        if (u.includes('OrbitControls.js')) return route.fulfill({ path: path.join(V, 'OrbitControls.js'), contentType: 'application/javascript' });
        if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(V, 'tailwind.js'), contentType: 'application/javascript' });
        if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
        if (u.startsWith(`http://localhost:${PORT}`)) return route.continue(); return route.fulfill({ status: 404, body: '' }); });
      await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_fresh_world_2026_11_17', '1'); } catch (e) {} }, level);
      await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 600000 });
      await page.waitForFunction(() => typeof state !== 'undefined' && typeof renderer !== 'undefined' && renderer && typeof exploreGoToPlace === 'function', null, { timeout: 600000 });
      await page.evaluate(() => { const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = 12.5; });
      await page.waitForTimeout(15000);
      const info = await page.evaluate(() => ({ three: THREE.REVISION, fog: typeof LOOK_FOG_OK !== 'undefined' ? LOOK_FOG_OK : null, level: typeof graphicsLevel !== 'undefined' ? graphicsLevel : null, passes: postComposer ? postComposer.passes.map(p => p.constructor.name) : null, tm: renderer.toneMapping, exp: renderer.toneMappingExposure }));
      const views = {};
      for (const v of ['overview', 'cafes', 'storehouse']) {
        await page.evaluate(v => { exploreGoToPlace(v); }, v).catch(() => {});
        await page.waitForTimeout(9000);
        const shot = await page.screenshot({ timeout: 300000, animations: 'disabled' });
        fs.writeFileSync(`${OUT}/${tag}-${level}-${v}.png`, shot);
        views[v] = await page.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = 200; c.height = 125; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 200, 125); const d = x.getImageData(0, 0, 200, 125).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return [r / n, g / n, b / n].map(z => +z.toFixed(1)); }, shot.toString('base64'));
      }
      res[`${tag}-${level}`] = { ...info, views, errors: errs.slice(0, 3), threeWarnings: [...new Set(warns.filter(w => /THREE|WebGL|shader/i.test(w)))].slice(0, 6) };
      console.log(tag, level, JSON.stringify(res[`${tag}-${level}`]));
      await page.close();
    }
    await new Promise(ok => srv.close(ok));
  }
  await browser.close();
})();
