// d) live haul: a working excavator moved site to site by driveVehicle (-> lowloaderTransport). Per frame: Kelo's
// state and drawn steps (outside riding), the excavator's and the rig's mesh steps.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const TO = (process.env.TO || '-226,-226').split(',').map(Number), FROM = process.env.FROM ? process.env.FROM.split(',').map(Number) : null;
(async () => {
  const g = await boot({ port: +process.env.PORT || 8967, seed: 42 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); }; });
  await P.evaluate(async () => { for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100)); state.isBusy = true; state.targetPos = { x: 30, z: -80 }; await waitForArrival(90000); });
  let saved = false; const poll = setInterval(async () => { if (saved) return; try { const o = await P.evaluate(() => window.__lsSaved || null); if (o) { saved = true; require('fs').writeFileSync(process.env.SAVE || '/tmp/claude-0/s/603891118712/scratchpad/loaded-ls.json', JSON.stringify(o)); console.log('SAVED loaded state', JSON.stringify({ ll: o.ll, ex: o.ex, ext: o.ext })); } } catch (e) {} }, 5000);
  const r = await P.evaluate(async ([TO, FROM]) => {
    const R = n => Math.round(n * 100) / 100;
    const REG = n => state.vehicles.find(v => v.name === n) || (state.toolInventory.push(n), registerVehicle(n));
    const ex = REG('A KX308 excavator'), ll = REG('A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer');
    ex.fuel = 100; ll.fuel = 100; if (FROM) { ex.x = FROM[0]; ex.z = FROM[1]; ex.rotY = FROM[2] || 0; } renderVehicles3D();
    state.knowHow = Object.assign(state.knowHow || {}, { lowloader: { at: 1 }, excavator: { at: 1 } });
    for (let i = 0; i < 100 && !(vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData.trailer && vehicleMeshes[ex.id]); i++) await new Promise(r => setTimeout(r, 100));
    const F = []; let L = null, on = true; const t0 = performance.now();
    const fh = { fn: () => { if (!on) return; const t = performance.now(), p = state.botPos, k = keloGroup.position, em = vehicleMeshes[ex.id], lm = vehicleMeshes[ll.id];
      const c = { t, p: [p.x, p.z], k: [k.x, k.y, k.z], e: em ? [em.position.x, em.position.y, em.position.z] : null, l: lm ? [lm.position.x, lm.position.z] : null, rd: state.riding === ex.id ? 'ex' : state.riding === ll.id ? 'll' : state.riding ? 'other' : '', cl: vehClimb ? vehClimb.dir : '', anim: !!llAnim[ll.id] };
      if (L) F.push({ dt: t - L.t, db: Math.hypot(c.p[0] - L.p[0], c.p[1] - L.p[1]), dd: Math.hypot(c.k[0] - L.k[0], c.k[2] - L.k[2]), dy: Math.abs(c.k[1] - L.k[1]), de: c.e && L.e ? Math.hypot(c.e[0] - L.e[0], c.e[2] - L.e[2]) : 0, dey: c.e && L.e ? Math.abs(c.e[1] - L.e[1]) : 0, dl: c.l && L.l ? Math.hypot(c.l[0] - L.l[0], c.l[1] - L.l[1]) : 0, rd: c.rd, cl: c.cl, anim: c.anim, at: c.p.map(R), s: R((t - t0) / 1000) });
      L = c; } };
    keloFrameHooks.push(fh);
    const notes = []; const bn = maintNote; maintNote = (k, d) => { notes.push(R((performance.now() - t0) / 1000) + ' ' + k + ' ' + JSON.stringify(d).slice(0, 110)); const out = bn(k, d); if (k === 'lowloader-tied' && !window.__lsSaved) { try { savePersistentBrainStateNow(); } catch (e) {} const o = {}; for (let i = 0; i < localStorage.length; i++) { const kk = localStorage.key(i); o[kk] = localStorage.getItem(kk); } window.__lsSaved = { ls: o, ll: [ll.x, ll.z, ll.rotY], ex: [ex.x, ex.z, ex.rotY], ext: typeof llExt === 'function' ? llExt(ll) : null }; } return out; };
    for (let i = 0; i < 1200 && (vehDriveRunning || state.riding); i++) await new Promise(r => setTimeout(r, 100));
    const pre = { drv: vehDriveRunning, rid: state.riding, want: llTransportWanted(ex, { x: TO[0], z: TO[1] }) };
    const from = [R(ex.x), R(ex.z)]; drvLog.length = 0;
    const trk = []; const iv = setInterval(() => trk.push([R((performance.now() - t0) / 1000), R(state.botPos.x), R(state.botPos.z), state.riding === ex.id ? 'ex' : state.riding === ll.id ? 'll' : '', state.targetPos ? R(state.targetPos.x) + ',' + R(state.targetPos.z) : '', state.walkBlocked ? state.walkBlocked.why : '']), 2000);
    let res; try { res = await driveVehicle(ex, { x: TO[0], z: TO[1] }, 'Driving the excavator to strip the topsoil'); } catch (e) { res = 'ERR ' + e.message; }
    on = false; maintNote = bn; clearInterval(iv);
    const top = (A, k) => A.slice().sort((a, b) => b[k] - a[k]).slice(0, 3).map(e => ({ ...e, dt: R(e.dt), db: R(e.db), dd: R(e.dd), de: R(e.de), dl: R(e.dl), dy: R(e.dy), dey: R(e.dey) }));
    const walkOrClimb = F.filter(e => !e.rd || e.cl);
    const sp = e => e.dt > 4 ? Math.max(e.db, e.dd) / e.dt * 1000 : 0;
    return { pre, res, s: R((performance.now() - t0) / 1000), from, ex: [R(ex.x), R(ex.z)], ll: [R(ll.x), R(ll.z)], toOff: R(Math.hypot(ex.x - TO[0], ex.z - TO[1])), rec: ex.llHaul || null, broken: ex.broken || null, frames: F.length, medDt: R(F.map(e => e.dt).sort((a, b) => a - b)[F.length >> 1] || 0),
      ridingEx: F.filter(e => e.rd === 'ex').length, ridingLl: F.filter(e => e.rd === 'll').length, climbs: F.filter(e => e.cl).length, ramps: F.filter(e => e.anim).length,
      keloWalkClimbTop: top(walkOrClimb, 'dd'), keloStateTop: top(walkOrClimb, 'db'), keloMaxSpeed: R(Math.max(0, ...walkOrClimb.map(sp))), keloWin100: (() => { let best = { v: 0 }; for (let i = 0; i < F.length; i++) { let T = 0, D = 0, j = i, ok = true; while (j < F.length && T < 100) { if (F[j].rd && !F[j].cl) { ok = false; break; } T += F[j].dt; D += Math.max(F[j].db, F[j].dd); j++; } if (ok && T >= 100 && D / T * 1000 > best.v) best = { v: R(D / T * 1000), s: F[i].s, at: F[i].at, n: j - i, maxStep: R(Math.max(...F.slice(i, j).map(f => Math.max(f.db, f.dd)))), around: F.slice(Math.max(0, i - 3), j + 3).map(f => [f.s, R(f.dt), R(f.db), R(f.dd), R(f.dy), f.rd, f.cl]) }; } return best; })(), keloSpeedTop: walkOrClimb.map(e => ({ e, v: sp(e) })).sort((a, b) => b.v - a.v).slice(0, 5).map(({ e, v }) => { const i = F.indexOf(e); return { v: R(v), s: e.s, at: e.at, rd: e.rd, cl: e.cl, dts: F.slice(Math.max(0, i - 2), i + 3).map(f => R(f.dt)), dbs: F.slice(Math.max(0, i - 2), i + 3).map(f => R(f.db)) }; }),
      exTop: top(F, 'de'), exMaxSpeedRamps: R(Math.max(0, ...F.filter(e => e.anim && e.dt > 4).map(e => e.de / e.dt * 1000))), rigTop: top(F, 'dl'), notes, drv: drvLog.slice(-40).map(e => e.what + (e.why ? ':' + e.why : '') + (e.at ? ':' + e.at : '')), wb: state.walkBlocked, llEnd: [R(ll.x), R(ll.z), R(ll.rotY || 0)], say: state.speechBubble, trk, kelo: [R(state.botPos.x), R(state.botPos.z)] };
  }, [TO, FROM]);
  clearInterval(poll);
  console.log(JSON.stringify(r, null, 0).replace(/\],"/g, '],\n"'));
  console.log('page errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
