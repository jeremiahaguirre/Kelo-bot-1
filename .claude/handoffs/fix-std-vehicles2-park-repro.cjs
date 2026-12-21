// Pickup at the soak's stuck spot (20.2,-27) driven home to its bay, at WARP (default 1), per heading
const { boot } = require('./boot.cjs');
const ROOT = process.env.ROOT, PORT = +process.env.PORT || 8961, WARP = +process.env.WARP || 1, HS = (process.env.HS || '0,1.57,3.14,-1.57').split(',').map(Number);
const AT = (process.env.AT || '20.2,-27').split(',').map(Number), SECS = +process.env.SECS || 240;
(async () => {
  const g = await boot({ root: ROOT, port: PORT, seed: 42 });
  const p = g.page;
  await p.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; state.knowHow = Object.assign(state.knowHow || {}, { truck: { at: 1 }, pickup: { at: 1 } }); scheduleReturnHome = () => {}; const o = window.renderWorld; window.renderWorld = () => {}; });
  await p.evaluate(k => __warp(k), WARP);
  for (const h of HS) {
    const r = await p.evaluate(async ([h, at, secs]) => {
      for (let i = 0; i < 300 && (state.riding || !keloIsFree()); i++) await new Promise(r => setTimeout(r, 100));
      let v = state.vehicles.find(x => /pickup/i.test(x.name));
      if (!v) { state.toolInventory.push('Pickup truck'); v = registerVehicle('Pickup truck'); }
      v.fuel = 100; v.x = at[0]; v.z = at[1]; v.rotY = h; renderVehicles3D();
      state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos }; keloSimSnap();
      drvLog.length = 0; const C = {}, seen = new Set();
      const bay = homeBayFor(v), t0 = keloSim.step;
      const why = { free: keloIsFree(), ready: readyToOperate(v.name, v, { quiet: true }), can: canDriveThere(v, bay), busy: state.isBusy, riding: state.riding };
      const run = returnVehicleHome(v); let res = 'pending';
      run.then(x => res = x, e => res = 'throw ' + e);
      while (res === 'pending' && (keloSim.step - t0) / 60 < secs) { await new Promise(r => setTimeout(r, 250)); for (const e of drvLog) { const k = e.t + e.what; if (!seen.has(k)) { seen.add(k); C[e.what] = (C[e.what] || 0) + 1; } } }
      const out = { why, h, res: String(res), simS: Math.round((keloSim.step - t0) / 60), bay: [bay.x, bay.z], v: [v.x, v.z], bot: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], riding: !!state.riding, C, last: drvLog.slice(-6).map(e => e.what + (e.ms !== undefined ? ':' + e.ms + '/' + e.wall + '/' + e.exp : '')) };
      if (res === 'pending') { state.riding = null; state.ridingMode = null; returningVehicleHome = false; state.isBusy = false; await new Promise(r => setTimeout(r, 3000)); }
      return out;
    }, [h, AT, SECS]);
    console.log(JSON.stringify(r));
  }
  console.log('errors', g.errors.length, g.errors.slice(0, 3));
  await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
