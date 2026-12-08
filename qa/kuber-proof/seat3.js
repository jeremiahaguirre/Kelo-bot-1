const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._K = {};
    LA_ACTIVITIES.push({ key: 'test:seat', weight: () => 0, run: async W => {
      await laWait(1500);
      const K = LA_KUBER, S = LA_CAR_SPECS.coupe, car = laKuberCar(); laTrip.walkRoot.add(car);
      const p = laHere(); car.position.set(p.x + LA_ORIGIN.x + 6, 0, p.z + LA_ORIGIN.z); car.rotation.y = 0.3;
      const seat = laKuberAt(car, K.seat.x, K.seat.z, 0);
      indoorTrip.pos.x = seat.x + LA_ORIGIN.x; indoorTrip.pos.z = seat.z + LA_ORIGIN.z; indoorTrip.pos.y = car.position.y + K.seat.top - (KELO_LEG_Y - KELO_THIGH_R);
      indoorTrip.rotY = car.rotation.y + Math.PI / 2; indoorTrip.pose = () => keloAction('coupe');
      for (let i = 0; i < 200; i++) { await laWait(200); const c = keloClip.cur; if (c && /^coupe/.test(c.clip.name) && c.t > 0.5) break; }
      // now the car moves (as on a ride): 8 m/s along its heading, him in the seat each frame
      laTrip.kuber = car; const d = { car };
      const meas = () => { car.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), v = new THREE.Vector3(); let lo = 1e9, hi = -1e9, loN = '', hiN = '';
        keloGroup.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return; const pa = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
          for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); if (v.y < lo) { lo = v.y; loN = (o.parent && o.parent.name) || o.name; } if (v.y > hi) { hi = v.y; hiN = (o.parent && o.parent.name) || o.name; } } });
        return { lo: +lo.toFixed(3), hi: +hi.toFixed(3), loN, hiN, walkW: +keloAnim.walkW.toFixed(3), legW: typeof keloIK !== 'undefined' && keloIK.legW !== undefined ? +keloIK.legW.toFixed(3) : null, legX: +keloLeftLeg.rotation.x.toFixed(3), knee: +keloLeftKnee.rotation.x.toFixed(3), bodyX: +keloBody.rotation.x.toFixed(3), gy: +(keloGroup.position.y - indoorTrip.pos.y).toFixed(3), clip: keloClip.cur && keloClip.cur.clip.name };
      };
      window._M = { still: meas() };
      let last = performance.now(); const samples = [];
      const tick = () => { const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now; car.position.x += Math.cos(car.rotation.y) * 12.8 * dt; car.position.z -= Math.sin(car.rotation.y) * 12.8 * dt; laKuberSeat(d, car.rotation.y); };
      W.ticks.push(tick);
      for (let i = 0; i < 25; i++) { await laWait(400); samples.push(meas()); }
      W.ticks.splice(W.ticks.indexOf(tick), 1); laTrip.kuber = null;
      window._M.moving = samples;
      const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(); car.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true);
      const b = new THREE.Box3(), v = new THREE.Vector3(); let topMesh = null, topY = -1e9;
      keloGroup.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return; const pa = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); b.expandByPoint(v); if (v.y > topY) { topY = v.y; topMesh = o.name || o.parent && o.parent.name || o.geometry.type; } } });
      const r = x => +x.toFixed(3);
      window._K = { clip: keloClip.cur && keloClip.cur.clip.name, w: r(keloClip.w), mode: keloAnim.mode, riding: !!state.riding, walking: !!state.isWalking,
        legX: r(keloLeftLeg.rotation.x), kneeX: r(keloLeftKnee.rotation.x), bodyX: r(keloBody.rotation.x), headX: r(keloHead ? keloHead.rotation.x : NaN),
        groupY: r(keloGroup.position.y - indoorTrip.pos.y), grpRotX: r(keloGroup.rotation.x),
        carFrame: { x0: r(b.min.x), x1: r(b.max.x), y0: r(b.min.y), y1: r(b.max.y), z0: r(b.min.z), z1: r(b.max.z) }, topMesh, roofInner: r(S.roof - 0.1), floor: S.fl };
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 45; cam.updateProjectionMatrix();
      const at = q => { const c = Math.cos(car.rotation.y), sn = Math.sin(car.rotation.y); return [car.position.x + c * q[0] + sn * q[2], car.position.y + q[1], car.position.z - sn * q[0] + c * q[2]]; };
      car.userData.kuber.door.rotation.y = 1.1;
      cam.position.set(...at([K.seat.x + 0.2, 1.6, 5.5])); cam.lookAt(...at([K.seat.x - 0.1, 1.2, K.seat.z])); cam.updateMatrixWorld(true);
      renderer.render(scene, cam); window._K.shot = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false);
      window._K.done = 1;
    } });
    window._laWantActivity = 'test:seat'; laTripTeleport();
  });
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(4000); const k = await page.evaluate(() => window._K.done); if (k) break; }
  const k = await page.evaluate(() => window._K);
  if (k.shot) fs.writeFileSync(path.join(process.env.OUT, 'seat-door-open.png'), Buffer.from(k.shot.split(',')[1], 'base64'));
  delete k.shot; console.log(JSON.stringify(await page.evaluate(() => window._M)));
};
