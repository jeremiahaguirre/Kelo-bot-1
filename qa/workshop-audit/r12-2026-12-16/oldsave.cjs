// Old save: play main, give him a casting on a Storehouse shelf (an older save's state), save; load that save on the branch.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const serve = (root, port) => new Promise(r => { const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } const t = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' }[path.extname(f)] || 'application/octet-stream'; res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res); }); s.listen(port, () => r(s)); });
(async () => {
  const PORT = 8971;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } });
  const run = async (root, fn) => {
    const s = await serve(root, PORT); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/`); await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof savePersistentBrainState === 'function', null, { timeout: 240000 });
    await page.waitForTimeout(15000);
    const out = await page.evaluate(fn); await page.close(); s.close(); return { out, errors };
  };
  const a = await run(process.env.MAIN_ROOT, () => {
    state.belongings.push('A large bronze propeller casting');
    state.storeCopies = state.storeCopies || []; state.storeCopies.push({ id: 'old-cast', name: 'A large bronze propeller casting', slot: 7, out: false });
    if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
    savePersistentBrainState();
    return { wallet: state.wallet || (typeof walletBalance === 'function' ? walletBalance() : null), copies: (state.storeCopies || []).filter(c => /casting/i.test(c.name)).length, keys: Object.keys(localStorage).length, vehicles: state.vehicles.length, belongings: state.belongings.map(b => b.name), saved: (() => { try { return JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /brain/i.test(k)) || '') || 'null') ? 'brain key present' : 'none'; } catch (e) { return 'unparsed'; } })(), lsKeys: Object.keys(localStorage) };
  });
  console.log('main', JSON.stringify(a));
  const c = await run(process.env.MAIN_ROOT, () => ({ belongings: state.belongings.map(b => b.name), copies: (state.storeCopies || []).map(c => c.name), unstored: state.unstoredItems }));
  console.log('main reload', JSON.stringify(c));
  const b = await run(process.env.KELO_ROOT, () => ({ wallet: state.wallet || (typeof walletBalance === 'function' ? walletBalance() : null), copies: (state.storeCopies || []).filter(c => /casting/i.test(c.name)).length, skidBay: workshopState().skidBay, kept: workshopState().kept, vehicles: state.vehicles.length, belongingNames: state.belongings.map(b => b.name), copiesAll: (state.storeCopies || []).map(c => c.name), unstored: state.unstoredItems, bayDrawn: Boolean(wsSkidBayGroup), skidsDrawn: wsSkidDrawn.size }));
  console.log('branch', JSON.stringify(b));
  await browser.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
