// Plan only (not driven): the forklift from its charger to each floor-4 P/D by the freight lift
const { open } = require('../lib.js');
(async () => {
  const { browser, page, errors } = await open({ w: 640, h: 400 });
  await page.waitForTimeout(16000);
  const r = await page.evaluate(async () => {
    if (!wsGroup) buildWorkshop3D();
    if (!wnBuilt.north) buildNorthBuilding3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const fk = registerVehicle('An electric forklift'); fk.charge = 80; fk.plugged = true; renderVehicles3D(); }
    const v = theForklift(), site = workshopSite(), out = {};
    workshopTrip.floor = 1; workshopTrip.vehicle = v;
    for (const pd of northBuildingPD().filter(p => p.key === 'R5')) {
      const t = performance.now();
      const plan = await forkliftNorthBuildingPlan(site, v, pd.key, 'test');
      out[pd.key] = plan.fail ? { fail: plan.fail } : { legs: plan.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')).join(' '), ms: Math.round(performance.now() - t) };
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('errors', errors.length, errors.slice(0, 2));
  await browser.close();
})();
