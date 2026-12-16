// Plans only (nothing driven): the skid runs pad->bay, bay->A1, and the A1->bay 1 run. Free will paused.
const { open } = require('./lib.cjs'); const fs = require('fs'), path = require('path');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8966, w: 480, h: 270 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  const r = await page.evaluate(async () => {
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); if (typeof buildWorkshopHangar3D === 'function') buildWorkshopHangar3D();
    let reg = false;
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; v.plugged = true; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; if (typeof renderVehicles3D === 'function') renderVehicles3D(); reg = true; }
    await new Promise(res => setTimeout(res, 3000));
    const v = theForklift(), site = workshopSite(); workshopTrip.floor = 1; workshopTrip.vehicle = v;
    const out = { reg, fl: vehicleMeshes[v.id] ? vehicleMeshes[v.id].position.toArray().map(n => +n.toFixed(2)) : null };
    const key = Object.keys(WORKSHOP_SUPPLIES).find(k => WORKSHOP_SUPPLIES[k].skid);
    const recs = wsSkidRecs();
    const mk = where => { const rec = { name: 'A large bronze propeller casting', key, where, at: Date.now() }; recs.push(rec); wsSkidDraw(); return rec; };
    const what = 'bronze propeller casting';
    const tryPlan = async (name, fn) => { const t0 = performance.now(); let p; try { p = await fn(); } catch (e) { p = { fail: 'THREW ' + e.message + ' ' + String(e.stack).split('\n').slice(0, 4).join(' | ') }; } out[name] = { ms: Math.round(performance.now() - t0), fail: p && p.fail || null, legs: p && p.legs ? p.legs.map(l => (l.kind + (l.poses ? ':' + l.poses.length : ''))) : null }; };
    const restore = flUseLoad(what);
    const padRec = mk('pad');
    const pad = wsSkidSpot('pad'), bay = wsSkidSpot('bay');
    out.pad = pad; out.bay = bay;
    await tryPlan('padToBay', () => wsSkidPlan(site, v, padRec, pad, bay, what, 'the pad', 'the bay', 'bay'));
    recs.splice(recs.indexOf(padRec), 1);
    const bayRec = mk('bay');
    const pdDef = northBuildingPD().find(q => q.key === 'A1'), pw = northBuildingToWorld(pdDef.x, pdDef.z);
    const dest = { x: pw.x, z: pw.z, ry: pdDef.ry, y: WORKSHOP_PAD_Y + NORTH_BUILDING.floors[0] };
    await tryPlan('bayToA1', () => wsSkidPlan(site, v, bayRec, bay, dest, what, 'the bay', 'P/D A1', 'A1'));
    recs.splice(recs.indexOf(bayRec), 1);
    if (restore) restore();
    const r2 = flUseLoad('taurus-machined') || flUseLoad('machined propeller');
    await tryPlan('A1toBay1', () => forkliftNorthDownPlan(site, v, 'A1', 'machined propeller'));
    if (r2) r2();
    const chk = mk('bay'); wsSkidDraw();
    await new Promise(res => setTimeout(res, 4000));
    const w = wsSkidDrawn.get(chk), sk = w && w.userData.skid;
    const terr = (x, z) => terrainMeshHeightAt(x, z);
    const B = WS_SKID_BAY, corners = [[0, 0], [-1.5, -1.6], [1.5, -1.6], [-1.5, 1.6], [1.5, 1.6]].map(([dx, dz]) => +(wsSkidBayTopY() - terr(B.x + dx, B.z + dz)).toFixed(3));
    out.models = { bayModel: Boolean(wsSkidBayGroup && wsSkidBayGroup.children.some(c => c.userData.buildingModel)), skidModel: Boolean(sk && sk.userData.model), skidY: w && +w.position.y.toFixed(3), bayTop: +wsSkidBayTopY().toFixed(3), slabTopOverTerrain: corners,
      obstacle: worldObstacles.filter(o => o.skidRec === chk).map(o => [o.x, o.z, o.hw, o.hd].map(n => +n.toFixed(2))) };
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
