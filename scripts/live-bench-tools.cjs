// Live check, a big build's bench steps with their own tools (js/benchtools.js, js/assembly.js buildNextSubAssembly) in the built game:
// each hand to the grip it is on while the tool is off the board, the tool's and the board's biggest move in a frame, and pictures. About a minute.
//   node scripts/live-bench-tools.cjs <siteDir> [template=shed] [shots dir]
// Setup (said in every report): free will paused, one part made of the template's first cut, then a curve with the jigsaw and holes with the drill (TOOL=router: a groove instead; TOOL=machines: soldering, the drill press and the band saw), its supplies said to be
// there, step times cut (ASSEMBLY_PACE 0.12), he starts in the Workshop's yard, July (WINTER=1: the season as it is).
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, KEY = 'shed', SHOTS = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: 'fast', nodraw: true, clock: true, seed: 7, settle: 500, width: 640, height: 420 });
  const start = await page.evaluate(async ([KEY, KEY2, WINTER]) => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; freeQueue.length = 0;
    const wait = ms => new Promise(q => setTimeout(q, ms)); buildWorkshop3D(); buildWorkBench3D();
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; if (!WINTER) cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    for (let i = 0, ok = 0; i < 200 && ok < 3; i++) { ok = keloIsFree() && !state.isPracticing && !state.isWalking && !vehDriveRunning && !state.riding ? ok + 1 : 0; await wait(400); }
    const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); state.botPos = { ...o }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    ASSEMBLY_PACE = 0.12;
    const bom = bomFromTemplate(KEY); if (bom.tools.length) ['jigsaw', 'router', 'cdrill'].forEach((k, i) => bom.tools.push({ key: 't' + i, name: ['Jigsaw', 'Router', 'Cordless drill'][i], re: 'x', why: '', sent: 0 })); const all = bom.subs.flatMap(s => s.steps).filter(s => /^(cut|drill)$/.test(s.verb)), seen = new Set(), steps = all.filter(s => !seen.has(s.tool) && seen.add(s.tool)).slice(0, 1).concat([{ verb: 'cut', tool: KEY2 === 'router' ? 't1' : 't0', say: 'Cutting a curve' }, { verb: 'drill', tool: 't2', say: 'Drilling the holes' }]);
    if (KEY2 === 'machines') { [['m0', 'Soldering iron'], ['m1', 'Drill press'], ['m2', 'Bandsaw']].forEach(([key, name]) => bom.tools.push({ key, name, re: 'x', why: '', sent: 0 })); steps.splice(0, 9, { verb: 'solder', tool: 'm0', say: 'Soldering the wires on' }, { verb: 'drill', tool: 'm1', say: 'Straight holes at the drill press' }, { verb: 'cut', tool: 'm2', say: 'Sawing the outline' }); }
    const sub = bom.subs[bom.subs.length - 1]; sub.steps = steps.map(s => ({ ...s })); sub.lines.forEach(l => { l.got = l.qty; l.stepAt = 0; }); sub.stepsDone = 0;
    const p = { id: 'build-t', target: KEY, status: 'gathering', startedAt: Date.now(), bom, readings: [], tests: {}, parcels: 0, site: null, cleared: true }; state.buildProjects = [p]; siteFor(p);
    subReadiness = () => ({ ok: true }); nextSubToBuild = () => sub; foundationNeedsPour = () => false; foundationCuring = () => null; subToolsMissing = () => []; workshopWalkOut = async () => true;
    window.__h = {}; window.__j = []; window.__res = null; let lt = null, lb = null, lk = '', last = performance.now(), d0 = 0;
    const W = x => x.getWorldPosition(new THREE.Vector3()), R = renderer.render.bind(renderer), v = new THREE.Vector3(), palm = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0));
    renderer.render = (sc, cam) => { if (sc === scene) { const now = performance.now(), d1 = (now - last) / 1000, dt = Math.max(d1, d0); d0 = d1; last = now;
      const kit = benchJob ? benchJob.kit : benchKitIn(carriedObject);
      if (kit) { const b = W(kit.userData.board), n = benchJob && benchJob.tool ? W(benchJob.tool) : null; if (lb && b.distanceTo(lb) > Math.max(0.25, 9 * dt)) __j.push(['board', +b.distanceTo(lb).toFixed(2), +dt.toFixed(3), state.moodTitle]); if (n && lt && lk === benchJob.kind && n.distanceTo(lt) > Math.max(0.15, 4 * dt)) __j.push(['tool', +n.distanceTo(lt).toFixed(2), +dt.toFixed(3), state.moodTitle]); lb = b; lt = n; lk = benchJob ? benchJob.kind : ''; } else lb = lt = null;
      if (benchJob && benchJob.held && keloIK.reachW > 0.95) { const q = benchJob.hands(), a = palm(keloLeftHand), c = palm(keloRightHand); const cm = Math.min(Math.max(a.distanceTo(q.l), c.distanceTo(q.r)), Math.max(a.distanceTo(q.r), c.distanceTo(q.l))) / 0.016; const key = benchJob.kind + (benchJob.stop && benchJob.pose ? ' at work' : ' taking it or laying it back'); (__h[key] = __h[key] || []).push(cm); if (cm > 20) (window.__far = window.__far || []).push([key, __h[key].length, Math.round(cm), +(keloGroup.position.z - WORK_BENCH.z).toFixed(2), +(benchJob.leanNow || 0).toFixed(2)]); } }
      return R(sc, cam); };
    window.__warp = true;
    // (still parking the scooter or the like: asked again)
    (async () => { let r = false; for (let n = 0; n < 40 && r === false && sub.stepsDone === 0; n++) { if (n) await wait(1500); r = await buildNextSubAssembly(p.id); } return r; })().then(r => { __res = r; }, e => { __res = 'error ' + e.stack.slice(0, 300); });
    return steps.map(s => `${s.verb}:${s.tool}:${(bomToolByKey(bom, s.tool) || {}).name}`);
  }, [KEY, process.env.TOOL || '', process.env.WINTER === '1']);
  console.log('steps', start.join(' | ')); let last = '', n = 0;
  for (let t = 0; t < 280; t++) {
    const s = await page.evaluate(() => ({ at: `${state.botPos.x.toFixed(1)},${state.botPos.z.toFixed(1)}`, say: (state.speechBubble || '').slice(0, 70), m: state.moodTitle, k: benchJob && benchJob.held ? benchJob.kind : '', r: __res }));
    if (s.m + s.k !== last) { last = s.m + s.k; console.log(t, s.m, s.k); }
    if (SHOTS && s.k && !(s.k in (global.shot = global.shot || {}))) { shot[s.k] = 1; await page.waitForTimeout(1500); fs.mkdirSync(SHOTS, { recursive: true });
      const url = await page.evaluate(() => { __nodraw = false; const k = keloGroup.position, r = camera.clone(), f = keloGroup.rotation.y; r.near = 0.1; r.position.set(k.x + Math.sin(f + 1.9) * 2.4, k.y + 2.5, k.z + Math.cos(f + 1.9) * 2.4); r.lookAt(k.x + Math.sin(f) * 0.9, k.y + 1.6, k.z + Math.cos(f) * 0.9); r.updateMatrixWorld(); renderer.render(scene, r); const u = renderer.domElement.toDataURL('image/jpeg', 0.85); __nodraw = true; return u; });
      fs.writeFileSync(path.join(SHOTS, `${s.k}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
    if (t === 60 || t === 200) console.log('at', t, s.at, s.m, '|', s.say);
    if (s.r !== null) break; await page.waitForTimeout(700);
  }
  const o = await page.evaluate(() => ({ h: __h, j: __j, r: __res }));
  for (const [k, a] of Object.entries(o.h)) { a.sort((x, y) => x - y); console.log(`${k}: worst hand cm, frames ${a.length}, median ${a[a.length >> 1].toFixed(1)}, max ${a[a.length - 1].toFixed(1)}`); }
  console.log('over 20 cm', JSON.stringify(await page.evaluate(() => (window.__far || []).filter((x, i) => i % 12 === 0).slice(0, 14)))); console.log('jumps', o.j.length, JSON.stringify(o.j.slice(0, 6)), 'result', o.r, 'page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
