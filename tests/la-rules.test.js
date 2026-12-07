'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

// LA traffic obeys the crossing signals (js/latraffic.js reads W.signalNsGo from js/lacity.js laBuildSignals)
describe('LA traffic: red lights', () => {
  const setup = () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `
      var LA_ROAD_HALF = 11.6, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [];
      var indoorTrip = { pos: null };
    `);
    loadScript(ctx, 'js/latraffic.js');
    // one crossing at the origin; a car 12 units south of it heading north (-z), one heading east
    runInCtx(ctx, `
      var mk = (x, z) => ({ m: { position: { x, y: 0, z } }, len: 6.1, v: 0 });
      var carN = mk(0, 18), carE = mk(-18, 0);
      var W = { traffic: { cars: [carN, carE], crossings: [{ x: 0, z: 0 }] }, crowd: { people: [] } };
    `);
    return ctx;
  };
  it('a car waits at red and goes on green, by its direction of travel', () => {
    const ctx = setup();
    runInCtx(ctx, `W.signalNsGo = false;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), 'light');
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carE, carE.m.position, { x: 1, z: 0 })`), null);
    runInCtx(ctx, `W.signalNsGo = true;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), null);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carE, carE.m.position, { x: 1, z: 0 })`), 'light');
  });
  it('a car too close to stop when the light changes goes on through (amber)', () => {
    const ctx = setup();
    // 1 unit short of the line at 9 units/s needs about 1.27 to stop
    runInCtx(ctx, `W.signalNsGo = false; carN.m.position.z = 11.6 + 0.5 + 3.05 + 1.0; carN.v = 9;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), null);
    runInCtx(ctx, `carN.v = 2;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), 'light');
  });
  it('a car already inside the crossing clears it when the light changes', () => {
    const ctx = setup();
    runInCtx(ctx, `W.signalNsGo = false; carN.m.position.z = 2;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), null);
  });
  it('still stops for a person in the lane, whatever the light', () => {
    const ctx = setup();
    runInCtx(ctx, `W.signalNsGo = true; indoorTrip.pos = { x: 12000, y: 0, z: 13 };`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), 'person');
  });
});

describe('wallet: v1 backfill never pays twice', () => {
  it('a full ledger (oldest credits dropped) backfills nothing', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `
      function perfEvery() {}
      state.farm = { earnings: 0 };
      state.shop.earnings = 120;
      state.quarry = { earnings: 0 };
      // 120 shop sales were credited one by one since the v1 migration; only the newest 80 are still listed
      const ledger = []; for (let i = 0; i < 80; i++) ledger.push({ at: 1700000000000 + i, amount: 1, source: 'shop', note: 'workshop builds sold' });
      state.wallet = { v: 1, balance: 120, ledger, seen: { farm: 0, shop: 120, quarry: 0 }, migrated: 1690000000000 };
    `);
    loadScript(ctx, 'js/lawallet.js');
    assert.equal(runInCtx(ctx, `walletBalance()`), 120);
    assert.equal(runInCtx(ctx, `state.wallet.v`), 2);
  });
  it('spending what he has not got is refused and leaves no ledger entry', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `function perfEvery() {} state.farm = { earnings: 3 }; state.wallet = { v: 2, balance: 0, ledger: [], seen: {}, migrated: 0 };`);
    loadScript(ctx, 'js/lawallet.js');
    assert.equal(runInCtx(ctx, `walletCanAfford(5)`), false);
    assert.equal(runInCtx(ctx, `walletSpend(5, 'Ride on the wheel (pier)', 'la-fun')`), false);
    assert.equal(runInCtx(ctx, `state.wallet.ledger.filter(e => e.amount < 0).length`), 0);
    assert.equal(runInCtx(ctx, `walletBalance()`), 3);
  });
});
