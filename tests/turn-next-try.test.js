'use strict';
// js/manoeuvre.js manPose: a search that found no way into the bay is followed by what else there is to try, however long it took. Tried only
// after a search that failed within one slice of 12 ms, it hung on the machine's speed: the bulldozer gave up its turn and never came home.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = (quick, next) => { const { run } = loadBundle(); return JSON.parse(run(`(() => { state.riding = 'v'; drvRiding = () => ({ len: 8, half: 2 }); manRememberFailed = () => {}; currentPathKey = 'k'; let asked = 0;
  const T = [{ x: 1, z: 2, h: 0.5, rev: false }], N = [{ x: 1, z: 2, h: 0.5, rev: false }]; T.pending = { step: () => ({ done: true, traj: null, failed: true, quick: ${quick} }) }; T.from = T[0]; T.goal = { x: 9, z: 9 };
  T.next = ${next} === null ? null : () => { asked++; if (${next}) manState.traj = N; return ${next}; }; Object.assign(manState, { traj: T, i: 0, s: 0, v: 0, pause: 0, rider: 'v' });
  const p = manPose(1 / 30); return JSON.stringify([asked, manState.traj === N, p && [p.x, p.z, p.v], currentPathKey]); })()`)); };
it('a slow search that fails is followed by the next thing to try, as a quick one is', () => {
  for (const quick of [true, false]) assert.deepEqual(play(quick, true), [1, true, [1, 2, 0], 'k'], `quick ${quick}`);
});
it('with nothing else to try the way is looked for again after a slow one', () => {
  assert.deepEqual(play(false, false), [1, false, null, '']); assert.deepEqual(play(false, null), [0, false, null, '']);
});
