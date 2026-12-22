// Live check, a build at the work bench (js/projects.js buildProject, projectBenchWork) in the built game (_site/):
// the stack he carried in set down on the bench, sawn under his hands, each part off the stack and into its place with
// his hands on it, finished over, then the piece itself carried out. Measured at render time: each hand to the point it
// reaches for, the parts shown; Follow shots at each step.
//   npm run build:site && node scripts/live-bench-build.cjs [plan key=birdhouse] [shots dir]
// A heavy plan (picnic, doghouse, kayakrack, treehouse): a forklift is given; sawn at the bench, put together in the
// hangar's parking bay 1, then out on the forklift (lines FORK: the piece on the forks, its place)
// Setup (said in every report): free will paused, the materials are said to be had (missingFor stubbed), the trip to the
// Storehouse skipped: he starts at the bench with an armful of the plan's first material (fetchFromStorehouse stubbed).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8957);
const KEY = process.argv[2] || 'birdhouse', SHOTS = process.argv[3] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  // (free will off at once, before he starts a look-up that takes minutes)
  await p.evaluate(() => { decideNextAction = async () => {}; }); await p.waitForTimeout(15000);
  // (free will off, then whatever he was doing finishes; he is put at the bench and stands there a moment)
  for (let i = 0; i < (process.env.QUICK === '1' ? 10 : 180); i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking && !state.isBusy && !state.isPracticing && !state.isBuilding && !vehDriveRunning && !state.riding)) break; await p.waitForTimeout(1000); }
  // (still busy after 3 minutes, a look-up that does not end: said in the log, and set aside)
  console.log('busy before start', await p.evaluate(() => { const b = state.isBusy || vehDriveRunning || state.riding ? [state.moodTitle, vehDriveRunning, state.riding] : null; state.isBusy = false; state.isPracticing = false; state.isBuilding = false; return b; }));
  await p.evaluate(KEY => { const bench = projectBenchFor(planFor(KEY)); state.botPos = { x: bench.x, z: bench.z }; state.targetPos = { x: bench.x, z: bench.z }; keloGroup.position.x = bench.x; keloGroup.position.z = bench.z; }, KEY);
  await p.waitForTimeout(3000);
  console.log('at', JSON.stringify(await p.evaluate(() => ({ k: keloGroup.position.toArray().map(v => +v.toFixed(2)), busy: state.isBusy, step: state.moodTitle }))));
  // (FAR_CM: the hand-to-target distance over which a frame is listed; 50 cm by default)
  if (process.env.FAR_CM) await p.evaluate(u => { window.__farU = u; }, +process.env.FAR_CM / 100 * 1.6);
  const go = await p.evaluate(([KEY, quick, nParts]) => {
    decideNextAction = async () => {};
    const plan = planFor(KEY), bench = projectBenchFor(plan);
    missingFor = () => ({ materials: [], tools: [] });
    // (a heavy piece goes out on the forklift: one is given, charged, and he knows how to drive it)
    if (plan.heavyKg && !theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    fetchFromStorehouse = async () => { setCarriedObject(buildItemModel3D(plan.materials[0].ask, { label: false })); };
    state.botPos = { x: bench.x, z: bench.z }; state.targetPos = { x: bench.x, z: bench.z }; keloGroup.position.x = bench.x; keloGroup.position.z = bench.z;
    state.projects = state.projects || []; state.projects.push({ id: 'live1', key: KEY, status: 'gathering', at: Date.now() });
    window.__rg = []; const RR = renderer.render.bind(renderer), W = o => o.getWorldPosition(new THREE.Vector3());
    renderer.render = (sc, cam) => { try { if (keloReach.fn && window.__res === null && state.isPracticing) { const t = keloReachTargets(); if (t && t.l) if (Math.max(t.l.distanceTo(W(keloLeftHand)), t.r.distanceTo(W(keloRightHand))) > (window.__farU || 0.8)) (window.__far = window.__far || []).push({ step: (keloIK.reachW < 0.95 ? 'on their way: ' : '') + state.moodTitle, n: window.__rg.length, l: t.l.toArray().map(v => +v.toFixed(2)), r: t.r.toArray().map(v => +v.toFixed(2)), hand: W(keloLeftHand).toArray().map(v => +v.toFixed(2)), handR: W(keloRightHand).toArray().map(v => +v.toFixed(2)), ry: +keloGroup.rotation.y.toFixed(2), sq: +(indoorTrip.crouch || 0).toFixed(2), w: +keloIK.reachW.toFixed(2), k: keloGroup.position.toArray().map(v => +v.toFixed(2)) }); window.__rg.push([(Math.min(keloIK.reachWL, keloIK.reachWR) < 0.95 ? 'hands on their way: ' : '') + (state.isWalking ? 'walking: ' : '') + state.moodTitle, +(t.l.distanceTo(W(keloLeftHand)) / 1.6 * 100).toFixed(1), +(t.r.distanceTo(W(keloRightHand)) / 1.6 * 100).toFixed(1), +(Math.max(t.l.distanceTo(W(keloLeftArm)), t.r.distanceTo(W(keloRightArm))) / 1.6 * 100).toFixed(1)]); } } catch (e) {} if (quick) { sc.updateMatrixWorld(); return; } return RR(sc, cam); };
    // (traced: each drive's end, where it stopped and why; a can't-reach)
    window.__dv = []; const DV = driveVehicle; driveVehicle = async (v, t, label, o) => { const t0 = Date.now(); const r = await DV(v, t, label, o);
      window.__dv.push({ label, r, s: Math.round((Date.now() - t0) / 1000), to: [+t.x.toFixed(2), +t.z.toFixed(2)], at: [+state.botPos.x.toFixed(2), +state.botPos.z.toFixed(2)], rotY: +(v.rotY || 0).toFixed(2), want: o && Number.isFinite(o.rotY) ? +o.rotY.toFixed(2) : null, blocked: state.walkBlocked || null }); return r; };
    window.__spots = [{ at: 'start', door: workshopAssemblyBay(1).outside, sp: projectForkliftSpot(planFor(KEY), workshopAssemblyBay(1).outside) }];
    const PFS = projectForkliftSpot; projectForkliftSpot = (pl, from, c) => { const r = PFS(pl, from, c); window.__spots.push({ at: 'build', from, sp: r, obs: worldObstacles.length, built: state.projects.filter(q => q.status === 'built').length }); return r; };
    const KCR = keloCantReach; keloCantReach = (...a) => { (window.__dv = window.__dv || []).push({ cantReach: String(a[0] && a[0].name || a[0]) }); return KCR(...a); };
    // (QUICK=1: only the putting together and a few passes of finishing: not sawn, not driven out, nothing drawn)
    // (PARTS=2 with it: only the last two parts are put on, for the finishing passes in about 2 minutes)
    if (quick && nParts) { const F = projectPartsFarFirst; projectPartsFarFirst = (...a) => F(...a).slice(-nParts); }
    if (quick) { const W0 = projectBenchWork; projectBenchWork = async (...a) => { const o = a[7] || {}; if (o.sawOnly) return true; const t0 = performance.now(), o2 = { ...o }; Object.defineProperty(o2, 'stepMs', { get: () => performance.now() - t0 + 75000 }); const r = await W0(...a.slice(0, 7), o2); window.__res = 'quick ' + r; return false; }; }
    state.isBusy = false; state.isPracticing = false; state.isBuilding = false;
    window.__res = null; buildProject('live1').then(r => { if (window.__res === null) window.__res = r; }, e => { window.__res = 'error ' + e.message; });
    const bt = projectBenchTop(bench); return { plan: plan.name, bench: [bench.x, bench.z], benchTop: [bt.x, bt.y, bt.z].map(v => +v.toFixed(2)) };
  }, [KEY, process.env.QUICK === '1', +(process.env.PARTS || 0)]);
  console.log('start', JSON.stringify(go));
  let last = '', n = 0;
  for (let t = 0; t < +(process.env.MAX_S || 200); t++) {
    const s = await p.evaluate(() => ({ fork: (() => { const v = typeof theForklift === 'function' && theForklift(), m = v && vehicleMeshes[v.id]; return m ? [+m.position.x.toFixed(1), +m.position.z.toFixed(1), m.userData.load ? m.userData.load.children.length : 0] : null; })(), step: state.moodTitle, res: window.__res, carried: typeof carriedObject !== 'undefined' && carriedObject ? carriedObject.children.length : 0, walking: state.isWalking, k: keloGroup.position.toArray().map(v => +v.toFixed(2)), trip: typeof indoorTrip !== 'undefined' && indoorTrip.active }));
    if (s.step === last && t % 60 === 59) console.log(`${t}s still`, JSON.stringify({ k: s.k, walking: s.walking, fork: s.fork, path: await p.evaluate(() => [state.targetPos && [+state.targetPos.x.toFixed(2), +state.targetPos.z.toFixed(2)], state.speechBubble && state.speechBubble.slice(0, 60), state.walkBlocked && state.walkBlocked.why]) }));
    if (s.step !== last) {
      console.log(`${t}s`, JSON.stringify(s)); last = s.step;
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(1200);
        const url = await p.evaluate(() => { const k = keloGroup.position, a = keloGroup.rotation.y + 0.75; camera.position.set(k.x + Math.sin(a) * 3.2, k.y + 2.8, k.z + Math.cos(a) * 3.2); camera.lookAt(k.x, k.y + 1.3, k.z); camera.updateMatrixWorld(); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.85); });
        fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${s.step.replace(/[^a-z]+/gi, '-').slice(0, 40)}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
    }
    if (s.res !== null) break;
    await p.waitForTimeout(1000);
  }
  const rg = await p.evaluate(() => window.__rg);
  const by = {};
  rg.forEach(([step, l, r, sh]) => { (by[step] = by[step] || []).push([l, r, sh]); });
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  for (const [step, a] of Object.entries(by)) console.log(`hands to reach cm | ${step} | frames ${a.length} | median ${med(a.map(x => Math.max(x[0], x[1])))} | max ${Math.max(...a.map(x => Math.max(x[0], x[1])))} | target to its shoulder max ${Math.max(...a.map(x => x[2]))}`);
  console.log('spots', JSON.stringify(await p.evaluate(() => window.__spots)));
  console.log('drives', JSON.stringify(await p.evaluate(() => window.__dv)));
  console.log(`far reach frames (>${process.env.FAR_CM || 50} cm)`, JSON.stringify(await p.evaluate(() => (() => { const by = {}, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (window.__far || []).forEach(f => { f.cm = +(Math.max(D(f.l, f.hand), D(f.r, f.handR)) / 1.6 * 100).toFixed(1); (by[f.step] = by[f.step] || []).push(f); }); return Object.values(by).flatMap(a => a.sort((x, y) => y.cm - x.cm).slice(0, 6)); })())));
  console.log('result', await p.evaluate(() => window.__res), '| page errors', errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); server.close();
});
