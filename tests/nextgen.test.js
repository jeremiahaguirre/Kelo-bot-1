const test = require('node:test');
const assert = require('node:assert/strict');

require('../js/nextgen-data.js');

test('nextgen: fishing, cooking, constellations, orchard, beehives, STL & autonomous Kelo-1', async (t) => {
  const api = globalThis.keloNextGenApi;
  assert.ok(api, 'keloNextGenApi should be exposed');

  await t.test('fishing, metal detector, honey, orchard, cavern, kayak & constellations work cleanly', () => {
    const ng = api.defaultNextGen();
    const st = { wallet: 100, health: 50, fullness: 50 };

    const fish = api.castFishingLine(ng, st, 'Spring', 0.1);
    assert.ok(fish.name);
    assert.ok(ng.fishCaught.length >= 1);

    const rec = api.cookKitchenRecipe(ng, st, 'cedar_salmon');
    assert.equal(rec.name, 'Cedar-Planked Salmon');
    assert.ok(st.health > 50);

    const relic = api.sweepMetalDetector(ng, st, 0.5);
    assert.ok(relic.name);
    assert.equal(api.harvestHoney(ng, st), 1);
    assert.equal(api.tendOrchard(ng, st), 1);
    assert.equal(api.exploreQuarryCavern(ng, st).count, 1);
    assert.equal(api.paddleKayak(ng), 1);
    assert.equal(api.discoverConstellation(ng), 'Okanagan Swan');
  });

  await t.test('solar micro-grid, tide cycle, STL export & autonomous Kelo-1 step behave cleanly', () => {
    const ng = api.defaultNextGen();
    const st = { wallet: 50 };
    const grid = api.updateSolarGrid(ng, 12, 'clear');
    assert.ok(grid.solarKw > 4);
    assert.ok(grid.batteryPct >= 95);
    assert.ok(Math.abs(api.tideLevelFor(3)) > 0.2);

    const stl = api.buildCraftStlText('TestTrophy');
    assert.ok(stl.startsWith('solid TestTrophy'));
    assert.ok(stl.includes('endsolid TestTrophy'));

    const note = api.runAutonomousNextGenStep(ng, st, 'Summer', false);
    assert.ok(note.length > 5);
    assert.equal(ng.lastAutoNote, note);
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

test('nextgen: no fruit, honey or cavern earnings without the orchard, hives and adit', () => {
  const api = globalThis.keloNextGenApi;
  const orig = Math.random;
  try {
    for (let i = 0; i < 40; i++) {
      Math.random = () => i / 40;
      const ng = api.defaultNextGen();
      ng.secondPet = 'Owl';
      const note = api.runAutonomousNextGenStep(ng, { wallet: 0 }, 'Summer', false, {});
      assert.ok(!/honey|orchard fruit|quarry cavern/i.test(note), note);
      assert.equal(ng.honeyJars || 0, 0);
      assert.equal(ng.orchardYield || 0, 0);
    }
    let sawFruit = false;
    for (let i = 0; i < 40; i++) {
      Math.random = () => i / 40;
      const ng = api.defaultNextGen();
      ng.secondPet = 'Owl';
      if (/orchard fruit/.test(api.runAutonomousNextGenStep(ng, { wallet: 0 }, 'Summer', false, { orchard: true, hives: true, cavern: true }))) sawFruit = true;
    }
    assert.ok(sawFruit, 'with the orchard planted he can pick fruit');
  } finally { Math.random = orig; }
});
