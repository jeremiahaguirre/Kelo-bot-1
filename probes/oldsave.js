// Old-save check: a save made with LA in use on origin/main, then loaded on fix/std-la (same origin, so the same localStorage)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const serve = (root, port) => { const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(root)) { res.writeHead(403); return res.end(); } fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }); srv.listen(port); return { kill: () => srv.close() }; };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [mainRoot, branchRoot, port] = process.argv.slice(2);
  const browser = await chromium.launch();
  // 1. on main: LA unlocked, into LA, a while there, saved
  let srv = serve(mainRoot, port); await wait(1500);
  let ctx = await browser.newContext(), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/index.html`, { timeout: 420000 }); await wait(8000);
  const made = await page.evaluate(async () => {
    state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true;
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    await new Promise(r => setTimeout(r, 20000));
    const L = laState(); L.kubers = (L.kubers || 0) + 3;
    if (typeof saveState === 'function') saveState(); if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); await new Promise(r => setTimeout(r, 3000));
    const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
    return { ls, phase: laTrip.phase, kubers: L.kubers, keys: Object.keys(ls).length };
  });
  console.log('main save: phase', made.phase, 'kubers', made.kubers, 'keys', made.keys, 'errors', errs.length, errs.slice(0, 2).join(' | ').slice(0, 300)); console.log('la in save:', Object.entries(made.ls).filter(([k, v]) => /"la"\s*:/.test(v)).map(([k, v]) => k + ' ' + (v.match(/"kubers":\d+/) || ['no kubers'])[0]).join(', '));
  await ctx.close(); srv.kill(); await wait(1000);
  // 2. on the branch: the same storage, a fresh load
  srv = serve(branchRoot, port); await wait(1500);
  ctx = await browser.newContext(); page = await ctx.newPage(); const errs2 = [];
  page.on('pageerror', e => errs2.push(String(e)));
  await ctx.addInitScript(ls => { if (!sessionStorage.getItem('__seeded')) { localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('__seeded', '1'); } }, made.ls);
  await page.goto(`http://127.0.0.1:${port}/index.html`, { timeout: 420000 }); await wait(8000);
  const loaded = await page.evaluate(async () => {
    for (let i = 0; i < 60 && typeof laState !== 'function'; i++) await new Promise(r => setTimeout(r, 500));
    await ensureLaLoaded();
    await new Promise(r => setTimeout(r, 15000));
    return { laOn: Boolean(state.unlockedFeatures && state.unlockedFeatures.laExpansion), kubers: laState().kubers, phase: laTrip.phase, inLA: laTrip.inLA, gate: typeof laReadyGate !== 'undefined' && laReadyGate.open };
  });
  console.log('branch load:', JSON.stringify(loaded), 'page errors', errs2.length, errs2.slice(0, 3).join(' | '));
  await browser.close(); srv.kill();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
