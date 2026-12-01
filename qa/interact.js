// Interaction check: for each heavy machine, the real procedure (walk to it, door, climb in, drive, park,
// climb out, door) out to a point and back, sampled 4 times a second; then one dynamite blast.
// Reports: Kelo inside a machine's footprint while on foot, floating/sunk on foot, machine corners in another
// machine or a building, did not arrive (stuck), door opened/shut. SHOTS=1: enter/exit frames.
const KINDS = [['truck', 'A dump truck'], ['excavator', 'An excavator'], ['dozer', 'A crawler bulldozer with a six-way blade'], ['grader', 'A motor grader with a 14 ft moldboard']];
module.exports = async (page, h) => {
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  await h.ev(() => { trySetHour(11.5); state.isPracticing = true; const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st); });
  // (software rendering runs a few frames a second: the game's arrival timeouts are stretched x8, as in qa routes.js)
  await h.ev(() => { if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); } });
  const report = [];
  for (const [k, name] of KINDS) {
    if (only.length && !only.includes(k)) continue;
    await h.ev(([k, name]) => {
      state.riding = null; state.ridingMode = null; state.vehicles.splice(0); renderVehicles3D();
      ['A dump truck', 'An excavator'].filter(n => n !== name).slice(0, 1).forEach(n => { state.toolInventory.push(n); const o = registerVehicle(n); o.fuel = 50; });
      state.toolInventory.push(name); const v = registerVehicle(name); v.fuel = 80; renderVehicles3D();
      window.__v = v; window.__home = { x: v.x, z: v.z };
      state.botPos = { x: v.x - 3, z: v.z - 7 }; state.targetPos = { ...state.botPos };
      const T = window.__T = { n: 0, inside: 0, float: 0, hit: 0, ridingN: 0, lastChange: 0, wasRiding: null, maxFloat: 0 };
      window.__iv = setInterval(() => {
        T.n++;
        const now = performance.now();
        if (state.riding !== T.wasRiding) { T.wasRiding = state.riding; T.lastChange = now; }
        const settled = now - T.lastChange > 2500;
        if (!state.riding) {
          const p = state.botPos;
          if (drvOtherVehicles(null).some(b => drvInBox(b, p.x, p.z, -0.25))) T.inside++;
          const g = getIslandGroundHeight(p.x, p.z), dy = keloGroup.position.y - g;
          if (settled && !state.isWalking && Math.abs(dy) > 0.3) { T.float++; T.maxFloat = Math.max(T.maxFloat, +dy.toFixed(2)); T.floatAt = [+p.x.toFixed(1), +p.z.toFixed(1), +g.toFixed(2), +keloGroup.position.y.toFixed(2), state.microPose, typeof keloAnim !== 'undefined' ? keloAnim.mode : '']; }
        } else {
          T.ridingN++;
          const me = drvRiding();
          if (me) {
            const p = state.botPos, hd = state.botRotY, fx = Math.sin(hd), fz = Math.cos(hd), px = fz, pz = -fx;
            for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
              const x = p.x + fx * a * me.len * 0.45 + px * b * me.half * 0.9, z = p.z + fz * a * me.len * 0.45 + pz * b * me.half * 0.9;
              if (drvOtherVehicles(me).some(o => drvInBox(o, x, z, -0.3)) || worldObstacles.some(o => o.building && obstacleProbe(o, x, z).d < -0.2)) T.hit++;
            }
          }
        }
      }, 250);
    }, [k, name]);
    const go = async (to, label) => {
      const t0 = Date.now();
      const done = h.ev(([to, label]) => Promise.race([driveVehicle(window.__v, to, label).then(() => 'done'), new Promise(r => setTimeout(() => r('timeout'), 400000))]), [to, label]);
      if (process.env.SHOTS) {
        for (let i = 0; i < 200; i++) { await h.wait(700); const r = await h.ev(() => !!state.riding); if (r) break; }
        await h.ev(() => { const v = window.__v, b = boardingSpot(v), m = vehicleMeshes[v.id]; state.cameraMode = 'none'; const y = getAnalyticalGroundHeight(b.x, b.z); const a = v.rotY || 0; camera.position.set(b.x - Math.cos(a) * 5 + Math.sin(a) * -4, y + 4, b.z + Math.sin(a) * 5 + Math.cos(a) * -4); controls.target.set(m.position.x, y + 2.5, m.position.z); controls.update(); });
        await h.wait(500); await h.shot(`int-${k}-${label}-enter`);
      }
      const r = await done;
      const end = await h.ev(to => +Math.hypot(window.__v.x - to.x, window.__v.z - to.z).toFixed(2), to);
      return { r, end, secs: Math.round((Date.now() - t0) / 1000) };
    };
    const out = await go(await h.ev(() => window.__v.kind === 'truck' || window.__v.kind === 'excavator' ? { x: 46, z: 5.4 } : { x: 60, z: -150.5 }), 'out');
    if (process.env.SHOTS) { await h.ev(() => { const v = window.__v, b = boardingSpot(v); state.cameraMode = 'none'; const y = getAnalyticalGroundHeight(b.x, b.z); camera.position.set(b.x - 5, y + 4, b.z - 5); controls.target.set(b.x, y + 1.5, b.z); controls.update(); }); await h.wait(600); await h.shot(`int-${k}-exit`); }
    const back = await go(await h.ev(() => window.__home), 'back');
    const T = await h.ev(() => { clearInterval(window.__iv); return { ...window.__T, doors: boardLog.filter(e => /door|climbed/.test(e.what)).map(e => e.what), drv: drvLog.filter(e => !/route/.test(e.what)).map(e => e.what + (e.legs !== undefined ? `(legs ${e.legs} ${e.ms}ms exp ${e.exp})` : e.exp !== undefined ? `(exp ${e.exp})` : "")).slice(-14) }; });
    boardClear = await h.ev(() => { boardLog.length = 0; drvLog.length = 0; });
    const row = { kind: k, floatAt: T.floatAt, out, back, samples: T.n, onFootInsideFootprint: T.inside, floatingOnFoot: T.float, maxFloat: T.maxFloat, cornerHits: T.hit, doorEvents: T.doors, drv: T.drv };
    console.log('INTERACT', JSON.stringify(row));
    report.push(row);
  }
  console.log('SUMMARY', JSON.stringify(report.map(r => ({ kind: r.kind, ok: r.out.r === 'done' && r.back.r === 'done' && r.out.end < 3 && r.back.end < 3 && !r.onFootInsideFootprint && !r.floatingOnFoot && !r.cornerHits && r.doorEvents.includes('door open') && r.doorEvents.includes('door shut') }))));
};
let boardClear;
