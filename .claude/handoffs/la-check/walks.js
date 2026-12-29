// 1e: ten walks with ten goals from three starts: his own way each time; on the road only over the crossings; no picture needed
await enter(false); await wait(1500); const W = laWorld, M = W.walkMap || laWalkMapBuild(W), R = LA_ROAD_HALF; await until(() => solid.pass >= W.solidFrom + 2, 120);
const onRoad = p => (W.streets.hs.some(s => p.x > s.a && p.x < s.b && Math.abs(p.z - s.z) < R - 0.1) || W.streets.vs.some(s => p.z > s.a && p.z < s.b && Math.abs(p.x - s.x) < R - 0.1)), cross = p => laWalkKind(W, p.x, p.z) === 2;
const lines = {}; let off = []; const trace = pts => { let bad = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5) || 1; for (let k = 0; k <= n; k++) { const q = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }; if (onRoad(q) && !cross(q) && (b.y || 0) < 1) bad += 0.5; } } return bad; };
const starts = ['station', 'bank', 'studioGate'], goals = ['bank', 'cafe', 'park', 'motors', 'pierObs', 'foodStalls', 'sunsetThreads', 'starLane', 'penthouse', 'beach'];
for (let i = 0; i < goals.length; i++) { const from = goals[i] === 'bank' ? 'station' : starts[i % 3], a = W.places[from].door, path = laNavPath(W, W.places[from].node, W.places[goals[i]].node), runs = [];
  for (let k = 0; k < 4; k++) runs.push(await laWalkWayAsync(W, a, path)); const len = r => r.reduce((s, q, j) => s + (j ? Math.hypot(q.x - r[j - 1].x, q.z - r[j - 1].z) : 0), 0);
  const at = (r, f) => { let d = len(r) * f; for (let j = 1; j < r.length; j++) { const l = Math.hypot(r[j].x - r[j - 1].x, r[j].z - r[j - 1].z); if (d <= l) { const t = d / (l || 1); return { x: r[j - 1].x + (r[j].x - r[j - 1].x) * t, z: r[j - 1].z + (r[j].z - r[j - 1].z) * t }; } d -= l; } return r[r.length - 1]; };
  let apart = 0; for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) for (let f = 0.1; f < 0.95; f += 0.1) { const p = at(runs[x], f), q = at(runs[y], f); apart = Math.max(apart, Math.hypot(p.x - q.x, p.z - q.z)); }
  N('NOTE', from, 'to', goals[i], 'length', runs.map(r => len(r).toFixed(0)).join(' '), 'most apart', apart.toFixed(1), 'u; on the road off a crossing', runs.map(r => trace(r).toFixed(1)).join(' ')); }
// and three of them walked: his own body on the road, frame by frame
let bad = 0, n = 0; keloEveryFrame(() => { const p = laHere(); n++; if (onRoad(p) && !cross(p) && p.y < 0.6 && !laLifeNow.kuberRiding) { bad++; if (bad < 4) N('NOTE on the road', rnd(), state.moodTitle); } });
for (const g of ['cafe', 'park', 'studioGate']) { laErrand(g, false, true); await until(() => laLifeNow.at === g, 160); N('NOTE walked to', laLifeNow.at, rnd(), 'frames on the road off a crossing', bad, 'of', n); }
window.__over = true; return bad;
