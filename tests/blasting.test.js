'use strict';

// js/blasting.js road clearing: trees on a new road's line are felled one by one by the dozer, never all at once
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  runInCtx(ctx, `
    state.worldEdits = [];
    state.speechBubble = '';
    var RW_LANE_UNITS = 4;
    var baseCleared = 0;
    var RW_STEP_RUN = { clear: async () => { baseCleared++; return true; } };
    var vehicleMeshes = {};
    var log = [];
    var dozer = null;
    var valleyTrees = [
      { id: 't-far', x: 30, z: 0.5, group: { rotation: { x: 0, z: 0 } } },
      { id: 't-near', x: 10, z: -0.5, group: { rotation: { x: 0, z: 0 } } },
      { id: 't-off', x: 20, z: 12, group: { rotation: { x: 0, z: 0 } } },
      { id: 't-house', x: 20, z: 0, hosting: true, group: { rotation: { x: 0, z: 0 } } }
    ];
    function rwEdit() { return { x: 0, z: 0, toX: 40, toZ: 0 }; }
    function rwGearOwned(k) { return k === 'dozer' ? dozer : null; }
    function rwSay() {}
    async function keloTween(ms, fn) { fn(1); }
    async function driveVehicle(v, to) { log.push('drive ' + to.x.toFixed(1)); v.x = to.x; v.z = to.z; return true; }
    function removeValleyTree(id) { log.push('fell ' + id); valleyTrees.find(t => t.id === id).removed = true; }
    function renderEdit() {}
    function savePersistentBrainState() {}
  `);
  loadScript(ctx, 'js/blasting.js');
  return ctx;
}

describe('blasting: clearing trees on a new road line', () => {
  it('the dozer drives up to each tree in turn before it goes; off-line and treehouse trees stay', async () => {
    const ctx = setup();
    runInCtx(ctx, `dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0 }`);
    const ok = await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blasts: [], width: 4 } })`);
    assert.equal(ok, true);
    const r = runInCtx(ctx, `({ log, edits: state.worldEdits.map(e => e.treeId), base: baseCleared })`);
    assert.deepEqual([...r.log], ['drive 6.0', 'fell t-near', 'drive 26.0', 'fell t-far']);
    assert.deepEqual([...r.edits], ['t-near', 't-far']);
    assert.equal(r.base, 1);
  });

  it('without a dozer no tree is removed', async () => {
    const ctx = setup();
    await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blasts: [], width: 4 } })`);
    const r = runInCtx(ctx, `({ log, edits: state.worldEdits.length, removed: valleyTrees.filter(t => t.removed).length })`);
    assert.deepEqual([...r.log], []);
    assert.equal(r.edits, 0);
    assert.equal(r.removed, 0);
  });
});

describe('blasting: the dozer at each tree', () => {
  it('he is in the cab while it pushes the tree over, and climbs out after', async () => {
    const ctx = setup();
    runInCtx(ctx, `dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0 }; state.riding = null; var ridingInTween = []; keloTween = async (ms, fn) => { fn(1); ridingInTween.push(state.riding); };`);
    await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blasts: [], width: 4 } })`);
    const r = runInCtx(ctx, `({ during: ridingInTween, after: state.riding, rotY: dozer.rotY })`);
    assert.ok(r.during.length > 0);
    assert.ok(r.during.every(x => x === 'dz'), 'riding the dozer during every step of the push');
    assert.equal(r.after, null);
    assert.ok(Math.abs(r.rotY) < 1e-6, 'facing along the road line (+x)');
  });

  it('a tree the dozer cannot reach from either side is felled by hand, not left to stall the road', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0 };
      driveVehicle = async (v, to) => { log.push('drive ' + to.x.toFixed(1)); if (Math.abs(to.x - 6) > 0.01 && Math.abs(to.x - 14) > 0.01) { v.x = to.x; v.z = to.z; } return true; };
      var chopTree = async (x, z) => { log.push('axe ' + x); valleyTrees.find(t => t.x === x && t.z === z).removed = true; return true; };
    `);
    const ok = await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blasts: [], width: 4 } })`);
    assert.equal(ok, true);
    const r = runInCtx(ctx, `({ log, edits: state.worldEdits.map(e => e.treeId) })`);
    assert.deepEqual([...r.log], ['drive 6.0', 'drive 14.0', 'axe 10', 'drive 26.0', 'fell t-far']);
    assert.deepEqual([...r.edits], ['t-far']);
  });

  it('a broken-down dozer: the step waits and says why', async () => {
    const ctx = setup();
    runInCtx(ctx, `dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0, broken: { why: 'a flat battery' } }`);
    const ok = await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blasts: [], width: 4 } })`);
    assert.equal(ok, false);
    assert.match(runInCtx(ctx, `state.speechBubble`), /broken down/);
    assert.equal(runInCtx(ctx, `log.length`), 0);
  });
});
