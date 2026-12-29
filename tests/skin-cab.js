'use strict';
// His head in a vehicle's cab, worked out from the two model files alone (assets/models/vehicles, assets/models/kelo/skins): how deep anything of it is in anything of the
// vehicle, seen from the middle of his head, straight on and as he looks into his mirrors. Where his head is on each seat was measured in the built game with the plain
// skin (HEADS below; scripts/skin-cabs.cjs with AT=1), from the seat's hip mark. By hand: node tests/skin-cab.js [vehicle files] [skin ids]   FIT=1 looks for SKIN_SEAT's numbers
const path = require('node:path'), fs = require('node:fs'), THREE = require('../node_modules/three'), { rig, readGlb } = require('./skin-attach');
const DIRS = (process.env.VEHICLES || path.join(__dirname, '..', 'assets/models/vehicles')).split(':'), WU = 1.6, YAWS = [0, -18, 22, -36, 45];
const HEADS = {
  'balloon.glb': { hp: [0, 1.11, 0], head: [-0.2, 0.706, 0.1], face: -2.6627 },
  'combine.glb': { hp: [3.536, 4.56, 0], head: [0.022, 0.735, 0] },
  'dozer.glb': { hp: [-1.328, 3.168, 0], head: [0.022, 0.735, 0] },
  'dumptruck.glb': { hp: [1.76, 3.088, -0.8], head: [0.022, 0.735, 0] },
  'excavator.glb': { hp: [-0.08, 2.208, -1.008], head: [0.022, 0.735, 0] },
  'forklift.glb': { hp: [-0.306, 1.76, 0], head: [0.022, 0.735, 0] },
  'grader.glb': { hp: [-1.056, 3.36, 0], head: [0.022, 0.735, 0] },
  'graintruck.glb': { hp: [3.632, 2.96, -0.8], head: [0.022, 0.735, 0] },
  'helicopter.glb': { hp: [0.316, 1.52, 0.448], head: [0.11, 0.72, 0], seat: 0.236 },
  'mixer.glb': { hp: [1.76, 3.088, -0.8], head: [0.022, 0.735, 0] },
  'paver.glb': { hp: [-2.016, 3.36, -1.2], head: [0.022, 0.735, 0] },
  'pickup.glb': { hp: [0.404, 1.04, -0.5], head: [0.022, 0.735, 0], seat: 0.148 },
  'roller.glb': { hp: [-0.056, 2.35, 0], head: [0.022, 0.735, 0] },
  'tandemroller.glb': { hp: [0.565, 2.77, 0], head: [0.022, 0.735, 0] },
  'tractor.glb': { hp: [-1.136, 3.248, 0], head: [0.022, 0.735, 0] },
  'tractor4wd.glb': { hp: [-0.608, 4.24, 0], head: [0.022, 0.735, 0] },
  'ultralight.glb': { hp: [-0.16, 0.939, 0], head: [0.022, 0.735, 0] },
};
// (directions sorted on the six faces of a cube, N by N squares each)
const N = 24, cell = (x, y, z) => { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); let f, u, v, m; if (X >= Y && X >= Z) { f = x > 0 ? 0 : 1; u = y; v = z; m = X; } else if (Y >= Z) { f = y > 0 ? 2 : 3; u = x; v = z; m = Y; } else { f = z > 0 ? 4 : 5; u = x; v = y; m = Z; } m = N / 2 / (m || 1); return (f * N + Math.min(N - 1, (u * m + N / 2) | 0)) * N + Math.min(N - 1, (v * m + N / 2) | 0); };
// the vehicle's triangles, in units, its own frame (+x ahead, +z to his right)
function vehicle(file, dir = DIRS[0]) {
  const f = path.join(dir, file), b = fs.readFileSync(f), n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n).toString()), root = readGlb(f), by = {}; root.traverse(o => { by[o.name] = o; });
  J.nodes.forEach(d => { if (d.rotation && by[d.name]) by[d.name].quaternion.fromArray(d.rotation); }); root.scale.setScalar(WU); root.updateMatrixWorld(true);
  // (the seat slides ahead on its rail with him, js/kelo-cab.js keloCabSlideSeat)
  const slid = (HEADS[file] || {}).seat, seat = slid && (by.body_seat || by.body_seat_cloth); if (seat) { seat.position.x += slid / WU; root.updateMatrixWorld(true); }
  const T = [], v = new THREE.Vector3(); root.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position, I = o.geometry.index, Q = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(Q, i * 3); T.push({ name: o.name, Q, I: I ? I.array : null, n: I ? I.count : P.count }); });
  // (only what is near his head, wherever he leans)
  const S = HEADS[file], near = S && S.hp.map((q, k) => q + S.head[k]); if (near) for (const m of T) { const I = []; for (let i = 0; i < m.n; i += 3) { let out = false; for (let k = 0; k < 3 && !out; k++) { let lo = 1e9, hi = -1e9; for (let e = 0; e < 3; e++) { const q = m.Q[(m.I ? m.I[i + e] : i + e) * 3 + k] - near[k]; if (q < lo) lo = q; if (q > hi) hi = q; } out = lo > 1.9 || hi < -1.9; } if (!out) for (let e = 0; e < 3; e++) I.push(m.I ? m.I[i + e] : i + e); } m.I = Uint32Array.from(I); m.n = I.length; }
  return { T, hp: (by.mark_hpoint || by.mark_stand).getWorldPosition(new THREE.Vector3()), near: new Map() };
}
// what of it stands round the point c, by direction
function around(V, c) {
  const key = [c.x, c.y, c.z].map(q => q.toFixed(3)).join(); if (V.near.has(key)) return V.near.get(key);
  const cells = new Array(6 * N * N), far = 1.3, C = [c.x, c.y, c.z], p = new Float64Array(9);
  for (const { name, Q, I, n } of V.T) for (let i = 0; i < n; i += 3) {
    let out = false; for (let k = 0; k < 3 && !out; k++) { let lo = 1e9, hi = -1e9; for (let e = 0; e < 3; e++) { const q = Q[(I ? I[i + e] : i + e) * 3 + k] - C[k]; p[e * 3 + k] = q; if (q < lo) lo = q; if (q > hi) hi = q; } out = lo > far || hi < -far; } if (out) continue;
    const t = [p[0], p[1], p[2], p[3] - p[0], p[4] - p[1], p[5] - p[2], p[6] - p[0], p[7] - p[1], p[8] - p[2]], L = Math.max(Math.hypot(t[3], t[4], t[5]), Math.hypot(t[6], t[7], t[8]), Math.hypot(t[6] - t[3], t[7] - t[4], t[8] - t[5])), near = Math.max(0.12, Math.min(Math.hypot(p[0], p[1], p[2]), Math.hypot(p[3], p[4], p[5]), Math.hypot(p[6], p[7], p[8])) - L), n1 = Math.min(160, 2 + Math.ceil(L / near / 0.04)); t.name = name; let last = -1;
    for (let a = 0; a <= n1; a++) for (let b = 0; b <= n1 - a; b++) { const u = a / n1, w = b / n1, k = cell(t[0] + t[3] * u + t[6] * w, t[1] + t[4] * u + t[7] * w, t[2] + t[5] * u + t[8] * w); if (k === last) continue; last = k; const l = cells[k] || (cells[k] = []); if (l[l.length - 1] !== t) l.push(t); }
  }
  V.near.set(key, cells); return cells;
}
let hitName = null;
function first(cells, x, y, z) {   // how far along (x, y, z) the first of it is, 1 or more: clear
  let best = 1, name = null; for (const t of cells[cell(x, y, z)] || []) { const hx = y * t[8] - z * t[7], hy = z * t[6] - x * t[8], hz = x * t[7] - y * t[6], d = t[3] * hx + t[4] * hy + t[5] * hz; if (d < 1e-12 && d > -1e-12) continue; const u = -(t[0] * hx + t[1] * hy + t[2] * hz) / d; if (u < -1e-4 || u > 1.0001) continue; const rx = -(t[1] * t[5] - t[2] * t[4]), ry = -(t[2] * t[3] - t[0] * t[5]), rz = -(t[0] * t[4] - t[1] * t[3]), w = (x * rx + y * ry + z * rz) / d; if (w < -1e-4 || u + w > 1.0001) continue; const s = (t[6] * rx + t[7] * ry + t[8] * rz) / d; if (s > 1e-3 && s < best) { best = s; name = t.name; } }
  hitName = name; return best;
}
// his head as he sits under a roof `roof` units over its joint: every point of it, about the joint, and how far it has sunk
const G = rig(); G.run('if (typeof smoothstep === "undefined") globalThis.smoothstep = v => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); }; globalThis.__seatFor = skinSeatFor');
const heads = new Map(), figures = new Map();
function head(id, roof, big = 1) {
  roof = Math.floor(roof / 0.04) * 0.04;   // (a little lower than it is: the same head for many cabs)
  const key = id + roof.toFixed(2) + ' ' + big; if (heads.has(key)) return heads.get(key);
  if (!figures.has(id)) figures.set(id, G.figure(id)); const F = figures.get(id), R = F.R; G.ctx.__R = R; G.ctx.__roof = roof; R.group = F.group;
  const quiet = n => `for (let i = 0; i < ${n}; i++) { skinRoofBack(__R); skinUnderRoof(KELO_SKIN_BY_ID['${id}'], __R, 1); skinRoofGo(__R, 1, '${id}'); }`; R.hat = 0; G.run(`skinSeatFor = () => [0, 0, 1, ${big}]; skinRoofOver = () => 9; ${quiet(60)}`);
  const y0 = R.head.userData.neckY === undefined ? R.head.position.y : R.head.userData.neckY; Object.assign(R, { hat: 1, tight: 1, seat: 1, low: 0, roof: 1, cab: 1 }); F.group.updateMatrixWorld(true);
  const best = new Map(), v = new THREE.Vector3(), parts = R.parts || {}; let at;
  for (const t of [0.5, 1.4, 2.6, 4.1]) {   // (what moves on it by itself, at four moments)
  G.run(`performance = { now: () => ${t * 1000} }; state.riding = 'x'; skinRoofOver = () => __roof; for (let i = 0; i < 12; i++) { const s = KELO_SKIN_BY_ID['${id}']; skinRoofBack(__R); if (s.update) s.update(__R, 1 / 6); skinUnderRoof(s, __R, 1); skinRoofGo(__R, 1 / 6, s.id); } state.riding = null`);
  R.head.rotation.set(0, 0, 0); F.group.updateMatrixWorld(true); at = R.head.getWorldPosition(new THREE.Vector3());
  R.head.traverseVisible(o => { if (!o.isMesh || o.scale.x + o.scale.y + o.scale.z < 1e-3) return; let name = o.material.userData.slot || o.material.name || o.name; for (const n in parts) for (let p = o; p && p !== R.head; p = p.parent) if (p === parts[n]) name = '*' + n;
    const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).sub(at); const x = v.x, y = v.y - 0.27, z = v.z, l = Math.hypot(x, y, z), k = Math.floor(Math.acos(y / l) * 57) * 400 + Math.floor((Math.atan2(x, z) + Math.PI) * 57), b = best.get(k); if (!b || l > b[3]) best.set(k, [x, y, z, l, name]); } });   }   // (the furthest in each direction, a degree wide)
  const H = { pts: [...best.values()], sunk: y0 - R.head.position.y }; heads.set(key, H); return H;
}
// how deep (cm), and what in what. fit: [ahead, aside, turn, size], js/skins.js SKIN_SEAT: leaned from the hips (radians, aside over 0 to his left), how much of the look into
// his mirrors he does, and the size of his head
function deep(V, file, id, fit = [0, 0, 1], sway = 0) {
  const S = HEADS[file], [la, ls, turn, big = 1] = fit, up = 0.98, c = new THREE.Vector3(...S.hp).add(new THREE.Vector3(...S.head)), c0 = c.clone(); c0.y += 0.27; const over = around(V, c0), roof = Math.min(9, first(over, 0.001, 3, 0.001) * 3 + 0.27); const face = S.face || 0, Fc = Math.cos(face), Fs = Math.sin(face), fx = up * Math.sin(la) + sway, fz = -up * Math.sin(ls); c.x += fx * Fc + fz * Fs; c.z += fz * Fc - fx * Fs; c.y += up * (Math.cos(la) * Math.cos(ls) - 1) + 0.27;
  const H = head(id, roof >= 3 ? 9 : roof, big); c.y -= H.sunk; const W = around(V, c); let worst = 0, what = '';
  for (const q of YAWS) { const a = q * turn / 180 * Math.PI, C = Math.cos(a), Z = Math.sin(a); for (const [x0, y0, z0, l0, name] of H.pts) { const x = x0 * big, y = (y0 + 0.27) * big - 0.27, z = z0 * big, l = big === 1 ? l0 : Math.hypot(x, y, z), X = x * C + z * Z, D = z * C - x * Z, s = first(W, D * Fc - X * Fs, y, -X * Fc - D * Fs); if (s < 1) { const d = l * (1 - s) / WU * 100; if (d > worst) { worst = d; what = `${name} in ${hitName} at ${q}`; } } } }
  return { deep: +worst.toFixed(1), what, roof: +(roof / WU * 100).toFixed(1) };
}
// (he breathes and leans a little: two centimetres to and fro). V: one vehicle, or the same one in more than one version
function worst(V, file, id, fit) { let w = null; for (const v of [].concat(V)) for (const s of [0, -0.03, 0.03]) { const r = deep(v, file, id, fit, s); if (!w || r.deep > w.deep) w = r; } return w; }
const cost = ([l, q, t, b]) => Math.hypot(l, q) * 100 + Math.max(0, Math.hypot(l, q) - 0.1) * 150 + (1 - t) * 9 + (1 - b) * 120, TRIES = []; for (const b of [1, 0.96, 0.92, 0.88, 0.84, 0.8]) for (const t of [1, 0.6, 0.35, 0.15]) for (const l of [0, -0.05, 0.05, -0.1, 0.1, -0.15, 0.15, -0.2, 0.2, 0.25]) for (const q of [0, 0.05, 0.1, 0.15, 0.2]) TRIES.push([l, q, t, b]); TRIES.sort((a, b) => cost(a) - cost(b));
function fitOf(V, file, id, ok = 0.3) { let best = null; for (const T of TRIES) { if (T[1] && file !== 'helicopter.glb' || file === 'helicopter.glb' && Math.abs(T[0]) > 0.1) continue; const r = worst(V, file, id, T); if (!best || r.deep < best.deep) best = { fit: T, ...r }; if (r.deep <= ok) break; } return best; }
module.exports = { worst, fitOf,  vehicle, deep, head, HEADS, G };
if (require.main === module) {
  const ids = process.argv[3] ? process.argv[3].split(',') : G.run('KELO_SKINS.map(s => s.id)');
  for (const f of process.argv[2] ? process.argv[2].split(',') : Object.keys(HEADS)) { const V = DIRS.map(d => vehicle(f, d)); for (const id of ids) { const r = worst(V, f, id), b = process.env.FIT && r.deep > 0.3 ? fitOf(V, f, id) : null; if (!process.env.FIT || b) console.log(f, id, r.deep, r.roof, r.what, b ? `FIT ${b.fit} left ${b.deep} ${b.what}` : ''); } }
}
