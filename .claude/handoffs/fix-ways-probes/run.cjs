// usage: node lib.cjs script.js [port] : loads _site, runs script.js inside the page as async fn, prints JSON
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.SITE || path.join(__dirname, '..', '..', '..', '_site'), PORT = Number(process.argv[3] || 8941);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 240, height: 160 } });
  const c = await p.context().newCDPSession(p); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^PROBE/.test(m.text())) console.log(m.text()); });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(12000);
  try { console.log(JSON.stringify(await p.evaluate(`(async()=>{${fs.readFileSync(process.argv[2], 'utf8')}})()`), null, 1)); } catch (e) { console.log('ERR', e.message); }
  console.log('page errors', errs.length, errs.slice(0, 3)); await b.close(); server.close();
});
