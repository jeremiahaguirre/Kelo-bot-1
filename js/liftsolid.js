// What lifts and carries against what is drawn (BUG-233): the forklift with its load, pallet truck, carts, jibs, cranes, lifts.
// The last check itself is js/vehiclesolid.js vsTry, one for all that moves; indoors, where the ways are a hand wide, it asks here
// (opts.drawn) for the faces themselves, not for squares of 16 cm. The index of what stands where is js/solid.js, nothing is kept twice.
//   lsInDrawn(own, floor)  -> (boxes) => { max, sum, at, by }: how deep a body is in what is drawn there, to the face
//   lsGate(v, mesh, door)  a drive's gate (js/workshopbuilding.js wsDoorGatedAnimate): it stands where the next bit is not free
//   lsLeg(from, to, loaded, floorY) -> hit(q): the same for the planner, from fine squares (LS_CELL) kept a tile at a time
const LS_SLIP = 0.04, LS_THIN = 0.015, LS_FOOT = 0.14, LS_CELL = 0.0625, LS_TILE = 4, LS_N = LS_TILE / LS_CELL, LS_HIGH = [LS_FOOT, 0.5, 1.2, 2.1, 3.3], LS_ROOM = 0.09, LS_LOAD_H = 2.0, LS_MAST = 1.66;   // (LS_MAST: the mast's front in the truck's frame)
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
// (outdoors it rolls over a kerb, 0.24 high, as every other vehicle here does; indoors nothing above 9 cm. Under what height a thing is not in its way)
const LS_KERB = 0.28;
function lsInside(wx, wz) {
      const H = typeof NORTH_HANGAR !== 'undefined' ? NORTH_HANGAR : null;
      return Boolean((H && Math.abs(wx - H.x) < H.w / 2 && Math.abs(wz - H.z) < H.d / 2) || (typeof workshopAreaAt === 'function' && workshopAreaAt(wx, wz)) || (typeof inNorthBuilding === 'function' && inNorthBuilding(wx, wz)));
    }
function lsGone(o) { while (o.parent) o = o.parent; return o !== scene; }   // (taken out of the world: in the index till its next round)
function lsPassed(r) { return lsGone(r.o) || r.o === keloGroup || solidIsOwn(r.o, solidWorn()) || (typeof solidDoor === 'function' && solidDoor(r.o)); }   // (a door's leaf has its own gate)
function lsReady() { return typeof solid !== 'undefined' && solid.pass >= 2 && typeof solidNear === 'function' && !window.KELO_SOLID_OFF; }
// The index goes round all things a little a frame, some seconds for all of them: one that is not where it was then (a lift's gate
// that has slid open: it held the truck up to 30 s) is looked at anew at once. True when there was one
function lsFresh(recs) {
      let any = false;
      for (const r of recs) if (r.i < 0 && solid.recs.has(r.o)) { const K = solid.recs.get(r.o); if (!solidSame(K.m, r.o.matrixWorld.elements)) { for (const s = solidLook(r.o); !s.next().done;); any = true; } }
      return any;
    }
// The faces round a body stay the same faces from one picture to the next, only the body has moved a hand's breadth: memo keeps them,
// as they stand in the world. Every face within LS_ROUND of the whole body is looked up once and again when the body comes near that
// room's edge; each box of the body has its own few of them, those within LS_BESIDE of it. Asked every time all the same: what stands
// there now (the index makes a new record of a thing that was moved), whether it is shown, whether its shape is still the same.
const LS_ROUND = 1.2, LS_BESIDE = 0.2, LS_T = 15, _lsT = new Float64Array(9);
function lsInDrawn(own, floor, memo = lsMemo()) {
      return body => {
        const o = { max: 0, sum: 0, at: null, by: null };
        if (!lsReady()) return o;
        let X0 = Infinity, X1 = -Infinity, Z0 = Infinity, Z1 = -Infinity, Y0 = Infinity, Y1 = -Infinity;
        for (const b of body) { const r = b.hl + b.hw; if (b.x - r < X0) X0 = b.x - r; if (b.x + r > X1) X1 = b.x + r; if (b.z - r < Z0) Z0 = b.z - r; if (b.z + r > Z1) Z1 = b.z + r; if (b.y0 < Y0) Y0 = b.y0; if (b.y1 > Y1) Y1 = b.y1; }
        Y0 = Math.max(Y0, floor + LS_FOOT);
        let R = memo.room;
        if (!R || X0 < R[0] || Y0 < R[1] || Z0 < R[2] || X1 > R[3] || Y1 > R[4] || Z1 > R[5]) { R = memo.room = [X0 - LS_ROUND, Math.max(Y0 - LS_ROUND, floor + LS_FOOT - 0.06), Z0 - LS_ROUND, X1 + LS_ROUND, Y1 + LS_ROUND, Z1 + LS_ROUND]; memo.recs.clear(); memo.boxes.length = 0; }
        const ask = () => solidNear(...R, own).filter(r => !lsPassed(r));
        let near = ask();
        if (lsFresh(near)) near = ask();
        const turn = ++memo.turn;
        for (const r of near) {
          let E = memo.recs.get(r); const g = r.geo.drawRange;
          if (!E || E.tree !== solidTreeOf(r.geo) || E.from !== g.start || E.many !== g.count) {
            const t = []; solidTriangles(r, ...R, q => { for (let i = 0; i < 9; i++) t.push(q[i]); for (let i = 0; i < 3; i++) t.push(Math.min(q[i], q[i + 3], q[i + 6]), Math.max(q[i], q[i + 3], q[i + 6])); });
            E = { r, tree: solidTreeOf(r.geo), from: g.start, many: g.count, t: Float64Array.from(t), turn: 0 };
            memo.recs.set(r, E);
            for (const L of memo.boxes) if (L) lsBeside(L, E);
          }
          E.turn = turn;
        }
        // (a thing that moves beside it is a new one every picture: the old ones are not kept)
        if (memo.recs.size > near.length * 2 + 40) { for (const [q, E] of memo.recs) if (E.turn !== turn) memo.recs.delete(q); memo.boxes.length = 0; }
        for (let k = 0; k < body.length; k++) {
          const b = body[k], y0 = Math.max(b.y0 + LS_THIN, floor + (lsInside(b.x, b.z) ? LS_FOOT : LS_KERB)), y1 = b.y1 - LS_THIN, hl = b.hl - LS_SLIP / 2, hw = b.hw - LS_SLIP;
          if (y1 <= y0 || hl <= 0 || hw <= 0) continue;
          const ex = Math.abs(b.ux) * hl + Math.abs(b.uz) * hw, ez = Math.abs(b.uz) * hl + Math.abs(b.ux) * hw, x0 = b.x - ex, x1 = b.x + ex, z0 = b.z - ez, z1 = b.z + ez;
          let L = memo.boxes[k];
          if (!L || x0 < L.x0 || x1 > L.x1 || y0 < L.y0 || y1 > L.y1 || z0 < L.z0 || z1 > L.z1) {
            L = memo.boxes[k] = { x0: x0 - LS_BESIDE, x1: x1 + LS_BESIDE, y0: y0 - LS_BESIDE, y1: y1 + LS_BESIDE, z0: z0 - LS_BESIDE, z1: z1 + LS_BESIDE, e: [], i: [] };
            for (const E of memo.recs.values()) lsBeside(L, E);
          }
          for (let n = 0; n < L.i.length; n++) {
            const E = L.e[n], i = L.i[n], t = E.t;
            if (E.turn !== turn || t[i + 9] > x1 || t[i + 10] < x0 || t[i + 11] > y1 || t[i + 12] < y0 || t[i + 13] > z1 || t[i + 14] < z0) continue;
            for (let j = 0; j < 9; j++) _lsT[j] = t[i + j];
            const d = lsDepth(_lsT, b, y0, y1, hl, hw); if (d > o.max) { o.max = o.sum = d; o.at = [b.x, b.z]; o.by = E.r; E.r.lsBox = b; }
          }
        }
        return o;
      };
    }
function lsMemo() { return { room: null, recs: new Map(), boxes: [], turn: 0 }; }
function lsBeside(L, E) { const t = E.t; for (let i = 0; i < t.length; i += LS_T) if (t[i + 9] <= L.x1 && t[i + 10] >= L.x0 && t[i + 11] <= L.y1 && t[i + 12] >= L.y0 && t[i + 13] <= L.z1 && t[i + 14] >= L.z0) { L.e.push(E); L.i.push(i); } }
// --- What is in the way, in his words -------------------------------------------------------------------------------
// A thing drawn at a place of the world: the vehicle, the pallet with what is on it, the machine or station, a plain name of its own;
// else where it lies. (o: the shape itself, when it is known)
function lsNameAt(wx, wz, o = null) {
      const S = WORKSHOP_SITE, x = wx - S.x, z = wz - S.z, art = n => (/^(an? |the |his |some)/i.test(n) ? n.replace(/^an? /i, 'the ') : `the ${n}`), near = (l, r) => l.map(q => [q, Math.hypot(q.x - wx, q.z - wz)]).filter(q => q[1] < r).sort((a, b) => a[1] - b[1]).map(q => q[0])[0];
      if (!o && lsReady()) { const y = lsFloorAt(wx, wz); o = (solidNear(wx - 0.1, y + LS_FOOT, wz - 0.1, wx + 0.1, y + LS_HIGH[4], wz + 0.1, [keloGroup]).filter(r => !lsPassed(r) && !solidVehicle(r.o)).sort((a, b) => (a.b[3] - a.b[0]) * (a.b[5] - a.b[2]) - (b.b[3] - b.b[0]) * (b.b[5] - b.b[2]))[0] || {}).o || null; }
      for (let q = o; q; q = q.parent) { const v = (state.vehicles || []).find(w => vehicleMeshes[w.id] === q); if (v) return art(v.name.toLowerCase()); }
      const pal = near((state.workshop && state.workshop.pallets) || [], 1.3), p = o && lsPalletOf(o), rec = p && p.userData.rec;
      if (rec && rec.what) return /pallet/.test(rec.what) ? art(rec.what) : `the pallet of ${rec.what}`;
      if (pal && pal.what && (!o || p)) return /pallet/.test(pal.what) ? art(pal.what) : `the pallet of ${pal.what}`;
      if (p) return 'the pallet';
      const M = typeof workshopMachinesOn === 'function' ? workshopMachinesOn(1).map(d => [d, Math.min(...machineCircles(d).map(c => Math.hypot(c.x - x, c.z - z) - c.r))]).sort((a, b) => a[1] - b[1])[0] : null;
      if (M && M[1] < 0.15) return art(M[0].short || M[0].name);
      for (let q = o; q && q !== scene; q = q.parent) { const n = String(q.name || '').replace(/_/g, ' ').trim(); if (/^[A-Z]?[a-z]+( [a-z]+){0,3}$/.test(n) && !/^(mesh|group|part|body|root|scene|object|drawn|model)$/i.test(n)) return art(n.toLowerCase()); }
      for (const k of ['weld', 'bench']) if (wsStationCircles(k).some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.15)) return art(WORKSHOP_STATIONS[k].label);
      return M && M[1] < 3 ? `something beside ${art(M[0].short || M[0].name)}` : null;
    }
// What it was stopped by
function lsWhat(hit) {
      const n = hit && hit.name; if (n && n !== 'something') return `the ${String(n).replace(/^(an?|the)\s+/i, '').replace(/[:,(].*$/, '').toLowerCase()}`;
      return (hit && hit.at && lsNameAt(hit.at[0], hit.at[1], hit.by && hit.by.o)) || 'something';
    }
// A plan's reason, "to the stack: at the end: something drawn at (3.2, -14.1)", as he says it: "the red crate is in the way to the
// stack". The numbers are for the log; those of the ways outside are the world's, the others the Workshop's
function lsPlainWhy(why) {
      const parts = String(why || '').split(': '), last = parts.pop(), m = /^(.*) at \((-?[\d.]+), (-?[\d.]+)\)$/.exec(last), road = m && /^(a wall or building|something in the way|off the paved ground|ground steeper)/.test(m[1]);
      const where = parts.filter(p => !/^(where it stands|at the end|no way through)/.test(p))[0] || '', on = where && ` ${/^backing/.test(where) ? 'while ' : ''}${where}`;
      if (!m) return where ? `${last}${/^no way through/.test(last) ? on : ` (${where})`}` : last;
      if (/^(off the paved|ground steeper)/.test(m[1])) return `${/^off/.test(m[1]) ? 'the way leaves the paved ground' : 'the ground is too steep'}${on}`;
      const x = +m[2] + (road ? 0 : WORKSHOP_SITE.x), z = +m[3] + (road ? 0 : WORKSHOP_SITE.z), vague = /^(something|a wall or|what stands)/.test(m[1]), name = vague ? lsNameAt(x, z) || (/^a wall/.test(m[1]) ? 'the wall' : 'something') : m[1];
      return `${name} is in the way${on}`;
    }

// --- Its own body, measured finely ----------------------------------------------------------------------------
// js/vehiclesolid.js measures a vehicle in slices of 0.6 u and three heights: enough on a road, but indoors a slice that holds the
// forks' heels and the backrest is a block nobody drives. Here in squares of LS_FINE along and up, each as wide as what is in it;
// the body, the mast, the carriage and the load each in its own frame, measured once (the load anew when another is on it).
const LS_FINE = 0.24, lsBodies = new WeakMap();   // node -> { sign, boxes }
function* lsMeasureSteps(node, stop, unit) {
      const cells = new Map(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), B = { x: 0, z: 0, ux: 1, uz: 0 }, P = new Float64Array(48), Q = new Float64Array(48), h = LS_FINE / unit;
      node.updateWorldMatrix(true, true); inv.copy(node.matrixWorld).invert();
      const list = []; (function go(o) { if (o !== node && stop.has(o)) return; if (!o.visible || o.isSprite || o.isLight || VS_NOT.has(o.name)) return; if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position) { const mt = vsOwnMat(o); if (!(mt && (mt.blending === THREE.AdditiveBlending || (mt.transparent && mt.opacity < 0.2)))) list.push(o); } o.children.forEach(go); })(node);
      for (const o of list) {
        const e = rel.multiplyMatrices(inv, o.matrixWorld).elements.slice(), pos = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : pos.count, t = new Float64Array(9);
        for (let i = 0; i + 2 < n; i += 3) {
          if (i % 1500 === 0) yield;
          for (let k = 0; k < 3; k++) { const j = I ? I.getX(i + k) : i + k, x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j); for (let c = 0; c < 3; c++) t[k * 3 + c] = e[c] * x + e[4 + c] * y + e[8 + c] * z + e[12 + c]; }
          const a0 = Math.floor(Math.min(t[0], t[3], t[6]) / h), a1 = Math.floor(Math.max(t[0], t[3], t[6]) / h), b0 = Math.floor(Math.min(t[1], t[4], t[7]) / h), b1 = Math.floor(Math.max(t[1], t[4], t[7]) / h);
          for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
            let A = P, C = Q, m = 3; A.set(t);
            for (const [ax, lim, s] of a0 === a1 && b0 === b1 ? [] : [[0, a * h, 1], [0, (a + 1) * h, -1], [1, b * h, 1], [1, (b + 1) * h, -1]]) {
              let k = 0;
              for (let q = 0; q < m; q++) { const u = q * 3, w = ((q + 1) % m) * 3, du = (A[u + ax] - lim) * s, dw = (A[w + ax] - lim) * s; if (du >= 0) { C[k] = A[u]; C[k + 1] = A[u + 1]; C[k + 2] = A[u + 2]; k += 3; } if ((du >= 0) !== (dw >= 0)) { const f = du / (du - dw); for (let c = 0; c < 3; c++) C[k + c] = A[u + c] + (A[w + c] - A[u + c]) * f; k += 3; } }
              m = k / 3; const s2 = A; A = C; C = s2; if (!m) break;
            }
            if (!m) continue;
            const key = a * 4096 + b + 2048; let S = cells.get(key); if (!S) cells.set(key, S = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]);
            for (let q = 0; q < m; q++) for (let c = 0; c < 3; c++) { const g = A[q * 3 + c]; if (g < S[c * 2]) S[c * 2] = g; if (g > S[c * 2 + 1]) S[c * 2 + 1] = g; }
          }
        }
      }
      // (one over the other, as wide and as long, are one box)
      const out = [], keys = [...cells.keys()].sort((a, b) => a - b); let cur = null, last = NaN;
      for (const k of keys) { const S = cells.get(k); if (cur && k === last + 1 && [0, 1, 4, 5].every(i => Math.abs(cur[i] - S[i]) < 0.05 / unit)) cur[3] = S[3]; else out.push(cur = S); last = k; }
      return out;
    }
function lsParts(mesh) {   // [[node, the nodes under it that are measured by themselves]]
      const u = mesh.userData, own = ['mast', 'carriage', 'load'].map(k => u[k]).filter(o => o && o.isObject3D), stop = new Set([...own, ...['contactShadow', 'headBeam', 'cable'].map(k => u[k])]);
      return [mesh, ...own].map(n => [n, stop]);
    }
function lsSignOf(node, stop) { let n = 0, s = 0; (function go(o) { if (o !== node && stop.has(o)) return; n++; s += o.id; o.children.forEach(go); })(node); return n * 1e7 + s; }
async function lsMeasure(mesh) {   // (a little at a time, before it drives off)
      for (const [node, stop] of lsParts(mesh)) {
        const sign = lsSignOf(node, stop), had = lsBodies.get(node); if (had && had.sign === sign) continue;
        const G = lsMeasureSteps(node, stop, mesh.scale.x || 1); let r; while (!(r = G.next()).done) if (performance.now() - flSliceAt > FL_SLICE_MS) await flBreath();
        lsBodies.set(node, { sign, boxes: r.value });
      }
    }
function lsPlace(node, fx, fz, out) {   // a measured node's boxes in the world, along (fx, fz)
      const S = lsBodies.get(node); if (!S) return;
      const e = node.matrixWorld.elements;
      for (const b of S.boxes) {
        const cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, cz = (b[4] + b[5]) / 2, hx = (b[1] - b[0]) / 2, hy = (b[3] - b[2]) / 2, hz = (b[5] - b[4]) / 2;
        const on = (vx, vz) => Math.abs(e[0] * vx + e[2] * vz) * hx + Math.abs(e[4] * vx + e[6] * vz) * hy + Math.abs(e[8] * vx + e[10] * vz) * hz, h = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz, y = e[1] * cx + e[5] * cy + e[9] * cz + e[13];
        out.push({ x: e[0] * cx + e[4] * cy + e[8] * cz + e[12], z: e[2] * cx + e[6] * cy + e[10] * cz + e[14], ux: fx, uz: fz, hl: on(fx, fz), hw: on(-fz, fx), y0: y - h, y1: y + h, part: node });
      }
    }
function lsBoxes(mesh) {   // in the world, as its parts stand now
      const out = [];
      const fx = Math.cos(mesh.rotation.y), fz = -Math.sin(mesh.rotation.y);
      for (const [node] of lsParts(mesh)) { node.updateWorldMatrix(true, false); lsPlace(node, fx, fz, out); }
      return out;
    }

// --- A drive's gate ------------------------------------------------------------------------------------------
const LS_GIVE_MS = 5000;   // (what moves goes on in that time; what stands there is planned round)
const lsHeld = { n: 0, log: [] };   // (for the checks: how often a move was not made, where, by what, how deep it would have been)
// The other vehicles round it (he himself is in its seat; what moves besides is measured as it is drawn)
function lsVehicles(v, mesh) { const out = []; vsVehiclesNear(mesh.position.x, mesh.position.z, 8, new Set([v.id]), out); return { vehicles: out }; }
function lsGate(v, mesh, door, own = []) {
      const G = { stuck: 0, hit: null, k: 0 }, memo = lsMemo(), mine = [mesh, keloGroup, ...own.filter(Boolean)], at = () => ({ x: mesh.position.x, z: mesh.position.z, h: mesh.rotation.y + Math.PI / 2 });
      let from = at(), since = 0, body = null;
      G.before = () => { if (door) door.before(); from = at(); body = lsReady() ? [{ id: v.id, to: null, boxes: lsBoxes(mesh), hitch: null, pivot: null }] : null; };
      G.blocked = () => {
        if (door && door.blocked()) return true;
        const hit = typeof vsTry === 'function' && body && lsReady() ? vsTry(v, from, at(), { pieces: body, around: lsVehicles(v, mesh), drawn: lsInDrawn(mine, mesh.position.y, memo) }) : null, now = performance.now();
        if (!hit) { G.hit = null; G.stuck = 0; since = 0; return false; }
        if (!since) {
          since = now; lsHeld.n++;
          if (lsHeld.log.length < 12) lsHeld.log.push(`${hit.name === 'something' ? '' : hit.name + ' '}${hit.by ? solidPathOf(hit.by.o) + ' ' + hit.by.b.map(q => q.toFixed(1)).join(' ') : ''} deep ${hit.depth.toFixed(3)} at ${from.x.toFixed(2)} ${from.z.toFixed(2)} ${(from.h - Math.PI / 2).toFixed(2)}${hit.by && hit.by.lsBox ? ' box ' + ['x', 'z', 'hl', 'hw', 'y0', 'y1'].map(k => hit.by.lsBox[k].toFixed(2)).join(' ') : ''}`);
        }
        G.hit = hit; G.stuck = now - since;
        return true;
      };
      G.over = () => G.stuck > LS_GIVE_MS;
      return G;
    }
// --- Cranes and jibs --------------------------------------------------------------------------------------------
// The arm, its trolley, the hook and what hangs on it (rig: { root, arm, trolley, hook, load }), against the faces drawn round it:
// before() and blocked() as a drive's gate. It stops where it would come deeper into a thing than it is, and goes on when that is
// gone. After LS_GIVE_MS of standing it goes on all the same (the work never hangs on it), and that is written down (lsHeld)
const LS_ARM_SLIP = 0.03;
function lsArmGate(rig, floorY, own = []) {
      const thin = [rig.chain, rig.rope].filter(Boolean), stop = new Set([rig.trolley, rig.hook, ...thin]), nodes = [rig.arm, rig.trolley, rig.hook], G = { stuck: 0, hit: null }, memo = lsMemo(), mine = [rig.root, keloGroup, ...own.filter(Boolean)];
      for (const n of nodes) { const sign = lsSignOf(n, stop), had = lsBodies.get(n); if (!had || had.sign !== sign) { const S = lsMeasureSteps(n, stop, 1.6); let r; while (!(r = S.next()).done); lsBodies.set(n, { sign, boxes: r.value }); } }
      const deep = () => { rig.arm.updateWorldMatrix(true, true); const out = []; for (const n of nodes) { const e = n.matrixWorld.elements, L = Math.hypot(e[0], e[2]) || 1; lsPlace(n, e[0] / L, e[2] / L, out); }
        // (it is let down onto a thing: a hand's breadth at its foot is that thing's top, no side of it)
        for (const b of out) if (b.y1 - b.y0 > 0.2) b.y0 += 0.08;
        return lsInDrawn(mine, floorY, memo)(out); };
      let was = null, since = 0, free = false;
      G.before = () => { if (was === null) was = lsReady() ? deep().max : 0; };
      G.blocked = () => {
        if (!lsReady() || free) { was = null; return false; }
        const D = deep(), now = performance.now();
        if (D.max <= Math.max(LS_ARM_SLIP, was + 0.004)) { was = D.max; since = 0; G.stuck = 0; G.hit = null; return false; }
        if (!since) { since = now; lsHeld.n++; if (lsHeld.log.length < 12) lsHeld.log.push(`crane ${rig.root.name} in ${solidPathOf(D.by.o)} ${D.by.b.map(q => q.toFixed(1)).join(' ')} deep ${D.max.toFixed(3)}, was ${was.toFixed(3)}`); }
        G.hit = D; G.stuck = now - since;
        if (G.stuck > LS_GIVE_MS) { free = true; since = 0; }
        return true;
      };
      return G;
    }

// --- What he pushes -----------------------------------------------------------------------------------------------
// The hand truck, cylinder cart, pallet truck or barrow with its goods goes where he goes (js/pushtools.js pushFollow): right after the
// last check on him (js/scene.js) the same for it. Would it come deeper into a thing drawn there, his step is taken back, both stand,
// and his route goes on from there (js/pushroute.js R.before). The last straight up to its goods is not held: they are to touch
const LS_CART_BRUSH = 0.06;
const lsCart = { at: null, job: null, node: null, since: 0, free: false, memo: lsMemo() };
function lsCartFrame() {
      const C = lsCart, M = typeof pushHeld !== 'undefined' ? pushHeld : null, p = keloGroup.position, trip = typeof indoorTrip !== 'undefined' && indoorTrip.active, now = { x: p.x, z: p.z, h: keloGroup.rotation.y };
      const last = C.at; C.at = M && M.tilt ? now : null;
      if (!M && C.memo.room) C.memo = lsMemo();
      if (!M || !M.tilt || !last || trip || state.riding || !lsReady() || typeof vsMoved !== 'function') return false;
      const dh = Math.atan2(Math.sin(now.h - last.h), Math.cos(now.h - last.h)), d = Math.hypot(now.x - last.x, now.z - last.z);
      if ((d < 1e-5 && Math.abs(dh) < 1e-5) || d > 1) return false;
      // (its shape, measured a few milliseconds a frame when it is another one or carries something else)
      const T = M.tilt, none = lsCart.none || (lsCart.none = new Set()), sign = lsSignOf(T, none), had = lsBodies.get(T);
      if (!had || had.sign !== sign) {
        if (!C.job || C.node !== T || C.sign !== sign) { C.node = T; C.sign = sign; T.updateWorldMatrix(true, true); C.job = lsMeasureSteps(T, none, Math.hypot(...T.matrixWorld.elements.slice(0, 3)) || 1); }
        const t0 = performance.now(); let r; do r = C.job.next(); while (!r.done && performance.now() - t0 < 2);
        if (r.done) { lsBodies.set(T, { sign, boxes: r.value }); C.job = null; }
        return false;
      }
      if (typeof pushRoute !== 'undefined' && pushRoute && pushRoute.fixed) return false;
      const out = []; T.updateWorldMatrix(true, true); lsPlace(T, Math.sin(M.ry), Math.cos(M.ry), out);
      const seen = lsInDrawn([M.group, ...(M.goods && M.goods.group ? [M.goods.group] : []), ...solidOwn()], keloFloorAt(p.x, p.z), C.memo), piece = [{ id: null, to: null, boxes: out, hitch: null, pivot: null }], D = seen(vsMoved(piece, last, now).flat());
      const here = seen(out).max;
      // (no deeper than where it first touched: from step to step it crept in by a hair each time, and past 8 cm, where the gauge ends, nothing held it any more, BUG-805)
      C.was = here < 0.004 ? null : Math.min(C.was === null || C.was === undefined ? here : C.was, here);
      if (D.max <= LS_ARM_SLIP || D.max <= (C.was || 0) + 0.004) { C.since = 0; C.free = false; return false; }
      if (C.free && D.max <= LS_CART_BRUSH) return false;
      const t = performance.now(); if (!C.since) { C.since = t; lsHeld.n++; if (lsHeld.log.length < 12) lsHeld.log.push(`${M.key} in ${solidPathOf(D.by.o)} ${D.by.b.map(q => q.toFixed(1)).join(' ')} deep ${D.max.toFixed(3)} at ${now.x.toFixed(2)} ${now.z.toFixed(2)}`); }
      // (his work never hangs on a hair: after a while he may brush a thing, never go through it. Let go altogether, the roller went 45 cm deep through the railway and the parked
      // barrow, BUG-805. What holds him goes on his planner's map then, unless it is goods he moves about himself, and his way is looked for anew: round it, or back)
      if (t - C.since > LS_GIVE_MS) { C.free = true; if (D.max <= LS_CART_BRUSH) { C.since = 0; return false; } C.since = t; if (typeof solidYardKnow === 'function' && D.by && !(typeof heavyThings !== 'undefined' && heavyThings.some(H => solidIsOwn(D.by.o, [H.group])))) solidYardKnow(D.by); if (typeof pushRoute !== 'undefined') pushRoute = null; }
      p.x = last.x; p.z = last.z; keloGroup.rotation.y = last.h; state.botPos.x = last.x; state.botPos.z = last.z; state.botRotY = keloMotion.heading = last.h; keloMotion.speed = 0;
      C.at = last;
      return true;
    }

// The same fine measure for the drives a script makes on the yard (js/vehiclesolid.js vsClock): in to a pallet, back from it, where
// the squares of 16 cm took the pallet's edge for something in the way and it stood there a quarter of a minute (own: that pallet)
async function lsClockOpts(v, own = []) {
      const mesh = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (!mesh || !FORKLIFT_RE.test(v.name || '') || !lsReady()) return undefined;
      await lsMeasure(mesh);
      const mine = [mesh, keloGroup, ...own.filter(Boolean)], memo = lsMemo();
      return { get pieces() { return [{ id: v.id, to: null, boxes: lsBoxes(mesh), hitch: null, pivot: null }]; }, get around() { return lsVehicles(v, mesh); }, drawn: body => lsInDrawn(mine, mesh.position.y, memo)(body) };
    }
// Is there room in what is drawn for the truck, with a load on its forks and pad all round, at each of those poses of its origin in
// the world? (a way outside it is to be sure of beforehand: the lists of obstacles know a tree's trunk, not the bough at its mast's height)
async function lsRoomAt(v, poses, pad = 0.12) {
      const mesh = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id]; if (!mesh || !lsReady()) return true;
      await lsMeasure(mesh);
      const c = Math.cos(mesh.rotation.y), s = Math.sin(mesh.rotation.y), p = mesh.position, H = FL_SIZE.loadHalf, own = [mesh, keloGroup, typeof megaPallet !== 'undefined' && megaPallet ? megaPallet.obj : null].filter(Boolean);
      const body = lsBoxes(mesh).filter(b => !b.part || b.part !== mesh.userData.load).map(b => ({ u: (b.x - p.x) * c - (b.z - p.z) * s, w: (b.x - p.x) * s + (b.z - p.z) * c, y0: b.y0 - p.y, y1: b.y1 - p.y, hl: b.hl, hw: b.hw }));
      body.push({ u: FL_SIZE.load, w: 0, y0: 0.2, y1: LS_LOAD_H, hl: H.x, hw: H.z });
      for (const q of poses) {
        const f = flFwd(q.ry), g = flSide(q.ry), y = getIslandGroundHeight(q.x, q.z);
        const at = body.map(b => ({ x: q.x + f.x * b.u + g.x * b.w, z: q.z + f.z * b.u + g.z * b.w, ux: f.x, uz: f.z, hl: b.hl + pad, hw: b.hw + pad, y0: y + b.y0, y1: y + b.y1 }));
        if (lsInDrawn(own, y)(at).max > 0) return false;
        if (performance.now() - flSliceAt > FL_SLICE_MS) await flBreath();
      }
      return true;
    }
function solidPathOf(o) { const n = []; while (o && n.length < 4) { if (o.name) n.unshift(o.name); o = o.parent; } return n.join('/') || 'unnamed'; }

// --- For the planner ------------------------------------------------------------------------------------------
// Tiles of small squares, a bit for each band of height over the floor there; pallets and skids are left out (they come and go:
// asked one by one below), so is everything on wheels (the planner has its own list of that)
const lsTiles = new Map();   // key -> { sign, cells, any }
function lsPalletOf(o) { let p = null; while (o) { if (o.userData && (o.userData.flPallet || o.userData.isPallet)) p = o; o = o.parent; } return p; }   // (the outermost: with all that stands on it)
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
      const cells = T.cells, K = 8, low = Array.from({ length: K * K }, (_, i) => (lsInside(x0 + (i % K + 0.5) * LS_TILE / K, z0 + (Math.floor(i / K) + 0.5) * LS_TILE / K) ? LS_HIGH[0] : LS_KERB));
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
              const N = solidNearest(t, x0 + (u + 0.5) * LS_CELL, z0 + (w + 0.5) * LS_CELL, y + (q ? LS_HIGH[q] : low[Math.floor(w * K / LS_N) * K + Math.floor(u * K / LS_N)]), y + LS_HIGH[q + 1]);
              if (!N) { if (q) break; continue; }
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
        if (lsGone(p) || !solidShown(p) || solidVehicle(p)) continue;
        p.updateWorldMatrix(true, true); inv.copy(p.matrixWorld).invert(); B.makeEmpty();
        p.traverse(o => { if (o.isMesh && o.geometry && solidThere(o)) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.union(P.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); } });
        if (B.isEmpty()) continue;
        const e = p.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]); B.getCenter(c).applyMatrix4(p.matrixWorld); B.getSize(d).multiplyScalar(k / 2);
        const L = Math.hypot(e[0], e[2]) || 1;
        out.push({ px: e[12], pz: e[14], x: c.x, z: c.z, ux: e[0] / L, uz: e[2] / L, hl: d.x, hw: d.z, y0: c.y - d.y, y1: c.y + d.y });
      }
      return out;
    }
// A load as it is drawn, wider or longer than its pallet: [u0, u1, half width] in the truck's frame when it is taken at pose q
// (Workshop frame), for FL_LOAD_EXTRA (js/forklift.js); null when the pallet's own size covers it
function lsLoadRect(load, q) {
      if (typeof lsPalletOf !== 'function' || !load || !load.isObject3D) return null;
      const S = WORKSHOP_SITE, f = flFwd(q.ry), sd = flSide(q.ry), B = new THREE.Box3(), P = new THREE.Vector3(), H = FL_SIZE.loadHalf; let u0 = Infinity, u1 = -Infinity, w = 0;
      load.updateWorldMatrix(true, true);
      load.traverse(o => { if (!o.isMesh || !o.geometry || !solidThere(o)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.copy(o.geometry.boundingBox); for (let i = 0; i < 8; i++) { P.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).applyMatrix4(o.matrixWorld); const dx = P.x - S.x - q.x, dz = P.z - S.z - q.z, u = dx * f.x + dz * f.z; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w = Math.max(w, Math.abs(dx * sd.x + dz * sd.z)); } });
      return u1 > u0 && (u0 < FL_SIZE.load - H.x - 0.05 || u1 > FL_SIZE.load + H.x + 0.05 || w > H.z + 0.05) ? [Math.max(u0, FL_SIZE.bodyFront), u1, w] : null;
    }
// The floor under a world point where the forklift drives: a hall's slab, the paving's top, the ground
function lsFloorAt(wx, wz) {
      const H = typeof NORTH_HANGAR !== 'undefined' ? NORTH_HANGAR : null;
      if (H && Math.abs(wx - H.x) < H.w / 2 && Math.abs(wz - H.z) < H.d / 2) return WORKSHOP_PAD_Y + 0.12;
      if (typeof workshopAreaAt === 'function' && workshopAreaAt(wx, wz)) return wsGroup.position.y + WS_F1;
      const slab = typeof inNorthBuilding === 'function' && inNorthBuilding(wx, wz) ? WORKSHOP_PAD_Y + NORTH_BUILDING.floors[0] : typeof workshopSlabTopAt === 'function' ? workshopSlabTopAt(wx, wz) : null;
      return slab !== null ? Math.max(slab, getIslandGroundHeight(wx, wz)) : getIslandGroundHeight(wx, wz);
    }
let lsTake = null;   // where this run picks its load up (world): that one is on the forks from there on, not in the way of any leg (flLegIn)
function lsTaking(pick) { const a = pick && flLoadAt(pick); lsTake = a ? { x: WORKSHOP_SITE.x + a.x, z: WORKSHOP_SITE.z + a.z } : null; }
// hit(q) for one leg of the forklift's way (poses in the Workshop's frame): null, or what is in the way in words. The pallet it
// takes, or has just set down, is not in its way there; one that stands where it brings its load is: the place is taken.
function lsLeg(from, to, loaded, floorY = null) {
      if (!lsReady() || typeof WORKSHOP_SITE === 'undefined') return () => null;
      const S = WORKSHOP_SITE, f0 = lsFloorCache(), ends = (loaded ? [from] : [from, to]).filter(Boolean).map(p => { const a = flLoadAt(p); return { x: S.x + a.x, z: S.z + a.z }; });
      if (lsTake) ends.push(lsTake);
      const pal = lsPallets().filter(p => !ends.some(e => Math.hypot(e.x - p.px, e.z - p.pz) < 1.1));
      const rects = [[FL_SIZE.back, FL_SIZE.bodyFront, FL_SIZE.halfW, LS_FOOT, LS_HIGH[4], 15], [FL_SIZE.bodyFront, FL_SIZE.forkTip, FL_SIZE.forkHalfW, LS_FOOT, 0.5, 1]];
      if (loaded) flLoadedRects().forEach(([a, b, h]) => rects.push([a, b, h, 0.2, LS_LOAD_H, 7]));
      const at = (q, only) => {
        const f = flFwd(q.ry), sd = flSide(q.ry), w = { x: S.x + q.x, z: S.z + q.z }, y = Number.isFinite(floorY) ? floorY : f0(w.x, w.z);
        for (const [u0, u1, hw, lo, hi, bits] of rects) {
          const M = LS_ROOM, h = only ? null : lsRect(w, f, sd, u0 - M, u1 + M, hw + M, bits, y);
          if (h) return `something drawn at (${(h.x - S.x).toFixed(1)}, ${(h.z - S.z).toFixed(1)})`;
          const u = (u0 + u1) / 2, box = { x: w.x + f.x * u, z: w.z + f.z * u, ux: f.x, uz: f.z, hl: (u1 - u0) / 2, hw };
          // (one up on the racking's beam: up there only the mast reaches out, not the backrest and the forks)
          const mast = u1 === FL_SIZE.bodyFront ? { ...box, x: w.x + f.x * (u0 + LS_MAST) / 2, z: w.z + f.z * (u0 + LS_MAST) / 2, hl: (LS_MAST - u0) / 2 } : box;
          for (const p of pal) if (p.y0 < y + hi && p.y1 > y + lo && (p.y0 > y + 1.8 ? vsInto(mast, p, 0.03) : vsInto(box, p, M)) > 0) return `what stands on its pallet at (${(p.x - S.x).toFixed(1)}, ${(p.z - S.z).toFixed(1)})`;
        }
        return null;
      };
      // (an end that is itself closer than that to something built, its charger, a place between machines: there it may be. To what
      // stands on a pallet there, never: the place is taken)
      const near = [from, to].filter(p => p && at(p));
      return q => at(q, near.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 0.8 && Math.abs(Math.sin((p.ry - q.ry) / 2)) < 0.03));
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
