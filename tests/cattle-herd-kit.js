// Shared by tests/cattle-touch.test.js: the herd living by the game's own frames (js/farm2view.js, js/farminside.js, js/cattle.js) in node, and how deep their drawn skin
// stands in the barn's fittings (stalls.glb) and in each other. Metres; the barn's own frame (x across, z along, y over the slab).
//   node tests/cattle-herd-kit.js [barn|pen|pasture] [east|west] [seconds] [seed] : prints it
const fs = require('fs'), path = require('path'), k = require('./cattle-kit'), { loadReal } = require('./north-real');
function glbTris(file) {   // [node, material, xyz of three corners], as they stand
  const b = fs.readFileSync(path.join(k.ROOT, 'assets/models/farm', file)), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), bin = b.slice(28 + n), out = [];
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5122: ['readInt16LE', 2], 5121: ['readUInt8', 1], 5120: ['readInt8', 1] }[a.componentType], c = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], st = v.byteStride || c * T[1], o = (v.byteOffset || 0) + (a.byteOffset || 0), r = new Float64Array(a.count * c); for (let q = 0; q < a.count; q++) for (let e = 0; e < c; e++) r[q * c + e] = bin[T[0]](o + q * st + e * T[1]); return r; };
  const SLAB = 0.156;
  j.nodes.forEach(q => (q.children || []).forEach(c => { const m = j.nodes[c]; if (m.mesh === undefined || /^(stock|tool|door)__/.test(q.name)) return; j.meshes[m.mesh].primitives.forEach(p => { const P = acc(p.attributes.POSITION), I = acc(p.indices); if (j.accessors[p.attributes.POSITION].normalized) for (let i = 0; i < P.length; i++) P[i] = P[i] / 32767 * m.scale[i % 3] + m.translation[i % 3];
    for (let i = 0; i < I.length; i += 3) out.push([q.name, j.materials[p.material].name, ...[0, 1, 2].flatMap(e => [P[I[i + e] * 3], P[I[i + e] * 3 + 1] - SLAB, P[I[i + e] * 3 + 2]])]); }); }));
  return out;
}
// What stands still, as points 3 cm apart in cells of 10 cm; soft things (straw, feed, mats, bristles) and water left out
const SOFT = /straw|feed|mat|brush|water|bristle|liner|alley|litter/;
function still(files = ['stalls.glb', 'barn_in.glb', 'barn.glb']) {
  const cells = new Map(), seen = new Set(), key = (a, b, c) => Math.floor(a * 10) + 512 + (Math.floor(b * 10) + 64) * 1024 + (Math.floor(c * 10) + 512) * 1048576; let n = 0;
  for (const f of files) for (const [node, mat, ...v] of glbTris(f)) {
    if (SOFT.test(mat) || /shade/.test(node + mat)) continue; const lo = Math.min(v[1], v[4], v[7]), hi = Math.max(v[1], v[4], v[7]); if (hi < 0.1 || lo > 1.75) continue; if (Math.min(Math.abs(v[0]), Math.abs(v[3]), Math.abs(v[6])) > 8.95) continue;
    const d = (a, b) => Math.hypot(v[a] - v[b], v[a + 1] - v[b + 1], v[a + 2] - v[b + 2]), N = Math.max(1, Math.min(500, Math.ceil(Math.max(d(0, 3), d(3, 6), d(6, 0)) / 0.03)));
    for (let a = 0; a <= N; a++) for (let c = 0; c <= N - a; c++) { const e = 1 - (a + c) / N, x = v[0] * e + v[3] * a / N + v[6] * c / N, y = v[1] * e + v[4] * a / N + v[7] * c / N, z = v[2] * e + v[5] * a / N + v[8] * c / N; if (y < 0.05 || y > 1.75) continue; const s = Math.round(x * 40) + ',' + Math.round(y * 40) + ',' + Math.round(z * 40); if (seen.has(s)) continue; seen.add(s); const q = key(x, y, z); (cells.get(q) || cells.set(q, []).get(q)).push([x, y, z, node + '/' + mat]); n++; }
  }
  return { cells, n };
}
const U = 1.6, KIDS = ['dairy', 'beef'];
// A body as it is drawn now: skin points, their normals, its box; frame: where the barn's middle is, and which way round
function body(R, s, F) {
  const L = R.glb[s.kind].lods[1], P = k.skin(L, s.rig.M, R.G.calf(s.sc)), N = new Float64Array(P.length), T = L.T, ca = Math.cos(s.h), sa = Math.sin(s.h), b = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9], y0 = (s.y - F.y) / U, ox = (s.x - F.x) / U * F.f, oz = (s.z - F.z) / U * F.f;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] * s.sc, y = P[i + 1] * s.sc, z = P[i + 2] * s.sc; P[i] = ox + F.f * (x * ca + z * sa); P[i + 1] = y0 + y; P[i + 2] = oz + F.f * (-x * sa + z * ca); for (let e = 0; e < 3; e++) { if (P[i + e] < b[e * 2]) b[e * 2] = P[i + e]; if (P[i + e] > b[e * 2 + 1]) b[e * 2 + 1] = P[i + e]; } }
  for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, c = T[t + 1] * 3, d = T[t + 2] * 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const q of [a, c, d]) for (let e = 0; e < 3; e++) N[q + e] += n[e]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  // (corners that lie on one another, a seam of the picture, share their normal)
  return { s, P, N, b, L };
}
// How deep a point is in a body, by the nearest point of her skin, and which part of her that is
function deep(B, x, y, z) { let d = 0.0144, at = -1; const P = B.P; for (let i = 0; i < P.length; i += 3) { const a = P[i] - x; if (a > 0.12 || a < -0.12) continue; const b = P[i + 1] - y, c = P[i + 2] - z, q = a * a + b * b + c * c; if (q < d) { d = q; at = i; } } return at < 0 ? [0, -1] : [-((x - P[at]) * B.N[at] + (y - P[at + 1]) * B.N[at + 1] + (z - P[at + 2]) * B.N[at + 2]), at / 3]; }
// Truly inside her: her skin all round the point (its solid angles added up; the nearest point's normal alone calls a place beside a thin ear inside)
function inside(B, x, y, z) { const P = B.P, T = B.L.T; let w = 0; for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ax = P[a] - x, ay = P[a + 1] - y, az = P[a + 2] - z, bx = P[b] - x, by = P[b + 1] - y, bz = P[b + 2] - z, cx = P[c] - x, cy = P[c + 1] - y, cz = P[c + 2] - z, A = Math.hypot(ax, ay, az), D = Math.hypot(bx, by, bz), C = Math.hypot(cx, cy, cz); w += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), A * D * C + (ax * bx + ay * by + az * bz) * C + (bx * cx + by * cy + bz * cz) * A + (cx * ax + cy * ay + cz * az) * D); } return Math.abs(w) > Math.PI; }
const hit = (a, b) => !(a[0] > b[1] || a[1] < b[0] || a[2] > b[3] || a[3] < b[2] || a[4] > b[5] || a[5] < b[4]);
function begin({ site = 'east', seed = 1, dairy = 5, beef = 5, calves = 2, night = false, hour = 11, out = false, grazing = true } = {}) {
  const { ctx, run } = loadReal(), glb = {}; for (const q of KIDS) glb[q] = k.readGlb(q); ctx.__rig = Object.fromEntries(KIDS.map(q => [q, glb[q].rig]));
  ctx.__o = { site, seed, dairy, beef, calves, night, hour, out, grazing };
  run(`(() => { const O = __o; state.farm = farmDefaultState(); const F = farmState(), X = farm2State(), c = FARM_SITE_CANDIDATES.find(q => q.id === O.site); F.site = { ...c, y: 1 }; F.startedAt = 1; let s = O.seed * 7919 + 1; const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; Math = M;
    __t = 1e12; Date.now = () => __t; getAnalyticalGroundHeight = () => 1; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: O.hour, isNight: O.night }; }; farm2GrazingSeason = () => O.grazing; isRaining = () => false;
    for (const k in FARM_BUILDINGS) F.buildings[k] = { stage: 'done', prog: 1 }; X.laidOut = true; X.startedAt = 1; X.pasture.fenced = 1; X.herdOut = O.out; X.herd = []; X.flock = { ...(X.flock || {}), n: 0, dead: 0 };
    const add = (kind, o) => { const a = farm2NewAnimal(kind); Object.assign(a, o); X.herd.push(a); return a; }; for (let i = 0; i < Math.max(O.dairy, O.beef); i++) { if (i < O.dairy) add('dairy', { calved: Math.floor(farmDayNow()) - 40 }); if (i < O.beef) add('beef', {}); } for (let i = 0; i < O.calves; i++) { const d = X.herd[i]; add(d.kind, { calf: true, kg: i ? 110 : 45, dam: d.id }); }
    farmGroup = new THREE.Group(); farm2Group = farm2Group || new THREE.Group(); scene.add(farmGroup); farmGroup.userData.near = true; camera = new THREE.PerspectiveCamera(); const r = farmBuildingRect('barn'); camera.position.set(r.x, 4, r.z); state.botPos = { x: r.x + 400, z: r.z }; state.targetPos = { ...state.botPos };
    const door = () => ({ position: new THREE.Vector3(), userData: {} }); farmBuildingMeshes.barn = new THREE.Group(); farmBuildingMeshes.barn.position.set(r.x, 1, r.z); farmBuildingMeshes.barn.userData = { glb: true, doors: {} }; farmBuildingMeshes.stalls = new THREE.Group(); farmBuildingMeshes.stalls.userData = { glb: true, doors: {} };
    farmInHides = () => false; farm2DetailM = () => 1e6; graphicsLevel = 'high'; cattle.asked = true; cattleLoad = () => {}; for (const k in __rig) { cattle.rigs[k] = cattleRig(k, __rig[k]); cattle.tab[k] = cattleTable(cattle.rigs[k]); const at = { cwRow: { array: new Float32Array(256), setXYZW() {} }, cwLook: { setXYZW() {} } }; cattle.mesh[k] = [0, 1, 2].map(() => ({ setMatrixAt() {}, geometry: { attributes: at }, parent: farm2Group })); }
    cattle.data = new Float32Array(CATTLE.rows * CATTLE.bones * 12); cattle.ready = true; { const b = cattleBegin; cattleBegin = () => { const q = b(); cattle.view.intersectsSphere = () => true; return q; }; } cattleEnd = () => {}; farm2Ensure3D = () => true; cattle.lazy = false; farm2EnsureAnimalMeshes(); farm2V.sprites.clear(); farm2Place3D(); __now = 1000; })()`);
  const G = { calf: ctx.__calf = run('cattleCalfness') }, F = JSON.parse(run(`JSON.stringify({ ...farmBuildingRect('barn'), f: farmInFlip('barn'), y: farmBuildingMeshes.barn.position.y + 0.25 })`));
  const R = { ctx, run, G, glb, F, big: () => run('farm2V.big'), set: o => { Object.assign(ctx.__o, o); run('farm2Place3D()'); } };
  R.step = (secs, hz = 30) => run(`(() => { for (let i = 0; i < ${Math.round(secs * hz)}; i++) { __t += ${1000 / hz}; __now += ${1000 / hz} + 0.01; farm2V.lastAnim = __now - ${1000 / hz}; farm2AnimalsFrame(__now); } })()`);
  R.note = {}; R.sim = 0; R.bones = Object.keys(run('CB')); const part = (B, i) => R.bones[k.main(B.L, i)];
  const put = (kind, d, B, extra) => { const q = R.note[kind] = R.note[kind] || { n: 0, worst: 0, at: '' }; q.n++; if (d > q.worst) { q.worst = d; const s = B.s; q.at = `${s.id} ${s.kind}${s.sc < 0.8 ? ' calf' : ''} ${R.sim.toFixed(1)} s ${s.area} ${s.drinking ? 'drinks' : s.feeding ? 'feeding ' + s.mode : s.mode}${s.path.length > s.pi && s.path[s.pi].back ? ' back' : ''} lie ${s.lie.toFixed(2)} g ${s.g.toFixed(2)} at ${((s.x - F.x) / U * F.f).toFixed(2)},${((s.z - F.z) / U * F.f).toFixed(2)} | ${extra}`; } };
  // every body against the fittings and against every other
  R.look = (S, over = 0.02) => { const A = R.big().filter(s => s.rig && s.rig.M && !s.dead).map(s => body(R, s, F)); let worst = 0;
    for (const B of A) {
      const b = B.b; if (S && Math.abs(b[0]) < 9.5 && Math.abs(b[4]) < 16) for (let i = Math.floor(b[0] * 10); i <= Math.floor(b[1] * 10); i++) for (let j = Math.max(0, Math.floor(b[2] * 10)); j <= Math.floor(b[3] * 10); j++) for (let l = Math.floor(b[4] * 10); l <= Math.floor(b[5] * 10); l++) for (const q of S.cells.get(i + 512 + (j + 64) * 1024 + (l + 512) * 1048576) || []) { const [d, at] = deep(B, q[0], q[1], q[2]); if (d > over && inside(B, ...q)) { worst = Math.max(worst, d); put(part(B, at).replace(/^([FH])[LR]/, '$1') + ' in ' + q[3], d, B, 'point ' + q.slice(0, 3).map(v => v.toFixed(2))); } }
      for (const C of A) if (C !== B && hit(B.b, C.b)) { let w = 0, a = 0, c = 0; for (let i = 0; i < C.P.length; i += 3) { const x = C.P[i], y = C.P[i + 1], z = C.P[i + 2]; if (x < b[0] || x > b[1] || y < b[2] || y > b[3] || z < b[4] || z > b[5]) continue; const [d, at] = deep(B, x, y, z); if (d > Math.max(w, over) && inside(B, x, y, z)) { w = d; a = at; c = i / 3; } } if (w > over) { worst = Math.max(worst, w); put((Math.abs(b[0]) < 9 && Math.abs(b[4]) < 15 ? 'cow in cow, barn' : 'cow in cow, outside'), w, B, `${C.s.id} ${C.s.kind} ${C.s.mode} ${C.s.sc.toFixed(2)}: her ${part(C, c)} in this one's ${part(B, a)}`); } }
    } return worst; };
  R.live = (secs, S, every = 0.5) => { for (const end = R.sim + secs; R.sim < end;) { R.step(every); R.sim += every; R.big().forEach(s => { const m = s.drinking ? 'drink' : s.feeding && s.mode !== 'walk' ? 'feed' : s.lie > 0.98 ? 'lie' : s.mode; R.did[s.area + ' ' + m] = (R.did[s.area + ' ' + m] || 0) + every; }); R.look(S); } }; R.did = {};
  // (often at the feed and the water, so every one is seen at each: the dice of what she does next)
  R.busy = () => run(`(() => { const f = farmBarnNext, d = cattleDrink; farmBarnNext = (s, n) => { const r = Math.random; if (s.feeding || !s.stall || s.stall.pen) return f(s, n); const a = r(); if (a < 0.45) { Math.random = () => 0.01; try { return f(s, n); } finally { Math.random = r; } } const q = f(s, n); s.t = Math.min(s.t, 12); return q; }; cattleDrink = (s, n) => { const r = Math.random; if (s.thirst || r() < 0.6) return d(s, n); Math.random = () => 0.01; let q; try { q = d(s, n); } finally { Math.random = r; } return q; }; })()`);
  // home: all of them where they are sent, or how many are not after most seconds
  R.home = (area, S, most = 600) => { const t = R.sim, left = () => R.big().filter(s => s.area !== area || s.path.length > s.pi); while (left().length && R.sim - t < most) R.live(1, S, 0.5); R.left = left().map(s => `${s.id} ${s.kind} ${s.area} ${s.mode} ${((s.x - F.x) / U * F.f).toFixed(1)},${((s.z - F.z) / U * F.f).toFixed(1)} way ${s.path.length - s.pi} by ${s.by ? s.by.id : ''} hold ${s.holdFor ? s.holdFor.id : ''}`); return R.sim - t; };
  R.passed = () => R.big().reduce((n, s) => n + (s.passed || 0), 0);
  R.table = () => Object.entries(R.note).sort((a, b) => b[1].worst - a[1].worst).map(([n, q]) => `${(q.worst * 100).toFixed(1)} cm ${n} (${q.n}) | ${q.at}`);
  return R;
}
module.exports = { begin, still, body, deep, inside, glbTris };
if (require.main === module) {
  const [,, phase = 'barn', site = 'east', secs = '300', seed = '1'] = process.argv, t = performance.now(), S = phase === 'barn' ? still() : null, R = begin({ site, seed: +seed, night: phase === 'barn', out: phase === 'pasture' });
  if (phase === 'moves') { const S = still(); R.live(20, S); R.set({ night: true }); console.log('in', R.home('barn', S), R.left); R.busy(); R.live(+secs, S); R.set({ night: false }); console.log('out', R.home('pen', S), R.left); }
  else if (phase === 'barn') { R.busy(); R.live(+secs / 2, S); R.set({ night: false, grazing: false }); R.live(+secs / 2, S); } else { R.live(+secs / 2, null); R.set({ night: phase === 'pasture' }); R.live(+secs / 2, null); }
  console.log(phase, site, 'seed', seed, secs, 's in', Math.round((performance.now() - t) / 1000), 's;', JSON.stringify(R.did), 'knots', R.passed()); console.log(R.table().slice(0, +process.env.TOP || 30).join('\n'));
}
