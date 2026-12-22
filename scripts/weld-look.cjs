// How his welding looks (BUG-230, Jeremiah's video: "TIG welding part 3 of 4" at 2 a.m.): the bead of that job played in the built game,
// pictures of it from his eyes, from Follow and from Explore, and what is in them: the share of white pixels and the largest white patch.
//   SITE=_site node scripts/weld-look.cjs <out dir> [tig|mig|stick] [hour] [high|balanced|fast] [eyes,follow,explore,side]
//   AT=0.35,0.6 (shares of the bead), CLEAR=1 (one more from his eyes, between beads), CLIP=<s> (frames of a clip, CLIP_VIEW=eyes), W=, H=
// Setup (said in every report): free will paused, his gear given and on, parts 1 and 2 laid as welded, he walks in and welds part 3 by the game's own code.
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..'); const { serve, boot } = require('./perf-lib.cjs');
const [OUT = 'weld-look', PROC = 'tig', HOUR = '2.1', LEVEL = 'high', VIEWS = 'eyes,follow,explore'] = process.argv.slice(2);
const W = +(process.env.W || 1280), H = +(process.env.H || 720), AT = (process.env.AT || '0.45').split(',').map(Number), CLIP = +(process.env.CLIP || 0);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(R, process.env.SITE || '_site')), t0 = Date.now(), { browser, page, errors } = await boot(srv, { level: LEVEL, seed: 11, settle: 1500, width: W, height: H });
  page.on('console', m => { if (/error|weld/i.test(m.text()) && m.type() !== 'log') console.log('W', m.text().slice(0, 300)); });
  await page.evaluate(async ([PROC, HOUR]) => {
    decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; freeQueue.length = 0;
    const cal = ensureCalendar(); cal.epoch -= ((+HOUR - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); window.__nodraw = true; inSnow = () => false;
    const wait = ms => new Promise(q => setTimeout(q, ms)); buildWorkshop3D();
    for (let i = 0, ok = 0; i < 300 && ok < 3; i++) { ok = keloIsFree() && !state.isPracticing && !state.isWalking && !state.riding ? ok + 1 : 0; await wait(200); }
    const s = weldSetupState(), C = WELD_CONSUMABLES[PROC][PROC === 'tig' ? 'stainless' : 'steel'];
    ['A welding hood with an auto-darkening lens', 'A pair of leather welding gloves', ...C.map(c => c.ask)].forEach(n => { if (!state.toolInventory.includes(n)) state.toolInventory.push(n); });
    Object.assign(s, { cylinder: (C.find(c => /cylinder/.test(c.ask)) || { ask: 'A pure argon shielding gas cylinder' }).ask, wire: PROC === 'mig' ? C.find(c => /spool/.test(c.ask)).ask : s.wire, regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 20, valveOpen: true, hoodAt: 'head', glovesAt: 'hands' });
    const parts = [{ shape: 'cylinder', sx: 0.9, sy: 0.25, sz: 0.9, y: 0.12, color: '#64748b' }, { shape: 'cylinder', sx: 0.45, sy: 0.5, sz: 0.45, y: 0.5, color: '#94a3b8' }, { shape: 'box', sx: 0.7, sy: 0.3, sz: 0.5, y: 0.9, color: '#94a3b8' }, { shape: 'sphere', sx: 0.35, sy: 0.35, sz: 0.35, y: 1.25, color: '#38bdf8' }];
    const creation = { title: 'Weld look', archetype: 'kinetic_spire', parts }, plan = { process: PROC, metal: PROC === 'tig' ? 'stainless' : 'steel', key: 'weld_' + PROC, info: WELD_PROCESSES[PROC], consumables: C }; weldLastPlan = plan;
    showBenchWorkpiece(creation); const M = benchWorkpiece.userData.weldParts;
    const site = workshopSite(), sp = weldStandLocal(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...o }; keloGroup.position.set(o.x, keloGroup.position.y, o.z); keloSimSnap();
    window.__u = -1; window.__go = false; window.__trip = null;
    weldGoToTable(async () => {
      weldRig.active = true; weldRig.plan = plan; syncWeldRig(); weldGlovesSettle('hands'); for (let i = 0; i < 50 && !weldGloves.left; i++) await wait(100); weldGlovesSettle('hands'); syncWeldRig(); weldRig.work = { piece: benchWorkpiece, parts: M }; weldRig.beadFrame = benchWorkpiece;
      const ms = 60000, box = new THREE.Box3();
      for (let i = 0; i < 3; i++) { M[i].position.copy(M[i].userData.home.p); M[i].quaternion.copy(M[i].userData.home.q); M[i].visible = true; M[i].updateWorldMatrix(true, true); box.setFromObject(M[i]); weldRig.seam = weldFootSeam(M[i], box, M.slice(0, i)); if (i < 2) { weldRig.clock += 20; for (let k = 0; k <= 64; k++) { const p = weldSeamAt(k / 64, new THREE.Vector3()); addWeldRipple(p.x, p.z, 1, p.y); } } }
      weldRig.clock += 40; await weldWalkTo('weld'); weldRig.pose = null; await weldGunUp(plan.info); if (typeof weldRodUp === 'function') await weldRodUp();
      weldSay(`${plan.info.name} welding part 3 of 4`, ''); window.__go = true;
      await weldRunBead(ms, u => { window.__u = u; }, `${plan.info.name} welding part 3 of 4`); window.__u = 2; await wait(1e6); return true;
    }).then(r => { window.__trip = r; }, e => { window.__trip = 'error ' + e.stack; });
  }, [PROC, HOUR]);
  const wait = (f, a, ms = 120000) => page.waitForFunction(f, a, { timeout: ms, polling: 50 }); await wait(() => window.__go || window.__trip !== null); if (await page.evaluate(() => window.__trip)) throw new Error('did not weld: ' + await page.evaluate(() => window.__trip));
  const view = v => page.evaluate(async v => {
    const f = n => new Promise(q => { const g = () => (n-- > 0 ? requestAnimationFrame(g) : q()); g(); }); window.__hold = null;
    if (v === 'eyes') eyeCamStart(); else if (v === 'follow') { state.cameraMode = 'follow'; } else { state.cameraMode = 'explore'; }
    window.__nodraw = true; const t0 = performance.now(); while (performance.now() - t0 < 3500) await f(1); window.__own = v === 'explore' || v === 'side' ? v : null; }, v);
  const shot = (name, own) => page.evaluate(async ([own, NC]) => {
    const cam = camera, keep = [cam.position.clone(), cam.quaternion.clone(), cam.fov];
    if (own) { const p = weldRig.arcAt, k = keloGroup.position; if (own === 'side') { cam.position.set(p.x + 0.55, p.y + 0.42, p.z + 0.5); cam.fov = 40; cam.lookAt(p.x, p.y + 0.02, p.z); } else { cam.position.set(p.x + 2.3, p.y + 1.1, p.z - 0.9 + 1.5); cam.fov = 50; cam.lookAt(k.x, k.y + 1.7, k.z - 0.3); } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
    window.__nodraw = false; for (let i = 0; i < (window.__warm ? 1 : 3); i++) { if (postComposer) postComposer.render(); else renderer.render(scene, cam); } window.__warm = true;
    const u = renderer.domElement.toDataURL(NC ? 'image/jpeg' : 'image/png', 0.92); window.__nodraw = true; cam.position.copy(keep[0]); cam.quaternion.copy(keep[1]); cam.fov = keep[2]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return { u, bead: __u, title: state.moodTitle, light: +forgeArcLight.intensity.toFixed(2), ripples: weldRig.bead.ripples.length };
  }, [own, CLIP > 0]).then(r => { fs.writeFileSync(path.join(OUT, name), Buffer.from(r.u.split(',')[1], 'base64')); delete r.u; return r; });
  const files = [];
  if (CLIP) {   // (the game's clock goes on by one clip frame for every picture: js/scene.js reads performance.now)
    const v = process.env.CLIP_VIEW || 'eyes'; await view(v); const n = Math.round(CLIP * 15);
    for (let i = 0; i < n; i++) { const q = await shot(`clip-${v}-${String(i).padStart(4, '0')}.jpg`, ['eyes', 'follow'].includes(v) ? null : v); if (i % 15 === 0) console.log(i, JSON.stringify(q)); }
  } else for (const at of AT) for (const v of VIEWS.split(',')) {
    await view(v); await wait(a => window.__u >= a, at); const f = `${PROC}-${LEVEL}-${HOUR}-${v}-${at}.png`; console.log(f, JSON.stringify(await shot(f, ['eyes', 'follow'].includes(v) ? null : v)));  files.push(f);
  }
  if (process.env.CLEAR) { await view('eyes'); await wait(() => window.__u >= 2, null, 90000); await page.waitForTimeout(1500); const f = `${PROC}-${LEVEL}-${HOUR}-clear.png`; await shot(f, null); files.push(f); }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '), 's', Math.round((Date.now() - t0) / 1000)); await browser.close(); srv.close();
  if (files.length) console.log(require('child_process').execFileSync('python3', [path.join(__dirname, 'weld-white.py'), OUT, ...files]).toString());
})().catch(e => { console.error(e); process.exit(1); });
