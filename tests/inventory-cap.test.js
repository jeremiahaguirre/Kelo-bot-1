'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx, getState } = require('./harness');

describe('inventory-cap: soft caps, log bounds, and O(1) storehouse cache', () => {
  function setup() {
    const ctx = createGameContext([
      'js/sitedata.js',
      'js/agent.js',
      'js/itemuse.js',
      'js/disposal.js',
      'js/shopkeeping.js',
      'js/machines.js',
      'js/shopmaker.js',
      'js/printer.js',
      'js/coderequests.js',
      'js/workshoplist.js',
      'js/storehouse.js'
    ]);
    runInCtx(ctx, `
      var WORKSHOP_MACHINES = {
        cnc: { key: 'cnc', name: 'Haas CNC Mill', short: 'CNC', plan: true }
      };
      var QUARRY_PRICE = { aggregate: 22, gravel: 18, fines: 14 };
      function quarryState() { return { stock: { aggregate: 0, gravel: 0, fines: 0 }, sold: 0, earnings: 0 }; }
      function savePersistentBrainState() {}
      function renderAllUI() {}
      function showToast() {}
      function makerShowCastings() {}
      function currentPlaceLabel() { return 'Valley'; }
      function needsVitalsText() { return ''; }
      function postMail() { return null; }
      function renderWorkshopBrain() {}
    `);
    return ctx;
  }

  it('defines KELO_INVENTORY_SOFT_CAP = 42 and KELO_OPEN_REQUESTS_CAP = 6', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `KELO_INVENTORY_SOFT_CAP`), 42);
    assert.equal(runInCtx(ctx, `KELO_OPEN_REQUESTS_CAP`), 6);
  });

  it('throttles autonomous generation/requests when belongings >= 42 and boosts disposal/shop chances', () => {
    const ctx = setup();
    const state = getState(ctx);
    state.belongings = Array.from({ length: 42 }, (_, i) => ({ name: `Item ${i}`, category: i === 0 ? 'junk' : 'other' }));
    state.inventedCreations = [{ id: 'c1', title: 'Copper Owl', parts: [{ shape: 'box' }] }];
    state.printer = { setUp: true, spools: [{ material: 'PLA', grams: 500 }], prints: 1, fails: 0, skill: 10, lessons: {} };
    state.toolInventory = ['Bambu 3D Printer'];
    state.knowHow.printer = true;

    assert.equal(runInCtx(ctx, `keloInventoryCrowded()`), true);
    assert.equal(runInCtx(ctx, `printChance()`), 0);
    assert.equal(runInCtx(ctx, `printOnMyOwn()`), false);
    assert.equal(runInCtx(ctx, `codeWishChance()`), 0);
    assert.equal(runInCtx(ctx, `wishForCode()`), false);
    assert.equal(runInCtx(ctx, `workshopChance()`), 0);
    assert.equal(runInCtx(ctx, `workshopOnMyOwn()`), false);

    // Non-tool requests are blocked when crowded, and the caller is told so
    assert.equal(runInCtx(ctx, `addItemRequest('Decorative Vase', 'decor', 'Just looks nice', 'Test')`), false);
    assert.equal(state.requestsToUser.length, 0);
    // Materials and fuel his jobs use up (only the owner supplies them) are still asked for
    assert.equal(runInCtx(ctx, `addItemRequest('A spool of PLA filament', 'material', 'Printer ran out', 'Test')`), true);
    assert.equal(runInCtx(ctx, `addItemRequest('A jerry can of petrol', 'fuel', 'Tank is dry', 'Test')`), true);
    assert.equal(state.requestsToUser.length, 2);
    state.requestsToUser.length = 0;
    // A wish the AI labelled 'material' or 'fuel' itself (decision request, reading at NetNode) is not a job supply
    assert.equal(runInCtx(ctx, `addItemRequest('A crate of rare marble', 'material', 'Curious about it', '', { wish: true })`), false);
    assert.equal(runInCtx(ctx, `addItemRequest('A barrel of rocket fuel', 'fuel', 'Curious about it', '', { wish: true })`), false);
    assert.equal(runInCtx(ctx, `addItemRequest('A brass telescope', 'tool', 'Curious about it', '', { wish: true })`), true);
    assert.equal(state.requestsToUser.length, 1);
    state.requestsToUser.length = 0;

    // Disposal and shop chances are boosted when crowded
    assert.equal(runInCtx(ctx, `disposalChance()`), 0.35);
    assert.equal(runInCtx(ctx, `shopChance()`), 0.28);

    // Queued workshop jobs (e.g. from virtual orders) still have non-zero workshopChance
    runInCtx(ctx, `workshopQueueJob('cnc', { make: 'order bracket' })`);
    assert.equal(runInCtx(ctx, `workshopChance()`), 0.35);
  });

  it('caps open requests at KELO_OPEN_REQUESTS_CAP = 6', () => {
    const ctx = setup();
    const state = getState(ctx);
    for (let i = 0; i < 6; i++) {
      runInCtx(ctx, `addItemRequest('Tool ${i}', 'tool', 'Need it', 'Test')`);
    }
    assert.equal(runInCtx(ctx, `keloOpenRequestsCount()`), 6);
    assert.equal(runInCtx(ctx, `keloRequestsCapped()`), true);

    assert.equal(runInCtx(ctx, `addItemRequest('Tool 7', 'tool', 'Need another', 'Test')`), false);
    assert.equal(state.requestsToUser.length, 6);
    // One already waiting in the inbox counts as asked
    assert.equal(runInCtx(ctx, `addItemRequest('Tool 3', 'tool', 'Need it', 'Test')`), true);
    assert.deepEqual(Array.from(runInCtx(ctx, `wkSendList(WORKSHOP_MACHINES.cnc, ['safety_glasses'], 'Workshop')`)), []);
  });

  it('bounds giftLog (60), diaryEntries (80), chatLog (100), and disposedItems (40) on push and trimBrainState', () => {
    const ctx = setup();
    const state = getState(ctx);
    runInCtx(ctx, `
      for (let i = 0; i < 90; i++) state.giftLog.unshift({ name: 'g' + i });
      for (let i = 0; i < 110; i++) state.diaryEntries.unshift({ text: 'd' + i });
      for (let i = 0; i < 130; i++) state.chatLog.push({ text: 'c' + i });
      for (let i = 0; i < 65; i++) state.disposedItems.unshift({ name: 'x' + i });
    `);
    assert.equal(state.giftLog.length, 60);
    assert.equal(state.diaryEntries.length, 80);
    assert.equal(state.chatLog.length, 100);
    assert.equal(state.disposedItems.length, 40);
    assert.equal(state.chatLog[0].text, 'c30');
    assert.equal(state.chatLog[99].text, 'c129');
  });

  it('memoizes syncStoreCopies() and storedItems() in O(1) and invalidates on state changes', () => {
    const ctx = setup();
    const state = getState(ctx);
    state.belongings = [{ name: 'Brass Compass', category: 'other' }, { name: 'Copper Mug', category: 'other' }];

    const first = runInCtx(ctx, `storedItems()`);
    const second = runInCtx(ctx, `storedItems()`);
    assert.equal(first, second);
    assert.equal(first.length, 2);

    state.belongings.unshift({ name: 'Steel Ruler', category: 'other' });
    const third = runInCtx(ctx, `storedItems()`);
    assert.notEqual(third, first);
    assert.equal(third.length, 3);
  });

  it('a belonging renamed in place (a snapped shovel) is seen by the Storehouse cache', () => {
    const ctx = setup();
    loadScript(ctx, 'js/materials.js');
    const state = getState(ctx);
    state.belongings = [{ name: 'Brass Compass', category: 'other' }, { name: 'A sturdy shovel', category: 'tool' }, { name: 'Copper Mug', category: 'other' }];
    const before = Array.from(runInCtx(ctx, `storedItems()`), x => x.name || x);
    assert.ok(before.some(n => /sturdy shovel/.test(n)));
    runInCtx(ctx, `replaceOwnedItem('A sturdy shovel', 'A snapped shovel')`);
    const after = Array.from(runInCtx(ctx, `storedItems()`), x => x.name || x);
    assert.ok(after.some(n => /snapped shovel/.test(n)), JSON.stringify(after));
    assert.ok(!after.some(n => /sturdy shovel/.test(n)));
  });

  it('the agenda wrapper of addItemRequest passes the wish flag on', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/agendalinks.js'], { setInterval: () => 0, clearInterval: () => {} });
    runInCtx(ctx, 'keloInventoryCrowded = () => true; savePersistentBrainState = () => {};');
    assert.equal(runInCtx(ctx, `addItemRequest('A crate of rare marble', 'material', 'Curious', '', { wish: true })`), false);
    assert.equal(runInCtx(ctx, `addItemRequest('A crate of rare marble', 'material', 'For the patio', 'Building a patio')`), true);
  });

  it('questions nobody answers and wishes for code never keep him from asking for what he needs (BUG-525)', () => {
    const ctx = setup(), state = getState(ctx);
    const put = (category, n) => { for (let i = 0; i < n; i++) state.requestsToUser.push({ id: category + i, category, title: category + i, question: category + i, fulfilled: false }); };
    state.requestsToUser = [];
    put('Open Question', 7); put('code', 5);
    assert.equal(runInCtx(ctx, `keloRequestsCapped()`), false);
    assert.equal(runInCtx(ctx, `keloRequestsCapped(true)`), true);
    assert.equal(runInCtx(ctx, `addItemRequest('A bag of bolts', 'material', 'For a job.', '')`), true);
    put('material', 5);
    assert.equal(runInCtx(ctx, `keloRequestsCapped()`), true);
    assert.equal(runInCtx(ctx, `addItemRequest('A bag of nuts', 'material', 'For a job.', '')`), false);
    assert.equal(runInCtx(ctx, `addItemRequest('A circuit board placer', 'tool', 'The next machine.', '', { line: 'placer' })`), true);
  });
  it('and the same question is open once, three questions at most', () => {
    const ctx = setup(), state = getState(ctx);
    state.requestsToUser = [];
    const ask = (title, question) => runInCtx(ctx, `applyDecision(${JSON.stringify({ actionTitle: 'Thinking it over', destination: 'stay', askQuestion: { title, question, presets: [] } })}, 'Free Will')`);
    ask('Why?', 'Today I sat down. Why?'); ask('Why?', 'Today I got up. Why?');
    assert.equal(state.requestsToUser.length, 1);
    ['a', 'b', 'c', 'd'].forEach(t => ask(t, t));
    assert.equal(state.requestsToUser.length, 3);
  });
});
