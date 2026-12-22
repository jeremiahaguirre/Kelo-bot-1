// walkprobe.cjs with his stance: how far his feet are from under his hips each time he stands in the Storehouse. LEGS=store node storepose.cjs
// The follow camera on one walk: town -> Workshop (a stop inside) -> north building (a stop inside) -> town.
// Runs on a clock of its own (FPS frames a second of game time, however slow this machine is), so two builds are
// measured on the same frames. Every frame, after the camera is placed:
//   maxMove   the lens's largest move in one frame (and largest move against him)
//   reversals how often the distance lens-chest changed direction, by 0.3 u or more, per minute
//   hidden    his head and his chest both behind something opaque
//   inside    the lens inside a closed mesh (backfaces first in 5 of 6 directions), clip: an opaque mesh within 0.3
//   BIG=0.4: every lens move over that in one frame, with what the view was doing
// KELO_ROOT=<_site> LEGS=town,shop,north,home FPS=30 SHOTS=dir node walkprobe.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.env.KELO_ROOT || '_site'), FPS = +(process.env.FPS || 30), SHOTS = process.env.SHOTS || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
function clock(FPS) {
  const rNow = performance.now.bind(performance), rDate = Date.now, rRaf = requestAnimationFrame.bind(window), rST = setTimeout.bind(window), rCT = clearTimeout.bind(window);
  const C = window.__clock = { real: rNow, on: false, v: 0, d: 0, q: [], raf: [], id: 1e6, after: null, stop: false, n: 0 };
  performance.now = () => C.on ? C.v : rNow();
  Date.now = () => C.on ? C.d + C.v : rDate();
  const RD = Date; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(C.on ? C.d + C.v : rDate()); } static now() { return C.on ? C.d + C.v : rDate(); } };
  const add = (fn, ms, every, a) => { const e = { id: ++C.id, fn, at: performance.now() + Math.max(0, +ms || 0), every, a }; C.q.push(e); if (!C.on) arm(e); return e.id; };
  const arm = e => { e.real = rST(() => { if (C.on || !C.q.includes(e)) return; run(e); }, Math.max(0, e.at - rNow())); };
  const run = e => { if (e.every === null) C.q.splice(C.q.indexOf(e), 1); else e.at = performance.now() + Math.max(4, e.every); try { typeof e.fn === 'function' && e.fn(...e.a); } catch (x) { console.error('timer', x); } if (e.every !== null && !C.on && C.q.includes(e)) arm(e); };
  window.setTimeout = (fn, ms, ...a) => add(fn, ms, null, a);
  window.setInterval = (fn, ms, ...a) => add(fn, ms, +ms || 0, a);
  window.clearTimeout = window.clearInterval = id => { const i = C.q.findIndex(e => e.id === id); if (i >= 0) { rCT(C.q[i].real); C.q.splice(i, 1); } };
  window.requestAnimationFrame = cb => { if (C.on) { C.raf.push(cb); return ++C.id; } return rRaf(t => { if (C.on) C.raf.push(cb); else cb(t); }); };
  const ch = new MessageChannel();
  const tick = () => {
    if (!C.on) return;
    if (C.stop) { rST(tick, 20); return; }
    C.v += 1000 / FPS; C.n++;
    for (const e of C.q.filter(e => e.at <= C.v).sort((a, b) => a.at - b.at)) if (C.q.includes(e)) run(e);
    const r = C.raf; C.raf = []; r.forEach(f => { try { f(C.v); } catch (x) { console.error('raf', x); } });
    if (C.after) C.after();
    // (every few frames a real pause, so loads and compiles get their turn)
    if (C.n % 4) ch.port2.postMessage(0); else rST(tick, 0);
  };
  ch.port1.onmessage = tick;
  C.start = () => { C.v = rNow(); C.d = rDate() - C.v; C.on = true; ch.port2.postMessage(0); };
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--remote-debugging-port=' + (process.env.CDP || 0), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 480), height: +(process.env.H || 270) }, deviceScaleFactor: +(process.env.DSF || 1) }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /^(timer|raf)/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await p.addInitScript(clock, FPS); await p.addInitScript(v => { window.__pics = v[0]; window.__pump = v[1]; window.__only = v[2]; window.__big = v[3]; }, [Boolean(SHOTS), Boolean(process.env.PUMP), process.env.SIDES ? process.env.SIDES.split(',').map(Number) : null, +(process.env.BIG || 0)]);
  await p.goto(base + '/', { waitUntil: 'load', timeout: 200000 });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.domElement.style.opacity === '1' && keloGroup, null, { timeout: 200000 });
  await p.evaluate(() => { decideNextAction = async () => {}; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: 1, plant: 1 });
    window.__draw = renderer.render.bind(renderer); renderer.render = () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); }; 
    // (for pictures the sky's light map is still drawn, else every shaded surface is near black)
    if (window.__pics) { const off = renderer.render; renderer.render = (s, c) => (window.__shoot || s !== scene ? __draw(s, c) : off()); if (postComposer) { const pr = postComposer.render.bind(postComposer); postComposer.render = (...a) => { if (window.__shoot) pr(...a); else off(); }; } }
    buildWorkshop3D(); });
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => (typeof keloIsFree !== 'function' || keloIsFree()) && !state.isWalking)) break; await p.waitForTimeout(500); }
  await p.waitForTimeout(3000); await p.evaluate(v => { window.__startShop = v[0]; window.__hour = v[1]; }, [!(process.env.LEGS || 'town').startsWith('town'), process.env.HOUR ? +process.env.HOUR : null]);
  await p.evaluate(() => {
    const R = new THREE.Raycaster(), dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a => new THREE.Vector3(...a)), S = new THREE.Sphere();
    const blank = () => ({ frames: 0, maxMove: 0, maxRel: 0, over05: 0, rev: 0, hidden: 0, inside: 0, clip: 0, minD: 99, maxD: 0, dSum: 0, ex: [], hid: {}, moveAt: null });
    const M = window.__m = { legs: {}, leg: null, shots: [], trace: [] };
    let list = [], at = -1e9, prev = null, prevK = null, ext = null, dirn = 0;
    const mat = o => Array.isArray(o.material) ? o.material[0] : o.material;
    const shown = o => { const m = mat(o); if (!m || m.visible === false || (m.transparent && m.opacity < 0.5)) return false; for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const isK = o => { for (let q = o; q; q = q.parent) if (q === keloGroup) return true; return false; };
    const name = o => { const n = []; for (let q = o; q && q !== scene && n.length < 3; q = q.parent) if (q.name) n.push(q.name.slice(0, 24)); return n.join('<') || o.geometry.type; };
    const ray = (o, d, near, far, l) => { R.set(o, d); R.near = near; R.far = far; R.camera = camera; return R.intersectObjects(l, false)[0]; };
    __clock.after = () => { if (__m.leg === 'store' && indoorTrip.active) { const v = new THREE.Vector3(), w = o => { o.getWorldPosition(v); return [v.x, v.z]; }, k = keloGroup, y = k.rotation.y; k.updateMatrixWorld(true); const f = [w(keloLeftFoot), w(keloRightFoot)], h = [w(keloLeftLeg), w(keloRightLeg)], mx = (f[0][0] + f[1][0] - h[0][0] - h[1][0]) / 2, mz = (f[0][1] + f[1][1] - h[0][1] - h[1][1]) / 2; (window.__pose = window.__pose || []).push([+(performance.now() / 1000).toFixed(2), +(mx * Math.cos(y) - mz * Math.sin(y)).toFixed(2), +(mx * Math.sin(y) + mz * Math.cos(y)).toFixed(2), +indoorTrip.pos.x.toFixed(2), +indoorTrip.pos.z.toFixed(2), (indoorTrip.pose ? 'pose ' : '') + (indoorTrip.path ? 'walk' : ''), state.moodTitle.slice(0, 22), +y.toFixed(2)]); }

      if (!M.leg) return;
      const L = M.legs[M.leg] || (M.legs[M.leg] = blank()), c = camera.position, k = keloGroup.position, now = performance.now();
      if (now - at > 500) { at = now; list = [];
        scene.traverse(o => { if (!o.isMesh || !o.geometry || o.isSkinnedMesh || o.userData.keloStandIn || o === terrainGroundMesh || isK(o)) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); for (let q = o; q; q = q.parent) if (q.name === 'chunkProxies') return;
          S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (S.radius > 80 || S.center.distanceTo(k) > S.radius + 40) return; const m = mat(o); if (!m || m.colorWrite === false) return; list.push(o); }); }
      const live = list.filter(shown);
      L.frames++;
      if (window.__pics && L.frames % 15 === 0) { let n = 0; scene.traverseVisible(o => { if (o.isPointLight && !o.userData.keloStandIn) n++; }); M.lit = Math.max(M.lit || 0, n); if (indoorTrip.active) M.litIn = Math.max(M.litIn || 0, n); }
      if (state.cameraMode === 'follow' && indoorTrip.active && fcamView.boxed) { const h = keloHead.getWorldPosition(new THREE.Vector3()), s = 0.75 / (2 * c.distanceTo(h) * Math.tan(camera.fov * Math.PI / 360)); (L.head = L.head || []).push(s); }
      const chest = new THREE.Vector3(k.x, k.y + 2.2, k.z), head = new THREE.Vector3(k.x, k.y + 2.65, k.z), D = c.distanceTo(chest);
      L.minD = Math.min(L.minD, D); L.maxD = Math.max(L.maxD, D); L.dSum += D;
      if (prev) {
        const mv = prev.distanceTo(c), rel = Math.hypot(c.x - prev.x - (k.x - prevK.x), c.y - prev.y - (k.y - prevK.y), c.z - prev.z - (k.z - prevK.z));
        if (mv > L.maxMove) { L.maxMove = mv; L.moveAt = [+(now / 1000).toFixed(1), k.x.toFixed(1), k.z.toFixed(1), state.cameraMode]; } L.maxRel = Math.max(L.maxRel, rel); if (mv > 0.5) L.over05++;
        if (window.__big && mv > window.__big && (L.big = L.big || []).length < 60) { const V = fcamView; L.big.push([+(now / 1000).toFixed(2), +mv.toFixed(2), 'him', Math.hypot(k.x - prevK.x, k.y - prevK.y, k.z - prevK.z).toFixed(2), state.cameraMode, exploreCam.fly ? 'fly ' + ((now - exploreCam.fly.t0) / exploreCam.fly.ms).toFixed(2) : '-', [c.x, c.y, c.z].map(v => v.toFixed(1)).join(','), [k.x, k.y, k.z].map(v => v.toFixed(1)).join(','), exploreCam.cur.dist.toFixed(1), V.on ? 'F' : '', V.short ? 'S' : '', V.round ? 'R' : '', V.boxed ? 'B' : '', state.riding || '', 'cuts', V.cuts].join(' ')); }
      }
      if (ext === null) ext = D; else if (dirn >= 0 ? D > ext : D < ext) ext = D; else if (Math.abs(D - ext) > 0.3) { dirn = D > ext ? 1 : -1; ext = D; L.rev++; (L.revAt = L.revAt || []).push(+(now / 1000).toFixed(1)); }
      prev = c.clone(); prevK = k.clone();
      const seen = pt => { const d = pt.clone().sub(c), n = d.length(); return ray(c, d.normalize(), 0.02, n - 0.5, live); };
      const h1 = seen(chest), h2 = h1 && seen(head);
      if (h1 && h2) { L.hidden++; const n = name(h1.object); L.hid[n] = (L.hid[n] || 0) + 1; }
      let clip = null; for (const d of dirs) { const h = ray(c, d, 0, 0.3, live); if (h) { clip = h.object; break; } }
      if (clip) { L.clip++; }
      const ms = new Map(); for (const o of live) for (const m of [].concat(o.material)) if (!ms.has(m)) { ms.set(m, m.side); m.side = THREE.DoubleSide; }
      let back = 0, io = null; for (const d of dirs) { const h = ray(c, d, 0, 30, live); if (h && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(d) > 0) { back++; io = h.object; } }
      ms.forEach((s, m) => { m.side = s; });
      if (back >= 5) L.inside++;
      if ((clip || back >= 5) && L.ex.length < 8) L.ex.push([+(now / 1000).toFixed(1), back >= 5 ? 'IN' : 'clip', name(back >= 5 ? io : clip), [c.x, c.y, c.z].map(v => +v.toFixed(1)), [k.x, k.y, k.z].map(v => +v.toFixed(1)), clip && [].concat(clip.material)[0].opacity]);
      if (M.trace.length < 20000 && L.frames % 10 === 0) M.trace.push([M.leg, +(now / 1000).toFixed(1), +k.x.toFixed(1), +k.y.toFixed(1), +k.z.toFixed(1), +keloGroup.rotation.y.toFixed(1), +c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1), +D.toFixed(1), h1 && h2 ? 1 : 0].concat(typeof fcamView !== 'undefined' && fcamView.on ? [(fcamView.short ? 'S' : '-') + (fcamView.round ? 'R' : '') + (fcamView.inside ? 'I' : ''), +fcamView.reach.toFixed(1), +exploreCam.cur.dist.toFixed(1), +exploreCam.cur.yaw.toFixed(1), +fcamView.bias.toFixed(1), +fcamView.stuckT.toFixed(1), fcamFades.size] : []));
    };
    // (his own walk, whatever else would like to send him somewhere meanwhile)
    const go = async (x, z) => { for (let i = 0; i < 400; i++) { if (Math.hypot(state.botPos.x - x, state.botPos.z - z) < 1.3) return; if (!state.targetPos || Math.hypot(state.targetPos.x - x, state.targetPos.z - z) > 0.01) state.targetPos = { x, z }; await new Promise(r => setTimeout(r, 250)); } };
    window.__legs = {
      town: async () => { await go(TOWN_LOCATIONS.post_office.x, TOWN_LOCATIONS.post_office.z); await go(26, 14); const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); await go(o.x, o.z); },
      shop: async () => { const d = WORKSHOP_MACHINES.haasvs1 && workshopMachinesOn(1)[2]; const st = d.stand || d.local; await goIntoWorkshop({ title: 'To the shop floor', stops: [{ stand: { x: st.x, z: st.z }, floor: 1, act: async () => { await tripPause(4000); return true; } }] }); },
      north: async () => { const B = NORTH_BUILDING; const d = Object.values(WORKSHOP_MACHINES).find(m => m.building === 'north' && (m.floor || 1) === 1) ; window.__nd = d && (d.key || d.name); window.__res = await goIntoWorkshop({ title: 'To the north building', stops: [{ key: Object.keys(WORKSHOP_MACHINES).find(k => WORKSHOP_MACHINES[k] === d), floor: 1, act: async () => { await tripPause(4000); return true; } }] }); },
      // a Workshop job on an upper floor (the car elevator), one in the north building's upper floors, the Storehouse
      // basement, the player's own hand on the view, Los Angeles
      floor3: async () => { const d = workshopMachinesOn(3)[0], st = d.stand || d.local; window.__res = await goIntoWorkshop({ title: 'Upstairs', stops: [{ stand: { x: st.x, z: st.z }, floor: 3, act: async () => { await tripPause(4000); return true; } }] }); },
      north3: async () => { const k = Object.keys(WORKSHOP_MACHINES).find(k => WORKSHOP_MACHINES[k].building === 'north' && WORKSHOP_MACHINES[k].floor >= 2); window.__res = await goIntoWorkshop({ title: 'North upstairs', stops: [{ key: k, act: async () => { await tripPause(4000); return true; } }] }); },
      // (to a floor-1 machine's spot one floor up: for one floor he takes the stair)
      stairs: async () => { const key = Object.keys(WORKSHOP_MACHINES).find(k => WORKSHOP_MACHINES[k].building === 'north' && (WORKSHOP_MACHINES[k].floor || 1) === 1); const G = northStairGeom(); window.__res = await runNorthBuildingVisit({ title: 'North by the stair', stops: [{ key, floor: 2, stand: { x: G.door.x, z: G.door.z }, act: async () => { await tripPause(3000); return true; } }] }); },
      orbit: async () => { const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); go(o.x - 25, o.z + 6); for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 4500)); for (let k = 0; k < 30; k++) { exploreTakeOver('turn'); exploreCam.goal.yaw += 0.06; exploreCam.goal.dist *= i % 2 ? 0.99 : 1.01; await new Promise(r => setTimeout(r, 33)); } } },
      // (the flight back to him from 8 fixed views, near and far, at the Workshop's front and at the cafe's: BUG-116)
      flyback: async () => { const w = ms => new Promise(r => setTimeout(r, ms)), o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0), P = TOWN_LOCATIONS.cafe; window.__fly = []; let at = null; setInterval(() => { if (!at) return; state.riding = null; state.botPos = { x: at.x, z: at.z }; state.targetPos = { x: at.x, z: at.z }; keloGroup.position.x = at.x; keloGroup.position.z = at.z; }, 1); /* (held there: an exercise of his own from before the start would take him off) */
        for (const [x, z] of [[o.x, o.z], [P.x, P.z + 0.5]]) { at = { x, z }; state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; await w(400);
          for (const [dx, dz, yaw, dist] of [[0, 0, 0, 12], [0, 3, 2.6, 14], [12, 8, 1.2, 25], [-25, 30, -1, 40]]) { __m.leg = null; exploreSetMode('explore'); const S = { target: new THREE.Vector3(x + dx, keloGroup.position.y + 0.6, z + dz), yaw, pitch: 0.6, dist }; exploreCam.cur = exploreCopy(S); exploreCam.goal = exploreCopy(S); await w(700); __m.leg = 'flyback'; __m.legs.flyback && (__m.legs.flyback.maxMove = 0); await w(100); __m.legs.flyback.maxMove = 0; exploreFlyToKelo(); const ms = Math.round(exploreCam.fly.ms); await w(ms + 1500); const L = __m.legs.flyback; __fly.push([ms, +L.maxMove.toFixed(2), 'clip', L.clip, 'in', L.inside, 'hid', L.hidden].join(' ')); } }
        window.__res = __fly; },
      explore: async () => { exploreSetMode('explore'); await new Promise(r => setTimeout(r, 3000)); exploreFlyToKelo(); await new Promise(r => setTimeout(r, 4000)); },
      drive: async () => { const v = state.vehicles.find(v => /car|truck|pickup|suv|land/i.test(v.kind || '') || (v.kind !== 'boat' && v.kind !== 'air')); window.__res = v && v.kind; if (!v) return; const P = TOWN_LOCATIONS.post_office; await driveVehicle(v, { x: v.x > 0 ? -30 : 40, z: 14 }, 'Driving'); await driveVehicle(v, { x: 50, z: 10 }, 'Driving'); },
      store: async () => { state.isBusy = false; state.unstoredItems.push('Hammer', 'Red bicycle bell'); for (let i = 0; i < 400 && !(window.__res = await putAwayItems()); i++) await new Promise(r => setTimeout(r, 500)); },
      museum: async () => { state.isBusy = false; for (let i = 0; i < 60 && !(!indoorTrip.active && (window.__res = await carryIntoMuseum('painting', { text: 'Sea', title: 'Sea', palette: ['#2563eb', '#f59e0b', '#f8fafc'], colors: ['#2563eb', '#f59e0b'], seed: 3, at: Date.now() }, 'a picture'))); i++) await new Promise(r => setTimeout(r, 500)); },
      la: async () => { state.isBusy = false; state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); for (let i = 0; i < 200 && !laTripTeleport(); i++) await new Promise(r => setTimeout(r, 500));
        while (!(laTrip.phase === 'la' && indoorTrip.active)) await new Promise(r => setTimeout(r, 200)); await new Promise(r => setTimeout(r, 5000)); __m.legs.la = null; delete __m.legs.la;
        const L = LA_ORIGIN, h = indoorTrip.pos; const near = Object.keys(laWorld.places).filter(id => id !== laLifeNow.at && id !== 'stationBridge').map(id => ({ id, d: Math.hypot(laWorld.places[id].door.x + L.x - h.x, laWorld.places[id].door.z + L.z - h.z) })).filter(o => o.d > 60).sort((a, b) => a.d - b.d).slice(0, 2);
        for (const n of near) { const a = parseChatActionRequest('run to ' + laWorld.places[n.id].name); window.__res = laWorld.places[n.id].name; if (a) a.run(); await new Promise(r => setTimeout(r, 2000)); for (let i = 0; i < 200 && (laGait.hurry || indoorTrip.path); i++) await new Promise(r => setTimeout(r, 500)); } },
      // (for pictures: a while in his house, the net cafe and the cafe)
      house: async () => { await go(TOWN_LOCATIONS.couch.x, TOWN_LOCATIONS.couch.z); await new Promise(r => setTimeout(r, 12000)); },
      // (standing in his house, the view held to each of 16 sides of him in turn: does the distance keep still? PUMP=file)
      sides: async () => { await go(TOWN_LOCATIONS.couch.x, TOWN_LOCATIONS.couch.z); await new Promise(r => setTimeout(r, 4000)); const own = fcamOpenSide, V = fcamView; window.__sides = [];
        for (let i = 0; i < 16; i++) { if (window.__only && !__only.includes(i)) continue; const y = i * Math.PI / 8; fcamOpenSide = () => fcamWrapAngle(y - V.back); await new Promise(r => setTimeout(r, 5000)); let lo = 99, hi = 0, turns = 0, ext = null, dir = 0;
          for (let k = 0; k < 120; k++) { await new Promise(r => setTimeout(r, 33)); const d = Math.hypot(V.p.x - V.s.x, V.p.y - V.s.y, V.p.z - V.s.z); lo = Math.min(lo, d); hi = Math.max(hi, d); if (ext === null) ext = d; else if (dir >= 0 ? d > ext : d < ext) ext = d; else if (Math.abs(d - ext) > 0.15) { dir = d > ext ? 1 : -1; ext = d; turns++; } }
          __sides.push([i, y.toFixed(1), lo.toFixed(2), hi.toFixed(2), turns, V.short ? 'S' : '-', (+V.wallAt).toFixed(1)].join(' ')); }
        fcamOpenSide = own; window.__res = __sides; },
      rooms: async () => { for (const k of ['cyber', 'cafe', 'post_office']) { await go(TOWN_LOCATIONS[k].x, TOWN_LOCATIONS[k].z); state.currentLocKey = k; if (typeof interiorEnsureVisit === 'function') interiorEnsureVisit(k); await new Promise(r => setTimeout(r, 14000)); } },
      home: async () => { await go(TOWN_LOCATIONS.cyber.x, TOWN_LOCATIONS.cyber.z); await go(TOWN_LOCATIONS.cafe.x, TOWN_LOCATIONS.cafe.z); }
    };
    const s = window.__startShop ? (() => { const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); return { x: o.x, z: o.z }; })() : TOWN_LOCATIONS.cafe; state.botPos = { x: s.x, z: s.z }; state.targetPos = { x: s.x, z: s.z }; keloGroup.position.x = s.x; keloGroup.position.z = s.z;
    { const w = n => { const f = window[n]; if (typeof f !== 'function') return; const t = (window.__cost = window.__cost || {})[n] = { n: 0, ms: 0, max: 0, over4: 0 }; window[n] = function (...a) { const s = __clock.real(); try { return f.apply(this, a); } finally { const d = __clock.real() - s; t.n++; t.ms += d; t.max = Math.max(t.max, d); if (d > 4) t.over4++; } }; }; ['exploreCameraUpdate', 'basementCameraUpdate', 'fcamFrame', 'fcamGather', 'fcamLensStep', 'fcamFadeStep', 'fcamFadeStart', 'fcamWalkGoal', 'exploreSetMode', 'exploreKeloSpot', 'exploreApplyHeldInput', 'exploreClampState', 'fcamChaseUpdate', 'exploreFlyToKelo', 'exploreUpdateUI', 'saveState', 'renderAllUI'].forEach(w); }
    if (window.__hour !== null) { const cal = ensureCalendar(); cal.epoch -= ((window.__hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; }   // HOUR=13: the time of day to start at
    // (STUCK=1: what the lens was held up by, each time it asked for something to open, and every cut)
    if (window.__pump) { const step = fcamLensStep; let n = 0; window.__pumpLog = []; fcamLensStep = function (V, S, yaw, pitch, dist, dt, cast, f) { const r = step(V, S, yaw, pitch, dist, dt, cast, f); if (V.inside && V.still > 3 && n++ % 3 === 0 && __pumpLog.length < 6000) __pumpLog.push([performance.now() / 1000, V.wallAt, V.wall, V.room, V.reach, V.hold || 0, V.bias, yaw, S.x, S.y, S.z, V.p.x, V.p.y, V.p.z].map(v => +(+v).toFixed(2)).join(' ') + (V.short ? ' S' : ' -') + (V.letOut ? 'o' : '') + (V.round ? 'R' : '')); return r; }; }
    window.__stuck = []; if (typeof fcamCast !== 'undefined' && fcamCast.open) { const op = fcamCast.open; fcamCast.open = (a, b) => { op(a, b); const o = fcamCast.hit, f = o && fcamFades.get(o), V = fcamView; if (__stuck.length < 60) __stuck.push([+(performance.now() / 1000).toFixed(2), +V.stuckT.toFixed(2), o ? name(o) : '-', o && fcamFadeable(o), f ? +f.k.toFixed(2) : null, f ? f.ready : null, fcamOpened.has(o), [a, b].map(q => [q.x, q.y, q.z].map(v => +v.toFixed(1)).join(',')).join(' > ')].join(' ')); }; }
    state.cameraMode = 'follow'; state.followCam = true; exploreFlyToKelo(); __clock.start();
  });
  await p.waitForFunction(() => __clock.n > 150, null, { timeout: 100000 });
  for (const leg of (process.env.LEGS || 'town,shop,north,home').split(',')) {
    await p.evaluate(l => { window.__done = null; __m.leg = l; state.isBusy = true; __legs[l]().then(() => { __done = 'ok'; }, e => { __done = 'ERR ' + (e.stack || e); }); }, leg);
    const t0 = Date.now(); let n = 0;
    for (;;) {
      await p.waitForTimeout(400);
      const s = await p.evaluate(() => ({ d: __done, k: [keloGroup.position.x, keloGroup.position.z].map(v => Math.round(v)), v: Math.round(__clock.v / 1000), mood: state.moodTitle, trip: indoorTrip.active && indoorTrip.path ? 1 : 0, climb: indoorTrip.active && indoorTrip.path && NORTH_BUILDING.floors.every(f => Math.abs(indoorTrip.pos.y - f) > 0.3) && indoorTrip.pos.y > NORTH_BUILDING.floors[0] ? 1 : 0, res: JSON.stringify(window.__res) }));
      if (SHOTS && (!process.env.SHOT_CLIMB || s.climb) && (!process.env.SHOT_IN || s.trip) && (s.d || Date.now() - t0 > (n + 1) * +(process.env.SHOT_MS || 12000)) && n < +(process.env.SHOT_MAX || 8)) {
        const url = await p.evaluate(() => { __clock.stop = true; window.__shoot = true; renderWorld(); renderWorld(); window.__shoot = false; const u = renderer.domElement.toDataURL('image/jpeg', 0.88); __clock.stop = false; return u; });
        fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${leg}-${++n}.jpg`), Buffer.from(url.split(',')[1], 'base64')); console.log('shot', leg, n, JSON.stringify(s));
      }
      if (s.d && SHOTS) console.log('lights', leg, await p.evaluate(() => typeof steadyLights === 'undefined' ? '' : JSON.stringify({ kept: steadyLights.want.point, grown: steadyLights.grown, most: __m.lit, mostInside: __m.litIn, programs: renderer.info.programs.length })));
      if (s.d) { console.log('leg', leg, JSON.stringify(s), ((Date.now() - t0) / 1000).toFixed(0) + ' s real'); break; }
      if (Date.now() - t0 > +(process.env.LEG_MS || 200000)) { await p.evaluate(() => { __m.leg = null; }); console.log('leg', leg, 'TIMEOUT', JSON.stringify(s)); break; }
    }
  }
  const out = await p.evaluate(() => ({ legs: __m.legs, trace: __m.trace, cost: Object.fromEntries(Object.entries(window.__cost).map(([k, v]) => [k, [v.n, +(v.ms / v.n).toFixed(2), +v.max.toFixed(1), v.over4]])), cuts: typeof fcamView !== 'undefined' ? fcamView.cuts : null }));
  let sum = { frames: 0, rev: 0, hidden: 0, inside: 0, clip: 0, maxMove: 0, maxRel: 0 };
  for (const [k, L] of Object.entries(out.legs)) {
    console.log(k, JSON.stringify({ frames: L.frames, s: +(L.frames / FPS).toFixed(0), maxMove: +L.maxMove.toFixed(2), maxRel: +L.maxRel.toFixed(2), over05: L.over05, revPerMin: +(L.rev / (L.frames / FPS / 60)).toFixed(1), hidden: L.hidden, inside: L.inside, clip: L.clip, D: [L.minD, L.dSum / L.frames, L.maxD].map(v => +v.toFixed(1)), moveAt: L.moveAt, headOverThird: L.head ? L.head.filter(x => x > 1 / 3).length + ' of ' + L.head.length : undefined }));
    const hid = Object.entries(L.hid).sort((a, b) => b[1] - a[1]).slice(0, 4); if (hid.length) if (L.revAt) console.log('   rev at', L.revAt.join(' ')); console.log('   hidden by', JSON.stringify(hid)); if (L.ex.length) console.log('   ', JSON.stringify(L.ex));
    if (process.env.BIG && L.big) console.log(L.big.join('\n'));
    for (const q of ['frames', 'rev', 'hidden', 'inside', 'clip']) sum[q] += L[q]; sum.maxMove = Math.max(sum.maxMove, L.maxMove); sum.maxRel = Math.max(sum.maxRel, L.maxRel);
  }
  console.log('TOTAL', JSON.stringify({ ...sum, maxMove: +sum.maxMove.toFixed(2), maxRel: +sum.maxRel.toFixed(2), revPerMin: +(sum.rev / (sum.frames / FPS / 60)).toFixed(1), cuts: out.cuts }), 'errors', errors.length, errors.slice(0, 3));
  console.log('cost [calls, avg ms, max ms, over 4 ms]', JSON.stringify(out.cost));
  if (process.env.PUMP) fs.writeFileSync(process.env.PUMP, (await p.evaluate(() => __pumpLog)).join('\n'));
  if (process.env.STUCK) console.log((await p.evaluate(() => __stuck)).join('\n'));
  if (process.env.TRACE) fs.writeFileSync(process.env.TRACE, out.trace.map(r => r.join(' ')).join('\n'));
  const po = await p.evaluate(() => window.__pose || []); let was = ''; const st = []; for (const r of po) { const k = r.slice(3, 5).join() + r[5] + r[6]; if (k !== was) { was = k; st.push({ t0: r[0], n: 0, side: 0, fwd: 0, max: 0, r }); } const q = st[st.length - 1]; q.n++; q.side += r[1]; q.fwd += r[2]; q.max = Math.max(q.max, Math.hypot(r[1], r[2])); } console.log('stood (frames, feet sideways / ahead of the hips, most):\n' + st.filter(q => q.n >= 8).map(q => [q.t0, q.n + ' fr', (q.side / q.n).toFixed(2), (q.fwd / q.n).toFixed(2), q.max.toFixed(2), ...q.r.slice(3)].join(' ')).join('\n'));
  await b.close(); server.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
