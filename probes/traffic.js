const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test');
    laSceneEnter();
    window._shots = {}; window._T = { simT: 0, n: 0, maxV: 0, maxA: 0, maxB: 0, lane: [], stops: [], minGap: 1e9, stuck: 0, still: {}, amberGo: 0, amberStop: 0, redRun: 0, sig: { left: 0, right: 0 }, why: {} };
    const snap = (name, cx, cz, h, lx, lz) => {
      if (window._shots[name]) return;
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = camera.clone(); cam.aspect = 1.6; cam.updateProjectionMatrix();
      cam.position.set(cx + LA_ORIGIN.x, h, cz + LA_ORIGIN.z); cam.lookAt(lx + LA_ORIGIN.x, 1, lz + LA_ORIGIN.z); cam.updateMatrixWorld(true);
      renderer.render(scene, cam); window._shots[name] = renderer.domElement.toDataURL('image/png');
      renderer.setSize(sz.x, sz.y, false);
    };
    window._snap = snap;
    const orig = laDrive;
    laDrive = function (W, d, dt) {
      const v0 = d.v, wasLight = d.light && d.light.on ? { st: d.light.state, line: d.light.line, committed: false } : null;
      orig(W, d, dt);
      const T = window._T, k = W.traffic.cars.indexOf(d);
      if (k < 0) return;
      if (k === 0) T.simT += Math.min(dt, 0.25);
      T.n++;
      T.maxV = Math.max(T.maxV, d.v / 1.6);
      const a = (d.v - v0) / Math.max(Math.min(dt, 0.25), 1e-3) / 1.6; T.maxA = Math.max(T.maxA, a); T.maxB = Math.max(T.maxB, -a);
      if (-a > 3.3) T.why[d.why] = (T.why[d.why] || 0) + 1;
      // events, not frames: one each time a car starts braking harder than 3.3 m/s² (ends below 2.5); and the
      // braking while following (car ahead) in bands
      if (-a > 3.3 && !d._hard) { d._hard = true; T.ev = T.ev || {}; T.ev[d.why] = (T.ev[d.why] || 0) + 1;
        if (d.why === 'crossing') {
          const c = d.route.cross.find(x => !x.passed), all = W.traffic.cars.concat(W.traffic.others || []), L = d.light;
          const near = c ? all.filter(o => o !== d && o.pos && Math.hypot(o.pos.x - c.c.x, o.pos.z - c.c.z) < 40).map(o => { const oy = o.car.rotation.y; return { dx: +(o.pos.x - c.c.x).toFixed(1), dz: +(o.pos.z - c.c.z).toFixed(1), v: +((o.v || 0) / 1.6).toFixed(1), fx: +Math.cos(oy).toFixed(2), fz: +(-Math.sin(oy)).toFixed(2), why: o.why }; }) : [];
          const p = laPathAt(d.route.path, d.s, {}), q = laPathAt(d.route.path, d.s + 1, {});
          const ppl = (W.crowd && W.crowd.people || []).filter(pp => c && Math.abs(pp.root.position.x - c.c.x) < LA_ROAD_HALF + 2.5 && Math.abs(pp.root.position.z - c.c.z) < LA_ROAD_HALF + 2.5).length;
          (T.cx = T.cx || []).push({ t: +T.simT.toFixed(1), v0: +(v0 / 1.6).toFixed(2), line_m: L ? +(L.line / 1.6).toFixed(2) : null, st: L && L.state, myDir: [+(q.x - p.x).toFixed(2), +(q.z - p.z).toFixed(2)], near, peopleInZebraArea: ppl });
        }
      }
      else if (-a < 2.5) d._hard = false;
      if (d.why === 'car ahead' && -a > 0.05) { T.fb = T.fb || { lt1: 0, lt2: 0, lt3: 0, ge3: 0 }; const b = -a; T.fb[b < 1 ? 'lt1' : b < 2 ? 'lt2' : b < 3 ? 'lt3' : 'ge3'] += Math.min(dt, 0.25); }
      if (d.signal) T.sig[d.signal]++;
      // lane: offset from the nearest street centre line along its heading, away from corners
      if (d.why !== 'corner' && !d.route.zones.some(z => d.s > z.s0 - 2 && d.s < z.s1 + 2)) {
        const x = d.pos.x, z = d.pos.z, ew = Math.abs(Math.cos(d.car.rotation.y)) > 0.95;
        let off = 1e9; if (ew) W.streets.hs.forEach(h => { if (x > h.a && x < h.b) off = Math.min(off, Math.abs(z - h.z)); }); else W.streets.vs.forEach(v => { if (z > v.a && z < v.b) off = Math.min(off, Math.abs(x - v.x)); });
        if (off < 20 && T.lane.length < 4000) T.lane.push(+(off / 1.6).toFixed(3));
      }
      // stopped at a line: the light then
      if (d.v === 0 && v0 > 0 && d.light.on && d.light.hold && Math.abs(d.light.line) < 1) T.stops.push({ line: +(d.light.line / 1.6).toFixed(3), st: d.light.state, why: d.why });
      // entering a crossing (front passes the stop line) on red without having decided on amber
      if (d.light.on && d.light.line <= 0 && d.light.line > -0.6 && d.v > 0 && d.light.state === 'red' && !d.light.hold) T.redRun++;
      // stuck
      const id = k; T.still[id] = d.v === 0 ? (T.still[id] || 0) + Math.min(dt, 0.25) : 0; if (T.still[id] > 40) T.stuck = Math.max(T.stuck, T.still[id]);
      // gaps to the other cars
      for (const o of W.traffic.cars) if (o !== d) { const dist = Math.hypot(o.pos.x - d.pos.x, o.pos.z - d.pos.z) / 1.6; T.minGap = Math.min(T.minGap, dist); if (Math.cos(o.car.rotation.y - d.car.rotation.y) > 0.7) T.minGapSame = Math.min(T.minGapSame || 1e9, dist); }
      if (d.light.on && d.light.state === 'amber' && d.v === 0 && d.light.hold && !window._shots['amber']) snap('traffic-stopped-at-amber', d.pos.x - 22 * Math.cos(d.car.rotation.y) + 8 * Math.sin(d.car.rotation.y), d.pos.z + 22 * Math.sin(d.car.rotation.y) + 8 * Math.cos(d.car.rotation.y), 9, d.pos.x, d.pos.z), window._shots['amber'] = 1;
      if (d.light.on && d.light.state === 'red' && d.v === 0 && d.light.hold && !window._shots['red']) snap('traffic-stopped-at-red', d.pos.x - 22 * Math.cos(d.car.rotation.y) + 8 * Math.sin(d.car.rotation.y), d.pos.z + 22 * Math.sin(d.car.rotation.y) + 8 * Math.cos(d.car.rotation.y), 9, d.pos.x, d.pos.z), window._shots['red'] = 1;
      if (d.why === 'corner' && d.v > 3 && !window._shots['turn']) snap('traffic-turning', d.pos.x + 14 * Math.sin(d.car.rotation.y), d.pos.z + 14 * Math.cos(d.car.rotation.y), 6, d.pos.x, d.pos.z), window._shots['turn'] = 1;
    };
  });
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(15000);
    const s = await page.evaluate(() => ({ t: window._T.simT, n: window._T.n }));
    console.log('sim s', s.t.toFixed(1), 'samples', s.n);
    if (s.t > 240) break;
  }
  const out = await page.evaluate(() => {
    const T = window._T, L = T.lane.slice().sort((a, b) => a - b);
    const carSpecs = laWorld.traffic.cars.map(d => ({ len_m: +(d.len / 1.6).toFixed(2), vMax: +(d.spec.vMax / 1.6).toFixed(2) }));
    // the model's measurements
    const m = laWorld.traffic.cars[0].car, box = new THREE.Box3();
    m.updateMatrixWorld(true); const r = m.rotation.y; m.rotation.y = 0; m.updateMatrixWorld(true); box.setFromObject(m); m.rotation.y = r; m.updateMatrixWorld(true);
    const size = box.getSize(new THREE.Vector3());
    return { simT: T.simT, maxV: T.maxV, maxA: T.maxA, maxB: T.maxB, hardWhy: T.why, hardEvents: T.ev || {}, crossingEvents: T.cx || [], followBrakeSeconds: T.fb || {}, laneMed: L[L.length >> 1], laneP5: L[Math.floor(L.length * 0.05)], laneP95: L[Math.floor(L.length * 0.95)], laneN: L.length, stops: T.stops, minGap: T.minGap, minGapSameWay_centres_m: T.minGapSame, stuck: T.stuck, redRun: T.redRun, sig: T.sig, carSpecs,
      bbox_m: { len: +(size.x / 1.6).toFixed(2), h: +(size.y / 1.6).toFixed(2), w: +(size.z / 1.6).toFixed(2), bottom: +((box.min.y - m.position.y) / 1.6).toFixed(3) }, shots: window._shots };
  });
  const dir = process.env.OUT;
  for (const [k, v] of Object.entries(out.shots)) if (typeof v === 'string') fs.writeFileSync(path.join(dir, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  delete out.shots;
  fs.writeFileSync(path.join(dir, 'traffic.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ...out, stops: out.stops.length, stopStates: out.stops.reduce((a, s) => (a[s.st + '/' + s.why] = (a[s.st + '/' + s.why] || 0) + 1, a), {}), maxStopLine: Math.max(...out.stops.map(s => Math.abs(s.line))) }));
};
