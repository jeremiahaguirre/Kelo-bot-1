'use strict';
// BUG-548: on the farm lane's second stretch he got off the grader, which stood before the gate, to walk to the truck that stood in its place already, and never came past it
const { test } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('a machine that stands where it is wanted is left alone; the other one is driven', async () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/farm.js'), 'utf8'), line = src.match(/const there = (async \(v, q, speed\) => .*?);\n/)[1];
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { const went = []; farmDrive = async v => { went.push(v.id); return true; }; const there = ${line}; state.riding = 'grader'; state.botPos = { x: 0, z: 0 };
    const a = await there({ id: 'truck', x: 351, z: -36 }, { x: 350, z: -37 }), b = await there({ id: 'grader', x: 0, z: 0 }, { x: 1, z: 0 }), c = await there({ id: 'truck', x: 75, z: -161 }, { x: 350, z: -37 }); return JSON.stringify([a, b, c, went]); })()`));
  assert.deepEqual(r, [true, true, true, ['grader', 'truck']]);
});
