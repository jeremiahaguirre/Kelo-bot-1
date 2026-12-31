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

test('at the tap he stands clear of the beds with a way out, beside the stream, within reach of its lever', () => {
  // (the beds stop him within 1 unit, js/scene.js, and he is about 0.35 wide each side)
  for (const b of beds) assert.ok(Math.hypot(S.x - b.x, S.z - b.z) > 1.35 + 0.3, `bed at ${b.x},${b.z}`);
  const d = Math.hypot(S.x - tap.x, S.z - tap.z);
  assert.ok(d > 0.7 && d < 1.2, 'reach ' + d);
  // (the can lies along his front: before the tap its spout went through the post)
  assert.ok(Math.abs(Math.abs(Math.sin(S.face)) - 1) < 0.01 && Math.sign(tap.x - S.x) === Math.sign(Math.sin(S.face)), 'along the tap\'s front');
});

// The stream ended 12 cm short of the can, against its side
test('the water falls into the open half of the can, on the tap\'s side of its handle', () => {
  const U = 1.6, G = JSON.parse(/const PC_UNDER_TAP = (\{[^}]*\})/.exec(src)[1].replace(/(\w+):/g, '"$1":')), v = 0.3, n = Math.hypot(0.4, 0.35), vy = v * 0.4 / n, vz = v * 0.35 / n;
  assert.match(src, /speed: 0\.3, .*stream:/);
  const at = up => { const h = 1.47 - 0.08 - up * U, t = (Math.sqrt(vy * vy + 13 * h) - vy) / 6.5; return 0.3 + vz * t; };   // (how far out from the post, at a height over the can's foot in metres)
  const x = -G.along / U;   // (along the can from its middle, + to its spout)
  for (const up of [0.26, 0.12]) { const y = (at(up) - G.out) / U, r = Math.hypot(x / (0.096 * 1.15), y / (0.096 * 0.85)); assert.ok(r < 0.85, `inside its wall ${up} m up: ${r.toFixed(2)}`); assert.ok(x < -0.01, 'in the open half'); }
  assert.ok((at(0.36) - G.out) / U < -0.012, 'clear of the handle\'s arch');
});
