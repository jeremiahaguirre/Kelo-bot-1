'use strict';
// BUG-523: a hole he dug in winter lay below the lake's level and counted as its ice: he never got out of it again
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('out of his own hole he walks, onto the unchecked ice he does not', () => {
  const { run } = loadBundle();
  assert.deepEqual(JSON.parse(run(`JSON.stringify((() => { lakeFrozen = () => true; iceTesting = false; iceKnownSafeNow = () => false; laIsAway = () => false; farmInSite = () => false; state.riding = null; state.isPracticing = true; lastIceEdgeNote = Date.now(); renderAllUI = () => {};
    waterDepthAt = p => (p.z < -30 ? 0.5 : p.z > 15 ? 1 : 0); state.digSites = [{ x: -16.5, z: -33.2, depth: 1.6 }];
    const hole = { x: -17.3, z: -33.1 }, shore = { x: 0, z: 14.9 }, ice = { x: 0, z: 15.1 }; const r = [iceStepBlocked(hole, hole), iceStepBlocked(hole), iceStepBlocked(ice, shore), iceStepBlocked(shore, { x: 0, z: 14.8 })]; state.digSites = []; r.push(iceStepBlocked(hole, hole), iceStepBlocked(hole, shore)); return r; })())`)), [false, false, true, false, false, true]);
});
