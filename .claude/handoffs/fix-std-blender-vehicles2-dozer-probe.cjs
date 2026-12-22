// D6 live: the road job's clearing pass; track bottoms and blade edge against the drawn ground, every frame he works
const path = require('path'), fs = require('fs'); const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ root: process.env.ROOT, port: 8991, seed: 7 }); const P = g.page; P.setDefaultTimeout(0);
  const run = await P.evaluate(async () => {
    window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; inSnow = () => false;
    const R = n => Math.round(n * 1000) / 1000, sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 1800 && !keloIsFree(); i++) await sleep(100);
    doWhenFree = () => false; readyToOperate = () => true; let v = rwGearOwned('dozer'); if (!v) { state.toolInventory.push(RW_GEAR.dozer.ask); v = registerVehicle(RW_GEAR.dozer.ask); }
    for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await sleep(100); await sleep(4000); v.fuel = 100;
    const rt = rwPickRoute(state.botPos); const e = { id: newEditId('road'), type: 'road', pro: true, surface: 'works', stage: 'surveyed', prog: 1, x: rt.from.x, z: rt.from.z, toX: rt.to.x, toZ: rt.to.z, width: RW_LANE_UNITS, at: Date.now() }; state.worldEdits.push(e); rwRender(e);
    const q = openGroundNear({ x: e.x + (e.x - e.toX) * 0.4, z: e.z + (e.z - e.toZ) * 0.4 }, 5, { offLimits: true }); v.x = q.x; v.z = q.z; v.rotY = Math.atan2(-(e.toZ - e.z), e.toX - e.x); renderVehicles3D(); await sleep(800); const b = boardingSpot(v); state.botPos = { x: b.x, z: b.z }; state.targetPos = { ...state.botPos }; await sleep(1500);
    const M = vehicleMeshes[v.id], T = new THREE.Vector3(), gl = []; M.traverse(o => { if (o.userData && (o.userData.vehicleModel || o.userData.glb)) gl.push(o.name); });
    const names = []; M.traverse(o => { if (/track|shoe|blade/i.test(o.name) && names.length < 12) names.push(o.name); });
    const s = { n: 0, work: 0, edge: [], track: [], maxStep: 0 }; let L = null; const shots = {};
    const drawn = (x, z) => { const a = terrainMeshHeightAt(x, z); return typeof a === 'number' ? a : getIslandGroundHeight(x, z); };
    keloFrameHooks.push({ fn: () => { s.n++; const E = M.userData.bladeEdge; if (L) s.maxStep = Math.max(s.maxStep, Math.hypot(M.position.x - L.x, M.position.z - L.z)); L = { x: M.position.x, z: M.position.z };
      if (!(dozerWork && state.riding === v.id && M.userData.dz && M.userData.blade.rotation.z < -0.02)) return; s.work++; M.updateMatrixWorld(true);
      const es = [-0.8, 0, 0.8].map(f => { M.userData.blade.localToWorld(T.set(E.x, E.y, f * E.half)); return T.y - drawn(T.x, T.z); }); s.edge.push(es);
      const tz = 1.04 * 1.6; const ts = []; for (const x of [-1.48 * 1.6, 0, 1.48 * 1.6]) for (const z of [-tz, tz]) { M.localToWorld(T.set(x / M.scale.x, 0, z / M.scale.z)); ts.push(T.y - drawn(T.x, T.z)); } s.track.push(ts); 
      if (s.work === 25) { const c = camera.clone(), a = M.rotation.y; c.position.set(M.position.x + Math.sin(a) * 9 + Math.cos(a) * 5, M.position.y + 3.2, M.position.z + Math.cos(a) * 9 - Math.sin(a) * 5); c.lookAt(M.position.x + Math.cos(a) * 1.5, M.position.y + 0.8, M.position.z - Math.sin(a) * 1.5); c.updateMatrixWorld(true); renderer.render(scene, c); shots.dozer = renderer.domElement.toDataURL('image/png'); } } });
    const t = { id: 'p', title: 'Probe road', status: 'active', step: 3, data: { ...e, editId: e.id } }; state.isPracticing = true; const W = {}; let ok; const iv = setInterval(() => { if (dozerWork) Object.assign(W, { moved: dozerWork.moved, berms: dozerWork.berms }); }, 200);
    try { ok = await Promise.race([rwPass(t, 'dozer', 'cleared', 'x'), sleep(300000).then(() => 'TIMEOUT')]); } catch (er) { ok = er.stack.slice(0, 300); } state.isPracticing = false;
    const q3 = a => { const x = a.flat().sort((p, r) => p - r); return x.length ? { min: R(x[0]), med: R(x[x.length >> 1]), max: R(x[x.length - 1]) } : null; };
    return { r: { ok, frames: s.n, workFrames: s.work, edge: q3(s.edge), track: q3(s.track), maxStep: R(s.maxStep), W, stage: e.stage, prog: e.prog, road: [R(e.x), R(e.z), R(e.toX), R(e.toZ)], at: [R(v.x), R(v.z)], names, glb: Boolean(M.userData.glb || M.userData.vehicleGlb || gl.length), keys: Object.keys(M.userData).slice(0, 30) }, shots };
  });
  console.log(JSON.stringify(run.r)); for (const k in run.shots) fs.writeFileSync(path.join(__dirname, k + '.png'), Buffer.from(run.shots[k].split(',')[1], 'base64'));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
