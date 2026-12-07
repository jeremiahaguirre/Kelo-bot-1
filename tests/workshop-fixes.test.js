'use strict';

// Fixes from the Workshop audit (branch fix/std-workshop)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

function setup(extra = []) {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/shopkeeping.js', 'js/machines.js',
    'js/shopmaker.js', 'js/printer.js', 'js/coderequests.js', 'js/workshoplist.js', 'js/storehouse.js', ...extra
  ]);
  runInCtx(ctx, `
    function savePersistentBrainState() {}
    function renderAllUI() {}
    function showToast() {}
  `);
  return ctx;
}

describe('H7: the Workshop Run and Queue buttons make a named item', () => {
  it('a job asked for by kind only gets the shop\'s product name', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `makerJobNamed('weldstudio', { make: 'steel bracket' }).product`), 'A welded steel bracket');
    assert.equal(runInCtx(ctx, `makerJobNamed('batchplant', { make: 'concrete paver' }).product`), 'A cast concrete paver');
    // a job that already has its product keeps it
    assert.equal(runInCtx(ctx, `makerJobNamed('weldstudio', { make: 'bench', product: 'A welded steel bench' }).product`), 'A welded steel bench');
  });

  it('makerShopRun hands the outside shops a named job (the button passes { make } only)', () => {
    const ctx = setup();
    runInCtx(ctx, `var __seen = []; MAKER_OUTSIDE_SHOPS.weldstudio.run = job => { __seen.push(job.product); return true; };
      MAKER_OUTSIDE_SHOPS.batchplant.run = job => { __seen.push(job.product); return true; };
      makerShopRun('weldstudio', { make: 'steel bracket' }, 'test'); makerShopRun('batchplant', { make: 'concrete paver' }, 'test');`);
    assert.deepEqual(Array.from(runInCtx(ctx, '__seen')), ['A welded steel bracket', 'A cast concrete paver']);
  });

  it('a made thing without a name is never added', () => {
    const ctx = setup();
    const state = getState(ctx);
    const before = state.belongings.length;
    assert.equal(runInCtx(ctx, `addMadeThing(undefined, 'Welding Studio')`), null);
    assert.equal(state.belongings.length, before);
    assert.ok(!state.unstoredItems.includes(undefined));
  });

  it('a nameless copy from an older save cannot break the Storehouse shelves', () => {
    const ctx = setup();
    const state = getState(ctx);
    state.belongings = [{ name: 'A pair of safety glasses', category: 'thing' }, { name: undefined, category: 'made' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: 'A pair of safety glasses', slot: 0, out: false }, { id: 'sc2', name: undefined, slot: 1, out: false }];
    const names = Array.from(runInCtx(ctx, 'storedItems().map(i => i.name)'));
    assert.deepEqual(names, ['A pair of safety glasses']);
  });
});
