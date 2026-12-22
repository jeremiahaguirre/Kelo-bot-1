'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// BUG-10: a farm or quarry listing stays up and pays only while the whole lot is there, reserves left alone
for (const [name, enough, short, data] of [
  ['grain', 'F.bins.wheat={t:2}', 'F.bins.wheat={t:1.9}', { kind: 'farmgoods', farm: { bulk: true, crop: 'wheat', t: 2 } }],
  ['eggs', 'farm2StoreAdd("eggs",12)', 'farm2StoreAdd("eggs",11)', { kind: 'farmgoods', farm: { produce: 'eggs', units: 12 } }],
  ['flour', 'F.flour=20', 'F.flour=19', { kind: 'farmgoods', farm: { flour: true, kg: 20 } }],
  ['stone over the 200 t kept back', 'Q.stock.gravel=220', 'Q.stock.gravel=219', { kind: 'quarry', quarry: { material: 'gravel', t: 20 } }]
]) {
  test(`${name}: sold in full, or taken down unpaid`, async () => {
    const { run } = loadBundle();
    const go = setup => run(`(() => {
      showToast = savePersistentBrainState = renderAllUI = farmLog = () => {}; doWhenFree = () => {};
      state.farm = farmDefaultState(); state.quarry = null; farm2GrainReserveT = () => 0;
      const F = farmState(), Q = quarryState(), shop = ensureShop();
      shop.sold = []; F.earnings = 0; Q.earnings = 0;
      ${setup};
      shop.listings = [{ id: 'one', name: 'Lot', price: 30, ...${JSON.stringify(data)} }];
      pruneShop();
      const kept = shop.listings.length;
      if (!kept) shop.listings = [{ id: 'one', name: 'Lot', price: 30, ...${JSON.stringify(data)} }];
      markListingSold('one');
      return JSON.stringify([kept, shop.sold.length, F.earnings + Q.earnings, shop.listings.length]);
    })()`);
    assert.deepEqual(JSON.parse(await go(enough)), [1, 1, 30, 0]);
    assert.deepEqual(JSON.parse(await go(short)), [0, 0, 0, 0]);
  });
}
