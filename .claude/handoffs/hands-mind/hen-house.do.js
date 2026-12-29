const __p=async function prepare(prep, wait, put, opts) {
  const own = n => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'vehicle', at: Date.now() }); if (!state.vehicles.some(v => v.name === n)) registerVehicle(n); };
  ['A dump truck', 'A pickup truck', 'A KX308 excavator', 'A concrete mixer truck', 'A motor grader with a 14 ft moldboard', 'A tracked asphalt paver with a heated screed', 'A heavy wrecker tow truck', 'A rowboat', 'A canoe', 'A kayak', 'A boat trailer', 'A snowmobile', 'A mountain bike', 'An electric forklift', 'Home-built ultralight airplane',
    'A helicopter', 'A hot air balloon', 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer', 'A bulldozer'].forEach(own); if (prep === 'quarry') ['A jaw crusher', 'A screening plant'].forEach(own);   // (these two stand on the ground beside Workshop Road and shut it to the trucks)
  walletEarn(200000, 'test', 'test');
  // (a new game's circuit board line is still on its way: every job on it said "not-ready" and proved nothing. Here all of it stands in its place on floor 2)
  if (prep === 'line' && typeof lineRecord === 'function' && lineRecord()) LINE_ORDER.forEach(k => lineAdvance(k, 'placed'));
  buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D();
  state.unlockedFeatures = { ...(state.unlockedFeatures || {}), swimming: { lessons: false }, friend: { at: Date.now() }, pet: { at: Date.now() }, stars: { known: [] }, laExpansion: prep === 'la' || (state.unlockedFeatures || {}).laExpansion ? { at: Date.now(), via: 'test' } : undefined };
  state.knowsLakeDanger = state.knowsSnow = true; state.knowHow = state.knowHow || {}; if (!Array.isArray(state.unstoredItems)) state.unstoredItems = [];
  const w = workshopState(); w.kept = w.kept || {};
  // (known in a "fresh" game too: he walked off to look at the Workshop just as the job began, and it said false)
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  if (!opts.fresh) {
    for (const key in WORKSHOP_MACHINES) { const def = WORKSHOP_MACHINES[key]; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; try { for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } } wsHeavyForJob(def, {}).filter(h => h.key !== 'bigCasting').forEach(h => { wsUpstairs()[h.name.toLowerCase()] = 1; }); } catch (e) {} }
    for (const k in WORKSHOP_SUPPLIES) try { if (!supplyOwned(k)) { state.toolInventory.push(WORKSHOP_SUPPLIES[k].ask); w.kept[WORKSHOP_SUPPLIES[k].ask.toLowerCase()] = 1; } } catch (e) {}
    GEAR_KNOWHOW.map(r => r.key).concat('truck', 'pickup', 'mixer', 'forklift').forEach(k => { state.knowHow[k] = state.knowHow[k] || { at: Date.now(), from: 'x', how: '' }; }); groundworkReady = () => true; jobKnown = () => true; missingForJob = () => [];
  }
  state.toolInventory.push('An electric lawn mower', 'A roof washing kit', 'A 3D printer', 'A spool of PLA filament', 'A loaf of bread', 'A frying pan', 'A telescope', 'A kite', 'A harmonica', 'A fishing rod', 'A brass compass', 'A broken umbrella', 'A glass vase', 'Bent steel bar', 'A watering can', 'A bag of all-purpose fertilizer', 'A jerry can of diesel',
    'A set of acrylic paints', 'An easel', 'A set of paint brushes', 'A stretched canvas', 'A snow shovel', 'Snowshoes', 'A winter coat', 'A shovel', 'A fence post driver', 'An orchard tripod ladder and picking bags', 'Pruning shears and loppers', 'An axe', 'A handmade oak bench', 'A dovetailed walnut box', 'A tennis ball'); printerState().setUp = true;
  if (prep === 'farm' || prep === 'farmbare') {
    const F = farmState(), site = FARM_SITE_CANDIDATES.find(s => s.id === 'east'); if (prep === 'farm') for (const k in FARM_MACHINES) own(FARM_MACHINES[k].ask);   // (on bare land there are none yet: his plan orders the machines and implements once land and buildings are done. The seed drill stood in the way of the grading, 2026-12-23)
    Object.keys(FARM_SUPPLIES).forEach(k => { F.stock[k] = 1e6; }); if (prep === 'farm') Object.keys(FARM_IMPLEMENTS).forEach(k => { F.owned[k] = true; });
    F.site = { ...site, y: getAnalyticalGroundHeight((site.minX + site.maxX) / 2, site.maxZ - 60) }; F.site.survey = [{ id: site.id, cutM3: 0 }]; F.surveyed = true; F.startedAt = Date.now();
    if (prep === 'farm') { Object.assign(F.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 }); Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; });
      const X = farm2State(); Object.assign(X, { startedAt: Date.now(), laidOut: true, tankL: 300, bunk: 40, feeder: 40 }); X.pasture.fenced = 1; X.orchard.planted.apple = 200; X.orchard.planted.cherry = 40; X.orchard.trellisRows = 11; X.hay.round = 12; X.hay.square = 60; X.flock.n = 30; X.flock.nestEggs = 60;
      for (const k of ['dairy', 'beef']) for (let i = 0; i < 3; i++) X.herd.push(farm2NewAnimal(k)); ['hay_bought', 'layerfeed', 'corn', 'soy', 'barley', 'layer', 'wheat'].forEach(k => { F.stock[k] = 5000; }); }
    // (on bare land no fields: they are laid out after it, js/farm.js farmMakeFields. Taken off the list again, their sheets of soil still lay there and the dozer graded through them)
    if (prep === 'farm' && !F.fields.length) FARM_FIELDS_LAYOUT.forEach((L, i) => { const f = farmNewField(L.id, L.name, farmFieldRect(L)); f.planned = f.crop = FARM_ROTATION_PLAN[i % FARM_ROTATION_PLAN.length]; f.soil = 'stubble'; F.fields.push(f); });
    renderVehicles3D(); farmInit3D(); if (prep === 'farm' && typeof farm2Place3D === 'function') farm2Place3D();
    const sl = farmParkingSlots(); Object.keys(FARM_MACHINES).forEach((k, i) => { const v = farmMachineOf(k), own = v ? parkingSlotsFor(vehicleTypeFor(v.name), v.name) : [], b = v && ((typeof farmBay === 'function' && farmBay(v.kind)) || (own.length === 1 && own[0]) || sl[i]); if (b) Object.assign(v, { x: b[0], z: b[1], ...(b[2] !== undefined && { rotY: b[2] }) }); });   /* (each in its own bay: by their place in the two lists the combine stood in the grain truck's, which then never got home, BUG-435; the compact tractor's is no farmBay but its own slot: without it, it stood 380 u off in the valley) */ const c = farmWorld(40, 50); put(c.x, c.z);
  }
  if (prep === 'quarry') { const Q = quarryState(); Object.assign(Q, { stage: 5, face: 4, benches: 3, shifts: 12, startedAt: Date.now() }); Object.assign(Q.stock, { aggregate: 60, gravel: 40, fines: 20 }); state.toolInventory.push('A box of blasting explosives (dynamite)'); quarryBuild3D(); if (typeof quarryTerrainRefresh === 'function') quarryTerrainRefresh(); }
  renderVehicles3D(); isRaining = () => false; solarDirt = () => 0.6; ensureAggregatePlantState(); for (const P of [state.batchPlant, state.asphaltPlant]) for (const k in P.stock) P.stock[k] = 20000; plantServiceDue = () => []; await wait(6000);
  state.vehicles.forEach(v => { if (typeof v.fuel === 'number') v.fuel = 100; });
}; await __p("farm",wait,put,{fresh:false}); state.isPracticing=false; await wait(500);
const T=()=>Math.round(window.__clock.now/1000), log=t=>window.__notes.push('['+T()+'] '+t);
const q=farmCoopSpot(0,3.6,0,-1); put(farmInAt('coop',-1.4,4.6).x,farmInAt('coop',-1.4,4.6).z); await wait(3000);
const sp=new THREE.Vector3(); let n=0; setInterval(()=>{ const t=farmCoop.tool; if(!t||!farmCoop.toolHeld) return; t.updateMatrixWorld(true); const b=t.localToWorld(sp.set(0,-0.075,0)); const g=farmBuildingMeshes.coop; const y=(b.y-g.position.y-FARM_COOP.floor)/FARM_U; if(farmCoop.scraping&&++n%6===0) log('blade over the board '+((y-0.509)*100).toFixed(1)+' cm'); },250);
let r; try{ r=await farm2Locked(()=>farmCoopClean()); }catch(e){ r='ERR '+e.stack; } log('clean '+r); await wait(4000); return String(r);
