'use strict';

// The farm's tools on the hitch are part of the vehicle (2026-12-24: the drill went 3 m through the fuel tank), the way through the yard is planned with
// them (js/farmshunt.js farmToolRoute), and what the dozer pushes turns one way round only and keeps its limbs till they are sawn off (BUG-489)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmshunt.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'];
const make = () => createGameContext(FILES, { parkingSlotsFor: () => [], findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false, manWrap: a => Math.atan2(Math.sin(a), Math.cos(a)) });

describe('a way with a tool on', () => {
  it('round at full lock till it faces the place, then straight there; none where that is inside its circle', () => {
    const ctx = make(), r = JSON.parse(runInCtx(ctx, `JSON.stringify([[20, 20], [-20, 20], [0, 30], [-15, -20], [3, 0]].map(([x, z]) => farmTurnTo({ x: 0, z: 0, h: 0 }, { x, z }, 5)))`));
    [[20, 20], [-20, 20], [0, 30], [-15, -20]].forEach(([x, z], k) => {
      const T = r[k], e = T[T.length - 1]; assert.ok(Math.hypot(e.x - x, e.z - z) < 1e-6, `${x},${z}`);
      let p = { x: 0, z: 0, h: 0 }; for (const q of T) { const d = Math.hypot(q.x - p.x, q.z - p.z), a = Math.abs(Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h))); assert.ok(d < 0.4 && a < 0.11, `a step of ${d}, ${a}`); p = q; }
    });
    assert.equal(r[4], null);
  });
  it('its pace: never faster in a bend or backing than there is grip for, braked in time, nearly standing where it turns about', () => {
    const ctx = make(), r = JSON.parse(runInCtx(ctx, `(() => { state.ridingSpeed = 1; const T = []; for (let i = 0; i < 80; i++) T.push({ x: 0, z: i * 0.35, h: 0, rev: false }); for (let i = 0; i < 20; i++) T.push({ x: 0, z: 27.65 - i * 0.35, h: 0, rev: true }); const v = farmRoutePace(T, 0.4); return JSON.stringify({ v, K: FARM_ROUTE }); })()`));
    const { v, K } = r; assert.ok(Math.max(...v) <= K.straight + 1e-9 && v[10] > 4, 'on the straight as any drive'); assert.ok(v[79] <= 0.4 + 1e-9, 'stands where it turns about: ' + v[79]); assert.ok(v.slice(81).every(q => q <= K.rev + 1e-9));
    for (let i = 1; i < 80; i++) assert.ok(v[i - 1] ** 2 - v[i] ** 2 <= 2 * K.brake * 0.35 + 1e-6);
  });
});
describe('clearing the land', () => {
  const setup = `state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0], y: 0 }; const L = state.farm.land; L.cleared = 0; L.deckFrom = 0; L.lie = {}; farmWildLayout(); const q = farmWildList().find(o => !o.stone);`;
  it('a log pushed round goes on round the same way as the blade turns: it swung over in one frame', () => {
    const ctx = make(), r = JSON.parse(runInCtx(ctx, `(() => { ${setup} let t = 0, a = 3; q.t.ride = { ran: () => t, from: { x: 0, z: 0, h: 0, a: 0, limbs: 0 }, to: () => ({ x: 4, z: 0, h: 0, a }) }; const out = []; for (; t < 1600; t += 33) { a += 0.02; out.push(farmWildPose(q).a); } return JSON.stringify(out); })()`));
    for (let i = 1; i < r.length; i++) assert.ok(Math.abs(r[i] - r[i - 1]) < 0.25, `frame ${i}: ${r[i - 1]} > ${r[i]}`);
  });
  it('a tree he never got to with the saw keeps its limbs at the heap, one sawn has none', () => {
    const ctx = make(), r = JSON.parse(runInCtx(ctx, `(() => { ${setup} q.t.decked = true; const bare = farmWildPose(q).limbs; L.leafy = { [q.key]: 1 }; return JSON.stringify([bare, farmWildPose(q).limbs]); })()`));
    assert.deepEqual(r, [0, 1]);
  });
  it('the heap stays as high as it was when the blade lets go of it', () => {
    const ctx = make(), r = JSON.parse(runInCtx(ctx, `(() => { ${setup} L.lie[q.key] = [1, 2, 0.5, 1, 1.5]; const h = farmWildPose(q).h; L.lie[q.key] = [1, 2, 0.5, 1]; return JSON.stringify([h, farmWildPose(q).h]); })()`));
    assert.deepEqual(r, [1.5, 0]);
  });
});
