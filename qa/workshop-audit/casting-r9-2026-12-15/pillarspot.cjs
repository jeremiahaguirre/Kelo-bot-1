// Where can a jib pillar stand between P/D A1 and A2 (north building floor 1) with the forklift still able to
// plan its runs to both? Each candidate is added to the forklift's world obstacles and both runs are planned.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8954 });
  await page.waitForTimeout(15000);
  const r = await page.evaluate(async () => {
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); if (typeof buildWorkshopHangar3D === 'function') buildWorkshopHangar3D();
    let v = theForklift();
    if (!v) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); v = registerVehicle('An electric forklift'); v.charge = 90; v.plugged = true; renderVehicles3D(); }
    workshopTrip.floor = 1; workshopTrip.vehicle = v;
    const orig = flWorldObstacles, B = NORTH_BUILDING, site = workshopSite(), out = [];
    const cands = [[0.3, 10.4], [0.3, 9.9], [-0.2, 10.4], [0.8, 10.4], [0.3, 10.9]];
    for (const [lx, lz] of [[null, null], ...cands]) {
      flWorldObstacles = vv => { const o = orig(vv); if (lx !== null) o.push({ x: B.x + lx, z: B.z + lz, r: 0.72, flWhat: 'the jib pillar' }); return o; };
      const row = { at: lx === null ? 'none' : [lx, lz] };
      for (const k of ['A1', 'A2']) { const t0 = Date.now(); const pl = await forkliftNorthBuildingPlan(site, v, k, 'test'); row[k] = pl.fail ? 'FAIL ' + pl.fail : 'ok'; row[k + 'ms'] = Date.now() - t0; }
      out.push(row);
    }
    flWorldObstacles = orig; workshopTrip.vehicle = null;
    return out;
  });
  r.forEach(x => console.log(JSON.stringify(x)));
  console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 2)));
  await close();
})().catch(e => { console.error(e); process.exit(1); });
