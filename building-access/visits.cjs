const { boot } = require('./boot.cjs');
(async () => {
  const b = await boot({ root: process.argv[2], port: +(process.env.PORT || 8991) });
  const logs = []; b.page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text().slice(0, 160)); });
  await b.page.waitForTimeout(3000);
  await b.page.evaluate(() => { runAutonomousLifeTick = () => {}; runFamiliarRoutineTick = () => {}; decideNextAction = async () => {}; });
  const keys = JSON.parse(process.argv[3] || '["cyber","cafe","post_office","bed","museum"]');
  const out = [];
  for (const key of keys) {
    const r = await b.page.evaluate(async (key) => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let t0 = Date.now();
      while ((state.isBusy || state.isPracticing || state.isBuilding || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) && Date.now() - t0 < 300000) await sleep(500);
      const prev = interiorVisitNow;
      const pin = TOWN_LOCATIONS[key]; const start = [state.botPos.x, state.botPos.z];
      await directKeloToActivity(key, '', 'probe');
      const tr = []; let entered = false, inside = 0, stuckMax = 0, last = null, lastMove = Date.now(), arrived = null;
      t0 = Date.now();
      while (Date.now() - t0 < 150000) {
        await sleep(500);
        const p = state.botPos, d = Math.hypot(p.x - pin.x, p.z - pin.z);
        if (last && Math.hypot(p.x - last.x, p.z - last.z) > 0.05) lastMove = Date.now();
        if (d > 1.0) stuckMax = Math.max(stuckMax, Date.now() - lastMove);
        last = { x: p.x, z: p.z };
        if (arrived === null && d < 1.0) arrived = (Date.now() - t0) / 1000;
        const v = interiorVisitNow; if (v && v.key === key && v.readyAt) { entered = true; inside++; }
        if (tr.length < 400) tr.push([+p.x.toFixed(1), +p.z.toFixed(1)]);
        if (entered && (!interiorVisitNow || inside > 40)) break;
        if (arrived !== null && !['cyber', 'cafe', 'post_office'].includes(key) && Date.now() - t0 > arrived * 1000 + 8000) break;
        if (state.targetPos && Math.hypot(state.targetPos.x - pin.x, state.targetPos.z - pin.z) > 0.5 && !interiorVisitNow) break;
      }
      const stops = []; for (let i = 8; i < tr.length; i++) { const a = tr[i - 8], c = tr[i]; if (Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.1 && Math.hypot(c[0] - pin.x, c[1] - pin.z) > 1) stops.push(c.join(',')); }
      let outAfter = null; if (prev) { const tt = Date.now(); while (Date.now() - tt < 60000) { await sleep(500); if (!prev.done || interiorVisitNow !== prev) { outAfter = (Date.now() - tt) / 1000; break; } } }
      return { key, prevOut: prev ? [prev.key, outAfter] : null, pin: [pin.x, pin.z], start: start.map(v => +v.toFixed(1)), arrived, entered, insideS: inside / 2, stuckMaxS: stuckMax / 1000, end: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], target: state.targetPos && [+state.targetPos.x.toFixed(1), +state.targetPos.z.toFixed(1)], stops: [...new Set(stops)].slice(0, 6), mood: state.moodTitle };
    }, key);
    out.push(r); console.log(JSON.stringify(r));
  }
  console.log('pageerrors', JSON.stringify(b.errors)); console.log('console', JSON.stringify(logs.slice(0, 8))); await b.close();
})();
