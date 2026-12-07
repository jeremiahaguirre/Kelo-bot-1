const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/polish.js');
require('../js/longterm-data.js');

test('longterm: ideas & plans, capsules, field guide & save backup', async (t) => {
  const api = globalThis.keloLongTermApi;
  assert.ok(api, 'keloLongTermApi should be exposed');

  await t.test('the timer-driven money/progress stubs are gone from the API', () => {
    for (const k of ['contributeMegaProject', 'rollMasterwork', 'digDeepVein', 'rotateCrops', 'doActingGig',
      'practiceSurfTrick', 'playArcadeRun', 'tryNightMarket', 'teachCompanionTrick', 'forageWeatherEvent']) {
      assert.equal(api[k], undefined, `${k} should not exist`);
    }
  });

  await t.test('computePersonality reads what he really did (state.la.roles, life.builds, farm harvests)', () => {
    const lt = api.defaultLongTerm();
    assert.equal(api.computePersonality({ la: { roles: [{ id: 'a' }, { id: 'b' }] } }, lt).archetype, 'Actor');
    assert.equal(api.computePersonality({ life: { builds: 9 } }, lt).archetype, 'Builder');
    assert.equal(api.computePersonality({ farm: { harvests: [{}, {}, {}], mixed: { harvests: [{}] } } }, lt).archetype, 'Farmer');
    // the old fields nothing writes count for nothing
    assert.equal(api.computePersonality({ workshopDone: 50, cropsHarvested: 50 }, lt).scores.Builder, 0);
  });

  await t.test('nicknames & capsules work cleanly', () => {
    const lt = api.defaultLongTerm();
    assert.equal(api.addNickname(lt, 'Cap'), true);
    const t0 = Date.UTC(2026, 0, 1);
    const cap = api.sealTimeCapsule(lt, 'Happy New Year Kelo!', 30, t0);
    assert.ok(cap);
    assert.equal(api.checkDueTimeCapsules(lt, t0 + 10 * 86400000).length, 0);
    assert.equal(api.checkDueTimeCapsules(lt, t0 + 31 * 86400000).length, 1);
  });

  await t.test('named landmarks, research blueprints, field guide & save export/import', () => {
    const store = new Map();
    const fakeStorage = {
      get length() { return store.size; },
      key: (i) => Array.from(store.keys())[i] || null,
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v))
    };

    const lt = api.defaultLongTerm();
    const lm = api.addNamedLandmark(lt, 'Kelo Lookout', 12, -18, false);
    assert.equal(lm.name, 'Kelo Lookout');
    assert.equal(api.discoverResearch(lt, 'Solar Windmill'), 'Solar Windmill MK-1');
    assert.equal(api.recordFieldSighting(lt, 'aurora').isNew, true);
    api.saveLongTerm(lt, fakeStorage);

    const dump = api.exportAllSaveData(fakeStorage);
    const store2 = new Map();
    const fakeStorage2 = {
      getItem: (k) => (store2.has(k) ? store2.get(k) : null),
      setItem: (k, v) => store2.set(k, String(v))
    };
    assert.equal(api.importAllSaveData(dump, fakeStorage2), 1);
    const restored = api.loadLongTerm(fakeStorage2);
    assert.equal(restored.landmarks[0].name, 'Kelo Lookout');
    assert.equal(restored.fieldGuide.aurora.count, 1);
  });

  await t.test('loadLongTerm hands every caller the same copy, so a save never writes back stale data', () => {
    const store = new Map();
    const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
    const panelCopy = api.loadLongTerm(storage);
    // the arcade's finishGame loads, sets its record and saves
    const arcadeCopy = api.loadLongTerm(storage);
    arcadeCopy.arcadeBest = 900;
    api.saveLongTerm(arcadeCopy, storage);
    // the panel's next persist() must not put the old record back
    api.saveLongTerm(panelCopy, storage);
    assert.equal(JSON.parse(store.get(api.LT_KEY)).arcadeBest, 900);
  });

  await t.test('runAutonomousLegacyStep only voices ideas: no money, stats, purchases or progress', () => {
    const wallet = { v: 2, balance: 2000, ledger: [] };
    const st = { wallet, health: 50, fullness: 50, unlockedFeatures: {} };
    const lt = api.defaultLongTerm();
    const before = JSON.stringify({ ...lt, savedBlueprints: [], researchUnlocked: [] });
    for (let i = 0; i < 60; i++) {
      const note = api.runAutonomousLegacyStep(lt, st, ['Spring', 'Summer', 'Autumn', 'Winter'][i % 4], false, '2026-06-01', (i * 0.137) % 1);
      assert.ok(note && note.length > 5);
      assert.doesNotMatch(note, /\+\$|Unlocked|Finished building|Upgraded|Shipped|LA |Los Angeles|Loft/);
    }
    assert.equal(st.wallet, wallet);
    assert.equal(wallet.balance, 2000);
    assert.equal(wallet.ledger.length, 0);
    assert.equal(st.health, 50);
    assert.equal(st.fullness, 50);
    assert.equal(lt.laLoftUnlocked, false);
    assert.deepEqual(lt.megaCompleted, []);
    assert.deepEqual(lt.megaProgress, {});
    assert.deepEqual(lt.festivalsAttended, []);
    assert.equal(JSON.stringify({ ...lt, savedBlueprints: [], researchUnlocked: [] }), before);
    const snap = api.exportIslandSnapshot(lt, st);
    const sum = api.summarizeIslandSnapshot(snap);
    assert.ok(sum && sum.includes('Era 1'));
  });
});
