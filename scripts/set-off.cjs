// How long does he stand before he sets off on foot? Ten starts from a stand, and ten new goals while he walks, on one build after the other, on the real clock (frames of 1/60 s, or as long as they took):
//   node scripts/set-off.cjs --sites before=<site>,after=_site [--fps 60] [--pics dir] [--pics-of 0,3: only these starts]
// stand: seconds from the moment he gets his goal to his first step (over 0.05 u from where he stood, or over 0.4 u a second again). longest: the longest frame till then.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./clock-honest.cjs'), { PAGE } = require('./all-jobs.cjs');
const A = { fps: '60' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const run = async (b, name, site) => {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, page = await (await b.newContext({ viewport: { width: 400, height: 300 }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, 7); await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' }); await page.evaluate(PAGE);
  const out = await page.evaluate(async ({ fps, pics }) => {
    const C = window.__clock, RW = renderWorld; window.alert = () => {}; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 200 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; ensureCalendar().epoch -= ((10 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 60000) await C.go(50); for (let i = 0; i < 1200 && !keloIsFree(); i++) await C.go(50); state.isBusy = true;
    const keys = Object.keys(TOWN_LOCATIONS).filter(k => { const p = TOWN_LOCATIONS[k]; return Number.isFinite(p.x) && Number.isFinite(p.z) && Math.hypot(p.x, p.z) < 200; }), S = [], F = [], FAR = [[300, -60], [-40, -60], [110, -160], [20, 6], [360, 0], [200, -200], [-20, 0]];   // (the last four starts: over the valley, by the farm and the quarry)
    let frame = 0, t0 = 0, longest = 0; C.frame = T => { let ms = 0; for (const [a, z] of T) ms += z - a; longest = Math.max(longest, ms); };
    const go = async n => { for (let i = 0; i < n; i++) await C.go(1000 / fps); }, honest = on => { C.honest = on; C.base = C.real(); }, dist = (a, z) => Math.hypot(a.x - z.x, a.z - z.z);
    const shot = (i, t) => { const k = keloGroup.position, p = camera.position.clone(), q = camera.quaternion.clone(); camera.position.set(k.x + 2.6, k.y + 1.9, k.z + 3.4); camera.lookAt(k.x, k.y + 0.9, k.z); camera.updateMatrixWorld(true); RW(); F.push([i, t, renderer.domElement.toDataURL('image/jpeg', 0.85)]); camera.position.copy(p); camera.quaternion.copy(q); camera.updateMatrixWorld(true); };
    for (let i = 0; i < 10; i++) {
      const G = i < 6 ? keys : null, at0 = k => (G ? TOWN_LOCATIONS[G[k % G.length]] : { x: FAR[k % FAR.length][0], z: FAR[k % FAR.length][1] }), from = at0(G ? i * 5 : i), to = at0(G ? i * 5 + 3 : i + 2), other = at0(G ? i * 5 + 7 : i + 3), nm = p => `${Math.round(p.x)},${Math.round(p.z)}`;
      honest(false); state.botPos = { x: from.x, z: from.z }; state.targetPos = { x: from.x, z: from.z }; keloGroup.position.x = from.x; keloGroup.position.z = from.z; for (let k = 0; k < 60; k++) await C.go(1000 / 30);
      const at = { ...state.botPos }, y0 = keloGroup.rotation.y; honest(true); longest = 0; t0 = C.now; state.targetPos = { x: to.x, z: to.z }; let first = null, turned = null, n = 0, plan = 0; const P = pics && (!pics.length || pics.includes(i));
      if (P) shot(i, 0); while (first === null && C.now - t0 < 6000 || P && C.now - t0 < 900) { await go(1); n++; if (first === null && typeof pathWait !== 'undefined' && pathWait.on) plan++; if (first === null && dist(state.botPos, at) > 0.05) first = C.now - t0; if (turned === null && Math.abs(keloGroup.rotation.y - y0) > 0.03) turned = C.now - t0; if (P && n % Math.round(fps / 10) === 0 && C.now - t0 < 900) { shot(i, C.now - t0); C.base = C.real(); } }
      const a = { from: nm(from), to: nm(to), stand: first, plan, says: state.moodTitle, turned, longest: Math.round(longest) };
      // on for 2 s, then another place to go to
      honest(false); for (let k = 0; k < 60; k++) await C.go(1000 / 30); honest(true); longest = 0; let last = { ...state.botPos }, still = 0, most = 0, lt = C.now; state.targetPos = { x: other.x, z: other.z }; for (let k = 0; k < 2.5 * fps; k++) { await go(1); const dt = C.now - lt, v = dist(state.botPos, last) / dt * 1000; lt = C.now; last = { ...state.botPos }; still = v < 0.4 ? still + dt : 0; most = Math.max(most, still); }
      Object.assign(a, { still: Math.round(most), longest2: Math.round(longest) }); S.push(a); if (P) honest(false);
    }
    honest(false); return { S, F };
  }, { fps: +A.fps, pics: A.pics ? (A['pics-of'] ? A['pics-of'].split(',').map(Number) : []) : null });
  console.log(`== ${name}`); for (const [i, s] of out.S.entries()) console.log(`  ${i} ${s.from} -> ${s.to}: stands ${s.stand === null ? 'over 6000' : s.stand.toFixed(0)} ms, ${s.plan} frames of it for his way, turns after ${s.turned && s.turned.toFixed(0)}, longest frame ${s.longest} | new goal: still ${s.still} ms, longest ${s.longest2}`);
  if (A.pics) { fs.mkdirSync(A.pics, { recursive: true }); const L = []; for (const [i, t, u] of out.F) { const f = path.join(A.pics, `${name}-${i}-${String(Math.round(t)).padStart(4, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); L.push('-label', `${i}: ${Math.round(t)} ms`, f); } execFileSync('montage', [...L, '-tile', '10x', '-geometry', '190x+2+2', path.join(A.pics, `sheet-${name}.jpg`)]); }
  await page.context().close(); srv.close();
};
(async () => { const b = await chromium.launch(); for (const s of A.sites.split(',')) { const [n, d] = s.split('='); await run(b, n, d); } await b.close(); })().catch(e => { console.error(String(e.stack || e).slice(0, 1200)); process.exit(3); });
