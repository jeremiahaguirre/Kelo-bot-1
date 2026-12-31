'use strict';

// Bug audit queue (.claude/tasks.md), Kelo's own life: BUG-48, 49, 52, 53, 55, 56, 57, 58, 83.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// timers run at once on a fake clock; walks are "blocked" (he stays where he is) or arrive
const SETUP = `
  var __now = 1.8e12, says = [];
  Date.now = () => __now;
  setTimeout = (f, ms) => { __now += Number(ms) || 0; Promise.resolve().then(f); return 1; };
  renderAllUI = savePersistentBrainState = showToast = () => {};
  var blockWalks = () => { waitForArrival = async () => { state.targetPos = { ...state.botPos }; return false; }; };
  var openWalks = () => { waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; }; };
  state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = state.isCollectingMail = false;
  state.botPos = { x: -300, z: -300 }; state.targetPos = { ...state.botPos };
  ensureCalendar();
`;
async function scene(body) {
  const { run } = loadBundle();
  const D = run('Date.now');
  try { return JSON.parse(await run(`(async () => { ${SETUP} ${body} })()`)); } finally { Date.now = D; }
}

test('BUG-48: a drink, a meal and a sleep only count where he got to', async () => {
  const r = await scene(`
    storedFoodName = () => null; buildItemModel3D = () => ({}); setCarriedObject = () => {}; tasteFood = () => null;
    state.knownNeeds = { water: true, food: true, sleep: true };
    state.hydration = 20; state.fullness = 20; state.health = 20;
    blockWalks();
    const no = [await drinkFromLake(), await eatSomething(), await goToSleep()];
    const after = [state.hydration, state.fullness, state.health, state.isPracticing, state.isSleeping, state.sleepRec];
    // the needs check does something else for a while instead of setting off again at once
    let tries = 0; const d = drinkFromLake; drinkFromLake = async () => { tries++; return false; };
    state.fullness = 90; state.health = 90;
    lastNeedsTick = Date.now(); needsTick(); const soon = tries;
    __now += 10 * 60000; lastNeedsTick = Date.now(); needsTick(); const later = tries;
    drinkFromLake = d;
    openWalks();
    state.hydration = 20;
    const yes = await drinkFromLake();
    return JSON.stringify({ no, after, soon, later, yes, h: state.hydration });
  `);
  assert.deepEqual(r, { no: [false, false, false], after: [20, 20, 20, false, false, null], soon: 0, later: 1, yes: true, h: 85 });
});

test('BUG-48: the time he gets for a walk grows with the distance', async () => {
  const r = await scene(`
    const ms = [];
    waitForArrival = async t => { ms.push(t); return true; };
    const shore = TOWN_LOCATIONS.shoreline;
    state.botPos = { x: shore.x, z: shore.z - 10 }; await drinkFromLake();
    state.botPos = { x: shore.x + 600, z: shore.z }; await drinkFromLake();
    return JSON.stringify(ms);
  `);
  assert.equal(r[0], 60000);
  assert.ok(r[1] >= 600000, String(r[1]));
});

test('BUG-48: fishing, cooking, a swim, a campfire, ice tests and stargazing do not happen where he never got to', async () => {
  const r = await scene(`
    blockWalks();
    pastimeIsNight = () => true; currentSeason = () => 'Winter'; lakeFrozen = () => true;
    state.unlockedFeatures.swimming = state.unlockedFeatures.swimming || {}; playEmote = () => {}; iceHoleMesh = null;
    const diary = state.diaryEntries.length, happy = state.happiness = 50, calm = state.calmLevel = 50;
    PASTIME_SPOTS.stove = PASTIME_SPOTS.stove || { x: 0, z: 0 };
    pastimeStoveGroup = { userData: { pan: {}, food: { material: { color: { setHex() {} } } } } }; pastimeFire = {};
    const out = [];
    state.belongings = [{ name: 'A telescope' }, { name: 'A hand ice auger' }]; holdJobTool = async () => 'A hand ice auger'; readyToOperate = () => true; fetchFromStorehouse = async () => {};
    for (const f of [goSwimming, sitByCampfire, testTheIce, buildSnowmanActivity, stargaze]) out.push(await f());
    return JSON.stringify({ out, wrote: state.diaryEntries.length - diary, same: state.happiness === happy && state.calmLevel === calm, swim: Boolean(state.isSwimming), free: !state.isPracticing });
  `);
  assert.deepEqual(r, { out: [false, false, false, false, false], wrote: 0, same: true, swim: false, free: true });
});

test('BUG-49: the watchdog leaves him his farm job while he waits for the livestock hauler', async () => {
  const r = await scene(`
    let tick, haulerHere;
    const locked = farm2Locked(() => new Promise(done => { haulerHere = done; }));   // (the farm lock every mixed-farm chore runs in)
    clearTimeout = () => {}; setTimeout = f => { tick = f; return 1; }; runAutonomousLifeTick = () => {};
    state.isWalking = false; state.unopenedNotesQueue = [];
    for (let i = 0; i < 4; i++) { __now += 60000; scheduleNextOrganicImpulse(); await tick(); }
    const during = [state.isPracticing, keloIsFree()];
    haulerHere(true); await locked;
    return JSON.stringify({ during, after: keloIsFree() });
  `);
  assert.deepEqual(r, { during: [true, false], after: true });
});

test('BUG-305: with a farmhouse, in an old save where he had moved in too, he goes home to his own bed; the way lost, no sleep', async () => {
  const r = await scene(`
    state.knownNeeds = { sleep: true };
    farmState(); state.farm.home = 'farm'; state.farm.buildings.farmhouse = { stage: 'done' };
    farmSite = () => ({ id: 'east' }); farmBuildingRect = () => ({ x: 5, z: 5, hw: 2, hd: 2 });
    let sorted = 0; consolidateMemoriesOnSleep = async () => { sorted++; };
    let there = false; const to = []; farmGo = async () => { to.push('farm'); return true; }; walkThere = async p => { to.push([p.x, p.z].join() === [TOWN_LOCATIONS.bed.x, TOWN_LOCATIONS.bed.z].join() ? 'his bed' : 'elsewhere'); return there; };
    state.health = 40;
    const lost = [await goToSleep(), sorted, state.health];
    there = true;
    const t0 = Date.now(), n = state.diaryEntries.length;
    const ok = await goToSleep();
    return JSON.stringify({ to, lost, ok, sorted, min: Math.round((Date.now() - t0) / jobMinutesMs(1)), mood: state.moodTitle, wrote: state.diaryEntries.length - n, at: state.diaryEntries[0].location, health: state.health >= 98, rec: state.sleepRec, asleep: state.isSleeping });
  `);
  assert.deepEqual(r, { to: ['his bed', 'his bed'], lost: [false, 0, 40], ok: true, sorted: 1, min: 5, mood: 'Woke up rested', wrote: 1, at: 'his bed', health: true, rec: null, asleep: false });
});

test('BUG-53: pointing somewhere waits until he is free, then he really goes; the newest place wins', async () => {
  const r = await scene(`
    const queued = []; doWhenFree = (f, o) => { if (!queued.some(q => q.key === o.key)) queued.push({ f, key: o.key }); return true; };
    scene = null;
    const kept = [];
    state.targetPos = { x: 1, z: 2 };
    for (const flag of ['isPracticing', 'isSleeping', 'riding']) {
      state[flag] = flag === 'riding' ? 'veh-1' : true;
      state.speechBubble = 'busy';
      dropLookBeacon(20, -20);
      kept.push(state.targetPos.x === 1 && state.targetPos.z === 2 && state.speechBubble === 'busy');
      state[flag] = flag === 'riding' ? null : false;
    }
    state.isPracticing = true; dropLookBeacon(30, -25); state.isPracticing = false;
    openWalks();
    const jobs = queued.length, went = jobs ? await queued[0].f() : false;
    const at = [state.botPos.x, state.botPos.z];
    // pointed elsewhere on the way: he ends up at the second place, not back at the first
    let n = 0;
    waitForArrival = async () => { if (n++ === 0) { dropLookBeacon(-12, -30); state.botPos = { ...state.targetPos }; return false; } state.botPos = { ...state.targetPos }; return true; };
    dropLookBeacon(5, -30);
    for (let i = 0; i < 50; i++) await null;
    return JSON.stringify({ kept, jobs, went, at, last: [state.botPos.x, state.botPos.z], free: keloIsFree() });
  `);
  assert.deepEqual(r, { kept: [true, true, true], jobs: 1, went: true, at: [30, -25], last: [-12, -30], free: true });
});

test('BUG-55: every buried treasure can be dug up, with the ids, names and depths it always had', async () => {
  const r = await scene(`
    const may = (x, z) => z <= 7 && !inTown(x, z) && !pointBlocked(x, z, { x: 999, z: 999 }) && !earthworkBlocked(x, z) && Boolean(pileSideFor(x, z)), dug = [];
    const reach = f => { for (let dx = -3; dx <= 3; dx += 0.5) for (let dz = -3; dz <= 3; dz += 0.5) if (Math.hypot(dx, dz) <= 3 && may(f.x + dx, f.z + dz)) return true; return false; };
    doWhenFree = f => { f(); }; digAt = (x, z) => { dug.push([x, z]); };
    Math.random = () => 0; state.knowsDigging = true; state.foundItems = [];
    showGlint = () => {};
    for (const f of HIDDEN_FINDS) { __now += 60000; state.foundItems = HIDDEN_FINDS.filter(g => g !== f); state.botPos = { x: f.x, z: f.z }; checkForGlints(); }
    return JSON.stringify({ ids: HIDDEN_FINDS.map(f => f.id), depth1: HIDDEN_FINDS[1].depth, name1: HIDDEN_FINDS[1].name, blocked: HIDDEN_FINDS.filter(f => !reach(f)).map(f => f.id),
      dug: dug.length, over: dug.every(([x, z], i) => Math.hypot(HIDDEN_FINDS[i].x - x, HIDDEN_FINDS[i].z - z) < 3.2), refused: dug.filter(([x, z]) => !may(x, z)).length });
  `);
  assert.deepEqual(r, { ids: Array.from({ length: 14 }, (_, i) => 'find-' + i), depth1: 2.1, name1: 'Quartz crystal cluster', blocked: [], dug: 14, over: true, refused: 0 });
});

test('BUG-56: one dig site too many: the oldest hole is filled in for real before it leaves the list', async () => {
  const r = await scene(`
    openWalks();
    const depths = [], redone = [];
    refreshTerrainAround = (x, z) => redone.push([x, z]);
    updateDirtPile3D = s => depths.push([s.id, s.depth, s.dirt]);
    fetchFromStorehouse = async () => {}; readyToOperate = () => true; buildItemModel3D = () => ({}); setCarriedObject = () => {};
    state.belongings = [{ name: 'A sturdy shovel' }]; state.toolInventory = [];
    earthworkBlocked = () => null; pointBlocked = () => false; Math.random = () => 0.9;
    state.digSites = Array.from({ length: MAX_DIG_SITES }, (_, i) => ({ id: 's' + i, x: -40 + i * 8, z: -36, depth: 1, dirt: 1.6, finds: [] }));
    const oldest = 's' + (MAX_DIG_SITES - 1);
    await digAt(20, -30);
    const fill = depths.filter(d => d[0] === oldest);
    const n = state.digSites.length, gone = !state.digSites.some(s => s.id === oldest);
    // a hole he can't get to stays where it is, and no new one is started
    blockWalks();
    state.botPos = { x: 0, z: 0 };
    const no = await digAt(20, -36.5);
    return JSON.stringify({ fill, n, max: MAX_DIG_SITES, gone, ground: redone.some(([x]) => x === -40 + (MAX_DIG_SITES - 1) * 8), no, n2: state.digSites.length });
  `);
  assert.equal(r.fill.length, 5);
  assert.deepEqual(r.fill.at(-1).slice(1), [0, 0]);
  assert.ok(r.fill.every((d, i) => i === 0 || d[1] < r.fill[i - 1][1]), 'a layer at a time');
  assert.deepEqual([r.n, r.gone, r.ground, r.no, r.n2], [r.max, true, true, 'blocked', r.max]);
});

const FARM = `
  farmSay = farmLog = farmDiary = farmRefreshFieldLook = farmSimulate = () => {};
  const F = farmState(); F.site = { ...FARM_SITE_CANDIDATES[0] }; farmMakeFields();
  let doy = 250, year = 1;
  farmDayNow = () => (year - 1) * 365 + doy; farmDayInfo = () => ({ doy }); worldNow = () => ({ year, isNight: false, hour: 12 });
`;
test('BUG-57: a second grain season in the same year is fertilized, once, and its supplies are asked for', async () => {
  const r = await scene(`${FARM}
    F.seasonYear = 1;
    const f = F.fields[0];
    f.soil = 'harrowed'; f.planned = 'wheat';
    const want = () => Boolean(farmOpWanted(f, 'fertilize'));
    const first = want();
    farmFieldOpDone(f, 'fertilize'); f.fertYear = 1; const twice = want();
    f.crop = 'wheat'; farmFieldOpDone(f, 'seed'); farmFieldOpDone(f, 'harvest');
    farmFieldOpDone(f, 'plough'); farmFieldOpDone(f, 'disc'); const second = want();
    // a save from before: fertilized this season, then harvested; and one fertilized but not sown yet
    delete f.fed; const oldSold = want();
    F.harvests = []; const oldUnsown = want();
    const line = [{ id: 'urea', fk: 'supply', key: 'urea', name: 'urea', qty: 10, unit: 'kg' }];
    const a = farmSendList('inputs-1', 'T', 'x', 'q', line), same = farmSendList('inputs-1', 'T', 'x', 'q', line) === a;
    a.lines.forEach(l => { l.got = l.qty; }); a.fulfilled = true;
    __now += 5; const b = farmSendList('inputs-1', 'T', 'x', 'q', line);
    return JSON.stringify({ first, twice, second, oldSold, oldUnsown, same, again: b !== a && !b.fulfilled });
  `);
  assert.deepEqual(r, { first: true, twice: false, second: true, oldSold: true, oldUnsown: false, same: true, again: true });
});

test('BUG-57: with nothing in the ground after the planting window he waits for spring, then sows that year\'s crop', async () => {
  const r = await scene(`${FARM}
    F.fields.forEach(f => { f.planned = 'wheat'; f.soil = 'harrowed'; f.fed = true; });
    const t = farmStartSeason(); t.step = FARM_SEASON_STEPS.findIndex(s => s[0] === 'seed'); t.status = 'active';
    await farmRunSeason(t);
    const autumn = [t.status, t.waitingFor && t.waitingFor.type, FARM_SEASON_STEPS[t.step][0], farmWindowCheck()];
    year = 2; doy = 120;
    const spring = farmWindowCheck();
    F.stock.seed_wheat = 1e6; farmWorkField = async () => true;
    await farmRunSeason(t);
    return JSON.stringify({ autumn, spring, year: t.data.year, season: F.seasonYear, title: t.title });
  `);
  assert.deepEqual(r, { autumn: ['waiting', 'season', 'seed', false], spring: true, year: 2, season: 2, title: "Grow this year's grain (year 2)" });
});

test('one field ploughed, the next not due yet: the wait for spring holds, he does not take the plough up again and again', async () => {
  const r = await scene(`${FARM}
    const [a, b] = F.fields; a.planned = 'wheat'; b.planned = 'corn'; for (const f of F.fields) if (f !== a && f !== b) f.soil = 'seeded'; a.soil = b.soil = 'sod';
    const first = c => FARM_CROPS[c].window[0]; doy = first('wheat') - 15; farmDayInfo = () => ({ doy, season: 'Spring', heat: 0.5, rainH: 0, frozen: false });
    const t = farmStartSeason(); t.step = FARM_SEASON_STEPS.findIndex(s => s[0] === 'plough'); t.status = 'active'; let runs = 0;
    farmWorkField = async f => { runs++; f.soil = 'ploughed'; return true; }; farmNextSame = () => null; farmUnhitch = farmPark = async () => true;
    await farmRunSeason(t); t.status = 'active'; await farmRunSeason(t);
    const wait = [t.status, t.waitingFor && t.waitingFor.type, (farmSeasonBlocker(t) || {}).type]; doy = first('corn') - 15;
    return JSON.stringify({ later: first('corn') > first('wheat'), runs, wait, open: farmSeasonBlocker(t) === null || farmSeasonBlocker(t).type !== 'season' });
  `);
  assert.deepEqual(r, { later: true, runs: 1, wait: ['waiting', 'season', 'season'], open: true });
});

test('BUG-58: a blocked farm chore is in the diary once, and nothing "came through" when he only tries again', async () => {
  const r = await scene(`
    farm2Simulate = farm2Log = () => {}; farm2SeasonIndex = () => 0;
    const X = farm2State();
    farm2Chores = () => [{ key: 'feed', label: 'Feed the cows', score: 5, run: async () => farmRouteWait('reaching the feed mixer') }];
    const t = agendaAdd({ ref: 'm', kind: 'farmmixed', title: 'The mixed farm', steps: ['Spring'], quiet: true, data: { year: worldNow().year, startedSeason: 0 } });
    const n = state.diaryEntries.length;
    for (let i = 0; i < 120; i++) { __now += 10000; agendaTick(); if (t.status === 'open') { t.status = 'active'; await farm2RunYear(t); } }
    const lines = state.diaryEntries.slice(0, state.diaryEntries.length - n).map(d => d.text);
    // a real delivery is still told when it comes
    agendaWait(t.id, { type: 'delivery', label: 'the hay' }); agendaReady(t.id);
    return JSON.stringify({ waits: lines.filter(l => /has to wait/.test(l)).length, came: lines.filter(l => /came through/.test(l)).length, hay: /The hay came through/.test(state.diaryEntries[0].text), tried: t.history.length > 2 });
  `);
  assert.deepEqual(r, { waits: 1, came: 0, hay: true, tried: true });
});

test('BUG-83: the e-scooter is a real entry in his belongings, in a new game and in an old save', async () => {
  const r = await scene(`
    state.vehicles = []; state.belongings = []; state.toolInventory = []; state.toys = [];
    registerVehicle = name => { const v = { id: 'v1', name, kind: 'scooter', x: 0, z: 0 }; state.vehicles.push(v); return v; };
    ensureKeloScooter(); const fresh = JSON.parse(JSON.stringify(state.belongings));
    state.belongings = [SCOOTER_NAME, { name: 'A kite' }]; ensureKeloScooter(); ensureKeloScooter(); const old = state.belongings.map(b => b.name);
    state.belongings = []; ensureKeloScooter(); const lost = state.belongings.map(b => b.name);
    return JSON.stringify({ fresh, old, lost, shelf: storeShelfOwned().map(i => i.name) });
  `);
  assert.equal(r.fresh.length, 1);
  assert.equal(r.fresh[0].name, 'Stand-up electric scooter');
  assert.equal(r.fresh[0].category, 'vehicle');
  assert.deepEqual(r.old, ['A kite', 'Stand-up electric scooter']);
  assert.deepEqual(r.lost, ['Stand-up electric scooter']);
  assert.ok(!r.shelf.includes('Stand-up electric scooter'), 'not on a Storehouse shelf');
});

test('BUG-89: nothing is read or learned at NetNode when he never got there', async () => {
  const r = await scene(`
    blockWalks();
    wikiSummary = async () => { asked++; return null; }; let asked = 0; refpOnline = () => false;
    state.knowHow = {}; state.webHistory = [];
    const know = JSON.stringify(state.knowHow), life = state.life && state.life.searches;
    const plan = { key: 'boat', vehicle: { name: 'A canoe' }, missing: [], learn: [], reasoning: '', trailerKind: { label: 'trailer' } };
    const out = [await learnToUse('A telescope'), await researchTransport(plan), await browseInternet('quasars'), await researchMedium(Object.keys(PAINT_MEDIA).find(k => !paintKnows(k))),
      await startProject(BUILD_PLANS[0].key), await goalWalkAndNote(GOAL_SPOTS[0], 'I was there')];
    lookUpWord = async () => null;
    const said = await walkToNetNodeAndLookUp(['quasar'], 'v');
    return JSON.stringify({ out, asked: out.length && state.webHistory.length, know: JSON.stringify(state.knowHow) === know, projects: state.projects.length, diary: state.diaryEntries.filter(d => /I was there/.test(d.text)).length, where: said.where === 'NetNode Cyber Cafe', free: keloIsFree() });
  `);
  assert.deepEqual(r, { out: [false, false, false, false, false, false], asked: 0, know: true, projects: 0, diary: 0, where: false, free: true });
});

const BUILD = `
  const plan = BUILD_PLANS.find(p => !p.inTree && !p.mega && !p.beach);
  const gather = () => { state.projects = [{ id: 'p1', key: plan.key, status: 'gathering' }]; state.belongings = plan.materials.map(m => ({ name: m.ask, category: 'material' })); state.toolInventory = plan.tools.map(t => BUILD_TOOLS[t].ask); };
  buildItemModel3D = () => ({}); setCarriedObject = () => {}; fetchFromStorehouse = async () => {}; keloHandoffSettled = async () => {};
  const mesh = () => ({ position: { set() {}, x: 0, y: 0, z: 0 }, scale: { x: 1, setScalar() {} }, rotation: {}, userData: {}, clone: () => mesh(), parent: null });
  projectBenchWork = async () => true; wsGroup = null; BUILD_PLANS.forEach(q => { if (q === plan) delete q.heavyKg; });
  finishBuildModel = lifeSize = realSize = mesh; placeProjectMesh = p => placed.push([p.x, p.z]); const placed = [];
  plan.build = mesh;
  scene = { add() {}, remove() {} }; gather();
`;
test('BUG-90: a build is only made at the bench and set down where he got to; the materials stay his', async () => {
  const r = await scene(`${BUILD}
    projectLayOnBench = () => false;   // (its measuring needs the real shapes: tests/soft-or-hard.test.js)
    const mats = state.belongings.length;
    blockWalks();
    const noBench = [await buildProject('p1'), state.projects[0].status, state.belongings.length === mats];
    // the bench is fine, the first spot for the build is not: he takes the next
    const spots = [{ x: 200, z: 200 }, { x: 20, z: -20 }, { x: 25, z: -20 }]; let n = 0;
    buildSpot = () => spots[Math.min(n++, 2)];
    waitForArrival = async () => { if (state.targetPos.x > 100) { state.targetPos = { ...state.botPos }; return false; } state.botPos = { ...state.targetPos }; return true; };
    const second = [await buildProject('p1'), state.projects[0].status, placed[0]];
    // no spot he can reach
    gather(); buildSpot = () => spots[0];
    const none = [await buildProject('p1'), state.projects[0].status, state.belongings.length === mats, placed.length];
    return JSON.stringify({ noBench, second, none });
  `);
  assert.deepEqual(r, { noBench: [false, 'gathering', true], second: [true, 'built', [20, -20]], none: [false, 'gathering', true, 1] });
});

test('BUG-90: a tool is not mended, and nothing leaves the Museum or goes in the pit, when he never got there', async () => {
  const r = await scene(`
    buildItemModel3D = () => ({}); setCarriedObject = () => {}; fetchFromStorehouse = async () => {}; renderMuseum3D = () => {}; buildCreationGroup = () => ({}); lifeSize = m => m;
    storedItems = () => []; travelTo = async () => {}; let thrown = 0; dropIntoPit = async () => { thrown++; }; forgetPaintingImages = () => { thrown++; };
    state.belongings = [{ name: 'Bent shovel', category: 'junk' }, { name: 'An old boot' }]; state.toolInventory = [];
    const sculpture = { title: 'Wind', inMuseum: true }, painting = { text: 'KELO', id: 'm1' };
    state.inventedCreations = [sculpture]; state.murals = [painting]; allMuseumSculptures = () => state.inventedCreations; allMuseumPaintings = () => state.murals;
    takeFromMuseum = async () => {};
    blockWalks();
    const out = [await straightenAtBench('Bent shovel'), await takeOutOfMuseum('Wind'), await disposeItem('An old boot')];
    // he gets to the Museum but not to the place it should go
    const door = MUSEUM_DOOR; let far = true;
    waitForArrival = async () => { const t = state.targetPos; if (Math.hypot(t.x - door.x, t.z - door.z) > 0.1) { state.targetPos = { ...state.botPos }; return false; } state.botPos = { ...t }; return true; };
    out.push(await takeOutOfMuseum('Wind'), await takeOutOfMuseum('KELO', 'dispose'));
    return JSON.stringify({ out, bent: state.belongings.map(b => b.name), tools: state.toolInventory, art: [state.inventedCreations.length, state.murals.length, sculpture.inMuseum], thrown, free: keloIsFree() });
  `);
  assert.deepEqual(r, { out: [false, false, false, false, false], bent: ['Bent shovel', 'An old boot'], tools: [], art: [1, 1, true], thrown: 0, free: true });
});

test('BUG-90: an upgrade is built only where he got to; until then its plan and materials are kept', async () => {
  const r = await scene(`
    const code = { name: 'Lantern' }; let used = 0, installed = 0;
    state.worldUpgrades = []; state.upgradePlans = [{ id: 'u1', code, mats: [{ ask: 'A lamp' }], asked: ['A lamp'], askedAt: Date.now() }];
    upgradeMatsMissing = () => []; upgradeUseMats = () => { used++; return []; }; placeForUpgrade = () => ({ x: 30, z: -30 });
    const seen = []; installWorldUpgrade = (c, o) => { installed++; seen.push([o.site.x, state.botPos.x]); return { ok: true, rec: { id: 'r', name: c.name, x: 30, z: -30 } }; };
    commitUpgradeToRepo = upgradeDiary = unveilWorldUpgrade = () => {}; travelTo = async () => {};
    const jobs = []; doWhenFree = f => jobs.push(f);
    blockWalks();
    const no = [await buildPlannedUpgrade('u1'), installed, used, state.upgradePlans.length];
    upgradePlansTick(); const soon = jobs.length;
    __now += 11 * 60000; upgradePlansTick(); const later = jobs.length;
    openWalks();
    const yes = [await jobs[0](), installed, used, state.upgradePlans.length, Math.abs(seen[0][0] - seen[0][1]) < 4];
    return JSON.stringify({ no, soon, later, yes });
  `);
  assert.deepEqual(r, { no: [false, 0, 0, 1], soon: 0, later: 1, yes: [true, 1, 1, 0, true] });
});

test('BUG-55: between two buried things he notices the nearest one, not the first on the list', async () => {
  const r = await scene(`
    const dug = []; doWhenFree = f => { f(); }; digAt = (x, z) => { dug.push([x, z]); }; showGlint = () => {};
    Math.random = () => 0; state.knowsDigging = true; state.foundItems = []; canDigAt = () => true;
    const first = HIDDEN_FINDS[1], near = HIDDEN_FINDS[4];
    state.botPos = { x: near.x + 2, z: near.z }; first.x = near.x + 8; first.z = near.z;
    __now += 60000; checkForGlints();
    return JSON.stringify([dug, near.x, near.z]);
  `);
  assert.deepEqual(r[0], [[r[1], r[2]]]);
});
