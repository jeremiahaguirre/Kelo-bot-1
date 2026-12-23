// Every job, chore, activity and trip Kelo can do, for scripts/all-jobs.cjs. allJobs() runs in the page: it lists them from the game's own registers
// (KELO_ACTIVITIES js/holds.js, WORKSHOP_MACHINES, GARAGE_SERVICES, FARM_OPS, FARM_BUILDINGS, LA_ACTIVITIES, his vehicles...), so a new machine, farm
// building or LA place is in it by itself. A new activity in js/holds.js needs a line in ACTS (how it is asked for) or in PARTS (what it is a piece of):
// tests/all-jobs-list.test.js fails without one.
// prep: what must stand ready (see prepare()). day, hour: the season and the time of day. Default: a summer morning at 9.
const W = { day: 20 }, N = { hour: 23 };
const ACTS = {
  visitLookSpot: ['visitLookSpot()'], synthesizeUnboundedExperience: ['synthesizeUnboundedExperience("a walk to look at the lake")'],
  clearAirfield: ['clearAirfield(null)'], learnToFly: ['learnToFly()'], researchBuild: ['researchBuild("a wooden canoe")'], flyBuiltAirplane: ['flyBuiltAirplane()'],
  mowTheLawn: ['mowTheLawn()'], cleanTheSolarPanels: ['cleanTheSolarPanels()'], solarBegin: ['(async () => { state.toolInventory.push("A solar panel kit"); return "see cleanTheSolarPanels"; })()'],
  chatWithCompanion: ['chatWithCompanion()'], petCompanion: ['petCompanion()'], playFetch: ['playFetch()'], dropPetTreat: ['dropPetTreat()'],
  walkToNetNodeAndLookUp: ['walkToNetNodeAndLookUp("how bridges stand up", "a visitor")'], disposeItem: ['disposeItem("A broken umbrella")'],
  farmHaulSupplies: ['farmHaulSupplies()', { prep: 'farm' }], forkliftMovePallet: ['forkliftMovePallet()'], forkliftNorthSetUp: ['forkliftNorthSetUp()'],
  forkliftFetchPoCrate: ['(parcel("A table saw", "machine"), wait(1500).then(() => forkliftFetchPoCrate()))'], fuelDepotRefuel: ['(findVehicle("truck").fuel = 20, fuelDepotRefuel(findVehicle("truck")))'],
  goalWalkAndNote: ['goalWalkAndNote({ x: 40, z: 15 }, "The lake is calm.")'], researchJob: ['researchJob("quarrying")', { fresh: true }], practiceHobby: ['practiceHobby(state.hobbies && state.hobbies[0] || { name: "juggling", style: "tricks", level: 1, sessions: 0 })'],
  eatStoredFood: ['eatStoredFood("A loaf of bread")'], useItemFor: ['useItemFor("A kite", "fly kite")'], warmUpByFire: ['warmUpByFire()', { ...W, hour: 18 }], learnToUse: ['learnToUse("A telescope")'], refuelWith: ['(findVehicle("truck").fuel = 20, refuelWith("A jerry can of diesel"))'],
  stargaze: ['stargaze()', N], loadingBayRun: ['loadingBayRun("workshop")'], researchMachine: ['researchMachine("laser")', { fresh: true }], straightenAtBench: ['straightenAtBench("A bent steel bar")'],
  digAt: ['(q => digAt(q.x, q.z))(chooseDigSpot())'], drinkFromLake: ['drinkFromLake()'], eatSomething: ['eatSomething()'], goToSleep: ['goToSleep()', N], browseInternet: ['browseInternet("bridges")'],
  vorderDeliverAndFulfil: ['vorderAutonomousTick()'], paintPicture: ['paintPicture({ subject: "the lake", medium: "acrylic" })'], researchMedium: ['researchMedium("watercolour")'],
  cookAMeal: ['cookAMeal()'], goFishing: ['goFishing()'], goSwimming: ['goSwimming()', { hour: 13 }], learnConstellation: ['learnConstellation()', N], playSomeMusic: ['playSomeMusic()'], sitByCampfire: ['sitByCampfire()', { hour: 20 }],
  photoBrowse: ['photoBrowse("mountains")'], feedPlants: ['(garden(), feedPlants())'], waterPlants: ['(garden(), waterPlants())'], noticeNewPlaces: ['noticeNewPlaces()', { fresh: true }],
  paveWithOwnAsphalt: ['paveWithOwnAsphalt()'], runAsphaltPlant: ['(setBitumenTankTemp(160), runAsphaltPlant("for the road"))'], runBatchPlant: ['runBatchPlant("path", "for the path")'],
  servicePlant: ['servicePlant("batch", "filter")'], pickUpMail: ['(state.mailbox.push({ id: "j1", name: "A set of screwdrivers", category: "tool", from: "a friend", kind: "item", at: Date.now() }), pickUpMail())'],
  setUpPrinter: ['(printerState().setUp = false, setUpPrinter())'], printSomething: ['printSomething()'], collectPrint: ['(async () => { await printSomething(); for (let i = 0; i < 3000 && !(printerState().ready || printerState().done || printerState().finished); i++) await wait(200); await free(); return collectPrint(); })()'],
  startProject: ['startProject(BUILD_PLANS[0].key)'], buildProject: ['(async () => { const r = await startProject(BUILD_PLANS[0].key); await free(); const p = activeProject() || state.projects[0]; if (!p) return "no project " + r; const L = planFor(p.key); [...(L.materials || []), ...(L.tools || [])].forEach(m => state.toolInventory.push(typeof m === "string" ? "A " + m : m.ask || m.name)); (state.requestsToUser || []).forEach(q => { q.fulfilled = true; }); return buildProject(p.id); })()'],
  readABook: ['(state.toolInventory.push("A book about bridges"), readABook())'], researchSnowTravel: ['researchSnowTravel()', { ...W, fresh: true }],
  listForSale: ['(() => { const c = typeof shopCandidates === "function" ? shopCandidates()[0] : null; return c ? listForSale(c, 20, "Made by hand.") : "nothing to list"; })()'],
  arrangeFlowersIn: ['arrangeFlowersIn("A glass vase")'], makerCastRun: ['makerCastRun({ make: "planter", product: "A cast concrete planter" })'], makerWeldRun: ['makerWeldRun({ make: "stool", product: "A welded steel stool", metal: "steel" })'],
  makerIdeaFromInternet: ['makerIdeaFromInternet("birdhouses")'], sitOnMadeSeat: ['sitOnMadeSeat("A handmade oak bench")'], storeThingsInMade: ['storeThingsInMade("A dovetailed walnut box")'], cookFoodOrder: ['(() => { const o = (state.foodOrders || [])[0]; return o ? cookFoodOrder(o.id) : "no order"; })()'],
  practiseSkill: ['practiseSkill({ name: "juggling", key: "juggling" })'], clearTheSnow: ['clearTheSnow()', W], putAwayItems: ['(state.toolInventory.push("A brass compass"), state.unstoredItems.push("A brass compass"), putAwayItems())'],
  takeOutOfMuseum: ['takeOutOfMuseum("A brass compass")'], takeOutToUse: ['takeOutToUse("A kite")'], codeAnUpgrade: ['codeAnUpgrade()'], goBoating: ['goBoating()'], wadeIntoLake: ['(state.knowsLakeDanger = false, wadeIntoLake())'],
  returnVehicleHome: ['(v => (Object.assign(v, { x: 60, z: -20, rotY: 0 }), renderVehicles3D(), returnVehicleHome(v)))(findVehicle("truck"))'],
  buildSnowmanActivity: ['buildSnowmanActivity()', W], firstLookAtIce: ['firstLookAtIce("Ice")', W], researchIce: ['researchIce()', W], testTheIce: ['(state.knowsIceRule = true, state.iceTestedWinter = null, testTheIce())', W], walkOnIce: ['(state.knowsIceRule = state.knowsIceSafe = true, walkOnIce())', W],
  reactToRain: ['reactToRain()'], summerCampfireStory: ['summerCampfireStory()', { hour: 20 }], studyWildlife: ['studyWildlife()'], flyBalloon: ['flyBalloon()', { hour: 7 }], repairBalloon: ['repairBalloon()'], runWeldJob: ['runWeldJob({ title: "a steel star", material: "steel", x: 0, z: 0 }, "the museum")']
};
// Pieces of other jobs: they run inside the ones named
const PARTS = {
  decideNextAction: 'his own choice, the free play of scripts/play-check.cjs', buildNextSubAssembly: 'build:', runBuildTests: 'build:', choreBringHome: 'mowTheLawn, broken off', poCrateCarryByHand: 'forkliftFetchPoCrate', flEmptyBack: 'loadingBayRun', scooterPushHome: 'scooter with no charge',
  farmHaulSale: 'farm season', farmRunPlan: 'farm:from the start', farmRunSeason: 'farm:field', farm2Locked: 'farm2:', farm2RunPlan: 'farm2:from the start', farm2Learn: 'farm2:', farmHaulSuppliesTick: 'farmHaulSupplies', heavyHome: 'loadingBayRun', liftPalletTrip: 'loadingBayRun', trolleyBringHome: 'loadingBayRun', trolleyUnpack: 'loadingBayRun',
  llCarryRun: 'low-loader', runMachineJob: 'machine:', wsCollectCycle: 'machine:', noticeWiltingPlant: 'waterPlants', buildMegaStage: 'mega:', pushToolsHome: 'mowTheLawn', quarryRunPlan: 'quarry:from the start', quarryRunShift: 'quarry:shift', rwRunTask: 'road:', gearBringHome: 'clearTheSnow', researchTransport: 'trip:', takeTrip: 'trip:', tripBogDown: 'trip: in deep snow',
  buildPlannedUpgrade: 'codeAnUpgrade', runRoutineStep: 'codeAnUpgrade', runUpgradeRoutine: 'codeAnUpgrade', boatRowAshore: 'goBoating'
};
// (in the page) everything he owns, knows and has built, so nothing is refused for want of a tool
async function prepare(prep, wait, put, opts) {
  const own = n => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'vehicle', at: Date.now() }); if (!state.vehicles.some(v => v.name === n)) registerVehicle(n); };
  ['A dump truck', 'A pickup truck', 'A KX308 excavator', 'A concrete mixer truck', 'A motor grader with a 14 ft moldboard', 'A tracked asphalt paver with a heated screed', 'A heavy wrecker tow truck', 'A rowboat', 'A canoe', 'A kayak', 'A boat trailer', 'A snowmobile', 'A mountain bike', 'A Stand-up electric scooter', 'An electric forklift', 'Home-built ultralight airplane',
    'A helicopter', 'A hot air balloon', 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer', 'A bulldozer', 'A road roller', 'A wheel loader', 'A jaw crusher', 'A screening plant'].forEach(own);
  walletEarn(200000, 'test', 'test'); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D();
  state.unlockedFeatures = { ...(state.unlockedFeatures || {}), swimming: { lessons: false }, laExpansion: prep === 'la' ? { at: Date.now(), via: 'test' } : undefined };
  state.knowsLakeDanger = state.knowsSnow = true; state.knowHow = state.knowHow || {}; if (!Array.isArray(state.unstoredItems)) state.unstoredItems = [];
  const w = workshopState(); w.kept = w.kept || {};
  if (!opts.fresh) {
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    for (const key in WORKSHOP_MACHINES) { const def = WORKSHOP_MACHINES[key]; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; try { for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } } wsHeavyForJob(def, {}).forEach(h => { wsUpstairs()[h.name.toLowerCase()] = 1; }); } catch (e) {} }
    for (const k in WORKSHOP_SUPPLIES) try { if (!supplyOwned(k)) { state.toolInventory.push(WORKSHOP_SUPPLIES[k].ask); w.kept[WORKSHOP_SUPPLIES[k].ask.toLowerCase()] = 1; } } catch (e) {}
    GEAR_KNOWHOW.map(r => r.key).concat('truck', 'pickup', 'mixer', 'forklift').forEach(k => { state.knowHow[k] = state.knowHow[k] || { at: Date.now(), from: 'x', how: '' }; }); groundworkReady = () => true;
  }
  state.toolInventory.push('An electric lawn mower', 'A roof washing kit', 'A 3D printer', 'A spool of PLA filament', 'A loaf of bread', 'A frying pan', 'A telescope', 'A kite', 'A harmonica', 'A fishing rod', 'A brass compass', 'A broken umbrella', 'A glass vase', 'A bent steel bar', 'A watering can', 'A bag of all-purpose fertilizer', 'A jerry can of diesel',
    'A set of acrylic paints', 'An easel', 'A set of paint brushes', 'A stretched canvas', 'A snow shovel', 'Snowshoes', 'A winter coat', 'A shovel', 'An axe', 'A handmade oak bench', 'A dovetailed walnut box', 'A tennis ball'); printerState().setUp = true;
  if (prep === 'farm' || prep === 'farmbare') {
    const F = farmState(), site = FARM_SITE_CANDIDATES.find(s => s.id === 'east'); for (const k in FARM_MACHINES) own(FARM_MACHINES[k].ask);
    Object.keys(FARM_SUPPLIES).forEach(k => { F.stock[k] = 1e6; }); Object.keys(FARM_IMPLEMENTS).forEach(k => { F.owned[k] = true; });
    F.site = { ...site, y: getAnalyticalGroundHeight((site.minX + site.maxX) / 2, site.maxZ - 60) }; F.surveyed = true; F.startedAt = Date.now();
    if (prep === 'farm') { Object.assign(F.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 }); Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; });
      const X = farm2State(); Object.assign(X, { startedAt: Date.now(), laidOut: true, tankL: 300, bunk: 40, feeder: 40 }); X.pasture.fenced = 1; X.orchard.planted.apple = 200; X.orchard.planted.cherry = 40; X.orchard.trellisRows = 11; X.hay.round = 12; X.hay.square = 60; X.flock.n = 30; X.flock.nestEggs = 60;
      for (const k of ['dairy', 'beef']) for (let i = 0; i < 3; i++) X.herd.push(farm2NewAnimal(k)); ['hay_bought', 'layerfeed', 'corn', 'soy', 'barley', 'layer', 'wheat'].forEach(k => { F.stock[k] = 5000; }); }
    if (!F.fields.length) FARM_FIELDS_LAYOUT.forEach((L, i) => { const f = farmNewField(L.id, L.name, farmFieldRect(L)); f.planned = f.crop = FARM_ROTATION_PLAN[i % FARM_ROTATION_PLAN.length]; f.soil = 'stubble'; F.fields.push(f); });
    renderVehicles3D(); farmInit3D(); if (prep === 'farm' && typeof farm2Place3D === 'function') farm2Place3D();
    const sl = farmParkingSlots(); Object.keys(FARM_MACHINES).forEach((k, i) => { const v = farmMachineOf(k); if (v && sl[i]) Object.assign(v, { x: sl[i][0], z: sl[i][1] }); }); const c = farmWorld(40, 50); put(c.x, c.z);
  }
  if (prep === 'quarry') { const Q = quarryState(); Object.assign(Q, { stage: 5, face: 4, benches: 3, shifts: 12, startedAt: Date.now() }); Object.assign(Q.stock, { aggregate: 60, gravel: 40, fines: 20 }); state.toolInventory.push('A box of blasting explosives (dynamite)'); quarryBuild3D(); if (typeof quarryTerrainRefresh === 'function') quarryTerrainRefresh(); }
  renderVehicles3D(); isRaining = () => false; solarDirt = () => 0.6; plantShortfall = () => []; plantServiceDue = () => []; await wait(6000);
  state.vehicles.forEach(v => { if (typeof v.fuel === 'number') v.fuel = 100; });
}
// (in the page) key -> { run: source text, prep, day, hour, fresh }
function allJobs(ACTS) {
  const J = {}, add = (key, run, o = {}) => { J[key] = { run, ...o }; };
  for (const n in ACTS) add('do:' + n, ACTS[n][0], ACTS[n][1]);
  for (const k in WORKSHOP_MACHINES) if (WORKSHOP_MACHINES[k].plan && k !== 'garage') add('machine:' + k, `runMachineJob(${JSON.stringify(k)}, {})`);
  for (const s in GARAGE_SERVICES) for (const v of s === 'tires' || s === 'oil' ? ['pickup', 'truck', 'excavator'] : [s === 'hydraulics' ? 'excavator' : 'pickup']) add(`garage:${s} ${v}`, `(v => (vehicleService(v), Object.keys(v.service).forEach(k => { v.service[k] = 95; }), runMachineJob('garage', { vehicle: v, service: ${JSON.stringify(s)} })))(findVehicle(${JSON.stringify(v)}))`);
  for (const [k, to] of [['bike', 'mountain'], ['snowmobile', 'mountain'], ['pickup', 'mountain'], ['excavator', 'mountain'], ['rowboat', 'lake'], ['canoe', 'lake'], ['kayak', 'lake'], ['dump truck', null], ['scooter', null], ['helicopter', null], ['airplane', null]]) add('trip:' + k, `takeTrip(${JSON.stringify(k)}, ${JSON.stringify(to)})`, k === 'snowmobile' ? { day: 20 } : {});
  for (const v of ['A dump truck', 'A pickup truck', 'A KX308 excavator', 'A concrete mixer truck', 'A motor grader with a 14 ft moldboard', 'A tracked asphalt paver with a heated screed', 'A heavy wrecker tow truck', 'A mountain bike', 'A Stand-up electric scooter', 'A bulldozer', 'A road roller', 'A wheel loader', 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer'])
    add('drive:' + v.slice(2, 26), `(v => driveVehicle(v, { x: 60, z: -20 }, 'A drive').then(r => r === false ? false : Math.hypot(v.x - 60, v.z + 20) < 8 ? 'there' : 'stopped ' + Math.hypot(v.x - 60, v.z + 20).toFixed(0) + ' u short'))(state.vehicles.find(q => q.name === ${JSON.stringify(v)}))`);
  for (const k in FARM_OPS) add('farm:field ' + k, `(async () => { const f = farmState().fields[0]; Object.assign(f, ${JSON.stringify({ plough: { soil: 'stubble' }, disc: { soil: 'ploughed' }, fertilize: { soil: 'harrowed' }, seed: { soil: 'harrowed' }, spray: { soil: 'seeded', g: 0.4, w: 0.6 }, harvest: { soil: 'seeded', g: 1, grainM: 13 } }[k] || {})}); const n = farmStrips(f, '${k}'); f.op = { key: '${k}', at: Date.now(), n, done: Array.from({ length: Math.max(0, n - 2) }, (_, i) => i) }; state.isPracticing = true; try { return await farmWorkField(f, '${k}'); } finally { state.isPracticing = false; } })()`, { prep: 'farm', day: k === 'harvest' ? 260 : 140 });
  for (const f of ['farm2FeedHens', 'farm2CollectEggs', 'farm2FeedCattle', 'farm2HealthCheck', 'farm2BottleMilk', 'farm2SellSurplus', 'farm2FeedReview']) add('farm2:' + f.slice(5), `farm2Locked(() => ${f}())`, { prep: 'farm' });
  add('farm2:MoveHerd out', 'farm2Locked(() => farm2MoveHerd(true))', { prep: 'farm' });
  for (const c of ['apple', 'cherry']) { add('farm2:Prune ' + c, `farm2Locked(() => farm2Prune('${c}'))`, { prep: 'farm', day: 70 }); add('farm2:SprayOrchard ' + c, `farm2Locked(() => farm2SprayOrchard('${c}'))`, { prep: 'farm', day: 130 }); add('farm2:Pick ' + c, `farm2Locked(() => farm2Pick('${c}'))`, { prep: 'farm', day: c === 'apple' ? 265 : 190 }); }
  for (const s of ['clear', 'grade', 'drain', 'fence', 'lane']) add('farmland:' + s, `(async () => { const L = farmState().land, K = ['cleared', 'graded', 'drained', 'fenced', 'lane'], i = ['clear', 'grade', 'drain', 'fence', 'lane'].indexOf('${s}'); K.forEach((k, j) => { L[k] = j < i ? 1 : 0; }); return again(() => farmLandStep('${s}')); })()`, { prep: 'farmbare' });
  for (const b in FARM_BUILDINGS) add('farmbuild:' + b, `(async () => { const F = farmState(); Object.assign(F.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 }); Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = k === '${b}' ? { stage: 'planned', prog: 0 } : { stage: 'done', prog: 1 }; }); farmInit3D(); return again(() => farmBuildStep('${b}')); })()`, { prep: 'farmbare' });
  add('quarry:shift', '(async () => { state.isPracticing = true; try { return await quarryShift(); } finally { state.isPracticing = false; } })()', { prep: 'quarry' });
  add('quarry:from the start', "plan(() => quarryStartGoal('test'), quarryRunPlan)"); add('farm:from the start', "plan(() => farmStartGoal('test'), farmRunPlan)"); add('farm2:from the start', "plan(() => farm2StartGoal('test'), farm2RunPlan)", { prep: 'farm' });
  add('road:new', "plan(() => startRoadworks(null, null, 'test'), rwRunTask)");
  for (const b of MEGA_BUILDS) add('mega:' + b.id, `(async () => { const p = MEGA_BUILD_PLANS.find(q => q.mega.id === '${b.id}'); const r = await startProject(p.key); await free(); const a = activeProject(); if (!a) return 'not started ' + r; Object.assign(a, { have: {} }); (state.requestsToUser || []).forEach(q => { q.fulfilled = true; }); return buildMegaStage(a, p, 'test'); })()`);
  for (const p of BUILD_PLANS) if (p !== BUILD_PLANS[0]) add('project:' + p.key, `startProject('${p.key}')`);
  add('shape:chop a tree', '(async () => { const e = nearestTree(state.botPos.x, state.botPos.z); return e ? chopTree(e.x, e.z) : chopTree(-45, -30); })()'); add('shape:plant seeds', "(state.toolInventory.push('A packet of wildflower seeds'), plantSeeds(-48, 0))"); add('shape:gravel road', 'buildRoad(-48, -2, -62, -10)');
  for (const f of ['tendShop', 'printOnMyOwn', 'workshopOnMyOwn', 'keloExploreToDiscover', 'getStuckInSnow']) if (typeof window[f] === 'function') add('own:' + f, f + '()', f === 'getStuckInSnow' ? { day: 20 } : {});
  for (const k in TOWN_LOCATIONS) { const p = TOWN_LOCATIONS[k]; if (Number.isFinite(p.x) && Number.isFinite(p.z)) add('walk:' + k, `(async () => { state.isBusy = true; try { return await walkThere({ x: ${p.x}, z: ${p.z} }, 'there'); } finally { state.isBusy = false; } })()`); }
  return J;
}
module.exports = { ACTS, PARTS, prepare, allJobs };
