const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT });
  await page.waitForTimeout(15000);
  const r = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    buildNorthBuilding3D();
    const def = WORKSHOP_MACHINES.taurus, m = northMachineModel('taurus');
    m.updateMatrixWorld(true);
    const box = o => { const b = new THREE.Box3().setFromObject(o); return { min: [b.min.x, b.min.y, b.min.z].map(v => +v.toFixed(3)), max: [b.max.x, b.max.y, b.max.z].map(v => +v.toFixed(3)) }; };
    const u = m.userData;
    // the table: the castIron box (largest flat child at y 0.12)
    const meshes = []; m.traverse(o => { if (o.isMesh) meshes.push(o); });
    const pd = northBuildingPD().find(q => q.key === 'A1'), pw = northBuildingToWorld(pd.x, pd.z);
    const S = WORKSHOP_SITE, drop = flPoseForLoad({ x: pw.x - S.x, z: pw.z - S.z }, pd.ry), at = flLoadAt(drop);
    return { FORKLIFT_SCALE, FL_SIZE, FL_MARGIN, def: { at: def.at, size: def.size, floor: def.floor }, NB: { x: NORTH_BUILDING.x, z: NORTH_BUILDING.z, floors: NORTH_BUILDING.floors, aisle: NORTH_BUILDING.aisles[0] },
      pd, pdWorld: pw, drop: { x: drop.x + S.x, z: drop.z + S.z, ry: drop.ry }, loadAt: { x: at.x + S.x, z: at.z + S.z },
      modelBox: box(m), work: u.work ? box(u.work) : null, gantry: u.gantry ? box(u.gantry) : null, scale: [m.scale.x, m.scale.y, m.scale.z], pos: [m.position.x, m.position.y, m.position.z],
      padY: WORKSHOP_PAD_Y, casting: WORKSHOP_SUPPLIES.bigCasting, nMeshes: meshes.length,
      obstacles: (typeof northFloorObstacles === 'function' ? northFloorObstacles(1) : []).filter(o => /GM|Haas|taurus/i.test(o.flWhat || o.what || '')).slice(0, 4) };
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await close();
})().catch(e => { console.error(e); process.exit(1); });
