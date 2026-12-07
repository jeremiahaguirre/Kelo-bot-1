'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

// The Storehouse keeps 36 slots a floor (js/storehouse.js): one rack along the back, 4 tiers of 9 bays,
// every slot within the stacker crane's rail. A save from 5-7 Dec 2026 counted 28 a floor and is renumbered
// once so every copy keeps its floor; an older save counted 36 and keeps its numbers.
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

function fill(ctx, n) {
  const state = getState(ctx);
  const names = [];
  for (let i = 0; i < n; i++) names.push(`Old thing ${i}`);
  state.belongings = names.map(nm => ({ name: nm, category: 'thing' }));
  state.unstoredItems = [];
  state.storeCopies = names.map((nm, i) => ({ id: 'sc' + (i + 1), name: nm, slot: i, out: false }));
  state.storeCopyNext = n;
  return state;
}

describe('storehouse: 36 slots a floor, all within the crane\'s reach', () => {
  it('lays out 4 tiers of 9 bays along the back, inside the crane rail, none overlapping', () => {
    const ctx = setup();
    const slots = runInCtx(ctx, 'storeShelfLayout()');
    const reach = runInCtx(ctx, 'STORE_CRANE_REACH');
    const slot = runInCtx(ctx, 'SHELF_SLOT');
    assert.equal(slots.length, 36);
    assert.equal(runInCtx(ctx, 'shelfSlots.length'), 36);   // known before the building is drawn
    slots.forEach((s, i) => {
      assert.ok(Math.abs(s.x) + slot / 2 <= reach + 0.25, `slot ${i} (x ${s.x.toFixed(2)}) is on the crane's reach`);
      assert.equal(s.z, slots[0].z, 'all on the back rack');
      assert.equal(s.rotY, 0);
    });
    const keys = new Set(slots.map(s => `${s.x.toFixed(3)},${s.y.toFixed(3)}`));
    assert.equal(keys.size, 36, 'no two slots in the same place');
  });

  it('the crane never runs past either end of its rail', () => {
    const ctx = setup();
    runInCtx(ctx, `storehouseShuttle = { position: { x: 0 } }; storehouseShuttleCarriage = { position: { y: 0 } };
      setStorehouseShuttlePose(-9, 1);`);
    assert.equal(runInCtx(ctx, 'storehouseShuttle.position.x'), -runInCtx(ctx, 'STORE_CRANE_REACH'));
  });
});

describe('storehouse: old saves keep every copy on its floor', () => {
  it('a 28-a-floor save (5-7 Dec 2026) is renumbered once: same floor, tier and bay', () => {
    const ctx = setup();
    const state = fill(ctx, 40);
    state.storeSlotsPerFloor = null;
    runInCtx(ctx, 'cleanStoreCopies(); storeMigrateSlotsPerFloor(Date.UTC(2026, 11, 6, 12, 0, 0), undefined)');
    const slotOf = i => state.storeCopies.find(c => c.name === `Old thing ${i}`).slot;
    assert.equal(slotOf(0), 0);
    assert.equal(slotOf(6), 6);        // tier 1, bay 7 of 7
    assert.equal(slotOf(7), 9);        // tier 2, bay 1 -> 9 bays a tier now
    assert.equal(slotOf(27), 33);      // tier 4, bay 7
    assert.equal(slotOf(28), 36);      // first slot of B1 stays in B1
    assert.equal(slotOf(39), 36 + 9 + 4);
    const level = i => runInCtx(ctx, `storehouseLevelOf(${JSON.stringify(`Old thing ${i}`)})`);
    assert.equal(level(27), 0);
    assert.equal(level(28), 1);
    assert.equal(state.storeSlotsPerFloor, 36);
    // a second load does nothing more
    runInCtx(ctx, 'storeMigrateSlotsPerFloor(Date.UTC(2026, 11, 7), 36)');
    assert.equal(slotOf(7), 9);
  });

  it('a save from before 5 Dec 2026 counted 36 a floor and keeps its numbers', () => {
    const ctx = setup();
    const state = fill(ctx, 40);
    state.storeSlotsPerFloor = null;
    runInCtx(ctx, 'cleanStoreCopies(); storeMigrateSlotsPerFloor(Date.UTC(2026, 11, 1), undefined)');
    state.storeCopies.forEach((c, i) => assert.equal(c.slot, i));
    assert.equal(runInCtx(ctx, `storehouseLevelOf('Old thing 35')`), 0);
    assert.equal(runInCtx(ctx, `storehouseLevelOf('Old thing 36')`), 1);
    assert.equal(state.storeSlotsPerFloor, 36);
  });

  it('the cut-off is when Pages finished deploying the 28-slot rack (run 47544201542), not its commit time', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, 'STORE_28_SLOT_SINCE'), Date.UTC(2026, 11, 5, 16, 49, 45));
    // saved between the commit (16:48:50) and the deploy: still the 36-slot code
    let state = fill(ctx, 40);
    state.storeSlotsPerFloor = null;
    runInCtx(ctx, 'cleanStoreCopies(); storeMigrateSlotsPerFloor(Date.UTC(2026, 11, 5, 16, 49, 30), undefined)');
    state.storeCopies.forEach((c, i) => assert.equal(c.slot, i));
    // saved just after the deploy: the 28-slot rack
    state = fill(ctx, 40);
    state.storeSlotsPerFloor = null;
    runInCtx(ctx, 'cleanStoreCopies(); storeMigrateSlotsPerFloor(Date.UTC(2026, 11, 5, 16, 49, 46), undefined)');
    assert.equal(state.storeCopies.find(c => c.name === 'Old thing 28').slot, 36);
  });

  it('a save whose B1 copies would all fit in the free slots upstairs (counting 28) is not renumbered', () => {
    const ctx = setup();
    const state = fill(ctx, 0);
    const names = [];
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 30, 31, 32, 33].forEach((slot, i) => names.push({ nm: `Thing ${i}`, slot }));
    state.belongings = names.map(n => ({ name: n.nm, category: 'thing' }));
    state.storeCopies = names.map((n, i) => ({ id: 'sc' + (i + 1), name: n.nm, slot: n.slot, out: false }));
    state.storeCopyNext = names.length;
    state.storeSlotsPerFloor = null;
    const moved = runInCtx(ctx, 'cleanStoreCopies(); storeMigrateSlotsPerFloor(Date.UTC(2026, 11, 6, 12, 0, 0), undefined)');
    assert.equal(moved, false);
    names.forEach(n => assert.equal(state.storeCopies.find(c => c.name === n.nm).slot, n.slot));
    assert.equal(runInCtx(ctx, `storehouseLevelOf('Thing 13')`), 0, 'slot 33 stays upstairs');
    assert.equal(state.storeSlotsPerFloor, 36);
    // and the check itself: a full floor with B1 in use reads as 28-a-floor; gaps upstairs do not
    assert.equal(runInCtx(ctx, 'storeLooksLike28PerFloor(Array.from({ length: 30 }, (_, i) => ({ slot: i })))'), true);
    assert.equal(runInCtx(ctx, 'storeLooksLike28PerFloor([{ slot: 0 }, { slot: 29 }])'), false);
    assert.equal(runInCtx(ctx, 'storeLooksLike28PerFloor([{ slot: 3 }, { slot: 20 }])'), true);
  });
});
