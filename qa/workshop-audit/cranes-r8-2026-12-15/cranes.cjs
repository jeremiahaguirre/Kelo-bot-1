// Live proof (round 8): the workshop cranes move only when Kelo works them with the remote.
// A real Taurus job in the built game (test aids, said in the log: the machine marked known, its supplies
// counted as in hand and the Storehouse fetch skipped). Samples every 250 ms: the 10 t crane's pose, who holds
// the remote, his position; shots at the remote, the lift, set-down, and after. Also: the cranes over 60 s of
// a build/job flag with nobody working them.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.KELO_ROOT, OUT = process.argv[2], PORT = 8941;
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(path.join(OUT, 'log.txt'), s + '\n'); };
server.listen(PORT, async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof runMachineJob === 'function' && typeof wsGroup !== 'undefined' && keloGroup, null, { timeout: 180000 });
  await p.waitForTimeout(20000);
  await p.evaluate(() => { buildWorkshop3D(); buildWorkshopHangar3D && buildWorkshopHangar3D(); state.roofCutaway = true; });
  const snap = () => p.evaluate(() => Object.fromEntries(Object.entries(wsCraneRigs).map(([id, r]) => [id, { pose: Object.values(r.pose).map(v => +v.toFixed(3)), op: r.operator, parked: r.remote.parked.visible }])));
  // 1) 60 s with a build and a job flagged, nobody working them
  const s0 = await snap();
  await p.evaluate(() => { window.__fake = true; state.isBuilding = true; workshopJobRunning = { key: 'fake', at: Date.now() }; });
  await p.waitForTimeout(60000);
  const s1 = await snap();
  await p.evaluate(() => { state.isBuilding = false; workshopJobRunning = null; });
  log('idle 60 s with isBuilding + a job flagged: before ' + JSON.stringify(s0) + '\n  after ' + JSON.stringify(s1) + '\n  same: ' + (JSON.stringify(s0) === JSON.stringify(s1)));
  // 2) a real Taurus job (test aid, said in the log: free will paused so this one routine runs; his current
  // errand finishes by itself first)
  await p.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 600; i++) { const busy = await p.evaluate(() => state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || Boolean(typeof indoorTrip !== 'undefined' && indoorTrip.active)); if (!busy) { log('free after ' + i * 2 + ' s'); break; } await p.waitForTimeout(2000); }
  await p.evaluate(() => {
    const k = 'taurus';
    // (test aids: known machine, supplies in hand, no Storehouse run)
    if (typeof learnMachine === 'function') try { learnMachine(k); } catch (e) {}
    machineKnown = () => true; missingSupplies = () => []; wsFetchSupplies = async () => ({ ok: true, fetched: [] });
    window.__samples = []; window.__t0 = performance.now();
    window.__iv = setInterval(() => {
      const r = wsCraneRigs['10T'], hp = r.block.getWorldPosition(new THREE.Vector3());
      window.__samples.push({ t: Math.round(performance.now() - window.__t0), op: r.operator, b: +r.pose.b.toFixed(3), tr: +r.pose.t.toFixed(3), d: +r.pose.d.toFixed(3),
        hook: [hp.x, hp.y, hp.z].map(v => +v.toFixed(2)), kelo: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(2)), carry: carriedObject && carriedObject.name || null, mood: state.moodTitle || '' });
    }, 250);
    window.__job = runMachineJob(k, { make: 'a ship propeller' }, 'live proof').then(v => { window.__done = v; });
  });
  const cam = async (x, y, z, tx, ty, tz) => p.evaluate(([x, y, z, tx, ty, tz]) => { if (typeof exploreCam !== 'undefined') {} camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); }, [x, y, z, tx, ty, tz]);
  const shots = [];
  let last = '';
  for (let i = 0; i < 900; i++) {
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => ({ done: window.__done, mood: state.moodTitle || '', op: wsCraneRigs['10T'].operator, carry: carriedObject && carriedObject.name }));
    if (st.mood !== last) { log(`t${i}s mood: ${st.mood} | remote: ${st.carry || '-'} op ${st.op}`); last = st.mood; }
    const tag = /Taking the 10 t/.test(st.mood) ? 'a-remote' : /hook down to the load/.test(st.mood) ? 'b-hook-down' : /carrying it over/.test(st.mood) ? 'c-carrying' : /setting it down/.test(st.mood) ? 'd-setting-down' : /Parking/.test(st.mood) ? 'e-parking' : /Remote back/.test(st.mood) ? 'f-remote-back' : /Milling/.test(st.mood) ? 'g-milling' : null;
    if (tag && !shots.includes(tag)) {
      shots.push(tag);
      await p.evaluate(() => { const c = wsGroup.position; camera.position.set(c.x - 0.5, 9, c.z + 10.5); camera.lookAt(c.x - 5.9, 3.5, c.z - 0.5); });
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(OUT, `${String(shots.length).padStart(2, '0')}-${tag}.png`) });
    }
    if (st.done !== undefined) break;
  }
  const res = await p.evaluate(() => { clearInterval(window.__iv); const r = wsCraneRigs['10T']; return { done: window.__done, op: r.operator, pose: r.pose, park: r.park, parked: r.remote.parked.visible, n: window.__samples.length, samples: window.__samples }; });
  fs.writeFileSync(path.join(OUT, 'samples.json'), JSON.stringify(res.samples));
  const moving = res.samples.filter((s, i) => i && (s.b !== res.samples[i - 1].b || s.tr !== res.samples[i - 1].tr || s.d !== res.samples[i - 1].d));
  log(`job done: ${res.done}; crane ${JSON.stringify(res.pose)} park ${JSON.stringify(res.park)} op ${res.op} remote in holder ${res.parked}`);
  log(`samples ${res.n}; samples with crane motion ${moving.length}; of them without the remote held: ${moving.filter(s => s.op !== 'kelo').length}`);
  log(`b range ${Math.min(...res.samples.map(s => s.b))}..${Math.max(...res.samples.map(s => s.b))}; t ${Math.min(...res.samples.map(s => s.tr))}..${Math.max(...res.samples.map(s => s.tr))}; d ${Math.min(...res.samples.map(s => s.d))}..${Math.max(...res.samples.map(s => s.d))}`);
  const s2 = await snap(); await p.waitForTimeout(20000); const s3 = await snap();
  log('20 s after the job: same ' + (JSON.stringify(s2) === JSON.stringify(s3)));
  log(`page errors ${errs.length} ${JSON.stringify(errs.slice(0, 3))}`);
  await b.close(); server.close();
});
