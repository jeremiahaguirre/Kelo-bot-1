'use strict';
// js/farmmodels.js: the farmhouse's porch and the step before it are a floor he walks on, no rise higher than he steps (BUG-447)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('from the yard over the step on to the porch and to the wall; beside it and before the house is done only the ground', () => {
  const r = JSON.parse(loadBundle().run(`(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; getAnalyticalGroundHeight = getIslandGroundHeight = () => 1.3; siteTileHeightAt = () => null; const h = farmBuildingRect('farmhouse'), up = (x, d) => +(keloFloorAt(x, h.z + h.hd + d) - 1.3).toFixed(3);
    const line = () => [7, 4.1, 2, 0.2].map(d => up(h.x, d)), before = line(); state.farm.buildings.farmhouse = { stage: 'done' }; return JSON.stringify({ before, line: line(), beside: up(h.x + h.hw, 2), foot: SOLID.FOOT }); })()`));
  assert.deepEqual(r.before, [0, 0, 0, 0]); assert.deepEqual(r.line, [0, 0.285, 0.57, 0.57]); assert.equal(r.beside, 0);
  for (let i = 1; i < r.line.length; i++) assert.ok(r.line[i] - r.line[i - 1] < r.foot);
});
it('by the porch he goes round it on the grass; from its end beside the house he is not sent back to its step', () => {
  const r = JSON.parse(loadBundle().run(`(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; state.riding = null; state.farm.buildings.farmhouse = { stage: 'done' };
    const at = (x, z) => { const h = farmBuildingRect('farmhouse'); return { x: h.x + x * FARM_U, z: h.z + z * FARM_U }; }, over = (a, b) => farmOverPorch(at(...a), at(...b));
    farmHouseOpen = () => true; const home = p => farmHouseWay(at(...p), at(20, 30)) !== null; farmHouseSearch = () => []; farmPathInside = () => [];
    return JSON.stringify({ over: [over([-8, 7], [8, 7]), over([-8, 9.5], [8, 9.5]), over([-8, 9.5], [8, 5.5]), over([0, 9.5], [0, 6]), over([0, 12], [9, 12])], home: [home([0, 0]), home([0, 7]), home([5.5, 6]), home([6.6, 6]), home([0, 9])] }); })()`));
  assert.deepEqual(r.over, [true, false, true, false, false]); assert.deepEqual(r.home, [true, true, false, false, false]);
});
