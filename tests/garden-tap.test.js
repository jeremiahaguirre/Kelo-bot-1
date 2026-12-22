'use strict';
// The garden tap (js/plantcare.js): where he stands to fill his can he can also get away from again. Between the two
// beds south of it he was shut in (no way out, the planting never finished, 2026-12-22).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const src = fs.readFileSync(path.join(__dirname, '../js/plantcare.js'), 'utf8');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
const consts = src.split('\n').filter(l => /^const (PC_TAP|PC_TAP_SIDE|PC_BEDS) =/.test(l)).join('\n');
const stand = /pcWalkTo\((\{ x: PC_TAP\.x[^}]+\}), 'the garden tap'\)/.exec(src)[1];
const { S, tap, beds } = JSON.parse(runInCtx(ctx, `(() => { ${consts}\n return JSON.stringify({ S: ${stand}, tap: PC_TAP, beds: PC_BEDS }); })()`));

test('at the tap he stands clear of the beds with a way out, facing it, within reach', () => {
  // (the beds stop him within 1 unit, js/scene.js, and he is about 0.35 wide each side)
  for (const b of beds) assert.ok(Math.hypot(S.x - b.x, S.z - b.z) > 1.35 + 0.3, `bed at ${b.x},${b.z}`);
  const d = Math.hypot(S.x - tap.x, S.z - tap.z);
  assert.ok(d > 0.7 && d < 1.2, 'reach ' + d);
  assert.ok(Math.abs(Math.sin(S.face) - (tap.x - S.x) / d) < 0.01 && Math.abs(Math.cos(S.face) - (tap.z - S.z) / d) < 0.01, 'faces it');
});
