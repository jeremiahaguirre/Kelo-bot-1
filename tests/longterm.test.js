const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/longterm-data.js');

test('longterm: multi-year progression, mega-projects, capsules, field guide & save backup', async (t) => {
  const api = globalThis.keloLongTermApi;
  assert.ok(api, 'keloLongTermApi should be exposed');

  await t.test('mega-projects advance stages, deduct wallet, and level townEra', () => {
    const lt = api.defaultLongTerm();
    const st = { wallet: 500 };
    for (let i = 0; i < 4; i++) {
      const res = api.contributeMegaProject(lt, 'lighthouse', st);
      assert.equal(res.ok, true);
    }
    assert.ok(lt.megaCompleted.includes('lighthouse'));
    assert.equal(lt.townEra, 2);
    assert.equal(st.wallet, 100);
  });

  await t.test('computePersonality & laCareerFor reflect Kelo-1 life choices', () => {
    const lt = api.defaultLongTerm();
    lt.laGigs = 5;
    lt.laFilms = ['Sunset Walk'];
    const p = api.computePersonality({ workshopDone: 0, cropsHarvested: 0 }, lt);
    assert.equal(p.archetype, 'Actor');
    assert.equal(api.laCareerFor(lt.laGigs).title, 'Indie Feature Lead');
  });

  await t.test('time capsules seal and open only when due', () => {
    const lt = api.defaultLongTerm();
    const t0 = Date.UTC(2026, 0, 1);
    const cap = api.sealTimeCapsule(lt, 'Happy New Year Kelo!', 30, t0);
    assert.ok(cap);
    assert.equal(api.checkDueTimeCapsules(lt, t0 + 10 * 86400000).length, 0);
    const due = api.checkDueTimeCapsules(lt, t0 + 31 * 86400000);
    assert.equal(due.length, 1);
    assert.equal(due[0].note, 'Happy New Year Kelo!');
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
    const s1 = api.recordFieldSighting(lt, 'aurora');
    assert.equal(s1.isNew, true);
    api.saveLongTerm(lt, fakeStorage);

    const dump = api.exportAllSaveData(fakeStorage);
    const store2 = new Map();
    const fakeStorage2 = {
      getItem: (k) => (store2.has(k) ? store2.get(k) : null),
      setItem: (k, v) => store2.set(k, String(v))
    };
    const imported = api.importAllSaveData(dump, fakeStorage2);
    assert.equal(imported, 1);
    const restored = api.loadLongTerm(fakeStorage2);
    assert.equal(restored.landmarks[0].name, 'Kelo Lookout');
    assert.equal(restored.fieldGuide.aurora.count, 1);
  });
});
