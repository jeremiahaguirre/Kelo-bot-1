// Floor 1's fixed ways with the pallet truck, the skates and the tug, swept against what is drawn there (floor1-map.json, made by map.js; 5 cm squares) and
// against the rest of the kit in its place: the least room each has, he included (0.3). node ways1.cjs   Reads the ways out of the game's own code.
const { loadReal } = require('../../../tests/north-real'), M = require('./floor1-map.json');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`)), C = M.C, U = 1.6, cells = [];
M.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { let edge = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ((M.rows[j + b] || '')[i + a] !== '#') edge = true; if (edge) cells.push([-8 + (i + .5) * C, -7.5 + (j + .5) * C]); } });
const B = M.box, tip = q => B[`l-q${q}-tipped`] || B['l-q0-tipped'];
const rect = (p, b) => ({ ...p, b }), dist = (r, x, z) => { const s = Math.sin(r.h), c = Math.cos(r.h), dx = x - r.x, dz = z - r.z, u = dx * c - dz * s, v = dx * s + dz * c, a = Math.max(r.b[0] - u, u - r.b[1], 0), d = Math.max(r.b[2] - v, v - r.b[3], 0); return a || d ? Math.hypot(a, d) : -Math.min(u - r.b[0], r.b[1] - u, v - r.b[2], r.b[3] - v); };
const P = J('({ H: HVY_HOME, W: HVY_WAYS, T: LINE_TRUCK, down: Object.fromEntries(Object.keys(LINE_ROLL).map(k => [k, lineRollPoses(lineTruckWay(k))])), back: lineRollPoses(lineBackWay()) })');
const TB = [B.truckHeel[0], B.truckHeel[1], B.truckHeel[2] - 1.032, B.truckHeel[3] - 1.032];
const park = { l: rect(P.H.l, B['l-q0']), r: rect(P.H.r, B['r-q0']), tug: rect(P.H.tug, B.tug), jack: rect(P.H.jack, M.jack), truck: rect({ x: P.T[0][0], z: P.T[0][1], h: P.T[0][2] * Math.PI / 180 }, TB) };
const pts = r => { const o = [], [x0, x1, z0, z1] = r.b, s = Math.sin(r.h), c = Math.cos(r.h); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 12; j++) if (!(i % 8) || !(j % 12)) { const u = x0 + (x1 - x0) * i / 8, v = z0 + (z1 - z0) * j / 12; o.push([r.x + u * c + v * s, r.z - u * s + v * c]); } return o; };
const he = (x, z) => ({ x, z, h: 0, b: [0, 0, 0, 0], he: true });
let bad = 0;
function sweep(name, shapes, others, inLift = true) {   // shapes: list of [thing, him]
  let best = { d: 9 }, bh = { d: 9 };
  const obs = [...cells, ...others.flatMap(k => pts(park[k]))];
  for (const [t, h] of shapes) { for (const [x, z] of obs) { if (Math.abs(x - t.x) < 3 && Math.abs(z - t.z) < 3) { const d = dist(t, x, z); if (d < best.d) best = { d, x, z, t }; } const e = Math.hypot(x - h.x, z - h.z) - 0.3; if (e < bh.d) bh = { d: e, x, z, t: h }; } }
  const f = q => `${q.d.toFixed(2)} at ${q.x.toFixed(2)},${q.z.toFixed(2)} (it at ${q.t.x.toFixed(2)},${q.t.z.toFixed(2)})`; if (Math.min(best.d, bh.d) < 0.03) bad++;
  console.log(`${Math.min(best.d, bh.d) < 0.03 ? 'BAD ' : 'ok  '}${name}: thing ${f(best)}; he ${f(bh)}`);
}
const fine = (w, step = 0.05) => { const o = []; for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], n = Math.max(1, Math.ceil(Math.max(Math.hypot(b.x - a.x, b.z - a.z) / step, Math.abs(b.h - a.h) / 0.05))); for (let j = 0; j <= n; j++) o.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n, h: a.h + (b.h - a.h) * j / n }); } return o; };
const at = (p, k) => he(p.x + Math.sin(p.h) * k, p.z + Math.cos(p.h) * k), out = p => p.z < -1.9 || p.x < 3.2;   // (on the platform: worked out in line-roll.cjs)
for (const k in P.down) sweep('truck down ' + k, fine(P.down[k]).filter(out).map(p => [rect(p, TB), at(p, -2.354)]), ['l', 'r', 'tug', 'jack']);
sweep('truck back', fine(P.back).filter(out).map(p => [rect(p, TB), at(p, -2.354)]), ['l', 'r', 'tug', 'jack']);
const HT = J('HT'), HV = J('HV'), H = J('HVY');
// towed by its bar at his hip, as hvyTow does it
for (const [n, key] of [['l', 'reflow'], ['r', 'reflow'], ['l', 'pnp'], ['r', 'pnp'], ['l', 'paste'], ['r', 'paste']]) {
  const q = H[key].reach, h = P.H[n], len = (0.575 + q + HV.rod * Math.cos(HV.tip)) * U, sd = HT.hip * U, bk = HT.hipBack * U, box = [...B['l-q0-tipped']]; box[3] = len;
  const g = { x: Math.sin(h.h), z: Math.cos(h.h) }, hip = { x: h.x + g.x * (len + bk) + g.z * sd, z: h.z + g.z * (len + bk) - g.x * sd }, down = run(`JSON.stringify(hvySite(hvyMachine('${key}'), ${n === 'l' ? -1 : 1} * HVY['${key}'].under, 2.9))`), p = JSON.parse(down);
  const wide = n === 'r' ? 0.1 : 0.15, way = [hip, ...P.W.fetch[n].map(([x, z]) => ({ x, z })), { x: 1.8, z: -3.4 }, { x: Math.min(p.x + 1.1, 7), z: -3.5 }], b = { x: h.x, z: h.z }, S = [];
  for (const [a, w] of [[0.55, wide], [0, wide]]) S.push([rect(h, B['l-q0']), he(hip.x + g.x * a + g.z * w, hip.z + g.z * a - g.x * w)]);
  for (let i = 1; i < way.length; i++) { const a = way[i - 1], c = way[i], L = Math.hypot(c.x - a.x, c.z - a.z), to = Math.atan2(c.x - a.x, c.z - a.z), m = Math.ceil(L / 0.03); let from = S.face === undefined ? h.h : S.face;
    for (let j = 0; j <= m; j++) { const x = a.x + (c.x - a.x) * j / m, z = a.z + (c.z - a.z) * j / m; let d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); from += Math.sign(d) * Math.min(Math.abs(d), 0.12); const gx = Math.sin(from), gz = Math.cos(from), G = { x: x - gx * bk - gz * sd, z: z - gz * bk + gx * sd }, dx = G.x - b.x, dz = G.z - b.z, e = Math.hypot(dx, dz); b.x = G.x - dx / e * len; b.z = G.z - dz / e * len; S.push([rect({ x: b.x, z: b.z, h: Math.atan2(dx, dz) }, box), he(x, z)]); } S.face = from; }
  sweep(`fetch ${n} for ${key}`, S.filter(s => s[0].x < 3.2), n === 'l' ? ['r', 'tug', 'jack', 'truck'] : ['tug', 'jack', 'truck']);
}
// pushed home (js/electronicsheavytrip.js hvyPairHome), and the tug's two ways
for (const n of ['l', 'r']) for (const key of ['reflow', 'pnp']) { const q = H[key].reach, w = J(`hvyTurns([{ x: 4.9, z: -4.5, h: 0 }, ...${typeof run('typeof hvyPairHome') === 'string' && run('typeof hvyPairHome') === 'function' ? `hvyPairHome('${n}')` : '[]'}])`), box = [...tip(q)], k = (0.575 + q + HV.rod * Math.cos(HV.tip) + HT.hold) * U; box[3] = k - HT.hold * U; if (w.length > 1) sweep(`home ${n} after ${key}`, fine(w).map(p => [rect(p, box), at(p, k)]), n === 'l' ? ['truck'] : ['l', 'truck']); }
const tug = (n, w, o) => sweep(n, fine(w).map(p => [rect(p, B.tug), at(p, 1.08)]), o);
tug('tug fetched', J('hvyTugWay(HVY_HOME.tug, HVY_WAYS.tug, 0)').filter(p => p.z > -7), ['truck']);
if (P.W.home.in) { const w = J('hvyTugWay({ x: 5.6, z: -2.5, h: 0 }, [...HVY_WAYS.home.tug, ...HVY_WAYS.home.in, [HVY_HOME.tug.x, HVY_HOME.tug.z]], HVY_HOME.tug.h)'); tug('tug home', w, ['l', 'r', 'truck', 'jack']); }
for (const a in park) { let m = 9, w = ''; for (const [x, z] of cells) { const d = dist(park[a], x, z); if (d < m) { m = d; w = 'wall'; } } for (const b in park) if (a !== b) for (const [x, z] of pts(park[b])) { const d = dist(park[a], x, z); if (d < m) { m = d; w = b; } } console.log('stands', a, m.toFixed(2), 'from', w); if (m < 0.03) bad++; }
console.log(bad, 'bad'); process.exit(bad ? 1 : 0);
