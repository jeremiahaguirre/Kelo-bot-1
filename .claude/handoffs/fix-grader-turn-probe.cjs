// BUG-74 live: the motor grader's two passes on fresh roads (rwPickRoute + others). Per frame steps, passes, headings
const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ root: process.env.ROOT, port: +process.env.PORT || 8961, seed: +process.env.SEED || 7 });
  const P = g.page; P.setDefaultTimeout(0);
  const run = await P.evaluate(async ({ RUNS, LEN, NEAR }) => {
    window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; inSnow = () => false;
    const R = n => Math.round(n * 1000) / 1000, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    for (let i = 0; i < 1800 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    doWhenFree = () => false; readyToOperate = () => true;
    const n0 = RW_GEAR.grader.ask; let v = rwGearOwned('grader'); if (!v) { state.toolInventory.push(n0); v = registerVehicle(n0); }
    for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 3000)); v.fuel = 100;
    const M = vehicleMeshes[v.id], d0 = drvSize(v, M), tyres = [];
    const inv = M.matrixWorld.clone().invert(); M.traverse(o => { if (/tandem|wheel|axle/i.test(o.name) && tyres.length < 14) { const p = o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); tyres.push([o.name, R(p.x * M.scale.x), R(p.z * M.scale.z)]); } });
    const notes = []; const dn = drvNote; drvNote = (w, e) => { notes.push([R(state.botPos.x), R(state.botPos.z), w, e && JSON.stringify(e).slice(0, 80)]); return dn(w, e); };
    const ats = []; const base = driveVehicle; driveVehicle = async (vv, t, l, o) => { const r = await base(vv, t, l, o); ats.push({ l: l.slice(0, 44), r, at: [R(vv.x), R(vv.z), R(wrap(vv.rotY))], want: [R(t.x), R(t.z)] }); return r; };
    const PICK = [state.botPos.x, state.botPos.z];
    const out = [{ dim: { len: R(d0.len), half: R(d0.half), cx: R(d0.cx), turnR: R(d0.turnR), scale: M.scale.x }, tyres, home: [R(v.x), R(v.z)] }];
    for (let n = 0; n < RUNS; n++) {
      const rt = rwPickRoute({ x: PICK[0] + n * 40, z: PICK[1] + n * 20 }); if (!rt) { out.push('no route'); break; }
      const e = { id: newEditId('road'), type: 'road', pro: true, surface: 'works', stage: 'cleared', prog: 1, x: rt.from.x, z: rt.from.z, toX: rt.to.x, toZ: rt.to.z, width: RW_LANE_UNITS, at: Date.now() };
      state.worldEdits.push(e); rwRender(e);
      const t = { id: 'probe' + n, title: 'Probe road', status: 'active', step: 3, data: { x: e.x, z: e.z, toX: e.toX, toZ: e.toZ, width: e.width, editId: e.id } };
      if (NEAR && !state.riding) { // (set down on open ground near the road's start, to save the long drive over: only the passes are under test)
        const q = openGroundNear({ x: e.x + (e.x - e.toX) * 0.7, z: e.z + (e.z - e.toZ) * 0.7 }, 8, { offLimits: true }) || { x: e.x, z: e.z }; v.x = q.x; v.z = q.z; v.rotY = NEAR === 2 ? Math.PI / 2 : 0; renderVehicles3D(); await new Promise(r => setTimeout(r, 800));
        const b = boardingSpot(v); state.botPos = { x: b.x, z: b.z }; state.targetPos = { ...state.botPos }; await new Promise(r => setTimeout(r, 1500)); }
      notes.length = ats.length = 0; const len = Math.hypot(e.toX - e.x, e.toZ - e.z), rh = Math.atan2(-(e.toZ - e.z), e.toX - e.x);
      let L = null, mv = 0, mvAt, mt = 0, mk = 0, mkAt, frames = 0, town = 0; const t0 = performance.now(), work = {};
      const fh = { fn: () => { frames++; const m = vehicleMeshes[v.id], k = keloGroup.position; if (!m) return; const G = m.userData.grd;
        if (state.riding && inTownNoVehicles(m.position.x, m.position.z)) town++;
        if (G && G.mode !== 'carry' && L) { const w = work[G.mode] = work[G.mode] || { u: 0, off: 0, yaw: 0, rev: 0 }; const dx = m.position.x - L.x, dz = m.position.z - L.z, a = m.rotation.y, fw = dx * Math.cos(a) - dz * Math.sin(a);
          w.u += Math.hypot(dx, dz); if (fw < -0.02) w.rev++; const o = Math.abs(((m.position.x - e.x) * (e.toZ - e.z) - (m.position.z - e.z) * (e.toX - e.x)) / len); w.off = Math.max(w.off, o); w.yaw = Math.max(w.yaw, Math.min(Math.abs(wrap(a - rh)), Math.abs(wrap(a - rh + Math.PI)))); }
        if (L) { const d = Math.hypot(m.position.x - L.x, m.position.z - L.z); if (d > mv) { mv = d; mvAt = [R(m.position.x), R(m.position.z), state.moodTitle, R(performance.now() - L.t)]; } mt = Math.max(mt, Math.abs(wrap(m.rotation.y - L.r)));
          const kd = Math.hypot(k.x - L.kx, k.z - L.kz); if (kd > mk) { mk = kd; mkAt = [R(k.x), R(k.z), state.moodTitle, R(performance.now() - L.t)]; } }
        L = { x: m.position.x, z: m.position.z, r: m.rotation.y, kx: k.x, kz: k.z, t: performance.now() }; } };
      keloFrameHooks.push(fh); state.isPracticing = true;
      let ok; const to = new Promise(r => setTimeout(() => r('TIMEOUT'), LEN * 1000)); try { ok = await Promise.race([gradeRoadPasses(t, 'graded', 'probe'), to]); } catch (er) { ok = 'ERR ' + er.stack.slice(0, 300); }
      state.isPracticing = false; keloFrameHooks.splice(keloFrameHooks.indexOf(fh), 1);
      Object.values(work).forEach(w => { for (const k in w) w[k] = R(w[k]); });
      out.push({ n, ok, s: R((performance.now() - t0) / 1000), frames, road: [R(e.x), R(e.z), R(e.toX), R(e.toZ), R(len)], done: e.grade && e.grade.done, cur: e.grade && e.grade.cur, work, drives: ats.slice(), maxStep: R(mv), mvAt, maxTurn: R(mt), keloMaxStep: R(mk), mkAt, town, say: state.speechBubble, fuel: R(v.fuel), notes: notes.slice(-12) });
      if (ok === 'TIMEOUT') break;
      e.stage = 'done';
    }
    return out;
  }, { RUNS: +process.env.RUNS || 1, LEN: +process.env.LEN || 400, NEAR: +process.env.NEAR || 0 });
  run.forEach(r => console.log(JSON.stringify(r)));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
