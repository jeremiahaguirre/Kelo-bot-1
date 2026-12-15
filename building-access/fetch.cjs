const { boot } = require('./boot.cjs');
(async () => {
  const b = await boot({ root: process.argv[2], port: 8994 });
  await b.page.waitForTimeout(3000);
  const r = await b.page.evaluate(async () => {
    runAutonomousLifeTick = () => {}; runFamiliarRoutineTick = () => {}; decideNextAction = async () => {}; synthesizeUnboundedExperience = async () => {};
    const sleep = ms => new Promise(r => setTimeout(r, ms)); const trips = []; const orig = runIndoorTrip;
    runIndoorTrip = async (k, jobs) => { const r = await orig(k, jobs); trips.push([k, r, jobs.map(j => j.mode + ':' + !!j.done).join(' ')]); return r; };
    const idle = async () => { const t = Date.now(); while ((state.isBusy || state.isPracticing || state.isBuilding || indoorTrip.active) && Date.now() - t < 400000) await sleep(500); };
    await idle(); state.toolInventory.push('Claw Hammer'); state.unstoredItems.push('Claw Hammer'); const pre = [state.isBusy, state.isPracticing, storehouseHasPutAway()]; const a = await putAwayItems(); window.__pre = pre;
    await idle(); let f, err = null; const t0 = Date.now(); try { const nm = 'Claw Hammer'; window.__nm = nm; f = await fetchFromStorehouse(nm); } catch (e) { err = String(e).slice(0, 200); }
    return { put: a, fetch: !!f, err, fetchS: (Date.now() - t0) / 1000, trips, end: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(1)), name: window.__nm, stored: storedItems().length, pre: window.__pre };
  });
  console.log(JSON.stringify(r)); console.log('pageerrors', JSON.stringify(b.errors)); await b.close();
})();
