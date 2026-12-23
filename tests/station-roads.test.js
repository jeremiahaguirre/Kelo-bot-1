'use strict';
// Valley Station north of East Road (Jeremiah, 2026-12-15: "the train station should stop before the road to the
// plant; just move it a little farther north. Don't change the size"): its platform and stairs end before the
// road with a real gap, the same 74-unit (46 m) platform, the train still fits, clear of North Yard's platform,
// the rail bridge's piers and abutments and the asphalt plant (1 m or more), the canopy not under the deck.
// Measured from the data and the functions the game uses (the whole bundle in node, tests/bundle-sandbox.js).
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

const U = 1.6;
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const LA = on => `state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: ${on} });`;
const S = J(`${LA(true)} railBuildProfile(); const I = railHomeStationInfo(true), R = SITE.railCorridor, PU = SITE.unitsPerMetre;
  const box = (p, px) => [px - 2 * PU, p.z - p.len / 2, px + 2 * PU, p.z + p.len / 2];
  return { I, R, B: SITE.railBridge, valley: box(R.laStop, I.platformX), north: box(R.platform, I.platformX),
    canopy: [railCanopyZ(R.laStop.z, R.laStop.len), R.laStop.len * 0.35], northCanopy: [railCanopyZ(R.platform.z, R.platform.len), R.platform.len * 0.35] };`);
// East Road's edge distance (units; < 0 on the road) at (x, z)
const toRoad = (x, z) => J(`const E = SITE.roads.find(r => r.id === 'east_road'); return sitePolylineDistance(E.pts, ${x}, ${z}) - E.w / 2;`);
// the station's footprint: the platform and the stairs down from its south end (their foot at z0 + run)
const stairs = () => { const z0 = S.R.laStop.z + S.R.laStop.len / 2; return [S.valley[0], z0, S.valley[2], z0 + S.I.stairs.run]; };
const grid = (b, step = 0.4) => { const out = []; for (let x = b[0]; x <= b[2] + 1e-9; x += step) for (let z = b[1]; z <= b[3] + 1e-9; z += step) out.push([x, z]); return out; };

test('Valley Station keeps its size: a 74-unit (46 m) platform, 4 m wide, and the train and its doors fit it', () => {
  assert.strictEqual(S.R.laStop.len, 74);
  assert.ok(Math.abs((S.valley[2] - S.valley[0]) / U - 4) < 1e-9);
  assert.strictEqual(S.I.stop.z, S.R.laStop.z, 'the train stops with its middle at the platform\'s');
});

test('its platform and stairs end before East Road (the road to the plant) with 1.5 m or more to spare', () => {
  const [x0, , x1, foot] = stairs();
  let worst = Infinity, at = null;
  [...grid(S.valley, 0.8), ...grid(stairs(), 0.2)].forEach(([x, z]) => { const d = toRoad(x, z); if (d < worst) { worst = d; at = [x, z]; } });
  assert.ok(worst / U >= 1.5, `${(worst / U).toFixed(2)} m from East Road at ${JSON.stringify(at)}`);
  assert.ok(x1 > x0 && foot > S.valley[3], 'the stairs go down south of the platform');
});

test('the way up starts on East Road and the footway reaches it from the stairs\' foot without running onto it', () => {
  const E = S.I.entrance, F = S.I.footway, foot = S.valley[3] + S.I.stairs.run;
  assert.ok(toRoad(E.x, E.z) < -0.5, `entrance ${JSON.stringify(E)} on the road`);
  assert.deepStrictEqual([S.I.ramp[0].x, S.I.ramp[0].z], [E.x, E.z]);
  assert.ok(Math.abs(F.z0 - foot) < 1e-6 && F.z1 > F.z0);
  [-F.w / 2, 0, F.w / 2].forEach(o => assert.ok(toRoad(S.I.platformX + o, F.z1 - 0.15) > -0.3, `footway end at ${o} on the road`));
  assert.ok(toRoad(S.I.platformX, F.z1 + 2) < 0, 'and the road starts just past it');
});

test('a gap to North Yard\'s platform; neither touches the bridge\'s piers or abutments (1 m or more); the canopy stays out from under the deck', () => {
  assert.ok(S.valley[1] - S.north[3] >= 1.0 * U, `${((S.valley[1] - S.north[3]) / U).toFixed(2)} m between the platforms`);
  const B = S.B, hw = B.w / 2;
  const solid = [...B.piers.map(px => [px - 0.6, B.z - 4.8, px + 0.6, B.z + 4.8]), [B.deck.x0, B.z - hw, B.deck.x0 + B.abutT, B.z + hw], [B.deck.x1 - B.abutT, B.z - hw, B.deck.x1, B.z + hw]];
  // (the canopy reaches 2.28 units east of the platform's middle line: 3.6 m wide on px + 0.4 m)
  const canopyBox = c => [S.I.platformX + 0.4 * U - 1.8 * U, c[0] - c[1], S.I.platformX + 0.4 * U + 1.8 * U, c[0] + c[1]];
  const gap = (a, b) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
  [S.valley, S.north, canopyBox(S.canopy), canopyBox(S.northCanopy)].forEach(p => solid.forEach(s => assert.ok(gap(p, s) / U >= 1.0, `${(gap(p, s) / U).toFixed(2)} m from ${JSON.stringify(s)} to ${JSON.stringify(p)}`)));
  [S.canopy, S.northCanopy].forEach(c => assert.ok(c[0] - c[1] >= B.z + hw || c[0] + c[1] <= B.z - hw, `canopy ${c[0] - c[1]}..${c[0] + c[1]} under the deck`));
  // the canopy stays on its platform
  assert.ok(S.canopy[0] - S.canopy[1] >= S.valley[1] && S.canopy[0] + S.canopy[1] <= S.valley[3]);
});

test('1 m or more from the asphalt plant\'s machines (their colliders)', () => {
  const { run: run2, ctx } = loadBundle();
  ctx.__THREE = require('three');
  run2(`THREE = __THREE; const __any = new Proxy(function () {}, { get: (o, p) => p === Symbol.toPrimitive ? () => 0 : __any, apply: () => __any });
    const __oc = document.createElement; document.createElement = function (t) { const e = __oc.call(this, t), g = e.getContext;
      e.getContext = (...a) => new Proxy(g ? g.apply(e, a) : {}, { get: (o, p) => (p in o ? o[p] : __any), set: (o, p, v) => { o[p] = v; return true; } }); return e; };
    buildBatchPlantModel(); buildAsphaltPlantModel();`);
  const A = JSON.parse(run2('JSON.stringify(aggregatePlantObstacles().filter(o => o.plant === "asphalt"))'));
  assert.ok(A.length > 20, `${A.length} asphalt plant colliders`);
  let worst = Infinity;
  [...grid(S.valley, 0.8), ...grid(stairs(), 0.4)].forEach(([x, z]) => A.forEach(o => { worst = Math.min(worst, Math.hypot(x - o.x, z - o.z) - o.r); }));
  assert.ok(worst / U >= 1.0, `${(worst / U).toFixed(2)} m from the asphalt plant`);
});

// --- Helipad Lane with the LA expansion on (Jeremiah, 2026-12-15: "when the LA expansion is active, remove the
// original road to the helipad") ---
// Which active roads touch (an end of one on the other's surface), and every road reachable from `from`
const network = on => J(`${LA(on)} const act = KELO_ROADS.filter(keloRoadActive), ids = act.map(r => r.id), link = {};
  act.forEach(a => { link[a.id] = act.filter(b => b !== a && [a.pts[0], a.pts[a.pts.length - 1]].some(([x, z]) => roadCentreDistance(b, x, z) < a.w / 2 + b.w / 2)
    || [b.pts[0], b.pts[b.pts.length - 1]].some(([x, z]) => roadCentreDistance(a, x, z) < a.w / 2 + b.w / 2)).map(b => b.id); });
  const seen = new Set(['east_road']), todo = ['east_road'];
  while (todo.length) (link[todo.pop()] || []).forEach(n => { if (!seen.has(n)) { seen.add(n); todo.push(n); } });
  return { ids, reach: [...seen], link };`);

test('LA on: no road where Helipad Lane ran (drawn ground, road surface, minimap, place names); the helipad and the plants are reached over the bridge', () => {
  const on = network(true);
  assert.ok(!on.ids.some(id => /^helipad_lane/.test(id)), `active: ${on.ids.join(', ')}`);
  ['bridge_lane', 'rail_bridge', 'rail_bridge_east', 'helipad_link', 'plant_loop'].forEach(id => assert.ok(on.reach.includes(id), `${id} reached from East Road`));
  // the old lane's whole width, every unit: no road there but the ones it met (Yard Street, the bridge over it).
  // The ground colour (keloRoadColour), the road surface mesh and the place names all read keloRoadAt.
  const lane = J(`${LA(true)} const pts = [[106, -106], [140, -120], [182, -170]], out = [];
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az);
      for (let k = 0; k <= l; k += 1) for (let o = -5.2; o <= 5.2; o += 1.3) { const x = ax + (bx - ax) * k / l - (bz - az) / l * o, z = az + (bz - az) * k / l + (bx - ax) / l * o;
        const r = keloRoadAt(x, z, 0.5); if (r && !['yard_street', 'rail_bridge', 'rail_bridge_east'].includes(r.id)) out.push([x, z, r.id]); } }
    return out;`);
  assert.deepStrictEqual(lane.slice(0, 3), [], `${lane.length} points of the old lane still on a road`);
  // the Helipad link ends on the helipad's pad
  const end = J(`const r = SITE.roads.find(r => r.id === 'helipad_link'), p = r.pts[r.pts.length - 1], H = SITE.helipad; return Math.hypot(p[0] - H.x, p[1] - H.z) - H.clear;`);
  assert.ok(end < 0, 'the Helipad link ends in the helipad\'s clear zone');
  // the minimap draws only the roads there now
  const drawn = J(`${LA(true)} const seen = []; const ctx = { save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, lineTo() {}, stroke() {}, moveTo: (x, z) => seen.push([x, z]) };
    minimapRoads(ctx, x => x, z => z, 1, 1); return seen;`);
  assert.ok(!drawn.some(([x, z]) => x === 106 && z === -106), 'Helipad Lane not on the minimap');
  assert.ok(drawn.some(([x, z]) => x === -73 && z === -94), 'the bridge on the minimap');
});

test('LA off: as before, Helipad Lane from Yard Street to the helipad and no bridge', () => {
  const off = network(false);
  assert.ok(off.ids.includes('helipad_lane') && !off.ids.some(id => /bridge|helipad_link/.test(id)), off.ids.join(', '));
  assert.ok(off.reach.includes('helipad_lane') && off.reach.includes('plant_loop'));
  const drawn = J(`${LA(false)} const seen = []; const ctx = { save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, lineTo() {}, stroke() {}, moveTo: (x, z) => seen.push([x, z]) };
    minimapRoads(ctx, x => x, z => z, 1, 1); return seen;`);
  assert.ok(drawn.some(([x, z]) => x === 106 && z === -106) && !drawn.some(([x, z]) => x === -73 && z === -94));
});
