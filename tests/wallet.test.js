'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

describe('wallet: Homeworld earnings migration & persistence into LA', () => {
  it('declares state.wallet in agent.js and migrates farm, shop, and quarry earnings', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    assert.ok(runInCtx(ctx, `Object.prototype.hasOwnProperty.call(state, 'wallet')`), 'state.wallet must exist on initial state for reload persistence');

    runInCtx(ctx, `
      function perfEvery() {}
      state.farm = { earnings: 120.5 };
      state.shop.earnings = 85.25;
      state.quarry = { earnings: 44.25 };
      state.wallet = { v: 2, balance: 0, ledger: [], seen: {}, migrated: 0 };
    `);
    loadScript(ctx, 'js/lawallet.js');

    const bal = runInCtx(ctx, `walletBalance()`);
    assert.equal(bal, 250);
    assert.equal(runInCtx(ctx, `walletCanAfford(18)`), true);
  });

  it('backfills uncredited shop and quarry earnings for existing v1 saves', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `
      function perfEvery() {}
      state.farm = { earnings: 0 };
      state.shop.earnings = 150;
      state.quarry = { earnings: 60 };
      state.wallet = { v: 1, balance: 0, ledger: [], seen: { farm: 0, shop: 150, quarry: 60 }, migrated: 1700000000000 };
    `);
    loadScript(ctx, 'js/lawallet.js');

    const bal = runInCtx(ctx, `walletBalance()`);
    assert.equal(bal, 210);
    assert.equal(runInCtx(ctx, `state.wallet.v`), 2);
    // Re-reading does not double-count
    assert.equal(runInCtx(ctx, `walletBalance()`), 210);
  });
});
