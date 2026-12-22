// The low-loader live: its Blender trailer applied (glbModel), and the telescope's stages where ll.llExt puts them.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ port: 8972, seed: 42 });
  const r = await g.page.evaluate(async () => {
    state.toolInventory.push('A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer');
    const ll = registerVehicle('A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer'); renderVehicles3D();
    for (let i = 0; i < 200 && !(vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData.glbModel); i++) await new Promise(r => setTimeout(r, 100));
    const m = vehicleMeshes[ll.id], u = m.userData, V = new THREE.Vector3();
    const rearAt = () => { u.ramps.updateMatrixWorld(true); u.ramps.getWorldPosition(V); return Math.hypot(V.x - m.position.x, V.z - m.position.z) / 1.6; };
    const vis = () => { let n = 0; u.deck_ext2.traverse(o => { if (o.isMesh && o.visible && o.userData.vglb) n++; }); return n; };
    const out = { glb: u.glbModel || null, glbMeshesOnStage2: vis() };
    for (const e of [0, 5, 10, 0]) { ll.llExt = e; await new Promise(r => setTimeout(r, 400)); out['rampHinge@' + e] = +rearAt().toFixed(3); }
    return out;
  });
  console.log(JSON.stringify(r)); console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
