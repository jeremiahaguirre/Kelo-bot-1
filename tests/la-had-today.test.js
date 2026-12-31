'use strict';
// LA: what he had today rests (six coffees in one morning, one shop five times), food not on a full stomach; his work and strolls go on, an errand is always done
const { test } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, loadScript, runInCtx } = require('./harness');
// (a film part too: ten in one day in LA, back at casting every 45 minutes. Short of money he goes sooner, tests/time-on-his-hands.test.js)
test('what he has had rests three hours of his day and comes seldom till the next; full he does not eat; kept over a reload', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(runInCtx(ctx, `(() => { var st = {}; laState = () => st; keloHasDiscovered = () => true; state = { fullness: 40, hydration: 40 }; laActShut = () => false; LA_ACTIVITIES.length = 0;
    ['city:cafe', 'city:parkTrucks', 'shop:gear', 'coast:arcade', 'studio:act'].forEach(k => laAddActivity(k, k, 1, () => {})); const W = { places: Object.fromEntries(LA_ACTIVITIES.map(a => [a.key, {}])) };
    const count = () => { const n = {}; for (let i = 0; i < 2000; i++) { const k = laPickActivity(W).key; n[k] = (n[k] || 0) + 1; } return n; }, out = {}, ago = ms => { for (const k in st.last) st.last[k] = Date.now() - ms; laLifeNow.did.length = 0; };
    out.all = count(); laNoteDid('city:cafe'); laNoteDid('shop:gear'); laNoteDid('studio:act'); laLifeNow.did.length = 0; st = JSON.parse(JSON.stringify(st)); out.now = count(); ago(2 * 3600000); out.later = count(); ago(8 * 3600000); out.next = count(); state.fullness = 90; out.full = count(); return JSON.stringify(out); })()`));
  for (const k in r.all) assert.ok(r.all[k] > 300, k);
  assert.ok((r.now['city:cafe'] || 0) < 60 && (r.now['shop:gear'] || 0) < 60 && (r.now['studio:act'] || 0) < 60, JSON.stringify(r.now));
  assert.ok(r.later['city:cafe'] > 60 && r.later['city:cafe'] < 250 && r.later['studio:act'] > 300, JSON.stringify(r.later)); assert.ok(r.next['city:cafe'] > 300); assert.ok((r.full['city:parkTrucks'] || 0) < 40 && r.full['city:cafe'] > 300);
});
test('thirsty he goes for a drink, however lately he had one; worn out or late he goes home, or to bed in his penthouse', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(runInCtx(ctx, `(() => { let hour = 14, own = false; var st = { last: { 'city:cafe': Date.now() } }; laState = () => st; worldNow = () => ({ hour }); laPenthouseOwned = () => own; walletBalance = () => 500; keloHasDiscovered = () => true; laActShut = () => false; LA_ACTIVITIES.length = 0;
    ['city:cafe', 'city:parkTrucks', 'a', 'b', 'c', 'd'].forEach(k => laAddActivity(k, k, 1, () => {})); const W = { places: Object.fromEntries(LA_ACTIVITIES.map(a => [a.key, {}])) }, n = k => { let c = 0; for (let i = 0; i < 1000; i++) if (laPickActivity(W).key === k) c++; return c; };
    const out = {}; state = { health: 90, fullness: 90, hydration: 60 }; out.not = n('city:cafe'); state.hydration = 20; out.thirst = n('city:cafe'); state.hydration = 60; state.fullness = 20; out.hunger = n('city:parkTrucks'); out.day = laTimeForHome(); state.health = 20; out.worn = laTimeForHome(); own = true; out.his = laTimeForHome(); own = false; state.health = 90; hour = 22; out.late = laTimeForHome(); return JSON.stringify(out); })()`));
  assert.ok(r.not < 60 && r.thirst > 800 && r.hunger > 800, JSON.stringify(r)); assert.deepEqual([r.day, r.worn, r.his, r.late], [false, true, false, true]);
});
test('while it rains he seldom goes for what is only fun under an open sky', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(runInCtx(ctx, `(() => { var st = {}, wet = false; laState = () => st; isRaining = () => wet; keloHasDiscovered = () => true; state = { fullness: 60, hydration: 60 }; laActShut = () => false; LA_ACTIVITIES.length = 0;
    ['pier:obs', 'coast:wheel', 'coast:arcade', 'city:cafe'].forEach(k => laAddActivity(k, k, 1, () => {})); const W = { places: Object.fromEntries(LA_ACTIVITIES.map(a => [a.key, {}])) };
    const open = () => { let n = 0; for (let i = 0; i < 2000; i++) if (/^(pier|coast:wheel)/.test(laPickActivity(W).key)) n++; return n; }; const dry = open(); wet = true; return JSON.stringify([dry, open()]); })()`));
  assert.ok(r[0] > 800 && r[1] > 60 && r[1] < 320, JSON.stringify(r));
});
test('late at night the casting office, the offices and the car dealer are shut; by day and early in the evening they are not', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const fronts = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'lafronts.js'), 'utf8'); runInCtx(ctx, fronts.match(/const LA_FR_ROOMS = \{[\s\S]*?\n\};/)[0] + '\n' + fronts.match(/const LA_WORK_HOURS = [\s\S]*?function laFrOpen\(.*\n/)[0]);
  const r = JSON.parse(runInCtx(ctx, `(() => { let hour = 14; laFrHour = () => hour; var st = {}; laState = () => st; worldNow = () => ({ hour }); keloHasDiscovered = () => true; state = { fullness: 60, hydration: 60 }; laActShut = () => false; LA_ACTIVITIES.length = 0;
    [['studio:act', 'casting'], ['city:officeTower', 'officeTower'], ['motors:lounge', 'motors'], ['coast:foodStalls', 'foodStalls'], ['coast:wheel', 'wheel']].forEach(([k, place]) => laAddActivity(k, place, 1, () => {})); const W = { places: Object.fromEntries(LA_ACTIVITIES.map(a => [a.place, {}])) };
    const work = h => { hour = h; let n = 0; for (let i = 0; i < 1000; i++) if (!/^coast/.test(laPickActivity(W).key)) n++; return n; }; return JSON.stringify([work(14), work(20.9), work(22), work(3)]); })()`));
  assert.ok(r[0] > 300 && r[1] > 300, JSON.stringify(r)); assert.deepEqual(r.slice(2), [0, 0]);
});
// (BUG-769: shop, lounge and ride of one place rested as three things: he was back there within the hour, fourteen times in a day)
const placeCtx = () => { const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  runInCtx(ctx, `var st = {}, W; laState = () => st; keloHasDiscovered = () => true; walletBalance = () => 500; worldNow = () => ({ hour: 14 }); state = { fullness: 60, hydration: 60 }; laActShut = () => false;
    var fill = (...L) => { LA_ACTIVITIES.length = 0; L.forEach(([k, p, w]) => laAddActivity(k, p, w === undefined ? 1 : w, () => {})); W = { places: Object.fromEntries(L.map(a => [a[1], {}])) }; }, count = (n = 1000) => { const c = {}; for (let i = 0; i < n; i++) { laLifeNow.did.length = 0; const k = laPickActivity(W).key; c[k] = (c[k] || 0) + 1; } return c; };`); return ctx; };
test('the whole place rests for hours, whatever he did there; his work and his penthouse do not rest with it; an older save knows it too', () => {
  const r = JSON.parse(runInCtx(placeCtx(), `(() => { fill(['motors:lounge', 'motors'], ['shop:motors', 'motors'], ['coast:wheel', 'wheel'], ['pier:end', 'wheel'], ['shop:casaLuz', 'casaLuz'], ['city:park', 'park'], ['city:officeTower', 'officeTower'], ['studio:act', 'casting']);
    laNoteDid('motors:lounge'); laNoteDid('coast:wheel'); laNoteBeen('officeTower', 'casting'); const now = count(); st.last = { 'motors:lounge': Date.now() - 60000 }; const old = count();
    st.last = { 'motors:lounge': Date.now() - 4 * 3600000 / 2 }; return JSON.stringify({ now, old, later: count() }); })()`));
  for (const k of ['motors:lounge', 'shop:motors', 'coast:wheel', 'pier:end']) assert.equal(r.now[k], undefined, k);
  for (const k of ['shop:casaLuz', 'city:park', 'city:officeTower', 'studio:act']) assert.ok(r.now[k] > 150, k + JSON.stringify(r.now));
  assert.equal(r.old['shop:motors'], undefined); assert.ok(r.old['coast:wheel'] > 80); assert.ok(r.later['shop:motors'] > 80, JSON.stringify(r.later));
});
test('what else he wants at a place he does in the same visit, each once; nothing resting, unwanted or shut', () => {
  const r = JSON.parse(runInCtx(placeCtx(), `(() => { fill(['shop:bikeRental', 'bikeRental', 0.6], ['coast:bikeRental', 'bikeRental', 0.6], ['pier:x', 'bikeRental', 0.15], ['coast:arcade', 'arcade']); let n = 0, twice = 0;
    for (let i = 0; i < 1000; i++) { st.last = {}; laNoteDid('coast:bikeRental'); const m = laMoreHere('bikeRental', W); if (m) { n++; if (m.key !== 'shop:bikeRental') twice++; laNoteDid(m.key); if (laMoreHere('bikeRental', W)) twice++; } }
    return JSON.stringify([n, twice]); })()`));
  assert.ok(r[0] > 650 && r[0] < 850, JSON.stringify(r)); assert.equal(r[1], 0);
});
test('hungry he goes to another stand than the one he has just been at; with no other he goes there again', () => {
  const r = JSON.parse(runInCtx(placeCtx(), `(() => { state.fullness = 20; fill(['coast:iceCream', 'iceCream'], ['coast:foodStalls', 'foodStalls'], ['coast:arcade', 'arcade']); laNoteDid('coast:iceCream'); const two = count();
    fill(['coast:iceCream', 'iceCream'], ['coast:arcade', 'arcade']); return JSON.stringify([two, count()]); })()`));
  assert.equal(r[0]['coast:iceCream'], undefined); assert.ok(r[0]['coast:foodStalls'] > 900); assert.ok(r[1]['coast:iceCream'] > 900);
});
test('with every place at rest he still goes somewhere: a stroll to where he was longest ago', async () => {
  const ctx = placeCtx(), r = JSON.parse(await runInCtx(ctx, `(async () => { fill(['a', 'a'], ['b', 'b'], ['c', 'c'], ['d', 'd'], ['e', 'e']); LA_ACTIVITIES.push(STROLL); const went = {}; laGoTo = async id => { went[id] = (went[id] || 0) + 1; return false; };
    ['a', 'b', 'c', 'd', 'e'].forEach((k, i) => { st.last = st.last || {}; st.last[k] = Date.now() - (50 - i * 10) * 60000; }); for (let i = 0; i < 100; i++) await STROLL.run(W); return JSON.stringify([count(100), went]); })()`.replace(/^/, 'var STROLL = LA_ACTIVITIES.find(a => a.key === "stroll") || STROLL;')));
  assert.deepEqual(Object.keys(r[1]).sort(), ['a', 'b', 'c']); assert.deepEqual(Object.keys(r[0]).sort(), ['a', 'b', 'stroll']);
});
test('everywhere been to, his day goes on: to the two places of longest ago, not back within the hour; with none left he may go home', () => {
  const r = JSON.parse(runInCtx(placeCtx(), `(() => { const P = ['a', 'b', 'c', 'd', 'e']; fill(...P.map(p => [p, p])); const ago = (...m) => { st.last = {}; P.forEach((k, i) => { st.last[k] = Date.now() - m[i] * 60000; }); };
    ago(80, 70, 60, 50, 10); const now = count(), left = LA_ACTIVITIES.some(a => laElsewhere(a)); ago(20, 15, 10, 8, 5); return JSON.stringify([now, left, LA_ACTIVITIES.some(a => laElsewhere(a))]); })()`));
  assert.deepEqual(Object.keys(r[0]).sort(), ['a', 'b']); assert.deepEqual(r.slice(1), [true, false]);
});
test('while there are places he has not found he looks for those before he goes round the old ones again; full he is not sent to eat', () => {
  const r = JSON.parse(runInCtx(placeCtx(), `(() => { let found = ['a', 'iceCream']; keloHasDiscovered = (k, id) => found.includes(id); fill(['a', 'a'], ['coast:iceCream', 'iceCream'], ['new', 'new']); LA_ACTIVITIES.push({ key: 'stroll', weight: () => 1, run() {} }); state.fullness = 90;
    st.last = { a: Date.now() - 50 * 60000, 'coast:iceCream': Date.now() - 80 * 60000 }; const one = count(100); found.push('new'); st.last.new = Date.now(); return JSON.stringify([one, count(100)]); })()`));
  assert.deepEqual(r[0], { stroll: 100 }); assert.deepEqual(Object.keys(r[1]).sort(), ['a', 'stroll']);
});
test('looking for new places after a stroll he strolls on, and is not back at casting minutes after a part', () => {
  const r = JSON.parse(runInCtx(placeCtx(), `(() => { keloHasDiscovered = (k, id) => id !== 'new'; fill(['studio:act', 'casting'], ['a', 'a'], ['new', 'new']); LA_ACTIVITIES.push({ key: 'stroll', weight: () => 1, run() {} }); st.last = { 'studio:act': Date.now() - 10 * 60000, a: Date.now() - 50 * 60000 };
    const c = {}; for (let i = 0; i < 100; i++) { laLifeNow.did.splice(0, 9, 'stroll'); const k = laPickActivity(W).key; c[k] = (c[k] || 0) + 1; } return JSON.stringify(c); })()`));
  assert.deepEqual(r, { stroll: 100 });
});
