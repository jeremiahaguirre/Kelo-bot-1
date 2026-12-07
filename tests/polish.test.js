const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/polish.js');

test('polish: milestone evaluation and persistence', async (t) => {
  const api = globalThis.keloPolishApi;
  assert.ok(api, 'keloPolishApi should be exposed');

  await t.test('evaluates Homeworld and LA milestones without duplicating unlocks', () => {
    const unlocked = new Set();
    const first = api.evaluateMilestones({ cropsHarvested: 1, wallet: 500, vehicles: [{ id: 'v1' }] }, { inLA: false }, unlocked);
    assert.deepEqual(first.map(m => m.id), ['first_harvest', 'first_vehicle', 'wallet_500']);

    const second = api.evaluateMilestones({ cropsHarvested: 2, workshopDone: 1, wallet: 600, vehicles: [{ id: 'v1' }] }, { inLA: true, target: 'studio' }, unlocked);
    assert.deepEqual(second.map(m => m.id), ['first_craft', 'la_arrival', 'la_studio']);

    const third = api.evaluateMilestones({ cropsHarvested: 3, workshopDone: 2, wallet: 900 }, { inLA: true, target: 'studio' }, unlocked);
    assert.deepEqual(third, []);
  });

  await t.test('saveUnlocked and loadUnlocked round-trip cleanly via storage', () => {
    const store = new Map();
    const fakeStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v))
    };
    const set = new Set(['first_harvest', 'la_arrival']);
    api.saveUnlocked(set, fakeStorage);
    const loaded = api.loadUnlocked(fakeStorage);
    assert.deepEqual([...loaded], ['first_harvest', 'la_arrival']);
  });
});
