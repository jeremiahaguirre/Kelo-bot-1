// Grader pilot check: a real road grading step, watched through his eyes and from outside
const fs = require('fs');
module.exports = async (page, h) => {
  const PH = process.env.PHASE || 'all';
  if (process.env.ROUTE) await h.ev(r => { window.__ROUTE = JSON.parse(r); }, process.env.ROUTE);
  const info = await h.ev(() => {
    state.isPracticing = true;
    if (typeof trySetHour === 'function') trySetHour(12.5);
    const name = 'A motor grader with a 14 ft moldboard';
    state.toolInventory.push(name);
    const v = registerVehicle(name); v.fuel = 100;
    state.knowHow = Object.assign(state.knowHow || {}, { 'rw-grader': { at: 1 } });
    // a route over uneven ground: the most up-and-down straight line that passes the road rules
    let best = null;
    for (let k = 0; k < 40; k++) {
      const r = rwPickRoute(null); if (!r) continue;
      const x = r.from.x, z = r.from.z, tx = r.to.x, tz = r.to.z, L = Math.hypot(tx - x, tz - z);
      if (Math.hypot(x - 25, z) > 70) continue;
      let lo = 1e9, hi = -1e9;
      for (let s = 0; s <= L; s += 2) { const y = getAnalyticalGroundHeight(x + (tx - x) * s / L, z + (tz - z) * s / L); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const lin = Math.abs(getAnalyticalGroundHeight(x, z) - getAnalyticalGroundHeight(tx, tz));
      const score = hi - lo - lin * 0.7;
      if (!best || score > best.score) best = { x, z, toX: tx, toZ: tz, score };
    }
    if (window.__ROUTE) best = window.__ROUTE;
    if (!best) return { err: 'no route' };

    // (stand-in for the clear step: the dozer's clearing does not remove trees yet, REVIEW #2) trees off the strip
    { const E = window.__qaClear = window.__qaClear || (r => { const L = Math.hypot(r.toX - r.x, r.toZ - r.z), dx = (r.toX - r.x) / L, dz = (r.toZ - r.z) / L; valleyTrees.filter(t => !t.removed).forEach(t => { const s = (t.x - r.x) * dx + (t.z - r.z) * dz, o = (t.x - r.x) * dz - (t.z - r.z) * dx; if (s > -2 && s < L + 2 && Math.abs(o) < RW_LANE_UNITS / 2 + 2.2) removeValleyTree(t.id, t.x, t.z); }); }); }
    window.__qaClear(best);
    setGraphicsLevel('balanced', true);
    const t = { id: 'qa-road', title: 'QA road', why: 'test', step: RW_STEPS.findIndex(s => s[0] === 'grade'), status: 'active', data: { x: best.x, z: best.z, toX: best.toX, toZ: best.toZ, width: RW_LANE_UNITS } };
    const e = { id: newEditId('road'), type: 'road', pro: true, surface: 'works', stage: 'cleared', prog: 1, x: best.x, z: best.z, toX: best.toX, toZ: best.toZ, width: RW_LANE_UNITS, at: Date.now(), why: 'qa', task: t.id };
    state.worldEdits.push(e); t.data.editId = e.id; rwRender(e);
    window.__qaT = t; window.__qaE = e;
    const prof = []; for (let i = 0; i <= 10; i++) { const p = rwAlong(e, i / 10); prof.push(+getIslandGroundHeight(p.x, p.z).toFixed(3)); }
    window.__before = prof;
    // park the grader at the start, Kelo beside it
    v.x = best.x - 3; v.z = best.z; renderVehicles3D();
    state.botPos = { x: best.x - 3, z: best.z + 2 }; state.targetPos = { ...state.botPos };
    return { route: best, before: prof, vid: v.id };
  });
  console.log('setup', JSON.stringify(info));
  if (info.err) return;
  const R = info.route, mid = { x: (R.x + R.toX) / 2, z: (R.z + R.toZ) / 2 };
  // overview before
  await h.ev(([m]) => { state.cameraMode = 'none'; const e = window.__qaE || state.worldEdits.find(x => x.grade); const L = Math.hypot(e.toX - e.x, e.toZ - e.z), px = (e.toZ - e.z) / L, pz = -(e.toX - e.x) / L; const y = getAnalyticalGroundHeight(m.x, m.z); camera.position.set(m.x + px * 13, y + 9, m.z + pz * 13); controls.target.set(m.x, y, m.z); controls.update(); }, [mid]);
  await h.wait(1500); await h.shot('terrain-before');
  await h.ev(() => { state.cameraMode = 'eyes'; window.__grading = RW_STEP_RUN.grade(window.__qaT).then(r => { window.__gradeDone = r; }); });
  const log = [];
  let shotCab = false, shotOut = false, shotPass2 = false;
  for (let i = 0; i < 400; i++) {
    await h.wait(1000);
    const s = await h.ev(() => {
      const v = state.vehicles.find(x => x.kind === 'grader'), m = vehicleMeshes[v.id], d = m.userData.grd, cab = m.userData.cab;
      const G = window.__qaE.grade;
      const lev = cab && cab.ctrls ? cab.ctrls.map(c => c.id + ':' + c.pivot.rotation.z.toFixed(2)).join(' ') : '';
      return { done: window.__gradeDone, riding: state.riding, mode: d && d.mode, lift: d && +d.lift.toFixed(2), angle: d && +d.angle.toFixed(2), load: d && +d.load.toFixed(2), pass: G && G.cur ? G.cur.n : null, prog: G && G.cur ? +G.cur.prog.toFixed(2) : null, gdone: G && G.done, title: state.moodTitle, lev,
        handL: cab && cab.hand && cab.hand.l ? 1 : 0, handR: cab && cab.hand && cab.hand.r ? 1 : 0, cam: state.cameraMode };
    });
    log.push(s);
    if (i % 5 === 0) console.log(i, JSON.stringify(s));
    if (!shotCab && s.pass === 1 && s.mode === 'cut' && (s.prog > 0.3 || (process.env.EARLY && s.lift > 0.5))) { shotCab = true; await h.shot('cab-mid-pass'); }
    if (shotCab && !shotOut && (s.pass === 1 && s.prog > (process.env.EARLY ? 0.1 : 0.6) || s.gdone >= 1)) {
      shotOut = true;
      await h.ev(() => { const e = window.__qaE, v = state.vehicles.find(x => x.kind === 'grader'), m = vehicleMeshes[v.id]; state.cameraMode = 'none';
        const L = Math.hypot(e.toX - e.x, e.toZ - e.z), dx = (e.toX - e.x) / L, dz = (e.toZ - e.z) / L, px = dz, pz = -dx;
        camera.position.set(m.position.x + px * 8 - dx * 7, m.position.y + 6, m.position.z + pz * 8 - dz * 7); controls.target.set(m.position.x + dx * 1.5 + px * 2, m.position.y, m.position.z + dz * 1.5 + pz * 2); controls.update(); });
      await h.wait(1200); await h.shot('outside-windrow-pass1');
      await h.ev(() => { state.cameraMode = 'eyes'; });
    }
    if (!shotPass2 && s.pass === 2 && s.mode === 'spread' && s.prog < 0.6) { shotPass2 = true; await h.shot('cab-pass2'); }
    if (s.done !== undefined) break;
    if (process.env.EARLY && shotOut) break;
  }
  if (process.env.EARLY) return;
  fs.writeFileSync((process.env.OUT || '.') + '/grade-log.json', JSON.stringify(log, null, 1));
  const after = await h.ev(() => {
    const e = window.__qaE, prof = []; for (let i = 0; i <= 10; i++) { const p = rwAlong(e, i / 10); prof.push(+getIslandGroundHeight(p.x, p.z).toFixed(3)); }
    const len = Math.hypot(e.toX - e.x, e.toZ - e.z), side = []; for (let i = 0; i <= 10; i++) { const p = rwAlong(e, i / 10, (e.width / 2 + 0.3 + 0.55)); side.push(+(getAnalyticalGroundHeight(p.x, p.z)).toFixed(3)); }
    const c = rwAlong(e, 0.5), edge = rwAlong(e, 0.5, e.width / 2);
    savePersistentBrainStateNow();
    return { after: prof, before: window.__before, windrowLine: side, crown: +(getAnalyticalGroundHeight(c.x, c.z) - getAnalyticalGroundHeight(edge.x, edge.z)).toFixed(3), grade: e.grade, mesh: terrainMeshHeightAt(c.x, c.z) };
  });
  console.log('result', JSON.stringify(after));
  fs.writeFileSync((process.env.OUT || '.') + '/storage-after.json', JSON.stringify(await h.ev(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))));
  await h.ev(([m]) => { state.cameraMode = 'none'; const e = window.__qaE || state.worldEdits.find(x => x.grade); const L = Math.hypot(e.toX - e.x, e.toZ - e.z), px = (e.toZ - e.z) / L, pz = -(e.toX - e.x) / L; const y = getAnalyticalGroundHeight(m.x, m.z); camera.position.set(m.x + px * 13, y + 9, m.z + pz * 13); controls.target.set(m.x, y, m.z); controls.update(); }, [mid]);
  await h.wait(1500); await h.shot('terrain-after');
  // Reload: the graded ground and the windrow must come back
  await page.reload({ timeout: 420000 }); await h.wait(6000);
  await h.ev(() => { state.isCollectingMail = true; state.isPracticing = true; if (typeof trySetHour === 'function') trySetHour(12.5); });
  await h.wait(1500);
  const re = await h.ev(() => {
    const e = state.worldEdits.find(x => x.grade); if (!e) return { err: 'grade lost' };
    const prof = []; for (let i = 0; i <= 10; i++) { const p = rwAlong(e, i / 10); prof.push(+getIslandGroundHeight(p.x, p.z).toFixed(3)); }
    const c = rwAlong(e, 0.5);
    return { prof, mesh: terrainMeshHeightAt(c.x, c.z), analytic: getAnalyticalGroundHeight(c.x, c.z), windrowMesh: !!(editMeshes[e.id] && editMeshes[e.id].getObjectByName('windrow')) };
  });
  console.log('after reload', JSON.stringify(re));
  await h.ev(([m]) => { state.isCollectingMail = true; state.isPracticing = true; state.cameraMode = 'none'; const e = window.__qaE || state.worldEdits.find(x => x.grade); const L = Math.hypot(e.toX - e.x, e.toZ - e.z), px = (e.toZ - e.z) / L, pz = -(e.toX - e.x) / L; const y = getAnalyticalGroundHeight(m.x, m.z); camera.position.set(m.x + px * 13, y + 9, m.z + pz * 13); controls.target.set(m.x, y, m.z); controls.update(); }, [mid]);
  await h.wait(2000); await h.shot('terrain-after-reload');
};
