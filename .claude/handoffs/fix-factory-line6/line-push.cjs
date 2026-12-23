// for every leg of LINE_WAYS: how much of it the tug with him behind it (and he alone) has room for, on each face of the machine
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
const M = 0.02 * U, set = { tug: { w: 0.493 * U / 2 + M, l: 1.41 * U }, he: { w: 0.27 * U, l: 0.55 * U } };

const FA = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }, out = {};
order.forEach((key, n) => {
  const s = J(`smtSize('${key}')`), way = J(`lineWay('${key}')`), O = [...fixed, ...[...always, ...order.slice(0, n)].map(k => boxes[k])], P = [];
  for (let i = 1; i < way.length; i++) { const p = way[i - 1], q = way[i], N = Math.max(2, Math.ceil(Math.max(Math.hypot(q.x - p.x, q.z - p.z) / 0.08, Math.abs(q.ry - p.ry) / 0.035)));
    for (let k = i > 1 ? 1 : 0; k <= N; k++) { const t = k / N; P.push({ leg: i, t, x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, a: p.ry + (q.ry - p.ry) * t }); } }
  const opts = []; for (const who of ['tug', 'he']) for (const f in FA) { const ac = ((f === 'front' || f === 'back' ? s.w : s.d) / 2 - 0.2 * U); for (const off of [0, -ac / 2, ac / 2, -ac, ac]) opts.push({ who, f, off: +off.toFixed(2) }); }
  const spot = (o, p, back) => { const a = p.a + FA[o.f], half = (o.f === 'front' || o.f === 'back' ? s.d : s.w) / 2, d = half + back; return { x: p.x + Math.sin(a) * d + Math.cos(a) * o.off, z: p.z + Math.cos(a) * d - Math.sin(a) * o.off, a }; };
  const clear = (o, p) => { const R = set[o.who], q = spot(o, p, R.l / 2 + 0.01); return !hit(O, q.x, q.z, q.a, R.w, R.l / 2); };
  // where he stands with it, and whether he gets there round the machine (0.24 m half width, 8 cm grid)
  const stand = (o, p) => spot(o, p, o.who === 'tug' ? 1.2 * U : 0.3 * U);
  const reach = p => { const mb = (x, z) => { const c = Math.cos(p.a), q = Math.sin(p.a), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * q, lz = dx * q + dz * c; return Math.abs(lx) < s.w / 2 + 0.38 && Math.abs(lz) < s.d / 2 + 0.38; };
    const g = 0.128, id = (x, z) => Math.round(x / g) + ',' + Math.round(z / g), comp = new Map(); let c = 0;
    for (let X = -31; X <= 62; X++) for (let Z = -58; Z <= 58; Z++) { const k0 = X + ',' + Z; if (comp.has(k0)) continue; const free = (a, b) => !hit(O, a * g, b * g, 0, 0.38, 0.38) && !mb(a * g, b * g); if (!free(X, Z)) { comp.set(k0, -1); continue; }
      c++; const q = [[X, Z]]; comp.set(k0, c); while (q.length) { const [a, b] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + i, B = b + j, k = A + ',' + B; if (A < -31 || A > 62 || B < -58 || B > 58 || comp.has(k)) continue; if (free(A, B)) { comp.set(k, c); q.push([A, B]); } else comp.set(k, -1); } } }
    return v => { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const r = comp.get(Math.round(v.x / g + i * 1) + ',' + Math.round(v.z / g + j)); if (r > 0) return r; } return -1; }; };
  const far = opts.map(o => { const f = new Array(P.length); let r = -1; for (let i = P.length - 1; i >= 0; i--) { if (clear(o, P[i])) { if (r < 0) r = i; f[i] = r; } else { r = -1; f[i] = -1; } } return f; });
  // fewest changes, by hand counting as one and a bit
  const best = new Array(P.length).fill(null), cache = new Map(), R = i => { if (!cache.has(i)) cache.set(i, reach(P[i])); return cache.get(i); };
  const Q = [{ c: 0, i: 0, seq: [], last: null }], seen = new Map(); let win = null;
  while (Q.length) { Q.sort((a, b) => a.c - b.c); const e = Q.shift(); if (e.i >= P.length - 1) { win = e; break; } const k = e.i + '|' + (e.last ? opts.indexOf(e.last) : ''); if (seen.has(k)) continue; seen.set(k, 1); const comp = R(e.i);
    opts.forEach((o, j) => { const f = far[j][e.i]; if (f <= e.i) return; if (e.last && comp(stand(e.last, P[e.i])) !== comp(stand(o, P[e.i]))) return; if (comp(stand(o, P[e.i])) < 0) return;
      let len = 0; for (let m = e.i + 1; m <= f; m++) len += Math.hypot(P[m].x - P[m - 1].x, P[m].z - P[m - 1].z) / U;
      for (const to of new Set([f, Math.floor((e.i + f) / 2)])) if (to > e.i) Q.push({ c: e.c + 1 + (o.who === 'he' ? 0.4 + len * (key === 'pnp' || key === 'reflow' || key === 'paste' ? 3 : 0.3) : 0), i: to, last: o, seq: [...e.seq, { ...o, to: +(P[to].leg - 1 + P[to].t).toFixed(3) }] }); }); if (Q.length > 4000) Q.length = 4000; }
  out[key] = win ? win.seq : null; console.log(key, win ? win.c.toFixed(1) : 'NO WAY', JSON.stringify(out[key]));
});
