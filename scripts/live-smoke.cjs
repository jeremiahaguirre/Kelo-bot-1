// Loads the built site (_site/) in Chromium and reports page errors, local 4xx and the real-model count.
//   npm run build:site && node scripts/live-smoke.cjs [port]
// Serves _site/ itself, turns the HTTP cache off (a cached index.html can name an old bundle and 404),
// waits 15 s for the world, prints one line, exits 1 on any page error or local 4xx.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = Number(process.argv[2] || 8931);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const bad = []; p.on('response', r => { if (r.status() >= 400 && r.url().includes('localhost')) bad.push(r.status() + ' ' + r.url()); });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  const n = await p.evaluate(() => typeof REAL_MODELS !== 'undefined' ? REAL_MODELS.length : -1);
  console.log(`real models ${n}; page errors ${errs.length}${errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''}; local 4xx ${bad.length}${bad.length ? ' ' + JSON.stringify(bad.slice(0, 5)) : ''}`);
  await b.close(); server.close(); process.exit(errs.length || bad.length ? 1 : 0);
});
