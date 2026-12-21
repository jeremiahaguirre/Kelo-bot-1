'use strict';

// Old saves made on fix/std-workshop between ce69547 and 8d98ff8 (never on main): a heavy part waiting on the
// pallet at an upper floor's P/D (workshopState().downWait) was still on his put-away list (state.unstoredItems),
// so he would have carried it to the Storehouse by hand. On load it is kept in place (kept and upstairs, off the
// list); an entry whose part is already on a shelf or gone waits for nothing and is dropped.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: old-save heavy parts waiting upstairs', () => {
  it('a waiting part from an old save is kept on its pallet, not hand-carried', () => {
    const { ctx, run } = loadBundle();
    run(`(() => {
      showToast = () => {};
      state.unstoredItems = []; state.storeCopies = [];
      const name = addMadeThing('An Avid-routed plywood sign', 'Avid PRO4896');
      const shelved = addMadeThing('An Avid-routed oak sign', 'Avid PRO4896');
      state.unstoredItems = state.unstoredItems.filter(n => n !== shelved);
      // (the old save's shape: entries without kept, the part still on the put-away list)
      state.workshop = { known: {}, made: state.workshop.made, jobs: 0, programs: {}, log: [], asked: {}, kept: {}, upstairs: {},
        downWait: [{ name, pd: 'R1', at: 1 }, { name: shelved, pd: 'R1', at: 2 }, { name: 'A sold thing', pd: 'R1', at: 3 }] };
      const w = workshopState(), k = name.toLowerCase();
      globalThis.__old = JSON.stringify({ unstored: state.unstoredItems.includes(name), putAway: storehouseHasPutAway(), kept: w.kept[k] || 0, up: w.upstairs[k] || 0,
        wait: w.downWait.map(d => d.name), again: (workshopState(), w.kept[k]) });
    })()`);
    const r = JSON.parse(ctx.__old);
    assert.equal(r.unstored, false, 'off his put-away list');
    assert.equal(r.putAway, false, 'nothing to hand-carry to the Storehouse');
    assert.equal(r.kept, 1, 'kept in the Workshop');
    assert.equal(r.up, 1, 'on the pallet upstairs');
    assert.deepEqual(r.wait, ['An Avid-routed plywood sign'], 'only the part really on the pallet still waits');
    assert.equal(r.again, 1, 'migrated once');
  });
});
