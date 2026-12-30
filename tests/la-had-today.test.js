'use strict';
// LA: what he had today rests (six coffees in one morning, one shop five times), food not on a full stomach; his work and strolls go on, an errand is always done
const { test } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, loadScript, runInCtx } = require('./harness');
test('what he has had rests three hours of his day and comes seldom till the next; full he does not eat; kept over a reload', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(runInCtx(ctx, `(() => { var st = {}; laState = () => st; keloHasDiscovered = () => true; state = { fullness: 40, hydration: 40 }; laActShut = () => false; LA_ACTIVITIES.length = 0;
    ['city:cafe', 'city:parkTrucks', 'shop:gear', 'coast:arcade', 'studio:act'].forEach(k => laAddActivity(k, k, 1, () => {})); const W = { places: Object.fromEntries(LA_ACTIVITIES.map(a => [a.key, {}])) };
    const count = () => { const n = {}; for (let i = 0; i < 2000; i++) { const k = laPickActivity(W).key; n[k] = (n[k] || 0) + 1; } return n; }, out = {}, ago = ms => { for (const k in st.last) st.last[k] = Date.now() - ms; laLifeNow.did.length = 0; };
    out.all = count(); laNoteDid('city:cafe'); laNoteDid('shop:gear'); laNoteDid('studio:act'); laLifeNow.did.length = 0; st = JSON.parse(JSON.stringify(st)); out.now = count(); ago(2 * 3600000); out.later = count(); ago(8 * 3600000); out.next = count(); state.fullness = 90; out.full = count(); return JSON.stringify(out); })()`));
  for (const k in r.all) assert.ok(r.all[k] > 300, k);
  assert.ok((r.now['city:cafe'] || 0) < 60 && (r.now['shop:gear'] || 0) < 60 && r.now['studio:act'] > 400, JSON.stringify(r.now));
  assert.ok(r.later['city:cafe'] > 60 && r.later['city:cafe'] < 250, JSON.stringify(r.later)); assert.ok(r.next['city:cafe'] > 300); assert.ok((r.full['city:parkTrucks'] || 0) < 40 && r.full['city:cafe'] > 300);
});
