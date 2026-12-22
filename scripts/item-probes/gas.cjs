// Gas cylinders and bundles of metal (BUG-175): from the Post Office to the welding studio, the cylinder onto the welder, another gas swapped in. Jumps, hands, page errors; two pictures.
// NODE_PATH=$(npm root -g) node scripts/item-probes/gas.cjs SITE PORT out.jpg fetch|swap [warp 3]   (free will paused, no snow, drawing off but for the pictures)
const { boot } = require('./boot.cjs'), fs = require('fs');
const [, , ROOT, PORT, OUT, MODE, WARP = '3'] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 240, h: 160 });
  g.page.on('console', m => { if (/GAS|warn|weld:/.test(m.text())) console.log(m.text().slice(0, 300)); });
  const r = await g.page.evaluate(async ({ MODE, WARP }) => {
    window.snowLies = () => false; window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
    for (const k of ['researchSnowTravel', 'goalsTick', 'agendaTick', 'runAutonomousLifeTick', 'runFamiliarRoutineTick', 'startProject', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip']) if (window[k]) window[k] = async () => false;
    const next = () => new Promise(r => requestAnimationFrame(r)), T = () => performance.now(), shots = [];
    __warp(12); while (!keloIsFree() || indoorTrip.active || !weldRig.built) await next(); window.doWhenFree = () => true;
    ensureCalendar(); state.calendar.startHour = 13 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay();
    const A = 'A 75/25 argon-CO2 shielding gas cylinder', B = 'A 100% argon shielding gas cylinder', C = 'A bundle of mild steel stock (square tube, angle, flat bar and plate)';
    for (const n of MODE === 'swap' ? [A, B] : [A, C]) state.belongings.push({ name: n, at: Date.now() });
    heavySync(MODE !== 'swap'); await sleep(3000);
    const out = { start: state.heavyGoods.map(r => [r.name.slice(0, 12), r.at, r.x.toFixed(1), r.z.toFixed(1)].join()), jumps: [], palms: 0, roll: 0, marks: [] };
    state.botPos = MODE === 'swap' ? { x: 47, z: -18 } : { x: 21, z: -3 }; state.targetPos = { ...state.botPos }; await sleep(1500); __warp(WARP);
    const cam = new THREE.PerspectiveCamera(45, 1.3, 0.05, 300), shoot = () => { const p = keloGroup.position, y = keloGroup.rotation.y + 1.9; cam.position.set(p.x + Math.sin(y) * 3.6, p.y + 2.3, p.z + Math.cos(y) * 3.6); cam.lookAt(p.x + Math.sin(keloGroup.rotation.y) * 0.5, p.y + 0.9, p.z + Math.cos(keloGroup.rotation.y) * 0.5); renderer.setPixelRatio(1); renderer.setSize(520, 400, false); renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = 520; c.height = 400; c.getContext('2d').drawImage(renderer.domElement, 0, 0); shots.push(c); };
    let done = false, res; const t00 = T();
    for (const k of ['pushToolTake', 'pushParkAt', 'heavyPick', 'heavySetDown', 'choreGo', 'pushStraight']) { const f = window[k]; window[k] = async (...a) => { const v = await f(...a); if (!v) console.log('GAS ' + ((T() - t00) / 1000).toFixed(0) + ' s ' + k + ' failed at ' + state.botPos.x.toFixed(2) + ',' + state.botPos.z.toFixed(2) + ' wanting ' + JSON.stringify(state.targetPos) + (pushRoute ? ' none ' + pushRoute.none : '')); return v; }; }
    (async () => {
      try {
        if (MODE === 'fetch') { res = []; for (let i = 0; i < 2; i++) { while (!keloIsFree() || state.isBusy || state.isPracticing || state.riding || indoorTrip.active) await sleep(200); res.push(await heavyHome()); } }
        else {
          state.isPracticing = true; res = [];
          for (const n of [A, B]) { res.push(await weldGasReady(n)); res.push(await weldGoToTable(() => weldRollCylinder(n, true))); res.push(state.weldSetup.cylinder); }
          state.isPracticing = false;
        }
      } catch (e) { res = 'ERR ' + e.stack; }
      done = true;
    })();
    const was = new Map(), t0 = T(); let last = T(), mood = '', lastShot = 0;
    while (!done && T() - t0 < 700000) {
      await next(); const now = T(), dt = (now - last) / 1000; last = now;
      if (state.moodTitle !== mood) { mood = state.moodTitle; out.marks.push(((now - t0) / 1000).toFixed(0) + ' ' + mood); }
      for (const [k, o] of [['him', keloGroup], ...heavyThings.map(h => [h.rec.name.slice(0, 12), h.group])]) { const p = o.getWorldPosition(new THREE.Vector3()), w = was.get(o); if (w) { const d = p.distanceTo(w), ex = d - dt * 9 - 0.2; if (ex > 0) out.jumps.push(k + ' ' + (d / 1.6 * 100).toFixed(0) + ' cm in ' + (dt * 1000).toFixed(0) + ' ms ' + mood + (indoorTrip.active ? ' in' : '') + ' ' + p.x.toFixed(1) + ',' + p.z.toFixed(1)); } was.set(o, p); }
      if (pushHeld && !pushHeld.ease) { const q = +(pushPalmsOff(pushHeld) / 1.6 * 100).toFixed(1); out.palms = Math.max(out.palms, q); out.looks = (out.looks || 0) + 1; if (q > 20) out.over20 = (out.over20 || 0) + 1; }
      if (weldRig.at === 'roll' && weldRig.pose && weldRig.pose.there) { const H = heavyThings.find(h => h.key === 'cylinder' && Math.hypot(h.group.position.x - keloGroup.position.x, h.group.position.z - keloGroup.position.z) < 1.2); if (H) { const d = [keloLeftHand, keloRightHand].map(h => { const v = keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3())); return Math.abs(Math.hypot(v.x - H.group.position.x, v.z - H.group.position.z) - 0.142) / 1.6 * 100; }); const q = Math.max(...d); if (q > out.roll) { out.roll = +q.toFixed(1); out.rollAt = d.map(x => x.toFixed(0)).join('/'); } } if (now - lastShot > 1500 && shots.length < 6) { lastShot = now; shoot(); } }
      if (pushHeld && pushHeld.goods && now - lastShot > 14000 && shots.length < 6) { lastShot = now; shoot(); }
    }
    out.res = res; out.secs = Math.round((T() - t0) / 1000); out.end = state.heavyGoods.map(r => [r.name.slice(0, 12), r.at, r.x.toFixed(1), r.z.toFixed(1)].join()); out.n = out.jumps.length; out.jumps = out.jumps.slice(0, 6); shoot();
    const cv = document.createElement('canvas'); cv.width = 1560; cv.height = 1200; shots.forEach((s, i) => cv.getContext('2d').drawImage(s, i % 3 * 520, Math.floor(i / 3) * 400)); out.img = cv.toDataURL('image/jpeg', 0.85); return out;
  }, { MODE, WARP: +WARP });
  fs.writeFileSync(OUT, Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; console.log(JSON.stringify(r, null, 0), 'errors', g.errors.length, g.errors[0] || ''); await g.close();
})().catch(e => { console.log(e.message); process.exit(1); });
