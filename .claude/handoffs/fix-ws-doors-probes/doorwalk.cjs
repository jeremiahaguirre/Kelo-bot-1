// Fixed-step (Playwright clock, 100 ms game steps, drawing stubbed): Kelo walks out->in->out straight through every
// door (indoorTrip), then the forklift drives through each roll-up door. Per frame: any time his body or the truck's
// drawn box is in a door's wall plane while the door's clear height is below its top (roll) or the leaf isn't open
// (man) counts a hit. After each pass: is the door shut again 6 s later?
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8981, w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  await page.evaluate(() => {
    renderer.render = () => {};
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    const bb = new THREE.Box3().setFromObject(keloGroup); window.__keloH = bb.max.y - bb.min.y;
    window.__W = (d, along, across) => { const v = new THREE.Vector3(); if (d.along === 'x') v.set(d.c + along, d.y0 || 0, d.p + d.out * across); else v.set(d.p + d.out * across, d.y0 || 0, d.c + along); return d.host.localToWorld(v); };
    window.__hits = {}; window.__min = {};
    const o = {};
    window.__check = (who) => {
      WS_DOOR_LIST.forEach(d => {
        let inPlane, top;
        if (who === 'kelo') { const h = wsDoorLocal(d, keloGroup.position, o); inPlane = Math.abs(h.across) < 0.25 && Math.abs(h.along) < d.w / 2 && h.y > -1 && h.y < 2; top = __keloH; }
        else { const m = vehicleMeshes[theForklift().id]; if (!m) return; m.updateWorldMatrix(true, false); const box = wsDoorBodyBox(m), f = wsDoorFoot(d, m, box, o); const h = wsDoorLocal(d, m.position, {}); inPlane = f.gap < 0.01 && f.aMax > -d.w / 2 && f.aMin < d.w / 2 && h.y > -1 && h.y < 2; top = box.top * m.scale.y; }
        if (!inPlane) return;
        const clear = wsDoorClearHeight(d), k = who + ' | ' + d.name;
        __min[k] = Math.min(__min[k] ?? 99, clear - top);
        if (d.kind === 'man' ? d.open < 0.95 : clear < top) __hits[k] = (__hits[k] || 0) + 1;
      });
    };
    keloEveryFrame(() => { if (window.__who) __check(window.__who); });
  });
  const run = async (ms) => { for (let t = 0; t < ms; t += 100) await page.clock.runFor(100); };
  const names = await page.evaluate(() => WS_DOOR_LIST.map(d => d.name + '|' + d.kind));
  const out = [];
  for (let i = 0; i < names.length; i++) {
    await page.evaluate(i => {
      const d = WS_DOOR_LIST[i], a = __W(d, 0, 4.5), b = __W(d, 0, -3.0);
      indoorTrip.active = true; indoorTrip.site = null; indoorTrip.pos = { x: a.x, y: a.y, z: a.z }; indoorTrip.lastT = null; window.__who = 'kelo';
      window.__wd = false; tripWalk([{ x: b.x, y: b.y, z: b.z }, { x: a.x, y: a.y, z: a.z }]).then(() => { __wd = true; });
    }, i);
    for (let t = 0; t < 40000; t += 500) { await run(500); if (await page.evaluate(() => __wd)) break; }
    await run(6500);
    out.push(await page.evaluate(i => { const d = WS_DOOR_LIST[i]; window.__who = null; return { door: d.name, kind: d.kind, walked: __wd, hits: __hits['kelo | ' + d.name] || 0, margin: __min['kelo | ' + d.name], shutAfter: +(d.open || 0).toFixed(3), clearAfter: +wsDoorClearHeight(d).toFixed(2) }; }, i));
  }
  await page.evaluate(() => { indoorTrip.active = false; indoorTrip.path = null; workshopTrip.active = true; });
  for (let i = 0; i < names.length; i++) {
    if (!names[i].endsWith('|roll')) continue;
    await page.evaluate(i => {
      const d = WS_DOOR_LIST[i], S = WORKSHOP_SITE, a = __W(d, 0, 6), b = __W(d, 0, -5), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
      const m = vehicleMeshes[theForklift().id]; m.position.set(a.x, a.y, a.z); m.rotation.y = ry; window.__who = 'fl'; window.__fd = false;
      const P = p => ({ x: p.x - S.x, z: p.z - S.z, ry });
      forkliftDrivePoses(theForklift(), [P(a), P(b)], true).then(() => forkliftDrivePoses(theForklift(), [{ ...P(b), ry: ry + Math.PI }, { ...P(a), ry: ry + Math.PI }], true)).then(() => { __fd = true; }, e => { __fd = 'ERR ' + e.message; });
    }, i);
    for (let t = 0; t < 60000; t += 500) { await run(500); if (await page.evaluate(() => __fd)) break; }
    await run(6500);
    out.push(await page.evaluate(i => { const d = WS_DOOR_LIST[i]; window.__who = null; return { door: d.name, mover: 'forklift', drove: __fd, hits: __hits['fl | ' + d.name] || 0, margin: __min['fl | ' + d.name], shutAfter: +(d.open || 0).toFixed(3), clearAfter: +wsDoorClearHeight(d).toFixed(2) }; }, i));
  }
  out.forEach(r => console.log(JSON.stringify(r)));
  console.log('keloH', await page.evaluate(() => __keloH), 'page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
