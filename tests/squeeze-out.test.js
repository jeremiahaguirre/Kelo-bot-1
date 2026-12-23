'use strict';
// BUG-71: shut in between the house wall and a bush (0.83 u left, he needs 1.1), every walk ended with "no path"
// before its first step, for good. He edges out sideways through a gap he fits, step by step, and walks on.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// The house's west wall posts, and a bush beside him (the spot he was found at: -14.25, -12.57)
const WALL = Array.from({ length: 14 }, (_, i) => ({ x: -13.7, z: -9 - i * 0.45, r: 0.32 }));
function walk(obstacles, from, to, secs = 40) {
  const { ctx, run } = loadBundle();
  ctx.renderAllUI = () => {};
  run(`worldObstacles = ${JSON.stringify(obstacles)}; obstacleVersion++; state.riding = null; state.walkBlocked = null; state.targetPos = ${JSON.stringify(to)};
    pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS);`);
  return JSON.parse(run(`(() => {
    const p = ${JSON.stringify(from)}, to = ${JSON.stringify(to)}, dt = 1 / 30;
    let step = 0, tight = 9, t = 0;
    for (; t < ${secs} && Math.hypot(p.x - to.x, p.z - to.z) > 0.3 && !state.walkBlocked; t += dt) {
      const [dx, dz] = nextPathDirection(p.x, p.z, to, dt), was = { ...p }, v = Math.min(3 * dt, Math.hypot(p.x - to.x, p.z - to.z));
      p.x += dx * v; p.z += dz * v;
      pushOutOfObstacles(p, to);
      step = Math.max(step, Math.hypot(p.x - was.x, p.z - was.z));
      if (t > 0.1) tight = Math.min(tight, ...worldObstacles.map(o => obstacleProbe(o, p.x, p.z).d));
    }
    return JSON.stringify({ gap: Math.hypot(p.x - to.x, p.z - to.z), step, tight, why: state.walkBlocked && state.walkBlocked.why, squeezing: Boolean(typeof walkSqueezeTo !== 'undefined' && walkSqueezeTo) });
  })()`));
}

test('beside the wall with a bush on the other side he gets out and arrives', () => {
  for (const bushes of [[{ x: -15.6, z: -12.57, r: 0.75 }], [{ x: -15.55, z: -12.9, r: 0.75 }, { x: -15.2, z: -11.4, r: 0.75 }]]) {
    const r = walk([...WALL, ...bushes], { x: -14.25, z: -12.57 }, { x: -20, z: -8 });
    assert.equal(r.why, null, JSON.stringify(r));
    assert.ok(r.gap <= 0.3, `arrived: ${r.gap}`);
    assert.ok(r.tight >= 0.2, `never into the wall or a bush: ${r.tight}`);
    assert.ok(r.step < 0.35, `no jump: ${r.step} u in a step`);
    assert.equal(r.squeezing, false, 'his full width again afterwards');
  }
});

// BUG-322: behind the Workshop, 0.4 off its wall with a rack of drawn things on the other side, open ground at the strip's end
test('along a wall with drawn things beside him he goes out by the end, never between their legs', () => {
  const wall = { x: 0, z: -9.6, hw: 6, hd: 0.3, rot: 0, r: 6.1 }, rack = [];
  for (let x = -5.8; x <= 2.5; x += 0.5) for (const z of [-8.58, -7.6]) rack.push({ x, z, r: -0.25, drawn: true });
  for (let x = -5.8; x <= 2.5; x += 0.25) rack.push({ x, z: -7.2, r: -0.25, drawn: true });
  for (let z = -9.6; z <= -7; z += 0.25) rack.push({ x: -6, z, r: 0.3 });
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { worldObstacles = ${JSON.stringify([wall, ...rack])}; obstacleVersion++; state.riding = null; pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS);
    const from = { x: 0, z: -8.9 }, way = pathSqueezeOut(from, { x: 0, z: -2 }); if (!way) return '{"none":true}'; const n = way.findIndex(q => q.x === walkSqueezeTo.x && q.z === walkSqueezeTo.z) + 1; let legs = 9, a = from;
    for (const b of way.slice(0, n)) { for (let k = 1; k <= 40; k++) { const x = a.x + (b.x - a.x) * k / 40, z = a.z + (b.z - a.z) * k / 40; for (const o of worldObstacles) if (o.drawn) legs = Math.min(legs, obstacleProbe(o, x, z).d); } a = b; }
    return JSON.stringify({ n, legs, end: way[n - 1].x }); })()`));
  assert.ok(!r.none, 'a way out'); assert.ok(r.end > 2.5, `by the strip's end: ${r.end}`); assert.ok(r.legs > 0.5, `his whole body clear of what is drawn: ${r.legs}`); assert.ok(r.n <= 5, `straight, not step by step: ${r.n} turns`);
});

test('really shut in, or at a fence he can walk along: he still says there is no way', () => {
  const ring = Array.from({ length: 16 }, (_, i) => ({ x: 1.2 * Math.cos(i * Math.PI / 8), z: -9 + 1.2 * Math.sin(i * Math.PI / 8), r: 0.3 }));
  assert.equal(walk(ring, { x: 0, z: -9 }, { x: 8, z: -9 }).why, 'no-path');
  // posts 0.7 u apart round a yard he is inside: wide enough to edge through, but it is a fence
  const fence = [];
  for (let s = -5; s <= 5; s += 1.1) fence.push({ x: s, z: -14, r: 0.2 }, { x: s, z: -4, r: 0.2 }, { x: -5, z: -9 + s, r: 0.2 }, { x: 5, z: -9 + s, r: 0.2 });
  assert.equal(walk(fence, { x: 0, z: -9 }, { x: 12, z: -9 }).why, 'no-path');
});

test('a finished piece is set down where it leaves him a way past', () => {
  const { run } = loadBundle();
  run(`worldObstacles = [{ x: 0, z: 4, r: 1 }];`);
  const at = yaw => JSON.parse(run(`JSON.stringify((y => [Math.sin(y) * 1.7, Math.cos(y) * 1.7])(setDownHeading({ x: 0, z: 0 }, ${yaw})))`));
  const [x, z] = at(0);
  assert.ok(Math.hypot(x, z - 4) - 1 - 1 >= 1.1, 'room for him between the piece and what stands ahead');
  assert.deepEqual(at(Math.PI).map(v => Math.round(v * 10) / 10), [0, -1.7], 'open ground: straight ahead');
});

test('something he stood within turns solid as he goes elsewhere: he walks out of it, never shoved out in one frame', () => {
  const { ctx, run } = loadBundle();
  ctx.renderAllUI = () => {};
  const r = JSON.parse(run(`(() => { worldObstacles = [{ x: 0, z: 0, r: 1 }]; obstacleVersion++; state.riding = null; state.botPos = { x: 0.9, z: 0.1 }; state.targetPos = { x: 9, z: 0 };
    let most = 0; const dt = 1 / 30; for (let i = 0; i < 240; i++) { const w = { ...state.botPos }; keloLocomote(Math.hypot(9 - w.x, w.z), dt, i * dt); most = Math.max(most, Math.hypot(state.botPos.x - w.x, state.botPos.z - w.z)); }
    return JSON.stringify({ most, d: obstacleProbe(worldObstacles[0], state.botPos.x, state.botPos.z).d, x: state.botPos.x }); })()`));
  assert.ok(r.most < 0.28, 'a step at most: ' + r.most);
  assert.ok(r.d > 0.5 && r.x > 1.5, JSON.stringify(r));
});

test('beyond the planning grid, close against his parked bicycle: a step round it, not 22 u down the road and back', () => {
  const { run } = loadBundle(), bike = [];
  for (let x = 91.1; x <= 93; x += 0.25) bike.push({ x, z: -22, r: -0.25, drawn: true });
  const r = JSON.parse(run(`(() => { worldObstacles = ${JSON.stringify(bike)}; obstacleVersion++; state.riding = null; pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS);
    const from = { x: 91.66, z: -21.57 }, to = { x: 91.65, z: -23.9 }, way = findPath(from, to); return JSON.stringify({ off: pathOffGrid(from), partial: currentPathPartial, way, len: pathLength(from, way) }); })()`));
  assert.ok(r.off, 'the place is beyond the grid'); assert.equal(r.partial, false);
  assert.ok(r.len < 7, `${r.len.toFixed(1)} u for 2.3: ${JSON.stringify(r.way)}`);
});
