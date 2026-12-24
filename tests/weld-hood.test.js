'use strict';
// His welding hood (BUG-237, Jeremiah: "the welding hood is just floating shapes"). Measured on the model he wears (assets/models/workshop/
// weld-hood.glb) and on his own head (kelo.glb): every piece touches the next, down to one whole thing; the shell is a closed wall with a chin
// guard; worn, tipped up and on the way between, nothing of it is inside his head; it hangs with its strap on the hook. And the way it goes from
// the hook to his head (js/weldhood.js) has no jump and stays within his hands' reach.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const ROOT = path.join(__dirname, '..'), U = 1.6, EAR = 0.1875;

// The meshes of a .glb under a node, in that node's space (metres): [{ name, mat, p: Float64Array, tri: [] }]; marks: every node's place there
function glb(file, under) {
  const b = fs.readFileSync(path.join(ROOT, file)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = [], marks = {};
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], c = { SCALAR: 1, VEC3: 3 }[a.type], sz = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || c * sz, r = new Array(a.count * c); assert.ok(sz && c, 'a plain accessor'); for (let q = 0; q < a.count; q++) for (let k = 0; k < c; k++) { const at = o + q * st + k * sz; r[q * c + k] = a.componentType === 5126 ? bin.readFloatLE(at) : sz === 4 ? bin.readUInt32LE(at) : sz === 2 ? bin.readUInt16LE(at) : bin[at]; } return r; };
  const walk = (i, M, on) => { const q = j.nodes[i], L = new THREE.Matrix4(); if (q.matrix) L.fromArray(q.matrix); else L.compose(new THREE.Vector3(...(q.translation || [0, 0, 0])), new THREE.Quaternion(...(q.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(q.scale || [1, 1, 1])));
    if (q.name === under) { M = new THREE.Matrix4(); on = true; } else M = M.clone().multiply(L);
    if (on) { marks[q.name] = new THREE.Vector3().setFromMatrixPosition(M); if (q.mesh !== undefined) for (const P of j.meshes[q.mesh].primitives) { const p = acc(P.attributes.POSITION), v = new THREE.Vector3(); for (let k = 0; k < p.length; k += 3) { v.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(M); p[k] = v.x; p[k + 1] = v.y; p[k + 2] = v.z; } out.push({ name: q.name, mat: j.materials[P.material].name, p, tri: acc(P.indices) }); } }
    (q.children || []).forEach(c => walk(c, M, on)); };
  j.scenes[0].nodes.forEach(i => walk(i, new THREE.Matrix4(), false)); return { meshes: out, marks };
}
// Its separate pieces: triangles joined by the places of their corners
function pieces(meshes) {
  const all = [];
  for (const m of meshes) {
    const id = new Map(), up = [], v = []; const find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    const of = m.p.length / 3, at = new Array(of); for (let i = 0; i < of; i++) { const k = [0, 1, 2].map(q => Math.round(m.p[i * 3 + q] * 2e4)).join(); if (!id.has(k)) { id.set(k, up.length); up.push(up.length); v.push(new THREE.Vector3(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2])); } at[i] = id.get(k); }
    for (let i = 0; i < m.tri.length; i += 3) { const [a, b, c] = [0, 1, 2].map(q => find(at[m.tri[i + q]])); up[b] = a; up[find(c)] = find(a); }
    const by = new Map(); for (let i = 0; i < m.tri.length; i += 3) { const r = find(at[m.tri[i]]); if (!by.has(r)) by.set(r, { mat: m.mat, name: m.name, tris: [], box: new THREE.Box3() }); const T = new THREE.Triangle(...[0, 1, 2].map(q => v[at[m.tri[i + q]]])); by.get(r).tris.push(T); [T.a, T.b, T.c].forEach(q => by.get(r).box.expandByPoint(q)); }
    all.push(...by.values());
  }
  return all;
}
const _c = new THREE.Vector3(), _b = new THREE.Box3(), _r = new THREE.Ray();
// Do two pieces touch: a corner or an edge's middle of one within `gap` of the other's skin, or an edge of one through the other
function touch(A, B, gap = 0.0008) {
  if (!_b.copy(A.box).expandByScalar(gap).intersectsBox(B.box)) return false;
  const near = _b.clone().intersect(B.box.clone().expandByScalar(gap)).expandByScalar(gap);
  for (const [P, Q] of [[A, B], [B, A]]) {
    const q = Q.tris.filter(t => near.intersectsTriangle(t));
    for (const t of P.tris) { if (!near.intersectsTriangle(t)) continue; for (const [s, e] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) for (const k of q) {
      if (k.closestPointToPoint(s, _c).distanceTo(s) < gap) return true;
      const l = s.distanceTo(e); if (l > 1e-7) { _r.origin.copy(s); _r.direction.copy(e).sub(s).divideScalar(l); const h = _r.intersectTriangle(k.a, k.b, k.c, false, _c); if (h && h.distanceTo(s) <= l) return true; }
    } }
  }
  return false;
}
const HOOD = glb('assets/models/workshop/weld-hood.glb', 'weld_hood'), HOOK = glb('assets/models/workshop/weld-hood.glb', 'hood_hook');
const together = P => { const seen = new Set([0]), todo = [0]; while (todo.length) { const a = todo.pop(); P.forEach((q, i) => { if (!seen.has(i) && touch(P[a], q)) { seen.add(i); todo.push(i); } }); } return P.filter((q, i) => !seen.has(i)).map(q => `${q.mat} at ${q.box.getCenter(new THREE.Vector3()).toArray().map(v => v.toFixed(3))}`); };

test('every part of the hood touches the next: nothing floats, on the hood, its headgear, the hook and the fume arm', () => {
  const P = pieces(HOOD.meshes); assert.ok(P.length > 20, `its pieces: ${P.length}`); assert.deepEqual(together(P), []);
  for (const n of ['hood_shell', 'hood_gear']) assert.deepEqual(together(pieces(glb('assets/models/workshop/weld-hood.glb', n).meshes)), [], n);
  assert.deepEqual(together(pieces(HOOK.meshes)), [], 'the hook'); assert.deepEqual(together(pieces(glb('assets/models/workshop/weld-extractor.glb', 'weld_extractor').meshes)), [], 'the fume arm');
});

test('the shell is a closed wall 2 to 3 mm thick with a chin guard, at the size of his head', () => {
  const S = pieces(HOOD.meshes.filter(m => m.mat === 'hood_nylon')).sort((a, b) => b.tris.length - a.tris.length)[0], E = new Map(), k = v => v.toArray().map(q => Math.round(q * 2e4)).join();
  for (const t of S.tris) for (const [a, b] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const x = k(a), y = k(b); if (x === y) continue; const e = x < y ? x + '|' + y : y + '|' + x; E.set(e, (E.get(e) || 0) + 1); }
  const open = [...E.values()].filter(n => n % 2).length; assert.equal(open, 0, `edges with only one face: ${open}`);
  const s = S.box.getSize(new THREE.Vector3()); assert.ok(s.x > 0.53 && s.x < 0.58, `wide ${s.x}`); assert.ok(S.box.min.y < -EAR - 0.05, `below his chin: ${S.box.min.y}`);
  // through the brow from outside: out of the wall as far behind as it is thick
  const ray = new THREE.Ray(new THREE.Vector3(0.05, 0.16, 1), new THREE.Vector3(0, 0, -1)), hits = []; S.tris.forEach(t => { const h = ray.intersectTriangle(t.a, t.b, t.c, false, new THREE.Vector3()); if (h) hits.push(h.z); }); hits.sort((a, b) => b - a);
  assert.equal(hits.length, 2); assert.ok(hits[0] - hits[1] > 0.002 && hits[0] - hits[1] < 0.004, `thick ${hits[0] - hits[1]}`);
});

test('worn, tipped up and on the way between, nothing of it is inside his head', () => {
  const head = glb('assets/models/kelo/kelo.glb', 'head').meshes.filter(m => !/antenna/.test(m.name)), tris = []; head.forEach(m => { for (let i = 0; i < m.tri.length; i += 3) tris.push(new THREE.Triangle(...[0, 1, 2].map(q => new THREE.Vector3(m.p[m.tri[i + q] * 3], m.p[m.tri[i + q] * 3 + 1] - EAR, m.p[m.tri[i + q] * 3 + 2])))); });
  // how far out his head goes in a direction (from its middle), by small squares of direction
  const N = 90, far = new Float64Array(N * N * 2), at = v => { const r = v.length(); return Math.min(N - 1, Math.floor((v.y / r + 1) / 2 * N)) * N * 2 + Math.min(N * 2 - 1, Math.floor((Math.atan2(v.x, v.z) / Math.PI + 1) * N)); };
  for (const t of tris) for (let a = 0; a <= 1; a += 0.25) for (let b = 0; a + b <= 1.0001; b += 0.25) { _c.set(0, 0, 0).addScaledVector(t.a, a).addScaledVector(t.b, b).addScaledVector(t.c, 1 - a - b); const i = at(_c); far[i] = Math.max(far[i], _c.length()); }
  const X = new THREE.Vector3(1, 0, 0);
  for (const tip of [0, -0.3, -0.7, -1.1, -1.5, -1.75]) {
    let deep = 0, where = null;
    for (const m of HOOD.meshes) { const turns = /shell|lens/.test(m.name); for (let i = 0; i < m.p.length; i += 3) { _c.set(m.p[i], m.p[i + 1], m.p[i + 2]); if (turns) _c.applyAxisAngle(X, tip); const d = far[at(_c)] - _c.length(); if (d > deep) { deep = d; where = [m.mat, ..._c.toArray().map(v => +v.toFixed(3))]; } } }
    assert.ok(deep < 0.004, `tipped ${tip}: ${(deep * 100).toFixed(1)} cm inside his head at ${where}`);
  }
});

function game() {
  const { createGameContext, runInCtx } = require('./harness'), ctx = createGameContext(['js/workshop.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js'], { THREE, MAP_LAYOUT: { weld: { x: 10, z: 5 } } });
  runInCtx(ctx, `var WELD_STUDIO = { x: 10, z: 5 }; var scene = new THREE.Scene(), weldStudio = { group: new THREE.Group(), gy: 0 };
    var keloGroup = new THREE.Group(), keloBody = new THREE.Group(), keloHead = new THREE.Group(); keloBody.position.y = 1.1; keloHead.position.y = 0.65; keloGroup.add(keloBody); keloBody.add(keloHead);
    keloGroup.position.set(10 + WELD_HOOD_SPOT.x, 0, 5 + WELD_HOOD_SPOT.z); keloGroup.rotation.y = WELD_HOOD_SPOT.face; keloGroup.updateMatrixWorld(true); weldRig.parts = { hoodOnHook: buildWeldHoodModel() };`);
  return { run: c => runInCtx(ctx, c) };
}
test('from the hook to his head: no jump, his hand never asked for more than it reaches, and it ends exactly as he wears it', () => {
  const G = game(), M = HOOD.marks, code = JSON.parse(G.run('JSON.stringify(WELD_HOOD_MARK)'));
  for (const [k, n] of [['strap', 'hood_strap_mark'], ['pad', 'hood_pad_mark'], ['l', 'hood_grip_l'], ['r', 'hood_grip_r']]) assert.ok(M[n].distanceTo(new THREE.Vector3(...code[k])) < 0.001, `${k}: the code's mark is the file's`);
  const w = JSON.parse(G.run(`(() => { const g = weldRig.parts.hoodOnHook, o = { p: new THREE.Vector3(), q: new THREE.Quaternion(), tip: 0 }, S = new THREE.Vector3(0.33 * 1, 1.65, 0), sh = keloGroup.localToWorld(S.clone()); let last = null, step = 0, turn = 0, far = 0;
    const n = 400; for (let i = 0; i <= n; i++) { const s = 5 * i / n; weldHoodMove.s = s; weldHoodAt(g, s, o); g.position.copy(o.p); g.quaternion.copy(o.q); weldHoodTip(g, o.tip); g.updateMatrixWorld(true); const a = weldHoodGrip('right', new THREE.Vector3()), T = WELD_HOOD_STEPS[Math.min(4, Math.floor(s))] * 5 / n;
      if (last) { step = Math.max(step, a.distanceTo(last.a) / 1.6 / T); turn = Math.max(turn, last.q.angleTo(o.q) / T); } last = { a, q: o.q.clone() }; far = Math.max(far, a.distanceTo(sh) / 1.6); }
    weldHoodAt(g, 0, o); const rest = weldHoodMark(g, 'strap', 0, new THREE.Vector3()).applyQuaternion(o.q).add(o.p).distanceTo(weldHookRest(new THREE.Vector3())); weldHoodAt(g, 5, o); ensureWeldHood(); weldRig.hood.updateWorldMatrix(true, false);
    return JSON.stringify({ step, turn, far, rest, end: o.p.distanceTo(weldRig.hood.getWorldPosition(new THREE.Vector3())), endTurn: o.q.angleTo(weldRig.hood.getWorldQuaternion(new THREE.Quaternion())), tip: o.tip, up: WELD_HOOD.up }); })()`));
  assert.ok(w.rest < 1e-6, 'the strap lies on the hook'); assert.ok(w.end < 0.001 && w.endTurn < 0.001 && w.tip === w.up, `ends worn: ${JSON.stringify(w)}`);
  assert.ok(w.step < 1.6, `his hand at most ${w.step.toFixed(2)} m a second`); assert.ok(w.turn < 9, `turned at most ${w.turn.toFixed(1)} radians a second`);
  assert.ok(w.far < 0.68, `from his shoulder at most ${w.far.toFixed(2)} m (he reaches 0.48, the hand may be 0.20 off)`);
});

test('the hood keeps its own finish: the word "lens" in its name does not make it glass', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/materials.js'), 'utf8'); assert.match(src, /o\.userData\.isLabel \|\| o\.userData\.realModel/); assert.match(src, /mat\.userData\.keepLook/);
  const G = game(), r = JSON.parse(G.run(`(() => { const scene = new THREE.Group(), h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); h.name = 'weld_hood'; h.add(m); scene.add(h); wshGlb = () => ({ scene }); const p = weldHoodPart('weld_hood').children[0]; return JSON.stringify([p.userData.realModel, p.material.userData.keepLook]); })()`));
  assert.deepEqual(r, [true, true]);
});
