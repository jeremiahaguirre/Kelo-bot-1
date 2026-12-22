// Two builds of the game against each other round the forklift: both run whole in one browser, blocks of frames taken turn about,
// and the one not being measured stands still altogether (its frames, timers and clock are held), so the computer's own ups and
// downs hit both alike and the models are compared with the code. Three views (hangar, the yard's road, the north building),
// standing still and with the forklift at work (a delivery to north floor 2, then pallets moved, over and over).
//   node scripts/perf-forklift-ab.cjs <siteA> <siteB> [high|fast]     env ROUNDS BLOCK SETTLE MODES VIEWS WHERE=1 (what the draws belong to)    (GL draws counted, not drawn: JS ms)
const path = require('path'), { chromium } = require('playwright'), { serve, boot } = require('./perf-lib.cjs');
const [A, B, LEVEL = 'high'] = process.argv.slice(2), ROUNDS = +(process.env.ROUNDS || 10), BLOCK = +(process.env.BLOCK || 40), SETTLE = +(process.env.SETTLE || 9000);
function hold() {
  const W = window, H = W.__h = { on: false, q: [], off: 0, at: 0 }, pn = performance.now.bind(performance), dn = Date.now;
  performance.now = () => (H.on ? H.at : pn() - H.off); Date.now = () => Math.round(dn() - (H.on ? H.off + pn() - H.off - H.at : H.off));
  const raf = W.requestAnimationFrame.bind(W); W.requestAnimationFrame = cb => raf(() => (H.on ? H.q.push(() => raf(() => cb(performance.now()))) : cb(performance.now())));
  for (const k of ['setTimeout', 'setInterval']) { const f = W[k].bind(W); W[k] = (cb, ms, ...a) => f(() => { if (!H.on) cb(...a); else if (k === 'setTimeout') H.q.push(() => cb(...a)); }, ms); }
  W.__freeze = on => { if (on === H.on) return; if (on) { H.at = pn() - H.off; H.on = true; } else { H.off = pn() - H.at; H.on = false; const q = H.q; H.q = []; q.forEach(f => f()); } };
}
async function setUp() {
  decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; inSnow = () => false;
  const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
  const wait = window.__wait = ms => new Promise(q => setTimeout(q, ms));
  if (!wsGroup) buildWorkshop3D();
  for (let i = 0; i < 80 && !keloIsFree(); i++) await wait(100);
  if (!keloIsFree()) { state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false; await wait(300); }
  if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); }
  const v = theForklift(); v.charge = 95; (state.knowHow = state.knowHow || {}).forklift = { at: Date.now(), from: 'probe', how: '' }; renderVehicles3D(); await wait(1500);
  const b = boardingSpot(v); state.botPos = { x: b.x, z: b.z }; state.targetPos = { x: b.x, z: b.z }; keloGroup.position.x = b.x; keloGroup.position.z = b.z;
  // (the lens pinned where it is put: the explore camera glides, and stops at walls somewhere else every time)
  const N = NORTH_BUILDING, H = WORKSHOP_HANGAR, bay = workshopHangarBays('parking')[0], R = WORKSHOP_LAND.road, y = WORKSHOP_PAD_Y;
  window.__views = { hangar: [[bay.x + 9, y + 4, bay.z - 7], [bay.x, y + 1, bay.z]], road: [[H.x + 12, y + 7, R.minZ - 7], [H.x, y, (R.minZ + R.maxZ) / 2]], north: [[N.x + N.w / 2 - 2, y + 3.6, N.z + N.d / 2 - 2], [N.x, y + 1, N.z]] };
  const orig = window.exploreCameraUpdate;
  window.exploreCameraUpdate = function (...a) { const h = window.__hold; if (!h) return orig.apply(this, a); state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now(); const r = orig.apply(this, a); camera.position.set(...h[0]); camera.lookAt(...h[1]); camera.updateMatrixWorld(true); return r; };
  let draws = 0, tris = 0, row = null; window.__draw = t => { draws++; tris += t; };
  const an = animateDiorama; animateDiorama = function (...a) { const d = draws, t = tris, s = performance.now(); try { return an.apply(this, a); } finally { if (row) row.push([performance.now() - s, draws - d, tris - t]); } };
  window.__draws = async () => { const r = []; row = r; while (r.length < 9) await wait(10); row = null; return r.map(q => q[1]).sort((a, b) => a - b)[4]; };
  window.__block = async n => { const r = []; __freeze(false); for (let i = 0; i < 3; i++) await new Promise(q => requestAnimationFrame(q)); row = r; while (r.length < n) await wait(4); row = null; __freeze(true); return { r: r.slice(0, n), busy: Boolean(workshopTrip.active || state.riding), mood: state.moodTitle, cam: camera.position.toArray().map(q => +q.toFixed(1)).join(',') }; };
  const name = o => { const l = []; for (let q = o; q && q !== scene; q = q.parent) if (q.name) l.unshift(q.name); return l.slice(0, 2).join('>') || o.type + ':' + (o.material && (o.material.name || o.material.type)); };
  window.__where = async () => { const c = {}, f = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, g, m, o, ...r) { const k = name(o); c[k] = (c[k] || 0) + 1; return f.call(this, cam, sc, g, m, o, ...r); }; await __block(1); renderer.renderBufferDirect = f; for (const k in c) c[k] = Math.round(c[k] / 4); return c; };
  window.__jobs = async () => { window.__going = true; window.__done = []; while (window.__going) for (const f of [() => forkliftSupplyDelivery('E3', 'machine parts', null), () => forkliftMovePallet()]) { if (!window.__going) break; for (let i = 0; i < 200 && !keloIsFree(); i++) await wait(50); theForklift().charge = 95; window.__done.push(String(await f())); await wait(200); } };
}
(async () => {
  const browser = await chromium.launch(), G = [],
  T0 = Date.now(), at = s => console.error(((Date.now() - T0) / 1000).toFixed(0) + 's', s);
  G.push(...await Promise.all([A, B].map(async s => { const srv = await serve(path.resolve(s)); return { srv, ...(await boot(srv, { browser, init: hold, level: LEVEL, nodraw: true, seed: 7, settle: 500 })) }; }))); at('loaded');
  const both = f => Promise.all(G.map(f)); await both(g => g.page.evaluate(setUp)); at('set up');
  const med = l => { const v = l.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, pc = (l, q) => l.slice().sort((a, b) => a - b)[Math.floor(l.length * q)], f1 = x => +x.toFixed(2);
  for (const mode of (process.env.MODES || 'still,trip').split(',')) {
    if (mode === 'trip') await both(g => g.page.evaluate(() => { window.__jobs(); }));
    for (const view of (process.env.VIEWS || 'hangar,road,north').split(',')) {
      await both(g => g.page.evaluate(v => { __freeze(false); window.__hold = window.__views[v]; }, view)); await G[0].page.waitForTimeout(mode === 'trip' ? SETTLE : SETTLE / 2);
      // (js/picturebatch.js joins what stands still a chunk at a time, seconds apart: standing still it is measured once the draws of both have stopped moving)
      for (let i = 0, was = null; mode === 'still' && i < 12; i++) { await G[0].page.waitForTimeout(7000); const d = await both(g => g.page.evaluate(() => __draws())); if (was && was.length > 1 && [was[0], was[1]].every(w => w.every((q, k) => Math.abs(q - d[k]) <= 0.02 * q))) break; was = [d, ...(was || [])].slice(0, 2); }
      await both(g => g.page.evaluate(() => __freeze(true)));
      const R = [[], []], M = [[], []], busy = [0, 0], cams = new Set();
      for (let i = 0; i < ROUNDS; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) { const o = await G[k].page.evaluate(n => __block(n), BLOCK); R[k].push(...o.r); M[k].push(med(o.r.map(q => q[0]))); busy[k] += o.busy ? 1 : 0; cams.add(o.cam); }
      if (process.env.WHERE) { const w = await both(g => g.page.evaluate(() => __where())), keys = [...new Set(w.flatMap(Object.keys))].map(k => [k, w[0][k] || 0, w[1][k] || 0]).filter(q => q[1] !== q[2]).sort((a, b) => Math.abs(b[2] - b[1]) - Math.abs(a[2] - a[1])).slice(0, 14); keys.forEach(q => console.log('   ', q.join('  '))); }
      const c = i => R.map(r => med(r.map(q => q[i])));
      console.log(LEVEL, mode, view, 'ms', c(0).map(f1).join(' / '), `(${f1((med(M[0].map((a, i) => M[1][i] / a)) - 1) * 100)}%)`, 'p95', R.map(r => f1(pc(r.map(q => q[0]), 0.95))).join(' / '), 'max', R.map(r => f1(Math.max(...r.map(q => q[0])))).join(' / '), 'draws', c(1).join(' / '), 'ktris', c(2).map(t => Math.round(t / 1000)).join(' / '), [...cams].slice(0, 2).join(' ; '), mode === 'trip' ? 'at work in ' + busy.join(' / ') + ' of ' + ROUNDS : '');
    }
  }
  console.log('jobs', JSON.stringify(await both(g => g.page.evaluate(() => { window.__going = false; return window.__done; }))), 'page errors', G.map(g => g.errors.length).join(' / '), G.flatMap(g => g.errors).slice(0, 2).join(' | '));
  await browser.close(); G.forEach(g => g.srv.close());
})().catch(e => { console.error(e); process.exit(1); });
