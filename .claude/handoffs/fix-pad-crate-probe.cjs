// BUG-73 live: a crate on the Post Office pad, the forklift fetches it. Per frame: forklift step and turn, Kelo's step
const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ root: process.env.ROOT || '/home/user/pad/_site', port: +process.env.PORT || 8951, seed: +process.env.SEED || 7 });
  const P = g.page; P.setDefaultTimeout(0);
  const run = await P.evaluate(async RUNS => {
    window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; inSnow = () => false;
    const R = n => Math.round(n * 1000) / 1000, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    for (let i = 0; i < 1800 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    doWhenFree = () => false;
    const fl = theForklift() || (state.toolInventory.push('A forklift'), registerVehicle('A forklift'));
    for (let i = 0; i < 100 && !vehicleMeshes[fl.id]; i++) await new Promise(r => setTimeout(r, 100));
    state.knowHow = Object.assign(state.knowHow || {}, { forklift: { at: 1 } }); readyToOperate = () => true;
    const notes = []; const dn = drvNote; drvNote = (w, e) => { notes.push([R(state.botPos.x), R(state.botPos.z), w, e && JSON.stringify(e).slice(0, 90)]); return dn(w, e); };
    const ats = []; const base = driveVehicle; driveVehicle = async (v, t, l, o) => { const r = await base(v, t, l, o); ats.push({ l, r, at: [R(v.x), R(v.z), R(v.rotY)], want: [R(t.x), R(t.z), o && R(o.rotY)] }); return r; };
    const out = [];
    for (let n = 0; n < RUNS; n++) {
      fl.charge = 100; notes.length = ats.length = 0;
      const start = [R(fl.x), R(fl.z), R(fl.rotY)];
      state.poCrate = null; poCrateShow(); poCratePadPut('titanium plate');
      let L = null, mv = 0, mvAt, mt = 0, mk = 0, mkAt, lift = null, frames = 0, town = 0; const t0 = performance.now();
      const fh = { fn: () => { frames++; const m = vehicleMeshes[fl.id], k = keloGroup.position; if (!m) return;
        if (state.riding && inTownNoVehicles(m.position.x, m.position.z)) town++;
        if (!state.poCrate && !lift) lift = { v: [R(m.position.x), R(m.position.z), R(wrap(m.rotation.y))], spot: [R(poCratePadSpot().x), R(poCratePadSpot().z)], offLine: R(Math.abs(wrap(m.rotation.y - SITE.poCratePad.ry))) };
        if (L) { const d = Math.hypot(m.position.x - L.x, m.position.z - L.z); if (d > mv) { mv = d; mvAt = [R(m.position.x), R(m.position.z), state.moodTitle, R(performance.now() - L.t)]; } mt = Math.max(mt, Math.abs(wrap(m.rotation.y - L.r)));
          const kd = Math.hypot(k.x - L.kx, k.z - L.kz); if (kd > mk) { mk = kd; mkAt = [R(k.x), R(k.z), state.moodTitle, R(performance.now() - L.t)]; } }
        L = { x: m.position.x, z: m.position.z, r: m.rotation.y, kx: k.x, kz: k.z, t: performance.now() }; } };
      keloFrameHooks.push(fh);
      let ok; try { ok = await forkliftFetchPoCrate(); } catch (e) { ok = 'ERR ' + e.stack.slice(0, 300); }
      keloFrameHooks.splice(keloFrameHooks.indexOf(fh), 1);
      out.push({ n, ok, s: R((performance.now() - t0) / 1000), frames, start, lift, crateLeft: !!state.poCrate, onForks: fl.flCrate || null, say: state.speechBubble, drives: ats.slice(), flMaxStep: R(mv), mvAt, flMaxTurn: R(mt), keloMaxStep: R(mk), mkAt, town, pallet: (state.workshop.pallets || [])[0], notes: notes.slice(-14) });
      fl.flCrate = null;
    }
    return out;
  }, +process.env.RUNS || 2);
  run.forEach(r => console.log(JSON.stringify(r)));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
