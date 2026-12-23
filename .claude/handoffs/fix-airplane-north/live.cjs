const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.SITE || '/home/user/Kelo-bot-1/_site', PORT = Number(process.argv[3] || 8941), WAIT = Number(process.env.WAIT || 3000);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const c = await p.context().newCDPSession(p); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let code = 0;
  try {
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForFunction('typeof scene!=="undefined"&&scene&&typeof wsCraneRigs!=="undefined"&&wsCraneRigs.hangar20T&&wsCraneRigs.north20T', null, { timeout: 60000, polling: 250 }); await p.waitForTimeout(WAIT);
    const out = await p.evaluate(`(async()=>{${fs.readFileSync(process.argv[2], 'utf8')}})()`);
    if (out && out.shots) { for (const [k, u] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT || path.dirname(process.argv[2]), k + '.png'), Buffer.from(u.split(',')[1], 'base64')); delete out.shots; }
    console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 0));
  } catch (e) { console.log('ERR', e.message.slice(0, 600)); code = 1; }
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | ').slice(0, 300));
  await b.close(); srv.close(); process.exit(code);
});
