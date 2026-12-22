// Copied from fix-ws-explore-probes; also says what his head's share was at the old width of view, and the width's largest step in a frame
// Follow view in Los Angeles: streets, two shops, the station's hall, Tower A's lounge and Tower B's penthouse, on the probe's own clock.
// Per place (by the room he is in): head's share of the picture, head / chest, arms and waist in it, hidden behind something, the
// lens's largest move in a frame, cuts, roof and front off. KELO_ROOT=<_site> LEGS=street,hall,shops,tower,penthouse HOUR=19 SHOTS=dir node laprobe.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.env.KELO_ROOT || '_site'), FPS = +(process.env.FPS || 30), SHOTS = process.env.SHOTS || '', TAG = process.env.TAG || '';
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
  const t00 = Date.now();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 480), height: +(process.env.H || 270) } }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /^(timer|raf)/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await p.addInitScript(clock, FPS); await p.addInitScript(v => { window.__pics = v[0]; window.__trace = v[1]; }, [Boolean(SHOTS), Boolean(process.env.TRACE)]);
  await p.goto(base + '/', { waitUntil: 'load', timeout: 200000 });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.domElement.style.opacity === '1' && keloGroup, null, { timeout: 200000 });
  await p.evaluate(() => { decideNextAction = async () => {}; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: 1, plant: 1 });
    window.__draw = renderer.render.bind(renderer); renderer.render = () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); };
    if (window.__pics) { const off = renderer.render; renderer.render = (s, c) => (window.__shoot || s !== scene ? __draw(s, c) : off()); if (postComposer) { const pr = postComposer.render.bind(postComposer); postComposer.render = (...a) => { if (window.__shoot) pr(...a); else off(); }; } } });
  const rooms = (process.env.LEGS || 'street,hall,shops,tower,penthouse').split(',');
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => (typeof keloIsFree !== 'function' || keloIsFree()) && !state.isWalking)) break; await p.waitForTimeout(300); }
  await p.waitForTimeout(1500);
  await p.evaluate(hour => {
    const R = new THREE.Raycaster(), v = new THREE.Vector3(), q = new THREE.Vector3(), hb = new THREE.Box3();
    keloGroup.updateMatrixWorld(true);
    // (the head's shell: the biggest mesh on it)
    let shell = null, most = 0; keloHead.children.forEach(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(v), k = s.x * s.y * s.z; if (k > most) { most = k; shell = o; } });
    const M = window.__m = { leg: null, legs: {}, shell: shell.geometry.boundingBox.getSize(v).toArray() };
    let list = [], at = -1e9, prev = null, ext = null, dirn = 0, inT = 0;
    const mat = o => [].concat(o.material)[0];
    const isK = o => { for (let a = o; a; a = a.parent) if (a === keloGroup) return true; return false; };
    __clock.after = () => { window.__fovStep = Math.abs(camera.fov - (window.__fovWas || camera.fov)); window.__fovWas = camera.fov;
      if (!M.leg || typeof laTrip === 'undefined') return; if (M.hold) { prev = null; inT = 0; if (performance.now() - M.hold > 1200 && camera.position.distanceTo(keloGroup.position) < 8.5) M.hold = 0; return; } const rm = laTrip.room, leg = M.leg + (rm ? '/' + rm.id : laTrip.shot ? '/shot' : laTrip.kuber ? '/kuber' : ''); if (leg !== M.was) { M.was = leg; inT = 0; }
      const k = keloGroup.position, now = performance.now();
      const L = M.legs[leg] || (M.legs[leg] = { n: 0, share: [], upper: 0, headIn: 0, hid: 0, move: 0, moveIn: 0, D: [], fov: [], open: 0, wallMin: 1, rev: 0, over: [] });
      const mv = prev ? prev.distanceTo(camera.position) : 0; if (mv > L.move) { L.move = mv; L.moveAt = [k.x, k.z, now / 1000].map(a => +a.toFixed(1)); } prev = camera.position.clone();
      { const V = fcamView; if (window.__tr && (__m.tn = (__m.tn || 0) + 1) % 6 === 0 && __tr.length < 1500 && indoorOr(k)) __tr.push([now / 1000, k.x, k.z, V.p.x, V.p.y, V.p.z, Math.hypot(V.p.x - V.s.x, V.p.y - V.s.y, V.p.z - V.s.z), V.wallAt, V.wall, V.room, V.reach, exploreCam.cur.dist, fcamWrapAngle(exploreCam.cur.yaw), V.bias, V.lift || 0, V.stuckT].map(a => +(+a).toFixed(1)).join(' ') + ' ' + (V.short ? 'S' : '-') + (V.round ? 'R' : '') + (V.inside ? 'I' : '') + (V.walled ? 'W' : '') + (V.letOut ? 'o' : '')); }
      inT++; if (inT < 1.5 / (1 / 30)) return;
      L.moveIn = Math.max(L.moveIn, mv);
      camera.updateMatrixWorld(); keloGroup.updateMatrixWorld(true);
      if (now - at > 500) { at = now; list = []; scene.traverse(o => { if (!o.isMesh || !o.geometry || o.isSkinnedMesh || o.userData.keloStandIn || o === terrainGroundMesh || isK(o)) return; for (let a = o; a; a = a.parent) if (a.name === 'chunkProxies') return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere; if (!s) return; v.copy(s.center).applyMatrix4(o.matrixWorld); if (v.distanceTo(k) > s.radius * 3 + 14) return; const m = mat(o); if (m && m.colorWrite !== false) list.push(o); }); }
      const bb = shell.geometry.boundingBox; let lo = 9, hi = -9;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).multiplyScalar(1); v.x *= 0.7; v.z *= 0.7; v.applyMatrix4(shell.matrixWorld).project(camera); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
      const share = (hi - lo) / 2; L.n++; L.share.push(share); { const Dn = L.D.length ? L.D[L.D.length-1] : 9, V = fcamView; if (Dn < 2.4 && (window.__near = window.__near || []).length < 4000) __near.push([now / 1000, k.x, k.z, Dn, camera.fov, V.p.x, V.p.z, V.p.y - k.y, V.reach, V.wall, V.wallAt, V.stuckT, V.bias, V.lift, V.still, V.short, V.round, V.boxed ? 1 : 0, V.inside, state.isWalking].map(a => typeof a === 'number' ? +a.toFixed(2) : a ? 1 : 0)); } (L.was = L.was || []).push(share * Math.tan(camera.fov * Math.PI / 360) / Math.tan(Math.min(camera.fov, fcamView.inside ? FCAM_FOV_IN : fcamView.fov || camera.fov) * Math.PI / 360)); L.fovStep = Math.max(L.fovStep || 0, window.__fovStep || 0); L.D.push(camera.position.distanceTo(keloHead.getWorldPosition(v))); L.fov.push(camera.fov);
      const seen = o => { o.getWorldPosition(v); v.project(camera); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1; };
      const headIn = lo > -1 && hi < 1 && seen(keloHead), sh = seen(keloLeftArm) && seen(keloRightArm), waist = seen(keloLeftLeg) || seen(keloRightLeg);
      if (headIn) L.headIn++; if (headIn && sh && waist) L.upper++;
      if (share > 1 / 3 + 0.005 || !(headIn && sh && waist)) if (L.over.length < 400) L.over.push([k.x, k.z, share, headIn ? 1 : 0, sh ? 1 : 0, waist ? 1 : 0, fcamView.bias, fcamView.lift || 0, fcamView.reach, fcamView.wall].map(a => +(+a).toFixed(2)));
      const shown = list.filter(o => { const m = mat(o); if (m.visible === false || m.transparent && m.opacity < 0.5) return false; for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; });
      const blocked = o => { o.getWorldPosition(q); v.copy(q).sub(camera.position); const n = v.length(); R.set(camera.position, v.normalize()); R.near = 0.02; R.far = n - 0.5; R.camera = camera; return R.intersectObjects(shown, false).length > 0; };
      if (blocked(keloHead) && blocked(keloLeftArm) && blocked(keloRightArm)) L.hid++;
      const D = camera.position.distanceTo(keloHead.getWorldPosition(v)); if (ext === null) ext = D; else if (dirn >= 0 ? D > ext : D < ext) ext = D; else if (Math.abs(D - ext) > 0.3) { dirn = D > ext ? 1 : -1; ext = D; L.rev++; }
      let w = 1; if (rm) { const g = rm.g || rm.frame, r = (laWorld.roofs || []).find(x => x.group === g); if (r && !r.roof.visible) w = 0; }
      L.lamp = Math.max(L.lamp || 0, laWorld.roomLight.intensity); L.lampStep = Math.max(L.lampStep || 0, Math.abs(laWorld.roomLight.intensity - (window.__lampWas || 0))); window.__lampWas = laWorld.roomLight.intensity; L.wallMin = Math.min(L.wallMin, w); if (w < 0.9) L.open++;
    };
    window.__tr = window.__trace ? [] : null; const indoorOr = k => indoorTrip.active || fcamView.inside;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const go = async (x, z, near = 0.6) => { for (let i = 0; i < 120; i++) { if (Math.hypot(state.botPos.x - x, state.botPos.z - z) < near) return true; if (!state.targetPos || Math.hypot(state.targetPos.x - x, state.targetPos.z - z) > 0.01) state.targetPos = { x, z }; await wait(250); } return false; };
    const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    // (he was put there, the lens was not: it has to be behind him before he goes in)
    const settle = async () => { await wait(1500); for (let i = 0; i < 60 && camera.position.distanceTo(keloGroup.position) > 8; i++) await wait(250); await wait(1000); };
    const town = k => async () => { const P = TOWN_LOCATIONS[k]; put(P.x, P.z + 0.5); /* (and the lens behind him before he goes in: he was put here, it was not) */ await wait(1500); for (let i = 0; i < 60 && camera.position.distanceTo(keloGroup.position) > 8; i++) await wait(250); await wait(1000); /* (on the cleared spot at the door: off it he can stand stuck in deep snow) */ for (let i = 0; i < 40 && !indoorTrip.active; i++) { state.targetPos = { x: P.x, z: P.z }; state.currentLocKey = k; if (Math.hypot(state.botPos.x - P.x, state.botPos.z - P.z) > 1.5) put(P.x, P.z); interiorEnsureVisit(k); await wait(250); } await wait(7000); stand(); await wait(6000); await wait(3000); state.targetPos = { x: P.x, z: P.z + 3 }; for (let i = 0; i < 80 && indoorTrip.active; i++) await wait(250); await wait(2000); };
    // (the picture is taken right then: the clock waits for it)
    const stand = () => { window.__stood = 1; if (window.__pics) __clock.stop = true; };
    const laPut = d => { __m.hold = performance.now(); const LO = LA_ORIGIN; indoorTrip.path = null; indoorTrip.pos.x = d.x + LO.x; indoorTrip.pos.z = d.z + LO.z; indoorTrip.pos.y = d.y !== undefined ? d.y : LA_CURB; state.botPos = { x: indoorTrip.pos.x, z: indoorTrip.pos.z }; };
    const enter = async () => { if (typeof laTrip !== 'undefined' && laTrip.phase === 'la') return; state.isBusy = false; state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); laLife = async () => {}; laJobLeft = () => 0; for (let i = 0; i < 200 && !laTripTeleport(); i++) await wait(500); while (!(laTrip.phase === 'la' && indoorTrip.active)) await wait(200); await wait(4000); };
    window.__enter = enter;
    const shops = async ids => { for (const id of ids) { const sh = laWorld.shops[id], d = sh.door, p = laShopToLocal(sh, d.x, d.z + 3); laPut({ x: p.x, z: p.z }); await wait(3000); setTimeout(stand, 9000); await laShopVisit(id); await wait(2500); } };
    window.__legs = {
      street: async () => { const h = laHere(); const near = Object.keys(laWorld.places).filter(id => id !== 'stationBridge').map(id => ({ id, d: Math.hypot(laWorld.places[id].door.x - h.x, laWorld.places[id].door.z - h.z) })).filter(o => o.d > 40).sort((a, b) => a.d - b.d).slice(0, 2); setTimeout(stand, 14000); for (const n of near) { await laGoTo(n.id, laWorld, { walkOnly: true }); await wait(1500); } },
      hall: async () => { const T = laWorld.station, y = T.hallDoorEast.y, H = T.hall, L = LA_ORIGIN, x = (H.x0 + H.x1) / 2 + L.x, m = (H.z0 + H.z1) / 2 + L.z, P = z => ({ x, z, y }); laPut({ x: T.hallDoorEast.x - L.x, z: T.hallDoorEast.z - L.z, y }); await wait(1500); setTimeout(stand, 6000); await laWalk([P(m), P(H.z0 + L.z + 3), P(H.z1 + L.z - 3), P(m)]); await wait(1500); },
      shops: () => shops((window.__shops || ['brightByte', 'casaLuz'])),
      cab: async () => { laPut(laWorld.places.penthouse.door); await wait(2000); setTimeout(stand, 17000); await laPenthouseUp(laWorld.penthouse); },
      tower: async () => { laPut(laWorld.places.skyLounge.door); await wait(2000); const f = laSitFor; laSitFor = async (s, ms, k) => { setTimeout(stand, 5000); return f(s, 8000, k); }; try { await laVisitSkyLounge(laWorld); } finally { laSitFor = f; } },
      penthouse: async () => { laPut(laWorld.places.penthouse.door); await wait(2000); const f = laSitFor; laSitFor = async (s, ms, k) => { setTimeout(stand, 5000); return f(s, 8000, k); }; try { await laPenthouseUp(laWorld.penthouse); setTimeout(stand, 1500); const S = laWorld.penthouse.spots; for (const k of Object.keys(S).slice(0, 5)) { const p = [].concat(S[k])[0]; if (p && p.x !== undefined && p.z !== undefined) await laWalkLocal([laPhAt(laWorld.penthouse, p)], 1.2); await wait(1200); } await laPenthouseDown(laWorld.penthouse); } finally { laSitFor = f; } } };
    if (hour !== null) { const cal = ensureCalendar(); cal.epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; }
    window.__cost = {}; for (const n of ['fcamFrame', 'fcamWalkGoal', 'fcamSeat', 'fcamOpenSide']) { const f = window[n]; if (typeof f !== 'function') continue; const t = __cost[n] = { n: 0, ms: 0, max: 0 }; window[n] = function (...a) { const s = __clock.real(); try { return f.apply(this, a); } finally { const d = __clock.real() - s; t.n++; t.ms += d; t.max = Math.max(t.max, d); } }; }
    state.cameraMode = 'follow'; state.followCam = true; exploreFlyToKelo(); __clock.start();
  }, process.env.HOUR ? +process.env.HOUR : null);
  await p.waitForFunction(() => __clock.n > 90 && !exploreCam.fly, null, { timeout: 100000 });
  const shoot = async n => { const url = await p.evaluate(() => { __clock.stop = true; window.__shoot = true; renderWorld(); renderWorld(); window.__shoot = false; const u = renderer.domElement.toDataURL('image/jpeg', 0.88); __clock.stop = false; return u; }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, n + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); };
  await p.evaluate(() => { window.__done = null; __enter().then(() => { __done = 'ok'; }, e => { __done = 'ERR ' + (e.stack || e); }); }); for (let i = 0; i < 60; i++) { await p.waitForTimeout(3000); const q = await p.evaluate(() => [window.__done, typeof laTrip !== 'undefined' ? laTrip.phase + ' busy ' + laTrip.busy + ' free ' + keloIsFree() + ' riding ' + state.riding + ' ' + indoorTrip.active + ' unlocked ' + laUnlocked() + ' station ' + Boolean(laHomeStation()) : 'loading', __clock.n]); if (process.env.SAY) console.log(q.join(' | ')); if (q[0]) break; } console.log('in LA', await p.evaluate(() => typeof laWorld === 'undefined' || !laWorld ? __done : [__done, Object.keys(laWorld.shops).join(','), Object.keys(laWorld.places).join(','), Object.keys((laWorld.penthouse || {}).spots || {}).join(',')].join(' | ')), ((Date.now() - t00) / 1000).toFixed(0) + ' s');
  for (const leg of rooms) {
    await p.evaluate(l => { window.__done = null; window.__stood = 0; __m.leg = l; state.isBusy = true; __legs[l]().then(() => { __done = 'ok'; }, e => { __done = 'ERR ' + (e.stack || e); }); }, leg);
    const t0 = Date.now(); let n = 0, stood = false, s;
    for (;;) { await p.waitForTimeout(200); s = await p.evaluate(() => ({ d: __done, st: __stood, n: (__m.legs[__m.leg] || { n: 0 }).n }));
      if (SHOTS && s.st && !stood) { stood = true; await shoot(TAG + leg); }
      if (SHOTS && !s.st && s.n > n * +(process.env.SHOT_FRAMES || 250) + 60 && n < +(process.env.SHOT_MAX || 0)) await shoot(TAG + leg + '-' + ++n);
      if (s.d || Date.now() - t0 > +(process.env.LEG_MS || 100000)) break; }
    console.log(leg, s.d || 'TIMEOUT', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    for (const r of await p.evaluate(([l, big]) => Object.keys(__m.legs).filter(k => k.split('/')[0] === l).map(k => { const L = __m.legs[k], a = [...L.share].sort((x, y) => x - y), d = [...L.D].sort((x, y) => x - y), Q = (x, u) => x.length ? +x[Math.min(x.length - 1, Math.floor(x.length * u))].toFixed(2) : null, pc = v => (100 * v / (L.n || 1)).toFixed(0) + '%';
      return `   ${k.padEnd(26)} ${String(L.n).padStart(5)} frames | head ${Q(a, 0.5)} max ${Q(a, 1)}, before ${pc((L.was || []).filter(x => x > 1 / 3 + 0.005).length)} (max ${Math.max(0, ...(L.was || [])).toFixed(2)}), fov ${Math.max(0, ...L.fov).toFixed(0)} step ${(L.fovStep || 0).toFixed(2)}, over 1/3 ${pc(a.filter(x => x > 1 / 3 + 0.005).length)} | head in ${pc(L.headIn)}, upper ${pc(L.upper)}, hidden ${pc(L.hid)} | lens ${Q(d, 0)}..${Q(d, 0.5)}..${Q(d, 1)} | move ${L.moveIn.toFixed(2)} (any ${L.move.toFixed(2)} at ${L.moveAt}) | in-out ${L.rev} | roof off ${pc(L.open)} | lamp up to ${(L.lamp || 0).toFixed(0)}, step ${(L.lampStep || 0).toFixed(1)}` + (big && L.over.length ? '\n      ' + L.over.filter((_, i) => i % Math.ceil(L.over.length / 8) === 0).map(o => o.join(' ')).join('\n      ') : ''); }), [leg, Boolean(process.env.OVER)])) console.log(r);
  }
  if (process.env.NEAR) { const N = await p.evaluate(() => window.__near || []); console.log('near frames', N.length, 't x z D fov lx lz ly reach wall wallAt stuck bias lift still short round boxed inside walking'); let last = -9; for (const r of N) if (r[0] - last > 0.25) { last = r[0]; console.log(r.join(' ')); } }
  console.log('errors', errors.length, errors.slice(0, 3), 'cuts', await p.evaluate(() => fcamView.cuts), 'ms', JSON.stringify(await p.evaluate(() => Object.fromEntries(Object.entries(window.__cost).map(([k, v]) => [k, [v.n, +(v.ms / v.n).toFixed(2), +v.max.toFixed(1)]])))), ((Date.now() - t00) / 1000).toFixed(0) + ' s');
  // TRACE=file: t, him x z, lens x y z, distance, wallAt, wall, room, reach, asked, yaw, bias, lift, stuck, flags; 5 a second
  if (process.env.TRACE) fs.writeFileSync(process.env.TRACE, (await p.evaluate(() => __tr)).join('\n'));
  await b.close(); server.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
