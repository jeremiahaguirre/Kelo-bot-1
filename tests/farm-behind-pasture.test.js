'use strict';
// No tractor goes behind the pasture, where there is 2.5 m from its fence to the ditch (BUG-672); the stones picked before there were heaps lie outside
// the farm, not on the ditch's line (BUG-693); a tool on the hitch goes to its own place before the tractor goes to its bay.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/manoeuvre.js', 'js/farmshunt.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'];
const make = () => { const ctx = createGameContext(FILES, { parkingSlotsFor: () => [], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false, currentPathKey: '', keloNextFrame: async () => {}, findPath: (a, b) => [{ x: b.x, z: b.z }] });
  runInCtx(ctx, `state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0], y: 0 }; Object.assign(state.farm.land, { cleared: 1, graded: 1, drained: 1, fenced: 1 }); state.farm.mixed = { laidOut: true, pasture: { fenced: 1 } };`); return ctx; };
const ask = (ctx, s) => JSON.parse(runInCtx(ctx, `JSON.stringify(${s})`));

describe('the orchard for whoever plans a way', () => {
  // BUG-792: an alley begins and ends on the headland outside the orchard, and the sprayer at work in it had the whole orchard for a wall across it
  it('a wall for every way past it; none for the one who works down its alley, to the end of that alley only', () => {
    const r = ask(make(), `(() => { const Q = farm2RectWorld(FARM2_LAYOUT.orchard), z = (Q.z0 + Q.z1) / 2, a = { x: Q.x0 - 6, z }, b = { x: Q.x1 + 6, z }, has = to => farmPenGrounds(a, to).some(q => Math.abs(q.x0 - Q.x0) < 0.01 && Math.abs(q.z0 - Q.z0) < 0.01), out = [];
      farmImplState.strip = null; state.riding = 't'; out.push(has(b)); farmImplState.strip = { end: b, vehicle: 't' }; out.push(has(b), has({ x: b.x + 30, z })); const n = farmPenGrounds(a, b).length; state.riding = 'other'; out.push(has(b), farmPenGrounds(a, b).length - n); farmImplState.strip = null; return out; })()`);
    assert.deepEqual(r, [true, false, true, true, 1]);
  });
});
describe('behind the pasture', () => {
  it('shut to every tractor and tool, open to what fits with a hand to either side', () => {
    const r = ask(make(), '[1.99, 1.6, 2.23, 5.3, 0.52].map(h => farmPastureBack(h))');
    assert.deepEqual(r.map(Boolean), [true, true, true, true, false]);
    const P = ask(make(), 'farm2RectWorld(FARM2_LAYOUT.pasture)'), b = r[0];
    assert.ok(Math.abs(b.z + b.hd - P.z0) < 1e-6 && b.z - b.hd <= -356 + 1e-6, 'from the fence to the north line');
    assert.ok(b.x - b.hw >= P.x0 - 1e-6 && b.x + b.hw <= P.x1 + 1e-6, 'not the field road beside it');
  });
  it('open while there is no pasture or no ditch', () => {
    const ctx = make(); assert.equal(ask(ctx, '(() => { state.farm.land.drained = 0; return farmPastureBack(2); })()'), null);
    assert.equal(ask(ctx, '(() => { state.farm.land.drained = 1; state.farm.mixed.pasture.fenced = 0; return farmPastureBack(2); })()'), null);
  });
});
it('the old piles of stones lie outside the fence and clear of the ditch\'s line', () => {
  const r = ask(make(), '[0, 1, 2, 3, 4, 5].map(farmOldPile)'); assert.equal(r.length, 6);
  for (const p of r) assert.ok(p.z + 1.4 + 0.8 < -356 - 1, JSON.stringify(p));   // (1.4 u about the middle, the widest stone 0.8)
});
it('home with a tool on: the tool first, then the bay alone; without one straight to the bay', async () => {
  for (const [tool, want, rot, home] of [[true, ['unhitch', 'bay'], 0, false], [false, ['bay'], 0, false], [true, ['unhitch', 'drive'], null, true], [true, ['drive'], null, false]]) {   // (the small tractor's bay asks for no heading)
    const ctx = make(); runInCtx(ctx, `var returningVehicleHome = ${home}, did = [], on = ${tool}; farmToolOn = () => on; farmUnhitch = async () => { did.push('unhitch'); on = false; }; farmBayIn = async () => { did.push('bay'); return true; }; farmDrive = async () => { did.push('drive'); return true; };
      state.riding = 'c'; state.botPos = { x: 400, z: -100 }; state.targetPos = { x: 400, z: -100 };`);
    await runInCtx(ctx, `farmYardLeg({ id: 'c', kind: 'farmcompact', fuel: 5 }, { x: 339, z: -162 }, ${rot})`); assert.deepEqual(ask(ctx, 'did'), want);
  }
});
it('the big tractors put the tool back first only where a way there with it on is found; else into the bay with it, never without a way (BUG-712)', async () => {
  for (const [kind, way, want] of [['farmtractor', false, ['asked', 'drive']], ['farmtractor', true, ['asked', 'unhitch', 'drive']], ['farmbigtractor', false, ['asked', 'drive']], ['farmcompact', false, ['unhitch', 'drive']]]) {
    const ctx = make(); runInCtx(ctx, `var returningVehicleHome = true, did = [], on = true; farmToolOn = () => on; farmUnhitch = async () => { did.push('unhitch'); on = false; }; farmDrive = async () => { did.push('drive'); return true; }; farmToolHomeWay = async () => { did.push('asked'); return ${way}; };
      state.riding = 'c'; state.botPos = { x: 400, z: -100 }; state.targetPos = { x: 400, z: -100 };`);
    await runInCtx(ctx, `farmYardLeg({ id: 'c', kind: '${kind}', fuel: 5 }, { x: 339, z: -162 }, null)`); assert.deepEqual(ask(ctx, 'did'), want, kind + ' ' + way);
  }
  // the question itself: the planner's own answer, to a spot before the tool's place; close to it no question
  const ctx = make(); runInCtx(ctx, `var asks = [], drvRiding = () => ({ turnR: 6 }); farmCouplingPoint = () => ({ x: 367, z: -131 }); farmImplFacing = () => 0; farmAhead = () => [{ x: 367, z: -122 }, { x: 371, z: -122 }]; farmToolRoute = async (me, to, near) => { asks.push([to.x, to.z, near]); return false; };
    state.farm.hitch = { vid: 'c', impl: 'baler' }; state.botPos = { x: 341, z: -22 };`);
  assert.equal(await runInCtx(ctx, `farmToolHomeWay({ id: 'c' })`), false); assert.deepEqual(ask(ctx, 'asks'), [[367, -122, 2]]);
  assert.equal(await runInCtx(ctx, `state.botPos = { x: 366, z: -128 }; farmToolHomeWay({ id: 'c' })`), true); assert.equal(ask(ctx, 'asks').length, 1);
});
