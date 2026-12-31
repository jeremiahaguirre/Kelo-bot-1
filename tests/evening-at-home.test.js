'use strict';
// BUG-749, what was left of it: the toy spade from the beach dug holes at home, no digging in the dark for want of anything better, a book and one long rest of an evening,
// early to bed instead of the same seats again; round his own holes on foot; the umbrella off its shelf
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const { createGameContext, loadScript, runInCtx } = require('./harness');
const la = () => { const c = createGameContext([]); runInCtx(c, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(c, `js/${f}.js`); return c; };
const js = async s => JSON.parse(await run(`(async () => JSON.stringify(await (async () => { ${s} })()))()`));

test('a toy bucket and spade is no shovel, whatever job asks for one; a real shovel is', async () => {
  const r = await js(`const out = {}; for (const n of ['Sand bucket and spade', 'A toy shovel', 'A snow shovel', 'A sturdy shovel', 'Garden spade', 'A pickaxe']) { ownedItemNames = () => [n];
    out[n] = [hasEquipment('dig'), Boolean(jobToolName(/shovel|spade/i)), Boolean(hasItem(/shovel|spade/i))]; } return out;`);
  assert.deepEqual(r['Sand bucket and spade'], [false, false, false]);
  assert.deepEqual(r['A toy shovel'], [false, false, false]);
  assert.deepEqual(r['A snow shovel'], [false, false, false]);
  assert.deepEqual(r['A sturdy shovel'], [true, true, true]);
  assert.deepEqual(r['Garden spade'], [true, true, true]);
  assert.equal(r['A pickaxe'][0], true);
});
test('he does not feel like digging in the dark', async () => {
  const r = await js(`ownedItemNames = () => ['A sturdy shovel']; state.knowsDigging = true; const at = night => { worldNow = () => ({ hour: night ? 22 : 14, isNight: night, season: 'Summer' }); return diggingChance(); }; return [at(false), at(true)];`);
  assert.ok(r[0] > 0); assert.equal(r[1], 0);
});
test('early to bed when everything rests: not by day, not twice a night, not two hours after a nap', async () => {
  const r = await js(`const now = Date.now(), h = 1800000, w = hour => ({ hour, isNight: hour >= 21 || hour < 5.5 }); needsRetryAt.sleep = 0; const due = (hour, hoursAgo) => { state.sleptAt = now - hoursAgo * h; return earlyNightDue(now, w(hour)); };
    return { day: due(20, 12), evening: due(21.5, 12), nap: due(21.5, 2.3), justUp: due(21.2, 1), twice: due(23.7, 2.5), small: due(1, 3) };`);
  assert.deepEqual(r, { day: false, evening: true, nap: true, justUp: false, twice: false, small: false });
});
test('of an evening he reads his book once, then sits on his sofa for one long rest; by day a few pages, and in the morning eight minutes of his day at a time (BUG-788)', async () => {
  const r = await js(`const read = []; readABook = async (l, o) => { read.push(o.turns); return { ok: true }; }; canTryKey = () => true; tryKey = (k, f) => f(); const at = hour => { worldNow = () => ({ hour, isNight: hour >= 21, season: 'Summer' }); };
    state.activityCooldowns = {}; const o = []; at(9); o.push(easySitMs('home'), easySitMs('lake')); at(15); o.push(easyBook(), easyBook(), easySitMs('home')); state.activityCooldowns = {}; at(20); o.push(easyBook(), easyBook(), easySitMs('home'), easySitMs('lake')); return [o, read];`);
  assert.deepEqual(r, [[240000, 240000, true, false, 600000, true, false, 1200000, 600000], [16, 48]]);
});
test('the book rests three hours, and it was the sofa too', async () => {
  const r = await js(`const D = Date.now; let t = D(); Date.now = () => t; readABook = async () => ({ ok: true }); canTryKey = () => true; tryKey = (k, f) => f(); worldNow = () => ({ hour: 22, isNight: true, season: 'Summer' }); state.activityCooldowns = {};
    const o = [easyBook(), pursuitResting('easy:home')]; t += 80 * 60000; o.push(easyBook()); t += 11 * 60000; o.push(easyBook()); Date.now = D; return o;`);
  assert.deepEqual(r, [true, true, false, true]);
});
// (awake since the night before, the second time: then he sits, and no deed is done)
test('up again after bed he does not sit down: with everything at rest he takes up what he did longest ago', async () => {
  const own = loadBundle(); const r = JSON.parse(await own.run(`(async () => JSON.stringify(await (async () => { const now = Date.now(); hasLLMKey = () => false; pbSubjects = () => []; easyRead = easyWork = easyHome = easyBook = () => false; canTryKey = () => true; isRaining = lakeFrozen = () => false; Object.assign(takingEasy, { on: false, spent: 0, left: null });
    let did = []; doReadyDeed = d => { did.push(d.key); }; renderAllUI = () => {}; walkThere = async () => false; directKeloToActivity = () => {}; worldNow = () => ({ hour: 23, isNight: true, season: 'Summer' }); state.activityCooldowns = {};
    readyDeedsNow().forEach((d, i) => { state.activityCooldowns['did:' + readyRestName(d)] = now + (d.key === 'pit' ? 1 : 2 + i) * 60000; });
    state.sleptAt = now - 30 * 60000; const a = takeItEasy(); state.sleptAt = now - 20 * 3600000; earlyNightDue = () => false; const b = takeItEasy(); return [a, b, did]; })()))()`));
  assert.deepEqual(r, [true, true, ['pit']]);
});
test('with everything at rest of an evening he learns something new, though NetNode rests, half an hour of the clock apart; never by day', async () => {
  const own = loadBundle(); const r = JSON.parse(await own.run(`(async () => JSON.stringify(await (async () => { const D = Date.now; let t = D(), hour = 23; Date.now = () => t; keloHasDiscovered = () => true; machineKnown = () => false; const went = [];
    researchMachine = k => { went.push(netHurry()); }; worldNow = () => ({ hour, isNight: hour > 20, season: 'Summer' }); state.activityCooldowns = {}; pursuitDone('netnode');
    const o = [easyRead(), easyStudy(), easyStudy()]; t += 31 * 60000; o.push(easyStudy()); t += 31 * 60000; hour = 15; o.push(easyStudy()); Date.now = D; return [o, went]; })()))()`));
  assert.deepEqual(r, [[false, true, false, true, false], [true, true]]);
});
test('of an evening what is his to do comes before sitting, once each in three hours; nothing he does not have, nothing by day', async () => {
  const r = await js(`const went = [], on = { pet: 1, cooking: 1 }; featureOn = k => Boolean(on[k]); canTryKey = () => true; tryKey = (k, f) => { went.push(k); return f(); }; cookAMeal = petCompanion = async () => true; pastimeRecipe = () => ({ meal: 'soup' }); state.fullness = 60; state.activityCooldowns = {};
    let h = 15; worldNow = () => ({ hour: h, isNight: h > 20, season: 'Summer' }); const o = [easyHome()]; h = 20; o.push(easyHome(), easyHome(), easyHome()); return [o, went];`);
  assert.deepEqual(r, [[false, true, true, false], ['easycook', 'easypet']]);
});
test('holes and heaps higher than a step are circles on his way on foot; not the one he stands in, not while he rides, and nothing else hears of them', async () => {
  const r = await js(`state.riding = null; state.digSites = [{ id: 'a', x: 80, z: -35, depth: 1.6, dirt: 2.56, pile: { dx: 4.2, dz: 0.8 } }, { id: 'b', x: 60, z: -35, depth: 0.2, dirt: 0.01, pile: { dx: 4.2, dz: 0.8 } }];
    const n = worldObstacles.length, all = digWayRounds().length, same = digWayRounds()[0] === digWayRounds()[0], far = digsOnFoot({ x: 70, z: -35 }).length, inIt = digsOnFoot({ x: 79.1, z: -35 }).length;
    let seen = 0; roundDigs(digsOnFoot({ x: 70, z: -35 }), () => { seen = worldObstacles.length - n; });
    const goal = { x: 95, z: -35 }, cross = [digsCross(70, -35, 95, -35, goal), digsCross(70, -45, 95, -45, goal), digsCross(70, -35, 79.1, -35, { x: 79.1, z: -35 })];
    state.riding = 'x'; const rides = digsOnFoot({ x: 70, z: -35 }); state.riding = null; return { all, same, far, inIt, seen, after: worldObstacles.length - n, cross, rides };`);
  assert.deepEqual(r, { all: 2, same: true, far: 2, inIt: 1, seen: 2, after: 0, cross: [true, false, false], rides: null });
});
test('in the rain: a whole umbrella near its shelf, never the torn one or the one for the beach', async () => {
  const r = await js(`const S = TOWN_LOCATIONS.storehouse, at = (n, d) => { ownedItemNames = () => n; state.botPos = { x: S.x + d, z: S.z }; return rainUmbrella(); };
    return [at(['A torn umbrella', 'A broken umbrella', 'Striped beach umbrella'], 5), at(['A torn umbrella', 'A red umbrella'], 5), at(['A red umbrella'], 120)];`);
  assert.deepEqual(r, [null, 'A red umbrella', null]);
});
test('seated he sits it out till three ideas have come together, or his time is up; standing he goes for the first', async () => {
  const r = await js(`let n = 0; hasLLMKey = () => false; pbSubjects = () => Array(n).fill({}); easyRead = () => false; easyWork = () => false; worldNow = () => ({ hour: 15, isNight: false, season: 'Summer' });
    const at = (on, k, min) => { n = k; Object.assign(takingEasy, { on, since: Date.now() - min * 60000, spent: 0, seat: 'lake' }); return takeItEasy(); };
    return [at(true, 0, 2), at(true, 1, 2), at(true, 2, 2), at(true, 3, 2), at(true, 1, 11), at(false, 1, 0)];`);
  assert.deepEqual(r, [true, true, true, false, false, false]);
});
test('his penthouse in LA rests like any other pastime, but not when he is worn out or it is time for bed', () => {
  const c = la();
  const r = JSON.parse(runInCtx(c, `(() => { const S = { last: {} }; laState = () => S; laShortOfMoney = () => false; state = { health: 90, fullness: 60, hydration: 60 }; let w = 2.4; laPenthouseWeight = () => w; const a = { key: 'downtown:penthouse' }, now = Date.now();
    const at = h => { S.last[a.key] = now - h * 1800000; return laFresh(a, now); }, never = laFresh(a, now), out = [never, at(1), at(5), at(15)]; w = 20; out.push(at(1)); return JSON.stringify(out); })()`));
  assert.deepEqual(r, [1, 0.02, 0.2, 1, 1]);
});
test('short of money in LA he looks for work, also where he has not been yet; with money only where he has', () => {
  const c = la();
  const r = JSON.parse(runInCtx(c, `(() => { const S = { last: {} }; laState = () => S; let short = true; laShortOfMoney = () => short; state = { health: 90, fullness: 60, hydration: 60 }; keloHasDiscovered = () => false;
    LA_ACTIVITIES.length = 0; laAddActivity('city:officeTower', 'officeTower', 1, () => {}); laAddActivity('stroll', null, 1, () => {}); const W = { places: { officeTower: {} } };
    const seen = () => { const o = {}; for (let i = 0; i < 200; i++) o[laPickActivity(W).key] = 1; return Object.keys(o).sort(); }; const a = seen(); short = false; return JSON.stringify([a, seen()]); })()`));
  assert.deepEqual(r, [['city:officeTower', 'stroll'], ['stroll']]);
});
test('a thing called broken is broken: thrown away, not kept as one he still uses', async () => {
  const r = await js(`return ['A broken umbrella', 'Broken kite', 'A torn umbrella', 'A red kite'].map(n => [isBrokenItem(n), mustKeep(n)]);`);
  assert.deepEqual(r, [[true, null], [true, null], [true, null], [false, 'I still use it']]);
});
