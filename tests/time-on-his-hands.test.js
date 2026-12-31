'use strict';
// A day nobody answered his letters: he sat by the lake five hours of it. Now he reads up on machines first, six at a sitting, and goes to LA to earn when he is short of money
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox'), { createGameContext, loadScript, runInCtx } = require('./harness');
test('nothing to do: he reads up on what he does not know, six at a sitting, then sits; a stale card goes', () => {
  const r = JSON.parse(loadBundle().run(`(() => { renderAllUI = savePersistentBrainState = () => {}; keloHasDiscovered = () => true; hasLLMKey = () => false; worldNow = () => ({ hour: 15, day: 5, season: 'Summer', isNight: false }); pbSubjects = () => []; let sits = false, rests = false; netSitting = () => sits; netResting = () => rests; const read = []; machineKnown = k => read.includes(k) || k === 'fdm'; researchMachine = k => { read.push(k); return true; };
    const out = {}; walkThere = async () => false; isRaining = lakeFrozen = () => false; takeItEasy(); out.first = read.length; sits = true; for (let i = 0; i < 9; i++) easyRead(); out.sitting = read.length; out.each = new Set(read).size; sits = false; rests = true; out.rests = easyRead(); rests = false; out.next = [easyRead(), read.length];
    takingEasy.on = true; keloIsFree = () => true; state.isWalking = false; state.targetPos = { ...state.botPos }; state.microPose = 'procedural_custom'; state.proceduralMotion = { clip: 'sitGround' }; const D = Date.now; let t = D(); Date.now = () => t; state.moodTitle = 'Tidy-up time: going through his things'; takingEasyTick(); t += 3000; takingEasyTick(); out.card = [state.moodTitle]; t += 2000; takingEasyTick(); out.card.push(state.moodTitle); Date.now = D; return JSON.stringify(out); })()`));
  assert.deepEqual(r, { first: 1, sitting: 6, each: 6, rests: false, next: [true, 7], card: ['Tidy-up time: going through his things', 'Taking it easy by the lake'] });
});
test('LA: short of money, his work comes first', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(runInCtx(ctx, `(() => { let money = 5; walletBalance = () => money; laState = () => ({}); keloHasDiscovered = () => true; state = {}; laActShut = () => false; LA_ACTIVITIES.length = 0; ['studio:act', 'a', 'b', 'c', 'd', 'e'].forEach(k => laAddActivity(k, k, 1, () => {}));
    const W = { places: Object.fromEntries(LA_ACTIVITIES.map(a => [a.key, {}])) }, n = () => { let c = 0; for (let i = 0; i < 2000; i++) if (laPickActivity(W).key === 'studio:act') c++; return c / 2000; }; const poor = n(); money = 100; return JSON.stringify([poor, n()]); })()`));
  assert.ok(r[0] > 0.48 && r[0] < 0.61 && r[1] > 0.1 && r[1] < 0.24, String(r));
});
test('everything rests: no whim takes up what he did longest ago, he takes it easy; a gift is still thought about', () => {
  const r = JSON.parse(loadBundle().run(`(() => { renderAllUI = savePersistentBrainState = () => {}; hasLLMKey = () => false; Math.random = () => 0.9; let easy = 0, did = 0; weldPlanOpen = () => true; takeItEasy = all => { easy += all ? 1 : 0; return true; }; doReadyDeed = () => { did++; }; state.activityCooldowns = {}; const out = {};
    runFamiliarRoutineTick(); out.open = [easy, did]; readyDeedsNow().forEach(readyDone); out.all = readyAllRest(); runFamiliarRoutineTick(); out.rest = [easy, did]; pbSubjects = () => [{ text: 'bird migration' }]; out.own = generateProceduralDecision({ raw: true }).deed?.about || JSON.stringify(generateProceduralDecision({ raw: true })).includes('bird migration'); return JSON.stringify(out); })()`));
  assert.deepEqual([r.open, r.all, r.rest], [[0, 1], true, [1, 1]]); assert.ok(r.own === 'bird migration' || r.own === true, String(r.own));
});
test('a full day in LA: home in the evening, sooner when the post has come or nothing is left to do', async () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const day = async (long, extra = '') => JSON.parse(await runInCtx(ctx, `(async () => { let hour = 9, n = 0; worldNow = () => ({ hour }); laWait = async () => {}; laWorld = { places: {} }; laTrip.phase = 'la'; laState = () => S; const S = {}; state = { health: 90, hydration: 80, fullness: 70 }; keloHasDiscovered = () => true;
    let mail = false, fresh = 1; agendaMailWaiting = () => mail; laFresh = () => fresh; laTripReturn = () => {}; Object.assign(laLifeNow, { running: false, stop: false, did: [], longDay: ${long} }); LA_ACTIVITIES.length = 0;
    ['a', 'b', 'c', 'd'].forEach(k => laAddActivity(k, null, 1, async () => { n++; hour += 0.2; laLifeNow.arrivedInAct = true; ${extra} })); await laLife(); return JSON.stringify([n, hour, laLifeNow.running]); })()`));
  const short = await day(false), long = await day(true), post = await day(true, 'if (n === 12) mail = true;'), empty = await day(true, 'if (n === 15) fresh = 0.02;');
  assert.ok(short[0] >= 6 && short[0] <= 9, String(short)); assert.ok(long[1] >= 18 && long[1] <= 21.3, String(long)); assert.equal(post[0], 12); assert.equal(empty[0], 15); assert.equal(long[2], false);
});
test('a part played rests like any pastime unless he is short of money; the lake for twenty minutes of his day, then a chair in the cafe', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  assert.deepEqual(JSON.parse(runInCtx(ctx, `(() => { let money = 500; walletBalance = () => money; const S = { last: { 'studio:act': Date.now() - 60 * 60000 } }; laState = () => S; state = {}; const a = { key: 'studio:act' }, out = [laFresh(a)]; money = 5; out.push(laFresh(a)); money = 500; S.last['studio:act'] -= 40 * 60000; out.push(laFresh(a)); return JSON.stringify(out); })()`)), [0.02, 1, 1]);
  const r = JSON.parse(loadBundle().run(`(() => { hasLLMKey = () => false; pbSubjects = () => []; easyRead = () => false; const went = []; directKeloToActivity = k => went.push(k); takingEasy.on = true; takingEasy.since = Date.now() - 9 * 60000; const a = [takeItEasy(), went.length]; takingEasy.since -= 2 * 60000; return JSON.stringify([a, takeItEasy(), went, takingEasy.on]); })()`));
  assert.deepEqual(r, [[true, 0], true, ['cafe'], false]);
});
test('before he sits he does what he can: each once, never what rests or cannot be done; then he sits', () => {
  const r = JSON.parse(loadBundle().run(`(() => { hasLLMKey = () => false; pbSubjects = () => []; easyRead = easyBook = () => false; const did = [], rests = new Set(['boat']); canTryKey = k => !rests.has(k); tryKey = k => { did.push(k); rests.add(k); }; repairChance = () => 0; choreChance = () => 0.15; tradeCounterChance = () => 0; skillPracticeChance = () => 0.2; hobbyPracticeChance = () => 0; hasEquipment = () => false; isRaining = () => true; let cafe = 0; directKeloToActivity = () => cafe++; takingEasy.on = false;
    for (let i = 0; i < 3; i++) takeItEasy(); return JSON.stringify([did, cafe]); })()`));
  assert.deepEqual(r, [['chore', 'skill'], 1]);
});
test('LA, no money, the food stalls the only place he knows: a snack he cannot pay for is not picked for ever, he strolls on (BUG-749)', async () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(await runInCtx(ctx, `(async () => { let hour = 9, tries = 0, strolls = 0; worldNow = () => ({ hour }); laWait = async () => { hour += 0.01; }; laWorld = { places: { foodStalls: { name: 'the food stalls' }, pier: { name: 'the pier' } } }; laTrip.phase = 'la'; laState = () => S; const S = {}; state = { health: 90, hydration: 80, fullness: 50 }; walletBalance = () => 0; keloHasDiscovered = (k, id) => id === 'foodStalls'; laTripReturn = () => {};
    Object.assign(laLifeNow, { running: false, stop: false, did: ['stroll'], longDay: true }); LA_ACTIVITIES.length = 0; laAddActivity('coast:foodStalls', 'foodStalls', 0.6, async () => { tries++; if (tries > 400) laLifeNow.stop = true; });
    laAddActivity('stroll', null, 2.2, async () => { strolls++; laLifeNow.arrivedInAct = true; laLifeNow.did.unshift('stroll'); if (strolls > 5) laLifeNow.stop = true; return 'noted'; }); await laLife(true); return JSON.stringify([tries, strolls]); })()`));
  assert.ok(r[1] > 5 && r[0] < 5, String(r));
});
