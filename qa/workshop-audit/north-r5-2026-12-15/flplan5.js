// Plan only (not driven): the forklift from its charger to floor-4 P/D points by the freight lift, each leg timed
// (forkliftLeg wrapped in the page). Keys: argv[2], comma separated (default R5).
const { open } = require('../lib.js');
const keys = (process.argv[2] || 'R5').split(','), noFrames = process.argv[3] === 'noframes';
(async () => {
  const { browser, page, errors } = await open({ w: 640, h: 400 });
  await page.waitForTimeout(16000);
  const out = {};
  for (const key of keys) {
    out[key] = await page.evaluate(async ([key, noFrames]) => {
      if (!wsGroup) buildWorkshop3D();
      if (!wnBuilt.north) buildNorthBuilding3D();
      if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const fk = registerVehicle('An electric forklift'); fk.charge = 80; fk.plugged = true; renderVehicles3D(); }
      const v = theForklift(), site = workshopSite();
      workshopTrip.floor = 1; workshopTrip.vehicle = v;
      const orig = window.__flOrig || (window.__flOrig = forkliftLeg), legs = [];
      // (the planner gives the page its frames back with setTimeout(r, 0) every 2000 steps. With 'noframes'
      // those zero-delay timeouts run as microtasks while it plans, so no frame is drawn and a leg's time is
      // the planning alone; without it, the time includes the game's frames, as in play)
      const st0 = window.__stOrig || (window.__stOrig = window.setTimeout);
      if (noFrames) window.setTimeout = (fn, d, ...x) => d === 0 && typeof fn === 'function' ? (queueMicrotask(fn), 0) : st0(fn, d, ...x);
      window.forkliftLeg = async (...a) => { const t = performance.now(); const r = await orig(...a); const ms = performance.now() - t; legs.push({ ms: Math.round(ms), n: r.poses ? r.poses.length : 0, fail: r.fail }); return r; };
      const t = performance.now();
      const plan = await forkliftNorthBuildingPlan(site, v, key, 'test');
      window.forkliftLeg = orig; window.setTimeout = st0;
      return { ok: !plan.fail, fail: plan.fail, totalMs: Math.round(performance.now() - t), legs, kinds: plan.legs ? plan.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')).join(' ') : '' };
    }, [key, noFrames]);
    console.log(key, JSON.stringify(out[key]));
  }
  console.log('errors', errors.length, errors.slice(0, 2));
  await browser.close();
})();
