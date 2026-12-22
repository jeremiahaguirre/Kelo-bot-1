// Which object left out by js/roomsight.js changes the picture? One view: VIEW='[[x,y,z],yaw,dip]' SITE= ROOMS=workshop LEVEL= node sightwho.cjs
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
    const V = JSON.parse(process.env.VIEW), CROP = JSON.parse(process.env.CROP || '[0,0,1,1]');
    await p.evaluate(([P, yaw, dip, crop]) => {
      camera.position.set(...P); camera.fov = 56; camera.lookAt(P[0] + Math.sin(yaw) * Math.cos(dip), P[1] + Math.sin(dip), P[2] + Math.cos(yaw) * Math.cos(dip)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      __f.nodraw = false; window.__shoot = true;
      const el = renderer.domElement, c = document.createElement('canvas'), w = c.width = Math.round(el.width * crop[2]), h = c.height = Math.round(el.height * crop[3]), x = c.getContext('2d', { willReadFrequently: true });
      // hairlines in the crop: pixels darker, or lighter, than both the ones two away on either side
      window.__lines = () => { chunkFrame(performance.now()); renderWorld(); x.drawImage(el, -Math.round(el.width * crop[0]), -Math.round(el.height * crop[1])); const d = x.getImageData(0, 0, w, h).data, L = (X, Y) => { const k = (Y * w + X) * 4; return d[k] + d[k + 1] + d[k + 2]; }; let n = 0; for (let Y = 0; Y < h; Y++) for (let X = 2; X < w - 2; X++) { const q = L(X, Y), a = L(X - 2, Y), b = L(X + 2, Y), e = +(window.__least || 12); if (q < a - e && q < b - e || q > a + e && q > b + e) n++; } return n; };
      const grab = () => { chunkFrame(performance.now()); renderWorld(); x.drawImage(el, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const differ = (p, q) => { let n = 0; for (let k = 0; k < p.length; k += 4) if (Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2])) > 2) n++; return n; };
      window.KELO_SIGHT_OFF = true; grab(); grab(); const full = grab(); window.KELO_SIGHT_OFF = false; grab(); window.__r = ['as it is ' + differ(full, grab())];
      const box0 = sightBox, ball0 = sightBall; sightBox = () => true; __r.push('all chunks kept ' + differ(full, grab())); sightBox = box0; sightBall = () => true; __r.push('all objects kept ' + differ(full, grab())); sightBall = ball0;
      // which: the skipped ones let through one at a time
      sightBox = () => true; const FP = THREE.Frustum.prototype, f = FP.intersectsObject; const skipped = []; let let1 = null, list = true;
      FP.intersectsObject = function (o) { if (o === let1) return true; const was = sight.skipped, r = f.call(this, o); if (list && sight.skipped > was) skipped.push(o); return r; };
      grab(); list = false; const base = differ(full, grab()); __r.push('objects skipped ' + skipped.length + ', base ' + base);
      for (const o of skipped) { let1 = o; const n = differ(full, grab()); if (n !== base) { const s = (o.boundingSphere || o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld); let t = o, names = []; for (; t && t !== scene; t = t.parent) names.push(t.name || t.type); __r.push(n + ' with ' + names.join('<') + ' ball ' + s.center.toArray().map(v => v.toFixed(1)) + ' r ' + s.radius.toFixed(1) + ' ' + [].concat(o.material)[0].type + ' inst ' + Boolean(o.isInstancedMesh)); } }
      FP.intersectsObject = f; sightBox = box0; __r.push('openings live ' + sight.open.filter(o => o.live).map(o => o.axis + '@' + o.at.toFixed(1) + ' ' + o.r.map(v => v.toFixed(1)).join(',')).join(' | '));
    }, [V[0], V[1], V[2], CROP]);
    console.log((await p.evaluate(() => __r)).join('\n'));
    if (ROOMS.length > 1) { await p.evaluate(() => { __at = 0; __clock.stop = false; }); for (let k = 0; k < 6; k++) { await p.waitForFunction(() => __at || __done, null, { timeout: 60000, polling: 50 }); if (await p.evaluate(() => __done)) break; await p.evaluate(() => { __at = 0; }); } }
  }
  console.log('errors', g.errors.length, g.errors.slice(0, 2)); await g.browser.close(); g.srv.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
