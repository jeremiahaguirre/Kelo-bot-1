// Snowshoes and skis on and off (BUG-210). node gear.cjs <site> snowshoes|skis [shots dir]
const { serve, boot } = require('../../../scripts/perf-lib.cjs');
const fs = require('fs');
(async () => {
  const KIND = process.argv[3] || 'snowshoes', SHOTS = process.argv[4];
  const srv = await serve(process.argv[2]); const { browser, page, errors } = await boot(srv, { nodraw: !SHOTS, width: 480, height: 360, level: 'low', settle: 2000 });
  page.on('console', m => { if (/^@@|snow gear/.test(m.text())) console.log(m.text().replace('@@', '').slice(0, 400)); }); page.setDefaultTimeout(0);
  const shots = await page.evaluate(async ([kind, shots, dbg]) => { window.__dbg = dbg;
    const out = [], T0 = performance.now(), log = s => console.log('@@' + ((performance.now() - T0) / 1000).toFixed(1) + 's ' + s);
    currentSeason = () => 'Winter'; decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => {};
    state.toolInventory = state.toolInventory.filter(n => !gearIsItem(n)); state.toolInventory.push(kind === 'skis' ? 'A pair of cross-country skis' : 'A pair of snowshoes');
    for (let i = 0; i < 300 && !(keloIsFree() && gearParts[kind]); i++) await new Promise(r => setTimeout(r, 200));
    gearPlaces(); log('at first ' + JSON.stringify(state.snowGear)); state.isBusy = true;
    const cam = new THREE.PerspectiveCamera(45, 4 / 3, 0.1, 400);
    const shot = n => { if (!shots) return; const k = keloGroup.position, r = keloGroup.rotation.y + 0.9; cam.position.set(k.x + Math.sin(r) * 6.5, k.y + 2.6, k.z + Math.cos(r) * 6.5); cam.lookAt(k.x, k.y + 1.1, k.z); renderer.render(scene, cam); out.push([n, renderer.domElement.toDataURL('image/jpeg', 0.8)]); };
    const S = { part: 0, partAt: '', root: 0, hand: 0, handAt: '', wade: 0, worn: 0 }, W = new THREE.Vector3(); let prev = null, pk = null, lt = 0, st = '', nshot = 0;
    keloEveryFrame(() => { const now = performance.now(), dt = Math.min(0.5, (now - lt) / 1000); lt = now; const L = gearParts[kind], g = state.snowGear[kind], M = gearRun.move, k = keloGroup.position;
      const s = g.at + (M ? '>' + M.to + (M.only ?? '') : ''); if (s !== st) { st = s; log(`${s} @${state.botPos.x.toFixed(1)},${state.botPos.z.toFixed(1)} ${state.moodTitle}`); if (M && nshot++ < 14) setTimeout(() => shot(s), 450); }
      if (prev && dt < 0.12) { L.forEach((o, i) => { const d = o.position.distanceTo(prev[i]); if (d > S.part) { S.part = d; S.partAt = s + ' dt ' + dt.toFixed(3); } }); S.root = Math.max(S.root, k.distanceTo(pk)); }
      prev = L.map(o => o.position.clone()); pk = k.clone();
      if (M && M.e > 0.05) { const near = h => Math.min(...L.slice(0, 2).map(o => { h.getWorldPosition(W); const b = new THREE.Box3().setFromObject(o); return b.distanceToPoint(W); })); keloGroup.updateMatrixWorld(true); const d = Math.min(near(keloLeftHand), near(keloRightHand)); if (d > S.hand) { S.hand = d; S.handAt = s + ' e ' + M.e.toFixed(2); } }
      if (state.isWalking && inDeepSnow(state.botPos) && !gearRun.on) { if (gearWorn()) S.worn += dt; else S.wade += dt; } });
    if (window.__dbg) setInterval(() => { if (gearRun.on && !gearRun.move && state.snowGear[kind].at === 'ground') { const b = state.botPos, q = state.targetPos; keloLeftHand.getWorldPosition(W); log(`  dbg bot ${b.x.toFixed(2)},${b.z.toFixed(2)} to ${q.x.toFixed(2)},${q.z.toFixed(2)} hold ${keloClipHolds()} clip ${keloClip.cur && keloClip.cur.name}/${keloClip.cur && keloClip.cur.phase} v ${keloMotion.speed.toFixed(2)} path ${currentPath.length} ${currentPathPartial} pose ${state.microPose} hand ${(W.y - keloGroup.position.y).toFixed(2)} root ${(keloGroup.position.y - state.botAltitudeY).toFixed(2)}`); } }, 700);
    const go = async (n, x, z) => { state.currentLocKey = 'custom'; state.targetPos = { x, z }; const ok = await waitForArrival(90000); log(`${n}: there ${ok}, ${JSON.stringify(state.snowGear)}`); await new Promise(r => setTimeout(r, 700)); shot('after ' + n); return ok; };
    state.botPos = { x: HOUSE.x, z: HOUSE.z + 1 }; state.targetPos = { ...state.botPos }; await new Promise(r => setTimeout(r, 1500));
    state.botPos = { x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 1.2 }; state.targetPos = { ...state.botPos }; state.botAltitudeY = 0; await new Promise(r => setTimeout(r, 800)); shot('door');
    await go('out over the snow', 6, -40);
    const c = TOWN_LOCATIONS.post_office; await go('Post Office door', c.x, c.z);
    if (Date.now() < 0) await go("home", HOUSE.x, HOUSE.z + 1);
    const cm = v => (v / 1.6 * 100).toFixed(1); log(`RESULT part step ${cm(S.part)} cm (${S.partAt}), root step ${cm(S.root)} cm, hand off it at most ${cm(S.hand)} cm (${S.handAt}), deep snow on them ${S.worn.toFixed(0)} s, wading ${S.wade.toFixed(0)} s`);
    return out;
  }, [KIND, Boolean(SHOTS), Boolean(process.env.DBG)]);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); shots.forEach(([n, d], i) => fs.writeFileSync(`${SHOTS}/${String(i).padStart(2, '0')}-${n.replace(/\W+/g, '_')}.jpg`, Buffer.from(d.split(',')[1], 'base64'))); }
  console.log('page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 300)); process.exit(1); });
