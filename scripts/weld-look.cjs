// How his welding looks (BUG-230, Jeremiah's video: "TIG welding part 3 of 4" at 2 a.m.): the bead of that job played in the built game,
// pictures of it from his eyes, from Follow and from Explore, and what is in them: the share of white pixels and the largest white patch.
//   SITE=_site node scripts/weld-look.cjs <out dir> [tig|mig|stick] [hour] [high|balanced|fast] [eyes,follow,torch,explore,open,side]
//   JOB=1: the whole piece without pictures (about 2 min): every part off the stock, set, tacked, welded, ground; his hands to their marks, and what jumps (TRACE=1: the frames round it)
//   PERF=1: what a frame costs while he welds and with the arc out, seen from Follow (script ms with nothing drawn; ms of a drawn picture)
//   (beside: all of him and the table from his free hand's side, about as far off as Follow; the clip for Jeremiah)
//   (SEAM=1: part 2, a joint seen from above; without it part 3, a joint under an overhang; open: from the open side of the table, torch, rod and bead together)
//   HOT=<port>: the scene stays open, the bead held where it is (__still = null: on again), and answers over http (try code in it, picture after picture)
//   (HOT with WHOLE, DRESS: it stands still before the first step; `return __step()` goes on two frames)
//   WHOLE=<s>: with CLIP and CLIP_VIEW=follow, the bead takes so many seconds and the clip begins before he strikes the arc (hood down, bead, hood up)
//   DRESS=1: with WHOLE, from the gloves on the welder on: gloves, hood off its hook, gun, bead, hood up; the eye goes along by itself (CLIP_VIEW=film)
//   AT=0.35,0.6 (shares of the bead), CLEAR=1 (one more from his eyes, between beads), CLIP=<s> (a clip of it, CLIP_VIEW=eyes, an mp4), W=, H=
// Setup (said in every report): free will paused, his gear given and on, parts 1 and 2 laid as welded, he walks in and welds part 3 by the game's own code.
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..'); const { serve, boot } = require('./perf-lib.cjs');
const [OUT = 'weld-look', PROC = 'tig', HOUR = '2.1', LEVEL = 'high', VIEWS = 'eyes,follow,explore'] = process.argv.slice(2);
const W = +(process.env.W || 1280), H = +(process.env.H || 720), AT = (process.env.AT || '0.45').split(',').map(Number), CLIP = +(process.env.CLIP || 0);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(R, process.env.SITE || '_site')), t0 = Date.now(), { browser, page, errors } = await boot(srv, { level: LEVEL, seed: 11, settle: 1500, clock: !process.env.PERF, width: W, height: H, nodraw: true });
  page.on('console', m => { if (/error|weld/i.test(m.text()) && m.type() !== 'log') console.log('W', m.text().slice(0, 300)); });
  console.log('booted', Math.round((Date.now() - t0) / 1000), 's');
  await page.evaluate(async ([PROC, HOUR, JOB, SEAM, WHOLE, DRESS, STOP]) => { if (window.__frames) { window.__stepMs = 1000 / 30; window.__warp = true; } if (STOP) window.__stopWhen = () => window.__go; if (WHOLE) state.cameraMode = 'follow';
    decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; freeQueue.length = 0;
    const cal = ensureCalendar(); cal.epoch -= ((+HOUR - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); window.__nodraw = true; inSnow = () => false;
    const wait = ms => new Promise(q => setTimeout(q, ms)); buildWorkshop3D();
    let free = 0; for (let i = 0; i < 1500 && free < 5; i++) { free = keloIsFree() && !state.isPracticing && !state.isWalking && !state.riding ? free + 1 : 0; await wait(200); }
    if (free < 5) throw new Error('never free: ' + state.moodTitle);   // (moved in the middle of a ride, the scooter was put down at his feet in the Workshop)
    const s = weldSetupState(), C = WELD_CONSUMABLES[PROC][PROC === 'tig' ? 'stainless' : 'steel'];
    ['A welding hood with an auto-darkening lens', 'A pair of leather welding gloves', ...C.map(c => c.ask)].forEach(n => { if (!state.toolInventory.includes(n)) state.toolInventory.push(n); });
    Object.assign(s, { cylinder: (C.find(c => /cylinder/.test(c.ask)) || { ask: 'A pure argon shielding gas cylinder' }).ask, wire: PROC === 'mig' ? C.find(c => /spool/.test(c.ask)).ask : s.wire, regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 20, valveOpen: true, hoodAt: 'head', glovesAt: 'hands' });
    const parts = [{ shape: 'cylinder', sx: 0.9, sy: 0.25, sz: 0.9, y: 0.12, color: '#64748b' }, { shape: 'cylinder', sx: 0.45, sy: 0.5, sz: 0.45, y: 0.5, color: '#94a3b8' }, { shape: 'box', sx: 0.7, sy: 0.3, sz: 0.5, y: 0.9, color: '#94a3b8' }, { shape: 'sphere', sx: 0.35, sy: 0.35, sz: 0.35, y: 1.25, color: '#38bdf8' }];
    const creation = { title: 'Weld look', archetype: 'kinetic_spire', parts }, plan = { process: PROC, metal: PROC === 'tig' ? 'stainless' : 'steel', key: 'weld_' + PROC, info: WELD_PROCESSES[PROC], consumables: C }; weldLastPlan = plan;
    showBenchWorkpiece(creation); const M = benchWorkpiece.userData.weldParts;
    const site = workshopSite(), sp = weldStandLocal(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...o }; keloGroup.position.set(o.x, keloGroup.position.y, o.z); keloSimSnap();
    window.__u = -1; window.__go = false; window.__trip = null;
    weldGoToTable(async () => {
      weldRig.active = true; weldRig.plan = plan; const W0 = DRESS ? 'cart' : 'hands'; if (DRESS) { s.glovesAt = s.hoodAt = 'cart'; } syncWeldRig(); weldGlovesSettle(W0); for (let i = 0; i < 50 && !weldGloves.left; i++) await wait(100); weldGlovesSettle(W0); syncWeldRig(); weldRig.work = { piece: benchWorkpiece, parts: M }; weldRig.beadFrame = benchWorkpiece;
      window.__ms = WHOLE ? WHOLE * 1000 : 60000; const ms = { valueOf: () => __ms }, box = new THREE.Box3();
      if (JOB) {
        const H = window.__h = {}, J = window.__j = [], last = {}, W = o => o.getWorldPosition(new THREE.Vector3()), RR = renderer.render.bind(renderer); let lt = performance.now(), d1 = 0;
        window.__steps = []; const every = () => {
          const now = performance.now(), d = (now - lt) / 1000, dt = Math.max(0.016, d, d1); d1 = d; lt = now; const p = weldRig.pose, k = (p ? p.kind : 'none') + (state.isWalking ? ' walking' : '') + ' | ' + state.moodTitle.replace(/ · .*/, '').replace(/part \d+/, 'part n'); if (__steps[__steps.length - 1] !== k) __steps.push(k);
          if (p && p.kind === 'weld' && weldRig.arc && weldArcLook.core.visible) { const g = keloWeldTipGlow.getWorldPosition(new THREE.Vector3()); const far = g.distanceTo(weldRig.arcAt) / 1.6 * 100; (H['arc: torch to pool'] = H['arc: torch to pool'] || []).push(far); if (far > 3) (window.__far = window.__far || []).push([+far.toFixed(1), 'u', +p.u.toFixed(2), 'on for', +(weldRig.clock - weldRig.arcStarted).toFixed(2), 'over', Boolean(weldRig.seam && weldRig.seam.over), 'want', +g.distanceTo(weldRig.hand.right || g).toFixed(2), 'arm', ...[keloRightArm.rotation.x, keloRightArm.rotation.z, keloRightElbow.rotation.x].map(v => +v.toFixed(2)), 'body', +(keloGroup.position.x - WELD_STUDIO.x).toFixed(2), +(keloGroup.position.z - WELD_STUDIO.z).toFixed(2), 'lean', +weldRig.lean.toFixed(2), 'duck', +(weldRig.duck || 0).toFixed(2)].join(' ')); if (weldRig.hand.left) (H['arc: other hand to its mark'] = H['arc: other hand to its mark'] || []).push(weldPalmWorld(new THREE.Vector3(), keloLeftHand).distanceTo(weldRig.hand.left) / 1.6 * 100); if (weldRod.at === 'hand' && weldAim.w.left >= 1) (H['arc: rod end to the pool'] = H['arc: rod end to the pool'] || []).push(weldRod.obj.position.distanceTo(weldRig.arcAt) / 1.6 * 100); }
          if (p && p.kind === 'reach' && p.there) (H['reach, there'] = H['reach, there'] || []).push(p.err / 1.6 * 100); if (p && p.kind === 'reach' && p.there) { const R = window.__reach = window.__reach || {}, n = k.split(' | ')[1] + ' ' + p.side + ' ' + (weldRig.held.map(h => h.obj.name || 'part').join('+') || 'empty'), e = +(p.err / 1.6 * 100).toFixed(1); if (!(R[n] && R[n][0] >= e)) { const T = weldRig.hand[p.side]; R[n] = [e, 'target from his middle', ...(T ? [T.x - keloGroup.position.x, T.y - keloGroup.position.y, T.z - keloGroup.position.z].map(v => +v.toFixed(2)) : [])]; } }
          if (weldRod.at === 'hand') (H['rod to his palm'] = H['rod to his palm'] || []).push((() => { const o = weldRod.obj, a = o.position, b = o.localToWorld(new THREE.Vector3(0.96, 0, 0)), q = weldPalmWorld(new THREE.Vector3(), keloLeftHand); return new THREE.Line3(a, b).closestPointToPoint(q, true, new THREE.Vector3()).distanceTo(q) / 1.6 * 100; })());
          (window.__tr = window.__tr || []).push([+dt.toFixed(3), k.slice(0, 14), 'turn', +weldAim.w.right.toFixed(2), 'arm', ...[keloRightArm.rotation.x, keloRightArm.rotation.y, keloRightArm.rotation.z, keloRightElbow.rotation.x].map(v => +v.toFixed(2)), 'point', ...(weldRig.hand.right ? [weldRig.hand.right.userData, ...weldRig.hand.right.toArray().map(v => +v.toFixed(2))] : ['-']), 'lean', +weldRig.lean.toFixed(2), 'hand', ...W(keloRightHand).toArray().map(v => +v.toFixed(2)), 'L', +weldAim.w.left.toFixed(2), ...W(keloLeftHand).toArray().map(v => +v.toFixed(2)), 'rod', ...(weldRod.obj ? weldRod.obj.position.toArray().map(v => +v.toFixed(2)) : []), 'at', weldRod.at, 'ez', weldEases.length, 'body', +keloGroup.position.x.toFixed(2), +keloGroup.position.z.toFixed(2), +keloGroup.rotation.y.toFixed(2)].join(' ')); const n0 = J.length;
          const tool = weldRig.holdingGun ? weldTool.node : weldRig.parts.gun, T = { 'torch grip': tool, 'torch tip': tool && tool.userData.tip, rod: weldRod.obj, 'right hand': keloRightHand, 'left hand': keloLeftHand }; M.forEach((m, i) => { T['part ' + (i + 1)] = m; });
          for (const [n, o] of Object.entries(T)) { if (!o) continue; const c = W(o), l = last[n]; if (l && c.distanceTo(l) > Math.max(0.16, 5 * dt)) J.push([n, +(c.distanceTo(l) / 1.6 * 100).toFixed(0), +dt.toFixed(3), k]); last[n] = c; }
          if (J.length > n0) (window.__at = window.__at || []).push(__tr.length);
        };
        const uw = updateWeldArc; updateWeldArc = d => { uw(d); every(); }   /* (as this frame is drawn) */;
        wsWorldHourMs = () => 7000 / WELD_BEAD_GAME_HOURS / 1; window.__go = true; const r = await weldPieceParts(plan, { piece: benchWorkpiece, parts: M, title: 'Weld look' }, 6000 * M.length, () => {}, 'x'); updateWeldArc = uw; window.__done = r; await wait(1e6); return true;
      }
      const N = SEAM; for (let i = 0; i <= N; i++) { M[i].position.copy(M[i].userData.home.p); M[i].quaternion.copy(M[i].userData.home.q); M[i].visible = true; M[i].updateWorldMatrix(true, true); box.setFromObject(M[i]); weldRig.seam = weldFootSeam(M[i], box, M.slice(0, i)); if (i < N && i > 0) { weldRig.clock += 20; const N = typeof weldRippleCount === 'function' ? weldRippleCount() : 64; for (let k = 0; k <= N; k++) { const p = weldSeamAt(k / N, new THREE.Vector3()), d = new THREE.Vector3(); if (typeof weldSeamDir === 'function') weldSeamDir(k / N, d, new THREE.Vector3()); addWeldRipple(p.x, p.z, 1, p.y, d); } } }
      weldRig.clock += 40;
      if (DRESS) { await weldWalkTo('gloves'); await wait(1500); window.__phase = 'suit'; state.isPracticing = true; window.__go = true; await wait(300); weldSay('Pulling my gloves on', ''); s.glovesAt = 'hands'; await weldGlovesOn(); syncWeldRig(); window.__phase = 'walk'; await weldWalkTo('hood'); window.__phase = 'suit'; weldSay('Putting on my welding hood', ''); await weldHoodCarry(1); window.__phase = 'walk'; }
      await weldWalkTo('weld'); weldRig.pose = null; await weldGunUp(plan.info); if (typeof weldRodUp === 'function') await weldRodUp(); if (typeof weldSeamStand === "function") await weldWalkTo(weldSeamStand(weldRig.seam));
      weldSay(`${plan.info.name} welding part ${SEAM + 1} of 4`, ''); window.__go = true;
      window.__phase = 'weld'; await weldRunBead(ms, u => { window.__u = u; }, `${plan.info.name} welding part ${SEAM + 1} of 4`); window.__u = 2; await wait(1e6); return true;
    }).then(r => { window.__trip = r; }, e => { window.__trip = 'error ' + e.stack; });
  }, [PROC, HOUR, Boolean(process.env.JOB), +(process.env.SEAM || 2), +(process.env.WHOLE || 0), Boolean(process.env.DRESS), !process.env.JOB && !process.env.PERF]);
  const told = setInterval(() => page.evaluate(() => [window.__go, window.__phase, window.__trip, state.moodTitle, workshopTrip.active, Math.round(performance.now() / 1000), weldArcSeen.busy].join(' | ')).then(t => console.log('...', t), () => {}), 20000); told.unref();   // (what he is doing while one waits)
  const wait = async (f, a, ms = 900000) => { const e = Date.now() + ms; while (!(await page.evaluate(f, a))) { if (Date.now() > e) throw new Error('waited too long: ' + f); await new Promise(q => setTimeout(q, 100)); } };   // (from out here: the page's clock may stand still)
  await wait(() => window.__go || window.__trip !== null); if (await page.evaluate(() => window.__trip)) throw new Error('did not weld: ' + await page.evaluate(() => window.__trip));
  if (process.env.JOB) {
    await wait(() => window.__done !== undefined || window.__trip !== null, null, 400000); const o = await page.evaluate(() => ({ h: __h, j: __j, steps: __steps, done: window.__done, trip: __trip, ripples: weldRig.bead.ripples.length, reach: window.__reach, focus: Boolean(keloFocus.fn), rod: weldRod.at }));
    for (const [k, a] of Object.entries(o.h)) { a.sort((x, y) => x - y); console.log(k, a.length, 'median', a[a.length >> 1].toFixed(1), 'cm max', a[a.length - 1].toFixed(1)); }
    if (process.env.TRACE) (await page.evaluate(() => (window.__far || []).filter((q, i, a) => i % Math.ceil(a.length / 40) === 0))).forEach(q => console.log('FAR ' + q));
    if (process.env.TRACE) (await page.evaluate(() => (window.__at || []).slice(0, 24).map(i => __tr.slice(i - 4, i + 2).join('\n')))).forEach(q => console.log(q + '\n'));
    delete o.h; o.jumps = o.j.length; o.j = o.j.slice(0, 40); o.steps = o.steps.slice(0, 40); console.log(JSON.stringify(o, null, 0)); console.log('page errors', errors.length, errors.slice(0, 3).join(' | '), 's', Math.round((Date.now() - t0) / 1000)); await browser.close(); srv.close(); return;
  }
  if (process.env.PERF) {
    const o = await page.evaluate(async () => {
      state.cameraMode = 'follow'; const wait = ms => new Promise(q => setTimeout(q, ms)), med = a => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(1), an = animateDiorama; let row = null, skip = false; window.__n = 0; window.__draw = () => { __n++; };
      animateDiorama = function (...a) { if (skip) { requestAnimationFrame(animateDiorama); return; } const t = performance.now(), d = __n; try { return an.apply(this, a); } finally { if (row) row.push([performance.now() - t, __n - d]); } };
      const gl = renderer.getContext(), px = new Uint8Array(4), run = async () => { __nodraw = true; row = []; while (row.length < 150) await wait(30); const js = med(row.map(x => x[0])), draws = med(row.map(x => x[1])); row = null; skip = true; const T = []; for (let i = 0; i < 9; i++) { __nodraw = false; const t = performance.now(); postComposer ? postComposer.render() : renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - t); __nodraw = true; await wait(5); } skip = false; return { js, draws, drawn: med(T.slice(2)) }; };
      await wait(3000); const lit = await run(); while (__u < 2) await wait(200); await wait(4000); return { welding: lit, after: await run() };
    });
    console.log('cost', LEVEL, JSON.stringify(o), 'page errors', errors.length); await browser.close(); srv.close(); return;
  }
  // (from here the game's clock is stepped by hand, two frames a step: the bead waits for the pictures, however long each takes to draw)
  await page.evaluate(() => { window.__nodraw = true; window.__step = async () => { for (let i = 0; i < 2; i++) { if (window.__still) __ms = (__still[1] += 1000 / 30) / __still[0]; await __frames(1); } }; });
  clearInterval(told);
  const until = at => page.evaluate(async at => { for (let i = 0; i < 1500 && __u < at; i++) await __step(); return __u; }, at);
  const view = v => page.evaluate(async v => {
    window.__hold = null;
    if (v === 'eyes') eyeCamStart(); else if (v === 'follow') { state.cameraMode = 'follow'; state.isPracticing = true; } else { state.cameraMode = 'explore'; }
    window.__nodraw = true; for (let i = 0; i < 45; i++) await __step(); window.__own = ['explore', 'side', 'open', 'torch', 'beside'].includes(v) ? v : null; }, v);
  const shot = (name, own) => page.evaluate(async ([own, NC]) => {
    const cam = camera, keep = [cam.position.clone(), cam.quaternion.clone(), cam.fov], faded = own ? [...fcamFades].filter(([o, f]) => o.material === f.copy) : []; faded.forEach(([o, f]) => { o.material = f.own; });   // (an eye of its own sees nothing of what Follow has faded)
    if (own) { const p = weldRig.seam && own === 'beside' ? weldSeamAt(0.5, new THREE.Vector3()) : weldRig.arcAt, k = keloGroup.position; if (own === 'open') { cam.position.set(p.x + 0.70, p.y + 0.28, p.z - 0.10); cam.fov = 45; cam.lookAt(p.x, p.y + 0.03, p.z); } else if (own === 'torch') { cam.position.set(p.x - 0.75, p.y + 0.40, p.z - 0.30); cam.fov = 45; cam.lookAt(p.x - 0.05, p.y + 0.02, p.z + 0.02); } else if (own === 'suit') { cam.position.set(k.x + 1.75, k.y + 2.45, k.z - 0.85); cam.fov = 44; cam.lookAt(k.x - 0.1, k.y + 1.70, k.z - 0.25); } else if (own === 'beside') { cam.position.set(p.x + 1.95, p.y + 0.72, p.z + 0.30); cam.fov = 48; cam.lookAt(p.x - 0.05, p.y + 0.32, p.z + 0.36); } else if (own === 'side') { cam.position.set(p.x + 0.42, p.y + 0.10, p.z - 0.18); cam.fov = 40; cam.lookAt(p.x, p.y, p.z); } else { cam.position.set(p.x + 0.75, p.y + 0.55, p.z - 1.1); cam.fov = 50; cam.lookAt(p.x, p.y + 0.14, p.z + 0.3); } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); updateWeldArc(0.001); }
    window.__nodraw = false; for (let i = 0; i < (window.__warm ? 1 : 3); i++) { if (postComposer) postComposer.render(); else renderer.render(scene, cam); } window.__warm = true;
    const u = renderer.domElement.toDataURL(NC ? 'image/jpeg' : 'image/png', 0.92); window.__nodraw = true; faded.forEach(([o, f]) => { o.material = f.copy; }); cam.position.copy(keep[0]); cam.quaternion.copy(keep[1]); cam.fov = keep[2]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return { u, bead: __u, title: state.moodTitle, light: +forgeArcLight.intensity.toFixed(2), ripples: weldRig.bead.ripples.length };
  }, [own, CLIP > 0]).then(r => { fs.writeFileSync(path.join(OUT, name), Buffer.from(r.u.split(',')[1], 'base64')); delete r.u; return r; });
  const files = [];
  if (process.env.HOT) {   // (the scene stays open: POST a line of game code to try it in there, GET /<view> for a picture of it)
    if (!process.env.WHOLE) await until(AT[0] - 0.05); if (!process.env.WHOLE) await page.evaluate(() => { window.__still = [__u, __u * __ms]; }); require('http').createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', async () => { try { if (q.method === 'POST') r.end(JSON.stringify(await page.evaluate(b)) + '\n'); else { const v = q.url.slice(1); await view(v); r.end(JSON.stringify(await shot(`hot-${PROC}-${v}.png`, ['eyes', 'follow'].includes(v) ? null : v)) + '\n'); } } catch (e) { r.end('ERR ' + String(e).slice(0, 600) + '\n'); } }); }).listen(+process.env.HOT); console.log('hot'); await new Promise(() => {});
  }
  if (CLIP) {   // (15 pictures a second of the game's own time)
    const v = process.env.CLIP_VIEW || 'eyes'; if (!process.env.WHOLE) await view(v); let first = -1, tail = 16; let n = Math.round(CLIP * 15); const at = +(process.env.AT || 0.3); if (!process.env.WHOLE) await until(at);
    if (process.env.NOFADE) await page.evaluate(() => { fcamFadeable = () => false; });   // (NOFADE=1: nothing see-through where the film cuts from Follow to an eye of its own)
    for (let i = 0; i < n; i++) { await page.evaluate(() => { __nodraw = true; return __step(); }); if (process.env.FROM && !+process.env.FROM) { const at = await page.evaluate(() => (window.__u === 2 ? 'end' : window.__phase === 'weld' ? 'weld' : /Putting on/.test(state.moodTitle) && weldHoodMove.on ? 'hood' : '')); if (first < 0 && at === process.env.FROM) first = i; if (first < 0) { if (i > n - 2) i--; continue; } if (at === 'end' && --tail < 0) break; if (i > n - 3) n++; } else if (i < +(process.env.FROM || 0)) continue;   /* (FROM=hood or weld: from the hood off its hook, from his stand at the seam, until the hood is up again; FROM=<picture>: the ones before it are played, not drawn) */ const w = v === 'film' ? await page.evaluate(() => ({ suit: 'suit', walk: null, weld: 'beside' })[window.__phase] || null) : ['eyes', 'follow'].includes(v) ? null : v, q = await shot(`clip-${v}-${String(i).padStart(4, '0')}.jpg`, w); q.eye = w; if (i % 15 === 0) console.log(i, JSON.stringify(q)); }
    require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-start_number', String(first < 0 ? +(process.env.FROM || 0) : first), '-i', path.join(OUT, `clip-${v}-%04d.jpg`), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', path.join(OUT, `clip-${PROC}-${v}.mp4`)]);
  } else for (const at of AT) for (const v of VIEWS.split(',')) {
    await until(at - 0.05); await view(v); const f = `${PROC}-${LEVEL}-${HOUR}-${v}-${at}.png`; console.log(f, JSON.stringify(await shot(f, ['eyes', 'follow'].includes(v) ? null : v)));  files.push(f);
  }
  if (process.env.CLEAR) { await view('eyes'); await until(2); await view('eyes'); const f = `${PROC}-${LEVEL}-${HOUR}-clear.png`; await shot(f, null); files.push(f); }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '), 's', Math.round((Date.now() - t0) / 1000)); await browser.close(); srv.close();
  if (files.length) console.log(require('child_process').execFileSync('python3', [path.join(__dirname, 'weld-white.py'), OUT, ...files]).toString());
})().catch(e => { console.error(e); process.exit(1); });
