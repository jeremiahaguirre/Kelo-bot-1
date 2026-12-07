const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/nextgen-data.js');

test('nextgen: wishes, solar grid, STL export', async (t) => {
  const api = globalThis.keloNextGenApi;
  assert.ok(api, 'keloNextGenApi should be exposed');

  await t.test('the timer-driven money/food stubs are gone from the API', () => {
    for (const k of ['castFishingLine', 'cookKitchenRecipe', 'sweepMetalDetector', 'harvestHoney', 'tendOrchard',
      'exploreQuarryCavern', 'paddleKayak', 'discoverConstellation', 'buildCraftStlText']) {
      assert.equal(api[k], undefined, `${k} should not exist`);
    }
  });

  await t.test('solar micro-grid & tide cycle', () => {
    const ng = api.defaultNextGen();
    // the Workshop roof array: 3 panels x 0.65 kW, scaled by the sun and the weather
    const noon = api.updateSolarGrid(ng, 12.5, 'clear');
    assert.equal(noon.panels, 3);
    assert.equal(noon.peakKw, 1.95);
    assert.ok(noon.solarKw > 1.9 && noon.solarKw <= 1.95);
    assert.ok(api.updateSolarGrid(ng, 12.5, 'rain').solarKw < 0.7);
    assert.equal(api.updateSolarGrid(ng, 0, 'clear').solarKw, 0);
    assert.equal(api.updateSolarGrid(ng, 22, 'clear').solarKw, 0);
    assert.ok(Math.abs(api.tideLevelFor(3)) > 0.2);
  });

  await t.test('STL: real triangles in millimetres with computed normals', () => {
    // one triangle in the XY plane (counter-clockwise from +Z) and one degenerate triangle
    const stl = api.buildStlFromTriangles('Test Trophy', [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    assert.ok(stl.startsWith('solid Test_Trophy\n'));
    assert.ok(stl.trimEnd().endsWith('endsolid Test_Trophy'));
    assert.equal((stl.match(/facet normal/g) || []).length, 1);
    assert.match(stl, /facet normal 0\.000000 0\.000000 1\.000000/);
    assert.match(stl, /vertex 1000 0 0/);
    const down = api.buildStlFromTriangles('x', [0, 0, 0, 0, 0, 1, 1, 0, 0]);
    assert.match(down, /facet normal 0\.000000 1\.000000 0\.000000/);
  });

  await t.test('loadNextGen shares one copy per storage', () => {
    const store = new Map();
    const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
    assert.equal(api.loadNextGen(storage), api.loadNextGen(storage));
  });

  await t.test('runAutonomousNextGenStep only voices wishes: no money, food or counters', () => {
    const ng = api.defaultNextGen();
    const st = { wallet: { v: 2, balance: 50, ledger: [] }, health: 40, fullness: 30 };
    const first = api.runAutonomousNextGenStep(ng, st, 'Summer', false, 0.2);
    assert.match(first, /Barn Owl/);
    const counters = JSON.stringify([ng.fishCaught, ng.cookedCount, ng.relicsFound, ng.honeyJars, ng.orchardYield, ng.cavernFinds, ng.isletsVisited, ng.droneFlights, ng.rehearsalsDone, ng.seasonalSculptures]);
    for (let i = 0; i < 40; i++) {
      const note = api.runAutonomousNextGenStep(ng, st, 'Summer', i % 2 === 0, (i * 0.173) % 1);
      assert.ok(note.length > 5);
      assert.equal(ng.lastAutoNote, note);
      assert.doesNotMatch(note, /\+\$|Caught a|Cooked|Harvested|found/);
    }
    assert.equal(JSON.stringify([ng.fishCaught, ng.cookedCount, ng.relicsFound, ng.honeyJars, ng.orchardYield, ng.cavernFinds, ng.isletsVisited, ng.droneFlights, ng.rehearsalsDone, ng.seasonalSculptures]), counters);
    assert.equal(st.wallet.balance, 50);
    assert.equal(st.health, 40);
    assert.equal(st.fullness, 30);
  });
});

test('nextgen: one shared live copy, read from storage once', () => {
  const api = globalThis.keloNextGenApi;
  let reads = 0;
  const storage = { getItem: () => { reads += 1; return null; }, setItem: () => {} };
  const a = api.liveNextGen(storage);
  for (let i = 0; i < 60; i++) assert.equal(api.liveNextGen(storage), a);
  assert.equal(reads, 1);
});

test('nextgen: no fruit, honey or cavern earnings from the step (wishes only, with or without the orchard, hives and adit)', () => {
  const api = globalThis.keloNextGenApi;
  const orig = Math.random;
  try {
    for (const extra of [{}, { orchard: true, hives: true, cavern: true }]) for (let i = 0; i < 40; i++) {
      Math.random = () => i / 40;
      const ng = api.defaultNextGen();
      ng.secondPet = 'Owl';
      const st = { wallet: 0 };
      api.runAutonomousNextGenStep(ng, st, 'Summer', false, extra);
      assert.equal(ng.honeyJars || 0, 0);
      assert.equal(ng.orchardYield || 0, 0);
      assert.equal(st.wallet, 0);
    }
  } finally { Math.random = orig; }
});
