'use strict';
// Two whole days in LA looked at (.claude/handoffs/la-days/finds.md): what was wrong there and is cured
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const J = (ctx, src) => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${src} })())`));
const city = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, 'var LA_U = 1.6; function laOnReady() {}');
  for (const f of ['lamap', 'lalife', 'lacity']) loadScript(ctx, `js/${f}.js`);
  return ctx;
};
describe('LA pavements and roads', () => {
  const r = J(city(), `const S = laStreetsPlan(), Q = laWalkStrips(S), H = LA_ROAD_HALF, SW = LA_WALK_W, b = [...Q.h.map(q => ({ x0: q.x0, x1: q.x1, z0: q.z - SW / 2, z1: q.z + SW / 2 })), ...Q.v.map(q => ({ x0: q.x - SW / 2, x1: q.x + SW / 2, z0: q.z0, z1: q.z1 }))];
    const roads = [...S.hs.map(s => ({ n: s.name, x0: s.a, x1: s.b, z0: s.z - H, z1: s.z + H })), ...S.vs.map(s => ({ n: s.name, x0: s.x - H, x1: s.x + H, z0: s.a, z1: s.b }))];
    const lap = (p, q) => Math.max(0, Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) * Math.max(0, Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0)), on = (x, z) => b.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
    const over = [], bare = [], twice = []; b.forEach((q, i) => { roads.forEach(R => { if (lap(q, R) > 0.01) over.push([R.n, q]); }); b.forEach((p, k) => { if (k > i && lap(p, q) > 0.01) twice.push([p, q]); }); });
    S.crossings.forEach(c => [-1, 1].forEach(sx => [-1, 1].forEach(sz => { for (const d of [0.3, 1.2, 2.2, 5]) for (const e of [0.3, 1.2, 2.2, 5]) if (!on(c.x + sx * (H + d), c.z + sz * (H + e))) bare.push([c.x, c.z, sx * d, sz * e]); })));
    const tees = S.crossings.filter(c => ['w', 'e', 'n', 's'].some(k => !c.arms[k])), gap = tees.filter(c => ['w', 'e', 'n', 's'].some(a => { const dx = a === 'w' ? -1 : a === 'e' ? 1 : 0, dz = a === 'n' ? -1 : a === 's' ? 1 : 0; return !c.arms[a] !== on(c.x + dx * (H + 3), c.z + dz * (H + 3)); }));
    return { n: S.crossings.length, over, bare, twice, tees: tees.map(c => [Math.round(c.x), Math.round(c.z), ['w', 'e', 'n', 's'].filter(k => !c.arms[k]).join('')]), gap };`);
  it('no pavement lies over a road, none twice over another', () => { assert.ok(r.n >= 9); assert.deepEqual(r.over, []); assert.deepEqual(r.twice, []); });
  it('every corner is paved to the kerb, and so is the side of a T without a road', () => { assert.deepEqual(r.bare, []); assert.ok(r.tees.length >= 2, JSON.stringify(r.tees)); assert.deepEqual(r.gap, []); });
});
describe('a Kuber of his own wish', () => {
  const ctx = city();
  runInCtx(ctx, `var LA_LANE_INNER = 2.8, S0 = laStreetsPlan(), W = { streets: S0, bounds: { minX: 11500, maxX: 12416, minZ: -400, maxZ: 310.8 } };`);
  it('the shortest ride of the four, never round the town for a place up the same street', () => {
    const r = J(ctx, `const a = { x: -166, z: 124 }, b = { x: -168, z: -57 }, q = laKuberPlan(W, a, b); return { len: q && q.len };`);
    assert.ok(r.len > 60 && r.len < 260, JSON.stringify(r));   // (it was over 900)
  });
  it('not for a short way, now and then for a long one', () => {
    const r = J(ctx, `Math.random = () => 0.1; const a = { x: -166, z: 124 }; const short = laKuberWorth(W, a, { x: -168, z: 20 }, 110), long = laKuberWorth(W, a, { x: 275, z: 129 }, 520); Math.random = () => 0.9; return { short, long, no: laKuberWorth(W, a, { x: 275, z: 129 }, 520) };`);
    assert.deepEqual(r, { short: false, long: true, no: false });
  });
});
describe('what he says about his food', () => {
  it('breakfast, lunch and dinner by the hour; fish tacos are not one', () => {
    assert.deepEqual(J(city(), `return [7.2, 12, 16, 19].map(laMealNow).concat(laOneFood('Fish tacos'), laOneFood('Garden salad'));`), ['breakfast', 'lunch', 'snack', 'dinner', 'Fish tacos, please.', 'One garden salad, please.']);
  });
});
it('film lamps are light, not drawn cones', () => { for (const f of ['lastudio', 'laclip']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), /beamMat|ConeGeometry\(2\.[13]/); });
