// Where the time goes in the floor-1 leg into the lift car (counts and ms of the hit functions)
const { open } = require('../lib.js');
(async () => {
  const { browser, page, errors } = await open({ w: 640, h: 400 });
  await page.waitForTimeout(16000);
  const r = await page.evaluate(async () => {
    if (!wsGroup) buildWorkshop3D();
    if (!wnBuilt.north) buildNorthBuilding3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const fk = registerVehicle('An electric forklift'); fk.charge = 80; fk.plugged = true; renderVehicles3D(); }
    const st = {};
    const wrap = name => { const o = window[name]; window[name] = (...a) => { const t = performance.now(); const r = o(...a); const s = st[name] || (st[name] = { n: 0, ms: 0, hit: 0 }); s.n++; s.ms += performance.now() - t; if (r) s.hit++; return r; }; };
    ['forkliftPoseHit', 'forkliftWorldHit', 'flOnFloor', 'flHullOnCells'].forEach(wrap);
    const v = theForklift(), S = WORKSHOP_SITE, B = NORTH_BUILDING, L = B.lift, car = northLiftCar();
    workshopTrip.floor = 1; workshopTrip.vehicle = v;
    const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
    const world1 = flWorldPrep([...flWorldObstacles(v), northLiftCounterweight()]);
    const src = forkliftPartsSpots({ id: 'north-delivery', site: {} }).sources[0];
    const pick = flPoseForLoad(src, src.ry), out1 = forkliftBackOut(pick, 2.0, base, true);
    const inCarL = flSnap({ x: B.x + car.x0 + FL_MARGIN + FL_SIZE.load + FL_SIZE.loadHalf.x + 0.13 - S.x, z: B.z + L.z - S.z }, Math.PI);
    const t = performance.now();
    const leg = await forkliftLeg(workshopSite(), out1.poses[out1.poses.length - 1], inCarL, [], true, flSiteHit(base, world1, true));
    const ms = performance.now() - t;
    Object.values(st).forEach(s => s.ms = Math.round(s.ms));
    return { W: window.__flW, ms: Math.round(ms), n: leg.poses && leg.poses.length, fail: leg.fail, st, worldN: world1.list.length, from: out1.poses[out1.poses.length - 1], inCarL };
  });
  console.log(JSON.stringify(r));
  console.log('errors', errors.length, errors.slice(0, 2));
  await browser.close();
})();
