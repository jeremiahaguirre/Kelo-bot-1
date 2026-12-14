module.exports = async (page) => {
  const r = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    LA_ACTIVITIES.push({ key: 'test:seat', weight: () => 0, run: async W => { await new Promise(r => setTimeout(r, 60000)); } });
    window._laWantActivity = 'test:seat'; laTripTeleport();
    await new Promise(r => setTimeout(r, 8000));
    const out = {};
    const box = () => { keloGroup.updateMatrixWorld(true); let mn = 1e9, mx = -1e9, lowName = ''; const bb = new THREE.Box3(); keloGroup.traverse(o => { if (!o.isMesh || !o.visible) return; const t = o.geometry && o.geometry.type; if (/Plane|Circle|Ring/.test(t || '')) return; bb.setFromObject(o); if (bb.min.y < mn) { mn = bb.min.y; lowName = (o.name || t) + '@' + (o.parent && o.parent.name); } mx = Math.max(mx, bb.max.y); }); return { min: mn, max: mx, lowName }; };
    out.standing = box(); out.standPosY = indoorTrip.pos.y;
    const car = laKuberCar(); laTrip.walkRoot.add(car);
    car.position.set(indoorTrip.pos.x + 6, 0.06, indoorTrip.pos.z); car.rotation.y = 0; car.updateMatrixWorld(true);
    const d = { car, rider: true };
    indoorTrip.pose = () => keloAction('sit');
    let top = -1e9, low = 1e9, ln = ''; for (let i = 0; i < 100; i++) { laKuberSeat(d, 0); await new Promise(r => requestAnimationFrame(r)); if (i > 30) { const b = box(); top = Math.max(top, b.max); if (b.min < low) { low = b.min; ln = b.lowName; } } }
    out.seated = { min: low, max: top, lowest: ln };
    const seatW = { x: car.position.x + LA_KUBER.seat.x, z: car.position.z + LA_KUBER.seat.z };
    out.where = { pos: [indoorTrip.pos.x - car.position.x, indoorTrip.pos.y, indoorTrip.pos.z - car.position.z], group: [keloGroup.position.x - car.position.x, keloGroup.position.y, keloGroup.position.z - car.position.z], rotY: indoorTrip.rotY, groupRotY: keloGroup.rotation.y, seatLocal: [LA_KUBER.seat.x, LA_KUBER.seat.z] };
    // hips (the middle of his bounding box at seat height)
    { const bb = new THREE.Box3().setFromObject(keloGroup); out.where.bboxCentreLocal = [ (bb.min.x + bb.max.x) / 2 - car.position.x, (bb.min.z + bb.max.z) / 2 - car.position.z ]; }
    car.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.wireframe = true; } });
    const light = new THREE.AmbientLight(0xffffff, 1.5); light.layers.enableAll(); scene.add(light);
    const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
    const cam = camera.clone(); cam.aspect = 1.6; cam.updateProjectionMatrix();
    cam.position.set(car.position.x - 0.9, 2.2, car.position.z + 7); cam.lookAt(car.position.x - 0.9, 1.6, car.position.z); cam.updateMatrixWorld(true);
    renderer.render(scene, cam); out.shot = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); out.seatPosY = indoorTrip.pos.y; out.carY = car.position.y;
    out.roofUnderside = car.position.y + LA_CAR_SPECS.van.roof - 0.1; out.floorTop = car.position.y + LA_CAR_SPECS.van.fl; out.seatTop = LA_KUBER.seat.top;
    return out;
  });
  if (r.shot) require('fs').writeFileSync(process.env.OUT + '/seated-side.png', Buffer.from(r.shot.split(',')[1], 'base64')); delete r.shot;
  console.log(JSON.stringify(r));
};
