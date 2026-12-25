'use strict';
// js/farm.js farmGo: a walk goes on after he has put on his snowshoes on the way; one that is really taken from him still ends
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'farm.js'), 'utf8'), i = src.indexOf('async function farmGo('), body = src.slice(i, src.indexOf('\n    }\n', i) + 7);
const walk = (seeing, takes) => {   // a clock of its own: 250 ms a look
  let now = 0; const state = { botPos: { x: 0, z: 0 }, targetPos: null, riding: null }, goal = { x: 20, z: 0 };
  const tick = () => { const busy = takes(now); if (busy) state.targetPos = { x: 0, z: 1 }; else if (state.targetPos.x === goal.x || seeing) { state.targetPos = seeing ? { ...goal } : state.targetPos; state.botPos.x = Math.min(20, state.botPos.x + 0.6); } };
  const st = (f, ms) => { now += ms; tick(); setImmediate(f); };
  return new Function('state', 'setTimeout', 'Date', 'farmImplState', 'keloSeeingTo', 'farmWayCard', body + '; return farmGo({ x: 20, z: 0 }, 100000);')(state, st, { now: () => now }, {}, () => seeing && takes(now), () => {});
};
test('ten seconds at his bindings do not end the walk', async () => assert.equal(await walk(true, t => t > 1000 && t < 11000), true));
test('ten seconds of another target do', async () => assert.equal(await walk(false, t => t > 1000 && t < 11000), false));
