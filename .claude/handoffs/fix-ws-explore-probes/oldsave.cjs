// Old save: play a build of main for a while, save, then load that browser storage on this branch's build (same
// origin) and check it loads: 0 page errors, the wallet, the day and his belongings as saved.
// OLD_ROOT=<main _site> KELO_ROOT=<branch _site> node oldsave.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream' };
let root = process.env.OLD_ROOT;
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const PORT = 8000 + (process.pid % 900);
const summary = () => ({ money: state.money, day: typeof worldNow === 'function' ? worldNow().day : null, belongings: (state.belongings || []).length, tools: (state.toolInventory || []).length, known: Object.keys(workshopState().known || {}).length, bot: [Math.round(state.botPos.x), Math.round(state.botPos.z)] });
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (init) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 200 } });
    if (init) await ctx.addInitScript(s => { if (!sessionStorage.getItem('__seeded')) { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); } }, init);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof workshopState === 'function', null, { timeout: 240000 });
    return { ctx, page, errors };
  };
  // 1. main: play 60 s, give him something to remember, save
  const A = await run(null);
  await A.page.waitForTimeout(60000);
  const before = await A.page.evaluate(new Function('return (' + summary.toString() + ')()'));
  await A.page.evaluate(() => { if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); });
  const store = await A.page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
  console.log('main saved', JSON.stringify(before), 'keys', Object.keys(store).length, 'page errors', A.errors.length, A.errors.slice(0, 2));
  await A.ctx.close();
  // 2. this branch: load that storage
  root = process.env.KELO_ROOT;
  const B = await run(store);
  await B.page.waitForTimeout(20000);
  const after = await B.page.evaluate(new Function('return (' + summary.toString() + ')()'));
  console.log('branch loaded', JSON.stringify(after), 'page errors', B.errors.length, B.errors.slice(0, 3));
  await browser.close(); server.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
