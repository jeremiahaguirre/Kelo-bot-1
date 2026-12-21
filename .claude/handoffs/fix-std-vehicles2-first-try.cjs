const { boot } = require('./boot.cjs');
const NAMES = (process.env.NAMES || 'Canoe,Kayak,Row-Crop Tractor,Tandem Vibratory Roller').split(',');
(async () => {
  const g = await boot({ root: process.env.ROOT, port: 8964, seed: +process.env.SEED || 42 });
  await g.page.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; window.renderWorld = () => {}; });
  for (const name of NAMES) {
    const r = await g.page.evaluate(async ([name, FULL]) => { const process = { env: { FULL } };
      state.isBusy = true; for (let i = 0; i < 300 && (state.riding || vehDriveRunning); i++) await new Promise(r => setTimeout(r, 100));
      const v = registerVehicle(name); if (!v) return { name, err: 'no type' };
      v.fuel = 100; state.knowHow = Object.assign(state.knowHow || {}, { [knowHowRule(v.name) ? knowHowRule(v.name).key : 'x']: { at: 1 } });
      const start = { v: [v.x, v.z, +(v.rotY || 0).toFixed(2)], bot: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], board: boardingSpot(v) };
      const walk = [];
      for (let k = 0; k < 8; k++) { const sp = boardingSpot(v); const d = Math.hypot(state.botPos.x - sp.x, state.botPos.z - sp.z); walk.push(+d.toFixed(1)); if (d < 0.8) break; state.targetPos = { ...sp }; await waitForArrival(30000); }
      drvLog.length = 0; state.walkBlocked = null; state.isBusy = true;
      const target = { x: v.x + 30, z: v.z + 6 };
      let dr; try { dr = await driveVehicle(v, target, 'live check'); } catch (e) { dr = 'throw ' + e; } state.isBusy = false;
      return { name, start, walk, dr: String(dr), speech: state.speechBubble, mood: state.moodTitle, target, end: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], vEnd: [v.x, v.z], riding: state.riding, blocked: state.walkBlocked, drv: process.env.FULL ? drvLog.slice(-30) : drvLog.slice(-8).map(e => e.what) };
    }, [name, process.env.FULL || '']);
    console.log(JSON.stringify(r));
    await g.page.evaluate(async () => { if (state.riding) { const v = state.vehicles.find(o => o.id === state.riding); state.riding = null; state.ridingMode = null; } await new Promise(r => setTimeout(r, 1000)); });
  }
  console.log('errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
