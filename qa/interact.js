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
  // (his "notice a new place" walk starts on its own 20 s after load and holds isBusy: let it finish, and mark
  // the places seen, before driving, as a job would wait for him)
  await h.ev(() => { if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  const report = [];
  for (const [k, name] of KINDS) {
    if (only.length && !only.includes(k)) continue;
    await h.ev(([k, name]) => {
      state.riding = null; state.ridingMode = null; state.vehicles.splice(0); renderVehicles3D();
      ['A dump truck', 'An excavator'].filter(n => n !== name).slice(0, 1).forEach(n => { state.toolInventory.push(n); const o = registerVehicle(n); o.fuel = 50; });
      state.toolInventory.push(name); const v = registerVehicle(name); v.fuel = 80; renderVehicles3D();
      window.__v = v; window.__home = { x: v.x, z: v.z };
      state.isBusy = true; // (as the jobs that call driveVehicle do: his idle routines stay out of the test)
      state.botPos = { x: v.x - 3, z: v.z - 7 }; state.targetPos = { ...state.botPos };
      const T = window.__T = { n: 0, inside: 0, float: 0, hit: 0, ridingN: 0, lastChange: performance.now(), wasRiding: null, maxFloat: 0, game: 0, gameAt: 0 };
      if (!window.__gameHook) { window.__gameHook = 1; keloEveryFrame(() => { if (window.__T) window.__T.game += keloAnim.dt || 0; }); }
      window.__iv = setInterval(() => {
        T.n++;
        if (T.n % 16 === 1) (T.track = T.track || []).push([+window.__v.x.toFixed(1), +window.__v.z.toFixed(1), +state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), state.riding ? 'R' : 'w', state.targetPos && [+state.targetPos.x.toFixed(0), +state.targetPos.z.toFixed(0)], (state.moodTitle || '').slice(0, 30), !!state.isBusy]);
        const now = performance.now();
        if (state.riding !== T.wasRiding) { T.wasRiding = state.riding; T.lastChange = now; T.gameAt = T.game; }
        // (settled: 2.5 s of game time since he got in or out; the landing eases over game time, and a slow test
        // frame counts at most 0.1 s of it)
        const settled = now - T.lastChange > 2500 && T.game - T.gameAt > 2.5;
        if (!state.riding) {
          const p = state.botPos;
          // (a parked machine's body box, plus its bucket: the boom at rest is walked under, parkBody)
          if (worldObstacles.some(o => o.parkedMachine && obstacleProbe(o, p.x, p.z).d < -0.25)) { T.inside++; T.insideAt = [+p.x.toFixed(1), +p.z.toFixed(1)]; }
          const g = getIslandGroundHeight(p.x, p.z), dy = keloGroup.position.y - g;
          if (settled && !state.isWalking && Math.abs(dy) > 0.3) { T.float++; T.maxFloat = Math.max(T.maxFloat, +dy.toFixed(2)); T.floatAt = [+p.x.toFixed(1), +p.z.toFixed(1), +g.toFixed(2), +keloGroup.position.y.toFixed(2), state.microPose, typeof keloAnim !== 'undefined' ? keloAnim.mode : '', Math.round(now - T.lastChange), state.moodTitle]; }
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
    const out = await go(await h.ev(() => window.__v.kind === 'truck' ? { x: 46, z: 5.4 } : { x: 60, z: -150.5 }), 'out');
    if (process.env.SHOTS) { await h.ev(() => { const v = window.__v, b = boardingSpot(v); state.cameraMode = 'none'; const y = getAnalyticalGroundHeight(b.x, b.z), P = state.botPos; let ux = P.x - v.x, uz = P.z - v.z; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L;
        // (the camera on his side of the machine, turned round him until nothing stands between it and him)
        const eye = new THREE.Vector3(P.x, y + 1.6, P.z), rc = new THREE.Raycaster(), solid = []; scene.traverse(o => { if (o.isMesh && o.visible && !o.isInstancedMesh) { let k = o; while (k && k !== keloGroup) k = k.parent; if (!k && o.geometry && o.geometry.boundingSphere !== undefined) solid.push(o); } });
        let pick = null;
        for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, 2.8, -2.8]) { const c = Math.cos(da), s = Math.sin(da), dx = ux * c - uz * s, dz = ux * s + uz * c; const cam = new THREE.Vector3(P.x + dx * 7 - dz * 2, y + 3.2, P.z + dz * 7 + dx * 2); const dir = eye.clone().sub(cam), D = dir.length(); if (worldObstacles.some(o => !o.parkedMachine && obstacleProbe(o, cam.x, cam.z).d < 1.2)) continue; rc.set(cam, dir.normalize()); rc.far = D - 0.6; if (!rc.intersectObjects(solid, false).length) { pick = cam; break; } }
        window.__camClear = !!pick; pick = pick || new THREE.Vector3(P.x + ux * 7, y + 3.2, P.z + uz * 7);
        camera.position.copy(pick); controls.target.set(P.x - ux * 1.5, y + 1.6, P.z - uz * 1.5); controls.update(); }); await h.wait(600); await h.shot(`int-${k}-exit`); }
    const back = await go(await h.ev(() => window.__home), 'back');
    const T = await h.ev(() => { clearInterval(window.__iv); return { ...window.__T, doors: boardLog.filter(e => /door|climbed/.test(e.what)).map(e => e.what), drv: drvLog.filter(e => !/route/.test(e.what)).map(e => e.what + (e.legs !== undefined ? `(legs ${e.legs} ${e.ms}ms exp ${e.exp})` : e.exp !== undefined ? `(exp ${e.exp})` : "")).slice(-14) }; });
    boardClear = await h.ev(() => { boardLog.length = 0; drvLog.length = 0; });
    const row = { kind: k, floatAt: T.floatAt, out, back, samples: T.n, onFootInsideFootprint: T.inside, insideAt: T.insideAt, track: process.env.TRACK ? T.track : undefined, floatingOnFoot: T.float, maxFloat: T.maxFloat, cornerHits: T.hit, doorEvents: T.doors, drv: T.drv };
    console.log('INTERACT', JSON.stringify(row));
    report.push(row);
  }
  console.log('SUMMARY', JSON.stringify(report.map(r => ({ kind: r.kind, ok: r.out.r === 'done' && r.back.r === 'done' && r.out.end < 3 && r.back.end < 3 && !r.onFootInsideFootprint && !r.floatingOnFoot && !r.cornerHits && r.doorEvents.includes('door open') && r.doorEvents.includes('door shut') }))));
};
let boardClear;
