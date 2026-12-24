// What the vehicles of Los Angeles cost where he sees them: built sites taken in turns, drawn and waited for; the vehicles alone (all else hidden for the
// moment, so the noise is small), given as a share of the whole picture there.
//   NODE_PATH=$(npm root -g) [ROUNDS=8] [SHOTS=dir] node scripts/la-vehicles-cost.cjs high|fast <site> <site> ...     (nothing else running)
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), fs = require('fs'); const [LEVEL, ...SITES] = process.argv.slice(2);
const setUp = async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; isBrainPaused = true; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
  noticeNewPlaces = async () => {}; if (typeof practiseSkill === 'function') practiseSkill = async () => false;   // (an errand at home keeps him from going)
  const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
  let ok = false; for (let i = 0; i < 720 && !ok; i++) { ok = laTripTeleport(); if (!ok) await wait(250); } await wait(9000);
  const all = [], P = {}, at = o => o.getWorldPosition(new THREE.Vector3()); scene.updateMatrixWorld(true);
  laWorld.group.traverse(o => { const f = o.userData.blenderModel; if (f && /^(sedan|pickup|city-bus|food-truck|car-carrier|ebike|escooter|parked-sedan)\.glb$/.test(f) && !all.some(a => { let q = o; while ((q = q.parent)) if (q === a.o) return true; return false; })) all.push({ f, o }); });
  const rows = new Set(all.filter(a => a.o.isInstancedMesh).map(a => a.o.parent)); rows.forEach(g => g.children.forEach(c => { if (c.isInstancedMesh && c.userData.laKeep && !all.some(a => a.o === c)) all.push({ f: 'wheels', o: c }); }));
  const first = f => { const a = all.find(q => q.f === f); if (!a) return null; if (!a.o.isInstancedMesh) return at(a.o); const m = new THREE.Matrix4(), v = new THREE.Vector3(); a.o.getMatrixAt(a.o.count >> 1, m); return v.setFromMatrixPosition(m).applyMatrix4(a.o.matrixWorld); };
  Object.assign(P, { bus: first('city-bus.glb'), trucks: first('food-truck.glb'), dealer: first('ebike.glb'), carrier: first('car-carrier.glb'), lot: first('parked-sedan.glb') }); window.__P = P; window.__all = all;
  const n = {}; all.forEach(a => { n[a.f] = (n[a.f] || 0) + (a.o.isInstancedMesh ? a.o.count : 1); }); return { ok, n };
};
const view = async name => {
  const p = __P[name]; if (!p) return null; const wait = ms => new Promise(r => setTimeout(r, ms)); window.__V = [[p.x + 11, p.y + 6, p.z + 13], [p.x, p.y + 1.5, p.z]];
  if (!window.__was) { window.__was = window.exploreCameraUpdate; window.exploreCameraUpdate = function (...a) { state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now(); const r = __was.apply(this, a); camera.position.set(...__V[0]); controls.target.set(...__V[1]); camera.lookAt(...__V[1]); camera.updateMatrixWorld(true); return r; }; window.__an = animateDiorama; }
  animateDiorama = __an; window.__nodraw = true; if (window.__raf) { window.__raf = false; requestAnimationFrame(animateDiorama); } await wait(5000);
  animateDiorama = () => {}; window.__raf = true; await wait(100); window.__nodraw = false; const gl = renderer.getContext(), px = new Uint8Array(4); window.__one = () => { const t = performance.now(); renderWorld(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  for (let i = 0; i < 2; i++) __one(); const w = [__one(), __one(), __one()].sort((a, b) => a - b)[1]; const url = (renderWorld(), renderer.domElement.toDataURL('image/jpeg', .9));
  const roots = new Set(__all.map(a => a.o)), keep = new Set(), hid = []; roots.forEach(o => { for (let q = o; q; q = q.parent) keep.add(q); });
  const go = o => { if (roots.has(o)) return; o.children.forEach(c => { if (keep.has(c)) return go(c); let light = false; c.traverse(x => { if (x.isLight) light = true; }); if (light) c.traverse(x => { if (x.isMesh && x.visible) { x.visible = false; hid.push(x); } }); else if (c.visible) { c.visible = false; hid.push(c); } }); }; go(scene);
  window.__put = () => hid.forEach(o => { o.visible = true; }); window.__off = v => __all.forEach(a => { if (v) { a.was = a.o.visible; a.o.visible = false; } else a.o.visible = a.was; });
  let d = 0, tr = 0; window.__draw = t => { d++; tr += t; }; __one(); window.__draw = null; return { whole: w, d, tr: Math.round(tr), url };
};
(async () => {
  const P = await Promise.all(SITES.map(async s => { const srv = await serve(path.resolve(s)), b = await boot(srv, { level: LEVEL, nodraw: true, settle: 500, seed: 7, width: 960, height: 540 }); return { s, srv, ...b }; }));
  console.log(JSON.stringify(await Promise.all(P.map(p => p.page.evaluate(setUp))))); const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  for (const name of (process.env.VIEWS || 'bus,trucks,dealer,carrier,lot').split(',')) {
    const r = await Promise.all(P.map(p => p.page.evaluate(view, name))); if (r.some(q => !q)) { console.log(name, 'not there'); continue; } const T = P.map(() => [[], []]);
    for (let k = 0; k < Number(process.env.ROUNDS || 8); k++) for (let i = 0; i < P.length; i++) { const j = (i + k) % P.length, o = await P[j].page.evaluate(() => { const a = [__one(), __one(), __one()]; __off(true); const b = [__one(), __one()]; __off(false); return [a, b]; }); T[j][0].push(...o[0]); T[j][1].push(...o[1]); }
    const c = T.map(t => med(t[0]) - med(t[1])); console.log(LEVEL, name.padEnd(8), P.map((p, i) => `vehicles ${c[i].toFixed(1)} ms (${((c[i] - c[0]) / r[0].whole * 100).toFixed(1)} % of the picture's ${r[i].whole.toFixed(0)}), ${r[i].d} draws, ${(r[i].tr / 1000).toFixed(0)}k`).join(' | '));
    if (process.env.SHOTS) r.forEach((q, i) => { fs.mkdirSync(process.env.SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.SHOTS, `${name}-${i}.jpg`), Buffer.from(q.url.split(',')[1], 'base64')); }); await Promise.all(P.map(p => p.page.evaluate(() => __put())));
  }
  for (const p of P) { console.log(path.resolve(p.s), 'page errors', p.errors.length, p.errors.slice(0, 2).join(' | ')); await p.browser.close(); p.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
