const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/polish.js');

test('polish: milestone, bond, streak, daily wishes & memory scrapbook', async (t) => {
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

  await t.test('applyDailyVisit increments consecutive streak and resets after gap', () => {
    const day1 = Date.UTC(2026, 5, 1, 14, 0, 0);
    const day2 = Date.UTC(2026, 5, 2, 15, 0, 0);
    const day5 = Date.UTC(2026, 5, 5, 10, 0, 0);
    const bond = api.loadBond(null, day1);
    const r1 = api.applyDailyVisit(bond, day1);
    assert.equal(r1.newDay, true);
    assert.equal(bond.streak, 1);
    assert.equal(bond.bondXp, 15);

    const r2 = api.applyDailyVisit(bond, day2);
    assert.equal(r2.newDay, true);
    assert.equal(bond.streak, 2);
    assert.equal(bond.bondXp, 30);

    const r5 = api.applyDailyVisit(bond, day5);
    assert.equal(r5.newDay, true);
    assert.equal(bond.streak, 1);
  });

  await t.test('evaluateDailyWishes awards bond XP once per day and addMemory deduplicates', () => {
    const day1 = Date.UTC(2026, 5, 1, 14, 0, 0);
    const bond = api.loadBond(null, day1);
    api.applyDailyVisit(bond, day1);
    bond.dailyWaved = true;
    bond.dailyEarned = 60;
    const res1 = api.evaluateDailyWishes(bond);
    assert.equal(res1.completed.length, 3);
    assert.equal(api.bondLevelForXp(bond.bondXp), 2); // 15 + 10 + 15 + 20 = 60 XP -> Lv.2

    const res2 = api.evaluateDailyWishes(bond);
    assert.equal(res2.completed.length, 0);

    assert.equal(api.addMemory(bond, 'm1', 'First Sunrise', 'Watched the lake', '🌅', day1), true);
    assert.equal(api.addMemory(bond, 'm1', 'First Sunrise', 'Watched the lake', '🌅', day1), false);
    assert.equal(bond.memories.length, 1);
  });
});
