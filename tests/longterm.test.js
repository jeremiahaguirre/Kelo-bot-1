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
    const before = JSON.stringify({ ...lt, savedBlueprints: [], researchUnlocked: [], researchCount: 0 });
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
    assert.equal(JSON.stringify({ ...lt, savedBlueprints: [], researchUnlocked: [], researchCount: 0 }), before);
    const snap = api.exportIslandSnapshot(lt, st);
    const sum = api.summarizeIslandSnapshot(snap);
    assert.ok(sum && sum.includes('Era 1'));
  });
  await t.test('import replaces the shared copies in place (panel and next-gen), so no later save writes the old data back', () => {
    require('../js/nextgen-data.js');
    const ngApi = globalThis.keloNextGenApi;
    const store = new Map();
    const storage = {
      get length() { return store.size; },
      key: (i) => Array.from(store.keys())[i] || null,
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v))
    };
    const panelLt = api.loadLongTerm(storage);
    const panelNg = ngApi.loadNextGen(storage);
    const dump = { app: 'kelo-1-world', keys: {
      [api.LT_KEY]: JSON.stringify({ ...api.defaultLongTerm(), arcadeBest: 777 }),
      [ngApi.NG_KEY]: JSON.stringify({ ...ngApi.defaultNextGen(), lang: 'fr' })
    } };
    assert.equal(api.importAllSaveData(dump, storage), 2);
    assert.equal(panelLt.arcadeBest, 777);
    assert.equal(panelNg.lang, 'fr');
    api.saveLongTerm(panelLt, storage);
    ngApi.saveNextGen(panelNg, storage);
    assert.equal(JSON.parse(store.get(api.LT_KEY)).arcadeBest, 777);
    assert.equal(JSON.parse(store.get(ngApi.NG_KEY)).lang, 'fr');
  });

  await t.test('old saves lose the progress the removed stubs invented, once; player data stays', () => {
    const store = new Map();
    const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
    store.set(api.LT_KEY, JSON.stringify({ megaCompleted: ['lighthouse'], megaProgress: { observatory: 2 }, townEra: 3, masterworks: 4,
      soilRichness: 6, toolTier: 4, laGigs: 5, laFilms: ['Pacific Pier'], laLoftUnlocked: true, festivalsAttended: ['spring_blossom'],
      arcadeBest: 640, nicknames: ['Cap'], landmarks: [{ id: 'l', name: 'Lookout' }] }));
    const lt = api.loadLongTerm(storage);
    assert.deepEqual(lt.megaCompleted, []);
    assert.deepEqual(lt.megaProgress, {});
    assert.equal(lt.townEra, 1);
    assert.equal(lt.masterworks, 0);
    assert.equal(lt.soilRichness, 1);
    assert.equal(lt.toolTier, 1);
    assert.equal(lt.laGigs, 0);
    assert.deepEqual(lt.laFilms, []);
    assert.equal(lt.laLoftUnlocked, false);
    assert.deepEqual(lt.festivalsAttended, []);
    assert.equal(lt.arcadeBest, 640);
    assert.deepEqual(lt.nicknames, ['Cap']);
    assert.equal(lt.landmarks[0].name, 'Lookout');
    assert.equal(lt.stubFree, 1);
    // once migrated, its own later data is kept
    lt.megaCompleted.push('lighthouse');
    api.saveLongTerm(lt, storage);
    assert.deepEqual(api.reloadLongTerm(storage).megaCompleted, ['lighthouse']);

    require('../js/nextgen-data.js');
    const ngApi = globalThis.keloNextGenApi;
    const s2 = new Map();
    const st2 = { getItem: (k) => (s2.has(k) ? s2.get(k) : null), setItem: (k, v) => s2.set(k, String(v)) };
    s2.set(ngApi.NG_KEY, JSON.stringify({ fishCaught: ['Rainbow Trout'], honeyJars: 4, lastAutoNote: 'Caught a Rainbow Trout (2.1 kg, +$34) off the dock!', lang: 'es', secondPet: 'Coastal Barn Owl' }));
    const ng = ngApi.loadNextGen(st2);
    assert.deepEqual(ng.fishCaught, []);
    assert.equal(ng.honeyJars, 0);
    assert.doesNotMatch(ng.lastAutoNote, /Caught|\+\$/);
    assert.equal(ng.lang, 'es');
    assert.equal(ng.secondPet, 'Coastal Barn Owl');
  });
});

test('longterm: one shared live copy, so per-frame reads never parse storage and saves never revert other writes', () => {
  const api = globalThis.keloLongTermApi;
  const mem = new Map();
  let reads = 0;
  const storage = { getItem: k => { reads += 1; return mem.has(k) ? mem.get(k) : null; }, setItem: (k, v) => mem.set(k, String(v)) };
  const panel = api.liveLongTerm(storage);           // the Life panel's copy
  for (let i = 0; i < 120; i++) api.liveLongTerm(storage);   // two seconds of frames
  assert.equal(reads, 1, 'storage is read once, not every frame');
  // the arcade sets a record on the same object and saves it...
  const arcade = api.liveLongTerm(storage);
  assert.equal(arcade, panel);
  arcade.arcadeBest = 4200;
  api.saveLongTerm(arcade, storage);
  // ...and the panel's next save (an autonomous legacy step) keeps it
  panel.townEra = 2;
  api.saveLongTerm(panel, storage);
  const back = api.loadLongTerm(storage);
  assert.equal(back.arcadeBest, 4200);
  assert.equal(back.townEra, 2);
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

test('BUG-30: ideas and sketches are capped and their numbers go on; a long list from an old save is cut', () => {
    const api = globalThis.keloLongTermApi;
    const lt = api.defaultLongTerm();
    for (let i = 1; i <= 500; i++) assert.equal(api.discoverResearch(lt, 'Topic ' + i), `Topic ${i} MK-${i}`);
    assert.equal(lt.researchUnlocked.length, 60);
    assert.equal(lt.savedBlueprints.length, 60);
    assert.equal(lt.savedBlueprints[0], 'Topic 500 MK-500');
    const many = Array.from({ length: 300 }, (_, i) => 'Old ' + (300 - i));
    const old = { ...api.defaultLongTerm(), researchUnlocked: many, savedBlueprints: many.slice() };
    delete old.researchCount;
    const loaded = api.loadLongTerm({ getItem: () => JSON.stringify(old), setItem() {} });
    assert.equal(loaded.researchUnlocked.length, 60);
    assert.equal(loaded.researchUnlocked[0], 'Old 300');
    assert.equal(api.discoverResearch(loaded, 'New'), 'New MK-301');
});
