// Frame cost indoors in Follow view, two builds side by side at the same spots: both games run on the probe's own clock and
// stand still while the other is measured. Per spot: draw calls (main and shadow pass), triangles, ms of a whole frame with the
// drawing (software GL, so it is mostly fill) and ms of the scripts alone (GL draws skipped). Medians, the two builds in turns.
// A=<_site of main> B=<_site of the branch> LEVEL=high|balanced|fast ROOMS=house,cafe,workshop,north node frameprobe.cjs
const { chromium } = require('playwright');
const path = require('path');
const { serve } = require('../../../scripts/perf-lib.cjs');
const LEVEL = process.env.LEVEL || 'high', ROOMS = (process.env.ROOMS || 'house,cafe,workshop,north').split(','), TIME = (process.env.TIME || '1').split(',').map(Number), N = +(process.env.FRAMES || 5), ROUNDS = +(process.env.ROUNDS || 3);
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
      house: async () => { put(HOUSE.x, HOUSE.z + HOUSE.d / 2 + 5); await settle(); await go(HOUSE.x, HOUSE.z + 1.5); await wait(1500); for (const [x, z, y] of [[0, 1.2, Math.PI], [0, 1.2, 0], [2, 1.9, Math.PI / 2], [2, 1.9, -Math.PI / 2], [-1.2, -1, 0], [-1.2, -1, Math.PI]]) { for (let i = 0; i < 12; i++) { put(HOUSE.x + x, HOUSE.z + z); keloGroup.rotation.y = y; await wait(100); } await spot(); } await go(HOUSE.x, HOUSE.z + HOUSE.d / 2 + 5); },
      cafe: async () => { const P = TOWN_LOCATIONS.cafe; put(P.x, P.z + 0.5); await settle(); for (let i = 0; i < 40 && !indoorTrip.active; i++) { state.targetPos = { x: P.x, z: P.z }; state.currentLocKey = 'cafe'; if (Math.hypot(state.botPos.x - P.x, state.botPos.z - P.z) > 1.5) put(P.x, P.z); interiorEnsureVisit('cafe'); await wait(250); } await wait(4000); await spot(); await wait(4000); await spot(); state.targetPos = { x: P.x, z: P.z + 3 }; for (let i = 0; i < 80 && indoorTrip.active; i++) await wait(250); await wait(1500); },
      workshop: () => trip([0, 2, 5, 8].map(i => workshopMachinesOn(1)[i]).filter(Boolean).map(d => { const st = d.stand || d.local; return { stand: { x: st.x, z: st.z }, floor: 1, act: async () => { await spot(); return true; } }; })),
      north: () => trip(Object.keys(WORKSHOP_MACHINES).filter(k => WORKSHOP_MACHINES[k].building === 'north' && (WORKSHOP_MACHINES[k].floor || 1) === 1).slice(0, 4).map(key => ({ key, floor: 1, act: async () => { await spot(); return true; } }))) };
    const cal = ensureCalendar(); cal.epoch -= ((12.5 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    state.cameraMode = 'follow'; state.followCam = true; exploreFlyToKelo(); __clock.start();
  }, ROOMS);
  await p.waitForFunction(() => __clock.n > 90 && !exploreCam.fly, null, { timeout: 100000 });
  return { p, errors, srv, browser };
}
// n frames of the whole game by hand; the last read waits for the drawing to be done
const frames = (g, n, nodraw) => g.p.evaluate(async ([n, nodraw, as]) => {
  if (as !== undefined && window.__as !== as) { window.__as = as; window.__shoot = true; for (let i = 0; i < 2; i++) __clock.step(); }
  const F = __f, gl = renderer.getContext(), px = new Uint8Array(4), ms = [], m = [], s = [], t = []; F.nodraw = nodraw; window.__shoot = true;
  for (let i = 0; i < n; i++) { F.main = F.shadow = F.tris = 0; const a = __clock.real(); __clock.step(); if (!nodraw) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(__clock.real() - a); m.push(F.main); s.push(F.shadow); t.push(F.tris); if (i % 4 === 3) { const c = new MessageChannel(); await new Promise(r => { c.port1.onmessage = r; c.port2.postMessage(0); }); } }
  F.nodraw = true; window.__shoot = false; return { ms, m, s, t };
}, [n, nodraw, g.as]);
const med = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; }, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
(async () => {
  const t0 = Date.now();
  const G = process.env.SAME ? await start(process.env.B, LEVEL).then(g => [g, { ...g, as: 1 }]) : await Promise.all([start(process.env.A, LEVEL), start(process.env.B, LEVEL)]), P = process.env.SAME ? [G[0]] : G; if (process.env.SAME) G[0].as = 0;
  // SAME=1 (B alone): one game, one seat, drawn in turns as main does (45 degrees wide, everything behind the walls too) and as it is
  if (process.env.SAME) await G[0].p.evaluate(() => { const f = fcamFovStep, set = (v, n) => { if (camera.fov !== v) { camera.fov = v; camera.near = n; camera.updateProjectionMatrix(); } }; let n0 = camera.near; window.__as = 1;
    fcamFovStep = dt => { if (!window.__as) { window.KELO_SIGHT_OFF = true; set(45, fcamView.near || n0); return; } if (window.KELO_SIGHT_OFF) { window.KELO_SIGHT_OFF = false; if (fcamView.inside) camera.fov = FCAM_FOV_IN; camera.updateProjectionMatrix(); } f(dt); }; });
  console.log(LEVEL, 'started', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); const all = [];
  for (const leg of ROOMS) {
    await Promise.all(P.map(g => g.p.evaluate(l => { window.__done = null; window.__at = 0; state.isBusy = true; __legs[l]().then(() => { __done = 'ok'; }, e => { __done = 'ERR ' + e.message; }); }, leg)));
    for (let k = 1; ; k++) {
      const st = await Promise.all(P.map(async g => { await g.p.waitForFunction(() => __at || __done, null, { timeout: 90000, polling: 50 }); return g.p.evaluate(() => { if (__at) __clock.stop = true; return __at ? 'at' : __done; }); }));
      if (st.some(x => x !== 'at')) { if (st.some(x => x !== 'ok')) console.log(leg, st); if (st.includes('at')) await Promise.all(G.map(g => g.p.evaluate(() => { __at = 0; __clock.stop = false; }))); break; }
      const R = G.map(() => ({ on: [], off: [], m: [], s: [], t: [] }));
      for (const Q of process.env.SAME ? G.map(g => [g]) : [G]) await Promise.all(Q.map(async g => { let last = -1; for (let i = 0; i < 6; i++) { const r = await frames(g, 3, !TIME.includes(k)); await g.p.waitForTimeout(150); const n = med(r.m); if (process.env.SAY) console.log('  warm', G.indexOf(g), i, n, r.ms.map(x => Math.round(x)).join(' '), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); if (i > 1 && n === last) break; last = n; } }));
      for (let r = 0; r < ROUNDS; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) { const a = await frames(G[i], N, !TIME.includes(k)), b = await frames(G[i], 24, true); R[i].on.push(...a.ms); R[i].off.push(...b.ms); R[i].m.push(...a.m); R[i].s.push(...a.s); R[i].t.push(...a.t); }
      const w = await Promise.all(G.map(g => g.p.evaluate(() => ({ at: [keloGroup.position.x, keloGroup.position.z].map(v => +v.toFixed(1)), d: +camera.position.distanceTo(keloHead.getWorldPosition(new THREE.Vector3())).toFixed(1), fov: Math.round(camera.fov), h: Math.round(keloGroup.rotation.y * 57.3), sight: typeof sight !== 'undefined' ? (sight.on ? sight.room.key + ' -' + sight.skipped : 'off') : '', look: Math.round(Math.atan2(keloGroup.position.x - camera.position.x, keloGroup.position.z - camera.position.z) * 57.3) }))));
      const v = R.map(r => ({ on: med(r.on), off: med(r.off), m: med(r.m), s: mean(r.s), t: mean(r.t) })); all.push({ leg, v });
      const c = (k, d = 0) => `${v[0][k].toFixed(d)} -> ${v[1][k].toFixed(d)} (${((v[1][k] / v[0][k] - 1) * 100).toFixed(1)}%)`;
      console.log(`${leg} ${k}: ${TIME.includes(k) ? `ms ${c('on', 1)}` : 'not timed'} | scripts ${c('off', 1)} | draws ${c('m')} shadow ${v.map(x => x.s.toFixed(0)).join(' -> ')} | ktris ${v.map(x => (x.t / 1000).toFixed(0)).join(' -> ')} |`, w.map(x => `${x.at} h${x.h} d${x.d} ${x.fov}deg look${x.look} ${x.sight}`).join(' / '));
      await Promise.all(G.map(g => g.p.evaluate(() => { __at = 0; __clock.stop = false; })));
    }
  }
  for (const leg of ROOMS) { const r = all.filter(a => a.leg === leg); if (!r.length) continue; const c = (k, d) => { const [a, b] = [0, 1].map(i => mean(r.filter((x, j) => k !== 'on' || TIME.includes(j + 1)).map(x => x.v[i][k]))); return `${a.toFixed(d)} -> ${b.toFixed(d)} (${((b / a - 1) * 100).toFixed(1)}%)`; }; console.log('MEAN', leg.padEnd(9), 'ms', c('on', 1), '| scripts', c('off', 1), '| draws', c('m', 0), '| shadow', c('s', 0)); }
  console.log('errors', G.map(g => g.errors.length + ' ' + g.errors.slice(0, 2)), ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  for (const g of P) { await g.browser.close(); g.srv.close(); }
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
