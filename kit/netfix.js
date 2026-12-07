const { chromium } = require('playwright'); const path = require('path'), http = require('http'), fs = require('fs');
const V = path.join(__dirname, 'vendor'), ROOT = process.env.KELO_ROOT, PORT = +process.env.PORT;
const T = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
(async () => {
  const srv = http.createServer((req, r) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(ok => srv.listen(PORT, ok));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl'] }); const page = await b.newPage();
  const calls = { gemini: 0, summary: 0, wiktionary: 0, api: 0 }; let geminiStatus = 503;
  await page.route('**/*', route => { const u = route.request().url();
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(V, 'tailwind.js'), contentType: 'application/javascript' });
    if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
    if (u.includes('generativelanguage')) { calls.gemini++; return geminiStatus === 200 ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }) }) : route.fulfill({ status: geminiStatus, body: '{}' }); }
    if (u.includes('/api/rest_v1/page/summary/')) { calls.summary++; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'Hydraulic fluid', extract: 'Hydraulic fluids are the medium by which power is transferred in hydraulic machinery.' }) }); }
    if (u.includes('wiktionary.org')) { calls.wiktionary++; return route.fulfill({ status: 404, body: '' }); }
    if (u.includes('w/api.php') && u.includes('titles=')) { calls.api++; const miss = /mineral-based/.test(decodeURIComponent(u)); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: miss ? { '-1': { title: 'x', missing: '' } } : { '123': { title: 'Hydraulic fluid' } } } }) }); }
    if (u.includes('w/api.php')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"query":{"search":[{"title":"Hydraulic fluid"}]}}' });
    if (u.includes('duckduckgo')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    if (u.startsWith(`http://localhost:${PORT}`)) return route.continue(); return route.fulfill({ status: 404, body: '' }); });
  await page.addInitScript(() => { try { localStorage.setItem('kelo1_fresh_world_2026_11_17', '1'); } catch (e) {} });
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 600000 });
  await page.waitForFunction(() => typeof callGeminiJSON === 'function' && typeof lookUpAnywhere === 'function', null, { timeout: 600000 });
  await page.waitForTimeout(3000);
  calls.gemini = 0;
  const r1 = await page.evaluate(async () => { apiKey = 'TESTKEY'; const a = await callGeminiJSON([{ text: 'x' }]); const b = await callGeminiJSON([{ text: 'y' }]); return { a, b }; });
  const afterBusy = calls.gemini;
  geminiStatus = 200;
  const r2 = await page.evaluate(async () => { Object.values(geminiCooldown).forEach(c => { c.until = 0; }); return callGeminiJSON([{ text: 'z' }]); });
  const look = await page.evaluate(async () => [await lookUpAnywhere('mineral-based hydraulic fluid'), await lookUpAnywhere('hydraulic fluid')].map(r => r && r.title));
  console.log(JSON.stringify({ busyCalls: afterBusy, firstTwo: r1, afterCooldownOk: r2, cooldownCleared: await page.evaluate(() => Object.keys(geminiCooldown)), lookups: look, calls }));
  await b.close(); srv.close();
})();
