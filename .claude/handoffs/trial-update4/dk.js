(async () => { const rn = 'A vibratory soil compactor (single-drum roller)'; state.belongings.push({ name: rn, category: 'vehicle', at: Date.now() }); registerVehicle(rn); await wait(500);
function* awjD(v, A, from, goal, route, room = articRoom(v, from, route), B = articBody(v, from), looks = ARTIC_LOOKS) {
      const R = A.turnR * 1.08, steps = Math.max(2, Math.min(ARTIC_PIECE, Math.round(R * 0.3))), cell = steps / 2, C = ARTIC_CELL, posed = Number.isFinite(goal.h), t0 = performance.now();
      // (how far it is from everywhere to the goal, for a round as wide as the rig)
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const q of [from, goal, ...route]) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
      x0 -= ARTIC_BAND; z0 -= ARTIC_BAND; const W = Math.ceil((x1 + ARTIC_BAND - x0) / C) + 1, H = Math.ceil((z1 + ARTIC_BAND - z0) / C) + 1, D = new Float32Array(W * H).fill(Infinity);
      const at = (x, z) => { const c = Math.round((x - x0) / C), r = Math.round((z - z0) / C); return c < 0 || r < 0 || c >= W || r >= H ? -1 : r * W + c; };
      const heap = () => { const a = []; return { get n() { return a.length; }, put(f, q) { let i = a.length; a.push([f, q]); for (; i;) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }, take() { const top = a[0], e = a.pop(); if (a.length) { a[0] = e; for (let i = 0; ;) { let k = 2 * i + 1; if (k >= a.length) break; if (k + 1 < a.length && a[k + 1][0] < a[k][0]) k++; if (a[i][0] <= a[k][0]) break; [a[k], a[i]] = [a[i], a[k]]; i = k; } } return top[1]; } }; };
      { const Q = heap(), g = at(goal.x, goal.z); D[g] = 0; Q.put(0, g);
        for (let n = 0; Q.n; n++) {
          if (n % 200 === 199) yield;
          const i = Q.take(), c = i % W, r = (i - c) / W, d = D[i];
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            if (!a && !b || c + a < 0 || c + a >= W || r + b < 0 || r + b >= H) continue;
            const j = i + a + b * W, e = d + C * (a && b ? 1.4142 : 1);
            if (e >= D[j] || !room(x0 + (c + a) * C, z0 + (r + b) * C) && Math.hypot(x0 + (c + a) * C - from.x, z0 + (r + b) * C - from.z) > 6 && e > 6) continue;
            D[j] = e; Q.put(e, j);
          }
        } }
      let fin = 0; for (const q of D) if (q < 1e9) fin++; window.__dbg = { fin, all: D.length, start: D[at(from.x, from.z)], runs: 0, bad: 0, noD: 0 }; const roads = typeof drvRoads === 'function' && typeof drvCell === 'function' ? drvRoads() : null, onRoad = (x, z) => { const i = drvCell(x, z); return i < 0 || roads[i]; };
      const start = { x: from.x, z: from.z, h: from.h, bx: B.bx, bz: B.bz, fold: articOn(B, room, from.x, from.z, from.h, B.bx, B.bz, false).fold, g: 0, d: 0, k: 0, up: null, pts: [] };
      // (on along a curve [{ x, z, h }] from q: the trailer's axles and the cost at its end, or null where it does not go)
      const run = (q, pts) => {
        let { bx, bz } = q, cost = 0, fold = q.fold, d = q.d, p = q;   // (folded as it stands: it may straighten out from more than it is ever let fold to)
        for (const o of pts) {
          const L = Math.hypot(o.x - p.x, o.z - p.z); d += L; const s = articOn(B, room, o.x, o.z, o.h, bx, bz, d > 6);
          if (!s.room || (s.fold > LL_MAX_ARTIC * 0.9 && s.fold > fold - 1e-4) || (B.fits && d > 6 && !B.fits(o.x, o.z, o.h, s))) return null;
          bx = s.bx; bz = s.bz; fold = s.fold; cost += L * (s.room < 2 ? 1.6 : 1) * (roads && !onRoad(o.x, o.z) ? 1.25 : 1); p = o;
        }
        return { bx, bz, fold, cost, d };
      };
      const done = (q, tail, looks) => {
        const dense = tail.slice(); for (let a = q; a; a = a.up) dense.unshift(...a.pts);
        const pts = dense.filter((p, i) => i % 8 === 7 || i === dense.length - 1).map(p => ({ ...p }));
        dense.n = pts.length; pts.dense = dense;
        if (typeof maintNote === 'function') maintNote('artic-way', { to: [+goal.x.toFixed(1), +goal.z.toFixed(1)], len: dense.length, looks, ms: Math.round(performance.now() - t0) });
        return pts;
      };
      // (as good as the same place, facing and fold: roughly first, which finds most ways in a tenth of the steps, then finely. Finely alone, 0.3 u
      // beside made 3,000 steps into 118,000, and a way home there was not found)
      for (const [wide, heads, folds] of ARTIC_GRIDS) {
        start.old = false;
        const seen = new Map(), Q = heap(), key = q => `${Math.round(q.x / cell / wide)},${Math.round(q.z / cell / wide)},${Math.round(DUBINS_MOD(q.h) / (2 * Math.PI) * heads) % heads},${Math.round(q.fold * folds)}`;
        Q.put(0, start);
        for (let n = 0; Q.n && n < looks; n++) {
          if (n % 8 === 7) yield;
          const q = Q.take();
          if (q.old) continue;
          const left = Math.hypot(goal.x - q.x, goal.z - q.z);
          if (!posed && left < (goal.near || 0)) return done(q, [], n);
          // (any heading will do there: round toward it and straight on)
          if (!posed && left < 90 && (n % 4 === 0 || left < 12)) {
            const pts = []; let { x, z, h } = q, L;
            while ((L = Math.hypot(goal.x - x, goal.z - z)) > 0.6 && pts.length < left * 1.6 + 8) { const e = Math.atan2(goal.x - x, goal.z - z) - h, dh = Math.max(-1 / R, Math.min(1 / R, Math.atan2(Math.sin(e), Math.cos(e)))), l = Math.min(1, L); x += Math.sin(h + dh / 2) * l; z += Math.cos(h + dh / 2) * l; h += dh; pts.push({ x, z, h }); }
            if (L <= 0.6 && run(q, pts)) return done(q, pts, n);
          }
          // (near the pose it is to stand in: one curve into it, if all of the rig fits along that)
          // (B.bends: wider curves too, times its own turning circle. A short trailer on a truck's back folds too far on its tightest one)
          if (posed && left < 90 && (n % 6 === 0 || left < 20)) for (const wider of B.bends || ARTIC_BEND) for (const w of dubinsWords(q, goal, R * wider)) {
            if (w.len > left * 2 + R * wider) break;
            const pts = dubinsSample(q, w, R * wider, 1);
            if (run(q, pts)) return done(q, pts, n);
          }
          for (const k of [0, 1, -1, 0.5, -0.5]) {
            const pts = []; let { x, z, h } = q;
            for (let s = 0; s < steps; s++) { const dh = k / R; x += Math.sin(h + dh / 2); z += Math.cos(h + dh / 2); h += dh; pts.push({ x, z, h }); }
            const i = at(x, z); if (i < 0 || D[i] === Infinity) { __dbg.noD++; continue; }
            __dbg.runs++; const e = run(q, pts); if (!e) { __dbg.bad++; continue; }
            const p = { x, z, h, bx: e.bx, bz: e.bz, fold: e.fold, d: e.d, k, up: q, pts, g: q.g + e.cost + Math.abs(k) * 0.15 + Math.abs(k - q.k) * 0.3 }, id = key(p), o = seen.get(id);
            if (o && o.g <= p.g) continue;
            if (o) o.old = true;
            seen.set(id, p); Q.put(p.g + ARTIC_EAGER * D[i], p);
          }
        }
      }
      if (typeof maintNote === 'function') maintNote('artic-way-none', { to: [+goal.x.toFixed(1), +goal.z.toFixed(1)], ms: Math.round(performance.now() - t0) });
      return [];
    }

  const Q = quarryState(); Object.assign(Q, { stage: 3, face: 0, benches: 0, shifts: 0, startedAt: 0 }); quarryRefresh();
  const cr = state.vehicles.find(v => v.kind === 'crusher'), ll = state.vehicles.find(v => v.kind === 'lowloader'), gr = state.vehicles.find(v => v.kind === 'grader');
  const X = 65.2, Z = -108.7, h = 3.1; ll.llExt = 6.45; Object.assign(ll, { x: X, z: Z, rotY: h - Math.PI / 2, trailerYaw: h - Math.PI / 2, load: cr.id });
  Object.assign(cr, { x: X - Math.sin(h) * 10, z: Z - Math.cos(h) * 10, rotY: h - Math.PI / 2, llHaul: { onLowloader: ll.id, tied: true } });
  const u = vehicleMeshes[ll.id].userData; u.llAxle = null; u.llArtic = 0; renderVehicles3D(); await wait(1500);
  const out = [], at = qmWorkPlace('crusher'), from = { x: X, z: Z, h };
  const route = findPath({ x: X, z: Z }, { x: at.x, z: at.z }); out.push('kinds ' + state.vehicles.map(v => v.kind).join(' ')); out.push('goal ' + [at.x.toFixed(0), at.z] + ' route ' + route.length + ' partial ' + currentPathPartial + ' ' + route.filter((_, i) => i % 6 === 0).map(p => p.x.toFixed(0) + ',' + p.z.toFixed(0)).join(' '));
  const gate = route.filter(q => !pathOffGrid(q)).pop(); out.push('gate ' + gate.x.toFixed(1) + ',' + gate.z.toFixed(1));
  const B = articBody(ll, from), room = articRoom(ll, from, route); out.push('body front ' + B.front.map(a => a.toFixed(1)) + ' back ' + B.back.map(a => a.toFixed(1)) + ' fits ' + Boolean(B.fits));
  for (const back of [0, 8, 16, 30]) { const z = Z + back * Math.cos(0.04), x = X, o = articOn(B, room, x, z, Math.PI - 0.0416, B.bx, B.bz + back, false); 
    out.push('at z ' + z.toFixed(0) + ' front ' + B.front.map(a => room(x + Math.sin(h) * a, z + Math.cos(h) * a)) + ' back ' + B.back.map(a => room(x - Math.sin(h) * a, z - Math.cos(h) * a))); }
  state.riding = ll.id; state.botPos = { x: X, z: Z }; state.botRotY = h; const A = vehicleTypeFor(ll.name).articulated;
  const job = awjD, rt = route.map(p => ({ x: p.x, z: p.z }));
  const K = k => state.vehicles.find(v => v.kind === k), P = ['excavator','dozer','grader','truck','soilroller'].map(k => [k, K(k)]).filter(p => p[1]).map(p => [p[0], p[1], p[1].x, p[1].z]);
  const cfg = { 'now, roller 82': { }, 'ROLLER there, grader east': { soilroller: [66.75, -161], truck: [73.6, -161], grader: [81.4, -161] }, 'ROLLER 2 back, grader east': { soilroller: [66.75, -163.5], truck: [73.6, -161], grader: [81.4, -161] }, 'roller west, lane, grader east': { soilroller: [-9, -161], truck: [73.6, -161], grader: [81.4, -161] } };
  for (const n in cfg) { for (const p of P) { const c = cfg[n][p[0]]; p[1].x = c ? c[0] : p[2]; p[1].z = c ? c[1] : p[3]; } renderVehicles3D(); await wait(1200);
    for (const [zz, tag] of [[-108.7, 'from -109'], [-95, 'from -95']]) { const f = { x: 65.2, z: zz, h, straight: true }, rm = articRoom(ll, f, rt), w = window.__clock.real(), r = await articInSlices(job(ll, A, f, { x: gate.x, z: gate.z, near: 10 }, rt, rm)); out.push(n + ' ' + tag + ': ' + r.length + ' runs ' + __dbg.runs + ' wall ' + (window.__clock.real() - w).toFixed(0)); } }
  state.riding = null;
  return out.join('\n');
})()
