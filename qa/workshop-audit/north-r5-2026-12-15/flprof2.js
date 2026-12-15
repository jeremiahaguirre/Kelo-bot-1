// Where the time goes in the floor-1 leg from the lift car home to the charger (no frames drawn while it plans) (counts and ms of the hit functions)
const { open } = require('../lib.js');
(async () => {
  const { browser, page, errors } = await open({ w: 640, h: 400 });
  await page.waitForTimeout(16000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await page.evaluate(() => { window.__go = true; });
  await cdp.send('Profiler.start');
  const r = await page.evaluate(async () => {
    if (!wsGroup) buildWorkshop3D();
    if (!wnBuilt.north) buildNorthBuilding3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const fk = registerVehicle('An electric forklift'); fk.charge = 80; fk.plugged = true; renderVehicles3D(); }
    const st = {};
    const wrap = name => { const o = window[name]; window[name] = (...a) => { const t = performance.now(); const r = o(...a); const s = st[name] || (st[name] = { n: 0, ms: 0, hit: 0 }); s.n++; s.ms += performance.now() - t; if (r) s.hit++; return r; }; };

    const v = theForklift(), S = WORKSHOP_SITE, B = NORTH_BUILDING, L = B.lift, car = northLiftCar();
    workshopTrip.floor = 1; workshopTrip.vehicle = v;
    const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
    const world1 = flWorldPrep([...flWorldObstacles(v), northLiftCounterweight()]);
    const src = forkliftPartsSpots({ id: 'north-delivery', site: {} }).sources[0];
    const pick = flPoseForLoad(src, src.ry), out1 = forkliftBackOut(pick, 2.0, base, true);
    const inCarL = flSnap({ x: B.x + car.x0 + FL_MARGIN + FL_SIZE.load + FL_SIZE.loadHalf.x + 0.13 - S.x, z: B.z + L.z - S.z }, Math.PI);
    const inCarU = flSnap({ x: B.x + car.x0 + FL_MARGIN + FL_SIZE.forkTip + 0.13 - S.x, z: B.z + L.z - S.z }, Math.PI);
    const mesh = vehicleMeshes[v.id], here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
    const st0 = window.setTimeout; window.setTimeout = (fn, d, ...x) => d === 0 && typeof fn === 'function' ? (queueMicrotask(fn), 0) : st0(fn, d, ...x);
    const keepN = window.__N; let it = 0;
    const t = performance.now();
    const leg = await forkliftLeg(workshopSite(), inCarU, start, [], false, flSiteHit(base, world1, false));
    window.setTimeout = st0;
    const ms = performance.now() - t;
    Object.values(st).forEach(s => s.ms = Math.round(s.ms));
    return { start, inCarU, ms: Math.round(ms), n: leg.poses && leg.poses.length, fail: leg.fail, st, worldN: world1.list.length, from: out1.poses[out1.poses.length - 1], inCarL };
  });
  const { profile: p } = await cdp.send('Profiler.stop');
  const self = new Map(), byId = new Map(p.nodes.map(n => [n.id, n]));
  p.samples.forEach((s, i) => { const n = byId.get(s), k = n.callFrame.functionName + ':' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber; self.set(k, (self.get(k) || 0) + (p.timeDeltas[i] || 0)); });
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => Math.round(v / 1000) + 'ms ' + k).join('\n'));
  console.log(JSON.stringify({ ms: r.ms, n: r.n }));
  console.log('errors', errors.length, errors.slice(0, 2));
  await browser.close();
})();
