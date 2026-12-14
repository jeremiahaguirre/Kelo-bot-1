// Yard B1 live: Kelo drives his pickup out of its yard bay (the other three bays occupied) to the Post Office,
// then back into the bay, with the game's own driving (driveVehicle: route + manoeuvre). Every drawn frame of the
// truck is checked: its footprint with a 0.5 u margin against the world's obstacles, the water and the parked ones.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/yarddrive'; fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors } = await open({ w: 800, h: 500 });
  await page.waitForTimeout(15000);
  const setup = await page.evaluate(() => {
    state.vehicles = (state.vehicles || []).filter(v => { const t = vehicleTypeFor(v.name); return t && (t.mode === 'water' || t.mode === 'air'); });
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' });
    const v = registerVehicle('A pickup truck');
    const others = [['oA', 'A boat trailer'], ['oB', 'A snowmobile trailer'], ['oC', 'A bicycle']];
    YARD_SLOTS.filter(s => Math.hypot(s[0] - v.x, s[1] - v.z) > 0.5).forEach((s, i) => state.vehicles.push({ id: others[i][0], name: others[i][1], kind: (vehicleTypeFor(others[i][1]) || {}).kind, x: s[0], z: s[1], rotY: s[2], load: 0, fuel: 5, wear: 0 }));
    renderVehicles3D();
    window.__P = []; let last = null;
    keloEveryFrame(() => { const m = vehicleMeshes[v.id]; if (!m) return; const p = [m.position.x, m.position.z, m.rotation.y]; if (!last || p.some((q, k) => Math.abs(q - last[k]) > 1e-4)) { window.__P.push(p); last = p; } });
    return { v: [v.id, v.x, v.z, v.rotY], slots: YARD_SLOTS, others: state.vehicles.filter(o => /^o[ABC]$/.test(o.id)).map(o => [o.name, o.x, o.z]) };
  });
  log('setup', JSON.stringify(setup));
  const res = await page.evaluate(async () => {
    const v = state.vehicles.find(x => /pickup/i.test(x.name)), home = [v.x, v.z, v.rotY];
    // (wait for him to be free, then the trip: his own driving, both ways)
    const t0 = Date.now();
    while (!((typeof keloIsFree === 'function' ? keloIsFree() : true) && !state.isWalking) && Date.now() - t0 < 600000) await new Promise(r => setTimeout(r, 300));
    state.isBusy = true;
    const out = { home };
    try {
      await driveVehicle(v, { x: 13.0, z: 7.5 }, 'Driving the pickup to the Post Office');
      out.atPO = [+v.x.toFixed(2), +v.z.toFixed(2)];
      out.framesOut = window.__P.length;
      await driveVehicle(v, { x: home[0], z: home[1] }, 'Bringing the pickup home to its bay');
      out.back = [+v.x.toFixed(2), +v.z.toFixed(2), +v.rotY.toFixed(3)];
    } catch (e) { out.err = String(e).slice(0, 200); }
    state.isBusy = false;
    if (state.riding) out.stillRiding = state.riding;
    return out;
  });
  log('drive', JSON.stringify(res));
  const chk = await page.evaluate(() => {
    const v = state.vehicles.find(x => /pickup/i.test(x.name)), m = vehicleMeshes[v.id], me = drvSize(v, m), M = 0.5;
    const others = drvOtherVehicles(me);
    let hits = 0, first = [], n = 0;
    window.__P.forEach(([x, z, ry], k) => {
      n++;
      const a = ry, fx = Math.cos(a), fz = -Math.sin(a), sx = Math.sin(a), sz = Math.cos(a);
      for (let u = -me.len / 2 - M; u <= me.len / 2 + M + 1e-6; u += 0.4) for (let c = -me.half - M; c <= me.half + M + 1e-6; c += 0.35) {
        const edge = Math.abs(u) > me.len / 2 - 1e-6 || Math.abs(c) > me.half - 1e-6;
        const X = x + fx * (u + (me.cx || 0)) + sx * c, Z = z + fz * (u + (me.cx || 0)) + sz * c;
        let why = null;
        if (!edge && getIslandGroundHeight(X, Z) < WATER_LEVEL + 0.02) why = 'water';
        for (const o of worldObstacles) if (!why && Math.abs(o.x - X) < 12 && Math.abs(o.z - Z) < 12 && obstacleProbe(o, X, Z).d < 0) why = 'obstacle@' + o.x.toFixed(1) + ',' + o.z.toFixed(1);
        for (const ob of others) if (!why && drvInBox(ob, X, Z, 0)) why = 'parked ' + ob.v.name;
        if (why) { hits++; if (first.length < 4) first.push([k, why, X.toFixed(1), Z.toFixed(1)]); }
      }
    });
    const inYard = window.__P.filter(([x, z]) => inParkingArea(x, z, 1)).length;
    return { frames: n, inYard, hits, first, me: { len: +me.len.toFixed(2), wid: +(2 * me.half).toFixed(2) } };
  });
  log('check', JSON.stringify(chk));
  log('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL', e.stack); process.exit(1); });
