// The empty pallet truck's way on floor 2 between its parking place and the freight elevator's platform, everything of the line standing. Same moves
// and boxes as ../fix-factory-line7/line-roll.cjs. Makes LINE_TRUCK and LINE_HOME (js/electronicsroll.js).
//   node truck-way.cjs 2.97 6.954 0          from its place to the platform
//   node truck-way.cjs <x z h> 2.97 6.954 0  from there (drawn out from under a machine) to its place; the first corner is slid along its first way to the exact line
//   node truck-way.cjs                       the boxes
const { loadReal } = require('../../../tests/north-real');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`)), U = 1.6, arg = process.argv.slice(2).map(Number);
const boxes = J(`Object.fromEntries(workshopMachinesOn(2).map(d => { const t = Math.abs(Math.sin(d.at.ry || 0)) > 0.7, w = t ? d.size.d : d.size.w, h = t ? d.size.w : d.size.d; return [d.key, [d.at.x - w / 2, d.at.x + w / 2, d.at.z - h / 2, d.at.z + h / 2]]; }))`);
const { K, L, gap, IN } = J(`({ K: LIFT_SHELF, L: WS_LIFT, gap: WS_LIFT_GAP[2], IN: WS_IN })`), lx = L.x - L.w / 2, rail = K.zPost - 0.07;
const O = [[-9, -3.9, -9, 9], [-9, 9, -9, -IN.z], [-9, 9, IN.z, 9], [IN.x, 9, -9, 9], [lx - 0.2, lx, rail, gap[0]], [lx - 0.2, lx, gap[1], IN.z], [lx - 0.2, IN.x, rail, L.z - L.d / 2],
  ...[-6, -2, 2, 6].map(z => [lx - 0.31, lx - 0.09, z - 0.11, z + 0.11]), [-4.06, -3.84, -6.11, -5.89], [lx - 0.32, lx, 6.14, 6.46], ...Object.values(boxes)];
if (!arg.length) { Object.entries(boxes).forEach(([k, b]) => console.log(k, b.map(v => +v.toFixed(2)).join(' '))); process.exit(); }
const hit = (x, z, a, hw, hd) => { const c = Math.cos(a), q = Math.sin(a), ex = Math.abs(c) * hw + Math.abs(q) * hd, ez = Math.abs(q) * hw + Math.abs(c) * hd;
  return O.some(b => { if (x + ex <= b[0] || x - ex >= b[1] || z + ez <= b[2] || z - ez >= b[3]) return false; const cx = (b[0] + b[1]) / 2 - x, cz = (b[2] + b[3]) / 2 - z, bw = (b[1] - b[0]) / 2, bd = (b[3] - b[2]) / 2;
    return Math.abs(cx * c - cz * q) < hw + Math.abs(c) * bw + Math.abs(q) * bd && Math.abs(cx * q + cz * c) < hd + Math.abs(q) * bw + Math.abs(c) * bd; }); };
const M = 0.03 * U, AX = 0.645 * U, HE = 1.10 * U, TIP = 0.16 * U, G = 0.1, NA = 48, goal = arg.length > 3 ? { x: arg[3], z: arg[4], h: arg[5] * Math.PI / 180 } : { x: 4.87, z: 4.454, h: -Math.PI / 2 }, park = { x: arg[0], z: arg[1], h: arg[2] * Math.PI / 180 }, fw = h => [Math.sin(h), Math.cos(h)];
const back = AX + HE, mid = (TIP - back) / 2, bad = (x, z, h) => { const [a, b] = fw(h); return hit(x + a * mid, z + b * mid, h, 0.27 * U + M, (TIP + back) / 2 + M / 2); };
const id = (i, j, a) => ((i + 200) * 400 + j + 200) * NA + a, cell = p => [Math.round((p.x - goal.x) / G), Math.round((p.z - goal.z) / G), ((Math.round((p.h - goal.h) / (2 * Math.PI) * NA) % NA) + NA) % NA], pose = (i, j, a) => [goal.x + i * G, goal.z + j * G, goal.h + a * 2 * Math.PI / NA];
const D = new Map(), from = new Map(), Q = [[]], push = (c, k, f) => { if (D.has(k) && D.get(k) <= c) return; D.set(k, c); from.set(k, f); (Q[c] = Q[c] || []).push(k); };
const st = cell(park), gk = id(0, 0, 0), memo = new Map(), free = (i, j, a) => { const k = id(i, j, a); if (!memo.has(k)) memo.set(k, !bad(...pose(i, j, a))); return memo.get(k); };
if (!free(...st)) { console.log('parking place taken'); process.exit(); } if (!free(0, 0, 0)) { console.log('platform blocked'); process.exit(); }
push(0, id(...st), null); let found = false;
for (let c = 0; c < Q.length && !found; c++) for (const k of Q[c] || []) { if (D.get(k) !== c) continue; if (k === gk) { found = c; break; }
  const a = k % NA, r = (k - a) / NA, j = r % 400 - 200, i = Math.floor(r / 400) - 200;
  for (const d of [-1, 1]) { const b = (a + d + NA) % NA; if (free(i, j, b)) push(c + 12, id(i, j, b), k); }
  if (a % 6 === 0) { const [x, z] = fw(goal.h + a * 2 * Math.PI / NA), di = Math.round(x), dj = Math.round(z), len = Math.hypot(di, dj); for (const d of [1, -1]) if (free(i + di * d, j + dj * d, a)) push(c + Math.round(len * 10), id(i + di * d, j + dj * d, a), k); } }
if (!found) { console.log('NO WAY'); process.exit(); }
const P = []; for (let k = gk; k !== null; k = from.get(k)) { const a = k % NA, r = (k - a) / NA; P.unshift(pose(Math.floor(r / 400) - 200, r % 400 - 200, a)); }
let h = P[0][2]; P.forEach(p => { p[2] = h + Math.atan2(Math.sin(p[2] - h), Math.cos(p[2] - h)); h = p[2]; });
const R = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1]; if ([0, 1, 2].reduce((n, q) => n + Math.abs(b[q] * 2 - a[q] - c[q]), 0) > 1e-6) R.push(b); } R.push(P[P.length - 1]);
if (arg.length > 3) { const d = arg[1] - R[0][1], b = R.find(p => Math.abs(p[2] - R[0][2]) > 1e-6), k = Math.round(b[2] * 4 / Math.PI) * Math.PI / 4, t = Math.abs(Math.cos(k)) > 0.1 ? d * Math.sin(k) / Math.cos(k) : 0; const i = R.findIndex((p, j) => j && Math.hypot(p[0] - R[0][0], p[1] - R[0][1]) > 1e-6); for (let j = 0; j < i; j++) { R[j][0] += t; R[j][1] += d; } }
console.log(found, JSON.stringify(R.map(p => [+p[0].toFixed(3), +p[1].toFixed(3), +(p[2] * 180 / Math.PI).toFixed(1)])));
