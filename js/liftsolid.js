// What lifts and carries against what is drawn (BUG-233): the forklift with its load, pallet truck, carts, jibs, cranes, lifts.
// The last check itself is js/vehiclesolid.js vsTry, one for all that moves; indoors, where the ways are a hand wide, it asks here
// (opts.drawn) for the faces themselves, not for squares of 16 cm. The index of what stands where is js/solid.js, nothing is kept twice.
//   lsInDrawn(own, floor)  -> (boxes) => { max, sum, at, by }: how deep a body is in what is drawn there, to the face
//   lsGate(v, mesh, door)  a drive's gate (js/workshopbuilding.js wsDoorGatedAnimate): it stands where the next bit is not free
//   lsLeg(from, to, loaded, floorY) -> hit(q): the same for the planner, from fine squares (LS_CELL) kept a tile at a time
const LS_SLIP = 0.04, LS_FOOT = 0.14, LS_CELL = 0.0625, LS_TILE = 4, LS_N = LS_TILE / LS_CELL, LS_HIGH = [LS_FOOT, 0.5, 1.2, 2.1, 3.3], LS_ROOM = 0.09, LS_LOAD_H = 2.0;
const _lsA = new Float64Array(48), _lsB = new Float64Array(48);
// The part of a triangle between two heights, seen from above, in a box's own frame and cut to the box: how deep it is in there
function lsDepth(t, b, y0, y1, hl, hw) {
      let P = _lsA, Q = _lsB, n = 3;
      for (let i = 0; i < 3; i++) { const dx = t[i * 3] - b.x, dz = t[i * 3 + 2] - b.z; P[i * 3] = dx * b.ux + dz * b.uz; P[i * 3 + 1] = t[i * 3 + 1]; P[i * 3 + 2] = -dx * b.uz + dz * b.ux; }
      const cuts = [[1, y0, 1], [1, y1, -1], [0, -hl, 1], [0, hl, -1], [2, -hw, 1], [2, hw, -1]];
      for (const [ax, h, s] of cuts) {
        let k = 0;
        for (let i = 0; i < n; i++) {
          const a = i * 3, c = ((i + 1) % n) * 3, da = (P[a + ax] - h) * s, dc = (P[c + ax] - h) * s;
          if (da >= 0) { Q[k] = P[a]; Q[k + 1] = P[a + 1]; Q[k + 2] = P[a + 2]; k += 3; }
          if ((da >= 0) !== (dc >= 0)) { const u = da / (da - dc); for (let j = 0; j < 3; j++) Q[k + j] = P[a + j] + (P[c + j] - P[a + j]) * u; k += 3; }
        }
        n = k / 3; if (!n) return 0;
        const s2 = P; P = Q; Q = s2;
      }
      let best = 0, mx = 0, mz = 0;
      const far = (x, z) => { const d = Math.min(hl - Math.abs(x), hw - Math.abs(z)); if (d > best) best = d; };
      for (let i = 0; i < n; i++) { far(P[i * 3], P[i * 3 + 2]); mx += P[i * 3]; mz += P[i * 3 + 2]; }
      far(mx / n, mz / n);
      return best;
    }
function lsPassed(r) { return r.o === keloGroup || (typeof solidDoor === 'function' && solidDoor(r.o)); }   // (a door's leaf has its own gate)
function lsReady() { return typeof solid !== 'undefined' && solid.pass >= 2 && typeof solidNear === 'function' && !window.KELO_SOLID_OFF; }
function lsInDrawn(own, floor) {
      return body => {
        const o = { max: 0, sum: 0, at: null, by: null };
        if (!lsReady()) return o;
        for (const b of body) {
          const y0 = Math.max(b.y0 + LS_SLIP, floor + LS_FOOT), y1 = b.y1 - LS_SLIP, hl = b.hl - LS_SLIP, hw = b.hw - LS_SLIP;
          if (y1 <= y0 || hl <= 0 || hw <= 0) continue;
          const ex = Math.abs(b.ux) * hl + Math.abs(b.uz) * hw, ez = Math.abs(b.uz) * hl + Math.abs(b.ux) * hw;
          for (const r of solidNear(b.x - ex, y0, b.z - ez, b.x + ex, y1, b.z + ez, own)) {
            if (lsPassed(r)) continue;
            solidTriangles(r, b.x - ex, y0, b.z - ez, b.x + ex, y1, b.z + ez, t => { const d = lsDepth(t, b, y0, y1, hl, hw); if (d > o.max) { o.max = o.sum = d; o.at = [b.x, b.z]; o.by = r; } });
          }
        }
        return o;
      };
    }
// What it was stopped by, in his words
function lsWhat(hit) { const n = hit && hit.name; return n && n !== 'something' ? `the ${String(n).replace(/^(an?|the)\s+/i, '').replace(/[:,(].*$/, '').toLowerCase()}` : 'something'; }

// --- A drive's gate ------------------------------------------------------------------------------------------
const LS_GIVE_MS = 5000;   // (what moves goes on in that time; what stands there is planned round)
const lsHeld = { n: 0, ms: 0, last: null };   // (for the checks: how often a move was not made, and by what)
// The other vehicles round it (he himself is in its seat; what moves besides is measured as it is drawn)
function lsVehicles(v, mesh) { const out = []; vsVehiclesNear(mesh.position.x, mesh.position.z, 8, new Set([v.id]), out); return { vehicles: out }; }
function lsGate(v, mesh, door, own = []) {
      const G = { stuck: 0, hit: null, k: 0 }, mine = [mesh, keloGroup, ...own.filter(Boolean)], at = () => ({ x: mesh.position.x, z: mesh.position.z, h: mesh.rotation.y + Math.PI / 2 });
      let from = at(), since = 0;
      G.before = () => { if (door) door.before(); from = at(); };
      G.blocked = () => {
        if (door && door.blocked()) return true;
        const hit = typeof vsTry === 'function' && lsReady() ? vsTry(v, from, at(), { around: lsVehicles(v, mesh), drawn: lsInDrawn(mine, mesh.position.y) }) : null, now = performance.now();
        if (!hit) { G.hit = null; G.stuck = 0; since = 0; return false; }
        if (!since) { since = now; lsHeld.n++; lsHeld.last = { by: hit.name, thing: hit.by ? solidPathOf(hit.by.o) : null, at: [from.x, from.z], deep: hit.depth }; }
        G.hit = hit; G.stuck = now - since; lsHeld.ms = Math.max(lsHeld.ms, G.stuck);
        return true;
      };
      G.over = () => G.stuck > LS_GIVE_MS;
      return G;
    }
function solidPathOf(o) { const n = []; while (o && n.length < 4) { if (o.name) n.unshift(o.name); o = o.parent; } return n.join('/') || 'unnamed'; }

// --- For the planner ------------------------------------------------------------------------------------------
// Tiles of small squares, a bit for each band of height over the floor there; pallets and skids are left out (they come and go:
// asked one by one below), so is everything on wheels (the planner has its own list of that)
const lsTiles = new Map();   // key -> { sign, cells, any }
function lsPalletOf(o) { while (o) { if (o.userData && o.userData.flPallet) return o; o = o.parent; } return null; }
function lsRecs(x0, z0, y) {
      return solidNear(x0, y + LS_HIGH[0], z0, x0 + LS_TILE, y + LS_HIGH[4], z0 + LS_TILE, [keloGroup]).filter(r => !lsPassed(r) && !lsPalletOf(r.o) && !lsMoves(r.o) && !solidVehicle(r.o) && solid.frames - r.moved > 60);
    }
// (what is up or down as he needs it: the lift gates and the lift's own car)
function lsMoves(o) {
      const n = typeof wnBuilt !== 'undefined' && wnBuilt.north && wnBuilt.north.userData, set = new Set();
      if (n) { if (n.liftCab) set.add(n.liftCab); Object.values(n.liftGates || {}).forEach(G => G && G.gate && set.add(G.gate)); }
      if (typeof liftNorthGates !== 'undefined') Object.values(liftNorthGates).forEach(G => (G.leaves || []).forEach(l => set.add(l)));
      while (o) { if (set.has(o)) return true; o = o.parent; } return false;
    }
function* lsTileSteps(x0, z0, y, recs, T) {
      const cells = T.cells;
      for (const r of recs) {
        let n = 0;
        solidTriangles(r, x0, y + LS_HIGH[0], z0, x0 + LS_TILE, y + LS_HIGH[4], z0 + LS_TILE, t => {
          const lo = Math.min(t[1], t[4], t[7]) - y, hi = Math.max(t[1], t[4], t[7]) - y;
          const u0 = Math.max(0, Math.floor((Math.min(t[0], t[3], t[6]) - x0) / LS_CELL)), u1 = Math.min(LS_N - 1, Math.floor((Math.max(t[0], t[3], t[6]) - x0) / LS_CELL));
          const v0 = Math.max(0, Math.floor((Math.min(t[2], t[5], t[8]) - z0) / LS_CELL)), v1 = Math.min(LS_N - 1, Math.floor((Math.max(t[2], t[5], t[8]) - z0) / LS_CELL));
          for (let q = 0; q < 4; q++) {
            if (hi < LS_HIGH[q] || lo > LS_HIGH[q + 1]) continue;
            for (let u = u0; u <= u1; u++) for (let w = v0; w <= v1; w++) {
              const k = w * LS_N + u; if (cells[k] & (1 << q)) continue;
              const N = solidNearest(t, x0 + (u + 0.5) * LS_CELL, z0 + (w + 0.5) * LS_CELL, y + LS_HIGH[q], y + LS_HIGH[q + 1]);
              if (!N) break;
              if (N.d < LS_CELL * 0.6) { cells[k] |= 1 << q; T.any |= 1 << q; }
            }
          }
          n++;
        });
        yield n;
      }
    }
function lsTileJob(i, j, y) {
      const key = `${i},${j},${Math.round(y * 20)}`, recs = lsRecs(i * LS_TILE, j * LS_TILE, y), had = lsTiles.get(key);
      let sign = recs.length; for (const r of recs) sign += r.b[0] * 3.7 + r.b[2] * 7.1 + r.b[4] * 1.3 + r.b[3];
      if (had && had.sign === sign) return null;
      const T = { sign, cells: new Uint8Array(LS_N * LS_N), any: 0, done: false };
      lsTiles.set(key, T);
      if (lsTiles.size > 600) lsTiles.delete(lsTiles.keys().next().value);
      return { T, steps: lsTileSteps(i * LS_TILE, j * LS_TILE, y, recs, T) };
    }
function lsTile(i, j, y) {
      const T = lsTiles.get(`${i},${j},${Math.round(y * 20)}`); if (T && T.done) return T;
      const J = lsTileJob(i, j, y); if (!J) { if (T) T.done = true; return T; }
      while (!J.steps.next().done);
      J.T.done = true; return J.T;
    }
// Is anything in a rectangle on the floor (its middle's frame: u along f, w along sd), at those bands? (its edge all round, and a grid inside)
function lsRect(q, f, sd, u0, u1, hw, bits, y) {
      let ti = NaN, tj = NaN, T = null;
      const on = (u, w) => {
        const x = q.x + f.x * u + sd.x * w, z = q.z + f.z * u + sd.z * w, i = Math.floor(x / LS_TILE), j = Math.floor(z / LS_TILE);
        if (i !== ti || j !== tj) { ti = i; tj = j; T = lsTile(i, j, y); }
        return T && (T.any & bits) && (T.cells[Math.floor((z - j * LS_TILE) / LS_CELL) * LS_N + Math.floor((x - i * LS_TILE) / LS_CELL)] & bits) ? { x, z } : null;
      };
      const nu = Math.ceil((u1 - u0) / LS_CELL), nw = Math.ceil(2 * hw / LS_CELL);
      for (let a = 0; a <= nu; a++) { const u = u0 + (u1 - u0) * a / nu, h = on(u, -hw) || on(u, hw); if (h) return h; }
      for (let a = 0; a <= nw; a++) { const w = -hw + 2 * hw * a / nw, h = on(u0, w) || on(u1, w); if (h) return h; }
      for (let u = u0 + 0.2; u < u1; u += 0.2) for (let w = -hw + 0.2; w < hw; w += 0.2) { const h = on(u, w); if (h) return h; }
      return null;
    }
// The pallets and skids standing about, each as it is drawn: [{ x, z, ux, uz, hl, hw, y0, y1 }]
function lsPallets() {
      const seen = new Set(), out = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4(), B = new THREE.Box3(), P = new THREE.Box3(), c = new THREE.Vector3(), d = new THREE.Vector3();
      if (!lsReady()) return out;
      for (const o of solid.recs.keys()) { const p = lsPalletOf(o); if (p) seen.add(p); }
      for (const p of seen) {
        if (!solidShown(p) || solidVehicle(p)) continue;
        p.updateWorldMatrix(true, true); inv.copy(p.matrixWorld).invert(); B.makeEmpty();
        p.traverse(o => { if (o.isMesh && o.geometry && solidThere(o)) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.union(P.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); } });
        if (B.isEmpty()) continue;
        const e = p.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]); B.getCenter(c).applyMatrix4(p.matrixWorld); B.getSize(d).multiplyScalar(k / 2);
        const L = Math.hypot(e[0], e[2]) || 1;
        out.push({ x: c.x, z: c.z, ux: e[0] / L, uz: e[2] / L, hl: d.x, hw: d.z, y0: c.y - d.y, y1: c.y + d.y });
      }
      return out;
    }
// The floor under a world point where the forklift drives: a hall's slab, the paving's top, the ground
function lsFloorAt(wx, wz) {
      const H = typeof NORTH_HANGAR !== 'undefined' ? NORTH_HANGAR : null;
      if (H && Math.abs(wx - H.x) < H.w / 2 && Math.abs(wz - H.z) < H.d / 2) return WORKSHOP_PAD_Y + 0.12;
      if (typeof workshopAreaAt === 'function' && workshopAreaAt(wx, wz)) return wsGroup.position.y + WS_F1;
      const slab = typeof inNorthBuilding === 'function' && inNorthBuilding(wx, wz) ? WORKSHOP_PAD_Y + NORTH_BUILDING.floors[0] : typeof workshopSlabTopAt === 'function' ? workshopSlabTopAt(wx, wz) : null;
      return slab !== null ? Math.max(slab, getIslandGroundHeight(wx, wz)) : getIslandGroundHeight(wx, wz);
    }
// hit(q) for one leg of the forklift's way (poses in the Workshop's frame): null, or what is in the way in words. The pallet it
// takes or sets down at an end of the leg is not in its way there.
function lsLeg(from, to, loaded, floorY = null) {
      if (!lsReady() || typeof WORKSHOP_SITE === 'undefined') return () => null;
      const S = WORKSHOP_SITE, f0 = lsFloorCache(), ends = [from, to].filter(Boolean).map(p => { const a = flLoadAt(p); return { x: S.x + a.x, z: S.z + a.z }; });
      const pal = lsPallets().filter(p => !ends.some(e => Math.hypot(e.x - p.x, e.z - p.z) < 1.1));
      const rects = [[FL_SIZE.back, FL_SIZE.bodyFront, FL_SIZE.halfW, LS_FOOT, LS_HIGH[4], 15], [FL_SIZE.bodyFront, FL_SIZE.forkTip, FL_SIZE.forkHalfW, LS_FOOT, 0.5, 1]];
      if (loaded) flLoadedRects().forEach(([a, b, h]) => rects.push([a, b, h, 0.2, LS_LOAD_H, 7]));
      const at = q => {
        const f = flFwd(q.ry), sd = flSide(q.ry), w = { x: S.x + q.x, z: S.z + q.z }, y = Number.isFinite(floorY) ? floorY : f0(w.x, w.z);
        for (const [u0, u1, hw, lo, hi, bits] of rects) {
          const M = LS_ROOM, h = lsRect(w, f, sd, u0 - M, u1 + M, hw + M, bits, y);
          if (h) return `something drawn at (${(h.x - S.x).toFixed(1)}, ${(h.z - S.z).toFixed(1)})`;
          const u = (u0 + u1) / 2, box = { x: w.x + f.x * u, z: w.z + f.z * u, ux: f.x, uz: f.z, hl: (u1 - u0) / 2, hw };
          for (const p of pal) if (p.y0 < y + hi && p.y1 > y + lo && vsInto(box, p, M) > 0) return `a pallet at (${(p.x - S.x).toFixed(1)}, ${(p.z - S.z).toFixed(1)})`;
        }
        return null;
      };
      // (an end that is itself closer to something than that, its charger, a place between machines: there it may be)
      const near = [from, to].filter(p => p && at(p));
      return q => (near.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 0.8 && Math.abs(Math.sin((p.ry - q.ry) / 2)) < 0.03) ? null : at(q));
    }
function lsFloorCache() { const M = new Map(); return (x, z) => { const i = Math.round(x), j = Math.round(z), k = i * 100003 + j; let y = M.get(k); if (y === undefined) M.set(k, y = lsFloorAt(i, j)); return y; }; }
// The tiles round a leg made a little at a time, so no picture waits for them
async function lsMake(from, to, floorY = null) {
      if (!lsReady() || typeof WORKSHOP_SITE === 'undefined') return;
      const S = WORKSHOP_SITE, R = 7, a = Math.floor((S.x + Math.min(from.x, to.x) - R) / LS_TILE), b = Math.floor((S.x + Math.max(from.x, to.x) + R) / LS_TILE), c = Math.floor((S.z + Math.min(from.z, to.z) - R) / LS_TILE), d = Math.floor((S.z + Math.max(from.z, to.z) + R) / LS_TILE);
      for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) {
        const ys = new Set(); if (Number.isFinite(floorY)) ys.add(floorY); else for (const [u, w] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9], [0.5, 0.5]]) ys.add(Math.round(lsFloorAt(Math.round((i + u) * LS_TILE), Math.round((j + w) * LS_TILE)) * 20) / 20);
        for (const y of [...ys].slice(0, 2)) {
          const J = lsTileJob(i, j, y); if (!J) continue;
          while (!J.steps.next().done) if (performance.now() - flSliceAt > FL_SLICE_MS) await flBreath();
          J.T.done = true;
        }
      }
    }
