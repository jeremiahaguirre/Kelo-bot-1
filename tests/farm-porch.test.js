'use strict';
// js/farmmodels.js: the farmhouse's porch and the step before it are a floor he walks on, no rise higher than he steps (BUG-447)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('from the yard over the step on to the porch and to the wall; beside it and before the house is done only the ground', () => {
  const r = JSON.parse(loadBundle().run(`(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; getAnalyticalGroundHeight = getIslandGroundHeight = () => 1.3; siteTileHeightAt = () => null; const h = farmBuildingRect('farmhouse'), up = (x, d) => +(keloFloorAt(x, h.z + h.hd + d) - 1.3).toFixed(3);
    const line = () => [7, 4.1, 2, 0.2].map(d => up(h.x, d)), before = line(); state.farm.buildings.farmhouse = { stage: 'done' }; return JSON.stringify({ before, line: line(), beside: up(h.x + h.hw, 2), foot: SOLID.FOOT }); })()`));
  assert.deepEqual(r.before, [0, 0, 0, 0]); assert.deepEqual(r.line, [0, 0.285, 0.57, 0.57]); assert.equal(r.beside, 0);
  for (let i = 1; i < r.line.length; i++) assert.ok(r.line[i] - r.line[i - 1] < r.foot);
});
