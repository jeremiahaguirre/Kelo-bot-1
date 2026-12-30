// The studio lot's working buildings (js/lastudiolot.js LA_HOUSES, tools/blender/studio/set_lot.py): each hall fits the shell it stands in, its foot on the floor, the way in
// through its big door free, few meshes, and both sides name the same door
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), U = 1.6, F = 0.2;
const HOUSES = Function('return ' + read('js/lastudiolot.js').match(/const LA_HOUSES = (\{[^}]*\})/)[1])(), K = 0.416, studio = read('js/lastudio.js');
// the shells, in units: width, depth, height, door [from, to, clear height] (stages: sheet C-103's pixels; the others as js/lastudio.js builds them)
const stage = (a, b) => [(b - a) * K, 145 * K, 20, [-3.5, 7.5, 7.4]], SHELL = { stage1: stage(690, 820), stage3: stage(995, 1120) };
for (const m of studio.matchAll(/\['(\w+)', '[A-Z &]+', [^,]+, ([\d.]+), ([\d.]+), ([\d.]+), (\[[^\]]+\])/g)) SHELL[m[1]] = [+m[2], +m[3], +m[4], JSON.parse(m[5])];
if (HOUSES.grip) { const m = studio.match(/id: 'grip'[^\n]*D: (\d+), H: ([\d.]+)[^\n]*door: (\[[^\]]+\])/); SHELL.grip = [24.88, +m[1], +m[2], JSON.parse(m[3])]; }
function faces(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/studio', file)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = 28 + n, P = [];
  for (const d of j.nodes) { if (d.mesh === undefined) continue; const p = j.meshes[d.mesh].primitives[0], a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], o = bin + (v.byteOffset || 0) + (a.byteOffset || 0), s = v.byteStride || 6, T = d.translation || [0, 0, 0], S = d.scale || [1, 1, 1];
    assert.equal(a.componentType, 5122); const q = []; for (let k = 0; k < a.count; k++) q.push([0, 1, 2].map(i => Math.max(-1, b.readInt16LE(o + k * s + i * 2) / (a.normalized ? 32767 : 1)) * S[i] + T[i]));
    const ia = j.accessors[p.indices], iv = j.bufferViews[ia.bufferView], io = bin + (iv.byteOffset || 0) + (ia.byteOffset || 0), w = ia.componentType === 5125 ? 4 : 2; for (let k = 0; k + 2 < ia.count; k += 3) P.push([0, 1, 2].map(i => q[w === 4 ? b.readUInt32LE(io + (k + i) * 4) : b.readUInt16LE(io + (k + i) * 2)])); }
  return { P, meshes: j.meshes.length, bytes: b.length };
}
for (const id in HOUSES) test(id + ': fits its shell, stands on the floor, and one can walk in', () => {
  const G = faces(HOUSES[id]), [W, D, H, door] = SHELL[id], lo = [9, 9, 9], hi = [-99, -99, -99]; for (const t of G.P) for (const p of t) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  assert.ok(lo[0] * U > -W / 2 + 0.3 && hi[0] * U < W / 2 - 0.3, 'width ' + [lo[0], hi[0]]); assert.ok(lo[2] * U > -D + 0.3 && hi[2] < 0.01, 'depth ' + [lo[2], hi[2]]);
  assert.ok(lo[1] > -0.02 && lo[1] < 0.02, 'foot ' + lo[1]); assert.ok(hi[1] * U + F < H - 0.1, 'height ' + hi[1]);
  assert.ok(G.meshes <= 4 && G.P.length < 65000 && G.bytes < 3e6, [G.meshes, G.P.length, G.bytes].join());
  // the way in: 1.4 m wide, 2.2 m high, 3 m deep in the middle of the door
  const m = (door[0] + door[1]) / 2 / U; for (const t of G.P) { const a = [0, 1, 2].map(i => Math.min(...t.map(p => p[i]))), b = [0, 1, 2].map(i => Math.max(...t.map(p => p[i]))); assert.ok(!(b[0] > m - 0.7 && a[0] < m + 0.7 && b[1] > 0.1 && a[1] < 2.2 && b[2] > -3), 'in the way ' + a + ' ' + b); }
});
test('every house of the lot has its shell with an open door, and its room is kept when the lens is away', () => {
  for (const id in HOUSES) assert.ok(SHELL[id], id); assert.match(studio, /laStudioHouse\(W, \{ id: 'stage' \+ st\.n/); assert.match(read('js/lastudiolot.js'), /solidKept = !on/);
});
test('the gate: 5.5 m clear for cars, 4.7 m high, the guard can get in; a bay of the railing is as long as it is set', () => {
  const G = faces('lot-gate.glb').P, box = t => [0, 1, 2].flatMap(i => [Math.min(...t.map(p => p[i])), Math.max(...t.map(p => p[i]))]), free = (x0, x1, y0, y1, z0, z1) => { for (const t of G) { const b = box(t); assert.ok(!(b[1] > x0 && b[0] < x1 && b[3] > y0 && b[2] < y1 && b[5] > z0 && b[4] < z1), 'in the way ' + b.map(v => v.toFixed(2))); } };
  free(-2.7, 2.7, 0.05, 4.7, -3, 2); free(5.5, 6.2, 0.5, 2.1, -0.95, -0.55);   // (the guard's door: on the side away from the drive, behind the railing)
  // the name: free on the beam, over both piers' crowns, nothing behind it but the other side's letters
  const L = G.filter(t => t.some(p => p[1] > 5.95)), y = L.flat().map(p => p[1]), x = L.flat().map(p => p[0]); assert.ok(L.length > 500 && Math.max(...y) > 6.7 && Math.max(...y) < 7, 'letters ' + [L.length, Math.max(...y)]); assert.ok(Math.max(...x) < 4.6 && Math.min(...x) > -4.6);
  const area = t => { const u = t[1].map((v, i) => v - t[0][i]), w = t[2].map((v, i) => v - t[0][i]); return Math.abs(u[0] * w[1] - u[1] * w[0]) / 2; }; assert.ok(L.filter(t => boxOf(t)[2].every((v, i, q) => Math.abs(v - q[0]) < 0.004)).reduce((s, t) => s + area(t), 0) < 0.62 * 2 * 8.6 * 0.92, 'no board behind the letters');
  const r = faces('lot-rail.glb').P.flat(), hi = Math.max(...r.map(p => p[0])); assert.ok(Math.abs(hi * U - 6.4) < 0.5, 'bay ' + hi); assert.ok(Math.min(...r.map(p => p[1])) > -0.01);
});
// The outsides after his drawing (tools/blender/studio/set_fronts.py)
const nodesOf = file => { const b = fs.readFileSync(path.join(ROOT, 'assets/models/studio', file)); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))).nodes.map(n => n.name); };
const boxOf = t => [0, 1, 2].map(i => [Math.min(...t.map(p => p[i])), Math.max(...t.map(p => p[i]))]), inWay = (T, w) => T.find(t => boxOf(t).every(([a, b], i) => b > w[i][0] && a < w[i][1]));
test('the casting offices: as wide and deep as their shell, two storeys, the door 1.7 m wide and 2.1 m high is free, one can walk along the front', () => {
  const G = faces('lot-casting.glb').P, all = G.flat(), lim = i => all.reduce(([a, b], p) => [Math.min(a, p[i]), Math.max(b, p[i])], [99, -99]), x = lim(0), y = lim(1), z = lim(2);
  assert.ok(Math.abs((x[1] - x[0]) * U - 185 * K) < 3.8, 'width ' + x)   // (with the shrubs' boxes at both ends)
 ; assert.ok(z[0] * U > -24 - 1.6 && z[0] * U < -24, 'depth ' + z); assert.ok(y[0] > -0.02 && y[0] < 0.02 && y[1] > 9.5 && y[1] < 12.5, 'height ' + y);
  for (const n of ['Front', 'Roof']) assert.ok(nodesOf('lot-casting.glb').includes(n));
  let t = inWay(G, [[-0.85, 0.85], [0.35, 2.1], [-3, 2]]); assert.ok(!t, 'door ' + (t && boxOf(t)));   // (the fence stands 2.8 m before the front, his way 1.4 m before it)
  t = inWay(G, [[-24, 24], [0.05, 2.1], [0.85, 2.7]]); assert.ok(!t, 'along the front ' + (t && boxOf(t)));
});
test('the stages: each front as wide as its shell with its gable, big and small door free, the stairs beside it reach the ground', () => {
  for (const [n, px, big, small] of [[1, 130, 1.25, -5], [2, 127, -1.875, 4.375], [3, 125, 1.25, -5]]) {
    const G = faces(`lot-front${n}.glb`).P, W = px * K / U, main = G.filter(t => boxOf(t)[1][0] > 15), x = [Math.min(...main.flat().map(p => p[0])), Math.max(...main.flat().map(p => p[0]))], top = Math.max(...G.flat().map(p => p[1]));
    assert.ok(Math.abs(x[1] + x[0]) < 0.3 && top > 17 && top < 20, [n, x, top].join()); assert.ok(Math.min(...G.flat().map(p => p[1])) > -0.02);
    for (const [a, b, h] of [[big - 3.4, big + 3.4, 7.4], [small - 0.6, small + 0.6, 2.3]]) { const t = inWay(G, [[a, b], [0.05, h], [-1, 6]]); assert.ok(!t, n + ' door ' + (t && boxOf(t))); }
    const st = G.flat().filter(p => Math.abs(p[0]) > W / 2 + 0.3 && p[1] < 8); assert.ok(st.length > 200 && Math.min(...st.map(p => p[1])) < 0.02, 'stairs');
  }
});
test('the yard: a real box truck, and nothing before a stage reaches the painted walk or a door', () => {
  const t = faces('lot-truck.glb').P.flat(), s = [0, 1, 2].map(i => Math.max(...t.map(p => p[i])) - Math.min(...t.map(p => p[i]))); assert.ok(s[0] > 2.3 && s[0] < 2.9 && s[1] > 3.2 && s[1] < 3.6 && s[2] > 7 && s[2] < 8, s.join());
  const y = faces('lot-yard.glb').P.flat(), z = Math.max(...y.map(p => p[2])), x0 = Math.min(...y.map(p => p[0])), x1 = Math.max(...y.map(p => p[0])); assert.ok(z < 4.6, 'walk ' + z); assert.ok(x0 > 2.9 && x1 < 13, [x0, x1].join());
  assert.match(read('js/lastudiolot.js'), /beside: \{ 1: -2, 2: 27, 3: -2 \}/);   // (the big door's middle: 2 to the west of the front's; Stage 2's things on the east side, its small door is on the west)
});
test('inside the gate: crane, lamps and truck stand off the drive and off his ways; the open iron leaves leave them free too', () => {
  const lot = read('js/lastudiolot.js'), IN = Function('return ' + lot.match(/const LA_YARD_IN = (\{[^\n]*\});/)[1])(), gx = -14.6, z1 = 22.9, boxes = [];   // (the gate's place: js/lastudio.js, measured in the game)
  const put = (file, [x, z, ry]) => { const c = Math.cos(ry), s = Math.sin(ry); for (const t of faces(file).P) { const p = t.map(q => [x + (q[0] * c + q[2] * s) * U, q[1], z + (q[2] * c - q[0] * s) * U]); if (Math.min(...p.map(q => q[1])) < 2.2 && Math.max(...p.map(q => q[1])) > 0.12) boxes.push([Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[2])), Math.max(...p.map(q => q[2]))]); } };
  put('lot-gear.glb', IN.gear); put('lot-truck.glb', IN.truck); put('lot-gate.glb', [gx, z1, 0]);
  const hub = 17.2, walk = z1 - 2.2, ways = [[[gx, z1 + 2], [gx, hub]], [[gx, hub], [gx - 11.5, hub]], [[gx - 11.5, hub], [gx - 11.5, walk]], [[gx - 11.5, walk], [-80.1, walk]], [[gx, hub], [gx + 12.5, hub]], [[gx + 12.5, hub], [gx + 12.5, walk]], [[gx + 12.5, walk], [27, walk]], [[gx, hub], [gx, -8.1]], [[gx, -8.1], [-107.7, -8.1]]], r = 0.55;
  assert.match(read('js/lastudio.js'), /castingPts = \[\{ x: gx - 11\.5, z: hubZ/);
  for (const [a, b] of ways) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, q = boxes.find(q => x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r); assert.ok(!q, `in the way at ${x.toFixed(1)}, ${z.toFixed(1)}: ` + (q || []).map(v => v.toFixed(2))); } }
  assert.ok(!boxes.some(q => q[1] > gx - 4.3 && q[0] < gx + 4.0 && q[3] < z1 - 2 && q[2] > -10), 'the drive');
});
test('the casting offices are no dearer than they need be; the gate is three meshes', () => {
  assert.ok(faces('lot-casting.glb').P.length < 34000); assert.ok(faces('lot-gate.glb').meshes <= 3 && faces('lot-rail.glb').meshes <= 2);
});
test('the paving throws light back at a wall in the shade, by day only; no motes over LA', () => {
  const src = read('js/lastudiolot.js'), fn = src.slice(src.indexOf('function laBounceTick()'), src.indexOf('// LA stands and is dressed'));
  const run = (night, y) => Function('LA_BOUNCE', 'SKY_STATE', 'sunLight', 'LA_BOUNCE_GROUND', fn + 'laBounceTick(); return LA_BOUNCE.laBounce.value.v;')({ laBounce: { value: { copy(c) { this.v = c.v; return this; }, multiplyScalar(k) { this.v *= k; return this; } } } }, { night, lightDir: { y } }, { color: { v: 1 }, intensity: 4.6 }, 0.34);
  assert.ok(run(0, 0.95) > 1.2 && run(0, 0.95) < 1.7); assert.equal(run(1, 0.95), 0); assert.ok(run(0, 0.05) < 0.1);
  const amb = read('js/ambience.js'); assert.match(amb.slice(amb.indexOf('function ambAirLook()')), /^function ambAirLook\(\) \{[^]{0,200}if \(inLA\) return null;/);
});
test('Stage 2: its big door is half open to who comes by; the lock behind it is 5 m deep, clear of the door, and the door is whole while the lens is inside', () => {
  const G = faces('lot-stage2.glb').P, all = G.flat(), lim = i => [Math.min(...all.map(p => p[i])), Math.max(...all.map(p => p[i]))], [x, y, z] = [0, 1, 2].map(lim), lot = read('js/lastudiolot.js');
  const K9 = Function('return ' + lot.match(/const LA_LOCK = (\{[^\n]*\});/)[1])(); assert.ok(x[0] * U <= K9.x0 + 0.1 && x[0] * U > K9.x0 - 0.2 && x[1] * U >= K9.x1 - 0.1 && x[1] * U < K9.x1 + 0.2, 'as wide as the door ' + x); assert.ok(y[0] > -0.02 && y[1] * U + F > K9.h, 'its ceiling over the door'); assert.ok(z[0] > -5.05 && z[1] < 0.01);
  assert.ok(faces('lot-stage2.glb').meshes === 1 && G.length < 9000); assert.match(studio, /laLockAdd\(W\)/);
  const at = lot.indexOf('if (R.lock) {'), run = (z, shut) => { const R = { lock: { visible: true, userData: {} }, inner: {}, shut }; Function('R', 'z', 'W', 'laLockCrew', lot.slice(at, lot.indexOf('\n', at)))(R, z, {}, () => {}); return [R.lock.visible, !!R.lock.userData.solidKept]; };
  assert.deepEqual(run(20, true), [false, true]); assert.deepEqual(run(-3, true), [true, false]); assert.deepEqual(run(20, false), [true, false]);   // (away from sight it stays solid: he does not walk in there)
});
test('the street fronts from behind: ply on a timber frame with shores and blocks, on the ground, clear of the walk behind the backlot', () => {
  const G = faces('lot-backs.glb').P, all = G.flat(), z = Math.max(...all.map(p => p[2])), y = Math.min(...all.map(p => p[1])); assert.ok(y > -0.03 && y < 0.02, 'foot ' + y); assert.ok(-18.92 + z * U < -8.1 - 2.5, 'his way ' + z); assert.ok(G.length < 14000 && faces('lot-backs.glb').meshes <= 2);
  // POST OFFICE, BAKERY, the picture palace and BANK all have it: ply in the middle of each, up to its top
  for (const [x, h] of [[0.6, 6.5], [23, 7.9], [-22.2, 8.9], [-45, 7.9]]) assert.ok(G.some(t => { const b = boxOf(t); return b[0][0] <= x && b[0][1] >= x && b[1][1] > h - 0.2; }), 'no back at ' + x);
});
test("Stage 2 seen from outside: the hall's crew and gear are not drawn in the lock, and are there again once the lens is inside", () => {
  const src = read('js/lastudiolot.js'), at = src.indexOf('function laLockCrew('), fn = Function('return ' + src.slice(at, src.indexOf('\n    }\n', at) + 6))();
  const thing = z => ({ visible: true, userData: {}, position: { z } }), P = { root: { visible: true } }, cam = thing(-5), far = thing(-30), wall = thing(0), inner = thing(0), plug = thing(0), R = { inner: thing(0) }, W = { studio: { stage: { inner, plug, crew: { a: { userData: { person: P } }, b: { userData: {} } }, g: { children: [cam, far, wall, inner, plug, R.inner] } } } };
  fn(W, R, false); assert.ok(cam.visible && inner.visible); fn(W, R, true); fn(W, R, true); assert.deepEqual([cam.visible, far.visible, wall.visible, inner.visible, P.root.visible, P.behind, cam.userData.solidKept], [false, true, true, false, false, true, true]);
  fn(W, R, false); assert.deepEqual([cam.visible, inner.visible, P.behind, cam.userData.solidKept], [true, true, false, false]);
});
test('what stands still on the lot is one drawing a paint: the join keeps every corner, colour and way it looks, in its place', () => {
  const THREE = require('three'), src = read('js/lastudiolot.js'), at = src.indexOf('function laLotJoin('), join = Function('THREE', 'return ' + src.slice(at, src.indexOf('\n    }\n', at) + 6))(THREE), m1 = new THREE.MeshBasicMaterial(), m2 = new THREE.MeshBasicMaterial();
  const mk = (m, c) => { const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(c), 3)); return new THREE.Mesh(g, m); }, a = mk(m1, 1), b = mk(m1, 0.2), c = mk(m2, 0.5), T = x => new THREE.Matrix4().makeTranslation(x, 0, 0);
  const out = join([[a, T(0)], [b, T(10).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))], [c, T(5)]], 'x'); assert.equal(out.length, 2); const g = out[0].geometry; assert.equal(g.attributes.position.count, 48); assert.equal(g.index.count, 72); g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox.max.x - 10.5) < 1e-6 && Math.abs(g.boundingBox.min.x + 0.5) < 1e-6);
  assert.ok(Math.abs(g.attributes.color.getX(0) - 1) < 0.01 && Math.abs(g.attributes.color.getX(30) - 0.2) < 0.01); assert.ok(Math.abs(g.attributes.normal.getZ(24) + 1) < 0.02 && Math.abs(g.attributes.normal.getX(0) - 1) < 0.02);
});
test("seen from the gate the stages read 1, 2, 3 from the left; no palm of the boulevard stands before a stage's name or door, none is lost", () => {
  const says = Function('return ' + studio.match(/const LA_STAGE_SAYS = (\{[^}]*\})/)[1])(); assert.deepEqual([says[3], says[2], says[1]], ['1', '2', '3']);   // (looking south the easternmost, the plan's 3, is on the left)
  assert.match(read('tools/blender/studio/set_fronts.py'), /STAGE \{4 - n\}/); assert.match(studio, /'Sound Stage ' \+ LA_STAGE_SAYS\[st\.n\]/);
  const src = read('js/lacity.js'), at = src.indexOf('const LA_STUDIO_PALMS'), move = Function('laLot', src.slice(at, src.indexOf('\n    }\n', at) + 6) + 'return laStudioPalms;')(() => ({ z1: 22.9 }));
  const row = (z, l) => l.map(x => ({ x, z })), P = [...row(28.7, [-112.9, -93.7, -74.5, -55.3, -36.1, 2.3, 40.7, 59.9]), ...row(53.7, [-112.9, -93.7, -74.5, -55.3, -36.1, -16.9, 2.3, 40.7, 59.9])], n = P.length; move(P); assert.equal(P.length, n);
  for (const p of P) { assert.ok(!('to' in p)); for (const door of [-103.9, -36, 21.9]) assert.ok(Math.abs(p.x - door) > 8.5, `palm at ${p.x} before the door at ${door}`); assert.ok(!(p.x > -24 && p.x < -9.5), 'in the gate: ' + p.x); }
  for (const z of [28.7, 53.7]) { const l = P.filter(p => p.z === z).map(p => p.x).sort((a, b) => a - b); l.slice(1).forEach((x, i) => assert.ok(x - l[i] > 4, 'two in one place ' + x)); }
});
