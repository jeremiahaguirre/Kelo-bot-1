'use strict';
// js/wishfeatures.js wishFeatureActivity: between nine and midnight he lit his fire five times and went to the stove eight times with nothing to cook. The same rest for both lists of an evening
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const B = loadBundle();
test('each of the five once in three hours, whoever picked it; no walk to the stove with nothing to cook', () => {
  const r = JSON.parse(B.run(`(() => { const D = Date.now, R = Math.random; let t = D(); Date.now = () => t; const ran = []; state.activityCooldowns = {}; state.unlockedFeatures = { cooking: {}, campfire: {} };
    for (const f of WISH_FEATURES) { f.run = () => { ran.push(f.key); return true; }; f.ready = () => true; f.chance = () => 1; } let food = null; pastimeRecipe = () => food; Math.random = () => 0.5;
    try { const turn = n => { ran.length = 0; for (let i = 0; i < n; i++) wishFeatureActivity(); return ran.join(); }; const out = []; out.push(turn(20)); food = { meal: 'soup' }; out.push(turn(20)); t += PURSUIT_REST_MS * 0.7; out.push(turn(5)); t += PURSUIT_REST_MS * 0.4; out.push(turn(20).split(',').sort().join());
      state.activityCooldowns = {}; pursuitDone('easy:fire'); food = null; out.push(turn(5)); state.unlockedFeatures = { stars: {} }; out.push(turn(3)); return JSON.stringify(out); } finally { Date.now = D; Math.random = R; } })()`));
  assert.deepEqual(r, ['campfire', 'cooking', '', 'campfire,cooking', '', 'stars,stars,stars']);
});
test('his boat rests three hours whichever way he came to it: off to wade with a boat of his own is a row on the lake too', () => {
  const r = JSON.parse(B.run(`(() => { const D = Date.now, F = findVehicle; let t = D(), boat = { name: 'A rowboat' }; Date.now = () => t; findVehicle = k => (k === 'boat' ? boat : null); state.activityCooldowns = {}; state.knowsLakeDanger = false;
    try { const out = [wadeOpen()]; pursuitDone('ride:boat'); out.push(wadeOpen()); boat = null; out.push(wadeOpen()); boat = {}; t += PURSUIT_REST_MS + 1000; out.push(wadeOpen()); state.knowsLakeDanger = true; out.push(wadeOpen()); return JSON.stringify(out); } finally { Date.now = D; findVehicle = F; } })()`));
  assert.deepEqual(r, [true, false, true, true, false]);
});
