'use strict';

// BUG-258: a way to a place he cannot reach was searched over the whole grid (45,000 cells) and once more over a fine one:
// 150 to 250 ms in one frame, every few seconds while he went on trying. Now it is asked first which cells hang together
// (js/scene.js pathNearestReached). He still stops at the same point: the nearest one he can get to.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
// a round place walled in by posts he does not fit between, open ground round it
const ring = (gap) => `(() => {
  worldObstacles.length = 0; obstacleVersion++;
  const C = { x: 20, z: -20 };
  for (let k = 0; k < 40; k++) { if (${gap} && k < 5) continue; const a = k / 40 * Math.PI * 2; worldObstacles.push({ x: C.x + Math.cos(a) * 8, z: C.z + Math.sin(a) * 8, r: 0.9 }); }
  obstacleVersion++;
  const from = { x: 0, z: -20 }, path = findPath(from, C), closed = ((pathBufs[pathBufs.length - 1] || {}).closed || []).reduce((a, b) => a + b, 0), partial = currentPathPartial;
  let clear = true, p = from; for (const w of path) { if (!segmentClear(p.x, p.z, w.x, w.z, C)) clear = false; p = w; }
  const e = path[path.length - 1];
  return JSON.stringify({ partial, closed, clear, off: Math.hypot(e.x - C.x, e.z - C.z), n: path.length });
})()`;

describe('no way there (BUG-258)', () => {
  it('walled in: he goes to the nearest point outside, and only a few cells are searched', () => {
    const r = JSON.parse(run(ring(false)));
    assert.equal(r.partial, true);
    assert.ok(r.clear, 'every leg is clear');
    // (the ring's posts stand at 8 u, 0.9 thick, and he needs 0.73 more: 9.63 u from the middle, a cell or so past it)
    assert.ok(r.off > 9.5 && r.off < 10.4, 'he stops right outside the ring: ' + r.off);
    assert.ok(r.closed < 5000, 'cells searched: ' + r.closed);
  });
  it('with a gap in the ring: all the way in', () => {
    const r = JSON.parse(run(ring(true)));
    assert.equal(r.partial, false);
    assert.ok(r.clear && r.off < 0.01 && r.n > 1);
  });
  it('the same cells as the whole search found, the nearest of them given back', () => {
    const r = JSON.parse(run(`(() => {
      let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      let bad = 0, shut = 0;
      for (let t = 0; t < 300; t++) {
        const W = 14, H = 11, N = W * H, b = new Uint8Array(N); for (let i = 0; i < N; i++) b[i] = rnd() < 0.42 ? 1 : 0;
        const start = Math.floor(rnd() * N), goal = Math.floor(rnd() * N); b[start] = 0;
        // (every step he may take, diagonals only between two open cells)
        const seen = new Set([start]), list = [start];
        for (const i of list) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const c = i % W + dc, r = ((i / W) | 0) + dr, n = r * W + c;
          if (c < 0 || r < 0 || c >= W || r >= H || b[n] || seen.has(n) || (dr && dc && (b[((i / W) | 0) * W + c] || b[r * W + i % W]))) continue;
          seen.add(n); list.push(n);
        }
        const h = i => Math.hypot(i % W - goal % W, ((i / W) | 0) - ((goal / W) | 0)), got = pathNearestReached(b, W, H, start, goal, [], h);
        if (seen.has(goal)) { if (got !== null) bad++; } else { shut++; if (got === null || !seen.has(got) || h(got) !== Math.min(...list.map(h))) bad++; }
      }
      return JSON.stringify({ bad, shut });
    })()`));
    assert.equal(r.bad, 0);
    assert.ok(r.shut > 50, 'enough of them had no way: ' + r.shut);
  });
});
