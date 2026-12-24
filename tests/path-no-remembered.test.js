'use strict';

// BUG-258: a place he can't get to was searched for over the whole grid, and the fine one, each time he tried again from the spot
// where he had stopped. The same question on foot with everything standing as it stood is answered from memory (js/scene.js findPath);
// anything put down, taken away or moved, another place, a ride or half a minute, and it is looked for again.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('a way there is none of', () => {
  it('is looked for once, and again as soon as anything is different', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0; if (typeof invalidatePathCache === 'function') invalidatePathCache();
      const to = { x: 10, z: 20 }, from = { x: -5, z: 20 }, wall = (x, z, hw, hd) => ({ x, z, hw, hd, r: Math.hypot(hw, hd), rot: 0 });
      const gate = wall(7, 20, 0.3, 3.3);
      worldObstacles.push(gate, wall(13, 20, 0.3, 3.3), wall(10, 17, 3.3, 0.3), wall(10, 23, 3.3, 0.3));
      let n = 0; const real = findPathNow; findPathNow = (a, b) => { n++; return real(a, b); };
      let clock = 1000; performance.now = () => clock; state.riding = null;
      const ask = (a = from, b = to) => { n = 0; currentPathPartial = false; const way = findPath({ ...a }, { ...b }); return { n: n > 0, shut: currentPathPartial, way: JSON.stringify(way) }; };
      const out = { first: ask(), again: ask() };
      const p = findPath(from, to); p.length = 0; out.kept = ask();   // (the walker takes its way apart as he goes)
      out.spot = ask({ x: -5.2, z: 20 }); out.late = (clock += 31000, ask());
      gate.x = 7.2; out.moved = ask(); gate.x = 7; ask();
      worldObstacles.shift(); out.open = ask(); out.openAgain = ask();
      return JSON.stringify(out);
    })()`));
    assert.ok(r.first.n && r.first.shut, 'shut in: ' + JSON.stringify(r.first));
    assert.deepEqual({ ...r.again, n: true }, r.first); assert.equal(r.again.n, false);
    assert.deepEqual(r.kept, r.again);
    for (const k of ['spot', 'late', 'moved']) assert.ok(r[k].n && r[k].shut, k);
    assert.ok(!r.open.shut && r.open.n && r.openAgain.n, 'the gate gone, he goes in');
  });
});
