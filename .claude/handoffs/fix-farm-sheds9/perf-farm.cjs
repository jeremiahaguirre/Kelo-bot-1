// SAVE=farm.json node perf-many.cjs <siteA,siteB,siteC> x <level> <areas> <frames> <copies>   scripts/perf-same.cjs for several builds in one run, each against the first (eight browsers at most: nine ran out of memory)
// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
// PROF=1: which functions take more of a frame in B than in A, with all they call and by themselves, ms a frame (copies 1 is enough)
//   node scripts/perf-same.cjs <siteA> <siteB> [high|balanced|fast] [town,yard,workshop,workshop2,north,north3,barnyard,barnside,barnin,farmfield,seat1,seat2,seat3,seat4] [frames=300] [copies=3]      (LOG=1: each copy by itself; INA='js', INB='js': run in the page of A or B first, to switch something off; PREA, PREB: before the game loads)
const path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs');
const [A, , LEVEL = 'high', AREAS = 'town,workshop,north', FRAMES = '300', COPIES = '3'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
require('../../../scripts/perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, mid = v => { v = v.slice().sort((a, b) => a - b); return mean(v.slice(v.length >> 2, v.length - (v.length >> 2))); }, mean = v => v.reduce((a, q) => a + q, 0) / v.length, pc = q => ((q - 1) * 100).toFixed(1) + ' %';
async function open(site, first) {
  const srv = await serve(path.resolve(site), { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ args: ['--js-flags=--expose-gc ' + (process.env.JSFLAGS ?? '')] }), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(glCounts, { nodraw: true }); await page.addInitScript(CLOCK, 7);
  await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); } catch (e) {} }, LEVEL);
  if (process.env.DAY) await page.addInitScript(d => { window.__day = d; }, +process.env.DAY);   // (DAY=20: in January)
  if (first) await page.addInitScript(first);
  if (process.env.SAVE) await page.addInitScript(s => { for (const k in s) if (k !== 'kelo-graphics') localStorage.setItem(k, s[k]); }, JSON.parse(require('fs').readFileSync(process.env.SAVE)));   // (SAVE=<a game's localStorage as json>: played on from there)
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate(async () => {
    const C = window.__clock; window.alert = () => {}; decideNextAction = async () => {}; getStuckInSnow = () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    let R = null, was = null; await C.idle();
    window.__hold1 = () => { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    while (C.now < 60000) { window.__hold1(); await C.go(50); if (typeof renderer !== 'undefined' && renderer && renderer !== R) { R = renderer; was = R.render; R.render = () => { R.info.render.frame++; }; } }   // (no picture while it loads)
    if (!R) throw new Error('no game after the loading');
    window.__pictures = on => { R.render = on ? was : () => { R.info.render.frame++; }; };
    // (the clock stands between frames; within one it goes on as it really does: work that may take a part of a frame takes that part)
    let f0 = C.real(); performance.now = () => C.now + C.real() - f0;
    let draws = 0, tris = 0, solid = 0; window.__draw = n => { draws++; tris += n || 0; };
    for (const n of ['solidFrame', 'solidPlanFrame', 'solidYardFrame']) if (typeof window[n] === 'function') { const f = window[n], w = window[n] = function (...q) { const t = C.real(); try { return f.apply(this, q); } finally { solid += C.real() - t; } }; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = w; }); }
    let row = null; const an = animateDiorama; animateDiorama = function (...a) { draws = tris = solid = 0; const t = C.real(); f0 = t; try { return an.apply(this, a); } finally { row = [C.real() - t, solid, draws, tris, keloGroup.position.x, keloGroup.position.z]; } };
    window.__frames = async (n, step) => { const out = []; for (let i = 0; i < n; i++) { window.__hold1(); f0 = C.real(); row = null; await C.go(step); if (row) out.push(row); else out.push([0, 0, 0, 0, 0, 0]); } return out; };
  });
  return { srv, browser, page, errors };
}
// He walks: in the town to and fro between two spots, in a building from machine to machine; the camera is a visitor's there
async function begin(page, area) {
  // (Workshop floor 2 from its four seats, seat1 to seat4: the camera stands still, he stays where he is)
  if (/^seat[1-4]$/.test(area)) return page.evaluate(([X, Z, yaw]) => {
    window.__hold = null; clearInterval(window.__iv); const W = WORKSHOP_SITE, on = shopVisit.on && shopVisit.floor === 2, put = () => Object.assign(shopVisit, { x: W.x + X, z: W.z + Z, yaw, pitch: 0.12, trans: null });
    if (on) { put(); return 'floor 2'; }
    buildWorkshop3D(); shopVisitStart('f1'); setTimeout(() => svTravel({ floor: 2, x: W.x + X, z: W.z + Z, yaw }, 300), 1200); setTimeout(put, 6000); return 'floor 2';
  }, [[0, 8, Math.PI], [0, -8, 0], [0, 0, -Math.PI / 2], [0, 0, Math.PI / 2]][area[4] - 1]);
  if (area === 'town') { await holdArea(page, 'town'); return page.evaluate(() => { const E = [{ x: -14, z: 4 }, { x: 17, z: 5 }]; let i = 0; state.isBusy = true; state.currentLocKey = 'custom'; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); }); }
  if (area === 'yard') {   // (his parked vehicles in the picture: HIS, names by `;`)
    await holdArea(page, 'town');
    return page.evaluate(async names => {
      const got = []; for (const n of names) { state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n); if (v) got.push(v.id); } renderVehicles3D();
      for (let i = 0; i < 40 && (i < 12 || vglbPending.length); i++) await __frames(10, 50);
      const P = got.map(id => vehicleMeshes[id]).filter(Boolean).map(m => m.position), c = P[0]; Object.assign(window.__hold, { x: c.x, z: c.z, dist: 20, pitch: .35 }); state.isBusy = true; state.targetPos = { ...state.botPos };
      return P.length + ' vehicles, waiting ' + vglbPending.length + ', in the picture ' + P.filter(q => Math.hypot(q.x - c.x, q.z - c.z) < 20).length;
    }, (process.env.HIS || 'A pickup truck;A dump truck;A combine harvester;A row-crop tractor;An excavator;A grain truck;A soil compactor;A concrete mixer truck;A snowmobile;A helicopter').split(';'));
  }
  // (the farm of a SAVE, built, twelve cattle: barnyard: he walks to and fro before the big barn's south wall, its doors shut; barnin: he and the camera in it)
  if (/^(barn(yard|side|in)|shed(yard|in)|(milk|pack|hay)(yard|in))$/.test(area)) return page.evaluate(async area => {
    if (window.__day) { Object.assign(ensureCalendar(), { epoch: Date.now(), startHour: 11, startDayOfYear: window.__day }); applyTimeOfDay(); } const F = farmState(), X = farm2State(), b = farmBuildingRect('barn'), U = FARM_U, at = (x, z, h) => { const q = { x: b.x + x * U, z: b.z + z * U }; return [q.x, getAnalyticalGroundHeight(q.x, q.z) + h * U, q.z]; };
    if (!window.__farmBuilt) { window.__farmBuilt = true; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; X.hay.round = 12; X.hay.square = 60; X.herd = []; for (let i = 0; i < 12; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); X.herdOut = false; farm2StoreAdd('potato', 400); X.hay.round = 40; X.hay.square = 0; farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true); const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; }
    const mk = (x, z, h) => { const q = farmInAt('milkhouse', x, z); return [q.x, farmBuildingMeshes.milkhouse.position.y + h * FARM_U, q.z]; }, sh = (x, z, h) => { const q = farmInAt('shed', x, z); return [q.x, farmBuildingMeshes.shed.position.y + h * FARM_U, q.z]; }, pk = (x, z, h) => { const q = farmInAt('packshed', x, z); return [q.x, farmBuildingMeshes.packshed.position.y + h * FARM_U, q.z]; }, hy = (x, z, h) => { const q = farmInAt('hayshed', x, z); return [q.x, farmBuildingMeshes.hayshed.position.y + h * FARM_U, q.z]; }, V = { packyard: [pk(-3, 16, 3), pk(0, 0, 1.5)], packin: [pk(0, 3.3, 1.8), pk(-1, -2.5, 1)], hayyard: [hy(-4, 20, 3), hy(0, 0, 2)], hayin: [hy(0, 5, 1.8), hy(0, -4, 1.5)], milkyard: [mk(-3, 15, 3), mk(0, 0, 1.5)], milkin: [mk(-1.1, 3.4, 1.8), mk(-2.4, -2.5, 1)], shedyard: [sh(-3, 31, 4), sh(2, 6, 2)], shedin: [sh(2, 6.6, 1.9), sh(4, -7, 1.2)], barnyard: [at(12, 34, 4), at(0, 12, 2)], barnside: [at(24, 12, 2.5), at(4, 0, 2)], barnin: [at(0, 13, 1.7), at(0, -10, 1.5)] }[area], E = { packyard: [pk(-5, 8, 0), pk(5, 8, 0)], packin: [pk(0, 1.5, 0), pk(0, 1.5, 0)], hayyard: [hy(-6, 10, 0), hy(6, 10, 0)], hayin: [hy(0, 7, 0), hy(0, 7, 0)], milkyard: [mk(-5, 7, 0), mk(5, 7, 0)], milkin: [mk(-1.5, 1.6, 0), mk(-1.5, -0.6, 0)], shedyard: [sh(-9, 18, 0), sh(9, 18, 0)], shedin: [sh(0.9, 3, 0), sh(3.4, -2.2, 0)], barnyard: [at(-14, 22, 0), at(10, 22, 0)], barnside: [at(12, 22, 0), at(12, 19, 0)], barnin: [at(0, 9, 0), at(0, -9, 0)] }[area].map(q => ({ x: q[0], z: q[2] }));
    controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    const step = async () => { farmRenderBuildings(); await __frames(10, 50); }; for (let i = 0; i < 12; i++) await step();
    let i = 0; state.isBusy = true; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; clearInterval(window.__iv); window.__iv = setInterval(() => { state.isBusy = true; if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); return area;
  }, area);
  // (the same farm, the big tractor at work in the first field with the disc harrow, IMPL='spray' and so on; the camera over the field's edge)
  if (area === 'farmfield') return page.evaluate(async op => {
    const F = farmState(), X = farm2State(), f = F.fields[0], U = FARM_U; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; ensureCalendar().startDayOfYear = 140;
    for (const k in F.owned) F.owned[k] = true; Object.assign(f, { disc: { soil: 'ploughed' }, plough: { soil: 'stubble' }, seed: { soil: 'harrowed', crop: 'wheat' }, spray: { soil: 'seeded', crop: 'wheat', g: 0.4, w: 0.6 } }[op]); farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true);
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; farmFieldWorkable = () => ({ ok: true });
    const n = farmStrips(f, op); f.op = { key: op, at: Date.now(), n, done: Array.from({ length: Math.max(0, n - 8) }, (_, i) => i) };
    const c = { x: (f.x0 + f.x1) / 2, z: f.z1 }, y = getAnalyticalGroundHeight(c.x, c.z), V = [[c.x, y + 9, c.z + 14], [c.x, y, c.z - 12]]; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    __pictures(false); let end = null; state.isPracticing = true; farmWorkField(f, op).then(r => { end = r; }, e => { end = String(e); });
    let i = 0; for (; i < 1500 && end === null && !(farmImplState.working && farmImplState.strip); i++) await __frames(20, 1000 / 30); __pictures(true);
    return `${op}: at work after ${i} rounds, ${JSON.stringify(end)}`;
  }, process.env.OP || 'disc');
  // (he stands in his house by the bed, the camera in the room; or out in the north yard or on the farm, the camera over it)
  if (/^(house|northyard|farm)$/.test(area)) { if (area !== 'house') await holdArea(page, area); return page.evaluate(area => { const L = area === 'house' ? TOWN_LOCATIONS.bed : area === 'farm' ? { x: SITE.farmSites[0].minX, z: SITE.farmSites[0].minZ } : { x: (SITE.northYard.minX + SITE.northYard.maxX) / 2, z: SITE.northYard.maxZ };
    const h1 = window.__hold1; window.__hold1 = () => { h1(); state.isBusy = true; state.botPos = { x: L.x, z: L.z }; state.targetPos = { ...state.botPos }; };
    if (area === 'house') exploreCameraUpdate = () => { const q = keloGroup.position; camera.position.set(q.x + 2.2, q.y + 3, q.z + 3); controls.target.set(q.x, q.y + 1.2, q.z); camera.lookAt(q.x, q.y + 1.2, q.z); return true; };
    return area + ' ' + L.x.toFixed(1) + ',' + L.z.toFixed(1); }, area); }
  // held: he stands still with nothing in his hands and works (ws3: Workshop floor 3, weld: floor 1 at the welding table, hall: the garage hall), the camera at one place
  if (/^(ws2|ws3|weld|hall)$/.test(area)) return page.evaluate(async area => {
    buildWorkshop3D(); if (area === 'hall') { buildGarageHall3D(); hallMachinesBuild(); }
    state.isPracticing = true; state.isBusy = true; const S = area === 'hall' ? garageHallSite() : workshopSite(), f = /^ws/.test(area) ? +area[2] : 1, y = area === 'hall' ? HALL_FLOOR_Y : [WS_F1, WS_F2, WS_F3][f - 1];
    const d = area === 'weld' && WORKSHOP_MACHINES.migtig, w = d && machineStand(d), at = area === 'ws3' ? [-2.5, 0] : area === 'ws2' ? [.3, 2.5] : d ? [w.x, w.z] : [12, -10.0], p = siteToWorld(S, at[0], at[1], y), G = S.group;
    state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos };
    const sit = () => { state.isBusy = true; Object.assign(indoorTrip, { active: true, site: S, pos: { ...p }, rotY: Math.PI, path: null, pose: null, cutLevel: f - 1 }); if (area === 'hall') hallTrip.active = true; else { workshopTrip.active = true; workshopTrip.floor = f; } };
    sit(); const h1 = window.__hold1; window.__hold1 = () => { h1(); sit(); };
    const E = area === 'ws2' ? [[.3, y + 2.6, 7], [.3, y + 1.1, 0]] : area === 'ws3' ? [[0, y + 2.6, 4.5], [-4, y + 1.1, -4.5]] : area === 'hall' ? [[4, y + 4, 2], [8, y + 1.2, -11]] : [[at[0] + 4.5, y + 3, at[1] + 5], [at[0], y + 1.2, at[1]]];
    const a = G.localToWorld(new THREE.Vector3(...E[0])), b = G.localToWorld(new THREE.Vector3(...E[1]));
    exploreCameraUpdate = () => { camera.position.copy(a); controls.target.copy(b); camera.lookAt(b); return true; };
    return area + ' at ' + at.map(v => v.toFixed(1));
  }, area);
  return page.evaluate(([north, F]) => {
    window.__hold = null; clearInterval(window.__iv); buildWorkshop3D(); shopVisitStart('f' + (north ? 1 : F));
    if (north) setTimeout(() => svTravel({ floor: north === 3 ? 13 : 11, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 300), 1200);
    const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
    // (machines both builds have, by name: the list is the same in both or the draws say so)
    const keys = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === (north ? 'north' : 'shop') && (d.floor || 1) === F).map(d => d.key).sort().slice(0, 6);
    const round = () => goIntoWorkshop({ title: 'A look round', stops: keys.map(key => ({ key, floor: WORKSHOP_MACHINES[key].floor || 1, act: async () => { await new Promise(r => setTimeout(r, 300)); return true; } })) }).then(round, round); round();
    return keys.join(',');
  }, [area === 'north3' ? 3 : area === 'north', /3$/.test(area) ? 3 : area === 'workshop2' ? 2 : 1]);
}
// Both pages' main threads on one and the same core: a core with a busy neighbour made a build 5 % slower than itself
function pin() {
  const { execSync } = require('child_process');
  for (const p of execSync("pgrep -f 'type=renderer' || true").toString().split('\n').filter(Boolean)) try { execSync(`taskset -cp ${process.env.CORE || 2} ${p}`, { stdio: 'ignore' }); } catch (e) { /* gone */ }
}
function profile(L, frames) {
  const T = L.map(p => {   // name -> [with what it calls, by itself], in ms a frame, only what a frame does
    const N = new Map(p.nodes.map(n => [n.id, { ...n, ms: 0 }])), out = new Map(); p.samples.forEach((id, i) => { N.get(id).ms += (p.timeDeltas[i] || 0) / 1000; });
    const go = (n, on, in_) => { const f = n.callFrame.functionName || '(' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber + ')'; on = on || /^animateDiorama/.test(f); const first = on && !in_.has(f); if (first) in_.add(f); let sum = on ? n.ms : 0; for (const c of n.children || []) sum += go(N.get(c), on, in_); if (first) in_.delete(f); if (on) { const o = out.get(f) || out.set(f, [0, 0]).get(f); if (first) o[0] += sum; o[1] += n.ms; } return sum; };
    go(N.get(p.nodes[0].id), false, new Set()); return out; });
  const side = i => { const m = new Map(), l = T.filter((_, j) => j % 2 === i); l.forEach(t => t.forEach((v, k) => { const o = m.get(k) || m.set(k, [0, 0]).get(k); o[0] += v[0] / l.length / frames; o[1] += v[1] / l.length / frames; })); return m; }, a = side(0), b = side(1), Z = [0, 0];
  for (const j of [0, 1]) { const d = [...new Set([...a.keys(), ...b.keys()])].map(k => [k, (a.get(k) || Z)[j], (b.get(k) || Z)[j]]).sort((p, q) => (q[2] - q[1]) - (p[2] - p[1])), row = q => `${q[0]} ${q[1].toFixed(2)}>${q[2].toFixed(2)}`; console.log(j ? '  by themselves, more:' : '  with what they call, more:', d.slice(0, 45).map(row).join(', ')); console.log('    less:', d.slice(-15).reverse().map(row).join(', ')); console.log('    most in B:', d.sort((p, q) => q[2] - p[2]).slice(0, 40).map(row).join(', ')); }
}
(async () => {
  const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000), N = +COPIES;
  // (several browsers of each build: one and the same build takes 1 to 2 % more or less in one browser than in the next)
  const SITES = A.split(','), K = SITES.length; const S = await Promise.all(Array.from({ length: N * K }, (_, i) => open(SITES[i % K], process.env.PREA).then(async s => { const js = process.env.INA; if (js) await s.page.evaluate(js + '; 0'); return s; })));
  for (const area of AREAS.split(',')) {
    const said = await Promise.all(S.map(s => begin(s.page, area)));
    await Promise.all(S.map(s => s.page.evaluate(([n, st, m]) => (async () => { __pictures(false); await __frames(n, st); __pictures(true); await __frames(m, st); })(), [area === 'town' ? 100 : area === 'farmfield' ? 1 : 500, STEP, +(process.env.SETTLE || (/^seat/.test(area) ? 2500 : 100))])));   // (he sets off; then the first pictures of a place, its shaders and shadows)
    if (process.env.REPL) {   // (REPL=<folder>: stays open; a file <name>.js put there is run in the page, its answer in <name>.out)
      const fs = require('fs'), D = process.env.REPL; fs.mkdirSync(D, { recursive: true }); console.log('open', at(), 's');
      for (;;) { const f = fs.readdirSync(D).find(q => q.endsWith('.js')); if (!f) { await new Promise(r => setTimeout(r, 200)); continue; } if (f === 'end.js') { fs.unlinkSync(D + '/end.js'); break; } const js = fs.readFileSync(D + '/' + f, 'utf8'); fs.unlinkSync(D + '/' + f); let o; try { o = await Promise.all(S.map(s => s.page.evaluate(js))); } catch (e) { o = String(e).slice(0, 600); } fs.writeFileSync(D + '/tmp', JSON.stringify(o, null, 1)); fs.renameSync(D + '/tmp', D + '/' + f.replace(/js$/, 'out')); } continue;
    }
    if (process.env.SEE) { const r = await Promise.all(S.map(s => s.page.evaluate(process.env.SEE))); console.log(JSON.stringify(r)); continue; }   // (SEE='js': only what this says on each, once settled)
    pin(); if (process.env.LOG) console.log(area, String(said[0]), 'ready', at(), 's');
    const P = process.env.PROF ? await Promise.all(S.map(async s => { const c = await s.page.context().newCDPSession(s.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); return c; })) : [];
    const got = S.map(() => []);
    for (let k = 0, turn = 0; k < +FRAMES; k += TURN, turn++) for (let j = 0; j < S.length; j++) { const i = (turn % 2 ? S.length - 1 - j : j) + (turn >> 1); got[i % S.length].push(...await S[i % S.length].page.evaluate(([n, st]) => window.__frames(n, st), [TURN, STEP])); }
    if (P.length) profile(await Promise.all(P.map(async c => { const r = (await c.send('Profiler.stop')).profile; await c.detach(); return r; })), +FRAMES);
    // (frame k in all of them: how much each is off their mean, then the middle half of that over all frames)
    const all = got[0].map((_, k) => mean(got.map(g => Math.log(g[k][0] || 1)))), each = got.map(g => mid(g.map((q, k) => Math.log(q[0] || 1) - all[k]))), side = i => each.filter((_, j) => j % 2 === i), sd = v => { const m = mean(v); return Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    { const by = i => each.filter((_, j) => j % K === i), z = mean(by(0)); SITES.forEach((n, i) => { const g = got.filter((_, j) => j % K === i).flat(), ms = g.map(q => q[0]); console.log(`${LEVEL} ${area} ${n.replace(/.*scratchpad\//, '').replace('/_site', '')}: ${pc(Math.exp(mean(by(i)) - z))} each ${by(i).map(v => pc(Math.exp(v - z))).join(' ')} median ${med(ms).toFixed(2)} worst ${Math.max(...ms).toFixed(0)} draws ${med(g.map(q => q[2]))} tris ${Math.round(med(g.map(q => q[3])) / 1000)}k`); }); continue; }
    const d = mean(side(1)) - mean(side(0)), err = Math.sqrt((sd(side(0)) ** 2 + sd(side(1)) ** 2) / N), g = [0, 1].map(i => got.filter((_, j) => j % 2 === i).flat()), c = (i, j) => med(g[i].map(q => q[j])), off = Math.max(...got.map(v => Math.max(...v.map((q, k) => Math.hypot(q[4] - got[0][k][4], q[5] - got[0][k][5])))));
    if (process.env.LOG) console.log('  each copy: A', side(0).map(v => pc(Math.exp(v))).join(', '), '| B', side(1).map(v => pc(Math.exp(v))).join(', '));
    console.log(`${LEVEL} ${area}: B against A ${pc(Math.exp(d))} (+/- ${(err * 100).toFixed(1)}); median ${c(0, 0).toFixed(2)} / ${c(1, 0).toFixed(2)} ms, mean ${mean(g[0].map(q => q[0])).toFixed(2)} / ${mean(g[1].map(q => q[0])).toFixed(2)}, worst ${g.map(v => Math.max(...v.map(q => q[0])).toFixed(0)).join(' / ')}; solid.js mean ${g.map(v => mean(v.map(q => q[1])).toFixed(3)).join(' / ')}, worst ${g.map(v => Math.max(...v.map(q => q[1])).toFixed(1)).join(' / ')}; draws ${c(0, 2)} / ${c(1, 2)}, triangles ${Math.round(c(0, 3) / 1000)}k / ${Math.round(c(1, 3) / 1000)}k; he at most ${off.toFixed(2)} u apart`);
  }
  console.log(`page errors ${S.reduce((a, s) => a + s.errors.length, 0)}; ${at()} s`);
  for (const s of S) { if (s.errors.length) console.log('page error:', s.errors[0].slice(0, 160)); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
