// fix/no-snap2 live: per frame, how far Kelo's drawn body moves on: boat (dock on/off), interior visit out, storehouse trip, balloon crash
const path = require('path'), fs = require('fs'); const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ root: process.env.ROOT, port: +process.env.PORT || 8981, seed: +process.env.SEED || 7 });
  const P = g.page; P.setDefaultTimeout(0);
  const run = await P.evaluate(async MODE => {
    window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; inSnow = () => false; if (typeof lakeFrozen === 'function') lakeFrozen = () => false;
    const R = n => Math.round(n * 1000) / 1000, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sleep = ms => new Promise(r => setTimeout(r, ms));
    // (free, and still free 5 s later: a practice ride he had queued started 2.5 s after the first free moment, held the one
    // drive at a time, and every drive here came back false at once)
    doWhenFree = () => false;
    const settled = async () => { for (let i = 0, n = 0; i < 1800 && n < 50; i++) { n = keloIsFree() && !vehDriveRunning && !state.riding ? n + 1 : 0; await sleep(100); } };
    await settled(); readyToOperate = () => true; if (typeof safeToFly === 'function') safeToFly = () => true;
    const REG = async n => { const v = state.vehicles.find(o => o.name === n) || (state.toolInventory.push(n), registerVehicle(n)); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await sleep(100); await sleep(2500); await settled(); v.fuel = 100; return v; };
    let L = null, jumps = [], big = 0, bigAt = null, frames = 0, tt = 0, trail = [], turn = 0;
    keloFrameHooks.push({ fn: () => { const k = keloGroup.position, now = performance.now(); frames++;
      if (L) { const d = Math.hypot(k.x - L.x, k.z - L.z), dt = now - L.t; tt += dt; if (d > big) { big = d; bigAt = [R(k.x), R(k.y), R(k.z), Math.round(dt), state.moodTitle]; }
        const t = Math.abs(wrap(keloGroup.rotation.y - L.r)); if (t > turn) turn = t;
        const lim = state.riding ? 14 : 7; if (d > 0.45 && d / dt * 1000 > lim) jumps.push([R(d), Math.round(dt), [R(L.x), R(L.z)], [R(k.x), R(k.z)], state.riding ? 'R' : 'foot', (state.moodTitle || '').slice(0, 40)]); }
      if (window.__trail) trail.push([R(k.x), R(k.y), R(k.z), state.riding ? 1 : 0]);
      L = { x: k.x, z: k.z, t: now, r: keloGroup.rotation.y }; } });
    const reset = () => { jumps = []; big = 0; bigAt = null; frames = 0; tt = 0; turn = 0; trail = []; };
    const rep = (n, ok, x) => ({ mode: n, ok, frames, msPerFrame: Math.round(tt / Math.max(1, frames)), nJumps: jumps.length, jr: jumps.filter(j => !/Preflight|Walking|Found|Looking|Learn/.test(j[5])).slice(0, 6), big: R(big), bigAt, turn: R(turn), ...x });
    const shot = (from, to) => { const c = camera.clone(); c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(true); renderer.render(scene, c); return renderer.domElement.toDataURL('image/png'); };
    const out = [], shots = {};
    for (const m of MODE.split(',')) {
      try {
        if (m === 'boat') {
          const b = await REG('A rowboat'); state.botPos = { x: 2, z: 5 }; state.targetPos = { ...state.botPos }; await sleep(1500); const M = vehicleMeshes[b.id], hull = new THREE.Box3().setFromObject(M), dk = new THREE.Box3().setFromObject(dockGroup.children[0]);
          const geo = { boat: [R(b.x), R(b.z), R(b.rotY)], hullX: [R(hull.min.x), R(hull.max.x)], hullZ: [R(hull.min.z), R(hull.max.z)], deckX: [R(dk.min.x), R(dk.max.x)], deckZ: [R(dk.min.z), R(dk.max.z)], deckTop: R(dk.max.y), hullY: [R(hull.min.y), R(hull.max.y)], spot: boardingSpot(b) };
          shots.dock = shot([b.x + 9, 5, 5.5], [b.x, 0.3, 10.5]);
          state.targetPos = { ...boardingSpot(b) }; await waitForArrival(90000); reset(); window.__trail = true;
          state.isPracticing = true; const ok = await driveVehicle(b, { x: 2, z: 20 }, 'Rowing out', { afloatOk: true }); const onTrail = trail.filter((_, i) => i % 3 === 0).slice(0, 22); state.isPracticing = false;
          const r1 = rep('boat out', ok, { geo, onTrail }); out.push(r1); reset();
          state.isPracticing = true; const dockAt = homeBayFor(b); state.riding = b.id; state.ridingMode = 'water'; state.ridingSpeed = 1.6; await boatRowAshore(b, { x: dockAt.x, z: dockAt.z }); state.isPracticing = false; window.__trail = false;
          out.push(rep('boat ashore', true, { kelo: [R(state.botPos.x), R(state.botPos.z)], boat: [R(b.x), R(b.z)], tail: trail.slice(-24).filter((_, i) => i % 3 === 0) }));
        } else if (m === 'inside') {
          for (const key of ['cafe', 'cyber', 'post'].filter(k => INTERIOR_SPECS[k])) {
            const pin = TOWN_LOCATIONS[key]; reset(); state.targetPos = { x: pin.x, z: pin.z }; const t0 = Date.now();
            while (!(interiorVisitNow && interiorVisitNow.readyAt) && Date.now() - t0 < 60000) await sleep(100);
            const went = !!interiorVisitNow; await sleep(500); const pin2 = { x: pin.x + 3, z: pin.z + 4 }; state.targetPos = pin2; while (interiorVisitNow && Date.now() - t0 < 120000) await sleep(50); state.targetPos = pin2; await sleep(1500);
            out.push(rep('inside ' + key, went));
          }
        } else if (m === 'balloon') {
          const b = await REG('A hot air balloon'); windNow = () => ({ key: 'gale', label: 'Gale', from: 'west', dx: 1, dz: 0, speed: 60, kmh: 60 }); windWillCrash = () => true; reset(); let fell = null; const wb = wreckBalloon; wreckBalloon = (...a) => { fell = { k: [R(keloGroup.position.x), R(keloGroup.position.y), R(keloGroup.position.z)], b: [R(state.botPos.x), R(state.botPos.z)] }; const r = wb(...a); return r; };
          state.isPracticing = true; const ok = await driveVehicle(b, { x: b.x + 14, z: b.z }, 'Flying'); const after = []; for (let i = 0; i < 34; i++) { const q = keloGroup.position; after.push([R(q.x), R(q.y), R(q.z), R(state.botPos.x), R(state.botPos.z), R(keloFloorAt(q.x, q.z)), state.targetPos && R(state.targetPos.x), (state.moodTitle || '').slice(0, 24)]); after[after.length-1].push(keloClip.cur && keloClip.cur.A.name + ":" + keloClip.cur.phase); if (i === 9) { const k = keloGroup.position; shots.fell = shot([k.x + 5, k.y + 3.5, k.z + 6], [k.x - 0.5, k.y + 0.5, k.z - 0.5]); } await sleep(120); } state.isPracticing = false;
          const W = state.balloonWreck, k = keloGroup.position; if (W) shots.wreck = shot([k.x + 6, k.y + 5, k.z + 7], [k.x - 1, k.y, k.z - 1]);
          out.push(rep('balloon', ok, { words: [state.moodTitle, state.speechBubble, state.customPlaceName, state.currentLocKey, JSON.stringify(state.proceduralMotion || null)], after: after.map(a => [a[1], a[8]].join(' ')), fell, now: [R(k.x), R(k.y), R(k.z)], movedAfter: fell && R(Math.hypot(k.x - fell.b[0], k.z - fell.b[1])), wreck: W && [W.x, W.z, R(W.rotY)] }));
        } else if (m === 'sled') {
          const s = await REG('A snowmobile'); reset(); state.isPracticing = true; const a = await tripBoard(s, 'On'); await sleep(1500); await tripExitVehicle(s); await sleep(1500); state.isPracticing = false; out.push(rep('trip on/off snowmobile', a));
        } else if (m === 'mixer') {
          const s = await REG('A concrete mixer truck'); { const p = boardingSpot(s); state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos }; await sleep(1500); } reset(); state.isPracticing = true; const a = Math.cos(s.rotY), z = -Math.sin(s.rotY); const ok = await driveVehicle(s, { x: s.x + a * 14, z: s.z + z * 14 }, 'Short drive'); await sleep(1500); state.isPracticing = false; out.push(rep('mixer', ok));
        }
      } catch (e) { out.push({ mode: m, err: e.stack.slice(0, 400) }); }
    }
    return { out, shots };
  }, process.env.MODE || 'boat');
  run.out.forEach(r => console.log(JSON.stringify(r)));
  for (const k in run.shots) fs.writeFileSync(path.join(process.env.SHOTS || require('os').tmpdir(), `${process.env.TAG || 'x'}-${k}.png`), Buffer.from(run.shots[k].split(',')[1], 'base64'));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
