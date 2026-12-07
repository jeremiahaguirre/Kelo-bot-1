const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/polish.js');

test('polish: milestone, bond, streak freeze, daily surprise, feed & scrapbook', async (t) => {
  const api = globalThis.keloPolishApi;
  assert.ok(api, 'keloPolishApi should be exposed');

  await t.test('evaluates Homeworld and LA milestones without duplicating unlocks', () => {
    const unlocked = new Set();
    // the fields the game really keeps: farm harvest logs / life.harvests, life.builds / inventedCreations,
    // state.la.trips and state.la.roles (the old cropsHarvested/workshopDone fields were never written)
    assert.deepEqual(api.evaluateMilestones({ cropsHarvested: 5, workshopDone: 5, wallet: 0 }, { inLA: false }, new Set()), []);

    const first = api.evaluateMilestones({ farm: { harvests: [{ crop: 'wheat' }] }, wallet: 500, vehicles: [{ id: 'v1' }] }, { inLA: false }, unlocked);
    assert.deepEqual(first.map(m => m.id), ['first_harvest', 'first_vehicle', 'wallet_500']);

    // being in LA is not a role: Hollywood Debut waits for a real one
    const second = api.evaluateMilestones({ life: { harvests: 2, builds: 1 }, wallet: 600, vehicles: [{ id: 'v1' }], la: { trips: 1, roles: [] } }, { inLA: true }, unlocked);
    assert.deepEqual(second.map(m => m.id), ['first_craft', 'la_arrival']);

    const third = api.evaluateMilestones({ life: { harvests: 3, builds: 2 }, wallet: 900, la: { trips: 2, roles: [{ id: 'diner' }] } }, { inLA: false }, unlocked);
    assert.deepEqual(third.map(m => m.id), ['la_studio']);
    assert.deepEqual(api.evaluateMilestones({ life: { harvests: 3, builds: 2 }, wallet: 900, la: { trips: 2, roles: [{ id: 'diner' }] } }, { inLA: false }, unlocked), []);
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
    const st = { wallet: 120000, life: { builds: 300, harvests: 600 }, skills: { a: {}, b: {}, c: {}, d: {} } };
    const bond = { streak: 400 };
    const newly = api.evaluateMilestones(st, null, unlocked, bond);
    assert.ok(newly.some(m => m.id === 'dyn_wallet_100000'));
    assert.ok(newly.some(m => m.id === 'dyn_craft_250'));
    assert.ok(newly.some(m => m.id === 'dyn_streak_365'));
    assert.ok(newly.some(m => m.id === 'dyn_harvest_500'));
    assert.equal(api.bondTitleForLevel(50), 'Legend of Kelowna');
  });
});

test('polish: wallet milestones read the wallet object; the live tally is shared and cached', () => {
  const api = globalThis.keloPolishApi;
  const newly = api.evaluateMilestones({ wallet: { v: 2, balance: 1200, ledger: [] } }, null, new Set(), { streak: 1 });
  assert.ok(newly.some(m => m.id === 'wallet_500'));
  assert.ok(newly.some(m => m.id === 'dyn_wallet_1000'));
  const fresh = api.keloLifeTally({ life: { harvests: 3 } });
  assert.equal(fresh.harvests, 3);
  assert.notEqual(api.keloLifeTally({ life: { harvests: 3 } }), fresh);
});
