'use strict';
// The road bridge over the LA railway and the ends of its two platforms at z -94 (Jeremiah, 2026-12-15: site A,
// "the bridge pass over pass road"; js/railbridge.js, SITE.railBridge, tools/blender/buildings/rail_bridge.py and
// pass_road_span.py): real size, 6.2 m over the rail, ramps of 8 % or less standing on the drawn ground, the west
// ramp over Pass Road on an open span (4.5 m or more over its asphalt, its lanes clear), nothing on the runway
// field or its taxiway, no pier, abutment or ramp on the platforms, 1 m or more from the asphalt plant, clear of
// the plants' truck loop and exit, the helipad's pad and clear zone, the farm and the town; there only with the
// LA expansion on, and Helipad Lane's level crossing retired. Measured from the data and the functions the game
// uses (the whole bundle in node, tests/bundle-sandbox.js).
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
const SP = B.spans[0];
const LA = on => `state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: ${on} }); railBridgeRampCache = null; railBridgeBot = null;`;

// a GLB's JSON and its vertices (model metres, node translations applied)
function glb(file) {
  const buf = fs.readFileSync(path.join(ROOT, 'assets', 'models', 'buildings', file));
  const jl = buf.readUInt32LE(12), json = JSON.parse(buf.slice(20, 20 + jl).toString('utf8')), bin = buf.slice(20 + jl + 8), verts = [];
  json.nodes.forEach(n => { if (n.mesh === undefined) return; const t = n.translation || [0, 0, 0];
    json.meshes[n.mesh].primitives.forEach(p => { const a = json.accessors[p.attributes.POSITION], bv = json.bufferViews[a.bufferView];
      const f = new Float32Array(bin.buffer, bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), a.count * 3);
      for (let i = 0; i < a.count; i++) verts.push([f[i * 3] + t[0], f[i * 3 + 1] + t[1], f[i * 3 + 2] + t[2], n.name]); }); });
  const min = [0, 1, 2].map(i => Math.min(...verts.map(v => v[i]))), max = [0, 1, 2].map(i => Math.max(...verts.map(v => v[i])));
  return { buf, json, verts, min, max };
}
// every point of the bridge's footprint: the deck between its abutments' backs, and each ramp's width
function footprintPoints() {
  return J(`const out = [], hw = SITE.railBridge.w / 2, B = SITE.railBridge;
    for (let x = B.deck.x0; x <= B.deck.x1; x += 1) for (let z = B.z - hw; z <= B.z + hw + 1e-9; z += hw / 3) out.push([x, z, 'deck']);
    railBridgeRamps().forEach(r => { for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l);
      for (let k = 0; k <= n; k++) for (let o = -hw; o <= hw + 1e-9; o += hw / 3) { const t = k / n; out.push([ax + (bx - ax) * t - (bz - az) / l * o, az + (bz - az) * t + (bx - ax) / l * o, r.id]); } } });
    return out;`);
}
// every point of a road's width (its lanes), every unit along it
function roadPoints(id) {
  return J(`const r = KELO_ROADS.find(r => r.id === '${id}'), hw = r.w / 2, out = [];
    for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l);
      for (let k = 0; k <= n; k++) for (let o = -hw; o <= hw + 1e-9; o += hw / 4) { const t = k / n; out.push([ax + (bx - ax) * t - (bz - az) / l * o, az + (bz - az) * t + (bx - ax) / l * o, r.id]); } }
    return out;`);
}

test('the bridge model: a 26.25 m deck and abutments 7.5 m wide, 1.0 m deep, parapets 0.5 m x 0.8 m with a 1.1 m rail; colliders are the parapets', () => {
  const g = glb('rail-bridge.glb');
  assert.ok(Math.abs((g.max[0] - g.min[0]) - (B.deck.x1 - B.deck.x0) / U) < 0.01, `length ${(g.max[0] - g.min[0]).toFixed(3)} m`);
  assert.ok(Math.abs((g.max[2] - g.min[2]) - B.w / U) < 0.01, `width ${(g.max[2] - g.min[2]).toFixed(3)} m`);
  assert.ok(Math.abs(g.max[1] - 1.1) < 0.01, `rail ${g.max[1]} m over the road`);
  assert.ok(g.min[1] <= -B.top / U, `the piers and abutments reach the ground: ${g.min[1].toFixed(2)} m`);
  assert.ok(Math.abs(B.deckDepth / U - 1.0) < 1e-9 && Math.abs(B.roadW / U - 6.5) < 1e-9);
  assert.ok(g.buf.length / 1024 < 80, `${(g.buf.length / 1024).toFixed(1)} KB`);
  const F = J("return BUILDING_FOOTPRINTS['rail-bridge.glb'];");
  assert.strictEqual(F.length, 2, 'two parapets');
  F.forEach(([x0, z0, x1, z1]) => {
    assert.ok(Math.abs(x1 - x0 - (B.deck.x1 - B.deck.x0) / U) < 0.01 && Math.abs(z1 - z0 - 0.5) < 0.01, JSON.stringify([x0, z0, x1, z1]));
    assert.ok(Math.abs(Math.min(Math.abs(z0), Math.abs(z1)) - 3.25) < 0.01, 'outside the 6.5 m road');
  });
  // the piers in the model where the data has them
  const piers = [...new Set(g.verts.filter(v => v[3].startsWith('piers') && v[1] < -3).map(v => Math.round((B.model.x + v[0] * U) * 2) / 2))];
  B.piers.forEach(px => assert.ok(piers.some(p => Math.abs(p - px) < 1.2), `a pier at x ${px} (model: ${piers.sort((a, b) => a - b).join(', ')})`));
  const js = fs.readFileSync(path.join(ROOT, 'js', 'railbridge.js'), 'utf8');
  assert.ok(/railBridgeModelObstacles\(B\.model\.file, B\.model\.x, B\.z/.test(js) && /buildingPropModel\(B\.model\.file, g,/.test(js), 'placed and solid from its footprint');
  const bp = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'rail_bridge.py'), 'utf8');
  assert.ok(bp.includes('TOP = 13.6 / PU') && bp.includes('MID_X = 116.2') && B.top === 13.6 && B.model.x === 116.2, 'the model is built from the same numbers');
  assert.ok(bp.includes('X0, X1 = mx(95.2), mx(137.2)') && B.deck.x0 === 95.2 && B.deck.x1 === 137.2);
});

test('the Pass Road span model: 11 m on the west ramp\'s own grade, 7.5 m wide, its origin on the ramp\'s road; colliders are its parapets', () => {
  run(LA(true));
  const g = glb('pass-road-span.glb');
  const R = J(`const r = railBridgeRamps().find(r => r.id === 'west'); return { grade: (SITE.railBridge.top - r.footY) / r.L, mid: railBridgeRawSurfaceAt(${SP.model.x}, ${B.z}), ground: getAnalyticalGroundHeight(${SP.model.x}, ${B.z}) };`);
  run(LA(false));
  assert.ok(Math.abs((g.max[0] - g.min[0]) - (SP.x1 - SP.x0) / U) < 0.1, `length ${(g.max[0] - g.min[0]).toFixed(3)} m`);
  assert.ok(Math.abs((g.max[2] - g.min[2]) - B.w / U) < 0.01, `width ${(g.max[2] - g.min[2]).toFixed(3)} m`);
  // the rail's top at each end: the grade the model carries
  const rail = g.verts.filter(v => v[3].startsWith('railings')), top = s => Math.max(...rail.filter(v => s(v[0])).map(v => v[1]));
  const L = (SP.x1 - SP.x0) / U, slope = (top(x => x > L / 2 - 0.3) - top(x => x < -L / 2 + 0.3)) / (L - 0.3);
  assert.ok(Math.abs(slope - R.grade) < 0.003, `model grade ${(slope * 100).toFixed(2)} %, the ramp ${(R.grade * 100).toFixed(2)} %`);
  const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'pass_road_span.py'), 'utf8');
  const num = re => Number(py.match(re)[1]);
  assert.ok(Math.abs(num(/SURF_MID = ([\d.]+)/) - R.mid) < 1e-3, `origin at the ramp's road ${R.mid}`);
  assert.ok(Math.abs(num(/GROUND = ([\d.]+)/) - R.ground) < 0.02, `ground ${R.ground}`);
  const [a, b] = py.match(/SLOPE = ([\d.]+) \/ ([\d.]+)/).slice(1).map(Number);
  assert.ok(Math.abs(a / b - R.grade) < 1e-4, `SLOPE ${a} / ${b} vs ${R.grade}`);
  assert.ok(num(/MID_X = ([\d.]+)/) === SP.model.x && py.includes(`X0, X1 = mx(${SP.x0}), mx(${SP.x1})`) && py.includes(`O0, O1 = mx(${SP.o0}), mx(${SP.o1})`), 'built from the same numbers');
  assert.ok(g.min[1] <= (R.ground - R.mid) / U, `the abutments reach the ground: ${g.min[1].toFixed(2)} m`);
  const F = J("return BUILDING_FOOTPRINTS['pass-road-span.glb'];");
  assert.strictEqual(F.length, 2, 'two parapets');
  F.forEach(([x0, z0, x1, z1]) => assert.ok(Math.abs(x1 - x0 - L) < 0.1 && Math.abs(Math.min(Math.abs(z0), Math.abs(z1)) - 3.25) < 0.01, JSON.stringify([x0, z0, x1, z1])));
  const js = fs.readFileSync(path.join(ROOT, 'js', 'railbridge.js'), 'utf8');
  assert.ok(/buildingPropModel\(sp\.model\.file, g,/.test(js) && /railBridgeModelObstacles\(sp\.model\.file, sp\.model\.x, B\.z/.test(js), 'placed and solid from its footprint');
  assert.ok(fs.readFileSync(path.join(ROOT, 'assets', 'LICENSES.md'), 'utf8').includes('models/buildings/pass-road-span.glb'));
});

test('6.2 m or more from the rail top to the deck\'s underside wherever the rail runs under it; the piers and abutments clear the corridor', () => {
  const r = J(`railBuildProfile(); const B = SITE.railBridge, hw = B.w / 2;
    const under = railProfile.filter(p => Math.abs(p.z - B.z) <= hw + 0.5 && p.x >= B.deck.x0 && p.x <= B.deck.x1);
    const R = SITE.railCorridor.pts, seg = [R[0], R[1]], dx = seg[1][0] - seg[0][0], dz = seg[1][1] - seg[0][1], l = Math.hypot(dx, dz);
    const off = (x, z) => Math.abs((x - seg[0][0]) * dz - (z - seg[0][1]) * dx) / l;
    const pierCorners = B.piers.flatMap(px => [[-0.6, -4.8], [0.6, -4.8], [-0.6, 4.8], [0.6, 4.8]].map(([a, b]) => off(px + a, B.z + b)));
    const abut = [[B.deck.x0, B.deck.x0 + B.abutT], [B.deck.x1 - B.abutT, B.deck.x1]].flatMap(([a, b]) => [a, b].flatMap(x => [off(x, B.z - hw), off(x, B.z + hw)]));
    return { n: under.length, top: Math.max(...under.map(p => p.y + RAIL_TOP)), pier: Math.min(...pierCorners), abut: Math.min(...abut), half: SITE.railCorridor.w / 2 };`);
  assert.ok(r.n >= 4, `${r.n} rail points under the deck`);
  const clear = (B.top - B.deckDepth - r.top) / U;
  assert.ok(clear >= B.clearanceM, `clearance ${clear.toFixed(3)} m over the rail top ${r.top.toFixed(2)}`);
  assert.ok(r.pier >= r.half + 0.5, `piers ${r.pier.toFixed(2)} from the line (corridor ${r.half})`);
  assert.ok(r.abut >= r.half + 0.5, `abutments ${r.abut.toFixed(2)} from the line`);
});

test('over Pass Road: an open span, 4.5 m or more over its asphalt, its lanes clear of the abutments and every collider, and nothing under it stands on the span', () => {
  run(LA(true));
  const r = J(`const B = SITE.railBridge, S = B.spans[0], P = KELO_ROADS.find(r => r.id === S.road), hw = B.w / 2;
    // Pass Road's lanes where they pass under the bridge's line
    const lanes = []; for (let i = 1; i < P.pts.length; i++) { const [ax, az] = P.pts[i - 1], [bx, bz] = P.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l * 2);
      for (let k = 0; k <= n; k++) for (let o = -P.w / 2; o <= P.w / 2 + 1e-9; o += P.w / 8) { const t = k / n, x = ax + (bx - ax) * t - (bz - az) / l * o, z = az + (bz - az) * t + (bx - ax) / l * o;
        if (Math.abs(z - B.z) <= hw) lanes.push([x, z]); } }
    const head = Math.min(...lanes.map(([x, z]) => railBridgeRawSurfaceAt(x, z) - B.deckDepth - getAnalyticalGroundHeight(x, z)));
    const face = Math.min(...lanes.map(([x]) => Math.min(x - S.o0, S.o1 - x)));
    const obs = [...railBridgeModelObstacles(B.model.file, B.model.x, B.z, 'deck'), ...railBridgeModelObstacles(S.model.file, S.model.x, B.z, S.id), ...railBridgeRampObstacles(), ...railBridgeUnderObstacles()];
    const hit = lanes.filter(([x, z]) => obs.some(o => obstacleProbe(o, x, z).d < 0.05)).length;
    // from on top of the span the parapets are there; from under it the road surface is not
    const mid = railBridgeRawSurfaceAt(S.model.x, B.z);
    railBridgeBot = null;
    const groundSide = [railBridgeSurfaceAt(62, B.z), railBridgeSurfaceAt(62, B.z, 0.05), getIslandGroundHeight(62, B.z)];
    const topSide = railBridgeSurfaceAt(62, B.z, mid);
    state.botPos.x = 62; state.botPos.z = B.z + hw - 1; railBridgeNoteBot(railBridgeRawSurfaceAt(62, B.z + hw - 1));
    const parapetOnTop = obs.filter(o => o.overhead).some(o => obstacleProbe(o, 62, B.z + hw - 0.5).d < 0.05);
    railBridgeBot = null;
    return { n: lanes.length, head, face, hit, groundSide, topSide, mid, parapetOnTop, ground: getAnalyticalGroundHeight(62, B.z) };`);
  run(LA(false));
  assert.ok(r.n > 100, `${r.n} lane points under the line`);
  assert.ok(r.head / U >= SP.clearanceM, `${(r.head / U).toFixed(2)} m from the span's underside to Pass Road's asphalt`);
  assert.ok(r.face >= 1.0, `Pass Road's lanes ${r.face.toFixed(2)} from the abutment faces`);
  assert.strictEqual(r.hit, 0, 'no collider on Pass Road\'s lanes');
  assert.deepStrictEqual(r.groundSide.slice(0, 2), [null, null], 'under the span the road surface is not there');
  assert.ok(Math.abs(r.groundSide[2] - r.ground) < 1e-9, 'Pass Road under it stays on the ground');
  assert.strictEqual(r.topSide, r.mid, 'on top of it is the road');
  assert.ok(r.parapetOnTop, 'on top, the parapets are in the way');
});

test('the ramps fall 8 % or less, start at the deck\'s road and end on the drawn ground, never under it', () => {
  run(LA(true));
  const r = J(`const out = []; railBridgeRamps().forEach(r => { let worst = 0, below = Infinity, prev = null;
      for (let d = 0; d <= r.L + 1e-9; d += 0.5) { const y = railBridgeRampY(r, d); if (prev !== null) worst = Math.max(worst, Math.abs(y - prev) / 0.5); prev = y;
        const p = railBridgeRampPoint(r, d); below = Math.min(below, y - getAnalyticalGroundHeight(p.x, p.z)); }
      const f = r.pts[r.pts.length - 1];
      out.push({ id: r.id, L: r.L, worst, below, top: railBridgeRampY(r, 0), foot: railBridgeRampY(r, r.L) - getAnalyticalGroundHeight(f[0], f[1]) }); }); return out;`);
  run(LA(false));
  assert.deepStrictEqual(r.map(x => x.id).sort(), ['east', 'west']);
  r.forEach(x => {
    assert.ok(x.worst <= B.maxGrade + 1e-9, `${x.id}: ${(x.worst * 100).toFixed(2)} % over ${x.L.toFixed(1)} units`);
    assert.ok(x.below >= -1e-6, `${x.id}: under the ground by ${(-x.below).toFixed(2)}`);
    assert.strictEqual(x.top, B.top);
    assert.ok(Math.abs(x.foot) < 1e-9, `${x.id}: foot ${x.foot} off the ground`);
  });
});

test('nothing of it or its lanes on the runway field or its taxiway, the truck loop or its exit, the helipad\'s pad or clear zone, the farm or the town', () => {
  run(LA(true));
  const deck = footprintPoints(), lanes = ['bridge_lane', 'helipad_link'].flatMap(roadPoints);
  const S = J(`return { pad: SITE.pads.find(p => p.id === 'helipad'), H: SITE.helipad, farm: SITE.farmSites, town: SITE.town,
    roads: KELO_ROADS.filter(r => r.id === 'plant_loop' || r.id === 'plant_exit') };`);
  const reserve = J(`return ${JSON.stringify([...deck, ...lanes].map(p => [p[0], p[1]]))}.filter(([x, z]) => onRunwayReserve(x, z)).length;`);
  run(LA(false));
  assert.ok(deck.length > 1000 && lanes.length > 500, `${deck.length} + ${lanes.length} points`);
  assert.strictEqual(reserve, 0, 'no point on the runway field or its taxiway');
  const inBox = (b, x, z) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
  const dist = (r, x, z) => Math.min(...r.pts.slice(1).map((b, i) => { const a = r.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }));
  [...deck, ...lanes].forEach(([x, z, id]) => {
    const at = `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    S.roads.forEach(r => assert.ok(dist(r, x, z) > r.w / 2, `${at} on ${r.id}`));
    assert.ok(!S.farm.some(f => inBox(f, x, z)), `${at} on a farm site`);
    assert.ok(!inBox(S.town, x, z), `${at} in the town`);
    // (the Helipad link is the way in to the pad)
    if (id === 'helipad_link') return;
    assert.ok(!inBox(S.pad, x, z), `${at} on the helipad's pad`);
    assert.ok(Math.hypot(x - S.H.x, z - S.H.z) > S.H.r + S.H.clear, `${at} in the helipad's clear zone`);
  });
});

test('no pier, abutment or ramp on the platforms; under the deck over Valley Station\'s end there is head room', () => {
  run(LA(true));
  const r = J(`railBuildProfile(); const R = SITE.railCorridor, B = SITE.railBridge, hw = B.w / 2;
    const plats = [R.platform, R.laStop].map(p => { const y = railProfile.reduce((b, q) => (Math.abs(q.z - p.z) < Math.abs(b.z - p.z) ? q : b), railProfile[0]).y, px = p.x + RAIL_GAUGE / 2 + 2.82 * SITE.unitsPerMetre;
      return { box: [px - 2 * SITE.unitsPerMetre, p.z - p.len / 2, px + 2 * SITE.unitsPerMetre, p.z + p.len / 2], top: y + RAIL_TOP + RAIL_PLATFORM_H }; });
    const solid = [...B.piers.map(px => [px - 0.6, B.z - 4.8, px + 0.6, B.z + 4.8, 'pier ' + px]),
      [B.deck.x0, B.z - hw, B.deck.x0 + B.abutT, B.z + hw, 'west abutment'], [B.deck.x1 - B.abutT, B.z - hw, B.deck.x1, B.z + hw, 'east abutment']];
    const over = plats.filter(p => p.box[1] < B.z + hw && p.box[3] > B.z - hw && p.box[0] < B.deck.x1 && p.box[2] > B.deck.x0);
    return { plats, solid, over: over.length, head: Math.min(...over.map(p => B.top - B.deckDepth - p.top)) };`);
  const ramps = footprintPoints().filter(p => p[2] !== 'deck');
  run(LA(false));
  const hit = (b, x0, z0, x1, z1) => x0 < b[2] && x1 > b[0] && z0 < b[3] && z1 > b[1];
  r.plats.forEach(p => {
    r.solid.forEach(([x0, z0, x1, z1, id]) => assert.ok(!hit(p.box, x0, z0, x1, z1), `${id} on a platform ${JSON.stringify(p.box)}`));
    ramps.forEach(([x, z, id]) => assert.ok(!(x > p.box[0] && x < p.box[2] && z > p.box[1] && z < p.box[3]), `${id} ramp at ${x.toFixed(1)}, ${z.toFixed(1)} on a platform`));
  });
  // (2026-12-15: Valley Station moved north off East Road; the deck is over its north end, North Yard's starts north of it)
  assert.strictEqual(r.over, 1, 'the deck passes over Valley Station\'s north end');
  assert.ok(r.head / U >= 3.0, `${(r.head / U).toFixed(2)} m from a platform to the deck's underside`);
});

test('1 m or more between the bridge, its ramps and lanes and the asphalt plant\'s machines (their colliders)', () => {
  const { run: run2, ctx } = loadBundle();
  ctx.__THREE = require('three');
  run2(`THREE = __THREE; const __any = new Proxy(function () {}, { get: (o, p) => p === Symbol.toPrimitive ? () => 0 : __any, apply: () => __any });
    const __oc = document.createElement; document.createElement = function (t) { const e = __oc.call(this, t), g = e.getContext;
      e.getContext = (...a) => new Proxy(g ? g.apply(e, a) : {}, { get: (o, p) => (p in o ? o[p] : __any), set: (o, p, v) => { o[p] = v; return true; } }); return e; };
    buildBatchPlantModel(); buildAsphaltPlantModel();`);
  const A = JSON.parse(run2('JSON.stringify(aggregatePlantObstacles().filter(o => o.plant === "asphalt"))'));
  assert.ok(A.length > 20, `${A.length} asphalt plant colliders`);
  run(LA(true));
  const pts = [...footprintPoints(), ...['bridge_lane', 'helipad_link'].flatMap(roadPoints)];
  run(LA(false));
  let worst = Infinity, at = null;
  pts.forEach(([x, z, id]) => A.forEach(o => { const d = Math.hypot(x - o.x, z - o.z) - o.r; if (d < worst) { worst = d; at = [id, x, z, o.x, o.z]; } }));
  assert.ok(worst / U >= 1.0, `${(worst / U).toFixed(2)} m from the asphalt plant at ${JSON.stringify(at)}`);
});

test('LA off: no bridge, Helipad Lane crosses the corridor as before; LA on: the bridge, no crossing, the lanes to it', () => {
  const off = J(`${LA(false)} return { s: railBridgeSurfaceAt(97, -94), lane: (keloRoadAt(116, -110.1) || {}).id, bridge: keloRoadAt(0, -94) && keloRoadAt(0, -94).id, link: keloRoadAt(285, -174) };`);
  assert.deepStrictEqual(off, { s: null, lane: 'helipad_lane', bridge: null, link: null });
  const on = J(`${LA(true)} return { s: railBridgeSurfaceAt(97, -94), lane: keloRoadAt(116, -110.1), west: (keloRoadAt(0, -94) || {}).id, lane2: (keloRoadAt(-127, -122) || {}).id,
    east: (keloRoadAt(240, -121.6) || {}).id, link: (keloRoadAt(285, -174) || {}).id, heli: (keloRoadAt(150, -132) || {}).id, beside: railBridgeSurfaceAt(97, -81) };`);
  run(LA(false));
  assert.strictEqual(on.s, B.top);
  assert.strictEqual(on.lane, null, 'nothing crosses the rail at (116, -110.1)');
  assert.deepStrictEqual([on.west, on.lane2, on.east, on.link, on.heli], ['rail_bridge', 'bridge_lane', 'rail_bridge_east', 'helipad_link', undefined]);   // (no Helipad Lane with LA on)
  assert.strictEqual(on.beside, null, 'off the bridge beside it');
  const rw = fs.readFileSync(path.join(ROOT, 'js', 'railway.js'), 'utf8');
  assert.ok(!/crossing\(116, /.test(rw), 'the level crossing is not built');
  assert.ok(/railBridgeSync\(on, overFrames === true\)/.test(rw), 'the bridge comes and goes with the railway');
});

test('driving it: no step from Bridge Lane over the bridge to the Helipad link; Pass Road under the span stays on the ground', () => {
  const r = J(`${LA(true)} const roads = ['bridge_lane', 'rail_bridge', 'rail_bridge_east', 'helipad_link'].map(id => KELO_ROADS.find(r => r.id === id));
    const path = []; roads.forEach(r => r.pts.forEach(p => { const l = path[path.length - 1]; if (!l || l[0] !== p[0] || l[1] !== p[1]) path.push(p); }));
    let worst = 0, bridge = 0, prev = null, top = 0, n = 0, at = null;
    for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az), k = Math.ceil(l / 0.25);
      for (let j = 0; j <= k; j++) { const x = ax + (bx - ax) * j / k, z = az + (bz - az) * j / k;
        // (a vehicle: it comes from the height it was at)
        const b = railBridgeSurfaceAt(x, z, prev ? prev.y : undefined), y = Math.max(getAnalyticalGroundHeight(x, z), b ?? -Infinity);
        const st = prev ? Math.abs(y - prev.y) / Math.max(1e-6, Math.hypot(x - prev.x, z - prev.z)) : 0;
        if (st > worst) { worst = st; at = [x, z, prev.y, y]; }
        if (prev && b !== null && prev.b !== null) bridge = Math.max(bridge, st);
        prev = { x, y, z, b }; top = Math.max(top, y); n++; } }
    // down Pass Road under the span, from the ground
    const P = KELO_ROADS.find(r => r.id === 'pass_road'); let lift = 0, py = null;
    for (let z = -70; z >= -104; z -= 0.25) { const x = 62, b = railBridgeSurfaceAt(x, z, py ?? undefined), g = getAnalyticalGroundHeight(x, z), y = Math.max(g, b ?? -Infinity); lift = Math.max(lift, y - g); py = y; }
    return { worst, bridge, top, n, at, lift };`);
  run(LA(false));
  assert.ok(r.n > 1000);
  assert.strictEqual(r.top, B.top, 'it goes over the deck');
  assert.ok(r.bridge <= B.maxGrade + 1e-6, `on the bridge and ramps: ${(r.bridge * 100).toFixed(2)} %`);
  // off it the lanes follow the drawn ground: no step anywhere
  assert.ok(r.worst <= 0.2, `steepest step ${(r.worst * 100).toFixed(1)} % at ${JSON.stringify(r.at)} (the ramps are 8 % or less; the lanes follow the ground)`);
  assert.strictEqual(r.lift, 0, 'Pass Road under the span is not lifted onto it');
});

// (Coordinator, 2026-12-15: the ramps' side walls were flat untextured planes, and the pier faces striped)
test('the ramps\' walls: precast panels, a coping and a footing, drawn no wider than their colliders; the concrete is Blender\'s, shipped here', async () => {
  const { run: run2, ctx } = loadBundle();
  ctx.__THREE = require('three');
  // (real three.js; textures are not loaded in node)
  run2(`THREE = Object.assign({}, __THREE, { TextureLoader: function () { this.load = () => new __THREE.Texture(); } });
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true }); railBridgeRampCache = null;`);
  const r = JSON.parse(run2(`JSON.stringify((() => {
    const g = railBridgeRampMesh(), B = SITE.railBridge, H = B.roadW / 2, out = { parts: {} };
    g.children.forEach(m => {
      const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv; let lo = Infinity, hi = -Infinity, over = -Infinity, under = Infinity, n = 0;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), on = railBridgeOnRamp(x, z, 2); if (!on) continue; n++;
        lo = Math.min(lo, on.off); hi = Math.max(hi, on.off);
        over = Math.max(over, y - (railBridgeRampY(on.r, on.d) + RAIL_BRIDGE_WALL_H));
        under = Math.min(under, y - getAnalyticalGroundHeight(x, z));
      }
      out.parts[m.name] = { n, lo, hi, over, under, uv: !!uv, map: !!m.material.map, mat: m.material.name };
    });
    // the walls' colliders: their outer faces
    out.colOut = Math.max(...railBridgeRampObstacles().map(o => { const on = railBridgeOnRamp(o.x, o.z, 2); return on ? on.off + o.hd : -Infinity; }));
    out.H = H; out.T = RAIL_BRIDGE_WALL_T; out.W = RAIL_BRIDGE_WALL; out.tile = RAIL_BRIDGE_TEX_TILE;
    out.mats = Object.entries(railBridgeModelMats()).map(([k, m]) => [k, m.name, !!m.map]);
    return out; })())`));
  const W = r.parts['railBridgeRamps:walls'], C = r.parts['railBridgeRamps:coping'], R = r.parts['railBridgeRamps:road'];
  assert.ok(W && C && R && W.n > 1000 && C.n > 1000, JSON.stringify(Object.keys(r.parts)));
  assert.ok(W.map && W.uv && W.mat === 'railBridge:precast_panel', 'the walls are the precast panels, laid on with UVs');
  assert.ok(C.map && C.mat === 'railBridge:cast_concrete', 'the coping and footing are cast concrete');
  // drawn within the walls' colliders: the footing's face is their outside, the panels and coping inside it
  assert.ok(Math.abs(r.colOut - (r.H + r.T)) < 1e-6, `colliders' outside ${r.colOut} vs ${r.H + r.T}`);
  assert.ok(Math.abs(C.hi - r.colOut) < 0.01 && W.hi <= r.colOut - r.W.foot + 0.01, `drawn to ${C.hi.toFixed(3)} (footing), panels to ${W.hi.toFixed(3)}; colliders to ${r.colOut.toFixed(3)}`);
  assert.ok(W.lo >= r.H - 0.01 && C.lo >= r.H - 0.01, 'nothing over the road');
  // real sizes: a 0.15 m footing 0.3 m high, a 0.15 m coping overhanging 0.05 m, 0.8 m over the road at most
  assert.deepStrictEqual([r.W.foot, r.W.footH, r.W.cope, r.W.copeOver].map(v => +(v / U).toFixed(3)), [0.15, 0.3, 0.15, 0.05]);
  // (on the curves a point beside the centre line is measured from the nearest centre point, a little along: 0.03)
  assert.ok(W.over <= 0.03 && C.over <= 0.03 && C.over > -0.01, `coping top ${C.over.toFixed(3)} from the parapet height`);
  assert.ok(C.under < -0.29 && C.under > -0.6, `the footing goes ${(-C.under).toFixed(2)} into the ground`);
  // the texture: one tile is 3.0 m, panels 1.5 m with 20 mm joints (tools/blender/buildings/bridge_concrete_textures.py)
  assert.ok(Math.abs(r.tile / U - 3.0) < 1e-9);
  const tex = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'bridge_concrete_textures.py'), 'utf8');
  assert.ok(/TILE_M = 3\.0/.test(tex) && /PANEL_M = 1\.5/.test(tex) && /JOINT_M = 0\.020/.test(tex));
  ['precast_panel', 'cast_concrete'].forEach(set => ['diff', 'nor_gl', 'rough'].forEach(k => {
    const b = fs.readFileSync(path.join(ROOT, 'assets', 'textures', 'blender', `${set}_${k}_1k.webp`));
    assert.ok(b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' && b.length > 20000, `${set}_${k}: a real webp (${b.length} bytes)`);
  }));
  const lic = fs.readFileSync(path.join(ROOT, 'assets', 'LICENSES.md'), 'utf8');
  assert.ok(lic.includes('assets/textures/blender/') && lic.includes('bridge_concrete_textures.py'), 'recorded in assets/LICENSES.md');
  // the models' concrete by name: the deck, fascia, parapets and piers cast, the abutments precast panels
  assert.deepStrictEqual(r.mats.map(([k, n, t]) => [k, n, t]), [['bridge_concrete', 'railBridge:cast_concrete', true], ['bridge_concrete_dark', 'railBridge:cast_concrete', true], ['bridge_panel', 'railBridge:precast_panel', true]]);
  ['rail-bridge.glb', 'pass-road-span.glb'].forEach(f => {
    const g = glb(f), mats = g.json.materials.map(m => m.name);
    ['bridge_concrete', 'bridge_concrete_dark', 'bridge_panel'].forEach(n => assert.ok(mats.includes(n), `${f}: ${n} in ${mats}`));
    const abut = g.json.nodes.filter(n => n.mesh !== undefined && /^abutments/.test(n.name)).flatMap(n => g.json.meshes[n.mesh].primitives.map(p => mats[p.material]));
    assert.deepStrictEqual([...new Set(abut)].filter(n => n !== 'bridge_asphalt'), ['bridge_panel'], `${f}: the abutments' concrete is panels`);
  });
});

test('the drawn deck goes once the bridge model is in (left hidden, js/chunks.js merged its piers into the model\'s own and they fought)', async () => {
  const { run: run2, ctx } = loadBundle();
  ctx.__THREE = require('three');
  run2(`THREE = Object.assign({}, __THREE, { TextureLoader: function () { this.load = () => new __THREE.Texture(); } });
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true }); railBridgeRampCache = null;
    scene = new THREE.Scene(); addObstacle = () => {};
    globalThis.__files = []; buildingModelFile = f => { __files.push(f); return Promise.resolve(new THREE.Group()); };
    railBridgeBuild3D(); globalThis.__before = !!railBridgeGroup.getObjectByName('railBridgeDrawn');`);
  await new Promise(res => setImmediate(res));
  const r = JSON.parse(run2(`JSON.stringify({ before: __before, after: !!railBridgeGroup.getObjectByName('railBridgeDrawn'), models: railBridgeGroup.children.filter(c => c.userData.buildingModel).map(c => c.userData.buildingModel), files: [...new Set(__files)] })`));
  assert.strictEqual(r.before, true, 'drawn until the model is in');
  assert.strictEqual(r.after, false, 'gone (not just hidden) once it is');
  assert.deepStrictEqual(r.models.sort(), ['pass-road-span.glb', 'rail-bridge.glb']);
  run2('railBridgeRemove3D();');
});
