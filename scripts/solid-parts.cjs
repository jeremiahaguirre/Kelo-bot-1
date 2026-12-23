// What scripts/solid-check.cjs plays, each part about a minute. play runs in the page: { wait, step(what, fn, longest ms), own, arg }; own(fn) for a routine of the game's own.
const walks = async ({ step, arg }) => {
  const go = async p => { state.isBusy = true; state.currentLocKey = 'custom'; state.customPlaceName = 'a walk'; state.targetPos = { x: p.x, z: p.z }; const d = Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z); await waitForArrival(20000 + d * 1200); const off = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z), g = walkGoalFor(p), left = Math.hypot(state.botPos.x - g.x, state.botPos.z - g.z); if (interiorVisitNow) return 'gone in';   // (the cafe, the NetNode, the Post Office: at the door he goes in)
    return (left > 2.2 && !keloArrivedAt(p, 0.3) ? 'NOT REACHED by ' + left.toFixed(1) + ' u, ' : '') + off.toFixed(1) + ' u from it'; };
  const all = [], add = (n, p) => { if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) all.push({ n, x: p.x, z: p.z }); };
  Object.entries(TOWN_LOCATIONS).forEach(([k, p]) => add(k, p)); GOAL_SPOTS.forEach(s => add(s.place, s)); Object.entries(UPGRADE_ANCHORS).forEach(([k, p]) => add('upgrade ' + k, p));
  Object.entries(PASTIME_SPOTS).forEach(([k, p]) => add('pastime ' + k, p)); Object.entries(MAP_LAYOUT).forEach(([k, p]) => add('map ' + k, p));
  const deep = (o, n, d = 0) => { if (!o || typeof o !== 'object' || d > 3) return; if (Number.isFinite(o.x) && Number.isFinite(o.z)) add(n, o); else Object.entries(o).forEach(([k, v]) => deep(v, n + '.' + k, d + 1)); }; deep(SITE, 'SITE');
  (state.vehicles || []).forEach(v => { try { add('vehicle ' + v.name, boardingSpot(v)); } catch (e) { /* none */ } });
  // (and round the buildings of a yard: a little off each corner and side of what the map lists as a rectangle)
  (function rects(o, n, d = 0) { if (!o || typeof o !== 'object' || d > 3) return; if (Number.isFinite(o.minX) && Number.isFinite(o.maxZ) && o.maxX - o.minX < 200) { for (const [u, v] of [[0.1, 0.1], [0.5, 0.2], [0.9, 0.1], [0.2, 0.5], [0.8, 0.5], [0.1, 0.9], [0.5, 0.8], [0.9, 0.9]]) add(n, { x: o.minX + (o.maxX - o.minX) * u, z: o.minZ + (o.maxZ - o.minZ) * v }); } else Object.entries(o).forEach(([k, v]) => rects(v, n + '.' + k, d + 1)); })(arg.rects ? SITE[arg.rects] : null, arg.rects);
  const b = arg.box, seen = new Set(), list = all.filter(p => p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3] && !seen.has(Math.round(p.x) + ',' + Math.round(p.z)) && seen.add(Math.round(p.x) + ',' + Math.round(p.z)));
  if (arg.from) { state.botPos = { ...arg.from }; state.targetPos = { ...arg.from }; }
  // (every third one on: ways across each other, not round and round next door)
  for (let k = 0; k < 3; k++) for (let i = k; i < list.length; i += 3) await step('walk to ' + list[i].n, () => go(list[i]), 200000);
};
// Every machine on some floors, one after the other as they come and in a mixed order, a second and a half at each
const floors = async ({ step, arg, wait }) => {
  buildWorkshop3D();
  const keys = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === arg.building && arg.floors.includes(d.floor || 1)).map(d => d.key);
  const o = arg.building === 'shop' ? siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0) : null;
  if (o) { state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; }
  const order = arg.mix ? keys.map((k, i) => [(i * 7) % keys.length, k]).sort((a, b) => a[0] - b[0]).map(q => q[1]) : keys;
  const stops = order.map(key => ({ key, floor: WORKSHOP_MACHINES[key].floor || 1, act: async () => { window.__solid.step = 'from ' + key; await wait(1500); return true; } }));
  // (five machines a visit: one he finds no way to ends that visit, not the round; what was not reached is a failure of its own)
  for (let i = 0; i < stops.length; i += 5) await step('round ' + arg.building + ' ' + arg.floors + ': ' + order.slice(i, i + 5), async () => { const r = await goIntoWorkshop({ title: 'A look round', stops: stops.slice(i, i + 5) }), n = Array.isArray(r) ? r.filter(q => q === true).length : 0; return n === order.slice(i, i + 5).length ? 'all ' + n : 'NOT REACHED: ' + order.slice(i + n, i + 5); }, 900000);
};
const job = async ({ step, arg, own }) => {
  buildWorkshop3D(); state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  const w = workshopState(); w.kept = w.kept || {}; const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
  for (const key of arg.jobs) { const def = WORKSHOP_MACHINES[key]; if (!def || !def.plan) { await step('job ' + key, async () => 'false: no such job', 1000); continue; } w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] };
    for (const k of jobNeeds(def, {})) { const q = WORKSHOP_SUPPLIES[k]; if (q && !supplyOwned(k)) { state.toolInventory.push(q.ask); w.kept[q.ask.toLowerCase()] = 1; } }
    wsHeavyForJob(def, {}).forEach(h => { wsUpstairs()[h.name.toLowerCase()] = 1; });   // (up already: the forklift's trip is the forklift's own part)
    await step('job ' + key, () => own(() => runMachineJob(key, {})), 1500000); }
};
const indoors = async ({ step, wait }) => {
  for (const key of ['cafe', 'cyber', 'post_office']) { const p = TOWN_LOCATIONS[key]; await step('visit ' + key, async () => { state.isBusy = true; state.currentLocKey = key; state.targetPos = { x: p.x, z: p.z }; await waitForArrival(90000); const v = interiorVisitNow || interiorEnsureVisit(key); if (!v) return 'no visit'; await wait(9000); state.isBusy = false; state.targetPos = { x: p.x + 4, z: p.z + 4 }; await v.done; return 'done'; }, 240000); }
  // (how near he really came to each stand is measured: a trip that ends well without having been there is not one)
  const looks = async (key, stands) => { const s = basementSite(key), at = stands.map(q => siteToWorld(s, q.x, q.z, 0)), near = at.map(() => 99); let on = true; (async () => { while (on) { if (indoorTrip.active && indoorTrip.pos) at.forEach((p, i) => { near[i] = Math.min(near[i], Math.hypot(indoorTrip.pos.x - p.x, indoorTrip.pos.z - p.z)); }); await wait(33); } })();
    const r = await goIndoors(key, stands.map(q => ({ mode: 'look', level: 0, stand: q }))); on = false; const miss = near.map((d, i) => [i, d]).filter(q => q[1] > 0.6); return r !== true ? 'false' : miss.length ? 'NOT REACHED: ' + miss.map(([i, d]) => 'stand ' + i + ' by ' + d.toFixed(1)) : 'all ' + near.length; };
  await step('storehouse', () => looks('storehouse', [basementSite('storehouse').kioskStand, basementSite('storehouse').pickupStand]), 500000);
  await step('museum', () => looks('museum', MUSEUM_PLINTHS.map(p => { const d = Math.hypot(p.x, p.z) || 1; return { x: p.x - p.x / d * 1.1, z: p.z - p.z / d * 1.1 }; })), 500000);
};
// Drives between places by road and over the yard, in several vehicles; the driving itself is js/driving.js and js/manoeuvre.js
const drives = async ({ step, arg, wait, own }) => {
  for (const [name, stops] of arg.trips) { const v = state.vehicles.find(q => q.name === name) || (state.belongings.push({ name, category: 'vehicle' }), registerVehicle(name)); if (!v) continue; renderVehicles3D();
    for (let i = 0; i < 80 && !vehicleMeshes[v.id]; i++) await wait(100);
    state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
    for (const [x, z] of stops) await step(name + ' to ' + x + ',' + z, () => own(() => { v.fuel = 100; return driveVehicle(v, { x, z }, 'a drive'); }), 200000); }
};
// Vehicles parked a moment ago, away from their bays: from the far side of each round to its door, and back (he got out, saw to the
// boat, and his way back to the door was a straight line through the pickup)
const parked = async ({ step, arg, wait }) => {
  const have = n => state.vehicles.find(q => q.name === n) || (state.belongings.push({ name: n, category: 'vehicle' }), registerVehicle(n));
  const to = async p => { state.isBusy = true; state.currentLocKey = 'custom'; state.customPlaceName = 'round it'; state.targetPos = { ...p }; await waitForArrival(40000); const d = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z); state.isBusy = false; return (d > 1.3 ? 'NOT REACHED by ' : '') + d.toFixed(1) + ' u'; };
  // (open ground, 13 clear on every side: between the rocks at the foot of the hill nobody gets round a truck)
  let open = null; for (let r = 0; r < 90 && !open; r += 3) for (let k = 0; k < 16 && !open; k++) { const p = { x: 40 + Math.cos(k * Math.PI / 8) * r, z: -12 + Math.sin(k * Math.PI / 8) * r }; if (p.z < -6 && worldObstacles.every(o => o.drawn || obstacleProbe(o, p.x, p.z).d > 13)) open = p; }
  if (!open) throw new Error('no open ground'); await step('on open ground at ' + open.x.toFixed(0) + ',' + open.z.toFixed(0), async () => true, 1000);
  for (const [names, rotY] of arg.sets) { const x = open.x, z = open.z, vs = names.map(have); vs.forEach((v, i) => { const back = i ? 7 : 0; Object.assign(v, { x: x - Math.cos(rotY) * back, z: z + Math.sin(rotY) * back, rotY }); }); renderVehicles3D(); for (let i = 0; i < 80 && !vs.every(v => vehicleMeshes[v.id]); i++) await wait(100);
    const v = vs[0], door = boardingSpot(v), dx = door.x - v.x, dz = door.z - v.z, far = { x: v.x - dx * 1.7, z: v.z - dz * 1.7 };
    state.botPos = { x: far.x, z: far.z + 0.01 }; state.targetPos = { ...state.botPos }; await wait(1200);
    await step(names.join(' + ') + ': to its door', () => to(door), 60000); await step(names.join(' + ') + ': back to the far side', () => to(far), 60000); vs.forEach((q, i) => Object.assign(q, { x: open.x + 60 + i * 14, z: open.z - 60 - 14 * arg.sets.findIndex(s => s[0] === names) })); renderVehicles3D(); await wait(500); }
};
// Bed, sofa, stove, fishing: what he does at home, by the game's own routines
const life = async ({ step, wait, own }) => {
  const at = async (key, ms) => { state.isBusy = true; const p = TOWN_LOCATIONS[key]; state.currentLocKey = 'custom'; state.targetPos = { x: p.x, z: p.z }; const ok = await waitForArrival(90000); state.currentLocKey = key; await wait(ms); state.currentLocKey = 'custom'; state.isBusy = false; return ok; };
  await step('sleep', () => own(() => { setTimeout(() => { state.isSleeping = false; }, 60000); return goToSleep('Sleepy'); }), 400000);
  await step('sofa', () => at('couch', 8000), 200000); await step('sleep again', () => own(() => { setTimeout(() => { state.isSleeping = false; }, 70000); return goToSleep('Sleepy'); }), 400000);
};
// Fishing, in summer: the lake is open
const fishing = async ({ step, own, wait }) => {
   // (fishing means at the lake, all the while: he walked off after a minute and caught his perch in the NetNode)
  await step('fishing', () => own(async () => { let done = false, off = 0, was = false; const d = () => Math.hypot(state.botPos.x - PASTIME_SPOTS.dock.x, state.botPos.z - PASTIME_SPOTS.dock.z); (async () => { while (!done) { if (d() < 2) was = true; else if (was) off = Math.max(off, d()); await wait(200); } })(); const r = await goFishing(); done = true; return r !== true ? 'false' : !was || off > 4 ? 'NOT REACHED: away from the lake while fishing, ' + off.toFixed(0) + ' u' : 'at the lake to the end'; }), 1000000); };
// The farm, built and with its machines, in one season: on foot round every building and field, then the field work of that season (all but the last two strips done)
const farmyear = async ({ step, arg, wait, own }) => {
  const F = farmState(), S = FARM_SITE_CANDIDATES.find(s => s.id === 'east'); F.site = { ...S, y: getIslandGroundHeight((S.minX + S.maxX) / 2, S.maxZ - 60) }; F.surveyed = true; Object.keys(F.land).forEach(k => { if (k !== 'stones') F.land[k] = 1; }); Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; });
  if (!F.fields.length) FARM_FIELDS_LAYOUT.forEach((L, i) => { const f = farmNewField(L.id, L.name, farmFieldRect(L)); f.planned = f.crop = FARM_ROTATION_PLAN[i % FARM_ROTATION_PLAN.length]; F.fields.push(f); });
  Object.keys(FARM_SUPPLIES).forEach(k => { F.stock[k] = 1e6; }); Object.keys(FARM_IMPLEMENTS).forEach(k => { F.owned[k] = true; }); const g = { disc: { soil: 'ploughed' }, spray: { soil: 'seeded', g: 0.4, w: 0.6 }, harvest: { soil: 'seeded', g: 1, grainM: 13 } }[arg.op]; F.fields.forEach(f => Object.assign(f, g || { soil: 'stubble' }));
  farmInit3D(); for (const k in FARM_MACHINES) if (!farmMachineOf(k)) { const n = FARM_MACHINES[k].ask; state.belongings.push({ name: n, category: 'vehicle' }); registerVehicle(n); } renderVehicles3D(); await wait(3000);
  const c = farmBuildingRect('farmhouse'); state.botPos = { x: c.x, z: c.z + c.hd + 6 }; state.targetPos = { ...state.botPos }; await wait(3000);
  const go = p => async () => { state.isBusy = true; state.currentLocKey = 'custom'; state.customPlaceName = 'the farm'; const ok = await farmGo(p, 240000), d = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z); state.isBusy = false; return (ok === false || d > 2.2 ? 'NOT REACHED, ' : '') + d.toFixed(1) + ' u from it'; };
  const stops = Object.keys(FARM_BUILDINGS).flatMap(k => { const r = farmBuildingRect(k); return [[k + ' south', { x: r.x, z: r.z + r.hd + 3 }], [k + ' north-east', { x: r.x + r.hw + 2.5, z: r.z - r.hd - 2.5 }]]; }).concat(F.fields.map(f => [f.name, { x: f.x0 - 3, z: (f.z0 + f.z1) / 2 }]));
  for (let k = 0; k < 3; k++) for (let i = k; i < stops.length; i += 3) await step(arg.name + ', to ' + stops[i][0], go(stops[i][1]), 260000);
  if (arg.op) { const f = F.fields[0], n = farmStrips(f, arg.op); f.op = { key: arg.op, at: Date.now(), n, done: Array.from({ length: Math.max(0, n - 2) }, (_, i) => i) }; await step(arg.name + ', ' + arg.op + ' the field', () => own(async () => { state.isPracticing = true; try { return await farmWorkField(f, arg.op); } finally { state.isPracticing = false; } }), 900000); }
};
// His own free will: whatever he thinks of
const day = async ({ step, wait }) => { await step('free will', async () => { for (;;) await wait(5000); }, 1e9); };
// Los Angeles: on foot along its streets from place to place (the train there is left out: he is put at the station)
const la = async ({ step, arg, own }) => {
  await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; if ((await own(async () => laTripTeleport())) === false || !laWorld) throw new Error('no way into LA'); const ids = Object.keys(laWorld.places).filter((k, i) => i % 2 === arg.half);
  for (const id of ids) await step('LA, to ' + id, () => laGoTo(id, laWorld, { walkOnly: true }), 400000);
};
module.exports = {
  la1: { play: la, arg: { half: 0 } }, la2: { play: la, arg: { half: 1 } },
  life: { play: life }, day: { play: day, arg: { freeWill: true }, game: 900 }, day2: { play: day, arg: { freeWill: true }, game: 900, seed: 11, extra: true },
  drive1: { play: drives, arg: { trips: [['Pickup truck', [[60, -20], [72, -100], [30, -8]]], ['Dump truck', [[60, -20], [72, -60]]]] } }, drive2: { play: drives, arg: { trips: [['Excavator', [[60, -20], [72, -60]]], ['Concrete mixer truck', [[60, -20], [30, -8]]], ['Mountain bike', [[10, 6], [-20, 6]]]] } },
  town1: { play: walks, arg: { box: [-40, 0, -48, 48] } }, town2: { play: walks, arg: { box: [0, 62, -48, 48] } },
  farm: { play: walks, arg: { box: [62, 400, -400, 400], from: { x: 66, z: 0 } } }, west: { game: 1300, play: walks, arg: { box: [-400, -40, -400, 400], from: { x: -42, z: 0 } } }, north: { play: walks, arg: { box: [-40, 90, -400, -20], from: { x: 20, z: -38 }, rects: 'northYard' } }, quarry: { game: 1300, play: walks, arg: { box: [-400, 400, -700, -20], from: { x: 60, z: -60 }, rects: 'quarry' } },
  shop1: { play: floors, arg: { building: 'shop', floors: [1] } }, shop1mix: { play: floors, arg: { building: 'shop', floors: [1], mix: true } }, shop23: { game: 1300, play: floors, arg: { building: 'shop', floors: [2, 3], mix: true } },
  north12: { game: 1300, play: floors, arg: { building: 'north', floors: [1, 2], mix: true } }, north34: { game: 1300, play: floors, arg: { building: 'north', floors: [3, 4], mix: true } }, hall: { play: floors, arg: { building: 'hall', floors: [1], mix: true } },
  parked: { play: parked, arg: { sets: [[['Pickup truck', 'Boat trailer'], 0.4], [['Pickup truck'], 1.8], [['Farm tractor'], 2.2], [['Dump truck'], 0.2], [['Excavator'], 1.2], [['Stand-up electric scooter'], 0.9]] } },
  indoors: { play: indoors }, fishing: { play: fishing, arg: { day: 200 }, game: 1100 },
  farmspring: { play: farmyear, arg: { name: 'spring', day: 110, op: 'disc' } }, farmsummer: { play: farmyear, arg: { name: 'summer', day: 190, op: 'spray' } }, farmautumn: { play: farmyear, arg: { name: 'autumn', day: 275, op: 'harvest' } }, farmwinter: { play: farmyear, arg: { name: 'winter', day: 20 } },
  jobs1: { play: job, arg: { jobs: ['woodturning', 'laser'] } }, jobs2: { game: 1300, play: job, arg: { jobs: ['pcbmill', 'glassstudio'] } }, jobs3: { play: job, arg: { jobs: ['sls', 'fdm', 'sla'] } }
};
Object.assign(module.exports, require('./solid-parts-vehicles.cjs'));
Object.assign(module.exports, require('./solid-parts-moves.cjs'));
Object.assign(module.exports, require('./solid-parts-lifts.cjs'));
