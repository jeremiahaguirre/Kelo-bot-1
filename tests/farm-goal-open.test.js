'use strict';
// js/farmshunt.js farmGoalOpen: before a way is looked for with a tool on, whether he can stand at its end at all. Where he cannot, no search (57,000 places, a minute and more of standing) and no other way about; where he can, all as before
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('a place he fits in only slantwise and off its middle is found; one he fits in nowhere is not; the heading he is to have counts', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { state.riding = 't'; let n = 0; const at = { x: 50, z: 50 }, open = f => { farmPathClear = (me, p) => { n++; return p.every(f); }; };
    open(q => Math.hypot(q.x - 50.6, q.z - 49.5) < 0.2 && Math.abs(manWrap(q.h - 2.1)) < 0.07); const slot = await farmGoalOpen({}, at, 1, null), turned = await farmGoalOpen({}, at, 1, 2.3), other = await farmGoalOpen({}, at, 1, 0);
    open(() => false); n = 0; const shut = await farmGoalOpen({}, at, 1, null), asked = n; n = 0; open(() => true); const free = await farmGoalOpen({}, at, 1, null); return JSON.stringify({ slot, turned, other, shut, asked, free, one: n }); })()`));
  assert.deepEqual([r.slot, r.turned, r.other, r.shut, r.free, r.one], [true, true, false, false, true, 1]); assert.ok(r.asked < 3000, 'asked ' + r.asked);
});
it('no place to stand there: one look, not four searches, and asked again within the minute not even that', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { state.vehicles = [{ id: 't', kind: 'farmtractor', x: 330, z: -22 }]; state.farm = farmDefaultState(); state.riding = 't'; let n = 0;
    farmToolRouteBy = async () => { n++; farmToolRoute.why = { seen: 0, at: null, goal: true }; return false; }; const a = await farmToolRoute({}, { x: 339, z: -162 }, 1); return JSON.stringify({ a, n, left: farmRouteShut.at.length }); })()`));
  assert.deepEqual(r, { a: false, n: 1, left: 0 });
});
it('stuck a few steps before the place itself: no other way about, no whole search over again', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { state.vehicles = [{ id: 't', kind: 'farmcombine', x: 330, z: -22 }]; state.farm = farmDefaultState(); state.riding = 't'; const to = { x: 339, z: -162 }, run = async d => { let n = 0; farmRouteShut.key = ''; farmToolRouteBy = async () => { n++; farmToolRoute.why = { seen: 13000, at: { x: to.x, z: to.z + d + 20 * (d > 6 ? n : 0) } }; return false; }; await farmToolRoute({}, to, 1); return n; }; return JSON.stringify([await run(5), await run(30)]); })()`));
  assert.deepEqual(r, [1, 5]);
});
