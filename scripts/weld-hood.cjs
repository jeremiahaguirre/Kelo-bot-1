// His welding hood in the built game (BUG-237): he takes it off its hook, puts it on, takes it off and hangs it up by the game's own code
// (js/weldhood.js weldHoodCarry). Every frame: how far his hands are from where they hold it, how far it moved, how deep it is in his head.
//   SITE=_site node scripts/weld-hood.cjs <out dir> [hour]      PICS=0: only the numbers (about 40 s)
// Pictures: on its hook and on his head (up and down) from three sides, and four of the way on.
// Setup (said in every report): free will paused, the hood and gloves given, gloves on; he walks in by the game's own trip.
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..'); const { serve, boot } = require('./perf-lib.cjs');
const [OUT = 'weld-hood', HOUR = '11'] = process.argv.slice(2), PICS = process.env.PICS !== '0';
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(R, process.env.SITE || '_site')), t0 = Date.now(), { browser, page, errors } = await boot(srv, { level: process.env.LEVEL || 'high', seed: 11, settle: 1500, nodraw: true, width: +(process.env.W || 960), height: +(process.env.H || 720) });
  await page.evaluate(async ([HOUR, PICS, SKIN, HOT]) => {
    decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; freeQueue.length = 0;
    const cal = ensureCalendar(); cal.epoch -= ((+HOUR - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); window.__nodraw = true; inSnow = () => false; buildWorkshop3D();
    const wait = ms => new Promise(q => setTimeout(q, ms)); for (let i = 0, ok = 0; i < 300 && ok < 3; i++) { ok = keloIsFree() && !state.isPracticing && !state.isWalking && !state.riding ? ok + 1 : 0; await wait(200); }
    ['A welding hood with an auto-darkening lens', 'A pair of leather welding gloves'].forEach(n => { if (!state.toolInventory.includes(n)) state.toolInventory.push(n); }); Object.assign(weldSetupState(), { hoodAt: 'cart', glovesAt: 'hands' });
    const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...o }; keloGroup.position.set(o.x, keloGroup.position.y, o.z); keloSimSnap();
    window.__pics = []; window.__res = {}; window.__done = null;
    const at = (x, y, z) => [WELD_STUDIO.x + x, weldStudio.gy + y, WELD_STUDIO.z + z];
    const shot = (name, p, t, fov) => { if (!PICS) return; const c = camera, k = [c.position.clone(), c.quaternion.clone(), c.fov, c.near]; c.position.set(...p); c.fov = fov; c.near = 0.02; c.lookAt(...t); c.updateProjectionMatrix(); c.updateMatrixWorld(); window.__nodraw = false; for (let i = 0; i < 2; i++) { if (postComposer) postComposer.render(); else renderer.render(scene, c); } __pics.push([name, renderer.domElement.toDataURL('image/jpeg', 0.92)]); window.__nodraw = true; c.position.copy(k[0]); c.quaternion.copy(k[1]); c.fov = k[2]; c.near = k[3]; c.updateProjectionMatrix(); c.updateMatrixWorld(); };
    const round = (name, o, away) => { const p = o.getWorldPosition(new THREE.Vector3()), q = keloGroup.rotation.y + (away || 0), R = 1.55; [['front', 0.35], ['side', 1.5], ['behind', away ? -1.25 : 2.6]].forEach(([n, a]) => shot(`${name}-${n}`, [p.x + Math.sin(q + a) * R, p.y + 0.35, p.z + Math.cos(q + a) * R], [p.x, p.y - 0.02, p.z], 42)); };
    // his head's skin, by direction from its middle
    const C0 = new THREE.Vector3(0, WELD_HOOD.ear, 0), far = new Map(), key = (d, r) => Math.round(Math.atan2(d.x, d.z) * 12) + ',' + Math.round(Math.asin(d.y / r) * 12);
    const skin = () => { keloHead.updateWorldMatrix(true, true); const inv = keloHead.matrixWorld.clone().invert(), v = new THREE.Vector3(); keloHead.traverse(o => { if (!o.isMesh || !o.visible) return; for (let p = o; p && p !== keloHead; p = p.parent) if (p === weldRig.hood || p === keloAntenna) return; const P = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m).sub(C0); const r = v.length(), k = key(v, r); far.set(k, Math.max(far.get(k) || 0, r)); } }); };
    const deep = () => { const g = weldRig.parts.hoodOnHook, inv = keloHead.matrixWorld.clone().invert(), v = new THREE.Vector3(); let most = 0; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(m).sub(C0); const r = v.length(); if (r < 0.6) most = Math.max(most, (far.get(key(v, r)) || 0) - r); } }); return most / 1.6 * 100; };
    weldGoToTable(async () => {
      weldRig.active = true; syncWeldRig(); weldGlovesLoad(); for (let i = 0; i < 80 && !weldGloves.left; i++) await wait(100); weldGlovesSettle('hands'); syncWeldRig(); for (let i = 0; i < 80 && !weldRig.parts.hoodOnHook.userData.shell; i++) await wait(100);
      const step = weldHoodFrame; await weldWalkTo('weld'); weldRig.pose = null; await wait(500); round('hook', weldRig.parts.hoodOnHook, Math.PI); await weldWalkTo('hood'); if (SKIN) { state.skins = { owned: [SKIN], equipped: SKIN, purchases: [] }; await keloWearSoon(SKIN); weldHoodMove.on = true; weldHoodMove.s = 3; await wait(1500); } skin(); weldHoodMove.on = false; weldHoodMove.s = 0; if (HOT) { Object.assign(window, { __deep: deep, __skin: skin, __far: far, __stop: true }); while (window.__stop) await wait(100); }
      for (const dir of [1, -1]) {
        const L = { hand: 0, other: 0, move: 0, deep: 0, secs: 0 }, want = dir > 0 ? [0.6, 2.4, 3.5, 4.5] : [], was = new THREE.Vector3(); let last = 0;
        weldHoodFrame = dt => { step(dt); const M = weldHoodMove, P = weldRig.pose, g = weldRig.parts.hoodOnHook; if (!P || P.kind !== 'hood' || !P.go) return; L.secs += dt; L.hand = Math.max(L.hand, P.gap || 0); if (P.thereL) L.other = Math.max(L.other, P.gapL || 0); if (last) L.move = Math.max(L.move, g.position.distanceTo(was) / 1.6 / dt); was.copy(g.position); last = 1; const dp = deep(); if (dp > L.deep) { L.deep = dp; L.at = +M.s.toFixed(2); }
          if (want.length && M.s >= want[0]) { const s = want.shift(), p = keloHead.getWorldPosition(new THREE.Vector3()); shot('way-' + s, at(0.7, 2.7, -0.35), [p.x, p.y - 0.1, p.z - 0.4], 44); last = 0; } };
        const ok = await weldHoodCarry(dir); weldHoodFrame = step; __res[dir > 0 ? 'on' : 'off'] = { ok, 'hand to its place cm': +(L.hand * 100).toFixed(1), 'other hand cm': +(L.other * 100).toFixed(1), 'fastest m/s': +L.move.toFixed(2), 'in his head cm': +L.deep.toFixed(1), 'there at step': L.at, 'seconds': +L.secs.toFixed(1) };
        await wait(500); if (dir > 0) { round('up', weldRig.hood); weldRig.hoodDown = true; await wait(900); round('down', weldRig.hood); weldRig.hoodDown = false; await wait(700); }
      }
      window.__done = true; await wait(1e6); return true;
    }).catch(e => { window.__done = 'error ' + e.stack; });
  }, [HOUR, PICS, process.env.SKIN || '', Boolean(process.env.HOT)]);
  if (process.env.HOT) { await page.waitForFunction(() => window.__stop || window.__done !== null, null, { timeout: 200000 }); require('http').createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', async () => { try { r.end(JSON.stringify(await page.evaluate(b)) + '\n'); } catch (e) { r.end('ERR ' + String(e).slice(0, 600) + '\n'); } }); }).listen(+process.env.HOT); console.log('hot'); await new Promise(() => {}); }
  await page.waitForFunction(() => window.__done !== null, null, { timeout: 280000, polling: 200 }); const r = await page.evaluate(() => ({ res: __res, done: __done, pics: __pics }));
  r.pics.forEach(([n, u]) => fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(u.split(',')[1], 'base64'))); console.log(JSON.stringify(r.res, null, 1), r.done, r.pics.length, 'pictures, page errors', errors.length, errors.slice(0, 3).join(' | '), 's', Math.round((Date.now() - t0) / 1000));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
