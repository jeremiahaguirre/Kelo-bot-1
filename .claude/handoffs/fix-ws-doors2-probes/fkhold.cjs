// Forklift through each roll-up door, then 6.5 s: which doors are still open and who keeps them open.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8983, w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  await page.evaluate(() => {
    renderer.render = () => {};
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    window.__W = (d, along, across) => { const v = new THREE.Vector3(); if (d.along === 'x') v.set(d.c + along, d.y0 || 0, d.p + d.out * across); else v.set(d.p + d.out * across, d.y0 || 0, d.c + along); return d.host.localToWorld(v); };
    window.__by = {};
    const see = wsDoorSee; wsDoorSee = function (obj, r, kelo, now, box) { const s0 = WS_DOOR_LIST.map(d => d.seenAt); see(obj, r, kelo, now, box); WS_DOOR_LIST.forEach((d, i) => { if (d.seenAt !== s0[i]) __by[d.name] = (kelo ? 'kelo' : (obj.userData && obj.userData.vehicleId) || obj.name || 'veh') + ' see mv=' + (now - obj.userData.wsDoorP.movedAt | 0); }); };
    const ah = wsDoorLookAhead; wsDoorLookAhead = function (k, now) { const s0 = WS_DOOR_LIST.map(d => d.seenAt); ah(k, now); WS_DOOR_LIST.forEach((d, i) => { if (d.seenAt !== s0[i]) __by[d.name] = 'ahead route=' + !!wsDoorRoute + ' trip=' + !!(indoorTrip.path && indoorTrip.path.length); }); };
    const bm = wsDoorBeamSees; wsDoorBeamSees = function (d) { const r = bm(d); if (r) __by[d.name] = 'beam'; return r; };
  });
  const run = async ms => { for (let t = 0; t < ms; t += 100) await page.clock.runFor(100); };
  const names = await page.evaluate(() => WS_DOOR_LIST.map(d => d.name + '|' + d.kind));
  await page.evaluate(() => { workshopTrip.active = true; });
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
  for (let i = 0; i < names.length; i++) {
    if (!names[i].endsWith('|roll') || (only && !only.test(names[i]))) continue;
    await page.evaluate(i => {
      const d = WS_DOOR_LIST[i], S = WORKSHOP_SITE, a = __W(d, 0, 6), b = __W(d, 0, -5), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
      const m = vehicleMeshes[theForklift().id]; m.position.set(a.x, a.y, a.z); m.rotation.y = ry; window.__fd = false;
      const P = p => ({ x: p.x - S.x, z: p.z - S.z, ry });
      forkliftDrivePoses(theForklift(), [P(a), P(b)], true).then(() => forkliftDrivePoses(theForklift(), [{ ...P(b), ry: ry + Math.PI }, { ...P(a), ry: ry + Math.PI }], true)).then(() => { __fd = true; }, e => { __fd = 'ERR ' + e.message; });
    }, i);
    for (let t = 0; t < 60000; t += 500) { await run(500); if (await page.evaluate(() => __fd)) break; }
    await page.evaluate(() => { window.__by = {}; });
    await run(6500);
    console.log(JSON.stringify(await page.evaluate(i => {
      const m = vehicleMeshes[theForklift().id], o = {};
      return { ran: WS_DOOR_LIST[i].name, done: __fd, fk: [+m.position.x.toFixed(2), +m.position.z.toFixed(2)], route: !!wsDoorRoute,
        open: WS_DOOR_LIST.filter(d => d.open > 0).map(d => { const h = wsDoorLocal(d, m.position, o); return { d: d.name, open: +d.open.toFixed(2), sinceSeen: performance.now() - d.seenAt | 0, by: __by[d.name] || null, fkAlong: +h.along.toFixed(2), fkAcross: +h.across.toFixed(2) }; }) };
    }, i)));
  }
  console.log('page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
