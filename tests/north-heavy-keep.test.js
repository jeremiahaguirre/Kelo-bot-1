'use strict';

// A part too heavy for the north building's stair is never carried by hand (js/machines.js wsKeepHeavyInPlace,
// wsBringHeavyDown): it is not on his list of things to take to the Storehouse; it is kept where it is, on the
// pallet at its P/D upstairs (workshopState().kept and .upstairs) and, once the forklift has brought it down, on
// its pallet in the hangar (kept, no longer upstairs). An unattended cycle's heavy part (the SLS printer on floor 4)
// goes onto the pallet when he collects it and down by the forklift too (wsCollectCycle); the PolyJet's part is
// light and goes down the stair in his hands as before.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: heavy parts stay off the hand-carried Storehouse run', () => {
  it('kept in place upstairs while it waits, kept in the hangar once down; never in the put-away list', async () => {
    const { ctx, run } = loadBundle();
    ctx.setTimeout = setTimeout;
    await run(`(async () => {
      showToast = () => {};
      const keep = forkliftNorthPartDown;
      let answer = false;
      forkliftNorthPartDown = async () => answer;
      state.unstoredItems = []; state.storeCopies = [];
      const name = addMadeThing('An Avid-routed plywood sign', 'Avid PRO4896');
      const before = state.unstoredItems.includes(name);
      const def = WORKSHOP_MACHINES.avid4896, job = { make: 'a plywood sign' };
      await wsBringHeavyDown('avid4896', def, job, name);
      const w = workshopState(), k = name.toLowerCase();
      const waiting = { unstored: state.unstoredItems.includes(name), putAway: storehouseHasPutAway(), kept: w.kept[k], up: w.upstairs[k], inWorkshop: keptInWorkshop(name) };
      answer = true;
      const name2 = addMadeThing('An Avid-routed plywood sign', 'Avid PRO4896');
      await wsBringHeavyDown('avid4896', def, job, name2);
      const down = { unstored: state.unstoredItems.length, putAway: storehouseHasPutAway(), kept: w.kept[k], up: w.upstairs[k] || 0, wait: w.downWait.length };
      wsKeptSync();
      const synced = w.kept[k];
      forkliftNorthPartDown = keep;
      globalThis.__keep = JSON.stringify({ before, waiting, down, synced });
    })()`);
    const r = JSON.parse(ctx.__keep);
    assert.equal(r.before, true, 'a made part is on his put-away list at first');
    assert.deepEqual(r.waiting, { unstored: false, putAway: false, kept: 1, up: 1, inWorkshop: 1 }, 'waiting on the pallet upstairs: kept there');
    assert.deepEqual(r.down, { unstored: 0, putAway: false, kept: 2, up: 0, wait: 0 }, 'both down in the hangar: kept there, none upstairs');
    assert.equal(r.synced, 2, 'he owns both: the kept count stays');
  });

  it('a collected cycle whose part is too heavy sets it on the pallet and sends it down; an SLS and a PolyJet part are light', async () => {
    const { ctx, run } = loadBundle();
    ctx.setTimeout = setTimeout;
    await run(`(async () => {
      showToast = () => {};
      const calls = [], says = [], slsHeavy = wsHeavyMade(WORKSHOP_MACHINES.sls, {});
      delete WORKSHOP_MACHINES.sls.heavyMade;   // (as if its part were as heavy as its powder: the way of a heavy one)
      forkliftNorthPartDown = async (pd, what) => { calls.push({ pd, what }); return true; };
      // (the visit itself is not walked here: each stop's act runs with a context that records what he says)
      goIntoWorkshop = async ({ stops }) => { const out = []; for (const st of stops) out.push(await st.act({ say: (t, s) => says.push(s || t) })); return out; };
      machineStep = async () => true;
      renderAllUI = () => {};
      state.unstoredItems = []; state.isBusy = false; state.isBuilding = false; state.isPracticing = false; state.isSleeping = false;
      const w = workshopState();
      const rec = { id: 'cyc-test', key: 'sls', job: {}, product: 'An SLS-printed nylon hinge', title: 'Sintering', alone: true, startAt: Date.now() - 1e9, durMs: 1000, doneMs: 0, stopIdx: 0, stopKey: 'sls', floor: 4 };
      w.cycles = [rec];
      const ok = await wsCollectCycle(rec);
      globalThis.__sls = JSON.stringify({ ok, calls, pallet: says.filter(s => /pallet at P\\/D/.test(s)), unstored: state.unstoredItems, kept: w.kept['an sls-printed nylon hinge'] || 0,
        polyHeavy: wsHeavyMade(WORKSHOP_MACHINES.polyjet, {}), slsHeavy });
    })()`);
    const r = JSON.parse(ctx.__sls);
    assert.equal(r.ok, true);
    assert.equal(r.slsHeavy, false, 'the nylon part goes down the stair in his hands');
    assert.equal(r.polyHeavy, false, 'the PolyJet part goes down the stair in his hands');
    assert.equal(r.pallet.length, 1, 'onto the pallet once, at the end of the last stop');
    assert.match(r.pallet[0], /SLS-printed nylon hinge is too heavy for the stair: onto the pallet at P\/D E\d/);
    assert.equal(r.calls.length, 1);
    assert.match(r.calls[0].pd, /^E\d$/);
    assert.deepEqual(r.unstored, [], 'not on the hand-carried Storehouse run');
    assert.equal(r.kept, 1, 'kept in the Workshop, on its pallet in the hangar');
  });
});
