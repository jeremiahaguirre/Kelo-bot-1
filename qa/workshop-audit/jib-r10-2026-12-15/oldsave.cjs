// Old-save check: a save made on a build of main loads on the branch build (same origin, same browser profile,
// HTTP cache off). Prints what was saved, what loaded, and page errors on each.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream', '.mp3': 'audio/mpeg' };
const PORT = 8961, PROFILE = process.argv[2];
function serve(root) {
  const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res); });
  return new Promise(r => s.listen(PORT, () => r(s)));
}
const SNAP = () => ({ stamp: localStorage.getItem('kelo1_fresh_start_2026_12_14'), keys: Object.keys(localStorage).length, money: typeof state !== 'undefined' && state.wallet ? JSON.stringify(state.wallet).slice(0, 60) : (typeof state !== 'undefined' ? state.money : null),
  belongings: typeof state !== 'undefined' ? (state.belongings || []).length : null, day: typeof state !== 'undefined' ? state.day || state.gameDay || null : null, vehicles: typeof state !== 'undefined' ? (state.vehicles || []).length : null,
  diary: typeof state !== 'undefined' ? (state.diaryEntries || []).length : null, layout: typeof state !== 'undefined' && state.workshop ? state.workshop.layoutVersion : null });
async function phase(root, label, ms, extra) {
  const server = await serve(root);
  const ctx = await chromium.launchPersistentContext(PROFILE, { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], viewport: { width: 1280, height: 720 } });
  const page = ctx.pages()[0] || await ctx.newPage();
  const cdp = await ctx.newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof state !== 'undefined', null, { timeout: 240000 });
  await page.waitForTimeout(ms);
  const r = await page.evaluate(extra || (() => null));
  if (label === 'main') await page.evaluate(() => { if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); });
  await page.waitForTimeout(3000);
  const snap = await page.evaluate(SNAP);
  console.log(label, JSON.stringify(snap), 'extra', JSON.stringify(r), 'page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await ctx.close(); server.close();
}
(async () => {
  await phase(process.env.MAIN_SITE, 'main', 90000);
  await phase(process.env.BRANCH_SITE, 'branch', 60000, () => {
    if (typeof buildNorthBuilding3D === 'function') { if (!wsGroup && typeof buildWorkshop3D === 'function') buildWorkshop3D(); buildNorthBuilding3D(); }
    const m = typeof wnModels !== 'undefined' && wnModels.taurus;
    return { jib: Boolean(typeof northJibRig !== 'undefined' && northJibRig), jibCollider: (worldObstacles || []).filter(o => o.northJib).length, tableCastingShown: m ? m.userData.work.visible : null, gmTable: typeof workshopState === 'function' ? workshopState().gmTable || null : null };
  });
})().catch(e => { console.error(e); process.exit(1); });
