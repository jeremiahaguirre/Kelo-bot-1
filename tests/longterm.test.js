const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/longterm-data.js');

test('longterm: multi-year progression, mega-projects, capsules, field guide & save backup', async (t) => {
  const api = globalThis.keloLongTermApi;
  assert.ok(api, 'keloLongTermApi should be exposed');

  await t.test('mega-projects advance stages, deduct wallet, and level townEra', () => {
    const lt = api.defaultLongTerm();
    const st = { wallet: 1500 };
    for (let i = 0; i < 4; i++) {
      assert.equal(api.contributeMegaProject(lt, 'lighthouse', st).ok, true);
      assert.equal(api.contributeMegaProject(lt, 'foothill_bridge', st).ok, true);
    }
    assert.ok(lt.megaCompleted.includes('lighthouse'));
    assert.ok(lt.megaCompleted.includes('foothill_bridge'));
    assert.equal(lt.townEra, 3);
  });

  await t.test('computePersonality & doActingGig advance LA career and films', () => {
    const lt = api.defaultLongTerm();
    const st = { wallet: 0 };
    for (let i = 0; i < 5; i++) api.doActingGig(lt, st);
    const p = api.computePersonality({ workshopDone: 0, cropsHarvested: 0 }, lt);
    assert.equal(p.archetype, 'Actor');
    assert.equal(api.laCareerFor(lt.laGigs).title, 'Indie Feature Lead');
    assert.ok(lt.laFilms.length >= 2);
    assert.ok(st.wallet > 250);
  });

  await t.test('masterworks, deep veins, soil rotation, surf, arcade, tricks, nicknames & capsules work cleanly', () => {
    const lt = api.defaultLongTerm();
    const st = { wallet: 100 };
    assert.equal(api.rollMasterwork(lt, st, 0.05).isMasterwork, true);
    assert.equal(api.digDeepVein(lt, st, 0.5).ok, true);
    assert.equal(api.rotateCrops(lt), 2);
    assert.equal(api.practiceSurfTrick(lt), 1);
    assert.equal(api.playArcadeRun(lt, 0.9).isBest, true);
    assert.equal(api.teachCompanionTrick(lt, 'High Five'), true);
    assert.equal(api.addNickname(lt, 'Cap'), true);
    assert.ok(api.forageWeatherEvent(lt, st, false, '2026-05-01'));
    assert.equal(api.forageWeatherEvent(lt, st, false, '2026-05-01'), null);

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

  await t.test('runAutonomousLegacyStep advances Kelo-1 life & island snapshot summarizes cleanly', () => {
    const lt = api.defaultLongTerm();
    const st = { wallet: 1000, workshopDone: 4 };
    const msg1 = api.runAutonomousLegacyStep(lt, st, 'Spring', false, '2026-06-01', 0.1);
    assert.ok(msg1 && lt.laLoftUnlocked);
    const snap = api.exportIslandSnapshot(lt, st);
    const sum = api.summarizeIslandSnapshot(snap);
    assert.ok(sum && sum.includes('Era 1'));
  });
});

test('longterm: a copy loaded before a sighting keeps the sighting when it is saved', () => {
  const api = globalThis.keloLongTermApi;
  const store = new Map();
  const storage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const stale = api.loadLongTerm(storage);           // the panel's copy, loaded at page load
  api.recordFieldSighting(stale, 'robin');           // something it saw itself
  const live = api.loadLongTerm(storage);            // wildlife writes straight to storage
  api.recordFieldSighting(live, 'mule_deer');
  api.recordFieldSighting(live, 'mule_deer');
  api.saveLongTerm(live, storage);
  api.mergeFieldGuide(stale, api.loadLongTerm(storage)); // what the panel's persist() now does
  api.saveLongTerm(stale, storage);
  const after = api.loadLongTerm(storage);
  assert.equal(after.fieldGuide.mule_deer.count, 2);
  assert.equal(after.fieldGuide.robin.count, 1);
});
