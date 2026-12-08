module.exports = async (page) => {
  await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._G = { rows: [] };
    LA_ACTIVITIES.push({ key: 'test:getin', weight: () => 0, run: async W => {
      state.riding = null; state.ridingMode = null; await laWait(1500);
      const K = LA_KUBER, S = LA_CAR_SPECS.coupe, car = laKuberCar(); laTrip.walkRoot.add(car);
      const p = laHere(); car.position.set(p.x + LA_ORIGIN.x + 4, 0.06, p.z + LA_ORIGIN.z - 3); car.rotation.y = 0;
      const kerbEdge = LA_ROAD_HALF + 0.35 - K.kerbOff, step = laKuberAt(car, K.seat.x, kerbEdge, LA_CURB);
      indoorTrip.pos.x = step.x + LA_ORIGIN.x; indoorTrip.pos.z = step.z + LA_ORIGIN.z; indoorTrip.pos.y = LA_CURB; await laWait(1500);
      car.userData.kuber.door.rotation.y = K.door.open;
      const rec = () => { car.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(); let hi = -1e9, hiZ = 0, minZ = 1e9;
        keloGroup.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const pa = o.geometry.attributes.position; m4.multiplyMatrices(inv, o.matrixWorld);
          for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m4); if (v.y > hi) { hi = v.y; hiZ = v.z; } } });
        const c = keloClip.cur; const g = new THREE.Vector3().copy(keloGroup.position).applyMatrix4(inv);
        window._G.rows.push([c ? c.clip.name : '-', c ? +c.t.toFixed(2) : 0, +g.z.toFixed(2), +hi.toFixed(3), +hiZ.toFixed(2)]); };
      const tick = () => rec(); W.ticks.push(tick);
      await laKuberTurn(car.rotation.y);
      const seat = laKuberAt(car, K.seat.x, K.seat.z, 0);
      indoorTrip.pos.x = seat.x + LA_ORIGIN.x; indoorTrip.pos.z = seat.z + LA_ORIGIN.z; indoorTrip.pos.y = car.position.y + K.seat.top - (KELO_LEG_Y - KELO_THIGH_R);
      indoorTrip.rotY = car.rotation.y + Math.PI / 2; indoorTrip.pose = () => keloAction('coupe');
      await laKuberSeatClip('in'); await laWait(1500);
      W.ticks.splice(W.ticks.indexOf(tick), 1); window._G.done = 1; window._G.roofInner = S.roof - 0.1; window._G.hw = S.W / 2;
    } });
    window._laWantActivity = 'test:getin'; laTripTeleport();
  });
  for (let i = 0; i < 80; i++) { await page.waitForTimeout(4000); if (await page.evaluate(() => window._G.done)) break; }
  const g = await page.evaluate(() => window._G);
  console.log('roofInner', g.roofInner, 'hw', g.hw);
  g.rows.filter(r => r[0] !== '-' ).forEach(r => console.log(r.join(' ')));
};
