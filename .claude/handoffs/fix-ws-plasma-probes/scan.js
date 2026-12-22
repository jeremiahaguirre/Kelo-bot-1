// Everything in the Workshop and the wing that hangs in the air. Every solid piece (a connected bit of a mesh) gets its
// box in the world; pieces whose boxes touch (within 1.5 cm) hold each other; what no chain of touching pieces joins to
// the floor, a wall or the roof is listed, with the gap from its lowest point to the floor.
for (let i = 0; i < 60 && !keloIsFree(); i++) await wait(100);
wsShowFloor1(true); while (wsQueue.length) { wsBuildQueued(4); await wait(10); }
await wait(4000);
const F = +(window.MODE || 1), floorY = WORKSHOP_PAD_Y + [0, WS_F1, WS_F2, typeof WS_F3 === 'number' ? WS_F3 : 0][F], topY = WORKSHOP_PAD_Y + (F === 1 ? 6.2 : [0, WS_F1, WS_F2, typeof WS_F3 === 'number' ? WS_F3 : 0][F] + 5), P = [], cache = new Map(), tmp = V(0, 0, 0);
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const parts = g => { if (cache.has(g)) return cache.get(g); const a = g.attributes.position, n = a.count, up = new Int32Array(n).map((_, i) => i), f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(a.getX(i) * 2000) + ',' + Math.round(a.getY(i) * 2000) + ',' + Math.round(a.getZ(i) * 2000); if (at.has(k)) up[f(i)] = f(at.get(k)); else at.set(k, i); }
  const ix = g.index, m = ix ? ix.count : n; for (let i = 0; i < m; i += 3) { const q = j => f(ix ? ix.getX(i + j) : i + j); up[q(0)] = q(1); up[f(q(1))] = q(2); }
  const out = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!out.has(r)) out.set(r, []); out.get(r).push(i); } const L = [...out.values()]; cache.set(g, L); return L; };
const name = o => { const s = []; for (let q = o; q && s.length < 5; q = q.parent) if (q.name || (q.userData && (q.userData.machineKey || q.userData.station || q.userData.floorKit))) s.push(q.name || q.userData.machineKey || q.userData.station || q.userData.floorKit); return s.join('<'); };
const add = (o, mw) => { const a = o.geometry.attributes.position; parts(o.geometry).forEach(L => { const b = new THREE.Box3(); L.forEach(i => b.expandByPoint(tmp.fromBufferAttribute(a, i).applyMatrix4(mw))); if (b.min.y > topY || b.max.y < floorY - 0.3) return; P.push({ b, o }); }); };
scene.updateMatrixWorld(true); const skip = o => o.isSprite || (o.material && !Array.isArray(o.material) && (o.material.transparent && o.material.opacity < 0.05));
[wsGroup, weldStudio.group, weldRig.group, workBenchGroup].filter(Boolean).forEach(r => r.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || !shown(o) || skip(o)) return;
  if (o.isInstancedMesh) { const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); add(o, m.premultiply(o.matrixWorld)); } } else add(o, o.matrixWorld); }));
const N = P.length, up = new Int32Array(N + 1).map((_, i) => i), f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, E = 0.024;
P.forEach(p => p.b.expandByScalar(E / 2)); const order = P.map((_, i) => i).sort((a, b) => P[a].b.min.x - P[b].b.min.x);
for (let i = 0; i < N; i++) { const a = P[order[i]].b; for (let j = i + 1; j < N; j++) { const b = P[order[j]].b; if (b.min.x > a.max.x) break; if (a.intersectsBox(b)) up[f(order[i])] = f(order[j]); } }
P.forEach((p, i) => { if (p.b.min.y < floorY + 0.03 + E) up[f(i)] = f(N); });   // (index N: the ground)
const G = new Map(); P.forEach((p, i) => { const r = f(i); if (r === f(N)) return; const g = G.get(r) || { b: new THREE.Box3(), n: 0, names: new Set() }; g.b.union(p.b); g.n++; (g.ps = g.ps || []).push(p.b); g.names.add(name(p.o)); G.set(r, g); });
const held = P.filter((p, i) => f(i) === f(N)), dist = (a, b) => Math.hypot(...['x', 'y', 'z'].map(k => Math.max(0, a.min[k] - b.max[k], b.min[k] - a.max[k])));   // (nearest piece that does stand or hang on something)
G.forEach(g => { let best = 1e9, who = null, d = null; g.ps.forEach(q => held.forEach(h => { const e = dist(q, h.b); if (e < best) { best = e; who = h; d = ['x', 'y', 'z'].map(k => r2(Math.max(0, q.min[k] - h.b.max[k]) || -Math.max(0, h.b.min[k] - q.max[k]))); } })); g.near = [r2((best + E) / 1.6 * 100), d.join(','), who && name(who.o).slice(0, 30)]; });
const list = [...G.values()].map(g => ({ at: [r2(((g.b.min.x + g.b.max.x) / 2) - S.x), r2(((g.b.min.z + g.b.max.z) / 2) - S.z)], gapCm: r2((g.b.min.y + E / 2 - floorY) / 1.6 * 100), size: g.b.getSize(V(0, 0, 0)).toArray().map(v => r2(v - E)), n: g.n, nearCm: g.near, names: [...g.names].slice(0, 2).join(' | ').slice(0, 90) })).filter(g => Math.max(...g.size) > 0.03).sort((a, b) => a.gapCm - b.gapCm);
return { floor: F, pieces: N, hanging: list.length, list: list.slice(0, 70).map(g => JSON.stringify(g)) };
