const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.SITE), PORT = 8970;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 960, height: 640 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.evaluate(() => { decideNextAction = async () => {}; }); await p.waitForTimeout(12000);
  const out = await p.evaluate(fs.readFileSync(process.argv[2], 'utf8'));
  if (out && out.shots) { fs.mkdirSync(process.argv[3], { recursive: true }); out.shots.forEach(([n, u]) => fs.writeFileSync(path.join(process.argv[3], n + '.jpg'), Buffer.from(u.split(',')[1], 'base64'))); delete out.shots; }
  console.log(typeof out === 'string' ? out : JSON.stringify(out)); await b.close(); server.close();
});
