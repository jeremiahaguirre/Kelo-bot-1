// What the vehicles cost where he sees them: whole pictures of the running game (drawn, waited for) in built sites taken in turns,
// with his vehicles parked in their own places: the yard, the heavy yard, the quarry, the boathouse, the balloon's meadow.
//   NODE_PATH=$(npm root -g) [VIEWS=yard,heavy,...] [ROUNDS=5] [SHOTS=dir] node scripts/vehicle-views-cost.cjs high|fast <site> <site> ...     (nothing else running)
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), fs = require('fs'); const [LEVEL, ...SITES] = process.argv.slice(2);
const HIS = process.env.HIS ? process.env.HIS.split(',') : ['A pickup truck', 'An asphalt paver', 'A dump truck', 'A motor grader', 'A bulldozer', 'A canoe', 'A kayak', 'A hot air balloon', 'A mobile jaw crusher', 'A mobile screening plant'];
const setUp = async names => {
  decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; isBrainPaused = true; const wait = ms => new Promise(r => setTimeout(r, ms));
  const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
  const got = []; for (const n of names) { state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n); if (v) got.push([n, v.id]); } renderVehicles3D(); await wait(6000);
  for (let i = 0; i < 100 && vglbPending.length; i++) await wait(200); await wait(9000);   // (and the joins made)
  const at = re => { const g = got.find(q => re.test(q[0])), m = g && vehicleMeshes[g[1]]; return m ? [m.position.x, m.position.y, m.position.z] : null; }, c = b => [(b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2];
  const P = { yard: at(/pickup/), heavy: at(/paver|compactor/), quarry: at(/crusher/) || c(SITE.quarry), boathouse: at(/canoe/), balloon: at(/balloon/) }; window.__P = P;
  return { got: got.map(([n, id]) => n + (vehicleMeshes[id] ? ':' + (() => { let f = ''; vehicleMeshes[id].traverse(o => { if (o.userData.glbModel) f = o.userData.glbModel; }); return f; })() + '@' + vehicleMeshes[id].position.toArray().map(Math.round) : '')), P };
};
const view = async name => { // the lens at a person's distance, the loop runs until all is there; then the game stands still
  const p = __P[name]; if (!p) return null; const wait = ms => new Promise(r => setTimeout(r, ms)), y = terrainMeshHeightAt(p[0], p[2]);
  window.__holdV = [[p[0] + 13, Math.max(y, p[1]) + 7, p[2] + 15], [p[0], Math.max(y, p[1]) + (name === 'balloon' ? 6 : 1.5), p[2]]];
  if (!window.__was) { window.__was = window.exploreCameraUpdate; window.exploreCameraUpdate = function (...a) { state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now(); const r = __was.apply(this, a); camera.position.set(...__holdV[0]); controls.target.set(...__holdV[1]); camera.lookAt(...__holdV[1]); camera.updateMatrixWorld(true); return r; }; window.__an = animateDiorama; }
  animateDiorama = __an; window.__nodraw = true; if (window.__raf) { window.__raf = false; requestAnimationFrame(animateDiorama); }
  // (the world joins its still shapes for some seconds after the lens has come: measured when the draws have stayed the same for 8 s)
  let n = 0, least = 1e9, same = 0; window.__draw = () => { n++; }; const rw = renderWorld; let last = 0; renderWorld = function () { n = 0; rw(); last = n; }; for (let i = 0; i < 60 && same < 8; i++) { await wait(1000); if (last < least - 3) { least = last; same = 0; } else same++; } renderWorld = rw; window.__draw = null;
  animateDiorama = () => {}; window.__raf = true; await wait(100); window.__nodraw = false; const gl = renderer.getContext(), px = new Uint8Array(4); window.__one = () => { const t = performance.now(); renderWorld(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  for (let i = 0; i < 3; i++) __one(); let d = 0, tr = 0; window.__draw = t => { d++; tr += t; }; __one(); window.__draw = null; return { draws: d, tris: Math.round(tr) };
};
(async () => {
  const P = await Promise.all(SITES.map(async s => { const srv = await serve(path.resolve(s)), b = await boot(srv, { level: LEVEL, nodraw: true, settle: 500, seed: 7, width: 960, height: 540 }); return { s, srv, ...b }; }));
  const info = await Promise.all(P.map(p => p.page.evaluate(setUp, HIS))); if (process.env.INFO) info.forEach(i => console.log(JSON.stringify(i)));
  for (const name of (process.env.VIEWS || 'yard,heavy,quarry,boathouse,balloon').split(',')) {
    const r = await Promise.all(P.map(p => p.page.evaluate(view, name))); if (r.some(q => !q)) { console.log(name, 'not there'); continue; } const T = P.map(() => []);
    for (let k = 0; k < Number(process.env.ROUNDS || 5); k++) for (let i = 0; i < P.length; i++) { const j = (i + k) % P.length; T[j].push(...await P[j].page.evaluate(() => { const o = []; for (let q = 0; q < 3; q++) o.push(__one()); return o.slice(1); })); }
    const med = a => a.sort((x, y) => x - y)[a.length >> 1], m = T.map(med);
    console.log(LEVEL, name.padEnd(9), P.map((p, i) => `${path.basename(path.dirname(path.resolve(p.s)))}: ${m[i].toFixed(1)} ms (${((m[i] / m[0] - 1) * 100).toFixed(1)} %), ${r[i].draws} draws, ${r[i].tris} tri`).join(' | '));
    if (process.env.SHOTS) for (const [i, p] of P.entries()) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); const u = await p.page.evaluate(() => { renderWorld(); return renderer.domElement.toDataURL('image/jpeg', .9); }); fs.writeFileSync(path.join(process.env.SHOTS, `${name}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
  }
  for (const p of P) { if (p.errors.length) console.log(p.s, 'page errors', p.errors.slice(0, 3)); await p.browser.close(); p.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
