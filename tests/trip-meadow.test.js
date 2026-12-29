'use strict';
// js/trips.js: "somewhere" with a motor is the meadow's west side on West Road, out of where no vehicle goes; a bike and what flies keep the spot by the cafe.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

it('a trip to anywhere never ends at the town\'s edge for what has a motor', () => {
  const { run } = loadBundle(), r = JSON.parse(run(`JSON.stringify(['pickup', 'dump truck', 'mixer', 'grader', 'combine', 'excavator', 'bike', 'helicopter'].map(k => { const d = tripDestination(null, k), T = TOWN_NO_VEHICLES; return [k, T.minX - d.x, d.label]; }))`));
  for (const [k, away, label] of r) { assert.equal(label, 'the meadow'); if (k !== 'bike' && k !== 'helicopter') assert.ok(away > 16, k + ' ' + away); else assert.ok(away < 5, k + ' ' + away); }
});
