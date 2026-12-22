// Same as fix-std-vehicles3-qsetup.cjs, plus a 1 s snapshot while he drives the rig (botPos/rotY, targetPos, currentPath, drvState, trailer angle, drvLog tail) as "stall" (105-160 s)
// Quarry setup live: the crusher and the screen delivered (parked in the yard), then each moved by qmSetUp (the
// low-loader with its telescope, tracked off into its working place). KIND=crusher|screenplant|both.
// Per frame: Kelo's step outside riding, the plant's step, the rig's step; notes, drive log tail, where each ended.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const KINDS = (process.env.KIND || 'both') === 'both' ? ['crusher', 'screenplant'] : [process.env.KIND];
(async () => {
  // (LS=<a saved state from SAVE>: start from it, e.g. loaded and chained, and carry on)
  const g = await boot({ root: process.env.ROOT || undefined, port: +process.env.PORT || 8974, seed: 42, ls: process.env.LS ? JSON.parse(require('fs').readFileSync(process.env.LS, 'utf8')).ls : undefined });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); }; });
  if (process.env.TRAP) await P.evaluate(() => { window.__TRAPON = true; });
  let saved = false; const poll = setInterval(async () => { if (saved) return; try { const o = await P.evaluate(() => window.__lsSaved || null); if (o) { saved = true; require('fs').writeFileSync(process.env.SAVE || '/tmp/claude-0/s/603891118712/scratchpad/qs-loaded-ls.json', JSON.stringify(o)); console.log('SAVED loaded state', JSON.stringify({ ll: o.ll, v: o.v, ext: o.ext })); } } catch (e) {} }, 5000);
  const r = await P.evaluate(async KINDS => {
    const R = n => Math.round(n * 100) / 100;
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    state.isBusy = true;
    for (let i = 0; i < 1800 && (vehDriveRunning || state.riding); i++) await new Promise(r => setTimeout(r, 100));
    state.targetPos = { x: 30, z: -80 }; await waitForArrival(90000);
    const REG = n => state.vehicles.find(v => v.name === n) || (state.toolInventory.push(n), registerVehicle(n));
    const ll = REG(LOWLOADER_ASK), cr = REG('A mobile jaw crusher'), sc = REG('A vibrating screen plant with stackers');
    [ll, cr, sc].forEach(v => { v.fuel = 100; });
    state.knowHow = Object.assign(state.knowHow || {}, { lowloader: { at: 1 }, crusher: { at: 1 }, screenplant: { at: 1 } });
    const park = [cr, sc].map(v => ({ kind: v.kind, at: [R(v.x), R(v.z), R(v.rotY || 0)], clear: obstacleClearAt(v.x, v.z, 2.2) }));
    for (let i = 0; i < 100 && !(vehicleMeshes[ll.id] && vehicleMeshes[cr.id] && vehicleMeshes[sc.id]); i++) await new Promise(r => setTimeout(r, 100));
    const sizes = [cr, sc].map(v => { const b = new THREE.Box3().setFromObject(vehicleMeshes[v.id]); return { kind: v.kind, len: R((b.max.x - b.min.x) / 1.6), wid: R((b.max.z - b.min.z) / 1.6), h: R((b.max.y - b.min.y) / 1.6) }; });
    const ext = [cr, sc].map(v => llExtNeed(v, vehicleMeshes[v.id]));
    const out = { park, sizes, ext, runs: [] };
    for (const kind of KINDS) {
      const v = kind === 'crusher' ? cr : sc;
      const F = []; let L = null, on = true; const t0 = performance.now();
      const fh = { fn: () => { if (!on) return; const t = performance.now(), p = state.botPos, k = keloGroup.position, pm = vehicleMeshes[v.id], lm = vehicleMeshes[ll.id];
        const c = { t, k: [k.x, k.z], p: pm ? [pm.position.x, pm.position.z] : null, l: lm ? [lm.position.x, lm.position.z] : null, rd: state.riding ? 1 : 0 };
        if (L) F.push({ dt: t - L.t, dk: Math.hypot(c.k[0] - L.k[0], c.k[1] - L.k[1]), dp: c.p && L.p ? Math.hypot(c.p[0] - L.p[0], c.p[1] - L.p[1]) : 0, dl: c.l && L.l ? Math.hypot(c.l[0] - L.l[0], c.l[1] - L.l[1]) : 0, rd: c.rd, s: R((t - t0) / 1000) });
        L = c; } };
      keloFrameHooks.push(fh);
      const notes = []; const bn = maintNote; maintNote = (k, d) => { notes.push(R((performance.now() - t0) / 1000) + ' ' + k + ' ' + JSON.stringify(d).slice(0, 160)); if (k === 'tow-arrive' && window.__TRAPON && !window.__trap) { window.__trap = []; let tp = state.targetPos; const t1 = performance.now(); Object.defineProperty(state, 'targetPos', { configurable: true, get() { return tp; }, set(x) { if (performance.now() - t1 < 3000) window.__trap.push([Math.round(performance.now() - t1), x && [Math.round(x.x * 10) / 10, Math.round(x.z * 10) / 10], new Error().stack.split('\n').slice(2, 6).map(l => l.trim().replace(/https?:[^ ]*\//, '')).join(' < ')]); tp = x; } }); }
      const out = bn(k, d); if (k === 'lowloader-tied' && !window.__lsSaved) { try { savePersistentBrainStateNow(); } catch (e) {} const o = {}; for (let i = 0; i < localStorage.length; i++) { const kk = localStorage.key(i); o[kk] = localStorage.getItem(kk); } window.__lsSaved = { ls: o, ll: [ll.x, ll.z, ll.rotY], v: [v.x, v.z, v.rotY], ext: llExt(ll) }; } return out; };
      const trk = []; const iv = setInterval(() => trk.push([R((performance.now() - t0) / 1000), R(state.botPos.x), R(state.botPos.z), state.riding === v.id ? kind : state.riding === ll.id ? 'll' : '', R(llExt(ll)), R(v.qpFold === undefined ? -1 : v.qpFold), (state.isBusy ? 'B' : '') + (state.isPracticing ? 'P' : '')]), 4000); const iv2 = setInterval(() => { if (state.riding !== ll.id) return; const lm = vehicleMeshes[ll.id]; window.__stall = window.__stall || []; window.__stall.push({ s: R((performance.now() - t0) / 1000), p: [R(state.botPos.x), R(state.botPos.z), R(state.botRotY)], tg: state.targetPos && [R(state.targetPos.x), R(state.targetPos.z)], path: currentPath.length, p0: currentPath[0] && [R(currentPath[0].x), R(currentPath[0].z)], partial: currentPathPartial, ds: { af: drvState.articFollow, hold: drvState.holdSince, clip: drvState.clipSince, rev: drvState.rev }, art: lm && lm.userData.llArtic, dl: drvLog.slice(-3).map(e => JSON.stringify(e).slice(0, 140)) }); }, 1000);
      drvLog.length = 0;
      let res; try { res = await qmSetUp(kind); } catch (e) { res = 'ERR ' + e.message; }
      on = false; maintNote = bn; clearInterval(iv);
      const win = (arr, key) => { let best = { v: 0 }; for (let i = 0; i < arr.length; i++) { let T = 0, D = 0, j = i; while (j < arr.length && T < 100) { T += arr[j].dt; D += arr[j][key]; j++; } if (T >= 100 && D / T * 1000 > best.v) best = { v: R(D / T * 1000), s: arr[i].s, maxStep: R(Math.max(...arr.slice(i, j).map(f => f[key]))) }; } return best; };
      const walk = F.filter(f => !f.rd);
      const place = qmWorkPlace(kind);
      out.runs.push({ kind, res, s: R((performance.now() - t0) / 1000), at: [R(v.x), R(v.z), R(v.rotY || 0)], off: R(Math.hypot(v.x - place.x, v.z - place.z)), set: !!v.qpSet, fold: v.qpFold, ext: llExt(ll), ll: [R(ll.x), R(ll.z)], load: ll.load || null,
        frames: F.length, keloWalkWin100: win(walk, 'dk'), keloMaxStepWalk: R(Math.max(0, ...walk.map(f => f.dk))), plantMaxStep: R(Math.max(0, ...F.map(f => f.dp))), plantWin100: win(F, 'dp'), rigMaxStep: R(Math.max(0, ...F.map(f => f.dl))), rigWin100: win(F, 'dl'), tops: ['dk', 'dp', 'dl'].map(k => [k, (k === 'dk' ? walk : F).slice().sort((a, b) => b[k] - a[k]).slice(0, 3).map(f => [f.s, R(f.dt), R(f[k]), R(f[k] / f.dt * 1000), f.rd])]),
        notes: notes.filter(n => !/artic-route-none/.test(n)).slice(0, 40), trk, drv: drvLog.slice(-150).map(e => JSON.stringify(e).slice(0, 160)), wb: state.walkBlocked, stall: (window.__stall || []).filter(x => x.s > 105 && x.s < 160), trap: (window.__trap || []).slice(0, 25), say: state.speechBubble });
    }
    return out;
  }, KINDS);
  clearInterval(poll);
  console.log(JSON.stringify(r, null, 1).slice(0, 30000));
  console.log('page errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
