const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8968, w: 480, h: 270 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 200; i++) { const b = await page.evaluate(() => state.isBusy || state.isBuilding || state.isPracticing || state.isWalking || state.riding || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  const sc = await page.evaluate(() => { const v = state.vehicles.find(o => /scooter/i.test(o.name)); const m = v && vehicleMeshes[v.id]; const b = m && new THREE.Box3().setFromObject(m); const kids = m ? m.children.map(c => { const bb = new THREE.Box3().setFromObject(c); return [c.name || c.type, +bb.min.x.toFixed(2), +bb.max.x.toFixed(2), +bb.min.z.toFixed(2), +bb.max.z.toFixed(2)]; }) : null; return { v: v && { x: v.x, z: v.z }, box: b && [b.min.x, b.max.x, b.min.z, b.max.z].map(n => +n.toFixed(2)), kids }; });
  console.log('scooter', JSON.stringify(sc));
  const r = await page.evaluate(async () => {
    const S = WORKSHOP_SITE, out = [];
    const floorY = WORKSHOP_PAD_Y + WS_F1;
    const iv = setInterval(() => {
      if (!indoorTrip.active) return;
      const b = new THREE.Box3().setFromObject(keloGroup);
      const feet = [];
      keloGroup.traverse(o => { if (o.isMesh && /foot|shoe|sole|toe/i.test(o.name || '')) feet.push(new THREE.Box3().setFromObject(o).min.y); });
      out.push([+(keloGroup.position.x - S.x).toFixed(2), +(keloGroup.position.z - S.z).toFixed(2), +keloGroup.position.y.toFixed(3), +b.min.y.toFixed(3), feet.length ? +Math.min(...feet).toFixed(3) : null, state.isWalking ? 1 : 0, indoorTrip.pos ? +indoorTrip.pos.y.toFixed(3) : null]);
    }, 150);
    await goIntoWorkshop({ title: 'probe', stops: [{ floor: 1, stand: workshopStationStandLocal('bench'), act: async () => true }] });
    clearInterval(iv);
    return { floorY, out };
  });
  const o = r.out;
  console.log('floorY', r.floorY, 'n', o.length, 'groupY min/max', Math.min(...o.map(s => s[2])), Math.max(...o.map(s => s[2])), 'boxMinY min/max', Math.min(...o.map(s => s[3])), Math.max(...o.map(s => s[3])), 'tripY', [...new Set(o.map(s => s[6]))].slice(0, 5));
  console.log(o.filter((s, i) => i % 5 === 0).map(s => s.join(',')).join(' | '));
  console.log('page errors', errors.length);
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
