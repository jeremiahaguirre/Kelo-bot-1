// Old save: play main's build (LA unlocked, wallet money), save, copy every localStorage key into our build, load.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const serve = (root, port) => new Promise(r => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }; res.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }).listen(port, () => r(s)); });
(async () => {
  const [MAIN, OURS] = process.argv.slice(2);
  await serve(MAIN, 8901); await serve(OURS, 8901 + 1);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 640, height: 360 } });
  const run = async (port, fn) => { const p = await ctx.newPage(); const c = await p.context().newCDPSession(p); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:' + port + '/', { timeout: 300000 });
    await p.waitForFunction(() => typeof state !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup, null, { timeout: 300000 }); await p.waitForTimeout(10000);
    const r = await p.evaluate(fn); await p.waitForTimeout(3000); const out = { r, errs: errs.length, first: errs.slice(0, 2) }; await p.close(); return out; };
  const A = await run(8901, () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; walletEarn(777, 'test', 'old save money'); savePersistentBrainStateNow();
    const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); } return { keys: Object.keys(ls).length, bal: walletBalance(), la: laUnlocked ? laUnlocked() : state.unlockedFeatures.laExpansion, ls }; });
  const ls = A.r.ls; delete A.r.ls; console.log('main save', JSON.stringify(A));
  // (localStorage is per origin: copy it onto our build's origin)
  const p2 = await ctx.newPage(); await p2.goto('http://localhost:8902/404-blank', { timeout: 60000 }).catch(() => {}); await p2.evaluate(ls => { localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); }, ls); await p2.close();
  const B = await run(8902, () => ({ bal: walletBalance(), la: typeof laUnlocked === 'function' ? laUnlocked() : null, fresh: localStorage.getItem('kelo1_fresh_start_2026_12_14') !== null, builds: (state.completedBuilds || state.builds || []).length, keys: localStorage.length }));
  console.log('our load', JSON.stringify(B));
  await b.close(); process.exit(0);
})();
