'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, getState, ROOT } = require('./harness');

// The quarry's explosives ask, read from js/quarry.js (that file needs most of the game to load)
function quarryAsk() {
  const src = fs.readFileSync(path.join(ROOT, 'js/quarry.js'), 'utf8');
  return src.match(/ask: '(A box of blasting explosives[^']*)'/)[1];
}

describe('road works: only the road supplies go into the road stock', () => {
  it("the quarry's box of blasting explosives stays his; a case of road dynamite is still taken in", () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], {
      setInterval: () => 0, clearInterval: () => {}
    });
    const state = getState(ctx);
    const box = quarryAsk();
    state.belongings = [{ name: box }, { name: 'A case of 50 sticks of dynamite with blasting caps' }];
    state.toolInventory = [];
    assert.equal(runInCtx(ctx, 'RW_SUPPLIES.dynamite.re').test(box), true);   // the road pattern alone would take it
    runInCtx(ctx, 'rwAbsorbSupplies()');
    assert.deepEqual(state.belongings.map(b => b.name), [box]);
    assert.equal(runInCtx(ctx, `rwStock('dynamite')`), 50);
  });
});
