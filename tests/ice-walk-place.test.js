'use strict';
// js/weather.js iceWalkX: on the ice he walks and skates west of the dock, never between the boats frozen in at it
const { test } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./bundle-sandbox').loadBundle();
test('every place on the ice is clear of the berths and the pier', () => {
  const r = JSON.parse(run(`JSON.stringify((() => { const out = []; for (let x = -30; x <= 30; x += 0.5) for (let i = 0; i < 5; i++) out.push(iceWalkX(x)); return { min: Math.min(...out), max: Math.max(...out), dock: Math.min(...DOCK_SLOTS.map(q => q[0])) }; })())`));
  assert.ok(r.min >= -18 && r.max <= r.dock - 4, JSON.stringify(r));
});
