// The vehicles' share of scripts/solid-parts.cjs: every kind driven with the whole fleet parked round it, and every move a script
// makes (tow, low-loader, trailer, bowser, garage hall, forklift). play runs in the page: { wait, free, own, step(what, fn, longest ms), arg }.
const FLEET = ['A dump truck', 'A pickup truck', 'A KX308 excavator', 'A concrete mixer truck', 'A crawler bulldozer with a six-way blade', 'A motor grader with a 14 ft moldboard', 'A single-drum vibratory soil compactor',
  'A tandem vibratory asphalt roller', 'A tracked asphalt paver with a heated screed', 'A heavy wrecker tow truck', 'A 180 hp row-crop tractor with 3-point hitch and PTO', 'A helicopter', 'A rowboat', 'A boat trailer', 'A snowmobile', 'A mountain bike'];
const LL = 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer';
const play = async ({ step, arg, wait, free, own }) => {
  readyToOperate = () => true; if (typeof lakeFrozen === 'function') lakeFrozen = () => false; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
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
    const why = r === true ? '' : ' << ' + NOTES.slice(n0).slice(-14).map(e => JSON.stringify(e).replace(/"/g, '')).join(' ') + ' >>';
    return `${typeof r === 'object' ? JSON.stringify(r) : r} {${Math.round(driven - a)} m}${why}`; }, max); };
  const put = (v, at) => { Object.assign(v, { x: at[0], z: at[1], rotY: at[2] }); renderVehicles3D(); };
  for (const [n, ...at] of arg.put || []) put(await REG(n), at);
  const at = v => { state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; };
  const D = (v, x, z, rotY) => { v.fuel = 100; v.wear = 0; return driveVehicle(v, { x, z }, 'a drive', rotY === undefined ? {} : { rotY }); };
  // (as whoever asks for it in the game, js/maintenance.js runWorkshopJob, js/machines.js: he is at work till it is done. Without it
  // an errand of his own, the internet cafe, walked him off in the middle of a tow)
  const busy = f => f();   // (the checker holds the mark now, scripts/solid-check.cjs; own: what the game begins by itself when he is free)
  // what held it on the way: name@place xN
  const HELD = {}; if (typeof drvNote === 'function') { const dn = drvNote; drvNote = function (w, e) { const k = w === 'held' || w === 'script-held' ? `${e.by}@${e.at || [Math.round(state.botPos.x), Math.round(state.botPos.z)]}${e.man ? 'M' : ''}` : /gave-up|blocked|skip|failed/.test(w) ? w : null; if (k) HELD[k] = (HELD[k] || 0) + 1; return dn.apply(this, arguments); }; }
  // how far the ways are and whether he gets there: [name, ok, metres, seconds]
  for (const [n, ...stops] of arg.trips || []) {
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
    bowser: async () => { const ex = await REG('A KX308 excavator'); if (arg.from) put(ex, arg.from); ex.fuel = 20; at(ex); await step('the fuel trailer to the excavator', () => own(() => fuelDepotRefuel(ex)), 1500000); },
    hall: async () => { buildGarageHall3D(); for (const n of arg.vs) { const v = await REG(n), bay = garageHallBays().find(b => b.key === 'g2'); put(v, [bay.front.x + 14, bay.front.z + 6, 0]); at(v); await wait(500); await step(n + ' into the garage hall and out', () => busy(() => garageHallVisit(v, 'oil', bay, {})), 900000); await free(); put(v, arg.away); } },
  };
  if (arg.job) await J[arg.job]();
};
const all = a => FLEET.concat(a || []);
const P = {
  v1: { trips: [['A pickup truck', [34, 12], [72, -100], [104, -100], [21, 0], 'home'], ['A dump truck', [102, -98], [60, -20], 'home']] },
  v2: { trips: [['A concrete mixer truck', [60, -20], [104, -110], [20, -30], 'home'], ['A heavy wrecker tow truck', [30, -8], [100, -100], 'home']] },
  v3: { trips: [['A crawler bulldozer with a six-way blade', [72, -140], 'home'], ['A motor grader with a 14 ft moldboard', [72, -100], [20, -140], 'home'], ['A single-drum vibratory soil compactor', [40, -106], 'home']] },
  v4: { trips: [['A tandem vibratory asphalt roller', [72, -140], 'home'], ['A tracked asphalt paver with a heated screed', [72, -140], 'home'], ['A 180 hp row-crop tractor with 3-point hitch and PTO', [60, -20], 'home'], ['A mountain bike', [30, -4], [-10, 6], 'home']] },
  // others left where he drives: on the bypass, in the yard's mouth, nose to nose in the lane
  // (crawlers cross the land on the low-loader: the paver by itself only round its own yard)
  paver: { trips: [['A tracked asphalt paver with a heated screed', [24, -152], [-8, -152], 'home']] },
  v5: { put: [['A dump truck', 68.5, -20, 1.57], ['A motor grader with a 14 ft moldboard', 66, -60, 1.57], ['A tandem vibratory asphalt roller', 36, 1, 0]], trips: [['A pickup truck', [72, -100], [21, 0], [60, -34]], ['A concrete mixer truck', [72, -100], [30, -8]]] },
  v6: { fleet: ['A pickup truck', 'A heavy wrecker tow truck'], job: 'tow', from: [63.5, -44, 1.776] },
  v7: { ll: LL, fleet: all([LL]), job: 'haul', from: [104.7, -110.2, -1.53], to: [-150, -100] },
  v8: { fleet: ['A pickup truck', 'A rowboat', 'A boat trailer', 'A dump truck'], job: 'boat' },
  v9: { fleet: ['A pickup truck', 'A KX308 excavator', 'A dump truck'], job: 'bowser' },
  v10: { fleet: all(), job: 'hall', vs: ['A pickup truck', 'A dump truck'], away: [72, -140, 0] },
};
// Each part runs to its end (max: real seconds, only against a run that hangs). A part of several trips also comes one vehicle at a
// time, v1a, v1b...: they run side by side, and one that is held cannot take the others' time.
for (const [k, a] of Object.entries(P)) if (a.trips && a.trips.length > 1) a.trips.forEach((t, i) => { P[k + 'abcdefg'[i]] = { ...a, trips: [t] }; });
module.exports = Object.fromEntries(Object.entries(P).map(([k, a]) => [k, { play, arg: { fleet: FLEET, ...a }, extra: true, max: 1500, game: 3000 }]));
