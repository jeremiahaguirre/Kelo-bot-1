'use strict';
// The farm's tools in their rows are in his way on foot, as parked machines are (js/machinepark.js): he brushed 7.5 cm into the mower's wheel on his way
// to the tractor. Not the one that hangs on a machine, and none while he drives: the driving has its own look at them.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/vehicles.js', 'js/roadworks.js', 'js/machinepark.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'],
  { sleep: () => Promise.resolve(), setInterval: () => 0, KELO_RADIUS: 0.6, currentPathPartial: false });
runInCtx(ctx, `var worldObstacles = [{ x: 0, z: 0, r: 1 }], obstacleVersion = 0, obstacleBox = (x, z, hw, hd, extra = {}) => ({ x, z, hw, hd, rot: 0, r: Math.hypot(hw, hd), ...extra }), addObstacle = l => { worldObstacles = worldObstacles.concat(l); obstacleVersion++; };
  state.vehicles = []; state.riding = null; state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] };
  for (const k of ['mower', 'disc', 'mill']) { state.farm.owned[k] = true; farmImplMeshes[k] = { children: [1], position: { x: 0, z: 0 }, userData: { parkBox: { n: 1, dx: 0.2, dz: 0, hl: 2, hw: 1 } } }; }`);
const inWay = () => JSON.parse(runInCtx(ctx, `parkObstaclesFrame(); JSON.stringify(worldObstacles.filter(o => o.parkedMachine).map(o => o.parkedMachine))`)).sort();

describe('the farm\'s tools as he walks', () => {
  it('stand in his way where they are parked, the mill in its shed not among them', () => {
    assert.deepEqual(inWay(), ['farmtool:disc', 'farmtool:mower']);
    const [o, p] = JSON.parse(runInCtx(ctx, `JSON.stringify([worldObstacles.find(o => o.parkedMachine === 'farmtool:mower'), farmImplParkSpot('mower')])`));
    assert.ok(Math.abs(o.x - p.x - 0.2) < 1e-9 && Math.abs(o.z - p.z) < 1e-9 && o.hw === 2 && o.hd === 1);
  });
  it('are looked at once and not in every frame', () => {
    const v = runInCtx(ctx, 'obstacleVersion'); inWay(); inWay();
    assert.equal(runInCtx(ctx, 'obstacleVersion'), v);
  });
  it('not the one that hangs on the tractor; back in its place it is there again', () => {
    runInCtx(ctx, `state.farm.hitch = { impl: 'mower', vid: 'v1' }`); assert.deepEqual(inWay(), ['farmtool:disc']);
    runInCtx(ctx, `state.farm.hitch = null`); assert.deepEqual(inWay(), ['farmtool:disc', 'farmtool:mower']);
  });
  it('none while he drives', () => {
    runInCtx(ctx, `state.riding = 'v1'`); assert.deepEqual(inWay(), []);
    runInCtx(ctx, `state.riding = null`); assert.deepEqual(inWay(), ['farmtool:disc', 'farmtool:mower']);
  });
  it('without a farm nothing is added', () => { runInCtx(ctx, `state.farm = undefined`); assert.deepEqual(inWay(), []); });
});
