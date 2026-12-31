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
