// Live check, an old save on this build: a game is started in an older built site, given 1234 and a forklift and saved;
// its saved keys are loaded in this build's _site/. Prints the wallet, belongings and projects on both sides, page errors.
//   node scripts/live-old-save.cjs <older _site dir>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const serve = (root, port) => new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); }); s.listen(port, () => res(s)); });
const look = p => p.evaluate(() => JSON.stringify({ wallet: walletBalance(), belongings: (state.belongings || []).length, forklift: Boolean(typeof theForklift === 'function' && theForklift()), projects: (state.projects || []).map(q => q.key + ':' + q.status) }));
(async () => {
  const old = path.resolve(process.argv[2]), b = await chromium.launch(), out = {};
  let keys = null;
  for (const [name, root, port] of [['old', old, 8971], ['new', path.join(__dirname, '..', '_site'), 8972]]) {
    const s = await serve(root, port), c = await b.newContext({ viewport: { width: 320, height: 200 } }), errs = [];
    if (keys) await c.addInitScript(k => { if (!sessionStorage.getItem('__in')) { sessionStorage.setItem('__in', '1'); for (const [a, v] of Object.entries(k)) localStorage.setItem(a, v); } }, keys);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await p.evaluate(() => { decideNextAction = async () => {}; }); await p.waitForTimeout(8000);
    if (!keys) { await p.evaluate(() => { walletEarn(1234, 'check', 'check'); state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); state.projects = state.projects || []; state.projects.push({ id: 'old1', key: 'birdhouse', status: 'gathering', at: Date.now() }); savePersistentBrainStateNow(); });
      await p.waitForTimeout(500); keys = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))); }
    console.log(name, await look(p), '| page errors', errs.length, errs.slice(0, 3).join(' | '));
    await c.close(); s.close();
  }
  await b.close();
})();
