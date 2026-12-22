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
  const made = await p.evaluate(async () => {
    const bom = bomFromTemplate('greenhouse'), i = bom.subs.findIndex(q => /glazing/i.test(q.name)); bom.subs.forEach((q, k) => { q.lines.forEach(l => { l.got = l.qty; }); if (k < i) { q.built = true; q.stepsDone = q.steps.length; } }); Object.assign(bom.subs[i], { stepsDone: 1, workTick: 2 });
    bom.tools.forEach(t => state.toolInventory.push('A ' + t.name.toLowerCase())); state.buildProjects = [{ id: 'build-gl', target: 'greenhouse', why: '', status: 'gathering', startedAt: Date.now(), bom, readings: [], tests: {}, parcels: 0, site: null }]; siteFor(state.buildProjects[0]);
    const plan = MEGA_BUILD_PLANS.find(q => q.mega.id === 'observatory' && q.mega.stageName === 'dome'), L = megaLongTerm(); L.lt.megaProgress.observatory = plan.mega.stage - 1; L.api.saveLongTerm(L.lt, window.localStorage);
    plan.materials.forEach(m => state.belongings.push({ name: m.ask, at: Date.now() })); state.projects.push({ key: plan.key, status: 'gathering', at: Date.now(), work: { hauled: { 0: 'set', 1: 'set' }, carried: true, workedMs: plan.mega.hours * MEGA_HOUR_MS * 0.5, sessions: 1 } });
    Object.assign(quarryState(), { stage: 5, shiftWork: { 'Drilling the blast holes': 1 } }); Object.values(WORKSHOP_SUPPLIES).forEach(q => state.toolInventory.push(q.ask)); state.toolInventory.push('A box of blasting explosives (dynamite)', 'A cordless drill'); savePersistentBrainState();
    return { tools: state.toolInventory.length, wallet: state.wallet && state.wallet.balance };
  });
  await p.waitForTimeout(1500); await p.close(); ROOT = process.env.SITE_NEW; p = await open();
  p.setDefaultTimeout(150000);
  const out = await p.evaluate(async made => {
    const R = { made, wallet: state.wallet && state.wallet.balance, tools: state.toolInventory.length, cycles: (state.workshop.cycles || []).map(c => c.key + '@' + c.stopKey), got: [], gloves: {} }; wsCycleTick = () => {}; wsWorldHourMs = () => 12000; if (typeof snowLies === 'function') snowLies = () => false; researchSnowTravel = async () => false;
    if (!wsGroup) buildWorkshop3D(); ['heatGloves', 'cutGloves'].forEach(k => { if (WORKSHOP_SUPPLIES[k]) state.toolInventory.push(WORKSHOP_SUPPLIES[k].ask); });
    let vt = performance.now(); const ep = Date.now() - vt; performance.now = () => vt; Date.now = () => Math.round(ep + vt); let rafs = [], timers = [], id = 1e6; window.requestAnimationFrame = f => { rafs.push(f); return ++id; }; window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: vt + (+ms || 0), f, a }); return id; }; const rc = window.clearTimeout.bind(window); window.clearTimeout = i => { timers = timers.filter(t => t.id !== i); rc(i); };
    const ch = new MessageChannel(); let go = null; ch.port1.onmessage = () => go && go(); const y = () => new Promise(r => { go = r; ch.port2.postMessage(0); });
    const step = async () => { await y(); vt += 1000 / 30; const due = timers.filter(t => t.at <= vt).sort((a, b) => a.at - b.at); timers = timers.filter(t => t.at > vt); due.forEach(t => { try { t.f(...t.a); } catch (e) {} }); const q = rafs; rafs = []; q.forEach(f => f(vt)); await y(); const k = workGloves.heat.st ? 'heat' : workGloves.cut.st ? 'cut' : nitrileWorn() ? 'nitrile' : ''; if (k && R.now) (R.gloves[R.now] = R.gloves[R.now] || new Set()).add(k); };
    const until = async (t, s) => { const e = vt + s * 1000; while (!t() && vt < e) await step(); return t(); };
    megaWhyNotNow = () => null; readyToOperate = () => true; assemblyWorkMs = () => 5000; const p = state.buildProjects[0], sub = p.bom.subs.find(q => !q.built), plan = MEGA_BUILD_PLANS.find(q => q.mega.id === 'observatory' && q.mega.stageName === 'dome'), mp = state.projects.find(q => q.key === plan.key);
    R.loaded = { sub: sub.name, stepsDone: sub.stepsDone, tick: sub.workTick, dome: mp && mp.work, quarry: state.quarry.shiftWork }; plan.mega.hours = 0.02; if (mp) mp.work.workedMs = 0.01 * MEGA_HOUR_MS; state.isBusy = true; await until(() => weldRig.built, 60); state.isBusy = false;
    const worn = () => { const q = workGloveWorn(); return q ? q.kind : 'bare'; };
    for (const [nm, f] of [['dome', () => buildMegaStage(mp, plan, 'probe')], ['quarry', () => typeof gloveAtPlace === 'function' ? gloveAtPlace('quarry', true) : Promise.resolve('none')], ['glazing', () => buildNextSubAssembly(p.id)]]) {
      for (let i = 0; i < 4; i++) { if (await until(() => keloIsFree() && !indoorTrip.active && !state.isWalking && !workGloveWorn(), 100)) break; state.isBusy = state.isPracticing = false; }
      if (nm === 'quarry') { state.botPos = { x: SITE.quarry.office.x + 6, z: SITE.quarry.office.z + 14 }; state.targetPos = { ...state.botPos }; await until(() => false, 4); }
      const seen = {}; if (nm === 'quarry') { glovePlacesBuild(); const Z = GLOVE_PLACES.quarry; R.q = JSON.stringify({ model: Boolean(Z.model), there: Z.there && Z.there(), full: gloveHandsFull(), obj: carriedObject && carriedObject.name, worn: worn(), owned: supplyOwned('leatherGloves'), stage: state.quarry.stage, at: Z.at, free: keloIsFree() }); } let r = null; const t0 = vt; f().then(x => { r = x; }, e => { r = 'threw ' + e.message; }); await until(() => { const k = String(state.moodTitle).replace(/\(.*/, '').slice(0, 45) + '|' + worn(); seen[k] = 1; return r !== null; }, 700);
      R.got.push([nm, r, 'at', JSON.stringify([state.botPos.x, state.botPos.z].map(x => Math.round(x * 10) / 10)), 'waiting', p.waitingOn, JSON.stringify(p.site),  Math.round((vt - t0) / 1000) + ' s', worn(), Object.keys(seen).slice(-6).join(' / ')].join(' '));
      state.isPracticing = false;
    }
    R.sub = sub.built; R.domeStatus = mp && mp.status;
    R.gloves = Object.entries(R.gloves).map(([k, v]) => k + ': ' + [...v].join('+')); delete R.now;  return R;
  }, made).catch(e => 'ERR ' + e.message.slice(0, 500));
  console.log(JSON.stringify(out, null, 1), '\npage errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close(); srv.close();
});
