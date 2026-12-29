'use strict';

// Where he never arrived nothing counts as done: casting in the plant yard, picking flowers, cooking an order at the stove
// and reading at NetNode (js/shopmaker.js) all stop when the walk there gave up.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { createGameContext, runInCtx, getState } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/shopkeeping.js', 'js/signs.js', 'js/machinemodels.js', 'js/workshopbuilding.js', 'js/machines.js', 'js/shopmaker.js'],
    { THREE, performance: { now: () => Date.now() * 200 }, setInterval: () => 0, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 1)) });
  runInCtx(ctx, `
    function savePersistentBrainState() {} function renderAllUI() {} function showToast() {} function refreshTerrainAround() {}
    function getAnalyticalGroundHeight() { return 0; }
    var scene = new THREE.Scene(), PASTIME_SPOTS = { stove: { x: 5, z: 5 } }, asked = [], queued = 0;
    walkThere = async (spot, what) => { asked.push([spot.x, spot.z, what]); return false; };
    waitForArrival = async () => { throw new Error('a walk whose end nobody looks at'); };
    doWhenFree = () => { queued++; };
    state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = state.isBrowsing = false;
    state.diaryEntries = []; state.belongings = [];
  `);
  return { state: getState(ctx), run: code => runInCtx(ctx, code) };
}
const idle = s => assert.deepEqual([s.isBusy, s.isPracticing, s.isBrowsing], [false, false, false]);

describe('a maker\'s walk that gave up', () => {
  it('casting: no form, no ready-mix used, the order waits', async () => {
    const g = setup();
    g.run(`var used = 0; readyMixName = () => 'Ready-mix'; useReadyMixFor = () => { used++; }; runBatchPlant = async () => true; groundworkReady = () => true; plantSpot = () => ({ x: 40, z: 40 }); castYardReady = async () => ({ stand: { x: 40, z: 40 }, heap: null });`);   // (the yard with the form is there; without its models he does not start at all)
    assert.equal(await g.run(`makerCastRun({ make: 'planter', product: 'A concrete planter' })`), 'blocked');
    assert.equal(g.run('used'), 0);
    assert.equal((g.state.makerCastings || []).length, 0);
    assert.equal(g.run('asked.length'), 1);
    assert.equal(g.run(`(() => { const o = { status: 'making' }; makerOrderAfterRun(o, 'blocked'); return o.status; })()`), 'waiting');
    idle(g.state);
  });
  it('flowers: the vase holds nothing', async () => {
    const g = setup();
    g.run(`growthOf = () => 1; fetchFromStorehouse = async () => true; state.worldEdits = [{ type: 'plant', kind: 'flowers', x: 3, z: 4 }]; state.unstoredItems = [];`);
    assert.equal(await g.run(`arrangeFlowersIn('A glass vase')`), 'blocked');
    assert.equal(g.run(`Boolean(makerState().makerUses['a glass vase'])`), false);
    assert.equal(g.state.diaryEntries.length, 0);
    idle(g.state);
  });
  it('cooking: no ingredient used, the order stays ready and is tried again after a while, not at once', async () => {
    const g = setup();
    g.run(`var ate = 0; foodIngredientOwned = () => 'Eggs'; useUpItem = () => { ate++; }; forgetItem = () => { ate++; }; foodState().push({ id: 'f1', dish: 'omelette', for: 'Ada', status: 'ready', ingredients: [{ re: 'egg' }] });`);
    assert.equal(await g.run(`cookFoodOrder('f1')`), 'blocked');
    assert.equal(g.run('ate'), 0);
    assert.equal(g.run('foodState()[0].status'), 'ready');
    g.run('foodTick()');
    assert.equal(g.run('queued'), 0);
    g.run('foodState()[0].retryAt = Date.now() - 1; foodTick()');
    assert.equal(g.run('queued'), 1);
    idle(g.state);
  });
  it('an idea: nothing read, nothing ordered', async () => {
    const g = setup();
    g.run(`var read = 0; makerFetchArticle = async () => { read++; return null; };`);
    assert.equal(await g.run(`makerIdeaFromInternet('Bowl')`), 'blocked');
    assert.equal(g.run('read'), 0);
    idle(g.state);
  });
});
