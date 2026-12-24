'use strict';
// Is every solid part of him joined to the rest? Measured on the real triangles of the finished figure (his skin's Blender
// file, or the drawn body of a skin without one), in the poses below. Two parts are joined when their surfaces cross or
// touch; a part counts as attached when a chain of joined parts leads to his chest. Only a joint and the one it hangs on may
// join each other: a hand lying on his belly does not hold his arm on. By hand: node tests/skin-attach.js [skin ids]
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const DIR = path.join(__dirname, '..', 'assets/models/kelo/skins');
let TOUCH = 0.0005;   // units: 0.3 mm
const loosely = (units, f) => { const was = TOUCH; TOUCH = units; try { return f(); } finally { TOUCH = was; } };   // (another limit, for the shapes drawn from afar)

// a .glb of ours as three.js objects, as GLTFLoader makes them (quantized places, normals, colours)
function readGlb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n).toString()), bin = b.slice(28 + n);
  const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, K = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], A = T[a.componentType], k = K[a.type], st = (v.byteStride || k * A.BYTES_PER_ELEMENT) / A.BYTES_PER_ELEMENT, off = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), src = new A(bin.buffer.slice(off, off + v.byteLength)), out = new A(a.count * k);
    if (T[a.componentType] === Int8Array && v.byteStride === 4) return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(src, 4), 3, 0, true);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) out[i * k + c] = src[i * st + c]; return new THREE.BufferAttribute(out, k, a.normalized === true); };
  const objs = J.nodes.map(d => { let o = new THREE.Group(); if (d.mesh !== undefined && J.meshes[d.mesh].primitives.length) { const p = J.meshes[d.mesh].primitives[0], g = new THREE.BufferGeometry(); const far = (J.meshes[d.mesh].extras || {}).far; if (far !== undefined) g.userData.far = acc(far).array; for (const [k, a] of Object.entries({ POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'color' })) if (p.attributes[k] !== undefined) g.setAttribute(a, acc(p.attributes[k])); g.setIndex(acc(p.indices)); o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: J.materials[p.material].name })); }
    o.name = d.name; Object.assign(o.userData, d.extras); if (d.translation) o.position.fromArray(d.translation); if (d.scale) o.scale.fromArray(d.scale); return o; });
  J.nodes.forEach((d, i) => (d.children || []).forEach(c => objs[i].add(objs[c])));
  const root = new THREE.Group(); J.scenes[J.scene || 0].nodes.forEach(i => root.add(objs[i])); return root;
}
// his joints' angles [x, y, z], in degrees; the rest of him as he stands
const BASE = { lArm: [0, 0, -7], rArm: [0, 0, 7], lElbow: [-11, 0, 0], rElbow: [-11, 0, 0] };
const two = (k, v, m = true) => ({ ['l' + k]: v, ['r' + k]: m ? [v[0], -v[1], -v[2]] : v });
const POSES = {
  stand: {}, forward: two('Arm', [-90, 0, 0]), across: { ...two('Arm', [-70, 0, 45]), ...two('Elbow', [-100, 0, 0]) }, up: two('Arm', [-175, 0, -8]), sideways: two('Arm', [0, 0, -95]), back: two('Arm', [50, 0, -5]),
  carry: { ...two('Arm', [-35, 0, -8]), ...two('Elbow', [-75, 0, 0]) },
  drive: { ...two('Arm', [-60, 0, 5]), ...two('Elbow', [-35, 0, 0]), ...two('Leg', [-85, 0, -6]), ...two('Knee', [75, 0, 0]), ...two('Foot', [-10, 0, 0]) },
  climb: { lArm: [-165, 0, -5], rArm: [-110, 0, 5], lElbow: [-20, 0, 0], rElbow: [-70, 0, 0], lLeg: [-15, 0, 0], rLeg: [-95, 0, 0], rKnee: [100, 0, 0], head: [-35, 0, 0] },
  sit: { ...two('Leg', [-90, 0, -4]), ...two('Knee', [90, 0, 0]) }, kneel: { lLeg: [-90, 0, 0], lKnee: [95, 0, 0], rKnee: [110, 0, 0], rLeg: [-10, 0, 0], rFoot: [40, 0, 0] },
  crouch: { ...two('Leg', [-115, 0, -8]), ...two('Knee', [130, 0, 0]), ...two('Foot', [-25, 0, 0]) }, asleep: { ...two('Arm', [-15, 0, -20]), head: [15, 35, 10] },
  step: { lLeg: [-40, 0, 0], rLeg: [35, 0, 0], rKnee: [60, 0, 0], lFoot: [15, 0, 0], rFoot: [-20, 0, 0] }, look: { head: [30, -60, 0] }, lookUp: { head: [-40, 60, 12] }, rowing: { head: [-12, 20, 0] }
};
function rig() {
  const loc = { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' };
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: loc });
  runInCtx(ctx, `(() => { const ce = document.createElement.bind(document); document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })();`);
  ['js/kelo-body.js', 'js/skins.js', 'js/kelo-model.js'].forEach(f => loadScript(ctx, f));
  ctx.__root = null;
  return { ctx, run: s => runInCtx(ctx, s), figure(id) {
    const f = path.join(DIR, id + '.glb');
    if (runInCtx(ctx, `Boolean(KELO_SKIN_BY_ID['${id}'].model)`)) { ctx.__root = readGlb(f); runInCtx(ctx, `keloSkinFiles.set('${id}', Object.assign({ status: 'ready' }, keloSkinReadFile(__root)))`); }
    return runInCtx(ctx, `(() => { buildKelo1Character3D({ skin: '${id}', detached: true }); return { group: keloGroup, R: keloSkinRig, update: keloSkinBuilt.update, eyes: [keloLeftEye, keloRightEye, keloMouth, ...keloCheeks], fx: (KELO_SKIN_BY_ID['${id}'].effects || []), effects: KELO_SKIN_BY_ID['${id}'].effects || [] }; })()`);
  } };
}
// do two triangles (9 numbers each) cross or touch
const sub = (a, i, b, j) => [a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function edgeHits(A, B) {      // an edge of A through B, or ending within TOUCH of it
  const e1 = sub(B, 3, B, 0), e2 = sub(B, 6, B, 0), n = cross(e1, e2), l = Math.hypot(...n); if (l < 1e-12) return false;
  const d = [0, 3, 6].map(i => dot(sub(A, i, B, 0), n) / l), dd = l * l;
  if (Math.min(...d) > TOUCH || Math.max(...d) < -TOUCH) return false;
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = d[i], b = d[j]; let t; if (a * b <= 0 && a !== b) t = a / (a - b); else if (Math.abs(a) <= TOUCH) t = 0; else continue;
    const p = [0, 1, 2].map(k => A[i * 3 + k] + (A[j * 3 + k] - A[i * 3 + k]) * t - B[k]), u = dot(cross(p, e2), n) / dd, v = dot(cross(e1, p), n) / dd; if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) return true; }
  return false;
}
// the solid shapes of one rigid piece, each a set of triangles (n x 9), in the piece's own space
function shapesOf(meshes, inv) {
  const out = [], v = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const [o, name] of meshes) {
    M.multiplyMatrices(inv, o.matrixWorld); const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, ids = new Map(), at = new Int32Array(P.count), up = [], C = [];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const k = `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`; let q = ids.get(k); if (q === undefined) { ids.set(k, q = up.length); up.push(q); C.push(v.x, v.y, v.z); } at[i] = q; }
    const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, V = i => at[I ? I.getX(i) : i];
    for (let i = 0; i < n; i += 3) { up[root(V(i))] = root(V(i + 1)); up[root(V(i + 1))] = root(V(i + 2)); }
    const by = new Map(); for (let i = 0; i < n; i += 3) { const r = root(V(i)); if (!by.has(r)) by.set(r, []); const t = []; for (let k = 0; k < 3; k++) t.push(...C.slice(V(i + k) * 3, V(i + k) * 3 + 3)); by.get(r).push(t); }
    by.forEach(T => out.push({ name, tris: T, ...boxOf(T) }));
  }
  return out;
}
function boxOf(T) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of T) for (let i = 0; i < 9; i++) { const k = i % 3; if (t[i] < lo[k]) lo[k] = t[i]; if (t[i] > hi[k]) hi[k] = t[i]; } return { lo, hi }; }
const near = (a, b) => [0, 1, 2].every(k => a.lo[k] <= b.hi[k] + TOUCH && b.lo[k] <= a.hi[k] + TOUCH);
function touch(a, b) {
  if (!near(a, b)) return false;
  const pick = (T, o) => T.filter(t => near(t.box || (t.box = boxOf([t])), o)), A = pick(a.tris, b), B = pick(b.tris, a);
  for (const s of A) for (const t of B) if (near(s.box, t.box) && (edgeHits(s, t) || edgeHits(t, s))) return true;
  return false;
}
const moved = (s, M) => { const e = M.elements, T = s.tris.map(t => { const r = new Array(9); for (let i = 0; i < 9; i += 3) for (let k = 0; k < 3; k++) r[i + k] = e[k] * t[i] + e[4 + k] * t[i + 1] + e[8 + k] * t[i + 2] + e[12 + k]; return r; }); return { name: s.name, tris: T, ...boxOf(T) }; };
// what floats: [{ pose, part, on, shapes, cm }]
function floating(F, poses = POSES) {
  const { group, R, eyes } = F, keys = ['body', 'pack', 'head', 'lArm', 'rArm', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot'], names = new Map(keys.map(k => [R[k], k]));
  const skip = o => eyes.includes(o) || o === R.antenna && !o.visible || !o.visible || F.effects.includes(o.userData && o.userData.moving) || o.userData && o.userData.effect;
  const pieces = [], at = new Map();
  const walk = (o, on) => { if (skip(o)) return; if (!o.isMesh && (names.has(o) || o.userData.moving || o.parent && o.parent.isGroup && /Hand$/.test(on.name) || /finger/.test(on.name))) { const p = { o, name: names.get(o) || o.userData.moving || 'finger', meshes: [], on: null }; p.on = o === R.lLeg || o === R.rLeg ? at.get(R.body) : on.name ? on : null; at.set(o, p); pieces.push(p); on = p; } if (o.isMesh && !F.effects.includes(o.material.userData.slot)) on.meshes.push([o, o.material.userData.slot || o.name || 'drawn']); o.children.forEach(c => walk(c, on)); };
  group.updateMatrixWorld(true); [R.body, R.lLeg, R.rLeg].forEach(o => walk(o, { name: '', meshes: [] }));
  // (what is on one piece never moves against the rest of it: joined once)
  for (const p of pieces) { const S = shapesOf(p.meshes, new THREE.Matrix4().copy(p.o.matrixWorld).invert()), up = S.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i]; return i; }; for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) if (root(i) !== root(j) && touch(S[i], S[j])) up[root(i)] = root(j); const by = new Map(); S.forEach((s, i) => { const r = root(i); if (!by.has(r)) by.set(r, []); by.get(r).push(s); }); p.sets = [...by.values()]; }
  const out = [], inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  for (const [pose, J] of Object.entries(poses)) {
    keys.forEach(k => { const a = J[k] || BASE[k] || [0, 0, 0]; if (k !== 'pack') R[k].rotation.set(...a.map(x => x * Math.PI / 180)); });
    if (F.update) F.update(5); group.updateMatrixWorld(true);
    const ok = new Set(); const body = pieces.find(p => p.name === 'body'), big = body.sets.reduce((a, b) => a.reduce((n, s) => n + s.tris.length, 0) >= b.reduce((n, s) => n + s.tris.length, 0) ? a : b); ok.add(big);
    for (let grew = true; grew;) { grew = false; for (const p of pieces) if (p.on) { inv.copy(p.on.o.matrixWorld).invert(); rel.multiplyMatrices(inv, p.o.matrixWorld);
      for (const a of p.sets) for (const b of p.on.sets) { if (ok.has(a) === ok.has(b)) continue; if (a.some(s => { const m = moved(s, rel); return b.some(t => touch(m, t)); })) { ok.add(a); ok.add(b); grew = true; } } } }
    for (const p of pieces) for (const s of p.sets) if (!ok.has(s)) out.push({ pose, on: p.name, part: [...new Set(s.map(x => x.name))].join('+'), shapes: s.length, at: [0, 1, 2].map(k => +((Math.min(...s.map(x => x.lo[k])) + Math.max(...s.map(x => x.hi[k]))) / 2).toFixed(2)) });
  }
  return out;
}
module.exports = { loosely, rig, floating, readGlb, POSES, DIR };
if (require.main === module) { const G = rig(); for (const id of process.argv[2] ? process.argv[2].split(',') : G.run('KELO_SKINS.map(s => s.id)')) { const t = Date.now(), L = floating(G.figure(id)), by = {}; L.forEach(f => { const k = `${f.on}:${f.part} at ${f.at}`; (by[k] = by[k] || []).push(f.pose); }); console.log(id, Object.keys(by).length ? '' : 'all attached', ((Date.now() - t) / 1000).toFixed(1) + ' s'); Object.entries(by).slice(0, 14).forEach(([k, v]) => console.log('   ', k, v.length === Object.keys(POSES).length ? 'every pose' : v.join(','))); } }
