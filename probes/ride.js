const fs = require('fs'), path = require('path');
const FROM = process.env.FROM || 'bank', TO = process.env.TO || 'starLane';
module.exports = async (page, shot) => {
  await page.setViewportSize({ width: 560, height: 350 });
  await page.evaluate(async ({ FROM, TO }) => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test');
    laSceneEnter();
    window._log = []; window._shots = {}; window._ev = [];
    LA_ACTIVITIES.push({ key: 'test:kuber', weight: () => 0, run: async W => { await laGoTo(FROM, W, { walkOnly: true }); window._ev.push(['atStart', performance.now()]); const r = await laGoTo(TO, W, { kuber: true }); window._ev.push(['done', performance.now(), r]); } });
    window._laWantActivity = 'test:kuber';
    laTripTeleport();
    const snap = (name, d, back, side, up) => {
      if (window._shots[name]) return;
      const car = d.car, yaw = car.rotation.y, fx = Math.cos(yaw), fz = -Math.sin(yaw), rx = Math.sin(yaw), rz = Math.cos(yaw);
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = camera.clone(); cam.aspect = 1.6; cam.updateProjectionMatrix();
      cam.position.set(car.position.x - fx * back + rx * side, up, car.position.z - fz * back + rz * side);
      cam.lookAt(car.position.x + fx * 3, 1.2, car.position.z + fz * 3);
      cam.updateMatrixWorld(true);
      renderer.render(scene, cam);
      window._shots[name] = renderer.domElement.toDataURL('image/png');
      renderer.setSize(sz.x, sz.y, false);
    };
    // a shot from a spot in the car's own frame (+x ahead, +z the kerb side) at a spot in it
    const snapL = (name, d, c, l) => {
      if (window._shots[name]) return;
      const car = d.car, at = (q) => { const cc = Math.cos(car.rotation.y), sn = Math.sin(car.rotation.y); return [car.position.x + cc * q[0] + sn * q[2], car.position.y + q[1], car.position.z - sn * q[0] + cc * q[2]]; };
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix();
      cam.position.set(...at(c)); cam.lookAt(...at(l)); cam.updateMatrixWorld(true);
      renderer.render(scene, cam); window._shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false);
    };
    window._clip = { inMaxTop: -1e9, outMaxTop: -1e9, inSamples: 0, outSamples: 0 };
    const t0 = performance.now(); let lastP = null, lastRoute = null, routeNo = 0, rideDone = false, doorOpens = 0, lastDoor = 0;
    const orig = laDrive; let acc = 0, simT = 0, frames = 0, wall0 = performance.now();
    window._fps = () => frames / ((performance.now() - wall0) / 1000);
    laDrive = function (W, d, dt) { const pv = d.v; orig(W, d, dt); d._pv = pv; window._dt = Math.min(dt, 0.25); if (!W.kuberDrives || !W.kuberDrives.includes(d)) return; frames++; acc += Math.min(dt, 0.25); simT += Math.min(dt, 0.25); if (acc >= 0.1) { acc -= 0.1; sample(d); } };
    const sample = d => {
      const W = laWorld;
      if (!d || !d.route) return;
      const car = d.car, x = car.position.x - LA_ORIGIN.x, z = car.position.z - LA_ORIGIN.z;
      let off = 1e9; W.streets.hs.forEach(st => { if (x > st.a - 12 && x < st.b + 12) off = Math.min(off, Math.abs(z - st.z)); });
      W.streets.vs.forEach(st => { if (z > st.a - 12 && z < st.b + 12) off = Math.min(off, Math.abs(x - st.x)); });
      let travel = null; if (lastP && Math.hypot(x - lastP.x, z - lastP.z) > 0.01) travel = Math.atan2(-(z - lastP.z), x - lastP.x);
      let dy = travel === null ? null : car.rotation.y - travel; if (dy !== null) { while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; }
      lastP = { x, z };
      const door = car.userData.kuber.door.rotation.y;
      if (door > 1.0 && lastDoor <= 1.0) doorOpens++;
      lastDoor = door;
      if (d.route !== lastRoute) { lastRoute = d.route; routeNo++; }
      const phase = routeNo === 1 ? 'approach' : routeNo === 3 ? 'away' : (laTrip.kuber ? 'ride' : 'boarding/alighting');
      if (laTrip.kuber) rideDone = true;
      const L = d.light && d.light.on !== false ? d.light : null;
      let fit = null;
      if (laTrip.kuber && d.rider) {
        // every vertex of him in the car's own frame (as it is drawn), against its floor and roof lining
        car.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(); let lo = 1e9, hi = -1e9;
        keloGroup.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const pa = o.geometry.attributes.position; m4.multiplyMatrices(inv, o.matrixWorld);
          for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m4); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } });
        const S = LA_CAR_SPECS.coupe;
        fit = { headroom: +((S.roof - 0.1 - hi) / 1.6).toFixed(3), feetAboveFloor: +((lo - S.fl) / 1.6).toFixed(3), carY: +car.position.y.toFixed(3), rootY: +(laTrip.walkRoot ? laTrip.walkRoot.position.y : 0).toFixed(3), seatOff: 0, faceErr: 0 };
      }
      window._log.push({ fit, t: +simT.toFixed(2), wall: +((performance.now() - t0) / 1000).toFixed(2), ph: phase, s: +d.s.toFixed(2), len: +d.route.path.len.toFixed(1), v: +(d.v / 1.6).toFixed(2), a: +((d.v - (d._pv === undefined ? d.v : d._pv)) / Math.max(1e-3, window._dt || 0.25) / 1.6).toFixed(2), x: +x.toFixed(2), z: +z.toFixed(2), centre_m: +(off / 1.6).toFixed(2), kerbGap_m: +((LA_ROAD_HALF - off - LA_KUBER.w / 2) / 1.6).toFixed(2), yawErr: dy === null ? null : +dy.toFixed(3), yawTan: (() => { const a = laPathAt(d.route.path, Math.max(0, d.s - 0.05), {}), b = laPathAt(d.route.path, Math.min(d.route.path.len, d.s + 0.05), {}); if (Math.hypot(b.x - a.x, b.z - a.z) < 0.01) return null; let e = car.rotation.y - Math.atan2(-(b.z - a.z), b.x - a.x); while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; return +e.toFixed(3); })(), brake: d.braking, why: d.why, door: +door.toFixed(2), light: L ? { red: L.red, hold: L.hold, line_m: +(L.line / 1.6).toFixed(2), ns: W.signalNsGo } : null, title: state.moodTitle });
      // shots
      if (phase === 'approach' && d.s > d.route.path.len * 0.8) snap('1-arriving', d, -16, 7, 3.5);
      if (doorOpens === 1 && door > 1.05 && !d.rider) snap('2-door-open', d, 7, 9, 3.2);
      // getting in and out: his top while he is inside the body's side (car frame), against the roof
      const kc = keloClip.cur, K = LA_KUBER, S2 = LA_CAR_SPECS.coupe;
      if (kc && (kc.clip.name === 'getInCoupe' || kc.clip.name === 'getOutCoupe')) {
        const cc = Math.cos(car.rotation.y), sn = Math.sin(car.rotation.y), lx = keloGroup.position.x - car.position.x, lz = keloGroup.position.z - car.position.z, kz = sn * lx + cc * lz;
        keloGroup.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(keloGroup, true);
        const key = kc.clip.name === 'getInCoupe' ? 'in' : 'out';
        if (kz < S2.W / 2 - 0.1) { window._clip[key + 'MaxTop'] = Math.max(window._clip[key + 'MaxTop'], +((bb.max.y - car.position.y) / 1.6).toFixed(3)); window._clip[key + 'Samples']++; }
        if (key === 'in' && kc.t > 0.7) snapL('2-getting-in', d, [K.seat.x - 1.2, 1.9, 6.2], [K.seat.x, 1.2, 1.0]);
        if (key === 'out' && kc.t > 0.6) snapL('5-getting-out', d, [K.seat.x - 1.2, 1.9, 6.2], [K.seat.x, 1.2, 1.0]);
      }
      if (laTrip.kuber && d.rider && door < 0.02 && kc && /^coupe/.test(kc.clip.name)) snapL('3-seated-side-roof-on', d, [K.seat.x + 0.4, 1.9, 7.5], [K.seat.x - 0.1, 1.5, K.seat.z]);
      if (phase === 'ride' && d.v > 14 && !window._shots['4-driving-in-lane']) snap('4-driving-in-lane', d, 16, 0, 6);
      if (phase === 'ride' && d.v === 0 && L && L.red && L.hold && L.line < 4) snap('4b-stopped-at-red', d, 14, -3, 7);
      if (doorOpens === 2 && door > 1.1) snap('5b-dropoff-at-kerb', d, 7, 9, 3.2);
      if (phase === 'away' && d.s > 25) snap('6-driving-away', d, 14, 6, 4);
    };
  }, { FROM, TO });
  let last = '';
  for (let i = 0; i < 600; i++) {
    await page.waitForTimeout(1000);
    const s = await page.evaluate(() => ({ ev: window._ev, t: state.moodTitle, did: laLifeNow.did[0], n: window._log.length, fps: window._fps().toFixed(1) }));
    const line = JSON.stringify([s.t.replace(/about \d+s/, ''), s.ev.length]); if (line !== last) console.log(i, line, s.n, 'fps', s.fps); last = line;
    if (s.ev.some(e => e[0] === 'done')) { await page.waitForTimeout(500); break; }
  }
  const out = await page.evaluate(() => ({ log: window._log, shots: window._shots, ev: window._ev, clip: window._clip }));
  console.log('clip', JSON.stringify(out.clip));
  const dir = process.env.OUT;
  fs.writeFileSync(path.join(dir, 'ride-log.json'), JSON.stringify(out.log));
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(dir, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log('events', JSON.stringify(out.ev), 'samples', out.log.length, 'shots', Object.keys(out.shots).join(','));
};
