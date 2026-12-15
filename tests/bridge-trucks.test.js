'use strict';
// Trucks of every size on the rail bridge and under it (Jeremiah, 2026-12-15: "Make sure trucks of all sizes fit
// on the bridge and underneath it"). Real sizes, measured on the game's own models in the browser (box over every
// drawn mesh, mirrors included; 2026-12-15, the low-loader on fix/std-vehicles2):
//   low-loader + dozer: 16.1 m over all, the tractor 3.22 m wide over its mirrors (4.9 m wheelbase, kingpin 3.6 m
//     behind the steer axle),
//     trailer 9.05 m kingpin to axles carrying the KD5 dozer (3.10 m over its blade); deck 0.85 m + dozer 2.94 m
//   dump truck (KT12): 8.0 m long, 3.14 m wide, 3.24 m tall, wheelbase 4.95 m (steer 2.95, tandem -1.32/-2.68)
//   mixer truck: 9.55 m long, 3.48 m wide, 3.79 m tall, wheelbase 5.35 m (steer 3.0, tandem -1.75/-2.95)
//   motor grader: 4.02 m wide over its moldboard, 3.49 m tall; excavator 3.98 m tall at its work pose
// Checks: (1) the widest of them between the deck's parapets (6.5 m) with a real margin; (2) each rig's swept
// path through every bend of the way from Yard Street over the bridge to the helipad and back (the front on the
// best of a few lines a driver would take: on the centre line or up to 1.1 m to the outside) stays on the road
// 0.5 m or more from its edges; (3) 5.0 m or more under every span a road passes under, and 0.5 m or more over
// the tallest load. The swept path is the standard off-tracking model: the rear axle and the trailer's axles
// follow the steered front as tractrices.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

const U = 1.6;
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const LA = on => `state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: ${on} }); railBridgeRampCache = null; railBridgeBot = null;`;

// metres along the rig from the steer axle (+ forward); w: over mirrors or the load
const RIGS = {
  'low-loader with a dozer': { wb: 4.9, front: 0.91, rear: 0.9, w: 3.22, kp: 3.6, trailer: { len: 9.05, front: 0.6, rear: 2.56, w: 3.10 } },
  'dump truck': { wb: 4.95, front: 1.27, rear: 1.8, w: 3.14 },
  'mixer truck': { wb: 5.35, front: 1.75, rear: 2.45, w: 3.48 }
};
const WIDEST = { 'motor grader (moldboard)': 4.02, 'mixer truck (mirrors)': 3.48, 'low-loader (mirrors)': 3.22, 'dump truck (mirrors)': 3.14, 'dozer blade on the low-loader': 3.10 };
const TALLEST = { 'excavator at its work pose on the low-loader': 0.85 + 3.98, 'dozer on the low-loader': 0.85 + 2.94, 'mixer truck': 3.79, 'low-loader cab': 3.79, 'motor grader': 3.49, 'dump truck': 3.24 };

const segDist = (pts, x, z) => { let b = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b; };
const margin = (roads, x, z) => { let m = -Infinity; for (const r of roads) m = Math.max(m, r.w / 2 - segDist(r.pts, x, z)); return m / U; };
const dense = (pts, step) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
  for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } return out; };
const outline = (c, u, front, rear, hw) => { const n = [-u[1], u[0]], out = [];
  for (let a = -rear; a <= front + 1e-9; a += (front + rear) / 10) for (const s of [-1, 1]) out.push([c[0] + u[0] * a + n[0] * s * hw, c[1] + u[1] * a + n[1] * s * hw]);
  return out; };
// the worst margin (m) of a rig driven along `path` (units) with its front `off` metres left of it inside `inside`
function sweep(path, roads, R, off, inside) {
  const step = 0.25, p0 = dense(path, step);
  const p = p0.map((q, i) => { const a = p0[Math.max(0, i - 1)], b = p0[Math.min(p0.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = inside(q) ? off * U : 0;
    return [q[0] - dz / l * o, q[1] + dx / l * o]; });
  const u0 = (() => { const dx = p[1][0] - p[0][0], dz = p[1][1] - p[0][1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
  let rear = [p[0][0] - u0[0] * R.wb * U, p[0][1] - u0[1] * R.wb * U], tr = null, worst = { m: Infinity };
  if (R.trailer) tr = [p[0][0] - u0[0] * (R.kp + R.trailer.len) * U, p[0][1] - u0[1] * (R.kp + R.trailer.len) * U];
  const settle = ((R.trailer ? R.kp + R.trailer.len + R.trailer.rear : R.wb + R.rear) + 3) * U;
  p.forEach((f, i) => {
    const d = [f[0] - rear[0], f[1] - rear[1]], l = Math.hypot(d[0], d[1]), u = [d[0] / l, d[1] / l];
    rear = [f[0] - u[0] * R.wb * U, f[1] - u[1] * R.wb * U];
    const pts = outline(f, u, R.front * U, (R.wb + R.rear) * U, R.w / 2 * U);
    if (R.trailer) {
      const k = [f[0] - u[0] * R.kp * U, f[1] - u[1] * R.kp * U], e = [k[0] - tr[0], k[1] - tr[1]], le = Math.hypot(e[0], e[1]), u2 = [e[0] / le, e[1] / le];
      tr = [k[0] - u2[0] * R.trailer.len * U, k[1] - u2[1] * R.trailer.len * U];
      pts.push(...outline(tr, u2, (R.trailer.len + R.trailer.front) * U, R.trailer.rear * U, R.trailer.w / 2 * U));
    }
    if (i * step < settle) return;
    pts.forEach(([x, z]) => { if (!inside([x, z])) return; const m = margin(roads, x, z); if (m < worst.m) worst = { m, x, z }; });
  });
  return worst;
}

// the way from Yard Street over the bridge to the helipad (units), the roads he drives on, and its bends
const W = J(`${LA(true)} const by = id => KELO_ROADS.find(r => r.id === id);
  const ids = ['yard_street', 'yard_street_pad', 'bridge_lane_join', 'bridge_lane', 'bridge_lane_bend', 'rail_bridge', 'rail_bridge_east', 'helipad_link', 'helipad_link_bend'];
  const roads = ids.map(by).filter(Boolean).filter(keloRoadActive).map(r => ({ id: r.id, w: r.w, pts: r.pts }));
  const route = [[90, -106], ...by('bridge_lane').pts, ...by('rail_bridge').pts.slice(1), ...by('rail_bridge_east').pts.slice(1), ...by('helipad_link').pts.slice(1)];
  return { roads, route, foot: by('rail_bridge_east').pts.slice(-1)[0], B: SITE.railBridge };`);
run(LA(false));
const BENDS = {
  'Bridge Lane\'s west bend (the foot of the west ramp)': q => q[0] < -20,
  'Bridge Lane at Yard Street': q => q[0] >= -20 && q[0] < 120,
  'the east ramp\'s bend (between the parapets)': q => q[0] >= 150 && q[1] > -140 && q[0] < W.foot[0] - 30,
  'the Helipad link\'s bend to the helipad': q => q[0] >= 150 && !(q[1] > -140 && q[0] < W.foot[0] - 30)
};

test('on the deck: the widest machine between the parapets (6.5 m) with 1 m or more to spare', () => {
  assert.ok(Math.abs(W.B.roadW / U - 6.5) < 1e-9);
  Object.entries(WIDEST).forEach(([what, w]) => assert.ok(W.B.roadW / U - w >= 1.0, `${what}: ${w} m on a ${W.B.roadW / U} m deck`));
});

Object.entries(RIGS).forEach(([name, R]) => {
  test(`${name}: through every bend from Yard Street over the bridge to the helipad and back, 0.5 m or more inside the road`, () => {
    [['to the helipad', W.route, 1], ['back', W.route.slice().reverse(), -1]].forEach(([way, path, side]) => {
      Object.entries(BENDS).forEach(([bend, inside]) => {
        // a driver's line: the centre line, or 0.5 to 1.1 m toward the outside of the bend (the best of them)
        let best = { m: -Infinity };
        [0, 0.5, 0.8, 1.1].forEach(o => { const w = sweep(path, W.roads, R, side * o, inside); if (w.m > best.m) best = { ...w, o }; });
        assert.ok(best.m >= 0.5, `${way}, ${bend}: ${best.m.toFixed(2)} m from the road's edge at ${best.x.toFixed(1)}, ${best.z.toFixed(1)}`);
      });
    });
  });
});

test('under the bridge: 5.0 m or more under each span a road passes under, and 0.5 m or more over the tallest load', () => {
  const tallest = Math.max(...Object.values(TALLEST));
  const spans = J(`${LA(true)} const B = SITE.railBridge, hw = B.w / 2;
    return (B.spans || []).map(S => { const P = KELO_ROADS.find(r => r.id === S.road); let head = Infinity;
      for (let i = 1; i < P.pts.length; i++) { const [ax, az] = P.pts[i - 1], [bx, bz] = P.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l * 2);
        for (let k = 0; k <= n; k++) for (let o = -P.w / 2; o <= P.w / 2 + 1e-9; o += P.w / 8) { const t = k / n, x = ax + (bx - ax) * t - (bz - az) / l * o, z = az + (bz - az) * t + (bx - ax) / l * o;
          if (Math.abs(z - B.z) <= hw && x > S.o0 && x < S.o1) head = Math.min(head, railBridgeRawSurfaceAt(x, z) - B.deckDepth - getAnalyticalGroundHeight(x, z)); } }
      return { id: S.id, head: head / SITE.unitsPerMetre, declared: S.clearanceM }; });`);
  run(LA(false));
  assert.ok(spans.length >= 1);
  spans.forEach(s => {
    assert.ok(s.declared >= 5.0, `${s.id}: declared ${s.declared} m`);
    assert.ok(s.head >= 5.0 && s.head - tallest >= 0.5, `${s.id}: ${s.head.toFixed(2)} m under it for a ${tallest.toFixed(2)} m load`);
  });
  // no road passes under the main deck (only the railway, 6.2 m over the rail: tests/rail-bridge.test.js)
  const under = J(`${LA(true)} const B = SITE.railBridge, out = []; KELO_ROADS.filter(r => keloRoadActive(r) && !r.elevated).forEach(r => {
    for (let x = B.deck.x0; x <= B.deck.x1; x += 1) for (let z = B.z - B.w / 2; z <= B.z + B.w / 2; z += 1) if (roadCentreDistance(r, x, z) < r.w / 2) out.push(r.id); });
    return [...new Set(out)];`);
  run(LA(false));
  assert.deepStrictEqual(under, []);
});
