'use strict';
// The cattle touch nothing: the herd lives by the game's own frames, on both farms, by day and by night, and twice a second the drawn skin of every one is held against
// the barn's fittings and against every other: nothing more than 2 cm in anything (tests/cattle-herd-kit.js)
const { test } = require('node:test'), assert = require('node:assert/strict'), { begin, still } = require('./cattle-herd-kit'); const S = still();
const clean = R => { assert.deepEqual(R.table(), []); assert.equal(R.passed(), 0, 'a knot'); };
test('in the barn, night and day: at the feed, at the water, in and out of the stalls, lying', () => {
  const R = begin({ site: 'east', seed: 1, night: true }); R.busy(); R.live(50, S); R.set({ night: false, grazing: false }); R.live(50, S); clean(R);
  for (const k of ['barn feed', 'barn lie', 'barn drink']) assert.ok(R.did[k] > 10, k + ' ' + R.did[k]);
});
test('in for the night and out in the morning, one after another, nobody stuck', () => {
  const R = begin({ site: 'west', seed: 5 }); R.live(5, S); R.set({ night: true }); assert.ok(R.home('barn', S, 200) < 200, R.left.join('\n')); R.busy(); R.live(6, S); R.set({ night: false }); assert.ok(R.home('pen', S, 240) < 240, R.left.join('\n')); clean(R);
});
test('in the pen and on the pasture, turning, grazing, lying down', () => {
  const P = begin({ site: 'east', seed: 4 }); P.live(120, null); clean(P); assert.ok(P.did['pen walk'] > 100);
  const Q = begin({ site: 'west', seed: 3, out: true }); Q.live(60, null); Q.set({ night: true }); Q.live(90, null); clean(Q); assert.ok(Q.did['pasture lie'] > 60, JSON.stringify(Q.did));
});
test('the ruler finds a touch: two in one place', () => {
  const R = begin({ site: 'east', seed: 1 }); R.step(1); const [a, b] = R.big(); b.x = a.x + 0.3; b.z = a.z; b.h = a.h; b.path.length = 0; R.step(0.034); assert.ok(R.look(null) > 0.05);
});
