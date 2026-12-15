'use strict';
// Nothing of the meadow grows through the LA-only roads (Jeremiah, 2026-12-15: "when the LA expansion is active,
// the bushes grow through the road. And the fence, I'm not sure what it's for"): with LA on, no shrub, hedge,
// field rock, meadow tree, pasture fence or grass tuft stands on Bridge Lane, the bridge and its ramps or the
// Helipad link, or on their verges (2 m past the road's edge or the ramp's wall). The meadow is laid out once,
// possibly before the save says LA is on, so it is laid out here with LA off and then LA is switched on, as in a
// game. With LA off everything is there as before. The footprint is measured here from SITE.roads directly.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

const U = 1.6, VERGE = 2 * U;
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const LA = on => `state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: ${on} });`;

const ROADS = J(`return SITE.roads.filter(r => r.laOnly).map(r => ({ id: r.id, w: r.w, wall: r.elevated ? 0.8 : 0, pts: r.pts }));`);
assert.ok(ROADS.some(r => r.id === 'bridge_lane') && ROADS.some(r => r.id === 'rail_bridge'));
const segDist = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
// how far (units) inside an LA-only road plus its verge (x, z) with reach r is; <= 0 is clear of it
const intoLa = (x, z, r = 0) => {
  let worst = -Infinity, id = null;
  ROADS.forEach(R => { for (let i = 1; i < R.pts.length; i++) { const v = R.w / 2 + R.wall + VERGE + r - segDist(x, z, R.pts[i - 1], R.pts[i]); if (v > worst) { worst = v; id = R.id; } } });
  return { v: worst, id };
};
const firstIn = (items, reach) => items.map(it => ({ it, ...intoLa(it[0], it[2], reach(it)) })).find(o => o.v > 1e-6);

// The layouts, made with LA off (the meadow built before the save is read), then what is drawn with LA on
const L = J(`${LA(false)}
  const lv = ['fast', 'balanced', 'high'], out = {};
  // (before this fix there were no meadowShrubSpots/meadowRockSpots: the same spots, without the hedges)
  lv.forEach(l => { out[l] = typeof meadowShrubSpots === 'function' ? { shrubs: meadowShrubSpots(l), rocks: meadowRockSpots(l) }
    : { shrubs: meadowSpots('kelo1-meadow-shrubs-2026', MEADOW.shrubs[l], 10, 7), rocks: meadowSpots('kelo1-meadow-rocks-2026', MEADOW.rocks[l], 14, 5, (x, z) => getAnalyticalGroundHeight(x, z) > 1.5) }; });
  out.trees = typeof siteMeadowTreeLayout === 'function' ? siteMeadowTreeLayout() : { spots: siteMeadowTreeSpots(), keep: null };
  out.fences = MEADOW.pastures.map(P => ({ id: P.id, runs: meadowFenceRuns(P) }));
  ${LA(true)}
  const drawn = (name, items) => typeof meadowOnLaGround === 'function' ? items.filter(it => !meadowOnLaGround(name, it)) : items;
  lv.forEach(l => { out[l].shrubsOn = drawn('meadowShrubs', out[l].shrubs); out[l].rocksOn = drawn('meadowRocks', out[l].rocks); });
  out.treesOn = out.trees.keep === null ? out.trees.spots : out.trees.spots.slice(0, out.trees.keep.length);
  out.fencesOn = MEADOW.pastures.map(P => (typeof meadowPastureCutByLa === 'function' && meadowPastureCutByLa(P) ? [] : out.fences.find(f => f.id === P.id).runs));
  return out;`);

test('LA on: no shrub or hedge shrub on an LA-only road, the ramps or their verges (layout made with LA off)', () => {
  ['fast', 'balanced', 'high'].forEach(l => {
    // (a shrub reaches 2.9 units from its spot at the largest: the Blender shrub, 2.4 m across, at 1.5x)
    const bad = firstIn(L[l].shrubsOn, () => 2.9);
    assert.ok(!bad, `${l}: shrub at ${bad && bad.it.slice(0, 3).map(v => v.toFixed(1))} is ${bad && (bad.v / U).toFixed(2)} m into ${bad && bad.id}`);
  });
});

test('LA on: no field rock there', () => {
  ['fast', 'balanced', 'high'].forEach(l => {
    const bad = firstIn(L[l].rocksOn, () => 2.6);
    assert.ok(!bad, `${l}: rock at ${bad && bad.it.slice(0, 3).map(v => v.toFixed(1))} is ${bad && (bad.v / U).toFixed(2)} m into ${bad && bad.id}`);
  });
});

test('LA on: no meadow tree whose crown reaches there', () => {
  const bad = firstIn(L.treesOn, it => 2.6 * it[3]);
  assert.ok(!bad, `tree at ${bad && bad.it.slice(0, 3).map(v => v.toFixed(1))} is ${bad && (bad.v / U).toFixed(2)} m into ${bad && bad.id}`);
});

test('LA on: no pasture fence crosses an LA-only road; the west pasture (Bridge Lane\'s loop runs through it) has none', () => {
  L.fencesOn.forEach((runs, i) => runs.forEach(([x0, z0, x1, z1]) => [[x0, z0], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]].forEach(([x, z]) => {
    const o = intoLa(x, z, 0);
    assert.ok(o.v <= 0, `${L.fences[i].id} pasture fence at ${x.toFixed(1)},${z.toFixed(1)} is ${(o.v / U).toFixed(2)} m into ${o.id}`);
  })));
  assert.strictEqual(L.fencesOn[0].length, 0, 'west pasture');
  assert.ok(L.fencesOn[1].length > 50, 'the east pasture keeps its fence');
});

test('LA off: the whole meadow is drawn, the west pasture fenced, laid out as it is with LA off', () => {
  const off = J(`${LA(false)} return { s: meadowShrubSpots('balanced').length, t: siteMeadowTreeSpots().length, west: meadowFenceRuns(MEADOW.pastures[0]).length };`);
  assert.strictEqual(L.balanced.shrubs.length, off.s);
  assert.strictEqual(L.trees.spots.length, off.t);
  assert.ok(off.west > 60 && L.fences[0].runs.length === off.west);
  // (the layout is the same whether LA is on or off when it is made: it is always laid out round the LA-off roads)
  const on = J(`${LA(true)} return { s: meadowShrubSpots('balanced').map(i => i.slice(0, 3)), t: siteMeadowTreeLayout().spots.length };`);
  assert.deepStrictEqual(on.s, L.balanced.shrubs.map(i => i.slice(0, 3)));
  assert.strictEqual(on.t, off.t);
  run(LA(false));
});

test('switching LA on after the meadow is built takes them out of the meshes, and off puts them back', () => {
  const r = J(`${LA(false)}
    const mk = n => ({ count: n, parent: null, computeBoundingSphere() {} });
    const sc = { kids: [], add(m) { m.parent = this; this.kids.push(m); }, remove(m) { m.parent = null; this.kids = this.kids.filter(k => k !== m); } };
    const keepScene = scene; scene = sc;
    const a = mk(9), f = mk(40); sc.add(a); sc.add(f);
    meadowLife.cells = [{ mesh: a, n: 9, keep: 6 }, { mesh: f, n: 40, keep: 0 }]; meadowLife.paths = null; meadowLife.la = false;
    const out = [];
    meadowLaSync(true); out.push([a.count, f.count, Boolean(f.parent)]);
    meadowLaSync(false); out.push([a.count, f.count, Boolean(f.parent)]);
    scene = keepScene; meadowLife.cells = [];
    return out;`);
  assert.deepStrictEqual(r, [[6, 0, false], [9, 40, true]]);
});

test('LA on: grass tufts stay off the LA-only roads\' verges (and with LA off, grass grows there)', () => {
  // beside Bridge Lane's straight top by the ramp foot (the bend 16 units wide: its edge 8 from the centre), 1 m out
  const pts = [[-86, -94 - 8 - U], [-86, -94 + 8 + U], [-30, -94 + 5.2 + 0.8 + U]];
  const res = on => J(`${LA(on)} return ${JSON.stringify(pts)}.map(([x, z]) => {
    grassState.floors = grassFloorRects(); grassState.near = typeof grassLaRoadsNear === 'function' ? grassLaRoadsNear(x, z, 40) : [];
    return grassBlockedAt(x, z); });`);
  assert.deepStrictEqual(res(true), [true, true, true]);
  assert.deepStrictEqual(res(false), [false, false, false]);
});
