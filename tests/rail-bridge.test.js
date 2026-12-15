'use strict';
// The road bridge over the LA railway at z -178 (Jeremiah, 2026-12-15; js/railbridge.js, SITE.railBridge,
// tools/blender/buildings/rail_bridge.py): real size, 6.2 m over the rail, ramps of 8 % or less standing on
// the drawn ground, clear of the platforms, the plants, their truck loop and exit and the helipad's pad;
// there only with the LA expansion on, and Helipad Lane's level crossing retired. Measured from the data
// and the functions the game uses (the whole bundle in node, tests/bundle-sandbox.js).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');

const ROOT = path.resolve(__dirname, '..');
const U = 1.6;
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const B = J('return SITE.railBridge;');
const LA = on => `state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: ${on} }); railBridgeRampCache = null;`;

// every point of the bridge's footprint: the deck between its abutments' backs, and each ramp's width
function footprintPoints() {
  return J(`const out = [], hw = SITE.railBridge.w / 2, B = SITE.railBridge;
    for (let x = B.deck.x0; x <= B.deck.x1; x += 1) for (let z = B.z - hw; z <= B.z + hw + 1e-9; z += hw / 3) out.push([x, z, 'deck']);
    railBridgeRamps().forEach(r => { for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l);
      for (let k = 0; k <= n; k++) for (let o = -hw; o <= hw + 1e-9; o += hw / 3) { const t = k / n; out.push([ax + (bx - ax) * t - (bz - az) / l * o, az + (bz - az) * t + (bx - ax) / l * o, r.id]); } } });
    return out;`);
}

test('the model: a 26.25 m deck and abutments 7.5 m wide, 1.0 m deep, parapets 0.5 m x 0.8 m with a 1.1 m rail; colliders are the parapets', () => {
  const buf = fs.readFileSync(path.join(ROOT, 'assets', 'models', 'buildings', 'rail-bridge.glb'));
  const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  json.meshes.forEach(m => m.primitives.forEach(p => { const a = json.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); } }));
  assert.ok(Math.abs((max[0] - min[0]) - (B.deck.x1 - B.deck.x0) / U) < 0.01, `length ${(max[0] - min[0]).toFixed(3)} m`);
  assert.ok(Math.abs((max[2] - min[2]) - B.w / U) < 0.01, `width ${(max[2] - min[2]).toFixed(3)} m`);
  assert.ok(Math.abs(max[1] - 1.1) < 0.01, `rail ${max[1]} m over the road`);
  assert.ok(min[1] <= -B.top / U, `the piers and abutments reach the ground: ${min[1].toFixed(2)} m`);
  assert.ok(Math.abs(B.deckDepth / U - 1.0) < 1e-9 && Math.abs(B.roadW / U - 6.5) < 1e-9);
  assert.ok(buf.length / 1024 < 80, `${(buf.length / 1024).toFixed(1)} KB`);
  const F = J("return BUILDING_FOOTPRINTS['rail-bridge.glb'];");
  assert.strictEqual(F.length, 2, 'two parapets');
  F.forEach(([x0, z0, x1, z1]) => {
    assert.ok(Math.abs(x1 - x0 - (B.deck.x1 - B.deck.x0) / U) < 0.01 && Math.abs(z1 - z0 - 0.5) < 0.01, JSON.stringify([x0, z0, x1, z1]));
    assert.ok(Math.abs(Math.min(Math.abs(z0), Math.abs(z1)) - 3.25) < 0.01, 'outside the 6.5 m road');
  });
  const js = fs.readFileSync(path.join(ROOT, 'js', 'railbridge.js'), 'utf8');
  assert.ok(/buildingPropObstacles\(B\.model\.file, B\.model\.x, B\.z/.test(js) && /buildingPropModel\(B\.model\.file, g,/.test(js), 'placed and solid from its footprint');
  const bp = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'rail_bridge.py'), 'utf8');
  assert.ok(bp.includes('TOP = 13.6 / PU') && bp.includes('MID_X = 123.0') && B.top === 13.6 && B.model.x === 123, 'the model is built from the same numbers');
});

test('6.2 m or more from the rail top to the deck\'s underside wherever the rail runs under it; the piers clear the corridor', () => {
  const r = J(`railBuildProfile(); const B = SITE.railBridge, hw = B.w / 2;
    const under = railProfile.filter(p => Math.abs(p.z - B.z) <= hw + 0.5 && p.x >= B.deck.x0 && p.x <= B.deck.x1);
    const R = SITE.railCorridor.pts, seg = [R[1], R[2]], dx = seg[1][0] - seg[0][0], dz = seg[1][1] - seg[0][1], l = Math.hypot(dx, dz);
    const off = (x, z) => Math.abs((x - seg[0][0]) * dz - (z - seg[0][1]) * dx) / l;
    const pierCorners = B.piers.flatMap(px => [[-0.6, -4.8], [0.6, -4.8], [-0.6, 4.8], [0.6, 4.8]].map(([a, b]) => off(px + a, B.z + b)));
    const abut = [[B.deck.x0, B.deck.x0 + 4], [B.deck.x1 - 4, B.deck.x1]].flatMap(([a, b]) => [a, b].flatMap(x => [off(x, B.z - hw), off(x, B.z + hw)]));
    return { n: under.length, top: Math.max(...under.map(p => p.y + RAIL_TOP)), pier: Math.min(...pierCorners), abut: Math.min(...abut), half: SITE.railCorridor.w / 2 };`);
  assert.ok(r.n >= 4, `${r.n} rail points under the deck`);
  const clear = (B.top - B.deckDepth - r.top) / U;
  assert.ok(clear >= B.clearanceM, `clearance ${clear.toFixed(3)} m over the rail top ${r.top.toFixed(2)}`);
  assert.ok(r.pier >= r.half + 0.5, `piers ${r.pier.toFixed(2)} from the line (corridor ${r.half})`);
  assert.ok(r.abut >= r.half + 0.5, `abutments ${r.abut.toFixed(2)} from the line`);
});

test('the ramps fall 8 % or less, start at the deck\'s road and end on the drawn ground, never under it', () => {
  const r = J(`const out = []; railBridgeRamps().forEach(r => { let worst = 0, below = Infinity, prev = null;
      for (let d = 0; d <= r.L + 1e-9; d += 0.5) { const y = railBridgeRampY(r, d); if (prev !== null) worst = Math.max(worst, Math.abs(y - prev) / 0.5); prev = y;
        // the centre line's point at d
        let i = 1; while (i < r.s.length - 1 && r.s[i] < d) i++; const t = (d - r.s[i - 1]) / (r.s[i] - r.s[i - 1]);
        const x = r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * t, z = r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * t;
        below = Math.min(below, y - getAnalyticalGroundHeight(x, z)); }
      const f = r.pts[r.pts.length - 1];
      out.push({ id: r.id, L: r.L, worst, below, top: railBridgeRampY(r, 0), foot: railBridgeRampY(r, r.L) - getAnalyticalGroundHeight(f[0], f[1]) }); }); return out;`);
  assert.deepStrictEqual(r.map(x => x.id).sort(), ['east', 'west']);
  r.forEach(x => {
    assert.ok(x.worst <= B.maxGrade + 1e-9, `${x.id}: ${(x.worst * 100).toFixed(2)} % over ${x.L.toFixed(1)} units`);
    assert.ok(x.below >= -1e-6, `${x.id}: under the ground by ${(-x.below).toFixed(2)}`);
    assert.strictEqual(x.top, B.top);
    assert.ok(Math.abs(x.foot) < 1e-9, `${x.id}: foot ${x.foot} off the ground`);
  });
});

test('nothing of it on the platforms, the plants\' site, the truck loop, its exit or the helipad\'s pad', () => {
  const pts = footprintPoints();
  const S = J(`const R = SITE.railCorridor, pad = id => SITE.pads.find(p => p.id === id);
    return { platforms: [R.platform, R.laStop].map(p => [p.x - 16, p.z - p.len / 2, p.x + 16, p.z + p.len / 2]),
      plants: pad('plants'), heli: pad('helipad'), H: SITE.helipad, roads: SITE.roads.filter(r => r.id === 'plant_loop' || r.id === 'plant_exit') };`);
  const inBox = (b, x, z) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3];
  const dist = (r, x, z) => Math.min(...r.pts.slice(1).map((b, i) => { const a = r.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }));
  assert.ok(pts.length > 1000, `${pts.length} points`);
  pts.forEach(([x, z, id]) => {
    const at = `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    S.platforms.forEach(b => assert.ok(!inBox(b, x, z), `${at} on a platform`));
    [S.plants, S.heli].forEach(p => assert.ok(!inBox([p.minX, p.minZ, p.maxX, p.maxZ], x, z), `${at} on the ${p.id} pad`));
    assert.ok(Math.hypot(x - S.H.x, z - S.H.z) > S.H.r, `${at} on the helipad`);
    S.roads.forEach(r => assert.ok(dist(r, x, z) > r.w / 2, `${at} on ${r.id}`));
  });
});

test('LA off: no bridge, Helipad Lane crosses the corridor as before; LA on: the bridge, no crossing, the lanes to it', () => {
  const off = J(`${LA(false)} return { s: railBridgeSurfaceAt(123, -178), lane: (keloRoadAt(116, -110.1) || {}).id, bridge: keloRoadAt(0, -178) && keloRoadAt(0, -178).id, link: keloRoadAt(262, -200) };`);
  assert.deepStrictEqual(off, { s: null, lane: 'helipad_lane', bridge: null, link: null });
  const on = J(`${LA(true)} return { s: railBridgeSurfaceAt(123, -178), lane: keloRoadAt(116, -110.1), west: (keloRoadAt(0, -178) || {}).id, apron: (keloRoadAt(0, -158) || {}).id,
    east: (keloRoadAt(165, -200) || {}).id, link: (keloRoadAt(262, -200) || {}).id, heli: (keloRoadAt(150, -132) || {}).id, under: railBridgeSurfaceAt(123, -165) };`);
  assert.strictEqual(on.s, B.top);
  assert.strictEqual(on.lane, null, 'nothing crosses the rail at (116, -110.1)');
  assert.deepStrictEqual([on.west, on.apron, on.east, on.link, on.heli], ['rail_bridge', 'bridge_lane', 'rail_bridge_east', 'helipad_link', 'helipad_lane_east']);
  assert.strictEqual(on.under, null, 'off the bridge beside it');
  run(LA(false));
  const rw = fs.readFileSync(path.join(ROOT, 'js', 'railway.js'), 'utf8');
  assert.ok(!/crossing\(116, /.test(rw), 'the level crossing is not built');
  assert.ok(/railBridgeSync\(on\)/.test(rw), 'the bridge comes and goes with the railway');
});

test('driving it: the road surface has no step from Bridge Lane over the bridge to the Helipad link', () => {
  const r = J(`${LA(true)} const roads = ['bridge_lane', 'rail_bridge', 'rail_bridge_east', 'helipad_link'].map(id => KELO_ROADS.find(r => r.id === id));
    const path = []; roads.forEach(r => r.pts.forEach(p => { const l = path[path.length - 1]; if (!l || l[0] !== p[0] || l[1] !== p[1]) path.push(p); }));
    let worst = 0, bridge = 0, prev = null, top = 0, n = 0, at = null;
    for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az), k = Math.ceil(l / 0.25);
      for (let j = 0; j <= k; j++) { const x = ax + (bx - ax) * j / k, z = az + (bz - az) * j / k;
        const b = railBridgeSurfaceAt(x, z), y = Math.max(getAnalyticalGroundHeight(x, z), b ?? -Infinity);
        const st = prev ? Math.abs(y - prev.y) / Math.max(1e-6, Math.hypot(x - prev.x, z - prev.z)) : 0;
        if (st > worst) { worst = st; at = [x, z, prev.y, y]; }
        if (prev && b !== null && prev.b !== null) bridge = Math.max(bridge, st);
        prev = { x, y, z, b }; top = Math.max(top, y); n++; } }
    return { worst, bridge, top, n, at };`);
  run(LA(false));
  assert.ok(r.n > 1000);
  assert.strictEqual(r.top, B.top, 'it goes over the deck');
  assert.ok(r.bridge <= B.maxGrade + 1e-6, `on the bridge and ramps: ${(r.bridge * 100).toFixed(2)} %`);
  // off it the lanes follow the drawn ground (the helipad pad's bank is the steepest, ~12 %): no step anywhere
  assert.ok(r.worst <= 0.2, `steepest step ${(r.worst * 100).toFixed(1)} % at ${JSON.stringify(r.at)} (the ramps are 8 % or less; the lanes follow the ground)`);
});
