// Door colliders, live (Playwright, fixed 100 ms clock, drawing stubbed). A hit: the body (Kelo's shoulders 0.34 each
// side, or a vehicle's drawn footprint, wsDoorBodyBox) overlaps the door leaf's drawn bounds (measured here from its
// meshes) while the door is not fully open. Runs: Kelo out->in->out through all 18 doors (indoorTrip), the forklift
// through every roll-up door (forkliftDrivePoses), a pickup through the garage hall's bay 1 (wnDriveAlong, as
// garageHallVisit's drive-through), and Kelo's own outdoor walk (keloWalkStep) into the north building's front door.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8982, w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  await page.evaluate(() => {
    renderer.render = () => {};
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    window.__W = (d, along, across) => { const v = new THREE.Vector3(); if (d.along === 'x') v.set(d.c + along, d.y0 || 0, d.p + d.out * across); else v.set(d.p + d.out * across, d.y0 || 0, d.c + along); return d.host.localToWorld(v); };
    window.__leaf = d => { const part = d.part, b = new THREE.Box3(), q = new THREE.Box3(), inv = new THREE.Matrix4(), mx = new THREE.Matrix4(); part.updateWorldMatrix(true, true); inv.copy(part.matrixWorld).invert();
      part.traverse(c => { if (c.isMesh) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b.union(q.copy(c.geometry.boundingBox).applyMatrix4(mx.multiplyMatrices(inv, c.matrixWorld))); } });
      return [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => { const v = new THREE.Vector3(x, (b.min.y + b.max.y) / 2, z).applyMatrix4(part.matrixWorld); return { x: v.x, z: v.z }; }); };
    window.__qd = (q, x, z) => { let ins = true, best = Infinity, sg = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], vx = b.x - a.x, vz = b.z - a.z, cr = vx * (z - a.z) - vz * (x - a.x); if (cr) { const s = Math.sign(cr); if (!sg) sg = s; else if (s !== sg) ins = false; } const u = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz))); best = Math.min(best, Math.hypot(x - a.x - vx * u, z - a.z - vz * u)); } return ins ? 0 : best; };
    window.__meet = (a, b) => { for (const P of [a, b]) for (let i = 0; i < 4; i++) { const p = P[i], n = P[(i + 1) % 4], ax = -(n.z - p.z), az = n.x - p.x; const pa = a.map(c => c.x * ax + c.z * az), pb = b.map(c => c.x * ax + c.z * az); if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false; } return true; };
    window.__foot = m => { m.updateWorldMatrix(true, false); const B = wsDoorBodyBox(m); return [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]].map(([x, z]) => { const v = m.localToWorld(new THREE.Vector3(x, 0, z)); return { x: v.x, z: v.z }; }); };
    window.__hits = {}; window.__frames = {};
    window.__check = who => {
      WS_DOOR_LIST.forEach(d => {
        if (!(d.open < 1)) return;
        const k = who.name + ' | ' + d.name, o = {};
        let hit;
        if (who.kelo) { const h = wsDoorLocal(d, keloGroup.position, o); if (h.y < -1.5 || h.y > d.h) return; hit = __qd(__leaf(d), keloGroup.position.x, keloGroup.position.z) < 0.34; }
        else { const m = who.mesh; const h = wsDoorLocal(d, m.position, o); if (h.y < -1.5 || h.y > d.h) return; hit = __meet(__foot(m), __leaf(d)); }
        if (hit) { __hits[k] = (__hits[k] || 0) + 1; (window.__hitLog = window.__hitLog || []).push([k.slice(0, 40), +d.open.toFixed(2), +keloGroup.position.x.toFixed(2), +keloGroup.position.z.toFixed(2), +state.botPos.x.toFixed(2), +state.botPos.z.toFixed(2), state.riding, indoorTrip.active, performance.now() | 0]); }
      });
    };
    keloEveryFrame(() => { if (window.__who) { __check(window.__who); __frames[__who.name] = (__frames[__who.name] || 0) + 1; } });
  });
  const run = async ms => { for (let t = 0; t < ms; t += 100) await page.clock.runFor(100); };
  const names = await page.evaluate(() => WS_DOOR_LIST.map(d => d.name + '|' + d.kind));
  const out = [];
  const sum = (pre) => page.evaluate(pre => Object.entries(__hits).filter(([k]) => k.startsWith(pre)).reduce((n, [, v]) => n + v, 0), pre);
  for (let i = 0; i < (process.env.SKIP ? 0 : names.length); i++) {
    await page.evaluate(i => {
      const d = WS_DOOR_LIST[i], a = __W(d, 0, 4.5), b = __W(d, 0, -3.0);
      indoorTrip.active = true; indoorTrip.site = null; indoorTrip.pos = { x: a.x, y: a.y, z: a.z }; indoorTrip.lastT = null; window.__who = { name: 'kelo', kelo: true };
      window.__wd = false; tripWalk([{ x: b.x, y: b.y, z: b.z }, { x: a.x, y: a.y, z: a.z }]).then(() => { __wd = true; });
    }, i);
    for (let t = 0; t < 40000; t += 500) { await run(500); if (await page.evaluate(() => __wd)) break; }
    await run(6500);
    out.push(await page.evaluate(i => { const d = WS_DOOR_LIST[i]; window.__who = null; return { door: d.name, mover: 'kelo walk', done: __wd, hits: __hits['kelo | ' + d.name] || 0, shutAfter: +d.open.toFixed(3) }; }, i));
  }
  await page.evaluate(() => { indoorTrip.active = false; indoorTrip.path = null; workshopTrip.active = true; });
  for (let i = 0; i < (process.env.SKIP ? 0 : names.length); i++) {
    if (!names[i].endsWith('|roll')) continue;
    await page.evaluate(i => {
      const d = WS_DOOR_LIST[i], S = WORKSHOP_SITE, a = __W(d, 0, 6), b = __W(d, 0, -5), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
      const m = vehicleMeshes[theForklift().id]; m.position.set(a.x, a.y, a.z); m.rotation.y = ry; window.__who = { name: 'forklift', mesh: m }; window.__fd = false;
      const P = p => ({ x: p.x - S.x, z: p.z - S.z, ry });
      forkliftDrivePoses(theForklift(), [P(a), P(b)], true).then(() => forkliftDrivePoses(theForklift(), [{ ...P(b), ry: ry + Math.PI }, { ...P(a), ry: ry + Math.PI }], true)).then(() => { __fd = true; }, e => { __fd = 'ERR ' + e.message; });
    }, i);
    for (let t = 0; t < 60000; t += 500) { await run(500); if (await page.evaluate(() => __fd)) break; }
    await run(6500);
    out.push(await page.evaluate(i => { const d = WS_DOOR_LIST[i]; window.__who = null; return { door: d.name, mover: 'forklift', done: __fd, hits: __hits['forklift | ' + d.name] || 0, shutAfter: +d.open.toFixed(3) }; }, i));
  }
  await page.evaluate(() => { workshopTrip.active = false; });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof keloIsFree === 'function' ? keloIsFree() : !state.isBusy)) break; await run(1000); }
  await page.evaluate(s => { window.__start = s; }, process.env.START || 6);
  // Kelo's own walk (not a trip) into the north building's front door
  out.push(await page.evaluate(() => {
    const d = WS_DOOR_LIST.find(x => /^NORTH BUILDING/.test(x.name) && /front/.test(x.name)), a = __W(d, 0, +(window.__start || 6)), b = __W(d, 0, -3);
    state.riding = null; state.botPos = { x: a.x, z: a.z }; state.targetPos = { x: a.x, z: a.z };
    window.__ob = b; window.__od = d.name; return { start: a, target: b };
  }));
  await run(3000);   // (his drawn body settles where he was put before the walk is measured)
  await page.evaluate(() => { window.__blk = 0; const f = wsDoorKeloStepBlocked; wsDoorKeloStepBlocked = (a, b) => { const r = f(a, b); if (r) __blk++; return r; }; if (window.__start < 3) { const d = WS_DOOR_LIST.find(x => x.name === __od); d.open = 0; d.want = 0; d.seenAt = -1e9; wsDoorPose(d); } state.targetPos = { x: __ob.x, z: __ob.z }; window.__who = { name: 'outdoor', kelo: true }; });
  let reached = false, t0 = 0;
  for (let t = 0; t < 30000; t += 500) { await run(500); t0 = t; if (process.env.TRACE && t % 500 === 0 && t < 4000) console.log('ow', t, await page.evaluate(() => JSON.stringify({ b: state.botPos, tg: state.targetPos, w: state.isWalking, busy: state.isBusy, trip: indoorTrip.active, blk: __blk, mood: state.moodTitle, path: (typeof currentPath !== 'undefined' ? currentPath.length : -1), open: WS_DOOR_LIST.find(d => /NORTH BUILDING/.test(d.name) && /front/.test(d.name)).open }))); reached = await page.evaluate(() => Math.hypot(state.botPos.x - __ob.x, state.botPos.z - __ob.z) < 1.0); if (reached) break; }
  out.push(await page.evaluate(([reached, t]) => { window.__who = null; return { mover: 'kelo outdoor walk', door: __od, reached, ms: t, hits: Object.entries(__hits).filter(([k]) => k.startsWith('outdoor')) }; }, [reached, t0]));
  // A pickup through the garage hall's bay 1 (front door in, back door out), as garageHallVisit's drive-through
  out.push(await page.evaluate(async () => {
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' });
    const v = registerVehicle('A pickup truck'); renderVehicles3D();
    const bay = garageHallBays().find(b => b.key === 'g1'), G = GARAGE_HALL;
    v.x = bay.front.x; v.z = bay.front.z; v.rotY = -Math.PI / 2; renderVehicles3D();
    const m = vehicleMeshes[v.id];
    window.__who = { name: 'pickup', mesh: m }; window.__pd = false; window.__pv = v;
    garageHallVisit(v, null, bay, { through: true }).then(r => { __pd = JSON.stringify(r); }, e => { __pd = 'ERR ' + e.message; });
    return { mesh: !!m, box: wsDoorBodyBox(m) };
  }));
  for (let t = 0; t < 120000; t += 500) { await run(500); if (process.env.TRACE && t % 2000 === 0) console.log('pk', t, await page.evaluate(() => JSON.stringify({ b: state.botPos, m: vehicleMeshes[__pv.id].position, r: state.riding, open: WS_DOOR_LIST.filter(d => /GARAGE HALL/.test(d.name) && /-12/.test(d.name)).map(d => +d.open.toFixed(2)) }))); if (await page.evaluate(() => __pd)) break; }
  out.push(await page.evaluate(() => { const v = __pv, bay = garageHallBays().find(b => b.key === 'g1'); window.__who = null; const r = { mover: 'pickup', done: __pd, hits: Object.entries(__hits).filter(([k]) => k.startsWith('pickup')), endGap: +Math.hypot(v.x - bay.back.x, v.z - bay.back.z).toFixed(3) }; return r; }));
  out.forEach(r => console.log(JSON.stringify(r)));
  console.log(JSON.stringify(await page.evaluate(() => window.__hitLog || []))); console.log('page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
