'use strict';
// scripts/affected-tests.mjs picks the tests that go through a whole folder of models when one of them, or its Blender script, changes (BUG-555:
// tests/vehicle-holds and tests/vehicle-budget were red for days, nobody ran them).
const { it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), { execFileSync } = require('node:child_process');
const list = f => execFileSync(process.execPath, [path.join(__dirname, '../scripts/affected-tests.mjs'), '--list', '--files=' + f], { encoding: 'utf8' });
for (const f of ['assets/models/vehicles/crusher.glb', 'tools/blender/vehicles/crusher.py', 'tools/blender/vehicles/vkit.py']) it(f + ' picks the budget and the holds', () => {
  const out = list(f); for (const t of ['vehicle-budget', 'vehicle-holds']) assert.ok(out.includes(`tests/${t}.test.js`), t + ' not picked:\n' + out);
});
it('a model elsewhere does not', () => assert.ok(!list('assets/models/items/no-such.glb').includes('tests/vehicle-budget')));
// (scripts/la-rest-pairs.cjs set the graphics level by itself: tests/graphics-level-names, which reads every script, was picked by no round, 2026-12-31)
it('a measuring script picks what goes through the whole folder of them, and a game script does not for that', () => {
  assert.ok(list('scripts/la-rest-pairs.cjs').includes('tests/graphics-level-names.test.js')); assert.ok(list('scripts/no-such.cjs').includes('tests/graphics-level-names.test.js')); assert.ok(!list('docs/no-such.md').includes('graphics-level-names'));
});
