const { boot } = require('./boot.cjs');
(async () => {
  const b = await boot({ root: process.argv[2], port: 8995 });
  await b.page.waitForTimeout(3000);
  const r = await b.page.evaluate(async (pairs) => {
    runAutonomousLifeTick = () => {}; runFamiliarRoutineTick = () => {}; decideNextAction = async () => {}; synthesizeUnboundedExperience = async () => {};
    const sleep = ms => new Promise(r => setTimeout(r, ms)); const out = [];
    const idle = async () => { const t = Date.now(); while ((state.isBusy || state.isPracticing || state.isBuilding || indoorTrip.active) && Date.now() - t < 400000) await sleep(500); };
    for (const [a, c] of pairs) {
      await idle(); state.isPracticing = false;
      await directKeloToActivity(a, '', 'probe');
      let t = Date.now(); while (!(interiorVisitNow && interiorVisitNow.key === a && interiorVisitNow.readyAt) && Date.now() - t < 150000) await sleep(500);
      const seated = !!(interiorVisitNow && interiorVisitNow.readyAt);
      await sleep(5000);
      state.isBusy = state.isPracticing = state.isBuilding = false;
      await directKeloToActivity(c, '', 'probe');
      t = Date.now(); let outAt = null, arr = null, maxStill = 0, still = 0, last = null, at = null;
      const pin = TOWN_LOCATIONS[c];
      while (Date.now() - t < 150000) { await sleep(500); const p = state.botPos;
        if (outAt === null && !interiorVisitNow) outAt = (Date.now() - t) / 1000;
        if (last && Math.hypot(p.x - last.x, p.z - last.z) < 0.03 && outAt !== null) { still++; if (still > maxStill) { maxStill = still; at = [+p.x.toFixed(1), +p.z.toFixed(1)]; } } else still = 0; last = { x: p.x, z: p.z };
        if (Math.hypot(p.x - pin.x, p.z - pin.z) < 1.0 || (interiorVisitNow && interiorVisitNow.key === c)) { arr = (Date.now() - t) / 1000; break; } }
      out.push({ from: a, to: c, seated, outAt, arr, maxStillOutsideS: maxStill / 2, stillAt: at, end: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], target: state.targetPos && [state.targetPos.x, state.targetPos.z] });
    }
    return out;
  }, JSON.parse(process.argv[3]));
  r.forEach(x => console.log(JSON.stringify(x))); console.log('pageerrors', JSON.stringify(b.errors)); await b.close();
})();
