// c) pickup from (27.9,-1.8) to (21.7,-5.3) by yard B bay 1, per heading: game seconds, drive log
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const HS = (process.env.HS || '0,0.79,1.57,2.36,3.14,-2.36,-1.57,-0.79').split(',').map(Number);
const AT = (process.env.AT || '27.9,-1.8').split(',').map(Number), TO = (process.env.TO || '21.7,-5.3').split(',').map(Number), SECS = +process.env.SECS || 150;
(async () => {
  const FULLV = process.env.FULL ? 1 : 0;
  const g = await boot({ port: +process.env.PORT || 8964, seed: 42 });
  const p = g.page; p.setDefaultTimeout(0);
  await p.evaluate(FULLV => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); }; window.FULL = FULLV;
    state.knowHow = Object.assign(state.knowHow || {}, { truck: { at: 1 }, pickup: { at: 1 } }); }, FULLV);
  await p.evaluate(async () => { for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100)); state.isBusy = true; state.targetPos = { x: 12, z: -14 }; await waitForArrival(60000); });
  for (const h of HS) {
    const r = await p.evaluate(async ([h, at, to, secs]) => {
      for (let i = 0; i < 300 && (state.riding || vehDriveRunning); i++) await new Promise(r => setTimeout(r, 100));
      state.isBusy = true;
      let v = state.vehicles.find(x => /pickup/i.test(x.name));
      if (!v) { state.toolInventory.push('Pickup truck'); v = registerVehicle('Pickup truck'); }
      v.fuel = 100; v.x = at[0]; v.z = at[1]; v.rotY = h; renderVehicles3D();
      await new Promise(r => setTimeout(r, 300));
      const b = boardingSpot(v); state.botPos = { x: b.x, z: b.z }; state.targetPos = { ...state.botPos }; keloSimSnap();
      await new Promise(r => setTimeout(r, 400));
      drvLog.length = 0; const t0 = driveGameMs(); let res = 'pending', ridT = null, tk = 0; const track = [];
      const others = state.vehicles.filter(o => o.id !== v.id && Math.hypot(o.x - to[0], o.z - to[1]) < 12).map(o => o.kind + '@' + o.x.toFixed(1) + ',' + o.z.toFixed(1));
      driveVehicle(v, { x: to[0], z: to[1] }, 'probe').then(x => res = x, e => res = 'throw ' + e.message);
      const w0 = Date.now(); while (res === 'pending' && (driveGameMs() - t0) / 1000 < secs && Date.now() - w0 < secs * 3000) { await new Promise(r => setTimeout(r, 250)); if (state.riding === v.id && ridT === null) ridT = driveGameMs(); if (window.FULL && (++tk % 8) === 0) track.push([Math.round((driveGameMs() - t0) / 1000), +state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), +(state.botRotY - Math.PI / 2).toFixed(2), state.riding ? 1 : 0]); }
      const C = {}; for (const e of drvLog) C[e.what] = (C[e.what] || 0) + 1;
      const out = { h, res: String(res), s: Math.round((driveGameMs() - t0) / 1000), rideS: ridT ? Math.round((driveGameMs() - ridT) / 1000) : null, v: [+v.x.toFixed(1), +v.z.toFixed(1), +(v.rotY || 0).toFixed(2)], others, C, last: drvLog.slice(-10).map(e => e.what + (e.ms !== undefined ? ':' + e.ms : '') + (e.why ? ':' + e.why : '')), wb: state.walkBlocked, full: window.FULL ? drvLog.map(e => { const o = { ...e }; o.t = Math.round((e.t - drvLog[0].t) / 100) / 10; return JSON.stringify(o).slice(0, 160); }) : undefined, track: window.FULL ? track : undefined };
      if (res === 'pending') { state.targetPos = { ...state.botPos }; for (let i = 0; i < 600 && res === 'pending'; i++) { if (i === 20) { walkGiveUp && walkGiveUp('probe'); } await new Promise(r => setTimeout(r, 100)); } out.after = String(res); }
      return out;
    }, [h, AT, TO, SECS]);
    console.log(JSON.stringify(r));
  }
  console.log('errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
