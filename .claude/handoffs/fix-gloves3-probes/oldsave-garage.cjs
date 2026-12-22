// An old save with a half-done job of each kind: started on SITE_OLD (a build of main), the browser's own storage carried
// into SITE_NEW, each job there taken up again to its end. node oldsave.cjs   (env SITE_OLD, SITE_NEW)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
let ROOT = process.env.SITE_OLD; const PORT = 9000 + Math.floor(Math.random() * 9000);
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const JOBS = (process.env.JOBS || 'edm,dmls@edm,dmls@furnace,plasma,garage,glassstudio').split(',');
srv.listen(PORT, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 240, height: 160 }, serviceWorkers: 'block' }), errs = [];
  const open = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(path.basename(path.dirname(ROOT)) + ': ' + e.message)); const c = await ctx.newCDPSession(p); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { timeout: 60000, polling: 20 });
    await p.waitForFunction(() => { if (typeof renderer === 'undefined' || !renderer) return false; renderer.render = () => {}; return true; }, null, { timeout: 60000, polling: 20 });
    await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof buildWorkshop3D === 'function' && typeof wsCollectCycle === 'function', null, { timeout: 60000 }); await p.waitForTimeout(3000); return p; };
  let p = await open();
  const made = await p.evaluate(async jobs => {
    const w = workshopState(); wsCycleTick = () => {}; { const nm = 'A blue pickup truck'; state.belongings.push({ name: nm, category: 'vehicle' }); if (typeof invalidateOwnedCache === 'function') invalidateOwnedCache(); const v = registerVehicle(nm); if (v) v.fuel = 100; }
    const seen = [...jobs].map((j, i) => { const [key, at] = j.split('@'), d = WORKSHOP_MACHINES[key], job = key === 'garage' ? { service: 'oil' } : {}; if (key === 'garage') job.vehicle = garageVehicles()[0]; const plan = d.plan(job); if (!plan) return j + ' no plan';
      const stops = plan.stops, k = at || (key === 'glassstudio' ? 'glasstools' : key), idx = key === 'garage' ? Math.min(3, stops.length - 1) : at ? stops.findIndex(s => s.key === at) : key === 'edm' ? 1 : key === 'glassstudio' ? stops.findIndex(s => s.resumable) : 0, c = WS_CYCLES[key], alone = Boolean(at || c && c.alone), title = key === 'plasma' ? 'Cutting a steel bracket out of the plate' : key === 'glassstudio' ? 'Shaping at the bench with the jacks' : key === 'garage' ? 'Pulling the drain plug' : plan.title;
      const jj = { ...job }; if (jj.vehicle) jj.vehicle = undefined; w.cycles.push({ id: 'old' + i, key, job: jj, stopIdx: idx, stopKey: stops[idx] ? stops[idx].key : k, floor: stops[idx] && stops[idx].floor || d.floor || 1, title, product: plan.product || plan.title, alone, startAt: Date.now() - 7e8, durMs: 6e5, doneMs: alone ? 0 : 3e5, collect: '' }); return j; });
    Object.values(WORKSHOP_SUPPLIES).forEach(s => state.toolInventory.push(s.ask)); state.workshop.cyclesOld = w.cycles.length; savePersistentBrainState(); return { seen, wallet: state.wallet && state.wallet.balance, tools: state.toolInventory.length };
  }, JOBS);
  await p.waitForTimeout(1500); await p.close(); ROOT = process.env.SITE_NEW; p = await open();
  p.setDefaultTimeout(150000);
  const out = await p.evaluate(async made => {
    const R = { made, wallet: state.wallet && state.wallet.balance, tools: state.toolInventory.length, cycles: (state.workshop.cycles || []).map(c => c.key + '@' + c.stopKey), got: [], gloves: {} }; wsCycleTick = () => {}; wsWorldHourMs = () => 12000; if (typeof snowLies === 'function') snowLies = () => false; researchSnowTravel = async () => false;
    if (!wsGroup) buildWorkshop3D(); ['heatGloves', 'cutGloves'].forEach(k => { if (WORKSHOP_SUPPLIES[k]) state.toolInventory.push(WORKSHOP_SUPPLIES[k].ask); });
    let vt = performance.now(); const ep = Date.now() - vt; performance.now = () => vt; Date.now = () => Math.round(ep + vt); let rafs = [], timers = [], id = 1e6; window.requestAnimationFrame = f => { rafs.push(f); return ++id; }; window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: vt + (+ms || 0), f, a }); return id; }; const rc = window.clearTimeout.bind(window); window.clearTimeout = i => { timers = timers.filter(t => t.id !== i); rc(i); };
    const ch = new MessageChannel(); let go = null; ch.port1.onmessage = () => go && go(); const y = () => new Promise(r => { go = r; ch.port2.postMessage(0); });
    const step = async () => { await y(); vt += 1000 / 30; const due = timers.filter(t => t.at <= vt).sort((a, b) => a.at - b.at); timers = timers.filter(t => t.at > vt); due.forEach(t => { try { t.f(...t.a); } catch (e) {} }); const q = rafs; rafs = []; q.forEach(f => f(vt)); await y(); const k = workGloves.heat.st ? 'heat' : workGloves.cut.st ? 'cut' : nitrileWorn() ? 'nitrile' : ''; if (k && R.now) (R.gloves[R.now] = R.gloves[R.now] || new Set()).add(k); };
    const until = async (t, s) => { const e = vt + s * 1000; while (!t() && vt < e) await step(); return t(); };
    for (const rec of [...state.workshop.cycles]) { R.now = null; for (let i = 0; i < 4; i++) { if (await until(() => keloIsFree() && !indoorTrip.active && !state.isWalking && wsHandsFree(), 60)) break; state.isBusy = state.isPracticing = false; } R.now = rec.key + '@' + rec.stopKey; if (rec.key === 'garage') rec.job.vehicle = garageVehicles()[0];
      let r = null; const t0 = vt; wsCollectCycle(rec).then(x => { r = x; }, e => { r = 'threw ' + e.message; }); await until(() => r !== null, 900); R.got.push(R.now + ' ' + r + ' ' + Math.round((vt - t0) / 1000) + ' s' + (r === null || r === false ? ' at: ' + state.moodTitle : '')); if (r === null) break; }
    R.gloves = Object.entries(R.gloves).map(([k, v]) => k + ': ' + [...v].join('+')); delete R.now; R.left = state.workshop.cycles.map(c => c.key + '@' + c.stopKey); return R;
  }, made).catch(e => 'ERR ' + e.message.slice(0, 500));
  console.log(JSON.stringify(out, null, 1), '\npage errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close(); srv.close();
});
