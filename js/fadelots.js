// Kelo-bot-1 — js/fadelots.js
// Loaded after followcam.js. Los Angeles joins all that is of one material into one mesh, a shop's whole furniture or a street of posts (js/latrain.js laMergeStatic).
// To the Follow camera that mesh was one thing: the table before him faded with every board in the room, and what stood on it, of other materials, was left hanging in
// the air; or a wall went with it, and there was the town and the sky over the room. The big ones of the street, over 60 u wide, were not in its list at all: a post
// stood before the lens and stayed. So the joining notes where in the mesh each part lies (userData.lotAt, lotBox), and here the parts that touch are put together
// again, whatever they are made of: a LOT, the table with its legs and all that stands on it. It fades as one (its triangles become a group of the mesh with a
// see-through copy of the material); walls, floors and ceilings are no lot and never fade.
const FCAM_LOT = { gap: 0.04, long: 6, near: 4.5, small: 1, cell: 1.5, onTop: 0.14, ahead: 20 };
let fcamLotRoots = [];               // { root, meshes, lots: null until he is near, y0, y1 }
const fcamLotOf = new WeakMap();     // a mesh that is a whole part of a lot -> the lot
const fcamLotsOut = new Set();       // the lots that are faded, or on their way
const fcamLotSkip = { on: false, all: false };   // on: a ray goes through what has faded (how full the picture is, what can be seen); all: through every lot, only walls stop it
const fcamLotAt = { t: -1e9, x: 0, z: 0, px: 0, pz: 0, list: [] };

// Called as a group has been joined. One joined again as part of a bigger one is that one's then
function fcamLotsNote(root) {
  const meshes = root.children.filter(o => o.isMesh && o.userData.lotAt); if (!meshes.length) return;
  // (its ball, for how near he is: worked out here, while the world is made. For all of them at the first look on arrival it took 4 ms)
  const m = new THREE.Box3(); for (const q of meshes) { if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); const s = q.geometry.boundingSphere; m.expandByPoint(s.center.clone().addScalar(s.radius)); m.expandByPoint(s.center.clone().addScalar(-s.radius)); }
  fcamLotRoots = fcamLotRoots.filter(r => r.root !== root); fcamLotRoots.push({ root, meshes, lots: null, mid: m.getCenter(new THREE.Vector3()), ball: m.min.distanceTo(m.max) / 2 });
}
// A room that comes as one model has one mesh a kind of surface, its shelves, chairs and walls all in one: to the camera it was not there at all, and a shelf board
// stood right before the lens (BUG-754). Its triangles put in order, one loose piece after the other, in the group's own measure, with where each begins, as the
// joining does it (js/latrain.js laNoteLots). In steps, while it loads; the marks lie with the geometry, a copy of the room shares them (fcamLotsPieced)
function* fcamLotsPieces(root) {
  root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), list = [], v = new THREE.Vector3(); root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry && o.geometry.index) list.push(o); });
  for (const o of list) {
    const G = o.geometry, X = G.index, P = G.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), pts = new Float32Array(P.count * 3), one = new Map(), up = new Uint32Array(P.count), T = X.count / 3;
    const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pts[i * 3] = v.x; pts[i * 3 + 1] = v.y; pts[i * 3 + 2] = v.z; const k = ((Math.round(v.x * 2000) + 1e5) * 2e5 + Math.round(v.y * 2000) + 1e5) * 2e5 + Math.round(v.z * 2000) + 1e5, w = one.get(k); if (w === undefined) { one.set(k, i); up[i] = i; } else up[i] = w; if (i % 4000 === 3999) yield; }
    for (let t = 0; t < T; t++) { const a = top(X.getX(t * 3)), b = top(X.getX(t * 3 + 1)); if (a !== b) up[b] = a; const c = top(X.getX(t * 3 + 2)), d = top(a); if (c !== d) up[c] = d; if (t % 8000 === 7999) yield; }
    const n = new Map(), of = new Uint32Array(T); for (let t = 0; t < T; t++) { const k = top(X.getX(t * 3)); if (!n.has(k)) n.set(k, { id: n.size, n: 0, at: 0 }); const q = n.get(k); q.n++; of[t] = q.id; } yield;
    const parts = [...n.values()], at = new Uint32Array(parts.length + 1); let s = 0; parts.forEach((q, i) => { q.at = s; at[i] = s * 3; s += q.n; }); at[parts.length] = s * 3;
    const order = new Uint32Array(T * 3); for (let t = 0; t < T; t++) { const q = parts[of[t]], k = q.at++ * 3; for (let j = 0; j < 3; j++) order[k + j] = X.getX(t * 3 + j); }
    const g = new THREE.BufferGeometry(); for (const name in G.attributes) { const A = G.attributes[name], z = A.itemSize, from = A.isInterleavedBufferAttribute ? A.data.array : A.array, step = A.isInterleavedBufferAttribute ? A.data.stride : z, off = A.offset || 0, out = name === 'position' ? new Float32Array(T * 9) : new from.constructor(T * 3 * z);
      for (let i = 0; i < order.length; i++) for (let k = 0; k < z; k++) out[i * z + k] = name === 'position' ? pts[order[i] * 3 + k] : from[order[i] * step + off + k]; g.setAttribute(name, new THREE.BufferAttribute(out, z, name !== 'position' && A.normalized)); yield; }
    g.computeBoundingSphere(); const q = { geometry: g, userData: {} }; laNoteLots(q, at.subarray(0, parts.length), at[parts.length]); g.userData.lotAt = q.userData.lotAt; g.userData.lotBox = q.userData.lotBox; o.geometry = g; G.dispose(); yield;
  }
  // (straight in the group, no measure of their own any more)
  for (const o of list) { root.add(o); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrix(); }
}
// The room is put in: its meshes with their marks
function fcamLotsPieced(root) { for (const o of root.children) { const u = o.isMesh && o.geometry.userData; if (u && u.lotAt) { o.userData.lotAt = u.lotAt; o.userData.lotBox = u.lotBox; } } root.updateWorldMatrix(true, true); fcamLotsNote(root); }
function fcamLotsForget(gone) {
  fcamLotRoots = fcamLotRoots.filter(r => !gone(r.root)); for (const R of fcamLotJobs.keys()) if (gone(R.root)) fcamLotJobs.delete(R); fcamLotAt.list = []; fcamLotAt.t = -1e9;
  for (const l of fcamLotsOut) if (gone(l.R.root)) { fcamLotEnd(l); fcamLotsOut.delete(l); }
}
// Part b (its box in the group's own measure) of something y0 to y1 high: a wall, a floor, a ceiling, or longer than any piece of furniture
function fcamLotShell(b, y0, y1) {
  const x = b[3] - b[0], z = b[5] - b[2], h = b[4] - b[1], long = Math.max(x, z), thin = Math.min(x, z);
  if (long > 7 || (h > 2.4 && long > 1.5) || (h > 2 && long > 3)) return true;
  return h < 0.3 && long > 1.6 && thin > 0.8 && (b[1] < y0 + 0.3 || b[4] > y0 + 0.85 * (y1 - y0) && y1 - y0 > 2.5);
}
// A bar set aslant (a leg or a spoke of the wheel at the pier, a crane's stay) has a box as big as a wall: told apart by its skin, a small part of its box's side
// (and a long shelf board, slim both ways and well over the floor: taken for a wall it stood right before the lens in Costume & Make-up, BUG-754)
function fcamLotBar(p, y0 = -Infinity) {
  const T = p.mesh.geometry.attributes.position.array, b = p.b, x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; let A = 0;
  for (let q = p.a * 3; q < p.e * 3; q += 9) { const ex = T[q + 3] - T[q], ey = T[q + 4] - T[q + 1], ez = T[q + 5] - T[q + 2], fx = T[q + 6] - T[q], fy = T[q + 7] - T[q + 1], fz = T[q + 8] - T[q + 2]; A += Math.hypot(ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx) / 2; }
  const side = Math.max(x * y, y * z, x * z), long = Math.hypot(x, y, z), slim = Math.min(x, z), board = Math.min(slim, y) < 0.3 && Math.max(slim, y) < 1.1 && b[1] > y0 + 0.5; return A / long < 2.6 && (A < side || board);   // (its skin a unit of length: under 0.65 thick)
}
// The parts of one group put together into lots. The station's 3,061 parts took 144 ms in one frame, the streets' 42: so it is done a few thousandths of a second a
// frame, beside the picture (fcamLotsWork). It stops where it says yield, once a bundle of its work is done
function fcamLotsMake(R) { for (const _ of fcamLotsMaker(R)); }
function* fcamLotsMaker(R) {
  let work = 0;
  const parts = [], b0 = [Infinity, -Infinity], inv = new THREE.Matrix4().copy(R.root.matrixWorld).invert(), m4 = new THREE.Matrix4(), box = new THREE.Box3();
  for (const mesh of R.meshes) { const A = mesh.userData.lotAt, B = mesh.userData.lotBox; for (let i = 0; i + 1 < A.length; i++) { parts.push({ mesh, a: A[i], e: A[i + 1], b: B.subarray(i * 6, i * 6 + 6) }); if (++work % 256 === 0) yield; } }
  // (and what was the only thing of its material, or many of one shape: a mesh of its own. Not what moves, js/latrain.js laKeep)
  const whole = o => { for (const q of o.children) { if (q.userData.laKeep || q.userData.solidDoor || !q.visible) continue; if (q.isMesh && !q.userData.lotAt && !q.isSkinnedMesh && q.geometry && q.geometry.attributes.position && q.material) {
    if (q.isInstancedMesh) { if (!q.boundingBox) q.computeBoundingBox(); box.copy(q.boundingBox); } else { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); box.copy(q.geometry.boundingBox); }
    if (!box.isEmpty()) { box.applyMatrix4(m4.multiplyMatrices(inv, q.matrixWorld)); parts.push({ mesh: q, a: -1, e: 0, b: [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z] }); } } whole(q); } }; whole(R.root);
  yield; for (const p of parts) { b0[0] = Math.min(b0[0], p.b[1]); b0[1] = Math.max(b0[1], p.b[4]); }
  const bars = []; for (const p of parts) { if (++work % 64 === 0) yield; p.wall = fcamLotShell(p.b, b0[0], b0[1]); if (p.a >= 0 && (p.wall || Math.hypot(p.b[3] - p.b[0], p.b[4] - p.b[1], p.b[5] - p.b[2]) > 2.5) && (work += Math.min(63, (p.e - p.a) >> 7), fcamLotBar(p, b0[0]))) { p.wall = true; bars.push(p); } }   // (a bar is a lot of its own: its box touches everything round it)
  const T = parts.filter(p => !p.wall), up = T.map((_, i) => i), all = T.map(p => Array.from(p.b)), g = FCAM_LOT.gap, C = FCAM_LOT.cell, cells = new Map(), pairs = [];
  const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, size = b => Math.max(b[3] - b[0], b[5] - b[2]);
  const met = new Int32Array(T.length).fill(-1);
  for (let i = 0; i < T.length; i++) { const b = T[i].b; for (let x = Math.floor((b[0] - g) / C); x <= Math.floor((b[3] + g) / C); x++) for (let y = Math.floor((b[1] - g) / C); y <= Math.floor((b[4] + g) / C); y++) for (let z = Math.floor((b[2] - g) / C); z <= Math.floor((b[5] + g) / C); z++) {
    if (++work % 128 === 0) yield; const k = ((x + 4096) * 8192 + y + 4096) * 8192 + z + 4096, l = cells.get(k); if (!l) { cells.set(k, [i]); continue; }
    for (const j of l) { if (met[j] === i) continue; met[j] = i; const q = T[j].b; if (b[0] < q[3] + g && b[3] > q[0] - g && b[1] < q[4] + g && b[4] > q[1] - g && b[2] < q[5] + g && b[5] > q[2] - g) pairs.push([Math.min(size(b), size(q)), j, i]); } l.push(i); } }
  // (small things first to what they touch. A row of shelves end to end is not one lot: none grows over FCAM_LOT.long, but a small thing always has what it stands on)
  yield; pairs.sort((a, b) => a[0] - b[0]); yield;
  for (const [s, i, j] of pairs) { if (++work % 256 === 0) yield; const a = top(i), b = top(j); if (a === b) continue; const A = all[a], B = all[b], N = [0, 1, 2, 3, 4, 5].map(k => (k < 3 ? Math.min(A[k], B[k]) : Math.max(A[k], B[k])));
    if (size(N) > FCAM_LOT.long && Math.min(size(A), size(B)) > FCAM_LOT.small) continue; up[b] = a; all[a] = N; }
  // (and what stands a little clear of what bears it, a screen without its foot over a desk: to the one whose top is nearest under its middle)
  const tops = new Set(T.map((_, i) => top(i)));
  for (const i of tops) { if ((work += 16) % 64 === 0) yield; const b = all[i]; if (size(b) > 1.8 || b[1] < b0[0] + 0.25) continue; const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2; let best = -1, least = 0.3;
    for (const j of tops) { const q = all[j]; if (j === i || x < q[0] || x > q[3] || z < q[2] || z > q[5] || size(q) < size(b)) continue; const d = b[1] < q[4] && b[4] > q[1] ? 0 : Math.abs(b[1] - q[4]); if (d < least) { least = d; best = j; } }
    if (best >= 0 && top(best) !== i) { const k = top(best); all[k] = [0, 1, 2, 3, 4, 5].map(n => (n < 3 ? Math.min(all[k][n], b[n]) : Math.max(all[k][n], b[n]))); up[i] = k; } }
  yield; const by = new Map(); T.forEach((p, i) => { const k = top(i); if (!by.has(k)) by.set(k, { R, parts: [], whole: [], b: all[k], k: 0, hold: 0, open: 0, on: null, ref: null }); const l = by.get(k); if (p.a < 0) l.whole.push(p.mesh); else l.parts.push(p); });
  bars.forEach((p, i) => by.set('bar' + i, { R, parts: [p], whole: [], b: Array.from(p.b), k: 0, hold: 0, open: 0, on: null, ref: null }));
  yield; const lots = [...by.values()].filter(l => l.parts.length || l.whole.length > 1); for (const l of lots) { l.ref = { lot: l, parent: null, userData: {}, isLot: true }; for (const o of l.whole) fcamLotOf.set(o, l); }
  yield; for (const mesh of R.meshes) mesh.userData.lotTri = new Uint8Array(mesh.geometry.attributes.position.count / 3); for (const l of lots) for (const p of l.parts) p.mesh.userData.lotTri.fill(1, p.a / 3, p.e / 3);
  for (const p of parts) if (p.a < 0 && p.wall) p.mesh.userData.lotWall = true;
  R.b = [0, 1, 2, 3, 4, 5].map(k => lots.reduce((v, l) => (k < 3 ? Math.min(v, l.b[k]) : Math.max(v, l.b[k])), k < 3 ? Infinity : -Infinity));
  R.lots = lots;   // (last: with them it counts as made)
}
// Each frame, while there are groups to do: the nearest first, for that long at the most. Not in a frame in which the things round him were looked for anew
// (js/explore.js exploreArmMeshes), that is work enough for one
const FCAM_LOT_MS = 2, fcamLotJobs = new Map();   // group -> { it: how far it is, far }
function fcamLotsWork() {
  if (!fcamLotJobs.size || (typeof exploreArmList !== 'undefined' && exploreArmList.looked)) return;
  const end = performance.now() + FCAM_LOT_MS;
  do {
    let R = null, far = Infinity; for (const [q, j] of fcamLotJobs) if (!fcamLotRoots.includes(q) || q.lots) fcamLotJobs.delete(q); else if (j.far < far) { far = j.far; R = q; }
    if (!R) return; const J = fcamLotJobs.get(R); let r; do r = J.it.next(); while (!r.done && performance.now() < end);
    if (r.done) { fcamLotJobs.delete(R); fcamLotAt.t = -1e9; }
  } while (performance.now() < end);
}
// The lots near him or near the lens, as the camera's fading looks at things (fcamLook): { o: the lot's stand-in, box: in the world, inv, solid, lot }
function fcamLotLook(T, now) {
  const A = fcamLotAt, P = fcamView.p; if (!fcamLotRoots.length) return A.list.length ? (A.list = []) : A.list;
  if (now - A.t < 400 && Math.hypot(T.x - A.x, T.z - A.z) < 0.8 && Math.hypot(P.x - A.px, P.z - A.pz) < 0.8) return A.list;
  A.t = now; A.x = T.x; A.z = T.z; A.px = P.x; A.pz = P.z; A.list = []; const v = fcamRayO, N = FCAM_LOT.near;
  for (const R of fcamLotRoots) {
    if (!R.root.parent || !fcamRowShown(R.root)) continue;
    const e = R.root.matrixWorld.elements;
    v.copy(R.mid).applyMatrix4(R.root.matrixWorld); const far = Math.hypot(v.x - T.x, v.y - T.y, v.z - T.z) - R.ball * R.root.matrixWorld.getMaxScaleOnAxis(); if (far > (R.lots ? 14 : FCAM_LOT.ahead)) continue;
    if (!R.lots) { const j = fcamLotJobs.get(R); if (j) j.far = far; else fcamLotJobs.set(R, { it: fcamLotsMaker(R), far }); continue; }   // (begun before he is there)
    const inv = fcamRowM.copy(R.root.matrixWorld).invert(), t = v.set(T.x, T.y, T.z).applyMatrix4(inv), tx = t.x, tz = t.z, p = v.set(P.x, P.y, P.z).applyMatrix4(inv), x0 = Math.min(tx, p.x) - N, x1 = Math.max(tx, p.x) + N, z0 = Math.min(tz, p.z) - N, z1 = Math.max(tz, p.z) + N;
    let I = null; for (const l of R.lots) { const b = l.b; if (b[0] > x1 || b[3] < x0 || b[2] > z1 || b[5] < z0) continue;
      if (!I) I = Array.from(inv.elements); const w = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) { const x = i & 1 ? b[3] : b[0], y = i & 2 ? b[4] : b[1], z = i & 4 ? b[5] : b[2]; for (let a = 0; a < 3; a++) { const q = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a]; if (q < w[a]) w[a] = q; if (q > w[3 + a]) w[3 + a] = q; } }
      const near = []; if (l.whole.length) fcamLook(l.whole, near);
      A.list.push({ o: l.ref, lot: l, box: w, inv: I, many: false, solid: true, near }); }
  }
  return A.list;
}
// The first hit on a lot's own triangles (js/followcam.js fcamMeshHit); the joined mesh is not indexed, three points a triangle
function fcamLotHit(c, o, d, near, far) {
  const I = c.inv, ox = I[0] * o.x + I[4] * o.y + I[8] * o.z + I[12], oy = I[1] * o.x + I[5] * o.y + I[9] * o.z + I[13], oz = I[2] * o.x + I[6] * o.y + I[10] * o.z + I[14];
  const dx = I[0] * d.x + I[4] * d.y + I[8] * d.z, dy = I[1] * d.x + I[5] * d.y + I[9] * d.z, dz = I[2] * d.x + I[6] * d.y + I[10] * d.z; let end = far, best = Infinity;
  for (const p of c.lot.parts) {
    if (!fcamMeets(p.b, 0, ox, oy, oz, dx, dy, dz, near, end)) continue;
    const T = p.mesh.geometry.attributes.position.array;
    for (let q = p.a * 3; q < p.e * 3; q += 9) {
      const ax = T[q], ay = T[q + 1], az = T[q + 2], ex = T[q + 3] - ax, ey = T[q + 4] - ay, ez = T[q + 5] - az, fx = T[q + 6] - ax, fy = T[q + 7] - ay, fz = T[q + 8] - az;
      const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-14 && det < 1e-14) continue;
      const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) / det; if (u < -1e-6 || u > 1.000001) continue;
      const rx = sy * ez - sz * ey, ry = sz * ex - sx * ez, rz = sx * ey - sy * ex, v = (dx * rx + dy * ry + dz * rz) / det; if (v < -1e-6 || u + v > 1.000001) continue;
      const h = (fx * rx + fy * ry + fz * rz) / det; if (h >= near && h <= end) best = end = h;
    }
  }
  for (const q of c.near) { const h = fcamMeshHit(q, o, d, near, end); if (h < best) best = end = h; }
  return best;
}
// Does a ray pass triangle t of that joined mesh now? (u: its userData; lotOut: the ranges of the lots that are faded)
function fcamLotGone(u, t) { if (fcamLotSkip.all) return Boolean(u.lotTri && u.lotTri[t]); if (u.lotOut) for (const r of u.lotOut) if (t >= r.a / 3 && t < r.e / 3) return r.lot.open > performance.now() || (fcamLotSkip.on && r.lot.k > 0.5); return false; }
// A loaded model is many meshes in one group (the film camera at the casting: its body had faded, its lens hung there): the highest group it hangs in that is no bigger
// than a thing. Looked for once; null: it is alone
const FCAM_THING = { long: 3.5, high: 4, many: 60 }, fcamThings = new WeakMap(), fcamThingBox = new THREE.Box3();
function fcamThingOf(o) {
  const was = fcamThings.get(o); if (was !== undefined) return was; let best = null;
  for (let p = o.parent; p && p !== scene && p.parent && p.parent !== scene; p = p.parent) {
    let n = 0, bad = false; p.traverse(q => { if (q.isMesh) { n++; if (q.isSkinnedMesh || q.userData.lotAt) bad = true; } }); if (bad || n > FCAM_THING.many) break;
    const b = fcamThingBox.setFromObject(p); if (b.max.x - b.min.x > FCAM_THING.long || b.max.z - b.min.z > FCAM_THING.long || b.max.y - b.min.y > FCAM_THING.high) break;
    if (n > 1) best = p;
  }
  fcamThings.set(o, best); return best;
}
// What stands on it but was set there later (a till, a book's model, somebody on the bench)
function fcamLotStands(l) {
  const c = fcamLotAt.list.find(q => q.lot === l); if (!c) return [];
  const b = c.box, long = Math.max(b[3] - b[0], b[5] - b[2]), out = [];
  for (const q of fcamNear) { if (fcamLotOf.get(q.o) === l || !fcamStandsOn(q, b, long)) continue; out.push(q.o); }
  return out;
}
// Does q stand on (or lie in) what fills the box b? Its middle over it, its foot at or below the top, and no bigger than it
function fcamStandsOn(q, b, long) {
  const a = q.box, x = (a[0] + a[3]) / 2, z = (a[2] + a[5]) / 2, s = Math.max(a[3] - a[0], a[5] - a[2]);
  return s < long + 0.3 && a[4] - a[1] < 2.2 && x > b[0] - 0.05 && x < b[3] + 0.05 && z > b[2] - 0.05 && z < b[5] + 0.05 && a[1] > b[1] - 0.05 && a[1] < b[4] + FCAM_LOT.onTop && !q.o.userData.lotAt && !fcamVehicleOf(q.o) && !fcamIsHis(q.o) && fcamFadeable(q.o);
}
// (a thing of its own that stands on a lot: that lot)
function fcamLotUnder(o) {
  if (!fcamLotAt.list.length) return null; const q = fcamMeshes.get(o); if (!q) return null; let best = null, least = Infinity;
  for (const c of fcamLotAt.list) { const b = c.box, gap = Math.abs(q.box[1] - b[4]); if (gap < least && fcamStandsOn(q, b, Math.max(b[3] - b[0], b[5] - b[2]))) { least = gap; best = c.lot; } }
  return best;
}
// It stays faded, or begins to (fcamFadeKeep): 1 when it is a new one
function fcamLotKeep(l, now) {
  if (fcamIsHis(l.ref)) return 0;
  if (l.look === now) return 0; l.look = now; l.hold = FCAM_FADE_HOLD_S;
  for (const o of l.whole) fcamLotPiece(o); for (const o of fcamLotStands(l)) fcamLotPiece(o);
  if (fcamLotsOut.has(l)) return 0;
  fcamLotsOut.add(l); l.k = 0; l.ready = 0; l.on = new Map();
  for (const p of l.parts) if (!l.on.has(p.mesh)) { const own = fcamLotOwn(p.mesh); if (Array.isArray(own)) { l.on = null; fcamLotsOut.delete(l); return 0; } const copy = fcamFadeCopy(own); l.on.set(p.mesh, { own, copy, full: own.transparent ? own.opacity : 1, to: fcamFadeTo(own), at: [] }); l.ready++; fcamFadeWarm(p.mesh, own, () => { l.ready--; }); }
  for (const p of l.parts) { const at = l.on.get(p.mesh).at, z = at[at.length - 1]; if (z && z.e === p.a) z.e = p.e; else at.push({ a: p.a, e: p.e, lot: l }); }
  return 1;
}
function fcamLotPiece(o) { if (fcamIsHis(o)) return; const f = fcamFades.get(o); if (f) f.hold = FCAM_FADE_HOLD_S; else if (!o.userData.fcamRow && fcamFadeable(o)) fcamFadeStart(o); }
const fcamLotOwn = m => (m.userData.lotOwn && Array.isArray(m.material) ? m.userData.lotOwn : m.material);
// The joined mesh drawn in groups: its own material, and each faded lot's ranges with their see-through copy
function fcamLotDress(mesh) {
  const at = []; const mats = [fcamLotOwn(mesh)], G = mesh.geometry;
  for (const l of fcamLotsOut) { const f = l.on && l.k > 0 && l.on.get(mesh); if (f) { mats.push(f.copy); f.at.forEach(r => at.push([r, mats.length - 1])); } }
  G.clearGroups();
  if (!at.length) { mesh.material = mats[0]; delete mesh.userData.lotOwn; delete mesh.userData.lotOut; if (mesh.userData.depthFirst) mesh.userData.depthFirst(null); return; }
  mesh.userData.lotOwn = mats[0]; mesh.userData.lotOut = at.map(q => q[0]); at.sort((p, q) => p[0].a - q[0].a); let n = 0; const end = G.attributes.position.count;
  for (const [r, i] of at) { if (r.a > n) G.addGroup(n, r.a - n, 0); G.addGroup(r.a, r.e - r.a, i); n = r.e; }
  if (n < end) G.addGroup(n, end - n, 0); mesh.material = mats; if (mesh.userData.depthFirst) mesh.userData.depthFirst(mesh.userData.lotOut);   // (js/lastationin.js laDepthFirst)
}
function fcamLotEnd(l) { const on = l.on; l.k = 0; l.on = null; l.open = 0; if (on) for (const [mesh, f] of on) { fcamLotDress(mesh); f.copy.dispose(); } }
// Each frame (fcamFadeStep). T null: the view is not over his shoulder, everything comes back
function fcamLotStep(T, dt, now) {
  for (const l of fcamLotsOut) {
    const mine = fcamIsHis(l.ref); if (mine) l.hold = 0;
    // (the lens right at it: not whole again till it is clear of it)
    if (T && !mine && l.k > 0 && l.hold < 0.2) { const c = fcamLotAt.list.find(q => q.lot === l); if (c && EXPLORE_ARM_AXES.some(ax => fcamLotHit(c, fcamView.p, ax, 0, 0.6) < Infinity)) { l.hold = 0.2; for (const o of l.whole) if (fcamFades.has(o)) fcamFades.get(o).hold = Math.max(0.2, fcamFades.get(o).hold); if (l.open > now) l.open = now + 300; } }
    l.hold -= dt; const out = l.hold > 0; if (l.ready > 0) { if (!out) l.hold = 0; continue; }
    const was = l.k; l.k = Math.max(0, Math.min(1, l.k + (out ? dt / FCAM_FADE_OUT_S : -dt / FCAM_FADE_BACK_S)));
    if (l.k <= 0 && !out) { fcamLotsOut.delete(l); fcamLotEnd(l); continue; }
    if (was <= 0 && l.k > 0) for (const mesh of l.on.keys()) fcamLotDress(mesh);
    const u = l.k * l.k * (3 - 2 * l.k), c = T && fcamLotAt.list.find(q => q.lot === l), veil = c && fcamGap(c.box, fcamView.p.x, fcamView.p.y, fcamView.p.z) < FCAM_VEIL; l.veil = Math.max(0, Math.min(1, (l.veil || 0) + (veil ? dt : -dt) / 0.3));
    for (const f of l.on.values()) { const m = f.copy; m.opacity = f.full * (1 - (1 - f.to * (1 - 0.9 * l.veil)) * u); m.depthWrite = u < 0.5; if (f.own.roughness !== undefined) { m.roughness = f.own.roughness + (1 - f.own.roughness) * u; m.envMapIntensity = f.own.envMapIntensity * (1 - 0.8 * u); } }
  }
}
// The lens may go through the first lot between a and b once it has faded (js/followcam.js fcamCast.open)
function fcamLotOpen(a, d, L) {
  let best = L, l = null; for (const c of fcamLotAt.list) { const h = fcamLotHit(c, a, d, 0, best); if (h < best) { best = h; l = c.lot; } }
  if (!l) return; const now = performance.now(); fcamLotKeep(l, now); if (!fcamLotsOut.has(l)) return; l.hold = Math.max(l.hold, 1.5); if (l.k > 0.8) l.open = now + 1500;
}
// LA's people move and bend, no ray of the camera asks for them: a passer-by's back stood right before the lens, or between it and him. Such a one is see-through as
// long as he is in the way. (c: where he stands; a post 0.35 thick and as tall as he is will do)
const FCAM_FOLK = { thick: 0.5, tall: 2.1, close: 2 };
function fcamFolkInWay(x, y, z, P, T) {
  const dx = T.x - P.x, dz = T.z - P.z, L = Math.hypot(dx, dz); if (L < 0.5) return false;
  const fx = dx / L, fz = dz / L, t = (x - P.x) * fx + (z - P.z) * fz, off = Math.abs((x - P.x) * fz - (z - P.z) * fx); if (t < 0.1 || t > L - 0.6) return false;
  const sees = P.y + (T.y - P.y) * t / L; if (sees > y + FCAM_FOLK.tall + 0.3 || sees < y - 0.6) return false;   // (over his head)
  return off < FCAM_FOLK.thick || (t < FCAM_FOLK.close && off < t * Math.tan(camera.fov * Math.PI / 360) * camera.aspect + 0.2);
}
function fcamFolkLook(T) {
  const C = typeof laWorld !== 'undefined' && laWorld && laWorld.crowd, g = C && C.ready && laWorld.group; if (!g) return;
  for (const p of C.people) { const r = p.root, q = r && r.position; if (!q || !r.visible || r.parent !== g) continue; const x = q.x + g.position.x, z = q.z + g.position.z; if (Math.abs(x - T.x) > 9 || Math.abs(z - T.z) > 9) continue;
    if (fcamFolkInWay(x, q.y + g.position.y, z, fcamView.p, T)) r.traverse(o => { if (!o.isMesh || !o.material) return; const f = fcamFades.get(o); if (f) f.hold = FCAM_FADE_HOLD_S * 0.4; else fcamFadeStart(o); }); }
}
