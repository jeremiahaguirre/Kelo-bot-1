const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/polish.js');

test('polish: milestone, bond, streak freeze, daily surprise, feed & scrapbook', async (t) => {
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

  await t.test('applyDailyVisit earns Streak Freezes every 3 days and protects missed day', () => {
    const day1 = Date.UTC(2026, 5, 1, 14, 0, 0);
    const day2 = Date.UTC(2026, 5, 2, 15, 0, 0);
    const day3 = Date.UTC(2026, 5, 3, 15, 0, 0);
    const day5 = Date.UTC(2026, 5, 5, 10, 0, 0);
    const day9 = Date.UTC(2026, 5, 9, 10, 0, 0);
    const bond = api.loadBond(null, day1);

    api.applyDailyVisit(bond, day1);
    api.applyDailyVisit(bond, day2);
    api.applyDailyVisit(bond, day3);
    assert.equal(bond.streak, 3);
    assert.equal(bond.freezes, 1);

    const saved = api.applyDailyVisit(bond, day5);
    assert.equal(saved.freezeUsed, true);
    assert.equal(bond.streak, 4);
    assert.equal(bond.freezes, 0);

    const reset = api.applyDailyVisit(bond, day9);
    assert.equal(reset.freezeUsed, false);
    assert.equal(bond.streak, 1);
  });

  await t.test('claimDailySurprise, likeFeedPost & evaluateDailyWishes grant variable rewards once', () => {
    const day1 = Date.UTC(2026, 5, 1, 14, 0, 0);
    const bond = api.loadBond(null, day1);
    const st = { wallet: 100 };
    api.applyDailyVisit(bond, day1);

    const gift = api.claimDailySurprise(bond, st, 0.0, day1);
    assert.equal(gift.kind, 'cash');
    assert.equal(st.wallet, 130);
    assert.equal(api.claimDailySurprise(bond, st, 0.0, day1), null);

    api.addFeedPost(bond, 'f1', 'Watched the sunrise', '🌅', day1);
    assert.equal(api.likeFeedPost(bond, 'f1'), true);
    assert.equal(api.likeFeedPost(bond, 'f1'), false);

    bond.dailyWaved = true;
    bond.dailyEarned = 60;
    const res1 = api.evaluateDailyWishes(bond);
    assert.equal(res1.completed.length, 3);
    assert.equal(bond.surpriseReady, true);
    assert.equal(api.bondLevelForXp(bond.bondXp), 2);
  });

  await t.test('unbounded scaling milestones & bond titles keep growing over years', () => {
    const unlocked = new Set();
    const st = { wallet: 120000, workshopDone: 300, cropsHarvested: 600, skills: { a: {}, b: {}, c: {}, d: {} } };
    const bond = { streak: 400 };
    const newly = api.evaluateMilestones(st, null, unlocked, bond);
    assert.ok(newly.some(m => m.id === 'dyn_wallet_100000'));
    assert.ok(newly.some(m => m.id === 'dyn_craft_250'));
    assert.ok(newly.some(m => m.id === 'dyn_streak_365'));
    assert.equal(api.bondTitleForLevel(50), 'Legend of Kelowna');
  });
});
