// Is anything missing from the picture with js/roomsight.js? With the game stood still, the lens is put at many places in a room,
// looking many ways, and each view is drawn with it, without it and with it again: the pixels have to be the same.
// SITE=<_site> LEVEL=high|balanced|fast ROOMS=house,cafe,workshop,north VIEWS=24 [SHOTS=dir] node sightcheck.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { serve } = require('../../../scripts/perf-lib.cjs');
const LEVEL = process.env.LEVEL || 'fast', ROOMS = (process.env.ROOMS || 'house,cafe,workshop,north').split(','), VIEWS = +(process.env.VIEWS || 24), SHOTS = process.env.SHOTS || '';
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
  const step = C.step = () => {
    C.v += 1000 / FPS; C.n++;
    for (const e of C.q.filter(e => e.at <= C.v).sort((a, b) => a.at - b.at)) if (C.q.includes(e)) run(e);
    const r = C.raf; C.raf = []; r.forEach(f => { try { f(C.v); } catch (x) { console.error('raf', x); } });
  };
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

async function start(site, level) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });   // (one each: a page behind another gets no frames)
  const srv = await serve(path.resolve(site)), base = 'http://127.0.0.1:' + srv.address().port, errors = [];
  const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 256), height: +(process.env.H || 144) } }), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /^(timer|raf)/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await p.addInitScript(clock, 60);
  await p.addInitScript(level => {
    try { localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_perf_level', 'high'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
    let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const F = window.__f = { nodraw: true, main: 0, shadow: 0, tris: 0, phase: 'main' }, pr = WebGL2RenderingContext.prototype;
    const count = { drawArrays: a => a[2], drawElements: a => a[1], drawArraysInstanced: a => a[2] * a[3], drawElementsInstanced: a => a[1] * a[4], drawRangeElements: a => a[3] };
    for (const m in count) { const f = pr[m]; pr[m] = function (...a) { F[F.phase]++; if (a[0] === 4) F.tris += count[m](a) / 3; if (!F.nodraw) return f.apply(this, a); }; }
  }, level);
  await p.goto(base + '/', { waitUntil: 'load', timeout: 200000 });
  await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.domElement.style.opacity === '1' && keloGroup, null, { timeout: 60000, polling: 250 });
  await p.waitForFunction(() => !realModelQueue.length && !realModelLoading, null, { timeout: 8000, polling: 250 }).catch(() => {});
  await p.evaluate(rooms => {
    decideNextAction = async () => {}; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: 1, plant: 1 });
    // (on the way nothing is drawn; at a spot everything is, as the game does it)
    window.__shoot = false;
    const draw = renderer.render.bind(renderer), off = () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); };
    renderer.render = (s, c) => (window.__shoot || s !== scene ? draw(s, c) : off());
    if (postComposer) { const pr = postComposer.render.bind(postComposer); postComposer.render = (...a) => { if (window.__shoot) pr(...a); else off(); }; }
    const sm = renderer.shadowMap, sr = sm.render; sm.render = function (...a) { __f.phase = 'shadow'; try { return sr.apply(this, a); } finally { __f.phase = 'main'; } };
    if (rooms.some(r => r === 'workshop' || r === 'north')) buildWorkshop3D();
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    const go = async (x, z) => { for (let i = 0; i < 80; i++) { if (Math.hypot(state.botPos.x - x, state.botPos.z - z) < 0.5) return; if (!state.targetPos || Math.hypot(state.targetPos.x - x, state.targetPos.z - z) > 0.01) state.targetPos = { x, z }; await wait(250); } };
    const settle = async () => { await wait(1500); for (let i = 0; i < 60 && camera.position.distanceTo(keloGroup.position) > 8; i++) await wait(250); await wait(1000); };
    // (he stands there and the game goes on until the probe has its numbers)
    const spot = async () => { await wait(3500); window.__at = 1; while (window.__at) await wait(50); };
    const trip = async stops => { const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); put(o.x, o.z); await settle(); await goIntoWorkshop({ title: 'Floor', stops }); };
    window.__legs = {
      house: async () => { put(HOUSE.x, HOUSE.z + HOUSE.d / 2 + 5); await settle(); await go(HOUSE.x, HOUSE.z + 1.5); for (const [x, z, y] of [[0, 1.2, Math.PI], [0, 1.2, 0], [2, 1.9, Math.PI / 2], [2, 1.9, -Math.PI / 2], [-1.2, -1, 0], [-1.2, -1, Math.PI]]) { put(HOUSE.x + x, HOUSE.z + z); keloGroup.rotation.y = y; await spot(); } await go(HOUSE.x, HOUSE.z + HOUSE.d / 2 + 5); },
      cafe: async () => { const P = TOWN_LOCATIONS.cafe; put(P.x, P.z + 0.5); await settle(); for (let i = 0; i < 40 && !indoorTrip.active; i++) { state.targetPos = { x: P.x, z: P.z }; state.currentLocKey = 'cafe'; if (Math.hypot(state.botPos.x - P.x, state.botPos.z - P.z) > 1.5) put(P.x, P.z); interiorEnsureVisit('cafe'); await wait(250); } await wait(4000); await spot(); await wait(4000); await spot(); state.targetPos = { x: P.x, z: P.z + 3 }; for (let i = 0; i < 80 && indoorTrip.active; i++) await wait(250); await wait(1500); },
      workshop: () => trip([0, 2, 5, 8].map(i => workshopMachinesOn(1)[i]).filter(Boolean).map(d => { const st = d.stand || d.local; return { stand: { x: st.x, z: st.z }, floor: 1, act: async () => { await spot(); return true; } }; })),
      north: () => trip(Object.keys(WORKSHOP_MACHINES).filter(k => WORKSHOP_MACHINES[k].building === 'north' && (WORKSHOP_MACHINES[k].floor || 1) === 1).slice(0, 4).map(key => ({ key, floor: 1, act: async () => { await spot(); return true; } }))) };
    const cal = ensureCalendar(); cal.epoch -= ((12.5 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    state.cameraMode = 'follow'; state.followCam = true; exploreFlyToKelo(); __clock.start();
  }, ROOMS);
  await p.waitForFunction(() => __clock.n > 90 && !exploreCam.fly, null, { timeout: 100000 });
  return { p, errors, srv, browser };
}
(async () => {
  const t0 = Date.now(), g = await start(process.env.SITE || '_site', LEVEL), p = g.p;
  for (const leg of ROOMS) {
    await p.evaluate(l => { window.__done = null; window.__at = 0; state.isBusy = true; __legs[l]().then(() => { __done = 'ok'; }, e => { __done = 'ERR ' + e.message; }); }, leg);
    await p.waitForFunction(() => __at || __done, null, { timeout: 60000, polling: 50 });
    await p.evaluate(() => { __clock.stop = true; }); await p.waitForTimeout(100);
    const key = leg, res = { views: 0, off: 0, drawsWith: 0, drawsWithout: 0, worst: 0, noise: 0, bad: [] };
    for (let i = 0; i < VIEWS; i++) {
      const r = await p.evaluate(([key, i, N, shots]) => {
        const R = (sight.rooms || sightRooms()).find(r => r.key === key); if (!R) return { err: 'no room ' + key + ' ' + (sight.rooms || []).map(r => r.key) };
        const b = R.box, u = k => { const v = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); };
        const top = Math.min(b.y1, keloGroup.position.y + 5), P = [b.x0 + 0.6 + u(1) * (b.x1 - b.x0 - 1.2), keloGroup.position.y + 0.8 + u(2) * (top - keloGroup.position.y - 1.6), b.z0 + 0.6 + u(3) * (b.z1 - b.z0 - 1.2)];
        const yaw = i / N * Math.PI * 2, dip = -0.5 + u(4) * 0.8, keep = { p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov };
        camera.position.set(...P); camera.fov = 56; camera.lookAt(P[0] + Math.sin(yaw) * Math.cos(dip), P[1] + Math.sin(dip), P[2] + Math.cos(yaw) * Math.cos(dip)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        __f.nodraw = false; window.__shoot = true;
        const c = document.createElement('canvas'), W = c.width = renderer.domElement.width, H = c.height = renderer.domElement.height, x = c.getContext('2d', { willReadFrequently: true });
        const shot = off => { window.KELO_SIGHT_OFF = off; chunkFrame(performance.now()); __f.main = 0; renderWorld(); x.drawImage(renderer.domElement, 0, 0); return { d: x.getImageData(0, 0, W, H).data, on: sight.on, n: __f.main, url: shots ? c.toDataURL('image/jpeg', 0.85) : null }; };
        shot(true); shot(false);
        const A = shot(false), B = shot(true), C = shot(false);
        const diff = (p, q) => { let n = 0, m = 0; for (let k = 0; k < p.d.length; k += 4) { const e = Math.max(Math.abs(p.d[k] - q.d[k]), Math.abs(p.d[k + 1] - q.d[k + 1]), Math.abs(p.d[k + 2] - q.d[k + 2])); if (e > 2) n++; if (e > m) m = e; } return [n, m]; };
        // where the first differing pixels are: what the line through each meets
        const where = []; { const R = new THREE.Raycaster(), all = []; scene.traverseVisible(o => { if (o.isMesh && o.geometry && o.layers.mask) all.push(o); }); let last = -99; for (let k = 0; k < A.d.length && where.length < 4; k += 4) { if (Math.abs(A.d[k] - B.d[k]) + Math.abs(A.d[k + 1] - B.d[k + 1]) + Math.abs(A.d[k + 2] - B.d[k + 2]) < 6 || k - last < 40) continue; last = k; const X = (k / 4) % W, Y = Math.floor(k / 4 / W); R.setFromCamera(new THREE.Vector2((X + 0.5) / W * 2 - 1, 1 - (Y + 0.5) / H * 2), camera); R.near = camera.near; const h = R.intersectObjects(all, false)[0]; where.push([X, Y, [...A.d.slice(k, k + 3)].join(','), [...B.d.slice(k, k + 3)].join(','), h ? [h.object.name || h.object.parent.name || h.object.geometry.type, h.point.toArray().map(v => +v.toFixed(2)).join(' ')] : null]); } }
        const why = A.on ? '' : JSON.stringify([R.ok(), keloGroup.position.toArray().map(v => +v.toFixed(1)), keep.p.toArray().map(v => +v.toFixed(1)), [...fcamFades].map(([o, f]) => [o.name || o.parent.name || o.geometry.type, +f.k.toFixed(2), +f.hold.toFixed(1), (fcamMeshes.get(o) || { box: [] }).box.map(v => +v.toFixed(1)).join(' ')])]);
        const out = { where, why, on: A.on, a: A.n, b: B.n, diff: diff(A, B), noise: diff(A, C), P: P.map(v => +v.toFixed(1)), yaw: Math.round(yaw * 57.3), urls: [A.url, B.url] };
        window.KELO_SIGHT_OFF = false; __f.nodraw = true; window.__shoot = false; camera.position.copy(keep.p); camera.quaternion.copy(keep.q); camera.fov = keep.f; camera.updateProjectionMatrix();
        return out;
      }, [key, i, VIEWS, Boolean(SHOTS)]);
      if (r.err) { console.log(leg, r.err); break; }
      res.views++; if (!r.on) { res.off++; res.why = r.why; } res.drawsWith += r.a; res.drawsWithout += r.b; res.worst = Math.max(res.worst, r.diff[0]); res.noise = Math.max(res.noise, r.noise[0]);
      if (r.diff[0] > r.noise[0]) { res.bad.push([i, r.P, r.yaw, r.diff, r.noise, r.where]); if (SHOTS && res.bad.length <= 3) { fs.mkdirSync(SHOTS, { recursive: true }); r.urls.forEach((u, k) => fs.writeFileSync(path.join(SHOTS, `${leg}-${i}-${k ? 'without' : 'with'}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); } }
    }
    console.log(leg.padEnd(9), LEVEL, `views ${res.views} (culling off in ${res.off}) draws ${(res.drawsWithout / res.views).toFixed(0)} -> ${(res.drawsWith / res.views).toFixed(0)} | views that differ ${res.bad.length}, most pixels ${res.worst}, noise ${res.noise}`, res.why || '', process.env.SAY ? '\n' + res.bad.map(b => JSON.stringify(b)).join('\n') : '', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    if (ROOMS.length > 1) { await p.evaluate(() => { __at = 0; __clock.stop = false; }); for (let k = 0; k < 6; k++) { await p.waitForFunction(() => __at || __done, null, { timeout: 60000, polling: 50 }); if (await p.evaluate(() => __done)) break; await p.evaluate(() => { __at = 0; }); } }
  }
  console.log('errors', g.errors.length, g.errors.slice(0, 2)); await g.browser.close(); g.srv.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
