'use strict';
// Los Angeles joins a room's furniture into one mesh for each material (js/latrain.js). Before the Follow camera the table goes with its legs and all that stands on
// it, and nothing else does: no other table of the same wood, no wall (js/fadelots.js)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), F = read('followcam.js'), T = read('latrain.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j) + '\n'; };
function world() {
  const scene = new THREE.Scene(), ctx = vm.createContext({ THREE, scene, Math, window: {}, performance: { now: () => ctx.T }, T: 1000, state: {}, fcamView: { p: { x: 0, y: 2, z: 6 } }, EXPLORE_ARM_AXES: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => ({ x, y, z })),
    graphicsLevel: 'high', camera: new THREE.PerspectiveCamera(), fcamVehicleOf: () => null, fcamIsHis: o => ctx.his === o, his: null, exploreArmShownSolid: () => true });
  vm.runInContext('var fcamFades = new Map(), fcamOpened = new Map(), fcamBoxes = [];\n' + cut(T, 'const laMatCanon', 'const laModelGate').replace('const laTmpScale', 'var laTmpScale') + cut(T, 'function laRunAll', '// A canvas sign texture')
    + 'const fcamRay = new THREE.Raycaster(), fcamRayO = new THREE.Vector3(), fcamRayD = new THREE.Vector3(), fcamHits = [], fcamRowM = new THREE.Matrix4(), FCAM_VEIL = 1.6, FCAM_FADE_TO = 0.16, FCAM_FADE_OUT_S = 0.16, FCAM_FADE_BACK_S = 0.45, FCAM_FADE_HOLD_S = 1.2;\n'
    + cut(F, 'function fcamSolid(', 'function fcamIsOwn') + cut(F, 'const fcamGeos', '// The distance along d') + cut(F, 'const fcamFadeFirst', '// (a mesh drawn many') + cut(F, 'function fcamFadeCopy', '// A machine\'s look (js/machinelooks') + cut(F, 'const fcamRowShown', 'function fcamRowLook') + cut(F, 'const fcamGap', 'function fcamWorksWith')
    + 'function fcamFadeable(o) { return !(o.isLot ? false : o.userData.lotAt || o.userData.lotWall); }\n' + read('fadelots.js') + '\nglobalThis.R = { merge: laMergeStatic, look: (T, now) => { fcamLotLook(T, now); while (fcamLotJobs.size) fcamLotsWork(); return fcamLotLook(T, now); }, once: fcamLotLook, work: fcamLotsWork, jobs: fcamLotJobs, at: fcamLotAt, roots: () => fcamLotRoots, make: fcamLotsMake, near: fcamLook, hit: fcamLotHit, mesh: fcamMeshHit, keep: fcamLotKeep, step: fcamLotStep, out: fcamLotsOut, skip: fcamLotSkip, fades: fcamFades, roots: () => fcamLotRoots, forget: fcamLotsForget };', ctx);
  const wood = new THREE.MeshStandardMaterial({ color: 0x886644 }), steel = new THREE.MeshStandardMaterial({ color: 0x999999 }), room = new THREE.Group(); room.position.set(100, 1, 50); scene.add(room);
  const box = (m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); room.add(o); return o; };
  // (a floor and a back wall of the same wood; two tables on steel legs, a till of steel on the first)
  box(wood, 14, 0.1, 12, 0, 0, 0); box(wood, 14, 4, 0.2, 0, 2, -6); for (const x of [0, 4]) { box(wood, 2, 0.1, 1, x, 1, 0); for (const [a, b] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) box(steel, 0.08, 0.92, 0.08, x + a, 0.5, b); } box(steel, 0.4, 0.3, 0.3, 0.3, 1.2, 0);
  scene.updateMatrixWorld(true); ctx.R.merge(room); scene.updateMatrixWorld(true); ctx.fcamView.p = { x: 100, y: 3, z: 53 }; return { ctx, R: ctx.R, room, scene, wood, steel };
}
const drawn = (room, y, x) => { let n = 0; for (const m of room.children) { const P = m.geometry.attributes.position, G = m.geometry.groups.length ? m.geometry.groups : [{ start: 0, count: P.count, materialIndex: 0 }]; for (const g of G) { const mat = [].concat(m.material)[g.materialIndex]; if (mat.transparent) continue; for (let i = g.start; i < g.start + g.count; i++) if (P.getY(i) > y && Math.abs(P.getX(i) - x) < 1.2 && Math.abs(P.getZ(i)) < 1) n++; } } return n; };
test('the table with its legs and the till on it is one lot; the other table, the floor and the wall are not in it', () => {
  const { R, room } = world(); assert.equal(room.children.length, 2, 'joined into one mesh for each material'); const L = R.look({ x: 100, y: 2, z: 48 }, 1000); assert.equal(L.length, 2, 'two tables');
  const l = L.map(c => c.lot).sort((a, b) => b.parts.length - a.parts.length); assert.equal(l[0].parts.length, 6); assert.equal(l[1].parts.length, 5);
  const at = L.find(c => c.lot === l[0]), D = { x: 0, y: 0, z: -1 }; assert.ok(Math.abs(R.hit(at, { x: 100.3, y: 2.2, z: 53 }, D, 0, 9) - 2.85) < 0.01, 'a ray at the till'); assert.equal(R.hit(at, { x: 104, y: 2, z: 53 }, D, 0, 9), Infinity, 'the other table');
});
test('it fades as one and nothing is left hanging; the other table and the wall stay; then all is as it was', () => {
  const { ctx, R, room } = world(), L = R.look({ x: 100, y: 2, z: 48 }, 1000), l = L.map(c => c.lot).find(q => q.parts.length === 6), before = room.children.map(m => m.material); assert.equal(R.keep(l, 1), 1);
  const go = (s, hold) => { for (let t = 0; t < s; t += 0.05) { ctx.T += 50; if (hold) R.keep(l, ctx.T); R.step({ x: 100, y: 2, z: 48 }, 0.05, ctx.T); } }; go(1, true); assert.equal(l.k, 1);
  assert.equal(drawn(room, 0.1, 0), 0, 'something of the first table is still drawn'); assert.ok(drawn(room, 0.1, 4) > 0, 'the second table is there'); const all = room.children.map(m => m.geometry.groups.reduce((n, g) => n + g.count, 0)); room.children.forEach((m, i) => assert.equal(all[i], m.geometry.attributes.position.count, 'every triangle once'));
  const c = []; R.near(room.children, c); const at = (y, on) => { R.skip.on = on; const h = Math.min(...c.map(q => R.mesh(q, { x: 100.3, y, z: 53 }, { x: 0, y: 0, z: -1 }, 0, 20))); R.skip.on = false; return h; }; assert.ok(at(2.2, false) < 3, 'solid for the lens'); assert.ok(at(2.2, true) > 8, 'looked through, up to the wall');
  go(3, false); assert.equal(R.out.size, 0); room.children.forEach((m, i) => { assert.equal(m.material, before[i]); assert.equal(m.geometry.groups.length, 0); });
});
test('the one he sits on or works at does not fade; a city thrown away is let go', () => {
  const { ctx, R, room } = world(), l = R.look({ x: 100, y: 2, z: 48 }, 1000)[0].lot; ctx.his = l.ref; assert.equal(R.keep(l, 1), 0); assert.equal(R.out.size, 0); ctx.his = null; R.keep(l, 2); R.forget(q => q === room); assert.equal(R.out.size, 0); assert.equal(R.roots().length, 0);
});
test('a slanting leg, its box as big as a wall, is a thing of its own; the wall behind it is not', () => {
  const { R, scene } = world(), wood = new THREE.MeshStandardMaterial({ color: 0x777777 }), g = new THREE.Group(); scene.add(g); const put = (w, h, d, x, y, rz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); o.position.set(x, y, 0); o.rotation.z = rz; g.add(o); };
  put(0.5, 14, 0.5, 0, 6, 0.6); put(9, 6, 0.3, 0, 3, 0); scene.updateMatrixWorld(true); R.merge(g); const L = R.look({ x: 0, y: 2, z: 3 }, 1000).filter(c => c.lot.R.root === g); assert.equal(L.length, 1); assert.ok(L[0].box[3] - L[0].box[0] > 7);
});
test('a screen a hand clear of the desk goes with the desk', () => {
  const { R, scene } = world(), a = new THREE.MeshStandardMaterial({ color: 0x777777 }), b = new THREE.MeshStandardMaterial({ color: 0x3399ff }), g = new THREE.Group(); scene.add(g); const put = (m, w, h, d, x, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, 0); g.add(o); };
  for (const x of [0, 6]) { put(a, 2.6, 0.1, 1.1, x, 1.05); put(a, 0.1, 1, 1, x - 1.2, 0.5); put(a, 0.1, 1, 1, x + 1.2, 0.5); put(b, 0.9, 0.6, 0.03, x, 1.55); } scene.updateMatrixWorld(true); R.merge(g); const L = R.look({ x: 3, y: 2, z: 3 }, 1000).filter(c => c.lot.R.root === g); assert.equal(L.map(c => c.lot.parts.length).join(), '4,4');
});
test('a passer-by before the lens or between it and him is in the way; one beside, behind him or far below the look is not', () => {
  const { ctx } = world(), way = vm.runInContext('camera.fov = 50; camera.aspect = 1.6; fcamFolkInWay', ctx), P = { x: 0, y: 2.6, z: 6 }, T = { x: 0, y: 1.6, z: 0 };
  assert.ok(way(0.2, 0, 3, P, T), 'between'); assert.ok(way(0.7, 0, 4.6, P, T), 'right before the lens, a little aside'); assert.ok(!way(1.5, 0, 2, P, T), 'aside'); assert.ok(!way(0, 0, -1, P, T), 'behind him'); assert.ok(!way(0, 0, 7, P, T), 'behind the lens'); assert.ok(!way(0, 0, 4, { x: 0, y: 9, z: 6 }, T), 'far below');
});

test('the lots are made beside the picture: a few thousandths of a second a frame, the same ones as at once', () => {
  const { ctx, R, room, scene } = world(), steel = new THREE.MeshStandardMaterial({ color: 0x222222 }), g = new THREE.Group(); scene.add(g); g.position.set(100, 1, 50);
  for (let i = 0; i < 900; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5 + i % 3 * 0.2, 0.5), steel); o.position.set(i % 30 * 0.7, 0.4, Math.floor(i / 30) * 0.9); g.add(o); } scene.updateMatrixWorld(true); R.merge(g); scene.updateMatrixWorld(true);
  // (a clock that goes on a tenth of a thousandth each time it is asked: a slice is over after so many looks at it)
  let looks = 0; ctx.performance.now = () => ctx.T + looks++ * 0.1; const T = { x: 100, y: 2, z: 48 }; assert.equal(R.once(T, ctx.T).length, 0, 'none in the first look'); assert.equal(R.jobs.size, 2);
  let frames = 0; for (; R.jobs.size && frames < 500; frames++) { const a = looks; R.work(); assert.ok(looks - a < 40, 'one frame looked at the clock ' + (looks - a) + ' times: more than its share'); } assert.ok(frames > 2 && frames < 100, frames + ' frames');
  assert.ok(R.once(T, ctx.T).length > 1, 'looked for again at once when they are made'); const key = Q => Q.lots.map(l => l.parts.map(p => p.a).join(',')).sort().join('|');
  for (const Q of R.roots()) { const was = key(Q); Q.lots = null; R.make(Q); assert.equal(key(Q), was); }
  for (const Q of R.roots()) Q.lots = null; R.at.t = -1e9; R.once(T, ctx.T + 1000); assert.equal(R.jobs.size, 2); R.forget(q => q === g); assert.equal(R.jobs.size, 1, 'a city thrown away is not worked at'); R.jobs.clear(); R.forget(q => q === room);
});
test('a long shelf board well over the floor is a thing of its own, a skirting board along the wall is not', () => {
  const { R, scene } = world(), wood = new THREE.MeshStandardMaterial({ color: 0x777777 }), g = new THREE.Group(); scene.add(g); const put = (w, h, d, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); o.position.set(0, y, z); g.add(o); };
  put(14, 0.1, 10, 0, 0); put(14, 4, 0.2, 2, -5); put(10, 0.05, 0.7, 1.6, -2); put(14, 0.2, 0.06, 0.15, -4.8); scene.updateMatrixWorld(true); R.merge(g); const L = R.look({ x: 0, y: 2, z: 3 }, 1000).filter(c => c.lot.R.root === g);
  assert.equal(L.length, 1); assert.ok(Math.abs(L[0].box[1] - 1.575) < 0.01, 'the shelf board');
});
test('a room that comes as one mesh is told apart: every triangle kept, chair and shelf two things', () => {
  const { ctx, R, scene } = world(), m = new THREE.MeshStandardMaterial({ color: 0x777777 }), parts = [[14, 0.1, 10, 0, 0, 0], [1, 1, 1, -3, 0.6, 0], [1, 1, 1, 3, 0.6, 0]].map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const pos = [], idx = []; for (const p of parts) { const n = pos.length / 3; pos.push(...p.attributes.position.array); idx.push(...Array.from(p.index.array, i => i + n)); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx.map((_, i) => idx[(Math.floor(i / 3) * 7 % (idx.length / 3)) * 3 + i % 3]));   // (its triangles in no order)
  const body = new THREE.Group(), in1 = new THREE.Group(), o = new THREE.Mesh(G, m); o.scale.setScalar(0.5); o.position.y = 0.2; in1.add(o); body.add(in1); ctx.body = body; vm.runInContext('for (const _ of fcamLotsPieces(body));', ctx);
  assert.equal(o.parent, body); assert.equal(o.geometry.attributes.position.count, idx.length); assert.equal(o.geometry.userData.lotAt.length, 4); const copy = body.clone(true); ctx.body = copy; scene.add(copy); vm.runInContext('fcamLotsPieced(body)', ctx);
  const L = R.look({ x: 0, y: 1, z: 2 }, 1000).filter(c => c.lot.R.root === copy); assert.equal(L.length, 2); assert.ok(L.every(c => Math.abs(c.box[3] - c.box[0] - 0.5) < 1e-3 && Math.abs(c.box[1] - 0.25) < 1e-3), 'in the room\'s own measure');
});
