const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8969, w: 320, h: 180 });
  await page.waitForTimeout(12000);
  const r = await page.evaluate(() => { const v = state.vehicles.find(o => /scooter/i.test(o.name)); const m = vehicleMeshes[v.id];
    const out = []; m.traverse(o => { if (!o.isMesh && !o.isLine && !o.isSprite) return; const b = new THREE.Box3().setFromObject(o); if (b.max.x - b.min.x > 1.5 || b.max.z - b.min.z > 1.5) out.push({ name: o.name, type: o.type, geo: o.geometry && o.geometry.type, params: o.geometry && o.geometry.parameters, vis: o.visible, parent: o.parent && o.parent.name, ud: Object.keys(o.userData || {}), box: [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z].map(n => +n.toFixed(2)), mat: o.material && o.material.type }); });
    return { pos: m.position.toArray(), rot: m.rotation.y, scale: m.scale.toArray(), out }; });
  console.log(JSON.stringify(r));
  await close();
})();
