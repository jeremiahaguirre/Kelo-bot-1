'use strict';
// He and the tool he pushes find their way together (js/pushroute.js, BUG-112): the tool's own outline, turned and moved
// exactly as he turns and moves, never goes into a wall. Run on the whole game bundle, a step of 1/60 s at a time.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { run } = loadBundle();
const json = s => JSON.parse(run(`JSON.stringify(${s})`));

// Push `key` from (x, z) facing h to the goal; the deepest any corner or edge of the tool, or he himself, was in something
run(`function pushTrial(key, from, to, boxes, face) {
  worldObstacles = boxes.map(b => obstacleBox(...b)); obstacleVersion++;
  const T = PUSH_TOOLS[key], p = state.botPos = { x: from[0], z: from[1] };
  state.riding = null; state.ridingSpeed = T.pace; pushHeld = { key, tool: T }; pushRoute = null;
  Object.assign(keloMotion, { heading: from[2], speed: 0, lastX: p.x, lastZ: p.z });
  state.targetPos = { x: to[0], z: to[1] };
  pushRouteAim(to[0], to[1], face); if (face === undefined) pushRouteFace = null;
  const out = { deep: 9, me: 9, step: 0, turn: 0, back: 0, secs: 0, slow: 0, none: false }, w = T.wide / 2 * PUSH_U;
  for (let i = 0; i < 60 * 240; i++) {
    const h0 = keloMotion.heading, q = { ...p }, t0 = Date.now(), r = pushRouteStep(keloMotion, p, 1 / 60);
    out.slow = Math.max(out.slow, Date.now() - t0);
    if (!r) { out.none = true; break; }
    const h = keloMotion.heading, s = Math.sin(h), c = Math.cos(h);
    out.step = Math.max(out.step, Math.hypot(p.x - q.x, p.z - q.z)); out.turn = Math.max(out.turn, Math.abs(keloMotionWrap(h - h0)) * 60);
    if (keloMotion.back) out.back += r[2];
    for (const o of worldObstacles) {
      out.me = Math.min(out.me, obstacleProbe(o, p.x, p.z).d - KELO_RADIUS);
      for (let k = 0; k <= 12; k++) for (const e of [-w, 0, w]) { const d = T.hold + T.long * PUSH_U * k / 12; out.deep = Math.min(out.deep, obstacleProbe(o, p.x + s * d + c * e, p.z + c * d - s * e).d); }
    }
    out.secs = i / 60;
    if (!pushRouteOn()) break;
  }
  out.off = Math.hypot(p.x - to[0], p.z - to[1]); out.h = keloMotion.heading; out.pieces = pushRoute && pushRoute.pieces.length;
  return out;
}`);
const trial = (...a) => json(`pushTrial(${a.map(v => JSON.stringify(v) || 'undefined').join(',')})`);
function good(r, what) {
  assert.ok(!r.none, `${what}: a way was found`);
  assert.ok(r.off < 0.05, `${what}: he got there (${r.off})`);
  assert.ok(r.deep > 0, `${what}: the tool ${(-r.deep / 1.6 * 100).toFixed(0)} cm into something`);
  assert.ok(r.me > -0.02, `${what}: he is ${(-r.me / 1.6 * 100).toFixed(0)} cm into something`);
}

for (const key of ['barrow', 'compactor', 'roller']) {
  test(`${key}: set down in a bay, he backs out before he turns`, () => {
    const T = json(`PUSH_TOOLS.${key}`), reach = T.hold + T.long * 1.6;
    // its nose 0.15 u from the back wall, 1.2 u of room to each side wall
    const r = trial(key, [0, 0, 0], [-14, -6], [[0, reach + 0.65, 12, 0.5], [1.7, reach / 2, 0.5, reach / 2], [-1.7, reach / 2, 0.5, reach / 2]]);
    good(r, key);
    assert.ok(r.back > 0.5, `${key}: backed ${r.back} u`);
  });
  test(`${key}: round a building's corner and through a lane`, () => {
    good(trial(key, [0, 0, Math.PI / 2], [12, 10], [[6, 6, 4, 3], [15, 4, 2, 12]]), key);
    const r = trial(key, [0, 0, 0], [20, 14], [[8, 4, 4, 3], [4, 16, 3, 5]]), T = json(`PUSH_TOOLS.${key}`);
    good(r, key);
    assert.ok(r.turn <= T.turn + 0.02, `turned at ${r.turn} rad/s, he manages ${T.turn}`);
  });
  test(`${key}: parked facing the way it has to stand, between two walls`, () => {
    const r = trial(key, [0, 0, 0], [10, 6], [[16.5, 6, 0.5, 6], [10, 10, 6, 0.5]], Math.PI / 2);
    good(r, key);
    assert.ok(Math.abs(Math.sin(r.h) - 1) < 0.01, 'facing ' + r.h);
  });
  test(`${key}: open ground, the pace and the turn he can manage, no long think`, () => {
    const T = json(`PUSH_TOOLS.${key}`), r = trial(key, [0, 0, 0], [30, 12], []);
    good({ ...r, deep: 1, me: 1 }, key);
    assert.ok(r.step < 0.14 * T.pace + 0.01 && r.turn <= T.turn + 0.02, `step ${r.step}, turn ${r.turn}`);
    assert.ok(r.back === 0 && r.secs < 40, `${r.secs} s`);
  });
}

test('from where each waits to its place at home, past the others, the Workshop and the Storehouse', () => {
  const T = json('PUSH_TOOLS'), H = json('PUSH_HOME'), P = json('PUSH_POST'), feet = json('BUILDING_FOOTPRINTS');
  // (a tool standing at p, as js/pushtools.js pushObstacle makes it)
  const stood = (k, p) => { const l = T[k].long * 1.6 / 2, s = Math.sin(p.ry), c = Math.cos(p.ry); return [p.x + s * l, p.z + c * l, Math.abs(s) > 0.5 ? l : T[k].wide * 0.8, Math.abs(s) > 0.5 ? T[k].wide * 0.8 : l]; };
  const walls = [[21.3, -16.8, 0.5, 9], [10, -14.7, 4.2, 2.6], [17.6, 6, 2.16, 0.88]];     // the Workshop, the Storehouse, the pickup table (measured live)
  const behind = (p, d) => [p.x - Math.sin(p.ry) * d, p.z - Math.cos(p.ry) * d];
  assert.ok(feet['push-striper.glb'] && feet['push-sprayer.glb']);
  for (const k in T) {
    const others = at => Object.keys(T).filter(o => o !== k).map(o => stood(o, at[o]));
    const out = trial(k, [...behind(P[k], T[k].hold), P[k].ry], [23.4, -4.8], [...walls, ...others(P)]);
    if (k !== 'pallettruck') good(out, k + ' away from the Post Office');   // (that one is his from the start, it never waits there)
    good(trial(k, [23.4, -4.8, Math.PI], behind(H[k], T[k].hold), [...walls, ...others(H)], H[k].ry), k + ' into its place');
    good(trial(k, [...behind(H[k], T[k].hold), H[k].ry], k === 'pallettruck' ? [10, -29] : [20, -3], [...walls, ...others(H)]), k + ' out of its place');
  }
});

test('shut in, with no way out for the tool: no route, and never a long frame', () => {
  const r = trial('roller', [0, 0, 0], [0, -14], [[0, 5, 6, 0.5], [0, -2.5, 6, 0.5], [2, 0, 0.5, 6], [-2, 0, 0.5, 6]]);
  assert.ok(r.none);
});

// A loaded pallet truck nose first in a lane it cannot turn round in, the goal far behind it
const LANE = `const T = heavyTool({ by: 'pallettruck', w: 0.87, d: 3 }), from = { x: 0, z: 0, h: 0 }, to = { x: -24, z: -34, ry: Math.PI };
  worldObstacles = [obstacleBox(0, 9, 6, 0.5), obstacleBox(2, -5, 0.5, 14), obstacleBox(-2, -5, 0.5, 14)]; obstacleVersion++;`;
test('out of a long lane backwards: found with little searching, and he turns round outside, not walking backwards all the way', () => {
  const r = json(`(() => { ${LANE} const g = pushRoutePlan(T, from, to, to); let s, n = 0; do { s = g.next(); n++; } while (!s.done);
    return { n, end: s.value && s.value[s.value.length - 1], back: s.value ? s.value.reduce((q, p) => q - Math.min(0, p.d || 0), 0) : 0, way: s.value ? s.value.reduce((q, p) => q + Math.abs(p.d || 0), 0) : 0 }; })()`);
  assert.ok(r.end && Math.hypot(r.end.x + 24, r.end.z + 34) < 0.05, 'a way was found');
  assert.ok(r.n < 320, `${r.n} steps of searching`);
  assert.ok(r.back > 25 && r.back < 32, `${r.back.toFixed(0)} of ${r.way.toFixed(0)} u backwards`);
});

test('a way looked for while the pallet is pumped up is the one he takes; not when something new stands there', async () => {
  const go = more => run(`(async () => { ${LANE} state.botPos = { x: 0, z: 0 }; state.riding = null; state.ridingSpeed = 0.4; pushHeld = { key: 'pallettruck', tool: T }; pushRoute = null;
    Object.assign(keloMotion, { heading: 0, speed: 0, lastX: 0, lastZ: 0 }); const next0 = keloNextFrame; keloNextFrame = async () => {};
    await pushRouteAhead(to); keloNextFrame = next0; ${more}
    state.targetPos = { x: to.x, z: to.z }; pushRouteAim(to.x, to.z, to.ry); pushRouteStep(keloMotion, state.botPos, 1 / 60);
    const out = Boolean(pushRoute && !pushRoute.plan && pushRoute.pieces.length); pushHeld = null; pushRoute = null; pushRouteFace = null; return out; })()`);
  assert.equal(await go(''), true, 'he sets off in the first step');
  assert.equal(await go('PUSH_ROUTE.slice = 0; worldObstacles.push(obstacleBox(20, 20, 1, 1)); obstacleVersion++;'), false, 'something new: looked for again');
  run('PUSH_ROUTE.slice = 3');
});

test('past the edge of the map grid the planner looks a little at a time, and finds the way findPath finds', () => {
  const r = json(`(() => { const a = { x: -70, z: -20 }, b = { x: -130, z: -20 }; worldObstacles = [obstacleBox(-100, -20, 2, 12)]; obstacleVersion++;
    pathLegsKept = []; const at = findPath(a, b); pathLegsKept = []; const g = pathLegAhead(a, b); let n = 0; while (!g.next().done) n++;
    const kept = pathLegsKept.length; let calls = 0; const s0 = pathLegSearch; pathLegSearch = (...q) => { calls++; return s0(...q); }; const then = findPath(a, b); pathLegSearch = s0;
    return { n, kept, calls, same: JSON.stringify(at) === JSON.stringify(then), len: then.length }; })()`);
  assert.ok(r.n >= 3, `${r.n} pauses`);
  assert.deepEqual([r.kept, r.calls, r.same], [1, 0, true]);
  assert.ok(r.len >= 2);
});
test('no way for what he pushes: he stands and looks again, goes when there is one, and only after some tries as on foot (BUG-805)', () => {
  const { run } = loadBundle(), r = JSON.parse(run(`(() => { let now = 1000, asked = 0, from = 3; performance.now = () => now; worldObstacles = []; obstacleVersion++; const T = PUSH_TOOLS.roller;
    const again = function* (T, a) { asked++; return asked < from ? null : [{ x: a.x, z: a.z, h: a.h, d: 3 }, { x: a.x, z: a.z + 3, h: a.h }]; }; pushRoutePlan = again;
    const play = (z, s) => { const p = state.botPos = { x: 0, z: 0 }; state.riding = null; pushHeld = { key: 'roller', tool: T }; pushRoute = null; pushRouteFace = null; Object.assign(keloMotion, { heading: 0, speed: 0, lastX: 0, lastZ: 0 }); state.targetPos = { x: 0, z }; asked = 0; let foot = null, moved = null;
      for (let i = 0; i < s * 60; i++) { now += 1000 / 60; const q = pushRouteStep(keloMotion, p, 1 / 60); if (!q) { foot = i / 60; break; } if (moved === null && p.z > 0.01) moved = i / 60; } return [asked, moved, foot, +p.z.toFixed(2)]; };
    const soon = play(3, 8); from = 99; const never = play(40, 20); return JSON.stringify({ soon, never }); })()`));
  assert.equal(r.soon[2], null, 'never on foot with it: ' + JSON.stringify(r)); assert.equal(r.soon[0], 3); assert.ok(r.soon[1] > 2 && r.soon[1] < 4, `set off after ${r.soon[1]} s`); assert.ok(r.soon[3] > 2.9);
  assert.ok(r.never[2] > 4 && r.never[2] < 7.5, `as on foot after ${r.never[2]} s, before he gives it up at 8`); assert.equal(r.never[3], 0, 'not a step till then');
});
