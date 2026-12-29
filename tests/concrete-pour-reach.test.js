'use strict';
// js/plants.js plantTruckReaches (BUG-678): from the plant, past the grid's edge, the planner's way comes back whole although its part in the valley was not
// found. The part in the valley is asked for by itself. And there is a place for a path and for a pad on the plant's own side of the town.
const { test } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
run(`vehicleMeshes.mix = {}; globalThis.asked = []; globalThis.valleyOpen = true; globalThis.T = { id: 'mix', kind: 'mixer', name: 'A concrete mixer truck', x: PATH_MAX_X + 90, z: -57 };
  findPath = (from, to) => { asked.push([from.x, from.z, state.riding]); currentPathPartial = false; if (pathOffGrid(from)) return [{ x: PATH_MAX_X + 1, z: -50 }, { x: 60, z: -30 }, { x: to.x, z: to.z }]; if (valleyOpen) return [{ x: to.x, z: to.z }]; currentPathPartial = true; return [{ x: from.x, z: from.z }]; };`);
test('a way whose part in the valley is shut is no way', () => {
  run(`state.riding = null; state.botPos = { x: 1, z: 2 };`);
  assert.equal(run(`plantTruckReaches(T, { x: -46, z: -7 })`), true); assert.deepEqual(JSON.parse(run('JSON.stringify(asked)')).pop(), [60, -30, 'mix']);
  run('valleyOpen = false'); assert.equal(run(`plantTruckReaches(T, { x: -46, z: -7 })`), false);
  assert.deepEqual(JSON.parse(run('JSON.stringify([state.riding, state.botPos, currentPathPartial])')), [null, { x: 1, z: 2 }, false], 'nothing of the look is left');
});
test('inside the valley one look is enough', () => { run('valleyOpen = true; asked.length = 0; T.x = 60; T.z = -30;'); assert.equal(run(`plantTruckReaches(T, { x: 70, z: -9 })`), true); assert.equal(run('asked.length'), 1); });
test('a path and a pad have a place east of the pass road too, no longer than a load of concrete', () => {
  for (const [k, w] of [['CONCRETE_PATH_SEEDS', 1.2], ['CONCRETE_PAD_SEEDS', 3.6]]) { const L = JSON.parse(run(`JSON.stringify(${k})`)); assert.ok(L.some(s => s[0] > 70), k); for (const [x, z, tx, tz] of L) assert.ok(Math.hypot(tx - x, tz - z) <= (w > 3 ? 3.61 : 12.5), k); }
});
