// node reach.cjs <job> : runs a workshop job live (free will paused, supplies kept, forklift given for routers,
// he starts at the Workshop door) and records each reach hold (keloReach.fn): gap hand->target at its start,
// the largest per-frame hand step (cm), and the smallest gap over the hold (cm), by the step title.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || '/home/user/Kelo-bot-1/_site', PORT = +(process.env.PORT || 8951), JOB = process.argv[2] || 'avid4896';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 240, height: 160 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  const setup = await p.evaluate(JOB => {
    decideNextAction = async () => {}; checkSnowStuck = () => {}; inSnow = () => false; getStuckInSnow = async () => {};
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    const def = WORKSHOP_MACHINES[JOB]; if (!def) return 'no job';
    const w = workshopState(); w.known[def.learnAs || JOB] = { at: Date.now(), from: [] }; w.known[JOB] = { at: Date.now(), from: [] }; w.kept = w.kept || {};
    for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } }
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    if (+window.__CYC && WS_CYCLES[JOB]) WS_CYCLES[JOB] = { ...WS_CYCLES[JOB], hours: +window.__CYC / wsWorldHourMs() };
    buildWorkshop3D(); const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0);
    state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    // the recorder: every frame
    const R = window.__reach = { holds: [], cur: null, said: [] }; let lastSaid = '';
    const U = 1.6, W = h => h.getWorldPosition(new THREE.Vector3());
    let prevL = null, prevR = null;
    const tick = () => {
      requestAnimationFrame(tick);
      try {
        const sb = String(state.speechBubble || '').slice(0, 110); if (sb && sb !== lastSaid) { lastSaid = sb; if (R.said.length < 120) R.said.push(String(state.moodTitle || '').slice(0, 40) + ' | ' + sb); }
        const fn = keloReach.fn, t = fn ? keloReachTargets() : null;
        const hl = W(keloLeftHand), hr = W(keloRightHand);
        if (fn !== (R.cur && R.cur.fn)) {
          if (R.cur) { delete R.cur.fn; R.holds.push(R.cur); }
          R.cur = fn ? { fn, step: String(state.moodTitle || '').slice(0, 50), said: String(state.speechBubble || '').slice(0, 60), n: 0, g0: null, maxStep: 0, minGap: 1e9, endGap: null } : null;
        }
        if (R.cur && t) {
          const gl = t.l ? hl.distanceTo(t.l) : t.both ? Math.min(hl.distanceTo(t.both), hr.distanceTo(t.both)) : null;
          const gr = t.r ? hr.distanceTo(t.r) : null;
          const g = Math.max(gl || 0, gr || 0) / U * 100;
          if (R.cur.g0 === null) R.cur.g0 = +g.toFixed(1);
          R.cur.minGap = Math.min(R.cur.minGap, +g.toFixed(1)); R.cur.endGap = +g.toFixed(1); R.cur.n++;
          if (prevL && R.cur.n > 1) R.cur.maxStep = Math.max(R.cur.maxStep, +(Math.max(hl.distanceTo(prevL), hr.distanceTo(prevR)) / U * 100).toFixed(1));
        }
        prevL = hl; prevR = hr;
      } catch (e) { }
    };
    requestAnimationFrame(tick);
    return 'ok';
  }, JOB);
  await p.evaluate(c => { window.__CYC = c; }, process.env.CYCLE_MS || 0);
  console.log('setup', setup);
  for (let i = 0; i < 120; i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking)) break; await p.waitForTimeout(1000); }
  await p.evaluate(JOB => { window.__ran = null; runMachineJob(JOB, {}).then(r => { window.__ran = String(r); }, e => { window.__ran = 'threw ' + e; }); }, JOB);
  const t0 = Date.now(), MAX = +(process.env.MAX_MS || 900000);
  let collected = false;
  while (Date.now() - t0 < MAX) {
    await p.waitForTimeout(5000);
    const s = await p.evaluate(() => ({ ran: window.__ran, step: state.moodTitle, fps: null, cyc: (workshopState().cycles || []).map(c => c.key + (c.alone ? ':alone' : '')) }));
    if (s.ran && s.ran !== 'null') {
      if (s.ran === 'running' && !collected) {
        // the unattended cut: collect it as soon as it is done
        const ok = await p.evaluate(async () => { const c = (workshopState().cycles || [])[0]; if (!c) return 'no cycle'; c.doneMs = c.durMs; for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 500)); window.__ran = null; return String(await wsCollectCycle(c)); });
        console.log('collect ->', ok); collected = true; break;
      }
      break;
    }
  }
  const out = await p.evaluate(() => { const R = window.__reach; if (R.cur) { delete R.cur.fn; R.holds.push(R.cur); R.cur = null; } return { said: R.said, ran: window.__ran, made: (workshopState().made[0] || {}).name, holds: R.holds }; });
  out.said.forEach(x => console.log('  say:', x)); console.log('ran', out.ran, 'made', out.made, 'page errors', errs.length, errs.slice(0, 3));
  out.holds.filter(h => h.n > 2).forEach(h => console.log(JSON.stringify({ step: h.step, n: h.n, g0: h.g0, maxStep: h.maxStep, minGap: h.minGap, endGap: h.endGap })));
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
