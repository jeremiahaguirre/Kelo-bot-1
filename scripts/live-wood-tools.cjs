// Live check of the woodshop's hand tools in the built game (js/woodtools.js): he walks into the north building, lays a board on
// the bench and does one step with each tool, then clamps a glued-up side table. On every frame: his hands' distance to where
// they hold (once the reach is on), the tool's jump, his own jump.
//   npm run build:site && node scripts/live-wood-tools.cjs [siteDir] [shots dir]     (shots: really drawn, slow)
// Free will paused, he starts at the building's door. Nothing drawn without a shots dir.
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE = '_site', SHOTS = ''] = process.argv.slice(2), KINDS = (process.env.KINDS || 'measure,plane,saw,pare,sand,clamp').split(',');
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: SHOTS ? 'fast' : 'balanced', nodraw: true, seed: 5, settle: 1500, width: 960, height: 640 });
  page.on('console', m => { if (m.type() === 'warning' && /wood|north|tool|job/i.test(m.text())) console.log('warn', m.text().slice(0, 200)); });
  await page.evaluate(KINDS => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    const L = window.__L = { hands: {}, jumps: [], phase: 'walk', stage: '', done: null };
    const W = o => o.getWorldPosition(new THREE.Vector3()); let last = null, lastT = null, lk = null, at = 0;
    const rr = renderer.render; renderer.render = function (sc, cam) {
      if (sc === scene) {
        const now = performance.now(), dt = Math.max(0.016, (now - at) / 1000); at = now;
        const k = keloGroup.position.clone(); if (lk && L.phase !== 'walk' && k.distanceTo(lk) > Math.max(0.3, 9 * dt)) L.jumps.push(['kelo', L.phase, +k.distanceTo(lk).toFixed(2), +dt.toFixed(2)]); lk = k;
        const T = Object.values(wnModels).flatMap(m => m && m.userData.tools ? Object.values(m.userData.tools) : []), t = keloHeldTool.obj;
        T.forEach(o => { const p = W(o), q = o.userData.__p; if (q && p.distanceTo(q) > Math.max(0.25, 9 * dt)) L.jumps.push([o.name, L.phase, +p.distanceTo(q).toFixed(2), +dt.toFixed(2)]); o.userData.__p = p; });
        if ((t || L.phase === 'mitre') && L.phase !== 'walk') { const g = keloReachTargets(); if (g && keloIK.reachW > 0.95) { const h = L.hands[L.phase] = L.hands[L.phase] || { n: 0, far: 0, max: 0, where: '' };
          let cm = 0; if (g.l && keloIK.reachWL > 0.95) cm = Math.max(cm, g.l.distanceTo(W(keloLeftHand)) / 1.6 * 100); if (g.r && keloIK.reachWR > 0.95) cm = Math.max(cm, g.r.distanceTo(W(keloRightHand)) / 1.6 * 100);
          h.n++; if (cm > 20) h.far++; if (cm > 20 && L.phase === 'mitre') (L.far = L.far || []).push([Math.round(now), +cm.toFixed(0), String(state.moodTitle).slice(0, 30), state.isWalking, ['l', 'r'].map(s => g[s] && [+(g[s].y - k.y).toFixed(2), +Math.hypot(g[s].x - k.x, g[s].z - k.z).toFixed(2)]), +keloGroup.rotation.y.toFixed(2)]);
          if (cm > h.max) { h.max = cm; h.where = (state.isWalking ? 'walking ' : '') + JSON.stringify(['l', 'r'].map(s => g[s] && [+(g[s].y - k.y).toFixed(2), +Math.hypot(g[s].x - k.x, g[s].z - k.z).toFixed(2)])); } } }
      }
      return rr.apply(this, arguments);
    };
    const s = NORTH_BUILDING, o = { x: s.x + s.doors.south.x, z: s.z + s.d / 2 + 3 }; state.botPos = { ...o }; state.targetPos = { ...o }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    let table = null; const shared = { B: null };
    const act = async ctx => {
      const B = woodBoardMake(); woodBoardStage(B, 4); woodBoardRecentre(B, 4); scene.add(B.board); const m = ctx.model.userData.workMark.getWorldPosition(new THREE.Vector3()); B.board.scale.setScalar(1.6); B.board.position.copy(m); B.board.rotation.y = 0; B.board.updateMatrixWorld(true);
      { const b = new THREE.Box3().setFromObject(B.board); B.board.position.y += m.y - b.min.y; }
      shared.B = B; const steps = Object.fromEntries(WOOD_FILL_STEPS.map(q => [q[2], q]));
      for (const kd of KINDS) if (steps[kd]) { L.phase = kd; const r = await woodToolWork(ctx, steps[kd][0], null, kd, 3500, B.board); if (!r) L.jumps.push(['NOT DONE', kd]); L.phase = 'walk'; }
      return true;
    };
    const clamp = async ctx => { L.phase = 'clamp'; const p = woodPieceMake(ctx, 'A handmade maple side table'); await ctx.wait(300); const r = await woodClampUp(ctx, p, true); L.stage = 'clamped'; await ctx.wait(window.__shots ? 4000 : 500); L.stage = ''; if (!r || !(await woodClampUp(ctx, p, false))) L.jumps.push(['NOT DONE', 'clamp']); L.phase = 'walk'; return true; };
    // (KINDS=mitre: the board, ripped, in his hands, crosscut on the mitre saw)
    const mitre = async ctx => { const B = woodBoardMake(); woodBoardStage(B, 3); woodBoardRecentre(B, 3); woodMillState().stage = 3; B.board.scale.setScalar(1.6); scene.add(B.board); setCarriedObject(B.board); await keloHandoffSettled(); await ctx.wait(600); L.phase = 'mitre'; await woodMillStop(ctx, { B }, 'mitresaw', 'Crosscutting', 2000, null); L.phase = 'walk'; return true; };
    const stops = KINDS.includes('mitre') ? [{ floor: 3, key: 'mitresaw', act: mitre }] : [{ floor: 3, key: 'woodbench', act }]; if (KINDS.includes('clamp')) stops.push({ floor: 3, key: 'assemblytable', act: clamp });
    runNorthBuildingVisit({ stops, title: 'tools' }).then(r => { L.done = r || 'no result'; }, e => { L.done = 'error ' + e.stack.slice(0, 300); });
  }, KINDS);
  const t0 = Date.now(), seen = {}; let done = null;
  while (Date.now() - t0 < (SHOTS ? 560000 : 240000)) {
    const q = await page.evaluate(() => ({ p: __L.phase, s: __L.stage, d: __L.done, held: Boolean(keloHeldTool.obj), pose: Boolean(indoorTrip.pose) && !state.isWalking })); done = q.d;
    if (SHOTS && q.p !== 'walk' && ((q.held && q.pose) || q.s)) { const n = seen[q.p] = (seen[q.p] || 0) + 1; if (n === 12 || q.s && !seen.c) { if (q.s) seen.c = 1; await page.evaluate(() => { const k = keloGroup.position, f = keloGroup.rotation.y; camera.position.set(k.x + Math.sin(f + 0.8) * 2.9, k.y + 2.6, k.z + Math.cos(f + 0.8) * 2.9); camera.lookAt(k.x + Math.sin(f) * 0.6, k.y + 1.45, k.z + Math.cos(f) * 0.6); camera.updateMatrixWorld(); }); 
      const url = await page.evaluate(() => { window.__nodraw = false; renderer.setRenderTarget(null); renderer.render(scene, camera); const u = renderer.domElement.toDataURL('image/jpeg', 0.85); window.__nodraw = true; return u; }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${q.p}${q.s}.jpg`), Buffer.from(url.split(',')[1], 'base64')); } }
    if (done) break; await page.waitForTimeout(SHOTS ? 150 : 400);
  }
  const L = await page.evaluate(() => __L);
  for (const k in L.hands) { const h = L.hands[k]; console.log(k.padEnd(8), h.n, 'frames, worst', h.max.toFixed(1), 'cm, over 20 cm:', h.far, h.max > 10 ? h.where : ''); }
  if (L.far) L.far.slice(0, 8).forEach(q => console.log('  far', JSON.stringify(q)));
  console.log('jumps', L.jumps.length, JSON.stringify(L.jumps.slice(0, 8)), '| done', JSON.stringify(done), '|', Math.round((Date.now() - t0) / 1000), 's | page errors', errors.length, errors.slice(0, 2).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
