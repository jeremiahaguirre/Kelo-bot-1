const { boot } = require('./boot.cjs');
(async () => {
  const b = await boot({ root: process.argv[2], port: +(process.env.PORT || 8992) });
  const logs = []; b.page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text().slice(0, 200)); });
  await b.page.waitForTimeout(3000);
  await b.page.evaluate(() => { runAutonomousLifeTick = () => {}; runFamiliarRoutineTick = () => {}; decideNextAction = async () => {}; synthesizeUnboundedExperience = async () => {};
    const orig = runIndoorTrip; window.__trips = []; runIndoorTrip = async (k, jobs) => { let r, e = null; try { r = await orig(k, jobs); } catch (x) { e = String(x).slice(0, 200); throw x; } finally { window.__trips.push([k, r, e, jobs.map(j => j.mode + ':' + !!j.done).join(' ')]); } return r; }; });
  const steps = [
    ['putaway', `state.unstoredItems.push('Claw Hammer'); return await putAwayItems();`],
    ['fetch', `return await fetchFromStorehouse('Claw Hammer');`],
    ['museum', `return await carryIntoMuseum('painting', { title: 'Probe Painting', seed: 4242, text: 'probe' }, 'my painting');`],
    ['mail', `return await pickUpMail('probe');`],
  ];
  for (const [name, code] of steps) {
    const r = await b.page.evaluate(async ([name, code]) => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let t0 = Date.now();
      while ((state.isBusy || state.isPracticing || state.isBuilding || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) && Date.now() - t0 < 120000) await sleep(500);
      const n0 = window.__trips.length; let still = 0, last = null, maxStill = 0, at = null; const iv = setInterval(() => { const p = state.botPos; if (last && Math.hypot(p.x - last.x, p.z - last.z) < 0.03 && !(indoorTrip && indoorTrip.active) && !interiorVisitNow) { still++; if (still > maxStill) { maxStill = still; at = [+p.x.toFixed(1), +p.z.toFixed(1)]; } } else still = 0; last = { x: p.x, z: p.z }; }, 500);
      t0 = Date.now(); let res, err = null;
      try { res = await (new (Object.getPrototypeOf(async function () {}).constructor)(code))(); } catch (e) { err = String(e && e.stack || e).slice(0, 300); }
      clearInterval(iv);
      return { name, res: typeof res === 'object' ? !!res : res, err, secs: (Date.now() - t0) / 1000, trips: window.__trips.slice(n0), maxStillS: maxStill / 2, stillAt: at, mood: state.moodTitle, end: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] };
    }, [name, code]);
    console.log(JSON.stringify(r));
  }
  console.log('pageerrors', JSON.stringify(b.errors)); console.log('console', JSON.stringify(logs.filter(l => !/404/.test(l)).slice(0, 8))); await b.close();
})();
