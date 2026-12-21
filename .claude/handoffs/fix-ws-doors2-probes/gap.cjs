const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8986, w: 240, h: 160 });
  await page.waitForTimeout(12000);
  console.log(JSON.stringify(await page.evaluate(() => {
    decideNextAction = async () => {};
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); renderVehicles3D(); }
    const W = (d, along, across) => { const v = new THREE.Vector3(); if (d.along === 'x') v.set(d.c + along, d.y0 || 0, d.p + d.out * across); else v.set(d.p + d.out * across, d.y0 || 0, d.c + along); return d.host.localToWorld(v); };
    const m = vehicleMeshes[theForklift().id], box = wsDoorBodyBox(m), out = { box };
    const leafBand = d => { const was = d.open; const c = wsDoorCollider(d); const o = {}; const a = c ? c.q.map(p => wsDoorLocal(d, new THREE.Vector3(p.x, 0, p.z), o).across) : []; return [Math.min(...a), Math.max(...a)].map(v => +v.toFixed(3)); };
    out.bands = WS_DOOR_LIST.filter(d => d.kind === 'roll').map(d => d.name.slice(0, 30) + ' ' + JSON.stringify(leafBand(d)) + ' w' + d.w);
    for (const [run, other] of [['Hangar rear door', /^NORTH BUILDING.*front/], [/^NORTH BUILDING.*front/, 'Hangar rear door']]) {
      const d = WS_DOOR_LIST.find(x => typeof run === 'string' ? x.name === run : run.test(x.name)), e = WS_DOOR_LIST.find(x => typeof other === 'string' ? x.name === other : other.test(x.name));
      const a = W(d, 0, 6), b = W(d, 0, -5), ry = Math.atan2(-(b.z - a.z), b.x - a.x) + Math.PI;
      m.position.set(a.x, a.y, a.z); m.rotation.y = ry; m.updateWorldMatrix(true, true);
      const f = wsDoorFoot(e, m, box, {});
      out[d.name.slice(0, 20)] = { parkedAt: [+a.x.toFixed(2), +a.z.toFixed(2)], otherDoor: e.name.slice(0, 30), aMin: +f.aMin.toFixed(2), aMax: +f.aMax.toFixed(2), gap: +f.gap.toFixed(3), otherW: e.w, beam: wsDoorBeamSees(e) };
    }
    return out;
  }), null, 1));
  console.log('page errors', errors.length); await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
