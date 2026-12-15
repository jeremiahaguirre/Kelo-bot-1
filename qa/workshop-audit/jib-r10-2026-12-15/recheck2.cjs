// Recheck the live run's drawn forklift poses (forklift-poses.json) against the same obstacles the planner uses,
// with the truck itself left out of the Workshop's list (workshopTrip.vehicle set, as in fltrace.js).
const { open } = require('./lib.cjs');
const fs = require('fs');
const F = JSON.parse(fs.readFileSync(process.argv[2]));
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8958 });
  await page.waitForTimeout(15000);
  const r = await page.evaluate(F => {
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); if (typeof buildWorkshopHangar3D === 'function') buildWorkshopHangar3D();
    let v = theForklift();
    if (!v) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); v = registerVehicle('An electric forklift'); v.charge = 90; v.plugged = true; renderVehicles3D(); }
    workshopTrip.floor = 1; wsContentsCache.t = -1e9; workshopTrip.vehicle = v;
    const base = wsObstacles(1).filter(c => !c.lift);
    workshopTrip.vehicle = null;
    const world = flWorldPrep(flWorldObstacles(v));
    const restoreLoad = flUseLoad('big casting for the gantry mill'); const hits = []; let inside = 0;
    F.forEach((q, i) => { if (workshopAreaAt(WORKSHOP_SITE.x + q.x, WORKSHOP_SITE.z + q.z)) inside++; const h = flSiteHit(base, world, q.loaded)(q); if (h) hits.push([i, q.leg, h]); });
    restoreLoad(); return { poses: F.length, inside, outside: F.length - inside, hitCount: hits.length, hits: hits.slice(0, 5) };
  }, F);
  console.log(JSON.stringify(r)); console.log('page errors', errors.length);
  await close();
})().catch(e => { console.error(e); process.exit(1); });
