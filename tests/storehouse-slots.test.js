'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

// The Storehouse keeps 36 slots a floor (js/storehouse.js), so a slot's floor (slot / 36) is the same as in
// every older save: slots 28-35 stay upstairs (on the left-wall rack), 36 and up are in the basements.
function setup() {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/shopkeeping.js', 'js/machines.js',
    'js/shopmaker.js', 'js/printer.js', 'js/coderequests.js', 'js/workshoplist.js', 'js/storehouse.js'
  ]);
  runInCtx(ctx, `
    var WORKSHOP_MACHINES = {};
    function savePersistentBrainState() {}
    function renderAllUI() {}
    function showToast() {}
  `);
  return ctx;
}

describe('storehouse: 36 slots a floor', () => {
  it('lays out 36 slots: the back rack 0-27, the left-wall rack 28-35', () => {
    const ctx = setup();
    const slots = runInCtx(ctx, 'storeShelfLayout()');
    assert.equal(slots.length, 36);
    assert.equal(runInCtx(ctx, 'shelfSlots.length'), 36);   // known before the building is drawn
    for (let i = 0; i < 28; i++) assert.ok(!slots[i].side, `slot ${i} on the back rack`);
    for (let i = 28; i < 36; i++) assert.ok(slots[i].side, `slot ${i} on the left-wall rack`);
    const keys = new Set(slots.map(s => `${s.x.toFixed(3)},${s.y.toFixed(3)},${s.z.toFixed(3)}`));
    assert.equal(keys.size, 36, 'no two slots in the same place');
  });

  it('an old save keeps every copy on the floor it was on (slots 28-35 upstairs, 36+ in B1)', () => {
    const ctx = setup();
    const state = getState(ctx);
    const names = [];
    for (let i = 0; i < 40; i++) names.push(`Old thing ${i}`);
    state.belongings = names.map(n => ({ name: n, category: 'thing' }));
    state.unstoredItems = [];
    state.storeCopies = names.map((n, i) => ({ id: 'sc' + (i + 1), name: n, slot: i, out: false }));
    state.storeCopyNext = 40;
    runInCtx(ctx, 'cleanStoreCopies()');
    const level = n => runInCtx(ctx, `storehouseLevelOf(${JSON.stringify(n)})`);
    assert.equal(runInCtx(ctx, 'storedItems()').length, 40);
    assert.equal(level('Old thing 27'), 0);
    assert.equal(level('Old thing 28'), 0);
    assert.equal(level('Old thing 35'), 0);
    assert.equal(level('Old thing 36'), 1);
    assert.equal(runInCtx(ctx, 'storehouseBasementLevels()'), 1);
  });
});
