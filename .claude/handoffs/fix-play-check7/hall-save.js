// play-check --do on MAIN, with --keep: old saves with vehicles in the garage hall. First line: what (parked | a service), which vehicle, LA or not.
const CASE = { service: 'tires', v: 'truck', la: false };
const own = (n, c = 'vehicle') => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: c, at: Date.now() }); if (c === 'vehicle' && !state.vehicles.some(v => v.name === n)) registerVehicle(n); };
['A pickup truck', 'A dump truck', 'A KX308 excavator', 'A concrete mixer truck'].forEach(n => own(n)); walletEarn(20000, 'test', 'test'); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D();
if (CASE.la) state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: Date.now(), via: 'test' } };
state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = state.knowHow || {}; ['truck', 'pickup', 'mixer', 'excavator', 'forklift'].concat(GEAR_KNOWHOW.map(r => r.key)).forEach(k => { state.knowHow[k] = { at: Date.now(), from: 'x', how: '' }; });
const w = workshopState(); w.kept = w.kept || {}; for (const key in WORKSHOP_MACHINES) { const def = WORKSHOP_MACHINES[key]; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; }
for (const k in WORKSHOP_SUPPLIES) try { if (!supplyOwned(k)) { state.toolInventory.push(WORKSHOP_SUPPLIES[k].ask); w.kept[WORKSHOP_SUPPLIES[k].ask.toLowerCase()] = 1; } } catch (e) {}
groundworkReady = () => true; jobKnown = () => true; missingForJob = () => []; maintPartsMissing = () => []; isRaining = () => false; getStuckInSnow = async () => {}; checkSnowStuck = () => {};
state.vehicles.forEach(v => { if (typeof v.fuel === 'number') v.fuel = 100; }); renderVehicles3D(); await wait(8000); const find = n => state.vehicles.find(v => new RegExp(n, 'i').test(v.name)), G = GARAGE_HALL;
const keep = () => { savePersistentBrainStateNow(); const s = { ...localStorage }; savePersistentBrainStateNow = savePersistentBrainState = () => { for (const k in s) localStorage.setItem(k, s[k]); }; };
const all = () => state.vehicles.map(v => `${v.name.slice(0, 14)} ${v.x.toFixed(1)},${v.z.toFixed(1)}${v.hallStay ? ' STAY' : ''}`).join(' | ');
if (CASE.service === 'parked') { [['dump truck', 2], ['pickup', 3], ['excavator', 1]].forEach(([n, b]) => Object.assign(find(n), { x: G.x + GARAGE_HALL_BAYS[b].x, z: G.z + 1.2, rotY: Math.PI / 2, parked: true })); renderVehicles3D(); keep(); return all(); }
const v = find(CASE.v === 'truck' ? 'dump truck' : CASE.v); put(80, -104); vehicleService(v); Object.keys(v.service).forEach(k => { v.service[k] = 30; }); if (CASE.service in v.service) v.service[CASE.service] = 88; await wait(1500);
let over = ''; runMachineJob('garage', { vehicle: v, service: CASE.service }).then(r => { over = 'over ' + JSON.stringify(r); }, e => { over = 'ERROR ' + e.stack; });
for (let i = 0; i < 6000 && !over; i++) { await wait(200); if (v.hallStay && (w.cycles || []).some(c => c.key === 'garage')) {   // (main keeps a job for a reload only from its first long step on)
  await wait(4000); keep(); return `${JSON.stringify(w.cycles).slice(0, 200)} stop ${workshopTrip.stop && workshopTrip.stop.i} of ${workshopTrip.stop && workshopTrip.stop.n}, lift ${wnTrip.lift} ${wnTrip.liftH.toFixed(2)}, ${state.moodTitle} | ${all()}`; } }
keep(); return 'NOT IN MID JOB: ' + over + ' ' + state.moodTitle + ' ' + state.speechBubble + ' | ' + all();
