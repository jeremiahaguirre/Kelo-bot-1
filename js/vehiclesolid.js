// The last check before a vehicle moves (BUG-233): its whole drawn body, with what it carries, tows or has on its hitch, against
// everything solid that stands there now. One place for all of them: the driving (keloLocomote is wrapped here, so a planned
// manoeuvre, the plain driving and what pushes a vehicle about all pass it) and every move a script makes (vsClock, vsMayMove).
//   vsBoxes(v)            what is drawn of it as boxes in its own frame, a slice every 0.6 u, a boom or a bed at the angle it has now
//   vsTry(v, from, to)    null when it may move so, or what is in the way. It never goes deeper into anything than it is; one that
//                         stands in something (an old save, a thing set down there) may always move out of it
//   vsClock(v, ms, pose)  a script's clock that stands still while the way to its next pose is not free
const VS_SLICE = 0.6, VS_LOW = 0.25, VS_BANDS = [1.5, 3, 8], VS_PAD = 0.05;
// (parts that move against the body: each measured in its own frame)
const VS_PARTS = ['bed', 'boom', 'stick', 'bucket', 'house', 'mast', 'carriage', 'lift', 'liftReach', 'trailer', 'deck_ext1', 'deck_ext2', 'ramps', 'ramp', 'header', 'hitch', 'blade', 'front', 'screed', 'chute', 'rotor', 'tailRotor', 'oarL', 'oarR'];
const VS_NOT = new Set(['door', 'contactShadow', 'headBeam', 'cable', 'vglb:ctl_link_low', 'vglb:ctl_link_lift', 'vglb:ctl_link_rod', 'vglb:ctl_link_top']);   // (ctl_link_*: a tractor's bare three-point links, drawn up out of the way: the room to turn is the machine's own, js/farmhitch.js)
const vsShapes = {};   // vehicle id -> { m, n, parts: [{ node, boxes }], key, out }
const vsM = typeof THREE !== 'undefined' ? new THREE.Matrix4() : null, vsM2 = typeof THREE !== 'undefined' ? new THREE.Matrix4() : null;
function vsMeshOf(id) { return id === 'bowser' ? (typeof fuelDepotBowser !== 'undefined' ? fuelDepotBowser : null) : vehicleMeshes[id] || null; }
// From a part's own frame to the vehicle's, worked out from where the parts are set now (the drawn matrices are a frame old)
function vsRel(node, root, out) {
      out.identity();
      for (let o = node; o && o !== root; o = o.parent) { vsM2.compose(o.position, o.quaternion, o.scale); out.premultiply(vsM2); }
      return out;
    }
// The drawn triangles of one mesh into slices along x and bands of height: slot -> [x0, x1, y0, y1, z0, z1]
// (over 8 u by itself: nothing that drives is that high. The balloon's burner frame and its envelope were one box, 27 u wide from 2 m over the
// ground up, and the loaded low-loader stood 18 u from the basket against nothing, BUG-572)
const VS_BAND_N = VS_BANDS.length + 1, vsBandOf = y => { let i = 0; while (i < VS_BANDS.length && y >= VS_BANDS[i]) i++; return i; };
function vsAddMesh(o, rel, slots, up) {
      const g = o.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, e = rel.elements, q = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i + 2 < n; i += 3) {
        for (let k = 0; k < 3; k++) {
          const j = I ? I.getX(i + k) : i + k, x = P.getX(j), y = P.getY(j), z = P.getZ(j);
          q[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        }
        const y0 = Math.min(q[1], q[4], q[7]), y1 = Math.max(q[1], q[4], q[7]);
        if (y1 + up < VS_LOW) continue;
        const a = Math.floor(Math.min(q[0], q[3], q[6]) / VS_SLICE), b = Math.floor(Math.max(q[0], q[3], q[6]) / VS_SLICE);
        const b0 = vsBandOf(y0 + up), b1 = vsBandOf(y1 + up);
        for (let s = a; s <= b; s++) {
          // (the triangle cut to this slice: its corners inside it and where its edges cross the slice's two faces)
          const lo = s * VS_SLICE, hi = lo + VS_SLICE;
          let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
          const add = (x, z) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
          for (let k = 0; k < 3; k++) {
            const u = k * 3, w = ((k + 1) % 3) * 3, ax = q[u], bx = q[w];
            if (ax >= lo - 1e-9 && ax <= hi + 1e-9) add(ax, q[u + 2]);
            if (ax !== bx) for (const c of [lo, hi]) { const t = (c - ax) / (bx - ax); if (t > 0 && t < 1) add(c, q[u + 2] + (q[w + 2] - q[u + 2]) * t); }
          }
          if (x0 > x1) continue;
          for (let y = b0; y <= b1; y++) {
            const key = s * VS_BAND_N + y, S = slots.get(key);
            const lo2 = y === 0 ? y0 : Math.max(y0, VS_BANDS[y - 1] - up), hi2 = y === VS_BAND_N - 1 ? y1 : Math.min(y1, VS_BANDS[y] - up);
            if (!S) slots.set(key, [x0, x1, lo2, hi2, z0, z1]);
            else { if (x0 < S[0]) S[0] = x0; if (x1 > S[1]) S[1] = x1; if (lo2 < S[2]) S[2] = lo2; if (hi2 > S[3]) S[3] = hi2; if (z0 < S[4]) S[4] = z0; if (z1 > S[5]) S[5] = z1; }
          }
        }
      }
    }
// Slices next to each other that are as wide are one box
function vsJoin(slots) {
      const out = [];
      for (let y = 0; y < VS_BAND_N; y++) {
        let cur = null;
        for (const k of [...slots.keys()].filter(q => ((q % VS_BAND_N) + VS_BAND_N) % VS_BAND_N === y).sort((a, b) => a - b)) {
          const b = slots.get(k);
          if (cur && k - cur.k === VS_BAND_N && Math.abs(cur.b[4] - b[4]) < 0.08 && Math.abs(cur.b[5] - b[5]) < 0.08) { cur.k = k; cur.b = [Math.min(cur.b[0], b[0]), Math.max(cur.b[1], b[1]), Math.min(cur.b[2], b[2]), Math.max(cur.b[3], b[3]), Math.min(cur.b[4], b[4]), Math.max(cur.b[5], b[5])]; out[out.length - 1] = cur.b; }
          else { cur = { k, b: b.slice() }; out.push(cur.b); }
        }
      }
      return out;
    }
// (as it is made, not as the camera has faded it: the hay wagon was measured with its deck at 8 %, kept without one, and stood in the sprayer with it)
function vsOwnMat(o) { const f = typeof fcamFades !== 'undefined' && fcamFades.get(o), m = f && o.material === f.copy ? f.own : o.material; return Array.isArray(m) ? m[0] : m; }
function vsMeasure(m) {
      if (!m.isObject3D) return [];
      const u = m.userData || {}, nodes = new Map([[m, new Map()]]);
      VS_PARTS.forEach(k => { const o = u[k]; if (o && o.isObject3D) nodes.set(o, new Map()); });
      const skip = new Set([...VS_NOT].map(k => u[k]).filter(o => o && o.isObject3D)), ups = new Map(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
      for (const o of nodes.keys()) ups.set(o, vsRel(o, m, inv).elements[13]);
      const go = (o, part) => {
        if (o.visible === false || skip.has(o) || o.isSprite || o.isLight || VS_NOT.has(o.name)) return;
        if (nodes.has(o)) part = o;
        if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position) {
          const mt = vsOwnMat(o);
          if (!(mt && (mt.blending === THREE.AdditiveBlending || (mt.transparent && mt.opacity < 0.2)))) vsAddMesh(o, vsRel(o, part, rel), nodes.get(part), ups.get(part));
        }
        for (const c of o.children || []) go(c, part);
      };
      go(m, m);
      return [...nodes].map(([node, slots]) => ({ node, boxes: vsJoin(slots) })).filter(p => p.boxes.length);
    }
function vsMeshCount(m) { let n = 0; if (typeof m.traverse === 'function') m.traverse(o => { if (o.isMesh && o.visible) n++; }); return n; }
// Its boxes in its own frame, as its parts stand now: [{ x, z, ux, uz, hl, hw, y0, y1, part }] (part: the node it belongs to)
function vsBoxes(id, m) {
      let S = vsShapes[id];
      const now = performance.now();
      // (its model comes in after its stand-in: looked at again now and then)
      if (S && S.m === m && now - S.at > (now - S.born < 60000 || !S.parts.length || state.riding === id ? 1500 : 5000)) { S.at = now; if (!S.parts.length || vsMeshCount(m) !== S.n) S = null; }   // (measured before anything of it was drawn: an empty body is not kept, the farm's grain truck had none for good)
      if (!S || S.m !== m) S = vsShapes[id] = { m, n: vsMeshCount(m), at: now, born: now, parts: vsMeasure(m), key: null, out: null, r: 0 };
      // (how its parts stand: numbers side by side with the last ones. Written out as text it was a fifth of what a drive cost here)
      const K = S.key || (S.key = []); let same = Boolean(S.out), k = 0;
      const is = (q, d) => { if (!(Math.abs(q - K[k]) < d)) { K[k] = q; same = false; } k++; };
      for (const p of S.parts) if (p.node !== m) { const r = p.node.rotation, q = p.node.position; is(r.x, 5e-4); is(r.y, 5e-4); is(r.z, 5e-4); is(q.x, 5e-3); is(q.y, 5e-3); is(q.z, 5e-3); }
      if (same) return S;
      S.out = []; S.r = 0;
      const sc = (m.scale && m.scale.x) || 1;
      for (const p of S.parts) {
        const e = vsRel(p.node, m, vsM).elements, L = Math.hypot(e[0], e[2]);
        // (the way it faces, on the ground; a part standing on end keeps the vehicle's)
        const ux = L > 0.05 ? e[0] / L : 1, uz = L > 0.05 ? e[2] / L : 0;
        for (const b of p.boxes) {
          const cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, cz = (b[4] + b[5]) / 2, hx = (b[1] - b[0]) / 2, hy = (b[3] - b[2]) / 2, hz = (b[5] - b[4]) / 2;
          const X = e[0] * cx + e[4] * cy + e[8] * cz + e[12], Y = e[1] * cx + e[5] * cy + e[9] * cz + e[13], Z = e[2] * cx + e[6] * cy + e[10] * cz + e[14];
          const on = (vx, vz) => Math.abs(e[0] * vx + e[2] * vz) * hx + Math.abs(e[4] * vx + e[6] * vz) * hy + Math.abs(e[8] * vx + e[10] * vz) * hz;
          const h = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz, hl = on(ux, uz) * sc, hw = on(-uz, ux) * sc;
          S.out.push({ x: X * sc, z: Z * sc, ux, uz, hl, hw, y0: (Y - h) * sc, y1: (Y + h) * sc, part: p.node });
          S.r = Math.max(S.r, Math.hypot(X, Z) * sc + Math.hypot(hl, hw));
        }
      }
      return S;
    }
// The same with the farm tool on its hitch (js/farm.js farmToolOn), which is no vehicle of its own: { out, size } (size: its outline with the tool, or
// null without one). Only the tractor was looked at: the drill went up to 3 m through the fuel tank, the disc through the farmhouse (2026-12-24)
function vsWithTool(id, m) {
      const S = vsBoxes(id, m), t = typeof farmToolOn === 'function' ? farmToolOn(id) : null;
      if (!t) return { out: S.out, size: null };
      const W = S.withTool; if (W && W.of === S.out && W.boxes === t.boxes && Math.abs(W.x - t.x) + Math.abs(W.z - t.z) < 0.02) return W;
      const out = S.out.concat(t.boxes.map(b => ({ ...b, x: b.x + t.x, z: b.z + t.z, part: m }))); let x0 = Infinity, x1 = -Infinity, half = 0;
      for (const b of out) { const ex = Math.abs(b.ux) * b.hl + Math.abs(b.uz) * b.hw, ez = Math.abs(b.uz) * b.hl + Math.abs(b.ux) * b.hw; x0 = Math.min(x0, b.x - ex); x1 = Math.max(x1, b.x + ex); half = Math.max(half, Math.abs(b.z) + ez); }
      return (S.withTool = { of: S.out, boxes: t.boxes, x: t.x, z: t.z, out, size: { len: x1 - x0, half, cx: (x0 + x1) / 2 } });
    }
// Its widest and its ends as drawn, in its own frame: { x0, x1, half } (the planners' size: js/driving.js drvSize)
function vsExtent(id, m) {
      let x0 = Infinity, x1 = -Infinity, half = 0;
      for (const b of vsBoxes(id, m).out) {
        const ex = Math.abs(b.ux) * b.hl + Math.abs(b.uz) * b.hw, ez = Math.abs(b.uz) * b.hl + Math.abs(b.ux) * b.hw;
        x0 = Math.min(x0, b.x - ex); x1 = Math.max(x1, b.x + ex); half = Math.max(half, Math.abs(b.z) + ez);
      }
      return x0 < x1 ? { x0, x1, half } : null;
    }

// --- Boxes in the world, and how deep one is in another --------------------------------------------------
function vsPlace(boxes, x, y, z, a) {   // (a: rotation.y; its nose is local +x, on (cos a, -sin a))
      const c = Math.cos(a), s = Math.sin(a);
      return boxes.map(b => ({ x: x + c * b.x + s * b.z, z: z - s * b.x + c * b.z, ux: c * b.ux + s * b.uz, uz: -s * b.ux + c * b.uz, hl: b.hl, hw: b.hw, y0: y + b.y0, y1: y + b.y1, own: y, part: b.part }));   // (own: what it stands on, vsInDrawn)
    }
// Two turned boxes on the ground: how far one is in the other, the shortest way out (0 or less: apart)
function vsInto(a, b, pad) {
      const dx = b.x - a.x, dz = b.z - a.z;
      const reach = a.hl + a.hw + b.hl + b.hw + pad;
      if (dx > reach || dx < -reach || dz > reach || dz < -reach) return 0;
      const c = Math.abs(a.ux * b.ux + a.uz * b.uz), s = Math.abs(a.ux * b.uz - a.uz * b.ux);
      let d = a.hl + pad + b.hl * c + b.hw * s - Math.abs(dx * a.ux + dz * a.uz); if (d <= 0) return 0;
      d = Math.min(d, a.hw + pad + b.hl * s + b.hw * c - Math.abs(-dx * a.uz + dz * a.ux)); if (d <= 0) return 0;
      d = Math.min(d, b.hl + (a.hl + pad) * c + (a.hw + pad) * s - Math.abs(dx * b.ux + dz * b.uz)); if (d <= 0) return 0;
      d = Math.min(d, b.hw + (a.hl + pad) * s + (a.hw + pad) * c - Math.abs(-dx * b.uz + dz * b.ux));
      return Math.max(0, d);
    }
function vsIntoRound(a, o, pad) {
      const dx = o.x - a.x, dz = o.z - a.z, lx = Math.abs(dx * a.ux + dz * a.uz) - a.hl - pad, lz = Math.abs(-dx * a.uz + dz * a.ux) - a.hw - pad;
      if (lx > o.r || lz > o.r) return 0;
      const out = Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
      return Math.max(0, o.r - (out > 0 ? out : Math.max(lx, lz)));
    }

// --- What stands there now --------------------------------------------------------------------------------
// All that hangs together with it: what it carries, tows, has on its chain or its hitch, or is carried by. [{ id, to, rigid }], itself first
function vsTogether(id) {
      const pairs = [], of = o => (o && typeof o === 'object' ? o.id : o), pair = (a, b, how) => { a = of(a); b = of(b); if (a && b && a !== b) pairs.push([a, b, how]); };
      if (typeof maintTow !== 'undefined' && maintTow && maintTow.tow && maintTow.v) pair(maintTow.tow, maintTow.v, 'tow');
      for (const w of state.vehicles || []) if (typeof w.load === 'string' && w.load) pair(w, w.load, 'deck');
      if (typeof llLive !== 'undefined' && llLive.size) { const rig = (state.vehicles || []).find(q => q.kind === 'lowloader' && (typeof llAnim === 'undefined' || llAnim[q.id])); if (rig) for (const c of llLive) pair(rig, c, 'deck'); }
      const t = state.tripState;
      if (t) { if (t.hitch) pair(t.hitch.tow, t.hitch.trailer, 'hitch'); for (const k in t.loads || {}) pair(k, t.loads[k], 'on'); if (typeof tripRig !== 'undefined') { if (tripRig.slide && tripRig.slide.cargoId) for (const w of state.vehicles || []) if (w.kind === 'trailer') pair(w, tripRig.slide.cargoId, 'on'); if (tripRig.ramp && tripRig.ramp.cargoId) for (const w of state.vehicles || []) if (w.kind === 'trailer') pair(w, tripRig.ramp.cargoId, 'on'); } }
      if (typeof fuelBowserTow !== 'undefined' && fuelBowserTow) pair(fuelBowserTow, 'bowser', 'bowser');
      const out = [{ id, to: null, how: '' }];
      for (let i = 0; i < out.length; i++) for (const [a, b, how] of pairs) {
        if (a === out[i].id && !out.some(q => q.id === b)) out.push({ id: b, to: a, how });
        else if (b === out[i].id && !out.some(q => q.id === a)) out.push({ id: a, to: b, how });
      }
      return out;
    }
// Vehicles, aircraft, boats, trailers, the fuel trailer: where they are drawn, or (not drawn now) where they stand
function vsVehiclesNear(x, z, r, own, out) {
      const add = (id, name, at, moving) => {
        if (own.has(id)) return;
        const m = vsMeshOf(id), drawn = m && m.parent && m.visible !== false, S = m ? vsBoxes(id, m) : null;
        const px = drawn ? m.position.x : at && at.x, pz = drawn ? m.position.z : at && at.z;
        if (!Number.isFinite(px) || !Number.isFinite(pz)) return;
        const R = S ? S.r : 4;
        if (Math.abs(px - x) > r + R || Math.abs(pz - z) > r + R) return;
        const a = drawn ? m.rotation.y : (at && at.rotY) || 0, y = drawn ? m.position.y : getIslandGroundHeight(px, pz);
        const boxes = S ? vsPlace(S.out, px, y, pz, a) : [{ x: px, z: pz, ux: Math.cos(a), uz: -Math.sin(a), hl: 3.5, hw: 1.4, y0: y, y1: y + 3 }];
        out.push({ id, name, moving, boxes });
      };
      const moves = id => state.riding === id || (typeof llLive !== 'undefined' && llLive.has(id)) || (typeof vsScripted !== 'undefined' && vsScripted.has(id));
      for (const v of state.vehicles || []) add(v.id, v.name, v, moves(v.id));
      add('bowser', 'the fuel trailer', null, false);
    }

// --- What is drawn, at the heights a vehicle has -----------------------------------------------------------
// No list of its own: a cache of js/solid.js's index of the drawn things. The still ones are drawn into squares of VS_CELL, a tile
// of VS_TILE at a time, one bit for each band of height over the ground there (narrow ones up
// where a truck's top passes under a chute, a beam or a lamp's arm); made anew when a thing over a tile came, went or
// was moved. A slab it drives on (flat and wide, no higher than a step) is ground, not a thing in the way.
const VS_CELL = 0.25, VS_TILE = 8, VS_N = VS_TILE / VS_CELL, VS_HIGH = [0.45, 1.5, 3, 3.8, 4.6, 5.2, 5.8, 6.4, 7.2], VS_Q = VS_HIGH.length - 1, VS_TOP = VS_HIGH[VS_Q], VS_STILL = 240;
const vsMap = { tiles: new Map(), job: null, jobKey: 0, ask: [], at: 0, ver: 0, round: false, rest: 0, ride: false, gone: 0, asked: -1e9 };
const vsKey = (i, j) => i * 100003 + j;
function vsIsSlab(r) { const b = r.b; return b[4] - b[1] < 0.3 && Math.min(b[3] - b[0], b[5] - b[2]) > 2.5; }
function vsVehicleMesh(o) { while (o) { if (o.userData && o.userData.vsVehicle) return true; o = o.parent; } return false; }
// (pushedOver: a thing any machine pushes over as it drives, the survey stakes of a road, js/roadworks.js: nothing to stop at or drive round. The
// dozer sent to clear the road stood still at the first lath, BUG-572)
function vsRecsOver(x0, z0, x1, z1, g) {
      const out = new Set(), C = SOLID.CELL;
      for (let a = Math.floor(x0 / C); a <= Math.floor((x1 - 1e-6) / C); a++) for (let b = Math.floor(z0 / C); b <= Math.floor((z1 - 1e-6) / C); b++) {
        const L = solid.grid.get(a * 100003 + b);
        if (L) for (const r of L) if (!out.has(r) && r.b[0] < x1 && r.b[3] > x0 && r.b[2] < z1 && r.b[5] > z0 && r.b[1] < g + VS_TOP && r.b[4] > g + VS_HIGH[0] && !r.o.userData.pushedOver && !vsIsSlab(r) && solidShown(r.o) && !vsVehicleMesh(r.o)) out.add(r);
      }
      return out;
    }
// (what stood still for a while; the rest is looked at as it stands at that moment, vsMoversNear)
// (a building set down while the game starts moves once: it is on the map at once, vsMoversNear leaves out what is that wide)
const VS_WIDE = 12;
function vsStill(r) { return solid.frames - r.moved > VS_STILL || r.b[3] - r.b[0] > VS_WIDE || r.b[5] - r.b[2] > VS_WIDE; }
// (a barrier that opens for vehicles, userData.opensForVehicles: never a reason to plan another way; it waits for it where it stands,
// vsMoversNear. Doors for a man on foot are as solid as the wall they are in)
function vsDoorway(r) { for (let o = r.o; o; o = o.parent) if (o.userData && o.userData.opensForVehicles) return true; return false; }
function* vsTileSteps(i, j, recs) {
      const x0 = i * VS_TILE, z0 = j * VS_TILE, W = 2, cells = new Uint8Array(VS_N * VS_N);
      for (let a = x0; a < x0 + VS_TILE; a += W) for (let b = z0; b < z0 + VS_TILE; b += W) {
        const g = getIslandGroundHeight(a + W / 2, b + W / 2);
        for (const r of recs) {
          if (r.b[0] > a + W || r.b[3] < a || r.b[2] > b + W || r.b[5] < b) continue;
          solidTriangles(r, a, g + VS_HIGH[0], b, a + W, g + VS_TOP, b + W, t => {
            const lo = Math.min(t[1], t[4], t[7]) - g, hi = Math.max(t[1], t[4], t[7]) - g;
            const u0 = Math.max(0, Math.floor((Math.max(a, Math.min(t[0], t[3], t[6])) - x0) / VS_CELL)), u1 = Math.floor((Math.min(a + W - 1e-6, Math.max(t[0], t[3], t[6])) - x0) / VS_CELL);
            const v0 = Math.max(0, Math.floor((Math.max(b, Math.min(t[2], t[5], t[8])) - z0) / VS_CELL)), v1 = Math.floor((Math.min(b + W - 1e-6, Math.max(t[2], t[5], t[8])) - z0) / VS_CELL);
            for (let q = 0; q < VS_Q; q++) {
              if (hi < VS_HIGH[q] || lo > VS_HIGH[q + 1]) continue;
              for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) {
                const k = v * VS_N + u; if (cells[k] & (1 << q)) continue;
                const N = solidNearest(t, x0 + (u + 0.5) * VS_CELL, z0 + (v + 0.5) * VS_CELL, g + VS_HIGH[q], g + VS_HIGH[q + 1]);
                if (!N) break;
                if (N.d < VS_CELL * 0.6) cells[k] |= 1 << q;
              }
            }
          });
          yield;
        }
      }
      let any = 0; for (const c of cells) any |= c;
      return any ? cells : null;
    }
// (whole numbers: a sum of fractions came out another one when the same things were in another order, and the tile was made anew)
function vsSign(recs) { let s = recs.size; for (const r of recs) s += Math.round((r.b[0] * 3.7 + r.b[2] * 7.1 + r.b[4] * 1.3 + r.b[3]) * 1000); return s; }
function vsTileJob(i, j) {
      const x = i * VS_TILE, z = j * VS_TILE, recs = new Set([...vsRecsOver(x, z, x + VS_TILE, z + VS_TILE, getIslandGroundHeight(x + VS_TILE / 2, z + VS_TILE / 2))].filter(r => vsStill(r) && !vsDoorway(r))), sign = vsSign(recs), had = vsMap.tiles.get(vsKey(i, j));
      if (had && had.sign === sign) { had.at = performance.now(); return null; }
      return { i, j, sign, steps: vsTileSteps(i, j, recs) };
    }
function vsTilePut(J, cells) {
      const had = vsMap.tiles.get(vsKey(J.i, J.j));
      if (had && (had.cells === cells || (had.cells && cells && had.cells.every((c, n) => c === cells[n])))) { had.sign = J.sign; had.at = performance.now(); return; }   // (the same squares: nothing to tell)
      vsMap.tiles.set(vsKey(J.i, J.j), { i: J.i, j: J.j, sign: J.sign, cells, at: performance.now() }); vsMap.ver++; const k = vsKey(J.i, J.j); for (const b in vsNearG) vsNearG[b].todo.add(k);
    }
const vsReady = () => typeof solid !== 'undefined' && typeof rayFastBuild === 'function' && solid.pass >= 2 && !window.KELO_SOLID_OFF;
// The squares of a tile; one that was never made is made at once (it is under the vehicle's nose)
function vsTile(i, j) {
      const T = vsMap.tiles.get(vsKey(i, j)); if (T) return T.cells;
      const J = vsTileJob(i, j); if (!J) return null;
      let r; do r = J.steps.next(); while (!r.done);
      vsTilePut(J, r.value); return r.value;
    }
// A little every frame: round the vehicle he drives, along its way, then the rest of the land he can drive on, over and over
const VS_AGAIN_MS = 3000, VS_REST_MS = 20000, VS_REST_FRAMES = 4, VS_ASK_MS = 400, VS_LAND_MS = 0.25;   // (LAND: of a frame of a drive for the land that is not on its way)
// What the first frame of a drive needs, got ready in small bits before: each vehicle's drawn body measured (one every few frames) and
// the distances for its height. All in the frame he drove off it held the picture up for 20 to 30 ms
const vsReadyNext = { n: 0, i: 0, busy: true };
function vsReadyFrame() {
      const R = vsReadyNext, list = state.vehicles || []; if (!list.length || ++R.n % (vsMap.round && !R.busy ? (state.riding ? 12 : 30) : 4)) return;   // (seldom once all is known)
      const v = list[R.i++ % list.length], m = v && vehicleMeshes[v.id]; if (!m || typeof m.traverse !== 'function') return;
      if (v.id !== state.riding) vsBoxes(v.id, m);
      const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
      if (type && type.mode === 'land') vsNearGrid(vsHigh(v), 2);   // (eight at once took 7 ms of one frame)
      R.busy = false; for (const b in vsNearG) if (vsNearG[b].todo.size) R.busy = true;
    }
function vsMapFrame() {
      if (!vsReady() || typeof PATH_MIN_X === 'undefined' || (typeof laIsAway === 'function' && laIsAway())) return;
      const M = vsMap, t0 = performance.now(), ride = Boolean(state.riding);
      for (const id in vehicleMeshes) if (vehicleMeshes[id] && !vehicleMeshes[id].userData.vsVehicle) vehicleMeshes[id].userData.vsVehicle = true;
      if (typeof fuelDepotBowser !== 'undefined' && fuelDepotBowser) fuelDepotBowser.userData.vsVehicle = true;
      vsReadyFrame();
      // (all of the land is on the map and nothing drives: one look every few frames is enough, a parked vehicle costs nothing. The
      // round went on at half a millisecond of every frame, for good. Once he is in the seat the tiles round it and along its way come first)
      const rest = !ride && M.round && !M.job;
      if (rest && ++M.rest % VS_REST_FRAMES) return;
      // (a drive: the whole land once at its start, then what is round it and on its way; the rest a few at a time)
      if (ride !== M.ride) { M.ride = ride; M.gone = 0; if (ride) M.ask.length = 0; }
      const ms = ride ? 0.8 : 0.5, far = () => ride && (M.job ? M.job.far : M.ask.length && M.ask[0][2]) && performance.now() - t0 >= VS_LAND_MS;
      for (let n = 0; n < (rest ? 1 : 300) && performance.now() - t0 < ms && !far(); n++) {   // (and by number: a test's clock stands still during a frame)
        if (!M.job) {
          if (!M.ask.length) { if (ride && vsMapSeen() && t0 - M.asked < VS_ASK_MS) return; M.asked = t0; vsAskTiles(); }
          const q = M.ask.shift(); if (!q) return;
          const T = M.tiles.get(vsKey(q[0], q[1]));
          if (T && t0 - T.at < (rest ? VS_REST_MS : VS_AGAIN_MS)) continue;
          M.job = vsTileJob(q[0], q[1]);
          if (!M.job) continue;
          M.job.far = q[2];
          if (rest) M.round = false;   // (something came, went or was moved: the rest of the land is looked over at once)
        }
        const r = M.job.steps.next();
        if (r.done) { vsTilePut(M.job, r.value); M.job = null; }
      }
    }
// Has all of the land been looked over since he got in?
function vsMapSeen() { return vsMap.round && vsMap.gone >= Math.ceil((PATH_MAX_X - PATH_MIN_X) / VS_TILE) * Math.ceil((PATH_MAX_Z - PATH_MIN_Z) / VS_TILE); }
function vsAskTiles() {
      const M = vsMap, p = state.botPos, seen = new Set(), add = (x, z, n, land = false) => { const a = Math.floor(x / VS_TILE), b = Math.floor(z / VS_TILE); for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) if (!seen.has(vsKey(i, j))) { seen.add(vsKey(i, j)); M.ask.push([i, j, land]); } };
      add(p.x, p.z, 2);
      if (state.riding && typeof currentPath !== 'undefined') { let x = p.x, z = p.z, gone = 0; for (const q of currentPath) { const L = Math.hypot(q.x - x, q.z - z); for (let d = 0; d < L && gone + d < 60; d += 6) add(x + (q.x - x) * d / L, z + (q.z - z) * d / L, 1); gone += L; x = q.x; z = q.z; if (gone > 60) break; } }
      // (and 40 tiles of all the land, in turn)
      const nx = Math.ceil((PATH_MAX_X - PATH_MIN_X) / VS_TILE), nz = Math.ceil((PATH_MAX_Z - PATH_MIN_Z) / VS_TILE);
      for (let k = state.riding && vsMapSeen() ? 36 : 0; k < 40; k++, M.gone++, M.at = (M.at + 1) % (nx * nz), M.round = M.round || !M.at) add(PATH_MIN_X + ((M.at % nx) + 0.5) * VS_TILE, PATH_MIN_Z + (Math.floor(M.at / nx) + 0.5) * VS_TILE, 0, true);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(vsMapFrame);
// (a roll-up door's curtain rolls up within its own shape: wsDrop is how far it hangs down now, js/workshopbuilding.js wsDoorDrop)
function vsLowEdge(r) { const D = r.o.userData && r.o.userData.wsDrop; return D === undefined ? r.b[1] : Math.max(r.b[1], r.b[4] - D * (r.m[5] || 1)); }
// Drawn things that moved a moment ago (a gate, a barrier, a door), as boxes: near (x, z), within r
function vsMoversNear(x, z, r, out) {
      if (!vsReady()) return;
      const g = getIslandGroundHeight(x, z);
      for (const q of vsRecsOver(x - r, z - r, x + r, z + r, g)) if ((!vsStill(q) || vsDoorway(q)) && q.o !== keloGroup) { const b = q.b; out.push({ id: null, name: q.o.name || 'something moving', moving: true, boxes: [{ x: (b[0] + b[3]) / 2, z: (b[2] + b[5]) / 2, ux: 1, uz: 0, hl: (b[3] - b[0]) / 2, hw: (b[5] - b[2]) / 2, y0: vsLowEdge(q), y1: b[4] }] }); }
    }
// Kelo on his feet, and the town's car: it stops for them
function vsPeopleNear(x, z, r, out) {
      if (!state.riding && keloGroup && Math.hypot(keloGroup.position.x - x, keloGroup.position.z - z) < r + 1) { const k = keloGroup.position; out.push({ id: 'kelo', name: 'Kelo', moving: true, boxes: [{ x: k.x, z: k.z, ux: 1, uz: 0, hl: 0.35, hw: 0.35, y0: k.y, y1: k.y + 2 }] }); }
      if (typeof ambCar !== 'undefined' && ambCar && ambCar.model && ambCar.model.visible !== false) { const c = ambCar.model; if (Math.hypot(c.position.x - x, c.position.z - z) < r + 5) out.push({ id: 'car', name: 'a car', moving: true, boxes: [{ x: c.position.x, z: c.position.z, ux: Math.cos(c.rotation.y), uz: -Math.sin(c.rotation.y), hl: 3.4, hw: 1.4, y0: c.position.y, y1: c.position.y + 2.4 }] }); }
      vsLivingNear(x, z, r, out);
    }
// All that lives and may stand before him: his dog and his robot friend, the farm's animals, the people of LA. A vehicle slows down for them, stops, and goes on
// when they are off its way (BUG-710: the mixer drove through the dog in the road, the livestock trailer through two cows). Not those aboard a trailer
const VS_LIVING = { hen: 0.2, say: 6000 }, vsLivingSize = new WeakMap();
// (how long and wide one of his two companions is, as it is drawn: measured once, looking along its own way)
function vsCompanionSize(c) {
      let K = vsLivingSize.get(c.group); if (K) return K;
      const g = c.group, h = g.rotation.y; K = { hl: 0.55, hw: 0.35, y: 1 };
      try { g.rotation.y = 0; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), dx = Math.max(b.max.x - g.position.x, g.position.x - b.min.x), dz = Math.max(b.max.z - g.position.z, g.position.z - b.min.z); if (dx < 3 && dz < 3 && dz > 0.1) K = { hl: dz + 0.05, hw: dx + 0.05, y: b.max.y - g.position.y }; } catch (e) {} finally { g.rotation.y = h; g.updateMatrixWorld(true); }
      vsLivingSize.set(g, K); return K;
    }
function vsLivingNear(x, z, r, out) {
      const add = (name, who, boxes) => out.push({ id: null, name, moving: true, living: who, boxes });
      for (const [c, name] of [[typeof companionPet !== 'undefined' && companionPet, 'the pet'], [typeof companionBot !== 'undefined' && companionBot, 'his robot friend']]) {
        if (!c || !c.pos || !c.group || !c.group.parent || c.group.visible === false || Math.hypot(c.pos.x - x, c.pos.z - z) > r + 2) continue;
        const K = vsCompanionSize(c), h = c.group.rotation.y, y = c.group.position.y;
        add(name, c, [{ x: c.pos.x, z: c.pos.z, ux: Math.sin(h), uz: Math.cos(h), hl: K.hl, hw: K.hw, y0: y, y1: y + K.y }]);
      }
      const round = (px, pz, k, y0, y1) => ({ x: px, z: pz, ux: 1, uz: 0, hl: k, hw: k, y0, y1 });
      if (typeof farm2V !== 'undefined' && farm2V.sprites && farm2V.sprites.size && typeof farmGroup !== 'undefined' && farmGroup && farmGroup.userData.near !== false) farm2V.sprites.forEach(s => {
        if (s.boarded || s.dead || Math.abs(s.x - x) > r + 3 || Math.abs(s.z - z) > r + 3) return;
        if (s.kind === 'hen') { const y = s.y || getIslandGroundHeight(s.x, s.z); add('a hen', s, [round(s.x, s.z, VS_LIVING.hen, y, y + 0.7)]); return; }
        const U = FARM_U * s.sc, w = cattleHalf(s) * FARM_U;
        add('a cow', s, [{ x: s.x, z: s.z, ux: Math.cos(s.h), uz: -Math.sin(s.h), hl: 0.95 * U + 0.1, hw: w, y0: s.y, y1: s.y + 1.4 * U }]);
      });
      if (typeof laPeopleSolid === 'function') laPeopleSolid(x, z, r, (o, px, pz, k, y0, y1) => add('somebody', { person: o }, [round(px, pz, k, y0, y1)]));
    }
// For js/solid.js: all that has wheels, wings or a hull, as it stands at this step
function vsMovingSolids(x, z, r) { const out = []; vsVehiclesNear(x, z, r, new Set(), out); return out; }
// The faces of the rail bridge's abutments and its piers, for who is on the ground under it (js/railbridge.js railBridgeUnderObstacles). They are not
// among the squares: the ground there is the road on top, and what stands below that is no thing in the way. The dump truck's side went 27 cm into
// one on its way down Pass Road. The list, each with the height it reaches to
const vsFaceList = { of: null, n: -1, list: [], cells: null };
function vsFaces() {
      const F = vsFaceList, W = typeof worldObstacles !== 'undefined' ? worldObstacles : null;
      if (F.of === W && F.n === (W ? W.length : 0)) return F.list;
      const list = (W || []).filter(o => o.under && o.hw !== undefined);
      if (list.length !== F.list.length || list.some((o, i) => o !== F.list[i].o)) {
        F.cells = null;
        F.list = list.map(o => ({ o, x: o.x, z: o.z, ux: 1, uz: 0, hl: o.hw, hw: o.hd, r: Math.hypot(o.hw, o.hd), top: ((typeof railBridgeRawSurfaceAt === 'function' && railBridgeRawSurfaceAt(o.x, o.z)) || 8) - 2 }));
      }
      F.of = W; F.n = W ? W.length : 0;
      return F.list;
    }
// (the cells of the route grid at them: there the list of things counts even where something is drawn near, js/driving.js drvListed)
function vsFaceCells() {
      const L = vsFaces(); if (!L.length) return null;
      if (vsFaceList.cells) return vsFaceList.cells;
      const R = KELO_RADIUS + PATH_MARGIN, g = new Uint8Array(PATH_COLS * PATH_ROWS);
      for (const f of L) for (let z = f.z - f.hw - 2; z <= f.z + f.hw + 2; z += PATH_CELL) for (let x = f.x - f.hl - 2; x <= f.x + f.hl + 2; x += PATH_CELL) {
        const i = drvCell(x, z); if (i < 0) continue;
        const X = PATH_MIN_X + (i % PATH_COLS + 0.5) * PATH_CELL, Z = PATH_MIN_Z + (Math.floor(i / PATH_COLS) + 0.5) * PATH_CELL;
        if (Math.hypot(Math.max(0, Math.abs(X - f.x) - f.hl), Math.max(0, Math.abs(Z - f.z) - f.hw)) < R) g[i] = 1;
      }
      return (vsFaceList.cells = g);
    }
// The bands a body from y0 to y1 over the ground has something in
function vsBands(y0, y1) { let bits = 0; for (let q = 0; q < VS_Q; q++) if (y1 > VS_HIGH[q] + 0.02 && y0 < VS_HIGH[q + 1] - 0.02) bits |= 1 << q; return bits; }
// Is anything drawn in this square (its number from the map's middle) between two heights in the world? By the shapes themselves
function vsReallyThere(u, v, y0, y1) {
      const x = u * VS_CELL, z = v * VS_CELL, e = VS_CELL * 0.1; let hit = false;
      for (const r of vsRecsOver(x - e, z - e, x + VS_CELL + e, z + VS_CELL + e, y0 - VS_HIGH[0])) {
        if (r.b[1] > y1 || r.b[4] < y0 || !vsStill(r) || vsDoorway(r)) continue;
        solidTriangles(r, x - e, y0, z - e, x + VS_CELL + e, y1, z + VS_CELL + e, t => { if (!hit) { const N = solidNearest(t, x + VS_CELL / 2, z + VS_CELL / 2, y0, y1); hit = Boolean(N && N.d < VS_CELL * 0.6); } });
        if (hit) return true;
      }
      return false;
    }
// How deep a body is in what is drawn there: { max, sum, at }. (A square's middle in a box counts, with half a square round it)
const VS_EDGE = 0.1;
function vsInDrawn(body, pad = 0) {
      const o = { max: 0, sum: 0, at: null };
      if (!vsReady()) return o;
      const E = VS_EDGE + pad;
      for (const f of vsFaces()) for (const b of body) {
        if (b.y0 > f.top || Math.abs(b.x - f.x) + Math.abs(b.z - f.z) > f.hl + f.hw + b.hl + b.hw + 2) continue;
        const d = vsInto(b, f, E); if (d > 0) { o.sum += d; if (d > o.max) { o.max = d; o.at = [f.x, b.z]; } }
      }
      let gx = Infinity, gz = Infinity, g = 0, ti = NaN, tj = NaN, T = null;
      for (const b of body) {
        const hl = b.hl + E, hw = b.hw + E, ax = Math.abs(b.ux), az = Math.abs(b.uz), ex = ax * hl + az * hw, ez = az * hl + ax * hw;
        if (Math.abs(b.x - gx) + Math.abs(b.z - gz) > 2) { gx = b.x; gz = b.z; g = getIslandGroundHeight(gx, gz); }
        const bits = vsBands(b.y0 - g, b.y1 - g); if (!bits) continue;
        // (the bands the planners count this box in, over what it stands on. It stands some centimetres higher or lower than the ground right
        // under the box, and that alone put the mixer's mirrors, 1.67 u up, in the band of a 1 m railing: held there for good on a way planned
        // over it, BUG-527. In a band the plan does not have, what is drawn there is asked for its true height)
        // (up on the rail bridge over the rail or Pass Road: the squares there may be those of the ground under it. The grader stood on the deck held by the abutment's
        // face, 13 u below its blade: up there the shapes alone tell)
        const sure = typeof railBridgeAboveGround === 'function' && railBridgeAboveGround(b.x, b.z) ? 0 : b.own === undefined ? bits : bits & vsBands(b.y0 - b.own, b.y1 - b.own);
        for (let u = Math.floor((b.x - ex) / VS_CELL), u1 = Math.floor((b.x + ex) / VS_CELL); u <= u1; u++) for (let v = Math.floor((b.z - ez) / VS_CELL), v1 = Math.floor((b.z + ez) / VS_CELL); v <= v1; v++) {
          const i = Math.floor(u / VS_N), j = Math.floor(v / VS_N);
          if (i !== ti || j !== tj) { ti = i; tj = j; T = vsTile(i, j); }
          const there = T ? T[(v - j * VS_N) * VS_N + u - i * VS_N] & bits : 0; if (!there) continue;
          const dx = (u + 0.5) * VS_CELL - b.x, dz = (v + 0.5) * VS_CELL - b.z, d = Math.min(hl - Math.abs(dx * b.ux + dz * b.uz), hw - Math.abs(-dx * b.uz + dz * b.ux));
          if (d > 0 && ((there & sure) || vsReallyThere(u, v, b.y0, b.y1))) { o.sum += d; if (d > o.max) { o.max = d; o.at = [dx + b.x, dz + b.z]; } }
        }
      }
      return o;
    }
// Is it at a pose near the start s deeper in what is drawn than at s, as vsTry would find? The test for the planners, or null
function vsDeeper(v, s) {
      const m = vsMeshOf(v.id); if (!m || !m.isObject3D || !vsReady()) return null;
      const out = vsBoxes(v.id, m).out, at = (x, z, h) => vsInDrawn(vsPlace(out, x, m.position.y, z, h - Math.PI / 2)).max, d0 = at(s.x, s.z, s.h);
      return (x, z, h) => at(x, z, h) > (d0 > 0 ? d0 + 0.01 : 0);
    }
// How deep a body (boxes in the world) is in each vehicle there: Map vehicle -> depth; only those it is in
function vsTouches(body, vehicles, pad) {
      const out = new Map();
      for (const w of vehicles) {
        let d = 0;
        for (const a of body) for (const b of w.boxes) if (a.y0 < b.y1 && a.y1 > b.y0) { const q = vsInto(a, b, pad); if (q > d) d = q; }
        if (d > 0) out.set(w, d);
      }
      return out;
    }

// --- Its body with all that hangs on it, moved from one pose to the next -----------------------------------
// pieces: [{ boxes, to, hitch: [x, z] | null, pivot }] in the world. One on a hitch is pulled round after it, the rest go with theirs.
function vsPieces(v, from) {
      const list = vsTogether(v.id), out = [], at = {};
      for (const q of list) {
        const m = vsMeshOf(q.id); if (!m) continue;
        const lead = !q.to, a = lead ? from.h - Math.PI / 2 : m.rotation.y, x = lead ? from.x : m.position.x, z = lead ? from.z : m.position.z;
        const all = vsPlace(vsWithTool(q.id, m).out, x, m.position.y, z, a), u = m.userData || {}, P = { id: q.id, to: at[q.to] || null, boxes: all, hitch: null, pivot: null, seen: lead ? { x: m.position.x, z: m.position.z, h: m.rotation.y + Math.PI / 2 } : null };
        // (a low-loader's trailer hangs on its kingpin, and its load stands on that)
        if (u.trailer && u.llAxle && typeof LL_KINGPIN !== 'undefined') {
          const under = o => { while (o && o !== m) { if (o === u.trailer) return true; o = o.parent; } return false; }, k = LL_KINGPIN * HV_U;
          P.boxes = all.filter(b => !under(b.part));
          out.push(P); at[q.id] = P;
          const T = { id: q.id, to: P, boxes: all.filter(b => under(b.part)), hitch: [x + Math.cos(a) * k, z - Math.sin(a) * k], pivot: [u.llAxle.x, u.llAxle.z] };
          out.push(T); at[q.id + ':deck'] = T;
          continue;
        }
        if (q.how === 'deck' && at[q.to + ':deck']) P.to = at[q.to + ':deck'];
        else if (q.to && q.how !== 'on' && q.how !== 'deck') {
          const w = vsMeshOf(q.to), wa = w.rotation.y;
          let H = null;
          if (q.how === 'hitch' && typeof tripHitchX === 'function') { const h = tripHitchX((state.vehicles || []).find(o => o.id === q.to)); H = [w.position.x + Math.cos(wa) * h, w.position.z - Math.sin(wa) * h]; }
          else if (q.how === 'bowser') H = fuelTowHitch((state.vehicles || []).find(o => o.id === q.to), w);
          else if (maintTow.held) H = [maintTow.held.x, maintTow.held.z];
          else { const b = parkBody(maintTow.v, m), f = b.cx + b.len / 2; H = [x + Math.cos(a) * f, z - Math.sin(a) * f]; }
          P.hitch = H; P.pivot = maintTow && q.how === 'tow' && maintTow.back ? [maintTow.back.x, maintTow.back.z] : [x, z];
        }
        out.push(P); at[q.id] = P;
      }
      return out;
    }
// Turned by t about (cx, cz) and set down with that point at (nx, nz)
function vsShift(boxes, cx, cz, nx, nz, t) {
      const c = Math.cos(t), s = Math.sin(t);
      return boxes.map(b => { const dx = b.x - cx, dz = b.z - cz; return { ...b, x: nx + dx * c - dz * s, z: nz + dx * s + dz * c, ux: b.ux * c - b.uz * s, uz: b.ux * s + b.uz * c }; });
    }
function vsMoved(pieces, from, to) {
      const T = new Map(), out = [];
      for (const p of pieces) {
        let q;
        if (!p.to) q = { cx: from.x, cz: from.z, nx: to.x, nz: to.z, t: from.h - to.h };   // (a heading turns the other way round than an angle from x to z)
        else {
          const w = T.get(p.to);
          if (!p.hitch) q = w;
          else {
            const c = Math.cos(w.t), s = Math.sin(w.t), dx = p.hitch[0] - w.cx, dz = p.hitch[1] - w.cz, hx = w.nx + dx * c - dz * s, hz = w.nz + dx * s + dz * c;
            const a0 = Math.atan2(p.hitch[1] - p.pivot[1], p.hitch[0] - p.pivot[0]), a1 = Math.atan2(hz - p.pivot[1], hx - p.pivot[0]);
            q = { cx: p.hitch[0], cz: p.hitch[1], nx: hx, nz: hz, t: Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) };
          }
        }
        // (what hangs on it was set where it is drawn: behind its leader as that was drawn, a frame's steps ago)
        T.set(p, p.seen && Math.hypot(p.seen.x - from.x, p.seen.z - from.z) < 3 ? { cx: p.seen.x, cz: p.seen.z, nx: to.x, nz: to.z, t: p.seen.h - to.h } : q);
        out.push(vsShift(p.boxes, q.cx, q.cz, q.nx, q.nz, q.t));
      }
      return out;
    }
function vsAround(pieces, x, z, more) {
      let r = 0;
      for (const p of pieces) for (const b of p.boxes) r = Math.max(r, Math.hypot(b.x - x, b.z - z) + b.hl + b.hw);
      r += more;
      const own = new Set(pieces.map(p => p.id)), vehicles = [];
      vsVehiclesNear(x, z, r, own, vehicles); vsMoversNear(x, z, r, vehicles); vsPeopleNear(x, z, r, vehicles);
      return { vehicles };
    }
// The same for the one he drives, kept for a few steps with a unit more round it: nothing gets that near in so short a time. With something
// that moves there it is looked for anew at every step
const vsNearNow = { id: null, x: 0, z: 0, n: 0, W: null };
function vsAroundDrive(v, pieces, x, z) {
      const K = vsNearNow;
      if (K.W && K.id === v.id && ++K.n < 5 && Math.hypot(x - K.x, z - K.z) < 0.8 && !K.W.vehicles.some(w => w.moving)) return K.W;
      Object.assign(K, { id: v.id, x, z, n: 0, W: vsAround(pieces, x, z, 2.5) });
      return K.W;
    }
// What stops the move, or null: { name, id, moving, depth }. (Swept: in steps no part of it moves further than 0.4 u in)
const VS_SWEEP = 0.4, VS_SLIP = 0.1;
// (less than this into what is drawn, 6 mm, is no touch: exactly beside the Workshop's corner every way counted as 0.2 to 0.9 mm into it, on, back and
// turning, and the pickup stood there for good. Never more than this either, for one that was not in it)
const VS_GRAIN = 0.01;
const vsDeep = {};   // vehicle id -> how deep it is in what is drawn there: it may come out of it, and not get deeper (by more than VS_SLIP, the squares' grain)
function vsTry(v, from, to, opts = {}) {
      if (!v || !vsMeshOf(v.id)) return null;
      const pieces = opts.pieces || vsPieces(v, from), d = Math.hypot(to.x - from.x, to.z - from.z), dh = Math.atan2(Math.sin(to.h - from.h), Math.cos(to.h - from.h));
      let r = 0; for (const p of pieces) if (!p.to) for (const b of p.boxes) r = Math.max(r, Math.hypot(b.x - from.x, b.z - from.z) + b.hl);
      const W = opts.around || vsAround(pieces, from.x, from.z, d + 1), pad = opts.pad === undefined ? VS_PAD : opts.pad, slack = opts.slack || 0, drawn = opts.drawn || vsInDrawn;   // (opts.drawn: to the face itself, indoors: js/liftsolid.js)
      const n = Math.min(40, Math.max(1, Math.ceil((d + Math.abs(dh) * r) / VS_SWEEP))), was = pieces.map(p => p.boxes).flat();
      let last = W.vehicles.length ? vsTouches(was, W.vehicles, pad) : null, in0 = null;
      for (let i = 1; i <= n; i++) {
        const k = i / n, body = vsMoved(pieces, from, { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k, h: from.h + dh * k }).flat();
        if (last) { const now = vsTouches(body, W.vehicles, pad); for (const [w, q] of now) if (q > (last.get(w) || 0) + 1e-5 && q > slack) return { name: w.name, id: w.id || null, moving: Boolean(w.moving), depth: q, who: w }; last = now; }
        const D = drawn(body);
        if (D.max > VS_GRAIN) {
          if (!in0) { in0 = drawn(was); const K = vsDeep[v.id]; vsDeep[v.id] = in0.max > VS_GRAIN ? { max: K ? Math.min(K.max, in0.max) : in0.max } : null; }
          if (in0.max <= VS_GRAIN || D.max > Math.min(vsDeep[v.id].max + VS_SLIP, Math.max(in0.max, 0) + 0.03) || D.sum > in0.sum * 1.3 + 0.5) return { name: 'something', id: null, moving: false, depth: D.max, at: D.at, by: D.by || null };
        }
      }
      if (!in0) vsDeep[v.id] = null;
      return null;
    }

// --- Every step he drives ----------------------------------------------------------------------------------
const vsHeld = { by: null, since: 0, steps: 0, n: 0, noted: 0 };
// (the plain driving stops VS_PAD before another machine. A planned manoeuvre may use most of that: the bike that had stopped nose to
// tyre could not begin to back away, as its first turn took it a centimetre nearer)
const VS_PLANNED = 0.04, VS_NOSE = 0.5;
const vsScripted = new Set();   // ids a script is moving now
const VS_THERE = 3.9, VS_WAIT_MS = 8000, VS_DROP_MS = 1200, VS_BRAKE = 3.5;
const VS_NONE = { max: 0, sum: 0, at: null }, vsNothing = () => VS_NONE;
function vsRidden() {
      if (!state.riding || typeof vehicleMeshes === 'undefined') return null;
      if (typeof flyAloft === 'function' && flyAloft()) return null;
      const v = (state.vehicles || []).find(q => q.id === state.riding);
      return v && vehicleMeshes[v.id] ? v : null;
    }
if (typeof keloLocomote === 'function') {
  const vsBase = keloLocomote;
  keloLocomote = function (dist, dt, t) {
      const v = vsRidden();
      if (!v) { vsHeld.by = null; return vsBase(dist, dt, t); }
      const p = state.botPos, m = keloMotion, x0 = p.x, z0 = p.z, h0 = state.botRotY || 0, M = typeof manState !== 'undefined' ? manState : null;
      const kept = M && M.traj ? { traj: M.traj, i: M.i, s: M.s, v: M.v, pause: M.pause, gone: M.traj.roll ? M.traj.roll.gone : 0, turned: M.traj.turned, h: M.traj[0] && M.traj[0].h } : null;
      const out = vsBase(dist, dt, t);
      // (his way was only being looked for, and in this step it was found: this is plain driving. Taken for a step along the stand-in for the
      // way, a step back from what held him was refused as soon as its turn swung out, the stand-in was put back and the way looked for again,
      // for good, till he gave up)
      const keep = kept && kept.traj.pending && M.traj !== kept.traj ? null : kept;
      const q = state.botPos, from = { x: x0, z: z0, h: h0 }, to = { x: q.x, z: q.z, h: state.botRotY || 0 };
      if (Math.abs(to.x - from.x) < 1e-7 && Math.abs(to.z - from.z) < 1e-7 && Math.abs(to.h - from.h) < 1e-7) return out;
      const pieces = vsPieces(v, from), around = vsAroundDrive(v, pieces, x0, z0), O = { pieces, around, slack: keep ? VS_PLANNED : 0 };
      // (alone, on the ground, and nothing drawn anywhere near by the grid of distances: the squares need no closer look at this step)
      if (pieces.length === 1) { const me = drvRiding(), g = vehicleMeshes[v.id].position; if (me && !me.artic && Math.abs(g.y - getAnalyticalGroundHeight(g.x, g.z)) < 0.4 && vsPoseClear(v, x0, z0, h0, me, Math.min(1, Math.hypot(to.x - x0, to.z - z0) + Math.abs(Math.atan2(Math.sin(to.h - h0), Math.cos(to.h - h0))) * me.len + (around.vehicles.length ? VS_NOSE : 0) + 0.05))) { O.drawn = vsNothing; vsDeep[v.id] = null; } }
      let hit = vsTry(v, from, to, O), nose = false;
      // (plain driving, and another vehicle stands before its nose: it stops with air between them, as a driver does, not at 3 cm)
      if (!hit && !keep && around.vehicles.length && !drvState.rev && !drvState.backoff && (to.x - from.x) * Math.sin(to.h) + (to.z - from.z) * Math.cos(to.h) > 0) {
        const a = vsTry(v, from, { x: to.x + Math.sin(to.h) * VS_NOSE, z: to.z + Math.cos(to.h) * VS_NOSE, h: to.h }, O);
        if (a && a.id && !a.moving) { hit = a; nose = true; }
      }
      if (!hit) { vsHeld.by = null; vsHeld.steps = 0; return out; }
      // (its turn alone is in the way: straight on; its way alone: no further, but it may still turn)
      // (afloat, straight away from what floats there he may always go: the oar's end brushed the buoy as he rowed off from it, and that
      // held him, to and fro, for good, BUG-401)
      const w0 = state.ridingMode === 'water' && hit.moving && hit.who, mid = w0 && w0.boxes[0], off = mid && (to.x - x0) * (x0 - mid.x) + (to.z - z0) * (z0 - mid.z) > 0;
      const OFF = off ? { ...O, around: { ...around, vehicles: around.vehicles.filter(w => w !== w0) } } : O;   // (all the rest still counts)
      if (!keep && !nose) for (const way of [{ x: to.x, z: to.z, h: h0 }, { x: x0, z: z0, h: to.h }]) if (!vsTry(v, from, way, way.h === h0 ? OFF : O)) {
        q.x = way.x; q.z = way.z; state.botRotY = m.heading = way.h; m.lastX = q.x; m.lastZ = q.z; m.lastStep = [q.x - x0, q.z - z0];
        // (a boat that only turns on the spot goes no way on by it: that is held too. He sat by the buoy for good with an oar at it, BUG-401)
        if (way.h === h0) { m.yawRate = 0; const gone = Math.hypot(q.x - x0, q.z - z0); if (state.ridingMode !== 'water' || gone > 1e-4) return [out[0], out[1], gone]; }
        m.speed *= 0.5;
        vsStopped(v, hit, null);
        return [Math.sin(way.h), Math.cos(way.h), 0];
      }
      q.x = x0; q.z = z0; state.botRotY = m.heading = h0;
      m.speed = 0; m.acc = 0; m.yawRate = 0; m.lastX = x0; m.lastZ = z0; m.lastStep = [0, 0];
      if (keep) {
        Object.assign(M, { traj: keep.traj, i: keep.i, s: keep.s, v: 0, pause: keep.pause });
        if (keep.traj.roll) keep.traj.roll.gone = keep.gone;
        if (keep.traj.spin !== undefined) { keep.traj[0].h = keep.h; keep.traj.turned = 0; }
      }
      vsStopped(v, hit, keep && keep.traj);
      return [Math.sin(h0), Math.cos(h0), 0];
    };
}
// Looking ahead along its way, as far as it takes to stop: how fast it may go here so that it comes to a stand before what is in the way,
// as a driver does, and off again when that is gone (units a second; js/manoeuvre.js manApproach and manPose ask). The last bit it creeps:
// whether the body really touches is the last check's to say.
const VS_AHEAD = { STEP: 0.8, MORE: 2, KEEP: 0.6, CREEP: 0.9, EVERY: 4, WHOLE: 4, ROOM: 8, AIR: 0.5 };
// (sure: found with AIR to spare on every side as far as this at the last look along the same way, less what it has gone since: only what
// is beyond is looked at. Without the air the bicycle lost a trip: in a narrow place a pose a little further on is another pose,
// the whole of it at every WHOLE-th look and whenever anything is in the way. others: the vehicles within ROOM more than it takes, as
// long as nothing but his own moves)
const vsAheadLast = { n: 0, cap: Infinity, free: Infinity, id: null, traj: null, sure: 0, looks: 0, x: 0, z: 0, path: null, list: null, lx: 0, lz: 0, lr: 0 };
function* vsAheadPoses(p, h, me, look) {
      const M = typeof manState !== 'undefined' ? manState : null;
      if (M && M.traj && !M.traj.pending && M.traj.spin === undefined) {
        const T = M.traj; let gone = -M.s, rev = T[Math.min(T.length - 1, M.i + 1)].rev;
        for (let i = M.i + 1; i < T.length && gone < look; i++) { gone += Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z); if (T[i].rev !== rev) return; if (gone > 0) yield { x: T[i].x, z: T[i].z, h: T[i].h, d: gone }; }
        return;
      }
      if (!currentPath.length || drvState.rev || drvState.backoff) return;
      // (it steers at a point a little way along the route, no tighter than its turning circle)
      let x = p.x, z = p.z, i = 0;
      for (let d = VS_AHEAD.STEP; d <= look && i < currentPath.length; d += VS_AHEAD.STEP) {
        while (i < currentPath.length && Math.hypot(currentPath[i].x - x, currentPath[i].z - z) < 2.2) i++;
        if (i >= currentPath.length) return;
        const q = currentPath[i], e = Math.atan2(Math.sin(Math.atan2(q.x - x, q.z - z) - h), Math.cos(Math.atan2(q.x - x, q.z - z) - h)), w = VS_AHEAD.STEP / me.turnR;
        if (Math.abs(e) > 1.2) return;   // (it turns round first: js/manoeuvre.js)
        h += Math.max(-w, Math.min(w, e)); x += Math.sin(h) * VS_AHEAD.STEP; z += Math.cos(h) * VS_AHEAD.STEP;
        yield { x, z, h, d };
      }
    }
function vsAheadCap(speed) {
      const v = vsRidden(), A = vsAheadLast, me = v && drvRiding(), T = typeof manState !== 'undefined' ? manState.traj : null;
      if (!v || !me || !vsReady() || typeof currentPath === 'undefined') { A.cap = Infinity; return Infinity; }
      if (A.id === v.id && A.traj === T && ++A.n % VS_AHEAD.EVERY) return A.cap;
      const whole = A.id !== v.id || A.traj !== T || A.path !== currentPath[0] || A.free < Infinity || ++A.looks % VS_AHEAD.WHOLE === 0;
      const alone = !vsScripted.size && !(typeof farmHaulRigs === 'function' && farmHaulRigs().some(q => q.going)) && !(typeof maintTow !== 'undefined' && maintTow);
      Object.assign(A, { id: v.id, traj: T, n: 0, cap: Infinity, free: Infinity });
      const p = state.botPos, look = speed * speed / (2 * VS_BRAKE) + VS_AHEAD.MORE + speed * 0.1, size = { len: me.len, half: me.half, cx: me.cx || 0 }, own = me.artic ? null : v;
      const others = [], r0 = Math.hypot(me.len / 2, me.half) + look + 1, sure = whole ? 0 : A.sure - Math.hypot(p.x - A.x, p.z - A.z) - VS_AHEAD.STEP;
      if (whole || !alone || !A.list || r0 + Math.hypot(p.x - A.lx, p.z - A.lz) > A.lr) {
        Object.assign(A, { lx: p.x, lz: p.z, lr: r0 + VS_AHEAD.ROOM });
        A.list = drvOtherVehicles(me).filter(o => Math.hypot(o.x - p.x, o.z - p.z) < A.lr + Math.hypot(o.hl, o.hw));
      }
      for (const o of A.list) if (Math.hypot(o.x - p.x, o.z - p.z) < r0 + Math.hypot(o.hl, o.hw)) others.push({ x: o.x, z: o.z, ux: Math.cos(o.a), uz: -Math.sin(o.a), hl: o.hl, hw: o.hw });
      // (who lives, where they are at this look; with a hand's room to the side)
      const live = []; vsLivingNear(p.x, p.z, r0, live);
      const alive = live.length > 0; for (const w of live) { const b = w.boxes[0]; others.push({ ...b, hl: b.hl + 0.3, hw: b.hw + 0.3 }); }
      const known = vsKnown(own), hits = q => { let n = vsPoseHits(own, q.x, q.z, q.h, size, 0, known); const fx = Math.sin(q.h), fz = Math.cos(q.h), M = { x: q.x + fx * size.cx, z: q.z + fz * size.cx, ux: fx, uz: fz, hl: size.len / 2, hw: size.half }; for (const o of others) { const d = vsInto(M, o, 0); if (d > 0) n += 100 * Math.ceil(d * 4); } return n; };
      let was = null, far = 0, air = true;
      const free = q => { if (!vsPoseClear(own, q.x, q.z, q.h, size, VS_AHEAD.AIR)) return false; const fx = Math.sin(q.h), fz = Math.cos(q.h), M = { x: q.x + fx * size.cx, z: q.z + fz * size.cx, ux: fx, uz: fz, hl: size.len / 2, hw: size.half }; return others.every(o => !(vsInto(M, o, VS_AHEAD.AIR) > 0)); };
      for (const q of vsAheadPoses(p, state.botRotY || 0, me, look)) {
        if (air && q.d < sure && alone && !alive) { far = q.d; continue; }
        if (free(q)) { if (air) far = q.d; continue; }
        air = false;
        const n = hits(q);
        if (!n) continue;
        // (what it stands in already it may leave)
        if (was === null) was = hits({ x: p.x, z: p.z, h: state.botRotY || 0 });
        if (n > was) { A.free = q.d; break; }
      }
      Object.assign(A, { sure: far, x: p.x, z: p.z, path: currentPath[0] });
      if (A.free < Infinity) A.cap = Math.max(VS_AHEAD.CREEP, Math.sqrt(2 * VS_BRAKE * Math.max(0, A.free - VS_AHEAD.STEP - VS_AHEAD.KEEP)));
      return A.cap;
    }
if (typeof manApproach === 'function') {
  const vsBaseApproach = manApproach;
  manApproach = function (p) { return Math.min(vsBaseApproach(p), vsAheadCap(keloMotion.speed || 0), state.ridingMode === 'water' && typeof boatCap === 'function' ? boatCap(p) : Infinity); };
}
// Whoever lives and stands before it: he calls them, and they go out of its way (his companions by themselves, js/companions.js companionFromVehicles)
let vsAskedAt = -1e9;
function vsAskAside(w) {
      const now = performance.now(), v = vsRidden(), m = v && vsMeshOf(v.id); if (!m || w.person) return;
      const pet = typeof companionPet !== 'undefined' && w === companionPet, bot = typeof companionBot !== 'undefined' && w === companionBot;
      if (now - vsAskedAt > VS_LIVING.say) { vsAskedAt = now; state.speechBubble = pet ? 'Off the road, please! I\'ll wait for you.' : bot ? 'Mind the wheels, my friend. After you.' : 'Come on, girl, out of the way.'; }
      if (pet || bot || w.kind === undefined || w.boarded || w.dead || w.path.length > w.pi || w.held > Date.now() || w.mode === 'walk') return;
      // (a cow or a hen standing there: off to the nearer side, inside where she lives)
      const A = farm2Areas()[w.area], me = drvRiding(); if (!A || !me) return;
      const h = state.botRotY || 0, sx = Math.cos(h), sz = -Math.sin(h), side = (w.x - state.botPos.x) * sx + (w.z - state.botPos.z) * sz, pad = 0.8 * FARM_U;
      for (const k of side < 0 ? [-1, 1] : [1, -1]) {
        const go = me.half + (w.kind === 'hen' ? 0.8 : 1.6 * FARM_U) - k * side, x = w.x + sx * k * go, z = w.z + sz * k * go;
        if (x < A.x0 + pad || x > A.x1 - pad || z < A.z0 + pad || z > A.z1 - pad) continue;
        w.tx = x; w.tz = z; w.t = 0; w.hayAt = null; w.mode = 'walk'; return;
      }
    }
// Held: it waits for what moves; for what stands there it drops the manoeuvre, or backs off, and plans anew with it in the list
function vsStopped(v, hit, traj) {
      const now = performance.now(), H = vsHeld, S = drvState, who = hit.id || hit.name;
      if (H.by !== who) { H.by = who; H.since = now; }
      H.n++;
      if (now - H.noted > 1500) { H.noted = now; drvNote('held', { by: hit.name, at: hit.at && hit.at.map(n => +n.toFixed(1)), moving: hit.moving, deep: +hit.depth.toFixed(2), man: Boolean(traj) }); }
      const long = now - H.since, me0 = drvRiding(), there = Math.max(VS_THERE, me0 ? me0.len / 2 + (me0.cx || 0) : 0) + VS_NOSE;   // (the mixer's nose is 5.8 u ahead of its middle: that at the place is there)
      if (state.ridingMode === 'water' && typeof boatHeld === 'function') { if (boatHeld(long)) H.since = now; return; }   // (js/vehicles.js: he backs water)
      if (hit.who && hit.who.living) vsAskAside(hit.who.living);
      if (hit.moving && long < VS_WAIT_MS) return;
      if (me0 && me0.artic && typeof drvArticHeld === 'function' && drvArticHeld(hit.name || 'something', hit.at)) { H.since = now; return; }
      // (right by where it was going, and no pose to stand in there: it stops here, that is there. It backed off and came back till it gave up)
      if (!traj && !manPoseGoal && !S.articFollow && !S.turnSpot && currentPath.length <= 1 && Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < there) {
        drvNote('near-enough', { d: +Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z).toFixed(2), by: hit.name });
        S.nearEnough = { id: state.riding, at: Date.now() };
        S.backoff = null; S.frontStuck = false; state.targetPos = { x: state.botPos.x, z: state.botPos.z };
        return;
      }
      if (long < VS_DROP_MS && traj) return;
      H.since = now;
      if (traj) {
        const G = traj.goal || traj[traj.length - 1], s = traj.from || traj[0];
        if (G && s && typeof manRememberFailed === 'function' && Number.isFinite(G.h)) manRememberFailed(s, G);
        manState.traj = null; manState.tried = '';
        currentPathKey = '';
      }
      const f = state.botRotY || 0, me = drvRiding(), L = me ? me.len / 2 : 2, back = S.rev ? -1 : 1;
      if (me && !S.backoff) { S.frontStuck = !S.rev; S.turning = false; if (S.rev) { S.rev = false; currentPathKey = ''; } drvStuckAt(state.botPos.x + Math.sin(f) * L * back, state.botPos.z + Math.cos(f) * L * back); }
      else if (S.backoff) { S.backoff = null; currentPathKey = ''; }
    }

// --- Moves made by a script ----------------------------------------------------------------------------------
// May v stand at { x, z, rotY } next? (from where it is drawn now)
function vsMayMove(v, to, opts) {
      const m = v && vsMeshOf(v.id);
      if (!m) return null;
      return vsTry(v, { x: m.position.x, z: m.position.z, h: m.rotation.y + Math.PI / 2 }, { x: to.x, z: to.z, h: (to.rotY === undefined ? m.rotation.y : to.rotY) + Math.PI / 2 }, opts);
    }
// A script's clock: () -> the milliseconds gone, as keloClock, but it stands still while the way to pose(ms) is not free.
// .stuck: the ms it has stood still for something now (0: under way), .by: what for
function vsClock(v, pose, opts = {}) {
      const ran = keloClock(); let last = 0, gone = 0;
      const f = () => {
        const now = ran(), dt = Math.max(0, now - last); last = now;
        const P = pose(gone + dt);
        const hit = P ? vsMayMove(v, P, opts) : null;
        if (hit) { f.stuck += dt; f.by = hit; if (performance.now() - vsHeld.noted > 1500) { vsHeld.noted = performance.now(); drvNote('script-held', { v: v.name, by: hit.name }); } }
        else { gone += dt; f.stuck = 0; f.by = null; }
        return gone;
      };
      f.stuck = 0; f.by = null;
      // (nothing gave way for VS_GIVE_UP_MS: it says so and the script stops there)
      f.over = () => {
        if (f.stuck < VS_GIVE_UP_MS) return false;
        state.speechBubble = `I can't go on here: ${vsPlain(f.by)} is in the way.`;
        if (typeof renderAllUI === 'function') renderAllUI();
        return true;
      };
      return f;
    }
const VS_GIVE_UP_MS = 15000;
function vsPlain(hit) {
      const v = hit && hit.id && (state.vehicles || []).find(q => q.id === hit.id);
      return v ? `the ${String(v.name).replace(/^(an?|the)\s+/i, '').replace(/[:,(].*$/, '').toLowerCase()}` : hit && hit.id === 'bowser' ? 'the fuel trailer' : 'something';
    }

// --- For the planners: the same squares, and how far the next thing is ------------------------------------------
// Is anything drawn within r of (x, z), at the heights a vehicle of this height has? (only tiles that are made: a plan never waits for them)
function vsDrawnNear(x, z, r, high = 3) {
      let bits = 0; for (let q = 0; q < VS_Q; q++) if (high > VS_HIGH[q]) bits |= 1 << q;
      const R = r / VS_CELL, cu = x / VS_CELL - 0.5, cv = z / VS_CELL - 0.5;
      for (let u = Math.ceil(cu - R); u <= cu + R; u++) for (let v = Math.ceil(cv - R); v <= cv + R; v++) {
        if ((u - cu) * (u - cu) + (v - cv) * (v - cv) > R * R) continue;
        const i = Math.floor(u / VS_N), j = Math.floor(v / VS_N), T = vsMap.tiles.get(vsKey(i, j));
        if (T && T.cells && T.cells[(v - j * VS_N) * VS_N + u - i * VS_N] & bits) return true;
      }
      return false;
    }
// How far the middle of every cell of the route grid (js/scene.js PATH_CELL) is from the nearest square with something drawn in it, for a
// machine of this height: to the centimetre, at most VS_FAR. Kept as the tiles come in: a new tile only brings nearer things, one that
// changed is worked out anew with its neighbours. (Before: cells with something near their middle, widened by whole cells. A post in a
// cell's corner was missed, and a gap a hand wider than the machine was shut.)
const VS_FAR = 4.2, vsNearG = {};
function vsBitsFor(high) { let bits = 1; for (let q = 1; q < VS_Q; q++) if (high > VS_HIGH[q] + 0.02) bits |= 1 << q; return bits; }
function vsNearGrid(high = 3, upTo = Infinity) {   // (upTo: so many tiles and no more, for vsReadyFrame)
      if (!vsReady() || typeof PATH_COLS === 'undefined') return null;
      const bits = vsBitsFor(high), N = PATH_COLS * PATH_ROWS, C = PATH_CELL;
      let G = vsNearG[bits];
      if (!G || G.d.length !== N) G = vsNearG[bits] = { d: new Float32Array(N).fill(VS_FAR), ver: new Map(), todo: new Set(vsMap.tiles.keys()) };
      if (!G.todo.size) return G.d;
      const box = (x0, z0, x1, z1) => [Math.max(0, Math.ceil((x0 - PATH_MIN_X) / C - 0.5)), Math.min(PATH_COLS - 1, Math.floor((x1 - PATH_MIN_X) / C - 0.5)), Math.max(0, Math.ceil((z0 - PATH_MIN_Z) / C - 0.5)), Math.min(PATH_ROWS - 1, Math.floor((z1 - PATH_MIN_Z) / C - 0.5))];
      // the squares of one tile told to the cells round them, inside the cells B
      const tell = (T, i, j, B) => {
        const cells = T.cells, set = (u, v) => u >= 0 && v >= 0 && u < VS_N && v < VS_N && (cells[v * VS_N + u] & bits) !== 0;
        for (let v = 0; v < VS_N; v++) for (let u = 0; u < VS_N; u++) {
          if (!(cells[v * VS_N + u] & bits)) continue;
          const x = i * VS_TILE + (u + 0.5) * VS_CELL, z = j * VS_TILE + (v + 0.5) * VS_CELL, far = set(u - 1, v) && set(u + 1, v) && set(u, v - 1) && set(u, v + 1) ? C * 0.71 : VS_FAR;
          const [c0, c1, r0, r1] = box(x - far, z - far, x + far, z + far);
          for (let r = Math.max(r0, B[2]); r <= Math.min(r1, B[3]); r++) { const dz = PATH_MIN_Z + (r + 0.5) * C - z; for (let c = Math.max(c0, B[0]), e = Math.min(c1, B[1]); c <= e; c++) { const dx = PATH_MIN_X + (c + 0.5) * C - x, d = Math.sqrt(dx * dx + dz * dz), k = r * PATH_COLS + c; if (d < G.d[k]) G.d[k] = d; } }
        }
      };
      for (const k of G.todo) {
        if (upTo <= 0) break;
        G.todo.delete(k);
        const T = vsMap.tiles.get(k), had = G.ver.get(k);
        if (!T || (had && had.sign === T.sign)) continue;
        if (T.cells || (had && had.any)) upTo--;
        G.ver.set(k, { sign: T.sign, any: Boolean(T.cells) });
        const i = T.i, j = T.j, x0 = i * VS_TILE, z0 = j * VS_TILE, B = box(x0 - VS_FAR, z0 - VS_FAR, x0 + VS_TILE + VS_FAR, z0 + VS_TILE + VS_FAR);
        if (!had || !had.any) { if (T.cells) tell(T, i, j, B); continue; }
        for (let r = B[2]; r <= B[3]; r++) for (let c = B[0]; c <= B[1]; c++) G.d[r * PATH_COLS + c] = VS_FAR;
        for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) { const Q = vsMap.tiles.get(vsKey(a, b)); if (Q && Q.cells) tell(Q, a, b, B); }
      }
      return G.d;
    }
// The body as the planners try it, standing as it does now: its drawn boxes, those next to each other and nearly as wide in one
const VS_PLAN_JOIN = 0.3;
function vsPlanBoxes(v) {
      const m = v && vsMeshOf(v.id); if (!m) return null;
      const S = vsBoxes(v.id, m), W = vsWithTool(v.id, m); if (S.plan && S.planOf === W.out) return S.plan;
      const out = [];
      let high = 0;
      for (const b of W.out) {
        const bits = vsBands(b.y0, b.y1);
        high = Math.max(high, b.y1);
        if (!bits) continue;
        const L = out[out.length - 1];
        if (L && L.bits === bits && L.ux > 0.999 && b.ux > 0.999 && Math.abs((b.x - b.hl) - (L.x + L.hl)) < 0.1) {
          const z0 = Math.min(L.z - L.hw, b.z - b.hw), z1 = Math.max(L.z + L.hw, b.z + b.hw);
          if (z1 - z0 - 2 * Math.min(L.hw, b.hw) < VS_PLAN_JOIN) { const x0 = L.x - L.hl, x1 = b.x + b.hl; L.x = (x0 + x1) / 2; L.hl = (x1 - x0) / 2; L.z = (z0 + z1) / 2; L.hw = (z1 - z0) / 2; continue; }
        }
        out.push({ x: b.x, z: b.z, ux: b.ux, uz: b.uz, hl: b.hl, hw: b.hw, bits });
      }
      S.plan = out; S.planOf = W.out; out.high = high; out.size = W.size;
      return out;
    }
function vsHigh(v) { const B = vsPlanBoxes(v); return B ? B.high : 3; }
// Is all of it clear at a pose with pad to spare, by the grid of distances alone: a few lookups. (No: not known, look closely)
function vsPoseClear(v, x, z, h, size, pad = 0) {
      const boxes = vsPlanBoxes(v), D = vsNearGrid(boxes ? boxes.high : 3); if (!D) return false;
      if (boxes && boxes.size) size = boxes.size;
      const fx = Math.sin(h), fz = Math.cos(h), L = size.len, n = Math.max(1, Math.round(L / (2 * size.half))), need = Math.hypot(L / n / 2, size.half) + VS_EDGE + 0.05 + pad;
      if (need + PATH_CELL * 0.71 >= VS_FAR) return false;
      for (let q = 0; q < n; q++) {
        const a = (size.cx || 0) - L / 2 + L * (q + 0.5) / n, X = x + fx * a, Z = z + fz * a, i = drvCell(X, Z);
        if (i < 0 || D[i] - Math.hypot(PATH_MIN_X + (i % PATH_COLS + 0.5) * PATH_CELL - X, PATH_MIN_Z + (Math.floor(i / PATH_COLS) + 0.5) * PATH_CELL - Z) < need) return false;
      }
      return true;
    }
function vsBoxClear(D, X, Z, ux, uz, hl, hw) {
      const n = Math.max(1, Math.min(6, Math.round(hl / hw))), need = Math.hypot(hl / n, hw) + 0.01;
      if (need + PATH_CELL * 0.71 >= VS_FAR) return false;
      for (let q = 0; q < n; q++) {
        const a = hl * ((2 * q + 1) / n - 1), x = X + ux * a, z = Z + uz * a, i = drvCell(x, z);
        if (i < 0 || D[i] - Math.hypot(PATH_MIN_X + (i % PATH_COLS + 0.5) * PATH_CELL - x, PATH_MIN_Z + (Math.floor(i / PATH_COLS) + 0.5) * PATH_CELL - z) < need) return false;
      }
      return true;
    }
// How many drawn squares it stands in at a pose (its nose along (sin h, cos h)), with pad round it. size: { len, half, cx }, its outline.
// Clear of everything by the grid of distances is seen with a few points along its middle; only close by the boxes are looked at
// (known: { boxes, D }, vsKnown(v): asked once by who looks at many poses in one go)
function vsKnown(v) { const boxes = vsPlanBoxes(v); return { boxes, D: vsNearGrid(boxes ? boxes.high : 3) }; }
function vsPoseHits(v, x, z, h, size, pad = 0, known = null) {
      const { boxes, D } = known || vsKnown(v);
      if (!D) return 0;
      if (boxes && boxes.size) size = boxes.size;
      const fx = Math.sin(h), fz = Math.cos(h), cx = size.cx || 0, L = size.len, half = size.half, n = Math.max(1, Math.round(L / (2 * half))), need = Math.hypot(L / n / 2, half) + VS_EDGE + 0.05;
      const faces = vsFaces();
      if (faces.length && typeof railBridgeColliderOnTop === 'function') for (const f of faces) {
        if (Math.hypot(f.x - x, f.z - z) > f.r + L / 2 + Math.abs(cx) + half + 1 || railBridgeColliderOnTop(x, z)) continue;
        for (const b of boxes && boxes.length ? boxes : [{ x: cx, z: 0, ux: 1, uz: 0, hl: L / 2, hw: half }]) if (vsInto({ x: x + fx * b.x - fz * b.z, z: z + fz * b.x + fx * b.z, ux: fx * b.ux - fz * b.uz, uz: fz * b.ux + fx * b.uz, hl: b.hl, hw: b.hw }, f, VS_EDGE + 0.05 + pad) > 0) return 1;
      }
      let clear = need + PATH_CELL * 0.71 < VS_FAR;
      for (let q = 0; q < n && clear; q++) {
        const a = cx - L / 2 + L * (q + 0.5) / n, X = x + fx * a, Z = z + fz * a, i = drvCell(X, Z);
        if (i < 0 || D[i] - Math.hypot(PATH_MIN_X + (i % PATH_COLS + 0.5) * PATH_CELL - X, PATH_MIN_Z + (Math.floor(i / PATH_COLS) + 0.5) * PATH_CELL - Z) < need) clear = false;
      }
      if (clear) return 0;
      const list = boxes && boxes.length ? boxes : [{ x: cx, z: 0, ux: 1, uz: 0, hl: L / 2, hw: half, bits: 255 }], E = VS_EDGE + 0.05 + pad;
      let hits = 0, ti = NaN, tj = NaN, T = null;
      for (const b of list) {
        // (its own x lies along the nose, its z to the right of it)
        const X = x + fx * b.x - fz * b.z, Z = z + fz * b.x + fx * b.z, ux = fx * b.ux - fz * b.uz, uz = fz * b.ux + fx * b.uz, hl = b.hl + E, hw = b.hw + E;
        // (this box alone is clear by the grid of distances: none of its squares need be looked at)
        if (vsBoxClear(D, X, Z, ux, uz, hl, hw)) continue;
        const ex = Math.abs(ux) * hl + Math.abs(uz) * hw, ez = Math.abs(uz) * hl + Math.abs(ux) * hw;
        for (let u = Math.floor((X - ex) / VS_CELL), u1 = Math.floor((X + ex) / VS_CELL); u <= u1; u++) for (let w = Math.floor((Z - ez) / VS_CELL), w1 = Math.floor((Z + ez) / VS_CELL); w <= w1; w++) {
          const i = Math.floor(u / VS_N), j = Math.floor(w / VS_N);
          if (i !== ti || j !== tj) { ti = i; tj = j; const Q = vsMap.tiles.get(vsKey(i, j)); T = Q ? Q.cells : null; }
          if (!T || !(T[(w - j * VS_N) * VS_N + u - i * VS_N] & b.bits)) continue;
          const dx = (u + 0.5) * VS_CELL - X, dz = (w + 0.5) * VS_CELL - Z;
          if (Math.abs(dx * ux + dz * uz) < hl && Math.abs(-dx * uz + dz * ux) < hw) hits++;
        }
      }
      return hits;
    }
// All squares between two corners looked over again, a little each frame (vsMapFrame), before anything else: the farm's yard as a tool is put on or set
// down. Off the valley's land only what is 16 u round him was: the long sprayer's tail stayed on the map where it had stood, and what was never looked at counted as clear
function vsAskLand(x0, z0, x1, z1) {
      if (!vsReady()) return;
      for (let i = Math.floor(x0 / VS_TILE); i <= x1 / VS_TILE; i++) for (let j = Math.floor(z0 / VS_TILE); j <= z1 / VS_TILE; j++) vsMap.ask.push([i, j, false]);
    }
// The same at once, a few milliseconds of each frame, for who plans a long way there from afar. Off the valley's grid a square once looked at was never
// looked at again but close by him: the bank of topsoil at the quarry, made since, was not on the map, and the low-loader drove its load into it, BUG-570
async function vsLandAgain(x0, z0, x1, z1) {
      if (!vsReady()) return;
      let t0 = performance.now();
      for (let i = Math.floor(x0 / VS_TILE); i <= x1 / VS_TILE; i++) for (let j = Math.floor(z0 / VS_TILE); j <= z1 / VS_TILE; j++) {
        const J = vsTileJob(i, j), late = async () => { if (performance.now() - t0 > 3) { await keloNextFrame(); t0 = performance.now(); } };
        if (J) { let r; do { r = J.steps.next(); await late(); } while (!r.done); vsTilePut(J, r.value); } else await late();
      }
    }
// Is there a square round these points that was never made?
function vsUnseen(points, r) {
      if (!vsReady()) return false;
      for (const p of points) for (let i = Math.floor((p.x - r) / VS_TILE); i <= (p.x + r) / VS_TILE; i++) for (let j = Math.floor((p.z - r) / VS_TILE); j <= (p.z + r) / VS_TILE; j++) if (!vsMap.tiles.has(vsKey(i, j))) return true;
      return false;
    }
// The squares round these points that were never made, now (a drive is planned: he has only just climbed in)
function vsLookAt(points, r) { for (const _ of vsLookAtSteps(points, r)); }
// (one tile a step)
function* vsLookAtSteps(points, r) {
      if (!vsReady()) return;
      for (const p of points) for (let i = Math.floor((p.x - r) / VS_TILE); i <= (p.x + r) / VS_TILE; i++) for (let j = Math.floor((p.z - r) / VS_TILE); j <= (p.z + r) / VS_TILE; j++) if (!vsMap.tiles.has(vsKey(i, j))) { vsTile(i, j); yield; }
    }
