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

describe('road works: a pass he could not start is not done', () => {
  it('when he cannot get to the machine, the pass returns false, the road stage does not move and no skill is gained', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], {
      setInterval: () => 0, clearInterval: () => {}
    });
    const r = await runInCtx(ctx, `(async () => {
      const e = { id: 'r1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'staked' };
      rwEdit = () => e;
      rwGearOwned = () => ({ id: 'g', name: 'A motor grader' });
      rwRender = () => {};
      rwSetStage = (ed, st) => { ed.stage = st; };
      let skills = 0, drives = 0;
      gainSkill = () => { skills++; };
      driveVehicle = async () => { drives++; return false; };
      const t = { data: {} };
      const res = await rwPass(t, 'grader', 'graded', 'Grading.');
      return { res, drives, skills, prog: e.prog };
    })()`);
    assert.deepEqual({ ...r }, { res: 'unreachable', drives: 1, skills: 0, prog: 0 });
  });
});

describe('road works: paving he could not get to is not laid (review #7)', () => {
  for (const runway of [false, true]) {
    it(`${runway ? 'runway section' : 'road'}: when he cannot get to the paver, no hot mix or aggregate is used and nothing counts as laid`, async () => {
      const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], {
        setInterval: () => 0, clearInterval: () => {}
      });
      const r = await runInCtx(ctx, `(async () => {
        const e = { id: 'r1', x: 0, z: 0, toX: 40, toZ: 0, prog: 0, stage: 'primed' };
        globalThis.HMA_TONNES = 5; rwEdit = () => e; rwRender = () => {}; rwSay = () => {};
        rwGearOwned = k => ({ id: k, name: 'A ' + k });
        hasItem = () => true; hotMixName = () => 'Hot mix asphalt';
        let used = 0, agg = 0, drives = 0;
        useUpItem = () => { used++; }; rwUse = () => { agg++; };
        driveVehicle = async () => { drives++; return false; };
        const J = { runway: ${runway}, hmaDone: 0 };
        const res = await RW_STEP_RUN.pave({ title: 'Road', data: J });
        return { res, used, agg, drives, hma: J.hmaDone };
      })()`);
      assert.deepEqual({ ...r }, { res: 'unreachable', used: 0, agg: 0, drives: 1, hma: 0 });
    });
  }
});
