// A real job on the game's own routes, live (fixed 100 ms clock, drawing stubbed): the GM-2-5AX ('taurus') job in the
// north building: he fetches the casting (the forklift carries it on its skid out of the Workshop to P/D A1 through
// the doors), the jib sets it on the table, the job runs. Its supplies are put in his belongings by this probe (a test
// stand-in for Jeremiah's). Every frame, Kelo's body and the forklift's drawn footprint are checked against every door
// leaf that is not fully open (the leaf's bounds measured here). Prints the job's result, hits, doors crossed, errors.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8983, w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => typeof keloIsFree === 'function' ? !keloIsFree() : state.isBusy); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  const run0 = async ms => { for (let t = 0; t < ms; t += 100) await page.clock.runFor(100); };
  for (let i = 0; i < 300; i++) { if (await page.evaluate(() => !indoorTrip.active && !state.isBusy && !state.isPracticing && (typeof keloIsFree !== 'function' || keloIsFree()))) break; await run0(1000); }
  const key = process.env.JOB || 'taurus', make = process.env.MAKE || 'a ship propeller';
  console.log(JSON.stringify(await page.evaluate(([key, make]) => {
    renderer.render = () => {};
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; renderVehicles3D(); }
    state.knowHow = state.knowHow || {}; const kr = knowHowRule(theForklift().name); if (kr) state.knowHow[kr.key] = true;
    const def = WORKSHOP_MACHINES[key];
    workshopState().known[key] = true; if (def.learnAs) workshopState().known[def.learnAs] = true;
    jobNeeds(def, { make }).forEach(k => { if (!supplyOwned(k)) state.belongings.push({ name: WORKSHOP_SUPPLIES[k].ask, category: 'supply' }); });
    window.__leaf = d => { const part = d.part, b = new THREE.Box3(), q = new THREE.Box3(), inv = new THREE.Matrix4(), mx = new THREE.Matrix4(); part.updateWorldMatrix(true, true); inv.copy(part.matrixWorld).invert();
      part.traverse(c => { if (c.isMesh) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b.union(q.copy(c.geometry.boundingBox).applyMatrix4(mx.multiplyMatrices(inv, c.matrixWorld))); } });
      return [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => { const v = new THREE.Vector3(x, (b.min.y + b.max.y) / 2, z).applyMatrix4(part.matrixWorld); return { x: v.x, z: v.z }; }); };
    window.__qd = (q, x, z) => { let ins = true, best = Infinity, sg = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], vx = b.x - a.x, vz = b.z - a.z, cr = vx * (z - a.z) - vz * (x - a.x); if (cr) { const s = Math.sign(cr); if (!sg) sg = s; else if (s !== sg) ins = false; } const u = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz))); best = Math.min(best, Math.hypot(x - a.x - vx * u, z - a.z - vz * u)); } return ins ? 0 : best; };
    window.__meet = (a, b) => { for (const P of [a, b]) for (let i = 0; i < 4; i++) { const p = P[i], n = P[(i + 1) % 4], ax = -(n.z - p.z), az = n.x - p.x; const pa = a.map(c => c.x * ax + c.z * az), pb = b.map(c => c.x * ax + c.z * az); if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false; } return true; };
    window.__foot = m => { m.updateWorldMatrix(true, false); const B = wsDoorBodyBox(m); return [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]].map(([x, z]) => { const v = m.localToWorld(new THREE.Vector3(x, 0, z)); return { x: v.x, z: v.z }; }); };
    window.__hits = []; window.__cross = {}; window.__side = {};
    keloEveryFrame(() => {
      const fl = vehicleMeshes[theForklift().id], o = {};
      WS_DOOR_LIST.forEach(d => {
        // doors crossed (by sign change across the wall line within the opening)
        [['kelo', keloGroup.position], ['forklift', fl && fl.position]].forEach(([w, p]) => { if (!p) return; const h = wsDoorLocal(d, p, o); if (Math.abs(h.along) > d.w / 2 || h.y < -1.5 || h.y > d.h) return; const k = w + '|' + d.name, s = Math.sign(h.across); if (__side[k] && s && s !== __side[k] && Math.abs(h.across) < 3) __cross[k] = (__cross[k] || 0) + 1; if (s) __side[k] = s; });
        if (!(d.open < 1)) return;
        let h = wsDoorLocal(d, keloGroup.position, o);
        if (h.y > -1.5 && h.y < d.h && keloGroup.visible !== false && __qd(__leaf(d), keloGroup.position.x, keloGroup.position.z) < 0.34) __hits.push(['kelo', d.name.slice(0, 24), +d.open.toFixed(2), performance.now() | 0, +h.along.toFixed(2), +h.across.toFixed(2), d.want, indoorTrip.active, indoorTrip.path ? indoorTrip.path.length : -1, +(__qd(__leaf(d), keloGroup.position.x, keloGroup.position.z)).toFixed(2), state.moodTitle.slice(0, 40)]);
        if (fl && fl.parent) { h = wsDoorLocal(d, fl.position, o); if (h.y > -1.5 && h.y < d.h && __meet(__foot(fl), __leaf(d))) __hits.push(['forklift', d.name, +d.open.toFixed(2), performance.now() | 0]); }
      });
    });
    window.__res = undefined;
    runMachineJob(key, { make }).then(r => { __res = r; }, e => { __res = 'ERR ' + e.message; });
    return { started: true, missing: missingSupplies(def, { make }), title: state.moodTitle };
  }, [key, make])));
  const run = async ms => { for (let t = 0; t < ms; t += 100) await page.clock.runFor(100); };
  let t = 0;
  for (; t < 1800000; t += 5000) { await run(5000); if (await page.evaluate(() => __res !== undefined)) break; if (t % 60000 === 0) console.log('t', t / 1000, await page.evaluate(() => [state.moodTitle, state.speechBubble.slice(0, 160), (() => { const m = vehicleMeshes[theForklift().id]; return m ? [+m.position.x.toFixed(2), +m.position.z.toFixed(2)] : null; })(), WS_DOOR_LIST.filter(d => d.open > 0).map(d => d.name.slice(0, 22) + ':' + d.open.toFixed(2))].join(' | '))); }
  console.log(JSON.stringify(await page.evaluate(() => ({ result: __res, hits: __hits.length, firstHits: __hits.filter((h, i) => i % 6 === 0).slice(0, 12), byDoor: __hits.reduce((o, h) => (o[h[0] + '|' + h[1]] = (o[h[0] + '|' + h[1]] || 0) + 1, o), {}), crossed: __cross, speech: state.speechBubble, fl: (() => { const v = theForklift(); return v ? { x: v.x, z: v.z, charge: v.charge, ready: typeof readyToOperate === 'function' ? readyToOperate(v.name, v) : null, busy: typeof forkliftBusy !== 'undefined' ? forkliftBusy : null } : null; })(), mood: state.moodTitle }))), 'game s', t / 1000);
  console.log('page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
