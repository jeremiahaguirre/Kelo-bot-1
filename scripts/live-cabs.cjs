// Live proof, every Blender cab (js/kelo-cab.js): adult Kelo boards, drives and gets out of each vehicle in the built
// game (_site/, cache off, free will paused, render replaced by a matrix update for ~50 fps). Per vehicle: seat slide,
// hip to H-point, hands to grips, feet to targets (median/max cm, once per frame), steps (across/sole cm), page errors.
//   npm run build:site && node scripts/live-cabs.cjs ["Dump Truck,Excavator"]
// Also prints: what driveVehicle returned (speech, drvLog tail), boarding frames where the vehicle moved >3 cm (bmv),
// the first riding frames (early), placement-to-render drift, and the longest busy CPU stretch with its game callers.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8937);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const NAMES = (process.argv[2] || 'Dump Truck,Combine Harvester,Grain Truck,Four-Wheel-Drive Articulated Tractor,Row-Crop Tractor,Excavator,Single-Drum Soil Compactor,Tandem Vibratory Roller,Forklift,Pickup Truck,Helicopter,Snowmobile,Home-built ultralight airplane').split(',');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 240, height: 160 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/vglb|GLB|glb/.test(m.text())) console.log('  console: ' + m.text().slice(0, 200)); });
  await p.goto(`http://localhost:${PORT}/?keloadult=1`, { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(15000);
  if (process.env.DISCO) await p.evaluate(ms => { window.DISCO = ms; }, +process.env.DISCO);
  await p.evaluate(() => {
    if (typeof noticeNewPlaces === 'function') noticeNewPlaces = async () => {}; if (typeof practiseSkill === 'function') practiseSkill = async () => false; decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; isBrainPaused = true;   // (no errand of his own takes him away on the walk to the door, BUG-306)
    // (the pedal IK's moment: his root, the foot and the target as it left them, to compare with the record)
    { const base = keloApplyPedals; window.PEDAL_AT = null;
      keloApplyPedals = function (dt, ctx, legs, toLocal) { base(dt, ctx, legs, toLocal); if (!keloIK.pedalT) return;
        keloGroup.updateMatrixWorld(true); const W = o => o.getWorldPosition(new THREE.Vector3());
        window.PEDAL_AT = { root: keloGroup.position.clone(), yaw: keloGroup.rotation.y, fL: W(keloLeftFoot), tL: keloIK.pedalT.L.clone() }; }; }
    // (each test drive would queue "park it back at its bay", which then runs alongside the next one)
    scheduleReturnHome = () => {};
    const U = 1.6, W = o => o.getWorldPosition(new THREE.Vector3());
    window.REC = null;
    const base = renderer.render.bind(renderer);
    renderer.render = function (s, c) {
      try { if (window.REC && state.riding === REC.id) {
        const m = vehicleMeshes[state.riding], C = keloCabOf(m), cur = keloClip.cur;
        if (C && cur && cur.A.name === 'drive') {
          scene.updateMatrixWorld();
          if (cur.phase === 'loop') {
            const hip = W(keloLeftLeg).add(W(keloRightLeg)).multiplyScalar(0.5), F = keloIK.pedalHas ? keloIK.pedalT : null;
            const palm = (h, e) => { const w = W(h); return w.add(w.clone().sub(W(e)).normalize().multiplyScalar(KELO_PALM)); };
            REC.pend = ([hip.distanceTo(W(C.hp)), C.hand.l ? palm(keloLeftHand, keloLeftElbow).distanceTo(W(C.hand.l)) : 0, C.hand.r ? palm(keloRightHand, keloRightElbow).distanceTo(W(C.hand.r)) : 0,
              F ? W(keloLeftFoot).distanceTo(F.L) : -1, F ? W(keloRightFoot).distanceTo(F.R) : -1].map(v => v / U * 100));
            // (what was going on that frame, for the worst ones: loop frame, clip time, frame dt, speed, cab rebuilt, root eased)
            const now = performance.now(), v = (state.vehicles || []).find(x => x.id === REC.id) || {};
            REC.pend.info = { atIK: window.PEDAL_AT ? (() => { const A = window.PEDAL_AT, c = x => +(x / U * 100).toFixed(1), fr = (() => { const T = keloCabFeetTargets(); return T ? T.L.clone() : null; })();
                return { gapAtIK: c(A.fL.distanceTo(A.tL)), rootSince: c(keloGroup.position.distanceTo(A.root)), yawSince: +(keloGroup.rotation.y - A.yaw).toFixed(4), footSince: c(W(keloLeftFoot).distanceTo(A.fL)), tgtFreshVsIK: fr ? c(fr.distanceTo(A.tL)) : null }; })() : null, kneeL: typeof keloLeftKnee !== 'undefined' ? [keloLeftKnee.rotation.y, keloLeftKnee.rotation.z].map(x => +x.toFixed(3)) : 'n/a', kneeR: typeof keloRightKnee !== 'undefined' ? [keloRightKnee.rotation.y, keloRightKnee.rotation.z].map(x => +x.toFixed(3)) : 'n/a', pw: +keloIK.pedalW.toFixed(2), i: REC.loop.length, t: +cur.t.toFixed(2), dt: REC.tPrev ? +(now - REC.tPrev).toFixed(0) : 0, sp: +((typeof keloMotion !== 'undefined' && keloMotion.speed) || 0).toFixed(2),
              newCab: REC.C && REC.C !== C, ease: typeof keloMotion !== 'undefined' && keloMotion.root ? +(keloMotion.root.k || 0).toFixed(2) : null, vx: +(v.x || 0).toFixed(1), vz: +(v.z || 0).toFixed(1),
              // (the clip and its blend, and how much of each hand the reach holds: a both-hands gap with the vehicle steady)
              clip: cur.A.name + ':' + cur.phase, cw: +(keloClip.w || 0).toFixed(2), act: state.currentAction || state.moodTitle || '',
              rw: typeof keloIK !== 'undefined' ? [+(keloIK.reachWL || 0).toFixed(2), +(keloIK.reachWR || 0).toFixed(2)] : null,
              // (each grip past his arm's reach from its shoulder, cm; the wheel's turn; each foot target past his leg's reach)
              past: [[keloLeftArm, C.hand.l], [keloRightArm, C.hand.r]].map(([a, g]) => g ? +((W(a).distanceTo(W(g)) - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM)) / U * 100).toFixed(1) : null),
              wheel: (() => { const w = typeof keloSteeringWheelOf === 'function' ? keloSteeringWheelOf(m) : null; return w ? +w.rotation.z.toFixed(2) + '/' + +w.rotation.y.toFixed(2) : null; })(),
              // (the eased reach point's distance from each grip, cm: a lag; and each grip's move on the vehicle this frame, cm)
              lag: typeof keloIK !== 'undefined' ? [[keloIK.reachPosL, C.hand.l], [keloIK.reachPosR, C.hand.r]].map(([p, g]) => g ? +(p.distanceTo(W(g)) / U * 100).toFixed(1) : null) : null,
              gmove: (() => { const g = C.hand.l && C.wrap.worldToLocal(W(C.hand.l)); const d = g && REC.gPrev ? +(g.distanceTo(REC.gPrev) / U * 100).toFixed(2) : null; REC.gPrev = g; return d; })(),
              legPast: F ? [[keloLeftLeg, F.L], [keloRightLeg, F.R]].map(([h, t]) => +((W(h).distanceTo(t) - (KELO_THIGH + KELO_SHIN)) / U * 100).toFixed(1)) : null };
            if (REC.uv) { const u = REC.uv; REC.pend.info.drift = { hp: +(W(C.hp).distanceTo(u.hp) / U * 100).toFixed(1), kelo: +(keloGroup.position.distanceTo(u.kp) / U * 100).toFixed(1), mpos: +(m.position.distanceTo(u.mp) / U * 100).toFixed(1), mrot: +((m.rotation.x - u.mr.x) * 57.3).toFixed(2) + ',' + ((m.rotation.y - u.mr.y) * 57.3).toFixed(2) + ',' + ((m.rotation.z - u.mr.z) * 57.3).toFixed(2), mini: u.mini ? +((m.userData.mini.rotation.z - u.mini.z) * 57.3).toFixed(2) : null, wq: +(C.wrap.getWorldQuaternion(new THREE.Quaternion()).angleTo(u.mq) * 57.3).toFixed(2) }; }
            REC.tPrev = now; REC.C = C; REC.nR = (REC.nR || 0) + 1; REC.pend.info.nR = REC.nR;
            if (REC.pend[0] > 50 && !REC.stack) REC.stack = new Error().stack.split('\n').slice(2, 9).map(l => l.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ');
          } else if (cur.phase === 'in') {
            const sole = Math.min(W(keloLeftFoot).y, W(keloRightFoot).y) - KELO_IK.ankle, P = keloGroup.position;
            C.steps.forEach((n, i) => { const S = C.wrap.localToWorld(keloCabStepRoot(C, n, new THREE.Vector3())), y = C.wrap.localToWorld(C.A[n].clone()).y, d = P.distanceTo(S);
              if (!REC.steps[i] || d < REC.steps[i].d) REC.steps[i] = { d, across: Math.hypot(P.x - S.x, P.z - S.z) / U * 100, sole: (sole - y) / U * 100 }; });
          }
          REC.slide = C.slide / U * 100;
        }
      } } catch (e) { window.RECERR = String(e); }
      if (window.NORENDER) { scene.updateMatrixWorld(); return; }
      return base(s, c);
    };
    window.NORENDER = true;
    { const baseUV = updateVehicles; updateVehicles = function (t) { baseUV(t); try { if (window.REC && state.riding === REC.id) { const m = vehicleMeshes[state.riding], C = keloCabOf(m); if (C) { m.updateMatrixWorld(true); REC.uv = { hp: W(C.hp), kp: keloGroup.position.clone(), mp: m.position.clone(), mr: m.rotation.clone(), mini: m.userData.mini ? m.userData.mini.rotation.clone() : null, mq: C.wrap.getWorldQuaternion(new THREE.Quaternion()) }; } } } catch (e) { window.RECERR = 'uv ' + e; } }; }
    // (time spent in named game functions, per animation frame: what fills a long boarding frame)
    window.FT = {};
    for (const n of ['updateVehicles', 'keloLocomote', 'beginKeloPose', 'finishKeloPose', 'keloApplyReach', 'keloApplyPedals', 'keloCabOf', 'renderVehicles3D', 'keloClipRoot', 'vehicleRideFrame',
      'keloAction', 'nextPathDirection', 'findPath', 'drvStep', 'manPlan', 'keloSimAdvance', 'renderAllUI', 'buildVehicleMesh', 'vehicleDestination', 'canDriveThere', 'updateRealism', 'chunkFrame']) {
      const f = window[n]; if (typeof f !== 'function') continue;
      window[n] = function () { const t0 = performance.now(); try { return f.apply(this, arguments); } finally { FT[n] = (FT[n] || 0) + performance.now() - t0; } };
    }
  });
  const rows = [];
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  for (const name of NAMES) {
    const t0 = Date.now(); await cdp.send('Profiler.start');
    const info = await p.evaluate(async (name) => {
      for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
      const v = registerVehicle(name); if (!v) return { err: 'no vehicle type for ' + name };
      v.fuel = 100;
      for (let i = 0; i < 900; i++) { const m = vehicleMeshes[v.id]; if (m && keloCabOf(m)) break; await new Promise(r => setTimeout(r, 100)); }
      const m = vehicleMeshes[v.id]; if (!keloCabOf(m)) return { err: 'no GLB anchors on ' + name + ' (' + (m && m.userData.glbModel) + ')' };
      // (he walks to the door first: driveVehicle boards after waitForArrival, which gives up after 60 s or when another
      // routine moves the target, so a far vehicle was boarded from 15-73 m away; reported to the driving machine)
      for (let k = 0; k < 8; k++) { const sp = boardingSpot(v); if (Math.hypot(state.botPos.x - sp.x, state.botPos.z - sp.z) < 0.8) break; state.targetPos = { ...sp }; await waitForArrival(30000); }
      { const C = keloCabOf(m), S = o => o.getWorldScale(new THREE.Vector3()).x.toFixed(3); window.PROBE = 'wrapScale ' + S(C.wrap) + ' meshScale ' + S(m) + ' parts ' + !!C.wrap.userData.parts + ' hp ' + JSON.stringify(C.A.hpoint); }
      window.REC = { id: v.id, loop: [], steps: [] };
      const start = performance.now(); let frames = 0, prevT = 0, prevP = null; REC.hand = { in: 0, out: 0, at: '' }; REC.hitch = { board: 0, ride: 0 };
      const Wp = (h, e) => { const w = h.getWorldPosition(new THREE.Vector3()); return w.add(w.clone().sub(e.getWorldPosition(new THREE.Vector3())).normalize().multiplyScalar(KELO_PALM)); };
      const fc = (ts) => { frames++; if (!window.REC) return;
        if (REC.pend) { REC.loop.push(REC.pend); REC.pend.info.lastRoot = REC.lastRoot; REC.pend.info.lastVeh = REC.lastVeh; REC.pend = null; } REC.nR = 0;
        const cur = keloClip.cur, ph = cur && cur.A.name === 'drive' ? cur.phase : null, dt = prevT ? ts - prevT : 0; prevT = ts;
        if (state.riding === REC.id && REC.boardGap === undefined) { const m = vehicleMeshes[REC.id]; REC.boardGap = prevP ? Math.hypot(prevP.root.x - m.position.x, prevP.root.z - m.position.z) / 1.6 : -1; }
        if (REC.lastPh !== ph) { (REC.phases = REC.phases || []).push((ph || '-') + '@' + frames); REC.lastPh = ph; }
        const top = Object.entries(window.FT).filter(e => e[1] > 5).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', '); window.FT = {};
        if (state.riding === REC.id && (ph === 'in' || ph === null || (ph === 'loop' && REC.loop.length < 20))) { if (dt > REC.hitch.board) { REC.hitch.board = dt; REC.hitch.boardTop = top + ' [' + ph + ']'; } }
        else if (ph) { if (dt > REC.hitch.ride) { REC.hitch.ride = dt; REC.hitch.rideTop = top + ' [' + ph + ']'; } }
        const P = { l: Wp(keloLeftHand, keloLeftElbow), r: Wp(keloRightHand, keloRightElbow), ph, root: keloGroup.position.clone(), t: cur ? cur.t : 0, u: (keloCabOf(vehicleMeshes[REC.id]) || {}).climbU, rid: state.riding, walk: state.isWalking, veh: vehicleMeshes[REC.id] ? vehicleMeshes[REC.id].getWorldPosition(new THREE.Vector3()) : null, vm: vehicleMeshes[REC.id] };
        if (prevP && (ph === 'in' || ph === 'out') && prevP.ph === ph) for (const k of ['l', 'r']) { const d = P[k].distanceTo(prevP[k]) / 1.6 * 100; if (d > REC.hand[ph]) { REC.hand[ph] = d; if (d >= Math.max(REC.hand.in, REC.hand.out)) REC.hand.at = ph + ' ' + k + ' ' + d.toFixed(1) + ' cm, frame ' + dt.toFixed(0) + ' ms, root ' + (P.root.distanceTo(prevP.root) / 1.6 * 100).toFixed(1) + ' cm, clip t ' + prevP.t.toFixed(2) + '->' + P.t.toFixed(2) + ' u ' + prevP.u + '->' + P.u + ' riding ' + prevP.rid + '->' + P.rid + ' walk ' + prevP.walk + '->' + P.walk + ' vehicle moved ' + (P.veh && prevP.veh ? (P.veh.distanceTo(prevP.veh) / 1.6 * 100).toFixed(1) : '?') + ' cm' + (P.vm !== prevP.vm ? ' (new mesh)' : ''); } }
        if (prevP) { REC.lastRoot = +(P.root.distanceTo(prevP.root) / 1.6 * 100).toFixed(1); REC.lastVeh = P.veh && prevP.veh ? +(P.veh.distanceTo(prevP.veh) / 1.6 * 100).toFixed(1) : null; REC.lastYaw = P.vm ? +P.vm.rotation.y.toFixed(3) : null; }
        if (prevP && P.veh && prevP.veh && state.riding === REC.id && (ph !== 'loop' || REC.loop.length < 30)) { const d = P.veh.clone().sub(prevP.veh).divideScalar(0.016); const dy = P.vm.rotation.y - prevP.vm.rotation.y;
          (REC.bmv = REC.bmv || []).push({ f: frames, ph: ph || '-', pph: prevP.ph || '-', cur: keloClip.cur ? keloClip.cur.A.name + ':' + keloClip.cur.phase + '@' + keloClip.cur.t.toFixed(2) : 'none', dt: +dt.toFixed(0), dx: +(d.x*0.016).toFixed(1), dy: +(d.y*0.016).toFixed(1), dz: +(d.z*0.016).toFixed(1), yaw: +(dy * 57.3).toFixed(1), board: keloCabBoarding(), man: !!(typeof manState !== 'undefined' && manState.traj), lp: REC.loop.length, newMesh: P.vm !== prevP.vm }); }
        if (state.riding === REC.id && (REC.early = REC.early || []).length < 6) { const vv = state.vehicles.find(x => x.id === REC.id), k = keloSim, r = q => q ? (+q.x).toFixed(2) + ',' + (+q.z).toFixed(2) : '-';
          REC.early.push({ f: frames, ph: ph || '-', clip: keloClip.cur ? keloClip.cur.A.name + ':' + keloClip.cur.phase : 'none', bot: r(state.botPos), tgt: r(state.targetPos), cur: r(k.cur), prev: r(k.prev), a: +k.alpha.toFixed(2), n: k.steps, mesh: r(P.vm.position), v: r(vv), walk: state.isWalking, man: !!(typeof manState !== 'undefined' && manState.traj) }); }
        prevP = P; requestAnimationFrame(fc); };
      requestAnimationFrame(fc);
      // (DISCO=<ms>: a discovery ("Found a ...") that long into the ride, as one fired while driving; machine #11's repro)
      if (window.DISCO) (async () => { for (let i = 0; i < 600 && state.riding !== v.id; i++) await new Promise(r => setTimeout(r, 50));
        await new Promise(r => setTimeout(r, window.DISCO)); window.DISCO_AT = { riding: state.riding === v.id, speech: null }; try { await noticeNewPlaces(); } catch (e) { window.DISCO_AT.err = String(e); } window.DISCO_AT.speech = state.speechBubble; })();
      // (the first place round about that this one can be driven to from where it stands: a wide machine has few)
      const goals = [[30, 6], [-30, 6], [6, 30], [6, -30], [18, 18], [-18, 18], [18, -18], [-18, -18], [14, 0], [-14, 0], [0, 14], [0, -14]].map(([x, z]) => ({ x: v.x + x, z: v.z + z })); let goal = goals[0];
      if (typeof canDriveThere === 'function') for (const g of goals) { let ok = false; try { ok = await canDriveThere(v, g); } catch (e) {} if (ok) { goal = g; break; } } window.PROBE += ' goal ' + Math.round(goal.x - v.x) + ',' + Math.round(goal.z - v.z);
      let dr; try { dr = await driveVehicle(v, goal, 'live check'); } catch (e) { return { err: 'drive: ' + e }; } window.DR = JSON.stringify(dr) + (window.DISCO_AT ? ' disco ' + JSON.stringify(window.DISCO_AT) : '') + ' ' + (state.lastDriveFail || '') + ' mood ' + state.moodTitle + ' | speech ' + state.speechBubble + ' | at ' + JSON.stringify(state.botPos) + ' v ' + v.x.toFixed(1) + ',' + v.z.toFixed(1) + ' board ' + JSON.stringify(boardingSpot(v)) + ' atVeh ' + keloAtVehicle(v) + ' | drvLog ' + JSON.stringify((typeof drvLog !== 'undefined' ? drvLog : []).slice(-4)).slice(0, 900);
      // (the climb out can still be playing when the drive returns)
      for (let i = 0; i < 100 && keloClip.cur && keloClip.cur.A.name === 'drive'; i++) await new Promise(r => setTimeout(r, 100));
      const R = window.REC; window.REC = null;
      const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
      const col = k => R.loop.map(r => r[k]);
      return { n: R.loop.length, fps: frames / ((performance.now() - start) / 1000), slide: R.slide,
        hip: [med(col(0)), Math.max(...col(0))], hands: [Math.max(med(col(1)), med(col(2))), Math.max(...col(1), ...col(2))], feet: [Math.max(med(col(3)), med(col(4))), Math.max(...col(3), ...col(4))],
        boardGap: R.boardGap, stack: R.stack || '', hand: R.hand, hitch: R.hitch, phases: (R.phases || []).join(' '), worstHip: R.loop.map(r => ({ h: r[0], f: Math.max(r[3], r[4]), ...r.info })).sort((a, b) => b.h - a.h).slice(0, 2), worstFeet: R.loop.map(r => ({ f: Math.max(r[3], r[4]), ...r.info })).sort((a, b) => b.f - a.f).slice(0, 2), worst: R.loop.map(r => ({ m: Math.max(...r.slice(0, 5)), r: r.slice(0, 5).map(x => +x.toFixed(1)), ...r.info })).sort((a, b) => b.m - a.m).slice(0, 4),
        steps: R.steps.map(s => s.across.toFixed(1) + '/' + s.sole.toFixed(1)).join(' '), probe: window.PROBE, early: R.early, bmv: (R.bmv || []).filter(r => Math.hypot(r.dx, r.dy, r.dz) > 3 || Math.abs(r.yaw) > 1).slice(0, 12), recErr: (window.RECERR || '') + (' drive returned ' + window.DR), gone: state.riding };
    }, name);
    const f = a => a.map(x => x.toFixed(1)).join('/');
    { const { profile } = await cdp.send('Profiler.stop'); const byId = new Map(profile.nodes.map(n => [n.id, n])), par = new Map(); profile.nodes.forEach(n => (n.children || []).forEach(c => par.set(c, n.id)));
      const game = id => { const out = []; for (let x = id; x; x = par.get(x)) { const f = byId.get(x).callFrame; if (/kelo/.test(f.url || '')) out.push(f.functionName || '(anon)'); } return out.slice(0, 3).join('<'); }; const self = new Map(), dts = profile.timeDeltas;
      // (the longest run of samples spent under one top-level task: the hitch, and what filled it)
      let best = { ms: 0 }, cur = null;
      profile.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, k = (f.functionName || '(anon)') + ' ' + (f.url || '').split('/').pop() + ':' + f.lineNumber; const dt = (dts[i] || 0) / 1000;
        if (f.functionName === '(idle)' || f.functionName === '(program)') { if (cur && cur.ms > best.ms) best = cur; cur = null; return; }
        if (!cur) cur = { ms: 0, fns: new Map() }; cur.ms += dt; cur.fns.set(k, (cur.fns.get(k) || 0) + dt); const g = game(id); cur.g = cur.g || new Map(); cur.g.set(g, (cur.g.get(g) || 0) + dt); });
      if (cur && cur.ms > best.ms) best = cur;
      if (best.fns) console.log('   longest busy stretch ' + best.ms.toFixed(0) + ' ms: ' + [...best.fns].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' | ') + '\n     game callers: ' + [...best.g].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' | ')); }
    if (!info.err && info.slide === undefined) { console.log(name + ' RAW ' + JSON.stringify({ n: info.n, recErr: info.recErr, probe: info.probe, hitch: info.hitch, phases: info.phases }).slice(0, 1500)); continue; }
    rows.push(info.err ? `${name}: ${info.err}` : `${name}: slide ${info.slide.toFixed(1)}; hip med/max ${f(info.hip)}; hands ${f(info.hands)}; feet ${f(info.feet)} cm (${info.n} fr, ${info.fps.toFixed(0)} fps); steps across/sole ${info.steps || '-'}; hand move in/out ${(info.hand||{in:0}).in.toFixed(1)}/${info.hand.out.toFixed(1)} cm (${info.hand.at}); boarded ${info.boardGap === undefined ? '?' : info.boardGap.toFixed(1)} m from the vehicle's middle; longest frame boarding ${info.hitch.board.toFixed(0)} ms (${info.hitch.boardTop || ''}), riding ${info.hitch.ride.toFixed(0)} ms (${info.hitch.rideTop || ''})${info.recErr ? ' ERR ' + info.recErr : ''} [${((Date.now() - t0) / 1000).toFixed(0)} s]`);
    console.log(rows[rows.length - 1]); (info.bmv || []).forEach(r => console.log('   bmv ' + JSON.stringify(r))); console.log('   probe ' + info.probe); (info.early || []).forEach(r => console.log('   early ' + JSON.stringify(r)));
    if (info.worst && process.env.WORST) { info.worst.slice(0, 2).forEach(w => console.log('   worst ' + JSON.stringify(w))); console.log('   phases ' + info.phases); if (info.stack) console.log('   stack ' + info.stack); [...info.worstHip, ...info.worstFeet].forEach(w => console.log('   ' + JSON.stringify(w))); }
  }
  console.log('page errors ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  await b.close(); server.close(); process.exit(0);
});
