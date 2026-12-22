// One step of a big build, live, seen from his eyes and from beside him: what is in his fist while the card says it.
//   node scripts/live-step.cjs <siteDir> <out prefix> [template=ultralight] [verb=notch] [n-th such step=0]
// Setup (said in every report): free will paused, that one step alone as the part's work, its supplies and tools said to be there, noon in July.
// SAY=<text>: these words on the card instead of the step's own.
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, KEY = 'ultralight', VERB = 'notch', NTH = '0'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: 'high', nodraw: true, clock: true, seed: 7, settle: 500, width: 960, height: 540 });
  const say = await page.evaluate(async ([KEY, VERB, NTH, SAY]) => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; freeQueue.length = 0;
    const wait = ms => new Promise(q => setTimeout(q, ms)); buildWorkshop3D(); buildWorkBench3D();
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    window.__warp = true; for (let i = 0, ok = 0; i < 400 && ok < 3; i++) { ok = keloIsFree() && !state.isPracticing && !state.isWalking && !vehDriveRunning && !state.riding ? ok + 1 : 0; await wait(300); }
    const bom = bomFromTemplate(KEY), all = bom.subs.flatMap(s => s.steps.map(q => [s, q])).filter(([, q]) => q.verb === VERB), [sub, step] = all[+NTH];
    if (SAY) step.say = SAY; sub.steps = [{ ...step }]; sub.lines.forEach(l => { l.got = l.qty; l.stepAt = 0; }); sub.stepsDone = 0;
    const p = { id: 'build-t', target: KEY, status: 'gathering', startedAt: Date.now(), bom, readings: [], tests: {}, parcels: 0, site: null, cleared: true }; state.buildProjects = [p]; siteFor(p);
    subReadiness = () => ({ ok: true }); nextSubToBuild = () => sub; foundationNeedsPour = () => false; foundationCuring = () => null; subToolsMissing = () => []; clearAirfield = async () => true;
    const ws = stepWorkSpot(p, sub, step), at = { x: ws.pos.x, z: ws.pos.z + 0.8 }; const put = () => { if (typeof setCarriedObject === 'function') setCarriedObject(null); state.botPos = { ...at }; state.targetPos = { ...at }; keloSimSnap(); };
    window.__res = null;
    // (still busy with something from the start of the game: asked again; put by the bench only when he is free)
    (async () => { let r = false; for (let n = 0; n < 60 && r === false && !sub.stepsDone; n++) { while (!keloIsFree() || state.isPracticing || state.riding || vehDriveRunning) await wait(500); put(); await wait(100); r = await buildNextSubAssembly(p.id); await wait(500); } return r; })().then(r => { __res = r; }, e => { __res = 'error ' + e.stack.slice(0, 300); });
    return step.say;
  }, [KEY, VERB, NTH, process.env.SAY || '']);
  const look = () => page.evaluate(() => ({ title: state.moodTitle, say: state.speechBubble, place: currentPlaceLabel(), torch: Boolean(keloWeldTorchGroup.visible), glow: Boolean(keloWeldTorchGroup.visible && keloWeldTipGlow.visible), drill: Boolean(keloDrillToolGroup.visible), sparks: weldingSparks.visible, arc: +forgeArcLight.intensity.toFixed(1), carries: carriedObject ? carriedObject.name || 'a thing' : null, pose: state.microPose, at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }));
  let s = null;
  for (let i = 0; i < 150; i++) { s = await look(); if (s.title.includes(say.slice(0, 30)) || await page.evaluate(() => __res !== null)) break; await page.waitForTimeout(300); }
  await page.waitForTimeout(1500); s = await look(); console.log(path.basename(OUT), JSON.stringify(s));
  await page.evaluate(() => { window.__warp = false; __nodraw = false; }); await page.waitForTimeout(4000);
  for (const [name, eye] of [['eyes', 1], ['side', 0]]) {
    const url = await page.evaluate(eye => { const k = keloGroup.position, f = keloGroup.rotation.y, r = camera.clone(); r.near = 0.05; r.fov = 70; r.aspect = 960 / 540; const hid = [];
      if (eye) { r.position.set(k.x + Math.sin(f) * 0.12, k.y + 2.05, k.z + Math.cos(f) * 0.12); r.lookAt(k.x + Math.sin(f) * 1.3, k.y + 1.25, k.z + Math.cos(f) * 1.3); keloHead.visible = false; hid.push(keloHead); }
      else { r.position.set(k.x + Math.sin(f + 1.2) * 3, k.y + 2.3, k.z + Math.cos(f + 1.2) * 3); r.lookAt(k.x + Math.sin(f) * 0.6, k.y + 1.3, k.z + Math.cos(f) * 0.6); }
      r.updateProjectionMatrix(); r.updateMatrixWorld(); renderer.render(scene, r); const u = renderer.domElement.toDataURL('image/jpeg', 0.85); hid.forEach(o => { o.visible = true; }); return u; }, eye);
    fs.writeFileSync(`${OUT}-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(path.basename(OUT), 'page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
