// Unit check in the real page: supply lists bundle into one open card; stale surplus goes wholesale
const { chromium } = require('playwright'); const path = require('path'), http = require('http'), fs = require('fs');
const V = path.join(__dirname, 'vendor'), ROOT = process.env.KELO_ROOT, PORT = +process.env.PORT || 8940;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' };
(async () => {
  const srv = http.createServer((req, r) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(ok => srv.listen(PORT, ok));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } }); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', route => { const u = route.request().url();
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(V, 'tailwind.js'), contentType: 'application/javascript' });
    if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
    if (u.startsWith(`http://localhost:${PORT}`)) return route.continue(); return route.fulfill({ status: 404, body: '' }); });
  await page.addInitScript(() => { try { localStorage.setItem('kelo1_fresh_world_2026_11_17', '1'); } catch (e) {} });
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 600000 });
  await page.waitForFunction(() => typeof farm2SupplyOrder === 'function' && typeof state !== 'undefined' && state.farm, null, { timeout: 600000 });
  await page.waitForTimeout(5000);
  const out = await page.evaluate(() => {
    const X = farm2State(); X.startedAt = X.startedAt || Date.now(); X.supOrders = {};
    const before = state.requestsToUser.filter(r => r.farm && /^mixed-sup-/.test(r.farmList || '')).length;
    farm2SupplyOrder(['premix', 'oyster'], 'test 1'); farm2SupplyOrder(['vetkit'], 'test 2'); farm2SupplyOrder(['bottles'], 'test 3');
    const lists = state.requestsToUser.filter(r => r.farm && /^mixed-sup-/.test(r.farmList || ''));
    // surplus: 300 kg of apples and 200 eggs, laid long ago
    const d = Math.floor(farmDayNow()); X.store.apple = { n: 300, day: d - 200 }; X.store.eggs = { n: 200, day: d - 30 }; X.store.carrot = { n: 5, day: d };
    const earnBefore = farmState().earnings;
    farm2SellWholesale();
    return { listsBefore: before, listsAfter: lists.length, lines: lists[0] && lists[0].lines.map(l => l.key),
      appleUnitsLeft: +farm2StoreUnits('apple').toFixed(1), eggsLeft: farm2StoreHas('eggs'), carrotKgLeft: farm2StoreHas('carrot'),
      earned: +(farmState().earnings - earnBefore).toFixed(2), log: (farmState().log || [])[0] };
  });
  console.log(JSON.stringify(out)); console.log('page errors:', errs.length ? errs.slice(0, 3).join(' | ') : 'none');
  await browser.close(); srv.close();
})();
