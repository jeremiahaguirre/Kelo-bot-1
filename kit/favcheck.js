const { chromium } = require('playwright'); const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = process.env.KELO_ROOT, PORT = +process.env.PORT;
const T = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
(async () => {
  // serve under /Kelo-bot-1/ like GitHub Pages, so a root /favicon.ico request would show up
  const seen = [];
  const srv = http.createServer((req, r) => { seen.push(req.url); const u = decodeURIComponent(req.url.split('?')[0]); if (!u.startsWith('/Kelo-bot-1/')) { r.writeHead(404); return r.end(); }
    const p = path.join(ROOT, u.slice('/Kelo-bot-1'.length)); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(ok => srv.listen(PORT, ok));
  const b = await chromium.launch(); const page = await b.newPage();
  await page.route('**/*', route => route.request().url().startsWith(`http://localhost:${PORT}`) ? route.continue() : route.fulfill({ status: 404, body: '' }));
  for (const p of ['shop.html', 'privacy.html']) { await page.goto(`http://localhost:${PORT}/Kelo-bot-1/${p}`); await page.waitForTimeout(2500); }
  console.log('root favicon.ico requests:', seen.filter(u => u === '/favicon.ico').length, '| icon.svg requests:', seen.filter(u => /assets\/icon\.svg/.test(u)).length);
  await b.close(); srv.close();
})();
