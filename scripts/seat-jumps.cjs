// BUG-259: how he comes onto his bed and his sofa: where he stands before, how far his hips and his place go in one frame, a line every 0.2 s while he settles.
// The checker's clock (scripts/solid-check.cjs), 1/60 s a frame, no picture: every build gets the same walk.   node scripts/seat-jumps.cjs <site> [places=bed,couch|all] [seats he made, a|b]
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [SITE, KEYS = 'bed,couch', MADE = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 320, height: 180 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7); await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  const out = await page.evaluate(async ({ KEYS, MADE }) => {
    const C = window.__clock; window.alert = () => {}; decideNextAction = async () => {}; getStuckInSnow = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    window.renderWorld = renderWorld = () => {}; const hold = () => { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    await C.idle(); let R = null; while (C.now < 60000) { hold(); await C.go(50); if (typeof renderer !== 'undefined' && renderer && renderer !== R) { R = renderer; R.render = () => { R.info.render.frame++; }; R.compile = () => new Set(); R.compileAsync = async () => {}; } }
    const out = [], v = new THREE.Vector3();
    for (const key of KEYS === 'all' ? Object.keys(TOWN_LOCATIONS) : KEYS ? KEYS.split(',').filter(k => TOWN_LOCATIONS[k]) : []) for (const from of [{ x: 6, z: 4 }]) {
      const P = TOWN_LOCATIONS[key]; state.currentLocKey = 'custom'; state.isBusy = true; state.targetPos = { ...from }; for (let i = 0; i < 3600 && Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z) > 0.5; i++) { hold(); await C.go(1000 / 60); }
      state.targetPos = { x: P.x, z: P.z }; let ok = null; state.currentLocKey = key; waitForArrival(90000).then(r => { ok = r; }); let still = 0, was = null, most = 0, root = 0, stood = null, n = 0; const path = [];
      for (; n < 6000 && still < 240; n++) { hold(); await C.go(1000 / 60); keloGroup.updateWorldMatrix(true, true); keloBody.getWorldPosition(v); const walk = keloSim.walking || state.isWalking, p = keloGroup.position;
        if (walk) { still = 0; stood = { x: state.botPos.x, z: state.botPos.z }; path.length = 0; most = root = 0; } else { still++; if (was) { const d = v.distanceTo(was.v); if (d > most) { most = d; } root = Math.max(root, Math.hypot(p.x - was.x, p.z - was.z)); } if (still % 12 === 1 && path.length < 14) path.push([v.x - P.x, v.y, v.z - P.z].map(q => q.toFixed(2)).join(',')); }
        was = { v: v.clone(), x: p.x, z: p.z }; }
      out.push(`${key} from ${from.x},${from.z}: arrived ${ok}, stands ${stood ? (stood.x - P.x).toFixed(2) + ',' + (stood.z - P.z).toFixed(2) : '?'} from it; hips most ${(most * 100).toFixed(1)} cm a frame, place ${(root * 100).toFixed(1)}; hips every 0.2 s: ${path.join(' ')}`);
      state.isSleeping = false; }
    // (a seat he made, carried out to the fire ring: how far off it he sits, for as long as he does)
    for (const name of MADE ? MADE.split('|') : []) { state.madeItems = state.madeItems || []; state.currentLocKey = 'custom'; state.isBusy = state.isPracticing = false; if (!state.belongings.some(b => b.name === name)) state.belongings.push({ name, category: 'furniture' }); let r = null, off = 0, n = 0, sat = 0, y = 0;
      sitOnMadeSeat(name).then(q => { r = String(q); }, e => { r = 'error ' + e.message; }); for (; n < 14400 && r === null; n++) { if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; await C.go(1000 / 60); if (makerSeat && makerSeat.k > 0.99) { sat++; off = Math.max(off, Math.hypot(keloGroup.position.x - makerSeat.mesh.position.x, keloGroup.position.z - makerSeat.mesh.position.z)); y = keloGroup.position.y; } }
      out.push(`${name}: ${r}, sat ${(sat / 60).toFixed(1)} s, most ${(off * 100).toFixed(1)} cm off its middle, he at ${y.toFixed(2)}, ${(n / 60).toFixed(0)} s in all`); }
    return { row: out };
  }, { KEYS, MADE });
  console.log(SITE, JSON.stringify({ ...out, row: undefined }), 'page errors', errors.length, errors[0] || ''); out.row.forEach(r => console.log('  ' + r));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
