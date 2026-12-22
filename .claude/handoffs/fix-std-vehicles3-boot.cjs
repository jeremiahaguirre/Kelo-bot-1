// boot({root, port, seed, ls}) -> {page, errors, close}
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
exports.boot = async ({ root = '/home/user/Kelo-bot-1/_site', port = 8960, seed, ls, wait = 15000, query = '' } = {}) => {
  const ROOT = path.resolve(root);
  const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => server.listen(port, r));
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 480, height: 320 } });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  if (seed !== undefined) await page.addInitScript(s => { let x = s >>> 0 || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }, seed);
  if (ls) await page.addInitScript(o => { if (!sessionStorage.getItem('__lsinit')) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__lsinit', '1'); } }, ls);
  page.on('console', m => { if (process.env.CON) console.log('[con]', m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${port}/${query}`, { waitUntil: 'load' }); await page.waitForTimeout(wait);
  return { page, errors, browser: b, close: async () => { await b.close(); server.close(); } };
};
