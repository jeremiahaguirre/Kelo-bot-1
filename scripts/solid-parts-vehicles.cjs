// The vehicles' share of scripts/solid-parts.cjs: every kind driven with the whole fleet parked round it, and every move a script
// makes (tow, low-loader, trailer, bowser, garage hall, forklift). play runs in the page: { wait, free, own, step(what, fn, longest ms), arg }.
const FLEET = ['A dump truck', 'A pickup truck', 'A KX308 excavator', 'A concrete mixer truck', 'A crawler bulldozer with a six-way blade', 'A motor grader with a 14 ft moldboard', 'A single-drum vibratory soil compactor',
  'A tandem vibratory asphalt roller', 'A tracked asphalt paver with a heated screed', 'A heavy wrecker tow truck', 'A 180 hp row-crop tractor with 3-point hitch and PTO', 'A helicopter', 'A rowboat', 'A boat trailer', 'A snowmobile', 'A mountain bike'];
const LL = 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer';
const play = async ({ step, arg, wait, free, own }) => {
  readyToOperate = () => true; if (typeof lakeFrozen === 'function' && !arg.ice) lakeFrozen = () => false; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
  // (no errand of his own between the drives: a new place to look at, a practice ride, the internet cafe. One in some runs, none in others)
  noticeNewPlaces = async () => {}; browseInternet = async () => {}; if (typeof practiseSkill === 'function') practiseSkill = async () => false;
  if (typeof plantReadyForService === 'function') plantReadyForService = async () => true;
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = state.knowHow || {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } if (!v) return null; const r = typeof knowHowRule === 'function' && knowHowRule(n); if (r) state.knowHow[r.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); v.fuel = 100; return v; };
  await free();
  for (const n of arg.fleet) await REG(n);
  await wait(3000); await free();
  // metres driven by everything there is, said after every step (1.6 u a metre; what is set down somewhere else is no drive)
  let driven = 0; const was = {};
  keloFrameHooks.push({ fn: () => { for (const id in vehicleMeshes) { const m = vehicleMeshes[id]; if (!m || !m.position) continue; const p = m.position, w = was[id]; if (w) { const d = Math.hypot(p.x - w[0], p.z - w[1]); if (d < 1.5 && d > 1e-4) driven += d / 1.6; } was[id] = [p.x, p.z]; } } });
  const NOTES = []; if (typeof drvNote === 'function') { const dn = drvNote; drvNote = function (w, e) { NOTES.push({ w, at: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), +(state.botRotY || 0).toFixed(2)], ...e }); return dn.apply(this, arguments); }; }
  const plain = step; step = async (what, f, max) => { const a = driven; await plain(what, async () => { const n0 = NOTES.length, r = await f();
    // (a trip that failed says what the driving wrote down on the way: the last of it)
    const why = r === true ? '' : ' << ' + NOTES.slice(n0).filter(e => /^fuel-|gave|blocked|fail|stuck|held/.test(e.w)).slice(-14).map(e => JSON.stringify(e).replace(/"/g, '')).join(' ') + ' >>';
    return `${typeof r === 'object' ? JSON.stringify(r) : r} {${Math.round(driven - a)} m}${why}`; }, max); };
  // (the test sets a vehicle down in one frame. In another vehicle that is the test's own fault, never a drive's: it says so as a step not
  // done. The touch itself still counts, so nothing is hidden. BUG-514: part v10 put two trucks on one spot, "338.5 cm in a pickup")
  const standsIn = v => { const m = vehicleMeshes[v.id]; if (!m || typeof vsVehiclesNear !== 'function') return ''; m.updateMatrixWorld(true); const A = []; vsVehiclesNear(m.position.x, m.position.z, 20, new Set([v.id]), A); return [...vsTouches(vsPlace(vsBoxes(v.id, m).out, m.position.x, m.position.y, m.position.z, m.rotation.y), A, 0)].filter(q => q[1] > 0.05).map(q => q[0].name).join(', '); };
  const put = (v, at) => { Object.assign(v, { x: at[0], z: at[1], rotY: at[2] }); renderVehicles3D(); const w = standsIn(v); if (w) plain('THE TEST set ' + v.name + ' down', async () => 'false: in ' + w, 1000); };
  for (const [n, ...at] of arg.put || []) put(await REG(n), at);
  const at = v => { state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; };
  const D = (v, x, z, rotY) => { v.fuel = 100; v.wear = 0; return driveVehicle(v, { x, z }, 'a drive', rotY === undefined ? {} : { rotY }); };
  // (as whoever asks for it in the game, js/maintenance.js runWorkshopJob, js/machines.js: he is at work till it is done. Without it
  // an errand of his own, the internet cafe, walked him off in the middle of a tow)
  const busy = f => f();   // (the checker holds the mark now, scripts/solid-check.cjs; own: what the game begins by itself when he is free)
  // what held it on the way: name@place xN
  const HELD = {}; if (typeof drvNote === 'function') { const dn = drvNote; drvNote = function (w, e) { const k = w === 'held' || w === 'script-held' ? `${e.by}@${e.at || [Math.round(state.botPos.x), Math.round(state.botPos.z)]}${e.man ? 'M' : ''}` : /gave-up|blocked|skip|failed/.test(w) ? w : null; if (k) HELD[k] = (HELD[k] || 0) + 1; return dn.apply(this, arguments); }; }
  // how far the ways are and whether he gets there: [name, ok, metres, seconds]
  // (with LA there, (72, -100) and (100..104, -100) lie in the rail bridge's walls: the nearest places a truck can stand)
  const SPOT = s => (s === 'home' || !laExpansionOn() || s[1] > -97 || s[1] < -103 || s[0] < 70 ? s : s[0] > 90 ? [90, -103.5, ...s.slice(2)] : [62, -106, ...s.slice(2)]);
  for (const [n, ...stops0] of arg.trips || []) { const stops = stops0.map(SPOT);
    const v = await REG(n); if (!v) { await step('no ' + n, async () => 'none'); continue; }
    await free(); at(v); await wait(600);
    for (const s of stops) { await free(); const t0 = Date.now(); let m = 0, l = null; const f = { fn: () => { const p = vehicleMeshes[v.id].position; if (l) m += Math.hypot(p.x - l[0], p.z - l[1]); l = [p.x, p.z]; } }; keloFrameHooks.push(f);
      await step(n + (s === 'home' ? ' home' : ' to ' + s), async () => { const ok = s === 'home' ? await own(() => returnVehicleHome(v)) : await busy(() => D(v, ...s)); const h = Object.entries(HELD).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => k + 'x' + n).join(' '); for (const k in HELD) delete HELD[k]; return `${ok} ${Math.round(m)} u at ${v.x.toFixed(1)}, ${v.z.toFixed(1)} | ${h}`; }, 400000); keloFrameHooks.splice(keloFrameHooks.indexOf(f), 1); void t0; }
  }
  const J = {
    tow: async () => { const v = await REG(arg.v || 'A pickup truck'), tow = await REG('A heavy wrecker tow truck'); const h = homeBayFor(tow); put(tow, [h.x, h.z, h.rotY]); put(v, arg.from); v.broken = { service: 'battery', part: 'battery', at: Date.now() }; at(tow); await wait(500);
      await step('towed in', () => busy(() => maintTowIn(v, 'battery')), 900000); await free(); await step('the wrecker home', () => own(() => returnVehicleHome(tow)), 400000); },
    haul: async () => { const ex = await REG(arg.v || 'A KX308 excavator'), ll = await REG(arg.ll); if (arg.from) put(ex, arg.from); at(ex); await wait(500); void ll; await step('hauled', () => busy(() => D(ex, ...arg.to)), 1500000); },
    boat: async () => { const b = await REG('A rowboat'), t = await REG('A boat trailer'), p = await REG('A pickup truck'); stowBoatOnTrailer(b); renderVehicles3D(); void t; const pl = planTrip(b, null); (pl.missing || []).forEach(m => state.toolInventory.push(m.item)); ['tow strap', 'A trailer hitch with a ball mount', 'A set of ratchet straps', 'A set of tow chains'].forEach(n => state.toolInventory.push(n)); at(p); await step('boat trip', () => own(() => takeTrip(b, null, '')), 1500000); },
    bowser: async () => { const ex = await REG(arg.v || 'A KX308 excavator'); if (arg.from) put(ex, arg.from); ex.fuel = 20; at(ex);
      const p = q => [q.x, q.z, q.rotY || 0].map(n => +n.toFixed(1)).join(','), had = [], fn = typeof fuelNozzle === 'function' ? fuelNozzle : null; if (fn) fuelNozzle = async function (key, ...a) { const t = state.vehicles.find(q => q.id === fuelBowserTow), b = fuelDepotBowser, e = `${key}: ${t ? t.name + ' ' + p(t) : 'no truck'}, trailer ${p({ x: b.position.x, z: b.position.z, rotY: b.rotation.y })}, he ${p({ ...state.botPos, rotY: 0 })}`; const r = await fn(key, ...a); had.push(e + ' ' + r); return r; };
      // (one that drives to the pump by itself: the trailer brought to it all the same)
      await step('the fuel trailer to ' + (arg.v || 'the excavator'), () => own(async () => { if (fuelIsTracked(ex)) return fuelDepotRefuel(ex); state.isPracticing = true; try { return await fuelBringToMachine(ex, fuelNeededBy(ex)); } finally { state.isPracticing = false; } }), 1500000);
      await step('where', async () => `machine ${p(ex)} fuel ${ex.fuel} [${had.join('; ')}] ${NOTES.filter(e => /^fuel-/.test(e.w)).map(e => JSON.stringify(e).replace(/"/g, '')).join(' ')}`); },
    hall: async () => { buildGarageHall3D(); for (const n of arg.vs) { const v = await REG(n), home = [v.x, v.z, v.rotY || 0], bay = garageHallBays().find(b => b.key === 'g2'); put(v, laExpansionOn() ? [62, -103, 0] : [bay.front.x + 14, bay.front.z + 6, 0]); at(v); await wait(500); await step(n + ' into the garage hall and out', () => busy(() => garageHallVisit(v, 'oil', bay, {})), 900000); await free(); put(v, home); } },   // (each back to its own bay: both at one spot stood in each other)
    // a trip of his own with a machine on a trailer, and every frame: how far the coupler is off the ball, the angle at the hitch, how far trailer and load go in one frame
    trailer: async () => { const c = await REG(arg.cargo), t = await REG(arg.trailer), w = await REG(arg.tow); if (arg.from) put(c, arg.from); if (arg.stow) { stowBoatOnTrailer(c); renderVehicles3D(); }
      ['tow strap', 'A trailer hitch with a ball mount', 'A set of ratchet straps', 'A set of chains and load binders', 'A set of tow chains', 'A set of tire chains'].forEach(n => state.toolInventory.push(n)); tripStateNow().bogged.snowmobile = 1; state.lastSeason = null; at(w); await wait(500);
      const V = (m, x, y) => m.localToWorld(new THREE.Vector3(x, y, 0)), W1 = a => Math.atan2(Math.sin(a), Math.cos(a)), G = { ball: [0], fold: [0], jump: [0], load: [0], turn: [0] }, note = (k, v) => { if (v > G[k][0]) G[k] = [+v.toFixed(3), +w.x.toFixed(1), +w.z.toFixed(1), +state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), String(state.moodTitle || '').slice(0, 40)]; }, was = {}; let n = 0, off = 0;
      const tf = tripFrame; tripFrame = function () { tf(); const h = state.tripState && state.tripState.hitch, tm = tripMesh(t), wm = tripMesh(w), cm = tripMesh(c); if (!tm || !wm || !cm) return; [tm, wm].forEach(m => m.updateMatrixWorld(true));
        for (const [k, m] of [['jump', tm], ['load', cm]]) { const p = m.position; if (was[k]) { note(k, Math.hypot(p.x - was[k][0], p.y - was[k][1], p.z - was[k][2])); note('turn', Math.abs(W1(m.rotation.y - was[k][3]))); } was[k] = [p.x, p.y, p.z, m.rotation.y]; }
        if (h) { n++; const d = V(wm, tripHitchX(w), wm.userData.hitchY || 0.74).distanceTo(V(tm, tm.userData.tongue || 4, 0.74)); note('ball', d); if (d > 0.05) off++; note('fold', Math.abs(W1(wm.rotation.y - tm.rotation.y))); } };
      const p = planTrip(c, arg.to); await step('plan', async () => JSON.stringify({ ok: p.ok, mode: p.mode, why: p.why, missing: p.missing.map(q => q.item), drop: p.drop, route: p.cargoRoute, from: [c.x, c.z], season: currentSeason() }));
      await step('trip with ' + arg.cargo, () => own(() => takeTrip(c, arg.to, '')), 2400000); await step('measured', async () => JSON.stringify({ hitched: n, off, ...G, ends: [w, t, c].map(q => [+q.x.toFixed(1), +q.z.toFixed(1), +W1(q.rotY || 0).toFixed(2)]) })); },
  };
  // (all there is to do at the water: what a boat of each kind, a rod and a swim need, and in winter the ice)
  J.dock = async () => { for (const n of arg.boats || ['A rowboat']) { state.vehicles = state.vehicles.filter(v => vehicleTypeFor(v.name).mode !== 'water'); renderVehicles3D(); await REG(n); await step('rowing out from the dock, ' + n, () => own(() => goBoating()), 400000); await free(); } };
  // (SAVE=a save from before the shore moved: where his boats and he himself came to be, then out and back in the first of them)
  J.old = async () => { await step('where they are', async () => JSON.stringify({ he: [state.botPos.x, state.botPos.z, +keloGroup.position.y.toFixed(2), +keloFloorAt(state.botPos.x, state.botPos.z).toFixed(2)].map(v => +v.toFixed(2)), boats: state.vehicles.filter(v => vehicleTypeFor(v.name).mode === 'water').map(v => [v.name, +v.x.toFixed(1), +v.z.toFixed(1), +getAnalyticalGroundHeight(v.x, v.z).toFixed(2)]) })); await step('rowing out', () => own(() => goBoating()), 400000); };
  J.shore = async () => { const U = state.unlockedFeatures = state.unlockedFeatures || {}; U.swimming = U.swimming || { at: 1 };
    if (!arg.ice) { await step('fishing', () => own(() => goFishing()), 400000); await free(); for (const n of ['a lesson and a swim', 'a swim']) { await step(n, () => own(() => goSwimming()), 400000); await free(); } return; }
    for (const n of ['first look at the ice', 'testing the ice', 'out on the ice']) { await step(n + ', frozen ' + lakeFrozen() + ' ' + iceThicknessCm() + ' cm', () => own(() => (n[0] === 'f' ? firstLookAtIce('x') : n[0] === 't' ? (state.knowsIceRule = true, testTheIce('x')) : (state.knowsIceRule = state.knowsIceSafe = true, state.iceTestedWinter = winterId(), walkOnIce('x')))), 400000); await free(); } };
  if (arg.job) await J[arg.job]();
};
const SNOWT = 'A snowmobile trailer with a tilt deck', LOWBOY = 'A lowboy trailer for hauling the excavator';
const PAVER = 'A tracked asphalt paver with a heated screed', SCREEN = 'A screening plant', DOZER = 'A crawler bulldozer with a six-way blade', CRUSHER = 'A mobile jaw crusher', GRAIN = 'A tandem-axle grain truck with a 20 ft box and roll tarp';
const all = a => FLEET.concat(a || []);
const P = {
  // (goals beside the row-crop tractor's bay, x 28 to 36, z -6.6 to -2.6: (30, -8) and (30, -4) lay against and in the parked tractor, and what a trip came to hung on a centimetre of it)
  v1: { trips: [['A pickup truck', [34, 12], [72, -100], [104, -100], [21, 0], 'home'], ['A dump truck', [102, -98], [60, -20], 'home']] },
  v2: { trips: [['A concrete mixer truck', [60, -20], [104, -110], [20, -30], 'home'], ['A heavy wrecker tow truck', [30, -12], [100, -100], 'home']] },
  v3: { trips: [['A crawler bulldozer with a six-way blade', [72, -140], 'home'], ['A motor grader with a 14 ft moldboard', [72, -100], [20, -140], 'home'], ['A single-drum vibratory soil compactor', [40, -106], 'home']] },
  v4: { trips: [['A tandem vibratory asphalt roller', [72, -140], 'home'], ['A tracked asphalt paver with a heated screed', [72, -140], 'home'], ['A 180 hp row-crop tractor with 3-point hitch and PTO', [60, -20], 'home'], ['A mountain bike', [30, 1], [-10, 6], 'home']] },
  // others left where he drives: on the bypass, in the yard's mouth, nose to nose in the lane
  // (crawlers cross the land on the low-loader: the paver by itself only round its own yard)
  paver: { trips: [['A tracked asphalt paver with a heated screed', [24, -152], [-8, -152], 'home']] },
  v5: { put: [['A dump truck', 68.5, -20, 1.57], ['A motor grader with a 14 ft moldboard', 66, -60, 1.57], ['A tandem vibratory asphalt roller', 36, 1, 0]], trips: [['A pickup truck', [72, -100], [21, 0], [60, -34]], ['A concrete mixer truck', [72, -100], [30, -12]]] },
  v6: { fleet: ['A pickup truck', 'A heavy wrecker tow truck'], job: 'tow', from: [63.5, -44, 1.776] },
  v7: { ll: LL, fleet: all([LL]), job: 'haul', from: [104.7, -110.2, -1.53], to: [-150, -100] },
  v8: { fleet: ['A pickup truck', 'A rowboat', 'A boat trailer', 'A dump truck'], job: 'boat' },
  v9: { fleet: ['A pickup truck', 'A KX308 excavator', 'A dump truck'], job: 'bowser' },
  // (the same with the excavator elsewhere, and other machines filled from the trailer)
  v19: { fleet: ['A pickup truck', 'A KX308 excavator', 'A dump truck'], job: 'bowser', from: [30, -146, 0.4] },
  v20: { fleet: ['A pickup truck', 'A KX308 excavator', 'A dump truck'], job: 'bowser', from: [72, -112, 2.6] },
  v21: { fleet: ['A pickup truck', DOZER], job: 'bowser', v: DOZER },
  v22: { fleet: ['A pickup truck', CRUSHER], job: 'bowser', v: CRUSHER },
  // (on open ground: where it parks at first, between the two Workshops, it fills the lane and the live game drew the trailer into it)
  v23: { fleet: ['A pickup truck', GRAIN], job: 'bowser', v: GRAIN, from: [40, -138, 0.2] },
  v24: { fleet: ['A pickup truck', PAVER], job: 'bowser', v: PAVER },
  v25: { fleet: ['A pickup truck', SCREEN], job: 'bowser', v: SCREEN },
  v10: { fleet: all(), job: 'hall', vs: ['A pickup truck', 'A dump truck'] },
  v11: { fleet: ['A pickup truck', 'A snowmobile'], job: 'trailer', cargo: 'A snowmobile', trailer: SNOWT, tow: 'A pickup truck', to: 'mountain', day: 100 },
  v12: { fleet: ['A dump truck', 'A KX308 excavator'], job: 'trailer', cargo: 'A KX308 excavator', trailer: LOWBOY, tow: 'A dump truck', to: null },
  v13: { fleet: ['A pickup truck', 'A rowboat'], job: 'trailer', cargo: 'A rowboat', trailer: 'A boat trailer', tow: 'A pickup truck', to: null, stow: true, day: 200 },
  v14: { fleet: ['A pickup truck'], job: 'dock', day: 200 },
  v15: { fleet: ['A pickup truck'], job: 'dock', boats: ['Cedar-strip canoe', 'Wooden sea kayak'], day: 200 },
  v18: { fleet: ['A pickup truck'], job: 'old', day: 200 },
  v16: { fleet: ['A pickup truck'], job: 'shore', day: 200 },
  v17: { fleet: ['A pickup truck'], job: 'shore', ice: true, day: 20 },
};
// Each part runs to its end (max: real seconds, only against a run that hangs). A part of several trips also comes one vehicle at a
// time, v1a, v1b...: they run side by side, and one that is held cannot take the others' time.
for (const [k, a] of Object.entries(P)) if (a.trips && a.trips.length > 1) a.trips.forEach((t, i) => { P[k + 'abcdefg'[i]] = { ...a, trips: [t] }; });
module.exports = Object.fromEntries(Object.entries(P).map(([k, a]) => [k, { play, arg: { fleet: FLEET, ...a }, extra: true, max: 1500, game: 3000 }]));
