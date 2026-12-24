// The game loaded again while he is on a job inside the Workshop: where he stands then, and how far he moves in one frame when
// he next walks somewhere outdoors (he was pushed out through the wall, 3 m in one frame). Seen live, a minute a run.
//   node scripts/live-reload-inside.cjs [site]     env: SPOT='x,z' (save him there by hand instead of on a job; world units), OLD=1 (as a save from before)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { setup } = require('./live-smt-line.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), br = await chromium.launch(), errs = [];
  const p = await (await br.newContext({ viewport: { width: 240, height: 160 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; });
  const ready = async fresh => {
    await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { polling: 20 });
    await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof wsGroup !== 'undefined' && document.readyState === 'complete', null, { timeout: 60000 });
    await p.waitForTimeout(1500); await p.evaluate(setup, { CYCLE_MS: 6000, ELMIN: 900, job: 'pcbline', fresh, from: null });
  };
  const where = () => p.evaluate(() => ({ x: +state.botPos.x.toFixed(2), z: +state.botPos.z.toFixed(2), y: +keloGroup.position.y.toFixed(2), area: workshopAreaAt(state.botPos.x, state.botPos.z), trip: indoorTrip.active, floor: workshopTrip.floor }));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(true);
  if (process.env.SPOT) await p.evaluate(([x, z]) => { state.botPos = { x, z }; state.targetPos = { x, z }; }, process.env.SPOT.split(',').map(Number));
  else {
    await p.evaluate(() => { runMachineJob('pcbline', {}).catch(() => {}); });
    await p.waitForFunction(() => indoorTrip.active && workshopTrip.floor === 2 && workshopTrip.stop && !indoorTrip.path, null, { timeout: 120000 });
  }
  console.log('before', JSON.stringify(await where()));
  await p.evaluate(old => { if (old) indoorTripSaveSpot = () => null; savePersistentBrainStateNow(); savePersistentBrainStateNow = savePersistentBrainState = () => {}; }, Boolean(process.env.OLD));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { polling: 20 });
  await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup, null, { timeout: 60000, polling: 5 });
  await p.evaluate(() => { let l = null; window.__S = []; const f = () => { const q = keloGroup.position; if (l) __S.push([Math.hypot(q.x - l.x, q.z - l.z) / 1.6, performance.now() - l.t]); l = { x: q.x, z: q.z, t: performance.now() }; requestAnimationFrame(f); }; f(); });
  await p.waitForFunction(() => document.readyState === 'complete', null, { timeout: 60000 });
  await p.evaluate(() => { runAutonomousLifeTick = () => false; runFamiliarRoutineTick = () => false; doWhenFree = () => false; if (typeof freeQueue !== 'undefined') freeQueue.length = 0; });
  await p.waitForTimeout(1500); console.log('after', JSON.stringify(await where()));
  const r = await p.evaluate(async () => {
    const O = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0), S = __S;
    state.targetPos = { x: O.x - 4, z: O.z + 8 }; const t0 = performance.now();
    while (performance.now() - t0 < 15000 && Math.hypot(state.botPos.x - O.x + 4, state.botPos.z - O.z - 8) > 0.8) await new Promise(r => setTimeout(r, 100));
    S.sort((a, b) => b[0] - a[0]);
    return { most: S.slice(0, 3).map(v => v[0].toFixed(2) + ' m in ' + v[1].toFixed(0) + ' ms'), left: +Math.hypot(state.botPos.x - O.x + 4, state.botPos.z - O.z - 8).toFixed(2) };
  });
  console.log('walks out', JSON.stringify(r), 'page errors', errs.length, errs.slice(0, 2).join(' | ')); await br.close(); srv.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
