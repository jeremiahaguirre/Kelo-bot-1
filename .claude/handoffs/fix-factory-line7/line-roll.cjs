// The pallet truck's way with each of the three small machines, from the lift's platform (crosswise, forks toward the gate) to its place: it only rolls
// along its forks or turns about its rollers. Makes LINE_ROLL (js/electronicsroll.js) anew.  node .claude/handoffs/fix-factory-line7/line-roll.cjs
const { loadReal } = require('../../../tests/north-real');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`)), U = 1.6;
const boxes = J(`Object.fromEntries(workshopMachinesOn(2).map(d => { const t = Math.abs(Math.sin(d.at.ry || 0)) > 0.7, w = t ? d.size.d : d.size.w, h = t ? d.size.w : d.size.d; return [d.key, [d.at.x - w / 2, d.at.x + w / 2, d.at.z - h / 2, d.at.z + h / 2]]; }))`);
const { order, K, L, gap, IN } = J(`({ order: LINE_ORDER, K: LIFT_SHELF, L: WS_LIFT, gap: WS_LIFT_GAP[2], IN: WS_IN })`), lx = L.x - L.w / 2, rail = K.zPost - 0.07;
const fixed = [[-9, -3.9, -9, 9], [-9, 9, -9, -IN.z], [-9, 9, IN.z, 9], [IN.x, 9, -9, 9], [lx - 0.2, lx, rail, gap[0]], [lx - 0.2, lx, gap[1], IN.z], [lx - 0.2, IN.x, rail, L.z - L.d / 2],
  ...[-6, -2, 2, 6].map(z => [lx - 0.31, lx - 0.09, z - 0.11, z + 0.11]), [-4.06, -3.84, -6.11, -5.89], [lx - 0.32, lx, 6.14, 6.46]];
const always = Object.keys(boxes).filter(k => !order.includes(k));
const hit = (O, x, z, a, hw, hd) => { const c = Math.cos(a), q = Math.sin(a), ex = Math.abs(c) * hw + Math.abs(q) * hd, ez = Math.abs(q) * hw + Math.abs(c) * hd;
  return O.some(b => { if (x + ex <= b[0] || x - ex >= b[1] || z + ez <= b[2] || z - ez >= b[3]) return false; const cx = (b[0] + b[1]) / 2 - x, cz = (b[2] + b[3]) / 2 - z, bw = (b[1] - b[0]) / 2, bd = (b[3] - b[2]) / 2;
    return Math.abs(cx * c - cz * q) < hw + Math.abs(c) * bw + Math.abs(q) * bd && Math.abs(cx * q + cz * c) < hd + Math.abs(q) * bw + Math.abs(c) * bd; }); };

const M = 0.03 * U, AX = 0.645 * U, HE = 1.10 * U, G = 0.1, NA = 48, GAP = 0.02 * U;   // (AX: the rollers ahead of the forks' heel; HE: he, behind it)
// x, z: the rollers; h: the way he looks (0: toward +z). The machine's front is toward him.
const out = {};
for (const key of ['aoi', 'pcbmill', 'laser']) {
  const s = J(`smtSize('${key}')`), at = J(`smtAt('${key}')`), n = order.indexOf(key), O = [...fixed, ...[...always, ...order.slice(0, n)].map(k => boxes[k])];
  const fw = h => [Math.sin(h), Math.cos(h)], mid = s.d / 2 + GAP - AX;      // the machine's middle, ahead of the rollers
  const bad = (x, z, h, m = M) => { const [a, b] = fw(h); return hit(O, x + a * mid, z + b * mid, h, s.w / 2 + m, s.d / 2 + m) || hit(O, x - a * (AX + HE / 2), z - b * (AX + HE / 2), h, 0.27 * U + m, HE / 2); };
  // his end of it at the lift: machine toward the gate (-x); in its place he stands at its front, looking the other way from it
  const hG = at.ry + Math.PI, goal = { x: at.x - fw(hG)[0] * mid, z: at.z - fw(hG)[1] * mid, h: hG }, hS = -Math.PI / 2, start = { x: 4.6, z: L.z + 1.8, h: hS };
  const id = (i, j, a) => ((i + 200) * 400 + j + 200) * NA + a, cell = p => [Math.round((p.x - goal.x) / G), Math.round((p.z - goal.z) / G), ((Math.round((p.h - goal.h) / (2 * Math.PI) * NA) % NA) + NA) % NA];
  const pose = (i, j, a) => [goal.x + i * G, goal.z + j * G, goal.h + a * 2 * Math.PI / NA];
  // Dijkstra from the start; straight on along its heading (only where that runs on the grid: every 45 degrees), or a turn on the spot
  const D = new Map(), from = new Map(), Q = [[]]; const push = (c, k, f) => { if (D.has(k) && D.get(k) <= c) return; D.set(k, c); from.set(k, f); (Q[c] = Q[c] || []).push(k); };
  const st = cell(start), sk = id(...st); push(0, sk, null); const gk = id(0, 0, 0); let found = false;
  const memo = new Map(), free = (i, j, a) => { const k = id(i, j, a); if (!memo.has(k)) memo.set(k, !bad(...pose(i, j, a), i === 0 && j === 0 || Math.hypot(i, j) < 6 ? 0.01 : M)); return memo.get(k); };
  if (!free(...st)) console.log(key, 'start blocked', st);
  if (!free(0, 0, 0)) console.log(key, 'goal blocked');
  for (let c = 0; c < Q.length && !found; c++) for (const k of Q[c] || []) { if (D.get(k) !== c) continue; if (k === gk) { found = true; break; }
    const a = k % NA, r = (k - a) / NA, j = r % 400 - 200, i = Math.floor(r / 400) - 200;
    for (const d of [-1, 1]) { const b = (a + d + NA) % NA; if (free(i, j, b)) push(c + 12, id(i, j, b), k); }
    if (a % 6 === 0) { const [x, z] = fw(goal.h + a * 2 * Math.PI / NA), di = Math.round(x), dj = Math.round(z), len = Math.hypot(di, dj); for (const d of [1, -1]) if (free(i + di * d, j + dj * d, a)) push(c + Math.round(len * (d > 0 ? 10 : 15)), id(i + di * d, j + dj * d, a), k); } }
  if (!found) { console.log(key, 'NO WAY'); continue; }
  const P = []; for (let k = gk; k !== null; k = from.get(k)) { const a = k % NA, r = (k - a) / NA; P.unshift(pose(Math.floor(r / 400) - 200, r % 400 - 200, a)); }
  let h = P[0][2]; P.forEach(p => { p[2] = h + Math.atan2(Math.sin(p[2] - h), Math.cos(p[2] - h)); h = p[2]; });
  const W = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1]; if (Math.abs((b[0] - a[0]) - (c[0] - b[0])) + Math.abs((b[1] - a[1]) - (c[1] - b[1])) + Math.abs((b[2] - a[2]) - (c[2] - b[2])) > 1e-6) W.push(b); } W.push(P[P.length - 1]);
  out[key] = W.map(p => [+p[0].toFixed(3), +p[1].toFixed(3), +(p[2] * 180 / Math.PI).toFixed(1)]); console.log(key + ': ' + JSON.stringify(out[key]) + ',');
}
