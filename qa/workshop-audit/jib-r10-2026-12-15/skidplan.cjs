// Forklift runs to P/D A1 and A2 planned with the real jib in place (its model's collider), and the jib drawn
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8956 });
  await page.waitForTimeout(15000);
  const r = await page.evaluate(async () => {
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); if (typeof buildWorkshopHangar3D === 'function') buildWorkshopHangar3D();
    for (let i = 0; i < 100 && !(northJibRig && northJibRig.glb) && !northJibGlb.failed; i++) await new Promise(r => setTimeout(r, 200));
    let v = theForklift();
    if (!v) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); v = registerVehicle('An electric forklift'); v.charge = 90; v.plugged = true; renderVehicles3D(); }
    workshopTrip.floor = 1; workshopTrip.vehicle = v;
    const site = workshopSite(), out = { glb: northJibRig.glb, collider: flWorldObstacles(v).filter(o => o.northJib).map(o => [o.hw, o.hd]) };
    for (const k of ['A1', 'A2']) { const t0 = Date.now(); const restore = flUseLoad('big casting for the gantry mill'); const pl = await forkliftNorthBuildingPlan(site, v, k, 'big casting for the gantry mill'); out[k + 'half'] = FL_SIZE.loadHalf; restore();
      out[k] = pl.fail ? 'FAIL ' + pl.fail : 'ok'; out[k + 'ms'] = Date.now() - t0;
      // every pose of every leg against the pillar's box (with the truck's own footprint: forkliftWorldHit reports it)
      if (!pl.fail) { const c = flWorldObstacles(v).filter(o => o.northJib)[0]; let min = 1e9;
        pl.legs.filter(l => l.poses).forEach(l => l.poses.forEach(q => { const d = Math.hypot(WORKSHOP_SITE.x + q.x - c.x, WORKSHOP_SITE.z + q.z - c.z); if (d < min) min = d; }));
        out[k + 'minCentreDist'] = +min.toFixed(2); } }
    workshopTrip.vehicle = null;
    return out;
  });
  console.log(JSON.stringify(r));
  console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 2)));
  await close();
})().catch(e => { console.error(e); process.exit(1); });
