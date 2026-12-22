// node .claude/handoffs/fix-ws-glass-cnc-reach.cjs <job> : runs a workshop job in the real game from the Workshop door to the
// end (free will paused, snow stubbed, supplies kept, a forklift given), an unattended cut collected by the game itself
// (wsCycleTick -> wsCollectCycle) once its time is up, then prints every hand hold: gap at its start (g0), the largest
// gap more than 0.9 s in (late), at its end, and the largest hand step in a frame (cm / ms of that frame).
//   DRAW=1   draw every frame (about 6 fps headless here); without it drawing is off and the game runs at about 60 fps
//   ROOT, PORT, MAX_MS as usual. HALT=1 stops once the cut is left running (no collect).
// A cycle left alone is timed by startAt + durMs (js/machines.js wsCycleLeft), not doneMs: setting doneMs left the cut
// unfinished, and wsCollectCycle rightly returned false.
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node22/lib/node_modules/playwright'); }
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || '/home/user/Kelo-bot-1/_site', PORT = +(process.env.PORT || 8951), JOB = process.argv[2] || 'avid4896', DRAW = Boolean(process.env.DRAW), SAVE = process.env.SAVE;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await pw.chromium.launch(); const ctx = await b.newContext({ viewport: { width: 240, height: 160 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = [], warns = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200))); p.on('console', m => { if (m.type() === 'warning' && /visit|stop|walk|clean-up|cycle/i.test(m.text())) warns.push(m.text().slice(0, 160)); });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  console.log('setup', await p.evaluate(([JOB, DRAW]) => {
    if (!DRAW) { renderer.render = () => {}; if (typeof postComposer !== 'undefined' && postComposer) postComposer.render = () => {}; }
    decideNextAction = async () => {}; checkSnowStuck = () => {}; inSnow = () => false; getStuckInSnow = async () => {};
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    const def = WORKSHOP_MACHINES[JOB]; if (!def) return 'no job';
    const w = workshopState(); w.known[def.learnAs || JOB] = { at: Date.now(), from: [] }; w.known[JOB] = { at: Date.now(), from: [] }; w.kept = w.kept || {};
    for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } }
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    buildWorkshop3D(); const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0);
    state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    const R = window.__reach = { holds: [], cur: null, said: [], frames: 0, t0: performance.now() }; let lastSaid = '';
    const palm = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0));
    let pl = null, pr = null, pt = 0;
    const tick = () => {
      requestAnimationFrame(tick); R.frames++;
      try {
        const now = performance.now(), sb = String(state.speechBubble || '').slice(0, 110);
        if (sb && sb !== lastSaid) { lastSaid = sb; if (R.said.length < 200) R.said.push(((now - R.t0) / 1000).toFixed(0) + 's ' + String(state.moodTitle || '').slice(0, 40) + ' | ' + sb); }
        const fn = keloReach.fn, t = fn ? keloReachTargets() : null, hl = palm(keloLeftHand), hr = palm(keloRightHand), step = String(state.moodTitle || '').slice(0, 50);
        if (fn !== (R.cur && R.cur.fn) || (R.cur && R.cur.step !== step)) { if (R.cur) { delete R.cur.fn; R.holds.push(R.cur); } R.cur = fn ? { fn, step, held: keloReach.held, n: 0, g0: null, late: 0, maxStep: 0, endGap: null, t0: now } : null; }
        if (R.cur && t) {
          const c = R.cur, tl = t.l || t.both, tr = t.r || t.both; let gl = tl ? hl.distanceTo(tl) : 0, gr = tr ? hr.distanceTo(tr) : 0; if (t.both) gl = gr = Math.min(gl, gr);
          const g = Math.max(gl, gr) / 1.6 * 100; if (c.g0 === null) c.g0 = +g.toFixed(1); c.endGap = +g.toFixed(1); c.n++; if (now - c.t0 > 900) c.late = Math.max(c.late, +g.toFixed(1));
          const s = pl && c.n > 1 ? Math.max(hl.distanceTo(pl), hr.distanceTo(pr)) / 1.6 * 100 : 0; if (s > c.maxStep) { c.maxStep = +s.toFixed(1); c.ms = Math.round(now - pt); }
        }
        pl = hl; pr = hr; pt = now;
      } catch (e) { R.err = String(e); }
    };
    requestAnimationFrame(tick); return 'ok';
  }, [JOB, DRAW]));
  for (let i = 0; i < 240; i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking)) break; await p.waitForTimeout(1000); }
  await p.evaluate(JOB => { window.__ran = null; runMachineJob(JOB, {}).then(r => { window.__ran = String(r); }, e => { window.__ran = 'threw ' + e; }); }, JOB);
  const t0 = Date.now(), MAX = +(process.env.MAX_MS || 1500000), wait = async f => { while (Date.now() - t0 < MAX) { const v = await p.evaluate(f); if (v) return v; await p.waitForTimeout(2000); } return null; };
  let ran = await wait(() => window.__ran); console.log('job ->', ran, Math.round((Date.now() - t0) / 1000) + ' s');
  while (ran === 'running' && !process.env.HALT) {
    // its time is up (as if the game time had passed); the game goes back for it by itself
    const id = await p.evaluate(() => { const c = workshopState().cycles.find(c => c.alone); if (!c) return null; c.startAt = Date.now() - c.durMs - 1; return c.id; });
    if (!id) break;
    const end = await wait(`(() => { const w = workshopState(), rec = w.cycles.find(c => c.id === ${JSON.stringify(id)}); if (rec || workshopJobRunning || !keloIsFree()) return null; return w.cycles.some(c => c.alone) ? 'running' : 'collected ok=' + (w.log[0] || {}).ok + ' ' + (w.log[0] || {}).what; })()`);
    console.log('collect ->', end, Math.round((Date.now() - t0) / 1000) + ' s'); if (end !== 'running') break;
  }
  const out = await p.evaluate(() => { const R = window.__reach; if (R.cur) { delete R.cur.fn; R.holds.push(R.cur); R.cur = null; } return { fps: R.frames / (performance.now() - R.t0) * 1000, err: R.err, said: R.said, made: (workshopState().made[0] || {}).name, holds: R.holds, inHands: Boolean(carriedObject), wallet: state.wallet && state.wallet.balance }; });
  out.said.forEach(x => console.log('  say:', x)); console.log('made', out.made, 'carrying', out.inHands, 'fps', out.fps.toFixed(0), out.err || '', 'warnings', warns.length, warns.slice(0, 5), 'page errors', errs.length, errs.slice(0, 3));
  out.holds.filter(h => h.n > 2).forEach(h => console.log(`${h.step.replace(/^\[.*?\] /, '').padEnd(44)} ${h.held ? 'held' : 'soft'} n${h.n} g0 ${h.g0} late ${h.late} end ${h.endGap} step ${h.maxStep}/${h.ms}`));
  if (SAVE) fs.writeFileSync(SAVE, JSON.stringify(await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))));
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
