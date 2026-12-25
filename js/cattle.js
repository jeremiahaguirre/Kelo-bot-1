// Kelo-bot-1 — js/cattle.js
// Loaded after farm2view.js and farminside.js. The cattle themselves: their bodies (assets/models/animals/*-cattle.glb,
// tools/blender/cattle/cattle.py), one skeleton of 32 bones for both breeds and every age, and how they move: planted hooves,
// grazing, eating through the headlocks, drinking, lying down front knees first and getting up hind end first, ears, tail and cud.
// Where they go and why stays in js/farm2view.js and js/farminside.js. All bones lie in one small texture, so a whole herd is
// drawn at once. Metres in the cow's own frame: +x her nose, +y up, +z her right side, her feet on y = 0.

const CATTLE = {
  bones: 32, rows: 64, max: 40,
  files: { dairy: 'dairy-cattle.glb', beef: 'beef-cattle.glb' },
  near: { low: 4, mid: 6, high: 7.5 }, mid: { low: 14, mid: 22, high: 34 },   // metres of the camera the fine and the middle body are drawn at
  stride: { dairy: 1.05, beef: 1.05 }, duty: 0.62, lift: 0.09,               // metres a stride, share of it a hoof is down, how high it swings
  down: 0.19, up: 0.27,                                                       // lying down and getting up, shares a second (about 5 and 4 s)
  see: 5.5                                                                    // metres she turns her head to him within
};
const cattle = { rigs: {}, ready: false, asked: false, mat: null, depth: null, tex: null, data: null, row: 0, mesh: {}, tab: {} };
const CB = {}; ['pelvis', 'loin', 'chest', 'neck1', 'neck2', 'head', 'jaw', 'earL', 'earR', 'udder', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6', 'FL0', 'FL1', 'FL2', 'FL3', 'FR0', 'FR1', 'FR2', 'FR3', 'HL0', 'HL1', 'HL2', 'HL3', 'HR0', 'HR1', 'HR2', 'HR3'].forEach((n, i) => { CB[n] = i; });
const CATTLE_LEGS = ['FL0', 'FR0', 'HL0', 'HR0'], CATTLE_BEAT = [0.25, 0.75, 0, 0.5];   // (left hind, left fore, right hind, right fore: a cow's four-beat walk)

// --- The skeleton ------------------------------------------------------------------------------------------------------
const cattleSs = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cattleMix = (a, b, t) => a + (b - a) * t;
const cR = new Float64Array(32 * 9), cP = new Float64Array(32 * 3), cS = new Float64Array(32 * 3), cT = new Float64Array(9), cT2 = new Float64Array(9);
function cattleMul(o, oi, a, ai, b) {   // o = a * b (b a plain 3 x 3)
      for (let r = 0; r < 3; r++) { const x = a[ai + r * 3], y = a[ai + r * 3 + 1], z = a[ai + r * 3 + 2]; for (let c = 0; c < 3; c++) o[oi + r * 3 + c] = x * b[c] + y * b[c + 3] + z * b[c + 6]; }
    }
function cattleEuler(o, yaw, pitch, roll) {   // Ry(yaw) Rz(pitch) Rx(roll)
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cz = Math.cos(pitch), sz = Math.sin(pitch), cx = Math.cos(roll), sx = Math.sin(roll);
      o[0] = cy * cz; o[1] = -cy * sz * cx + sy * sx; o[2] = cy * sz * sx + sy * cx; o[3] = sz; o[4] = cz * cx; o[5] = -cz * sx; o[6] = -sy * cz; o[7] = sy * sz * cx + cy * sx; o[8] = -sy * sz * sx + cy * cx; return o;
    }
const cattleSc = (b, x, y, z) => { cS[b * 3] = x; cS[b * 3 + 1] = y; cS[b * 3 + 2] = z; };
// Where bone b's own point p (in the model's rest frame) is, into o
function cattleAt(K, b, px, py, pz, o) {
      const r = K.rest[b], x = (px - r[0]) * cS[b * 3], y = (py - r[1]) * cS[b * 3 + 1], z = (pz - r[2]) * cS[b * 3 + 2], i = b * 9, p = b * 3;
      o[0] = cP[p] + cR[i] * x + cR[i + 1] * y + cR[i + 2] * z; o[1] = cP[p + 1] + cR[i + 3] * x + cR[i + 4] * y + cR[i + 5] * z; o[2] = cP[p + 2] + cR[i + 6] * x + cR[i + 7] * y + cR[i + 8] * z; return o;
    }
const cattleRel = (K, b, par, yaw, a, r) => { cattleHang(K, b, par); cattleEuler(cT, yaw, a, r); cattleMul(cR, b * 9, cR, par * 9, cT); };
const cattleV = [0, 0, 0], cattleW = [0, 0, 0];
const cattleHang = (K, b, parent) => { const r = K.rest[b]; cattleAt(K, parent, r[0], r[1], r[2], cattleV); cP[b * 3] = cattleV[0]; cP[b * 3 + 1] = cattleV[1]; cP[b * 3 + 2] = cattleV[2]; };
// Her age: the file has the grown cow and her calf (js: K.old, K.young); anything between is a mix of the two, bones and skin alike (0 grown, 1 newborn)
function cattleAge(K, c) {
      if (K.c === c) return K; K.c = c; const A = K.old, B = K.young, mix = (a, b, o) => { for (let i = 0; i < a.length; i++) if (typeof a[i] === 'number') o[i] = a[i] + (b[i] - a[i]) * c; else mix(a[i], b[i], o[i]); return o; };
      for (const k in A) if (typeof A[k] === 'number') K[k] = A[k] + (B[k] - A[k]) * c; else K[k] = mix(A[k], B[k], K[k] || A[k].map(v => (typeof v === 'number' ? 0 : v.slice()))); return K;
    }
function cattleBuild(K, calf, udder) {
      cattleAge(K, calf); cS.fill(1); const u = Math.max(0.25, udder); cattleSc(CB.udder, u, u, u); K.under = K.low;
    }
// Lying, her weight spreads her barrel on the straw: lower and wider. How far that and her folded legs let her down, fore and hind
const cattleFlat = lie => cattleSs(lie, 0.62, 1);
const cattleDropF = (K, lie) => (K.under + K.liftF) * K.sink * (0.80 * cattleSs(lie, 0.08, 0.42) + 0.20 * cattleSs(lie, 0.72, 1)) + K.flat * (K.rest[2][1] - K.low) * K.by * cattleFlat(lie);
const cattleDropH = (K, lie) => (K.under + K.liftH) * K.sinkH * cattleSs(lie, 0.40, 0.86) + (K.flat * (K.rest[2][1] - K.low) * K.by + K.rear * K.by) * cattleFlat(lie);
// The lowest point of a hoof turned by th about its fetlock: heel, toe, the front of the claws, the fetlock's own front and back
function cattleHoofLow(K, tx, ty, th) {
      const s = Math.sin(th), c = Math.cos(th), k = K.toe; let lo = 9; for (const [x, y] of [[tx - k, ty], [tx + k, ty], [tx + k, ty + k * 0.75], [k * 0.75, -k * 0.35], [-k * 0.8, -k * 0.4]]) lo = Math.min(lo, x * s + y * c); return lo;
    }
const cattleTilt = (K, q, lie) => Math.atan2(K.liftF - cattleDropF(K, lie) - K.liftH + cattleDropH(K, lie), K.rest[CB.FL0][0] - K.rest[CB.HL0][0]) + (q.pitch || 0);   // (her trunk's slope, one end lower than the other)
function cattleLink(K, a, b, o) { const p = K.rest[a], q = K.rest[b], x = (q[0] - p[0]) * cS[a * 3], y = (q[1] - p[1]) * cS[a * 3 + 1]; o.l = Math.hypot(x, y); o.a = Math.atan2(x, -y); return o; }
const cL0 = { l: 0, a: 0 }, cL1 = { l: 0, a: 0 }, cL2 = { l: 0, a: 0 }, cL3 = { l: 0, a: 0 }, cFoot = [0, 0, 0];
// q: how she is held now. lie 0..1, foot[4] {x, y, z, p (its pitch)} on the ground, neck {a (at rest 0, down -), yaw, head}, jaw, ear[2] {y, z}, tail {x, z, side},
// roll, pitch, bend, sway, heave (up), breath, calf, udder, floor(x, z) -> height. Into M (12 numbers a bone, three rows).
function cattlePose(K, q, M) {
      cattleBuild(K, q.calf, q.udder);
      const lie = q.lie, side = q.side || 1, dropF = cattleDropF(K, lie), dropH = cattleDropH(K, lie), fl = cattleFlat(lie);
      cS[1] *= 1 - K.flat * 0.5 * fl; cS[2] *= 1 + 0.06 * fl; cS[4] *= 1 - K.flat * fl; cS[5] *= 1 + 0.10 * fl; cS[7] *= 1 - K.flat * fl; cS[8] *= 1 + 0.05 * fl;
      const yF = K.liftF - dropF + q.heave, yH = K.liftH - dropH + q.heave, fx = K.rest[CB.FL0][0], hx = K.rest[CB.HL0][0], pitch = cattleTilt(K, q, lie), roll = q.roll + side * K.roll * cattleSs(lie, 0.45, 1);
      // trunk: pelvis, loin, chest, bent a little to the side she turns to
      const y0 = yH + (yF - yH) * (0 - hx) / (fx - hx), P = K.rest, O = P[2];
      cattleEuler(cT, -q.bend * 0.5, pitch, roll); for (let i = 0; i < 9; i++) cR[i] = cT[i];
      cattleEuler(cT, 0, pitch, roll * 0.75); for (let i = 0; i < 9; i++) cR[9 + i] = cT[i];
      cattleEuler(cT, q.bend * 0.5, pitch, roll * 0.5); for (let i = 0; i < 9; i++) cR[18 + i] = cT[i];
      cP[6] = O[0] * cS[6] * Math.cos(pitch) + K.back * cattleSs(lie, 0.1, 0.45); cP[7] = O[1] + y0 + O[0] * Math.sin(pitch); cP[8] = q.sway;
      // (loin and pelvis hung back from the chest)
      { const r = P[1], x = (r[0] - O[0]) * cS[6], y = (r[1] - O[1]) * cS[7]; cP[3] = cP[6] + cR[18] * x + cR[19] * y; cP[4] = cP[7] + cR[21] * x + cR[22] * y; cP[5] = cP[8] + cR[24] * x + cR[25] * y;
        const s = P[0], x2 = (s[0] - r[0]) * cS[3], y2 = (s[1] - r[1]) * cS[4]; cP[0] = cP[3] + cR[9] * x2 + cR[10] * y2; cP[1] = cP[4] + cR[12] * x2 + cR[13] * y2; cP[2] = cP[5] + cR[15] * x2 + cR[16] * y2; }
      cS[7] *= 1 + q.breath * 0.4; cS[8] *= 1 + q.breath; cS[5] *= 1 + q.breath;
      // legs
      for (let i = 0; i < 4; i++) {
        const front = i < 2, b = CB[CATTLE_LEGS[i]], par = front ? 2 : 0, F = q.foot[i], T = front ? K.toeF : K.toeH, sg = i & 1 ? 1 : -1; cattleHang(K, b, par);
        cattleLink(K, b, b + 1, cL0); cattleLink(K, b + 1, b + 2, cL1); cattleLink(K, b + 2, b + 3, cL2);
        const r3 = K.rest[b + 3], tx = (T[0] - r3[0]) * cS[b * 3], ty = -r3[1] * cS[b * 3 + 1], home = T[0];
        // the hoof's place gives the fetlock's (turned about the toe); the shoulder blade glides along her ribs with the leg
        const swing = F.x - home * cS[(front ? 2 : 0) * 3];
        if (front) { const w = 1 - cattleSs(lie, 0.06, 0.36); cP[b * 3] += Math.max(-0.14, Math.min(0.14, swing * 0.42)) * w; cP[b * 3 + 1] -= Math.min(0.035, Math.abs(swing) * 0.10) * w; }
        const X = cP[b * 3], Y = cP[b * 3 + 1], Z = cP[b * 3 + 2], splay = Math.atan2((F.z - Z) * sg - (T[2] - Math.abs(K.rest[b][2])) * cS[b * 3 + 2], Y - F.y), cs = Math.cos(splay);
        let th3 = F.p, a0 = (front ? 0.8 : 0.62) * Math.atan2(swing, Y), a1 = 0, a2 = 0, ex = 0, ey = 0, dx = 0, dy = 0, d = 0;
        // (a hoof out of the leg's reach: her elbow or stifle goes toward it, only as far as it must, and behind her the heel comes up. Turned in steps, the leg snapped from one hold to another)
        const full = cL1.l + cL2.l, lim = full * 0.999 + 0.006, own = a0, heel = Math.max(0, Math.min(0.5, -swing * 3)); let lo = 0, hi = 1, m = 0, n = 0;
        for (;;) {
          th3 = F.p - heel * m; const c = Math.cos(th3), s = Math.sin(th3), fxp = F.x - (tx * c - ty * s), fyp = F.y - (tx * s + ty * c); if (m) a0 = own + (Math.atan2(fxp - X, Math.max(0.1, Y - fyp)) - cL0.a - own) * m;
          ex = X + cL0.l * Math.sin(cL0.a + a0); ey = Y - cL0.l * Math.cos(cL0.a + a0); dx = fxp - ex; dy = (fyp - ey) / Math.max(0.5, cs); d = Math.sqrt(dx * dx + dy * dy); const far = d > lim;
          if (n === 0) { if (!far) break; m = 1; n = 1; } else if (n === 1) { if (far) break; m = 0.5; n = 2; } else if (n === 10) break; else { if (far) lo = m; else hi = m; n++; m = n === 10 ? hi : (lo + hi) / 2; }
        }
        {
          const dd = Math.max(Math.abs(cL1.l - cL2.l) + 0.01, Math.min(full * 0.9995, d)), A = Math.atan2(dx, -dy), k = Math.acos(Math.max(-1, Math.min(1, (cL1.l * cL1.l + dd * dd - cL2.l * cL2.l) / (2 * cL1.l * dd)))) * (front ? 1 : -1);
          const l1 = A + k, kx = ex + cL1.l * Math.sin(l1), ky = ey - cL1.l * Math.cos(l1), l2 = Math.atan2(ex + dx - kx, ky - (ey + dy)); a1 = l1 - cL1.a; a2 = l2 - cL2.a;
        }
        let sp = splay * sg * -1;
        // folded: knees on the ground and the shins back under her; the hind legs forward along her belly, out to the side she leans from
        const w = front ? cattleSs(lie, 0.06, 0.36) : cattleSs(lie, 0.52, 0.9);
        if (w > 0) {
          let f0, f1, f2, f3, fs;
          if (front) {
            f0 = K.foldF[0]; const ky = Y - cL0.l * Math.cos(cL0.a + f0); f1 = Math.acos(Math.max(-1, Math.min(1, (ky - K.knee) / cL1.l))) - cL1.a; f2 = -1.5 - 0.16 * cattleSs(lie, 0.7, 1) - cL2.a; f3 = K.foldF[1] - cattleSs(lie, 0.3, 0.6) * 0.25; fs = 0.05 * sg;
          } else {
            const up = sg === side; f0 = K.foldH[0]; const ky = Y - cL0.l * Math.cos(cL0.a + f0); f1 = -Math.acos(Math.max(-1, Math.min(1, (ky - K.hock) / cL1.l))) - cL1.a; f2 = K.foldH[1] - cL2.a; f3 = K.foldH[1] + 0.05; fs = up ? -0.30 * sg : 0.02 * sg;
          }
          a0 = cattleMix(a0, f0, w); a1 = cattleMix(a1, f1, w); a2 = cattleMix(a2, f2, w); th3 = cattleMix(th3, f3, w); sp = cattleMix(sp, fs, w);
          { const el = Y - cL0.l * Math.cos(cL0.a + a0), kn = front ? K.knee : K.hock; if (el - cL1.l * Math.cos(cL1.a + a1) < kn) { const a = Math.acos(Math.max(-1, Math.min(1, (el - kn) / cL1.l))); a1 = (Math.sign(cL1.a + a1) || 1) * a - cL1.a; } }   // (nor a knee)
          // (on the way down no shin goes through the ground: laid along it instead)
          const dir = front ? -1 : 1, ky = Y - cL0.l * Math.cos(cL0.a + a0) - cL1.l * Math.cos(cL1.a + a1), least = Math.acos(Math.max(-1, Math.min(1, (ky - K.shin * (front ? 1 : 1.12)) / cL2.l)));
          const kw = cattleSs(w, 0, 0.14), th0 = th3; if ((a2 + cL2.a) * dir < least) a2 = cattleMix(a2, least * dir - cL2.a, kw);
          const fy = ky - cL2.l * Math.cos(cL2.a + a2); for (let k = 0; k < 40 && cattleHoofLow(K, tx, ty, th3) + fy < 0; k++) th3 += dir * 0.05; th3 = cattleMix(th0, th3, kw);
        }
        const A = [a0, a1, a2, th3];
        const cx = Math.cos(sp), sx = Math.sin(sp); for (let k = 0; k < 4; k++) { const c = Math.cos(A[k]), s = Math.sin(A[k]), o = (b + k) * 9; cR[o] = c; cR[o + 1] = -s; cR[o + 2] = 0; cR[o + 3] = cx * s; cR[o + 4] = cx * c; cR[o + 5] = -sx; cR[o + 6] = sx * s; cR[o + 7] = sx * c; cR[o + 8] = cx; if (k) cattleHang(K, b + k, b + k - 1); }   // (Rx(sp) Rz(A[k]))
      }
      // neck and head
      const n = q.neck, bank = roll * 0.3, na = pitch * 0.6 + n.a, reach = cattleReach(K, n.a); cattleSc(CB.neck1, reach, reach, 1); cattleSc(CB.neck2, reach, reach, 1);
      for (let j = 0; j < 3; j++) { const b = 3 + j; cattleHang(K, b, 2 + j); cattleEuler(cT, n.yaw * (j === 0 ? 0.35 : j === 1 ? 0.72 : 1), j === 2 ? pitch * 0.3 + n.head : na * 0.9 - (j ? cattleCrest(na) : 0), bank); for (let i = 0; i < 9; i++) cR[b * 9 + i] = cT[i]; }   // (neck1, neck2, head)
      cattleRel(K, CB.jaw, CB.head, q.jawSide * 0.10, -q.jaw * 0.16, 0);
      cattleRel(K, CB.earL, CB.head, q.ear[0].y, 0, q.ear[0].z); cattleRel(K, CB.earR, CB.head, -q.ear[1].y, 0, -q.ear[1].z);
      cattleHang(K, CB.udder, 0); { const u = cattleSs(lie, 0.5, 0.9); cP[CB.udder * 3 + 1] += K.udderUp * u; cS[CB.udder * 3 + 1] *= 1 - 0.30 * u; } cattleEuler(cT, 0, pitch * 0.4, roll * 0.8 + q.sway * 0.8); for (let i = 0; i < 9; i++) cR[CB.udder * 9 + i] = cT[i];
      // tail: hung down behind her, swung, and laid along whatever it reaches (the straw, never through it)
      for (let k = 0; k < 6; k++) {
        const b = CB.tail1 + k, r = K.rest[b], e = k < 5 ? K.rest[b + 1] : K.tailEnd; cattleHang(K, b, k ? b - 1 : 0);
        const lx = e[0] - r[0], lyy = (e[1] - r[1]) * cS[b * 3 + 1], len = Math.hypot(lx, lyy), g = k / 5, sw = q.tail.z * (0.35 + g * 0.8) + (q.tail.side || 1) * K.curl * fl * (k ? 1 : 0.5), lf = q.tail.x * (1 - g * 0.5) + (k ? 0 : pitch * 0.5);
        let dx = lx / len - Math.sin(lf), dy = lyy / len * Math.cos(sw), dz = Math.sin(sw); { const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; }
        const gy = q.floor ? q.floor(cP[b * 3], cP[b * 3 + 2]) : 0, room = cP[b * 3 + 1] - gy - (k > 3 ? 0.034 : 0.02);
        if (-dy * len > room) {   // on the ground: on along it, to the side and round toward her flank
          dy = -Math.max(-0.4, Math.min(1, room / len)); const hz = Math.sqrt(Math.max(0, 1 - dy * dy)), t = (q.tail.side || 1) * (1.15 + 0.22 * k + 0.75 * fl * (k > 1 ? 1 : 0.5)); dx = -Math.cos(t) * hz; dz = Math.sin(t) * hz;
        }
        cattleArc(cR, b * 9, lx / len, lyy / len, dx, dy, dz);
      }
      // out: skin matrices
      for (let b = 0; b < 32; b++) {
        const i = b * 9, p = b * 3, o = b * 12, r = P[b], sx = cS[p], sy = cS[p + 1], sz = cS[p + 2];
        for (let k = 0; k < 3; k++) { const x = cR[i + k * 3] * sx, y = cR[i + k * 3 + 1] * sy, z = cR[i + k * 3 + 2] * sz; M[o + k * 4] = x; M[o + k * 4 + 1] = y; M[o + k * 4 + 2] = z; M[o + k * 4 + 3] = cP[p + k] - x * r[0] - y * r[1] - z * r[2]; }
      }
      return M;
    }
// The turn that takes the direction (ax, ay, 0) into (bx, by, bz)
function cattleArc(o, i, ax, ay, bx, by, bz) {
      const vx = ay * bz, vy = -ax * bz, vz = ax * by - ay * bx, c = ax * bx + ay * by, k = 1 / Math.max(0.02, 1 + c);
      o[i] = vx * vx * k + c; o[i + 1] = vx * vy * k - vz; o[i + 2] = vx * vz * k + vy; o[i + 3] = vx * vy * k + vz; o[i + 4] = vy * vy * k + c; o[i + 5] = vy * vz * k - vx; o[i + 6] = vx * vz * k - vy; o[i + 7] = vy * vz * k + vx; o[i + 8] = vz * vz * k + c;
    }
// The neck's angle that brings her muzzle to a height (metres over her feet), standing or lying as she is
function cattleNeckTo(K, q, h, near) {
      cattleBuild(K, q.calf, q.udder);
      const P = K.rest, O = P[2], n0 = P[CB.neck1], fx = P[CB.FL0][0], hx = P[CB.HL0][0], yF = K.liftF - cattleDropF(K, q.lie) + q.heave, yH = K.liftH - cattleDropH(K, q.lie) + q.heave, t = cattleTilt(K, q, q.lie), up = 1 - K.flat * cattleFlat(q.lie);
      const y0 = O[1] + yH + (yF - yH) * (0 - hx) / (fx - hx) + O[0] * Math.sin(t) + (n0[0] - O[0]) * Math.sin(t) + (n0[1] - O[1]) * up * Math.cos(t);
      const seg = (a, b) => [b[0] - a[0], b[1] - a[1]], A = seg(n0, P[CB.neck2]), B = seg(P[CB.neck2], P[CB.head]), C = seg(P[CB.head], K.muzzle), y = (v, w) => v[0] * Math.sin(w) + v[1] * Math.cos(w);
      const at = a => { const n = t * 0.6 + a, k = cattleReach(K, a); return y0 + y(A, n * 0.9) * k + y(B, n * 0.9 - cattleCrest(n)) * k + y(C, t * 0.3 + cattleHeadFor(a, q.tuck || 0)); };
      let lo = -2.05, hi = 0.35, n = 16; if (near != null) { const a = Math.max(lo, near - 0.06), b = Math.min(hi, near + 0.06); if (at(a) <= h && at(b) >= h) { lo = a; hi = b; n = 9; } }   // (hardly moved since the last time: looked for close by)
      for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (at(m) > h) hi = m; else lo = m; } return (lo + hi) / 2;
    }
const cattleReach = (K, a) => 1 + K.reach * cattleSs(-a, 0.7, 1.5);   // (the short thick neck of an Angus drawn out to the grass)
const cattleCrest = a => 0.24 * cattleSs(-a, 0.1, 1.1);   // (the neck held out straight as it goes down)
const cattleHeadFor = (a, tuck = 0) => (a < 0 ? Math.max(-0.52, a * 0.34) : a * 0.5) - tuck;   // (the nose comes down with the neck, the face near upright at the grass)
function cattleRig(kind, x) {   // from the file's own bones
      const form = (y, leg, H, k = 0, s = 0.032 * leg) => ({ rest: y.rest, toeF: y.toe.F, toeH: y.toe.H, tailEnd: [...y.tailEnd, 0], muzzle: y.muzzle, eye: y.eye, low: y.low + 0.005, wide: H[3], lay: H[4], toe: 0.05 * leg, shin: s, knee: 0.045 * leg + k, hock: 0.057 * leg, standH: H[0], stallH: H[1], lieH: H[2] });
      const beef = kind === 'beef';
      return cattleAge({ kind, old: form(x, beef ? 1.24 : 1.02, beef ? [0.95, 0.50, 0.62, 0.365, 0.42] : [0.97, 0.52, 0.62, 0.297, 0.36]), young: form(x.calf, beef ? 1.42 : 1.22, beef ? [1.20, 0.90, 0.82, 0.245, 0.26] : [1.13, 0.85, 0.78, 0.20, 0.20], beef ? 0.020 : 0.012, beef ? 0.056 : 0.046), sink: 0.955, sinkH: 0.955, roll: 0.20, flat: 0.17, rear: 0.045, back: 0, udderUp: beef ? 0 : 0.09, foldF: [-0.10, -2.2], foldH: [0.72, 1.50], curl: 0.55, reach: beef ? 0.12 : 0, liftF: 0, liftH: 0, under: 0, by: 1, ly: 1, lt: 1 }, 0);
    }

// --- How one of them moves: carried from frame to frame ---------------------------------------------------------------
function cattleNew(s, K) {
      const r = { K, ph: Math.random(), foot: [], q: { foot: [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, p: 0 })), neck: { a: 0, yaw: 0, head: 0 }, ear: [{ y: 0, z: 0 }, { y: 0, z: 0 }], tail: { x: 0, z: 0, side: 1 }, lie: s.lie, roll: 0, pitch: 0, bend: 0, sway: 0, heave: 0, breath: 0, calf: 0, udder: 1, jaw: 0, jawSide: 0, side: 1, floor: null },
        x: s.x, z: s.z, h: s.h, lead: 0, neckA: 0, yaw: 0, t: Math.random() * 100, earT: [0, 0], earK: [0, 0], swish: 0, swishAt: 2 + Math.random() * 6, chewT: 0, chew: 1, seed: cattleSeed(s.id), row: 0, lod: 2, bend: 0 };
      r.q.side = r.seed & 1 ? 1 : -1; r.q.tail.side = -r.q.side; cattlePlant(r, s); return r;
    }
function cattleSeed(id) { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; }
const cattleCalfness = sc => Math.max(0, Math.min(1, (1 - sc) / 0.52));
// Up the trailer's step and along its floor to her place (js/farmhaul.js sets s.berth), at a walk; the distance she came on
function cattleBoard(s, dt) {
      const B = s.berth, dx = B.x - s.x, dz = B.z - s.z, d = Math.hypot(dx, dz), y0 = getAnalyticalGroundHeight(s.x, s.z), k = Math.min(d, 0.8 * FARM_U * dt); if (s.deck == null) s.deck = y0;
      const want = d > 0.4 ? Math.atan2(-dz, dx) : B.h; let dh = want - s.h; while (dh > Math.PI) dh -= 6.2832; while (dh < -Math.PI) dh += 6.2832; s.h += Math.sign(dh) * Math.min(Math.abs(dh), 1.6 * dt); s.g *= Math.max(0, 1 - dt * 3);
      s.deck += Math.max(-1, Math.min(1, (B.y - s.deck) / (0.5 * FARM_U * dt || 1))) * 0.5 * FARM_U * dt; s.mode = 'stand';
      if (Math.abs(dh) < 0.8 && k > 0) { s.x += dx / d * k; s.z += dz / d * k; }
      if (d < 0.02 && Math.abs(dh) < 0.02 && Math.abs(B.y - s.deck) < 0.02) { s.in = 1; s.h = B.h; s.deck = B.y; } return k;
    }
// Thirsty: from her stall to the waterer in the cross-over (an open tank, its lip 8.05 m out and 0.63 up, z 1.9, the water 0.59: tools/blender/farm/stalls.py),
// a grown one in the calving pen to the tank there; then home. True: she is seen to. One at a tank at a time
const CATTLE_WATER = { x: 8.05, z: 1.9, h: 0.605, penZ: -1.0, reach: 1.02 }   // (reach: from her middle to the lip, her chin over it and her muzzle in);
function cattleDrink(s, night) {
      const q = s.stall, W = CATTLE_WATER; if (!cattle.ready || !q || s.kind === 'hen') return false;
      if (s.thirst) {   // she is there, or has drunk
        if (!s.drinking) { s.drinking = W.h / s.sc; s.mode = 'stand'; s.t = 14 + Math.random() * 14; return true; }
        s.drinking = 0; s.thirst = null; if (q.pen) { s.path = [farmBarnPt(q.side * 6.6, W.penZ, true), farmBarnPt(q.side * q.x, q.z)]; }
        else s.path = [farmBarnPt(q.side * FARM_BARN.alley, W.z, true), farmBarnPt(q.side * FARM_BARN.alley, q.z), farmBarnPt(q.side * FARM_BARN.stall, q.z)];
        s.pi = 0; s.mode = 'walk'; return true;
      }
      if (typeof farmLoft !== 'undefined' && farmLoft.quiet > Date.now()) return false;   // (he works in there)
      if (s.feeding || s.lie > 0.1 || s.sc < 0.75 || (!q.pen && !farmBarnAlleyFree(s, true)) || Math.random() > (night ? 0.05 : 0.18)) return false;
      const hole = q.pen ? 'pen' + q.side : 'tank' + q.side; for (const o of farm2V.big || []) if (o !== s && o.thirst === hole) return false;
      s.thirst = hole; s.errand = !q.pen; const r = W.reach * s.sc, z = q.pen ? W.penZ : W.z;
      s.path = q.pen ? [farmBarnPt(q.side * 6.4, z), farmBarnPt(q.side * (W.x - r), z)] : [farmBarnPt(q.side * FARM_BARN.alley, q.z, true), farmBarnPt(q.side * FARM_BARN.alley, z), farmBarnPt(q.side * (W.x - r), z)]; s.pi = 0; s.mode = 'walk'; return true;
    }
// Half her width, in metres, at her size (js/farm2view.js: her body in his way; js/farm2year.js: where he stands beside her)
const cattleHalf = s => (cattle.ready && cattle.rigs[s.kind] ? cattleAge(cattle.rigs[s.kind], cattleCalfness(s.sc)).wide : (FARM2_BREEDS[s.kind] || FARM2_BREEDS.dairy).body[1]) * s.sc;
// Where his hand lies on her: on her flank on side k (1 her right, -1 her left), h metres up, or on a calf's back; along: metres before her middle. From her own skin as she is
// held now, an open hand's thickness off it. Into o (the world); null before her body is there
const cattleTouchM = new Float32Array(32 * 12);
function cattleTouch(s, k, along, h, o) {
      const r = s.rig; if (!cattle.ready || !r || !r.q) return null;
      const c = cattleCalfness(s.sc), M = cattlePose(r.K, r.q, cattleTouchM), A = cattle.mesh[s.kind][1].geometry.attributes, P = A.position, Q = A.cwCalf, I = A.skinIndex, W = A.skinWeight, x0 = along / s.sc, y0 = h / s.sc, calf = s.sc < 0.8; let best = null, bx = x0, by = y0, bz = 0;
      for (let i = 0; i < P.count; i++) {
        const px = P.getX(i) + (Q.getX(i) - P.getX(i)) * c, py = P.getY(i) + (Q.getY(i) - P.getY(i)) * c, pz = P.getZ(i) + (Q.getZ(i) - P.getZ(i)) * c; if (pz * k < 0 || Math.abs(px - x0) > 0.4) continue; let x = 0, y = 0, z = 0;
        for (let j = 0; j < 4; j++) { const w = j === 0 ? W.getX(i) : j === 1 ? W.getY(i) : j === 2 ? W.getZ(i) : W.getW(i); if (!w) continue; const m = (j === 0 ? I.getX(i) : j === 1 ? I.getY(i) : j === 2 ? I.getZ(i) : I.getW(i)) * 12; x += w * (M[m] * px + M[m + 1] * py + M[m + 2] * pz + M[m + 3]); y += w * (M[m + 4] * px + M[m + 5] * py + M[m + 6] * pz + M[m + 7]); z += w * (M[m + 8] * px + M[m + 9] * py + M[m + 10] * pz + M[m + 11]); }
        if (Math.abs(x - x0) > 0.11 || (calf ? Math.abs(z) > 0.16 : Math.abs(y - y0) > 0.09)) continue;
        const v = calf ? y : z * k; if (best == null || v > best) { best = v; if (calf) { by = y; bz = z; } }
      }
      if (best == null) best = calf ? y0 : r.K.wide;
      const L = FARM_U * s.sc, off = 0.015 / s.sc, X = bx, Y = calf ? by + off : by, Z = calf ? bz : (best + off) * k, ca = Math.cos(s.h), sa = Math.sin(s.h); return o.set(s.x + (X * ca + Z * sa) * L, s.y + Y * L, s.z + (-X * sa + Z * ca) * L);
    }
// Where each hoof stands when she stands square, in the world
function cattleHome(r, s, i, o) {
      const K = cattleAge(r.K, cattleCalfness(s.sc)), T = i < 2 ? K.toeF : K.toeH, L = FARM_U * s.sc, x = T[0] * L, z = T[2] * (i & 1 ? 1 : -1) * L, a = Math.cos(s.h), n = Math.sin(s.h);
      o.x = s.x + x * a + z * n; o.z = s.z - x * n + z * a; return o;
    }
const cattleO = { x: 0, z: 0 };
function cattlePlant(r, s) { r.foot = [0, 1, 2, 3].map(i => { const o = cattleHome(r, s, i, {}); return { x: o.x, z: o.z, w: -1, w0: 0, lx: o.x, lz: o.z, up: 0 }; }); r.x = s.x; r.z = s.z; r.h = s.h; }
function cattleGround(s, x, z) { const dairy = typeof farmMilkGround === 'function' ? farmMilkGround(s, x, z) : null; if (dairy !== null) return dairy; const f = (s.area === 'barn' || s.barnTrip) && typeof farmInFloor === 'function' ? farmInFloor(x, z, true) : null; return f != null ? f : s.boarded ? s.y : getAnalyticalGroundHeight(x, z); }
const cattleAtNow = { x: 0, z: 0, h: 0, sc: 1 };
// Her four hooves, one small piece of way on: down they stay where they are, up they swing to where her body will want them. Each goes by its own place's way: in a
// turn the fore ones go one way and the hind ones the other (led by her middle's way alone they were left up to 0.4 m behind, drawn off the ground and dragged)
const cattleVX = [0, 0, 0, 0], cattleVZ = [0, 0, 0, 0], cattleHX = [0, 0, 0, 0], cattleHZ = [0, 0, 0, 0];
function cattleStride(r, s, dx, dz, dh, dt) {
        const K = r.K, L = FARM_U * s.sc, ca = Math.cos(s.h), sa = Math.sin(s.h), u = CATTLE.duty, cap = 2.4 * L * dt, ease = Math.min(1, dt * 14);
        let go = 0; for (let i = 0; i < 4; i++) { cattleHome(r, s, i, cattleO); const hx = cattleHX[i] = cattleO.x, hz = cattleHZ[i] = cattleO.z, mx = dx + (hz - s.z) * dh, mz = dz - (hx - s.x) * dh; cattleVX[i] = mx * ca - mz * sa; cattleVZ[i] = mx * sa + mz * ca; go = Math.max(go, Math.hypot(mx, mz)); }
        // (short steps going slowly, pushed aside or turning on the spot)
        if (go > 1e-4) { const v = go / (dt * L || 1), want = Math.min(1, 0.4 + 0.65 * v) * (1 - 0.35 * Math.min(1, Math.abs(dh) * 0.7 * L / go)); r.pace = r.pace ? r.pace + (want - r.pace) * Math.min(1, dt * 6) : want; }
        const stride = CATTLE.stride[K.kind] * L * (r.pace || 1);
        const moving = go > 1e-4, step = go / stride; if (moving) r.ph = (r.ph + step) % 1;
        let up = 0; for (const f of r.foot) if (f.w >= 0) up++;
        const lift = (f, w0) => { f.w = 0; f.w0 = w0; f.lx = f.x; f.lz = f.z; f.ex = f.ez = null; up++; };
        for (let i = 0; i < 4; i++) {
          const f = r.foot[i], X0 = cattleHX[i], Z0 = cattleHZ[i], k = moving ? 1 / go : 0; let e = 0;
          f.vx = (f.vx || 0) + (cattleVX[i] * k - (f.vx || 0)) * ease; f.vz = (f.vz || 0) + (cattleVZ[i] * k - (f.vz || 0)) * ease;
          if (moving) {
            const p = (r.ph + CATTLE_BEAT[i]) % 1, w = (p - u) / (1 - u), ox = (f.x - X0) * ca - (f.z - Z0) * sa, oz = (f.x - X0) * sa + (f.z - Z0) * ca, v = Math.hypot(cattleVX[i], cattleVZ[i]);
            // (setting off from a stand, or turned another way, a hoof too far behind for its turn is brought up at once, to where its turn has it)
            const back = v > 0.3 * go ? (ox * cattleVX[i] + oz * cattleVZ[i]) / v : 0;
            if (w < 0 && f.w < 0 && (back < -(p < u - 0.1 ? u / 2 - 0.03 : u / 2 + 0.005) * stride || (up < 2 && Math.hypot(ox, oz) > (u / 2 + 0.05) * stride))) { f.next = p >= u - 0.1; lift(f, 0); f.early = f.landEarly = true; }
            if (f.early) { f.w = Math.min(1, f.w + step / 0.28); e = (f.next ? u / 2 : Math.max(0, u / 2 - p)) * stride; if (f.w >= 1) f.early = false; }
            else {
              if (w >= 0 && f.w < 0 && !f.done) { lift(f, w); f.sw = true; }
              if (w < 0) { f.done = false; if (f.w >= 0) f.w = Math.min(1, f.w + step / 0.2); e = Math.max(0, u / 2 - p) * stride; f.sw = f.sw && p < u / 2; }
              else if (f.w >= 0) { f.w = Math.max(f.w, Math.min(1, f.w + step / 0.2, f.sw ? (w - f.w0) / Math.max(0.05, 1 - f.w0) : 1)); if (f.sw) e = ((1 - w) * (1 - u) + u / 2) * stride; }   // (one still up from before its turn is set down first)
            }
          } else if (f.w >= 0) { f.w = Math.min(1, f.w + dt / 0.35); f.early = f.landEarly = false; }
          else if (up === 0 && Math.hypot(X0 - f.x, Z0 - f.z) > 0.07 * L) lift(f, 0);   // (standing again: she sets her feet under her one by one)
          if (f.w >= 0) {
            // (where it is bound for, in her own frame: carried over to a new one, not jumped to, as she stops or turns)
            const tx = f.vx * e, tz = f.vz * e; if (f.ex == null) { f.ex = tx; f.ez = tz; } else { const ax = (tx - f.ex) * ease, az = (tz - f.ez) * ease, a = Math.hypot(ax, az), k = a > cap ? cap / a : 1; f.ex += ax * k; f.ez += az * k; }
            const g = f.w * f.w * (3 - 2 * f.w), X = X0 + f.ex * ca + f.ez * sa, Z = Z0 - f.ex * sa + f.ez * ca; f.x = f.lx + (X - f.lx) * g; f.z = f.lz + (Z - f.lz) * g; f.up = Math.sin(f.w * Math.PI);
            if (f.w >= 1) { f.w = -1; f.up = 0; f.done = moving && (f.landEarly ? f.next : f.sw); f.landEarly = f.sw = false; }
          }
        }
    }
// Dead: on her right side, half her width off the ground, legs, neck and tail let down onto it. r.fall 0..1 is how far she has gone over
function cattleFallen(r, s, dt, c, M) {
      const K = cattleAge(r.K, c), q = r.q, k = r.fall = r.fall == null ? 1 : Math.min(1, r.fall + dt / 1.6), e = k * k * (3 - 2 * k), w = K.wide; q.calf = c; q.udder = s.ref && s.ref.calf ? 0.3 + 0.7 * c : 1;
      q.lie = s.lie * (1 - e); q.sway = q.heave = q.roll = q.pitch = q.bend = q.breath = q.jaw = q.jawSide = q.tuck = 0; q.curl = 0;
      for (let i = 0; i < 4; i++) { const T = i < 2 ? K.toeF : K.toeH, F = q.foot[i], low = i & 1; F.x = T[0] + (i < 2 ? 0.10 : -0.06) * e * (low ? 1 : 0.2); F.y = 0.05 * e; F.z = (low ? 1 : -1) * T[2] * (1 - e) + e * (low ? w - K.toe * 0.62 : w - K.toe * 2.6); F.p = -0.35 * e; }
      q.neck.a = -0.30 * e; q.neck.head = -0.10 * e; q.neck.yaw = -K.lay * e; for (const E of q.ear) { E.y = -0.3; E.z = 0.1; } q.ear[1].z = 0.1 - 1.15 * e; q.tail.x = 0; q.tail.z = 1.35 * (w - 0.02) * (1 + 0.1 * c) * e * (c > 0 ? 1 - 0.35 * c : 1); r.x = s.x; r.z = s.z; r.h = s.h; return cattlePose(K, q, M);
    }
// One step of time for her: hooves, neck, ears, tail; then her bones into M
function cattleMove(r, s, dt, near, M) {
      const K = r.K, q = r.q, L = FARM_U * s.sc, c = cattleCalfness(s.sc), dx = s.x - r.x, dz = s.z - r.z, d = Math.hypot(dx, dz); let dh = s.h - r.h; while (dh > Math.PI) dh -= 6.2832; while (dh < -Math.PI) dh += 6.2832;
      if (s.dead) return cattleFallen(r, s, dt, c, M); if (s.area !== 'barn') { s.drinking = 0; s.thirst = null; }
      r.t += dt; q.lie = s.lie; q.calf = c; q.udder = s.ref && s.ref.calf ? 0.3 + 0.7 * c : 1;
      const ca = Math.cos(s.h), sa = Math.sin(s.h);
      if (d > 1.6 * L + 1.2 * dt * 2 * FARM_U || (s.boarded && !(s.in < 1)) || s.dead || s.lie > 0.62 || !near) { cattlePlant(r, s); if (!near && d > 0) r.ph = (r.ph + d / (CATTLE.stride[K.kind] * L)) % 1; }
      else {
        // (a slow frame is walked in small steps: in one long one she left her hooves behind her)
        const n = Math.max(1, Math.min(16, Math.ceil((d + Math.abs(dh) * 0.8 * L) / (0.07 * L)))), at = cattleAtNow; at.sc = s.sc;
        for (let j = 1; j <= n; j++) { const k = j / n; at.x = r.x + dx * k; at.z = r.z + dz * k; at.h = r.h + dh * k; cattleStride(r, at, dx / n, dz / n, dh / n, dt / n); }
      }
      r.x = s.x; r.z = s.z; r.h = s.h;
      const slope = near && s.lie < 0.5 && !s.boarded && s.area !== 'milk';
      for (let i = 0; i < 4; i++) {
        const f = r.foot[i], F = q.foot[i], x = f.x - s.x, z = f.z - s.z; F.x = (x * ca - z * sa) / L; F.z = (x * sa + z * ca) / L;
        const gy = near ? cattleGround(s, f.x, f.z) : s.y; f.gy = f.gy == null || f.w < 0 || !near ? gy : f.gy + Math.max(-2 * FARM_U * dt, Math.min(2 * FARM_U * dt, gy - f.gy)); F.y = (f.gy - s.y) / L + f.up * CATTLE.lift; F.p = -0.55 * f.up;
        if (Math.abs(F.y) > 0.6) F.y = 0;
      }
      // her body goes with it: a sway over the standing legs, the rise and fall of the stride, breath, a weight shifted now and then
      const st = r.foot.some(f => f.w >= 0) ? 1 : 0, k = Math.min(1, dt * 5); r.st = (r.st || 0) + (st - (r.st || 0)) * k;
      q.sway = 0.018 * r.st * Math.sin(r.ph * 6.2832 + 0.6) + 0.016 * (1 - r.st) * (1 - s.lie) * Math.sin(r.t * 0.21 + r.seed) * Math.sin(r.t * 0.083); q.heave = -0.010 * r.st - 0.008 * r.st * Math.cos(r.ph * 12.566); q.roll = -q.sway * 0.8;
      const sl = slope ? Math.atan2((r.foot[0].gy + r.foot[1].gy - r.foot[2].gy - r.foot[3].gy) / (2 * L), 1.1) : 0; r.sl = (r.sl || 0) + (sl - (r.sl || 0)) * Math.min(1, dt * 6); q.pitch = r.sl - 0.02 * s.g * (1 - s.lie); q.heave -= 0.004 * s.g * (1 - s.lie);
      const turn = dt > 0 ? Math.max(-1, Math.min(1, dh / dt)) : 0; r.bend += (turn * 0.22 - r.bend) * Math.min(1, dt * 2.5); q.bend = r.bend; q.breath = 0.010 * Math.sin(r.t * (s.lie > 0.5 ? 2.6 : 3.0) + r.seed);
      if (!near) { q.neck.a = r.neckA = (TB => cattleMix(cattleMix(TB.stand, TB.stand1, c), cattleMix(TB.graze, TB.graze1, c), s.g))(cattle.tab[K.kind]) + (s.lie > 0.5 ? 0.1 : 0); q.neck.head = cattleHeadFor(r.neckA); q.neck.yaw = 0; return cattlePose(K, q, M); }
      // the head: at the grass, in the feed, to him, or carried
      const eat = s.g, want = cattleMuzzle(r, s, c); if (r.wh === undefined) r.wh = want; r.busy = Math.abs(want - r.wh) > 0.04; { const e = (want - r.wh) * Math.min(1, dt * (s.lie > 0.05 && s.lie < 0.95 ? 2.6 : 1.7)), m = 1.1 * dt; r.wh += Math.max(-m, Math.min(m, e)); }
      const walk = r.st * (0.022 * Math.sin(r.ph * 12.566 + 0.9)), graze = eat > 0.7 ? 1 : 0;
      { const tk = s.area === 'barn' && s.feeding ? 0.24 * s.g : 0; q.tuck = (q.tuck || 0) + (tk - (q.tuck || 0)) * Math.min(1, dt * 1.7); } r.neckA = cattleNeckTo(K, q, r.wh + walk, r.neckA); q.neck.a = r.neckA; q.neck.head = cattleHeadFor(r.neckA, q.tuck) + (graze ? 0.06 * Math.sin(r.t * 5.2) * Math.max(0, Math.sin(r.t * 0.9)) : 0);
      const lock = s.area === 'barn' && (s.feeding || (s.path && s.path[s.pi] && s.path[s.pi].back)) && typeof farmBarnOver === 'function' && farmBarnOver(s);   // (laid back through the headlock)
      let yaw = graze ? 0.20 * Math.sin(r.t * 0.45 + r.seed) : 0.10 * Math.sin(r.t * 0.17 + r.seed) * (1 - r.st);
      const b = typeof state !== 'undefined' && state.botPos; r.sees = false;
      if (b && !graze && s.g < 0.3 && !(s.lie > 0.05 && s.lie < 0.95)) { const vx = b.x - s.x, vz = b.z - s.z, D = Math.hypot(vx, vz); if (D < CATTLE.see * FARM_U) { let a = Math.atan2(-vz, vx) - s.h; while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; if (Math.abs(a) < 2.1) { yaw = Math.max(-0.75, Math.min(0.75, a)) * (r.st > 0.4 ? 0.3 : 0.85); r.sees = true; } } }
      if (s.area === 'barn' && !s.feeding && s.stall && !s.stall.pen) yaw *= 0.35;
      if (s.feeding && s.area === 'barn') yaw *= 0.5; if (lock && !graze) yaw = 0;
      r.yaw += (yaw - r.yaw) * Math.min(1, dt * 1.8); q.neck.yaw = r.yaw + r.bend * 0.9 * (lock ? 0.3 : 1);
      // ears: forward to what she looks at, flicked at flies; the tail swished; the jaw chewing cud lying or standing, tearing grass
      for (let e = 0; e < 2; e++) {
        r.earT[e] -= dt; if (r.earT[e] < 0) { r.earK[e] = 1; r.earT[e] = 1.5 + Math.random() * 7; } r.earK[e] = Math.max(0, r.earK[e] - dt * 2.4);
        const E = q.ear[e], y = lock ? -1.1 : (r.sees ? 0.38 : -0.12 + 0.12 * Math.sin(r.t * 0.31 + e * 2)) + 0.55 * Math.sin(r.earK[e] * 9.42) * r.earK[e]; E.y += (y - E.y) * Math.min(1, dt * 14); r.earZ = (r.earZ || 0) + ((lock ? 1 : 0) - (r.earZ || 0)) * Math.min(1, dt * 5); E.z = 0.10 - 0.8 * r.earZ - 0.35 * Math.sin(r.earK[e] * 6.28) * r.earK[e] * (1 - r.earZ);
      }
      r.swishAt -= dt; if (r.swishAt < 0) { r.swish = 1; r.swishAt = 3 + Math.random() * 9; r.sw = Math.random() < 0.5 ? 1 : -1; } r.swish = Math.max(0, r.swish - dt * 0.55);
      const sw = Math.sin(r.swish * Math.PI * 2) * Math.sin(r.swish * Math.PI) * (r.sw || 1), calm = 1 - s.lie * 0.9; q.tail.z = (sw * 0.95 + 0.06 * Math.sin(r.ph * 6.2832) * r.st + 0.03 * Math.sin(r.t * 0.7)) * calm; q.tail.x = (Math.abs(sw) * 0.35 + 0.10 * r.st) * calm;
      r.chewT -= dt; if (r.chewT < 0) { r.chew = r.chew ? 0 : 1; r.chewT = r.chew ? 35 + Math.random() * 25 : 3 + Math.random() * 3; }
      const ch = graze ? 1 : r.chew * (r.st > 0.3 ? 0 : 1) * (s.lie > 0.05 && s.lie < 0.95 ? 0 : 1), a = r.t * (graze ? 7.5 : 6.2); r.chK = (r.chK || 0) + (ch - (r.chK || 0)) * Math.min(1, dt * 4); q.jaw = r.chK * (0.5 - 0.5 * Math.cos(a)); q.jawSide = r.chK * Math.sin(a);
      return cattlePose(K, q, M);
    }
// How high her muzzle is held now, metres over her feet at a grown cow's size
function cattleMuzzle(r, s, c) {
      const T = cattleAge(r.K, c);
      if (s.lie > 0.03) { const l = s.lie, low = T.lieH * 0.5, up = T.lieH; return l < 0.5 ? cattleMix(T.standH, low, cattleSs(l, 0, 0.3)) : cattleMix(low, up, cattleSs(l, 0.6, 1)); }
      if (s.drinking) return s.drinking;
      const over = typeof farmBarnOver === 'function' && farmBarnOver(s); if (over && !(s.feeding && s.g > 0.02 && s.mode !== 'walk')) return Math.min(1.15, 0.95 / s.sc);   // (over the curb, over the tank's lip: js/farminside.js)
      const wp = s.path && s.path[s.pi], barn = (s.area === 'barn' && s.stall && !s.stall.pen) || (wp && wp.back && (s.area === 'barn' || s.barnTrip));   // (under the neck rail or in the headlock, until she has backed out of it)
      const stand = barn ? T.stallH : s.mode === 'walk' ? T.standH * 0.93 : s.mode === 'look' ? T.standH * 1.05 : T.standH;
      return cattleMix(stand, barn && s.feeding ? 0.34 / s.sc : 0.01, s.g);
    }

// --- Drawn: bones in a texture, one mesh of each body for all that wear it ------------------------------------------------
const CATTLE_VS = `
attribute vec4 cwRow; attribute vec3 cwCalf; attribute vec3 cwCalfN; attribute vec4 cwLook; attribute vec4 skinIndex; attribute vec4 skinWeight;
uniform highp sampler2D cwBones;
mat4 cwBone(float b) { int x = int(b + 0.5) * 3, y = int(cwRow.x + 0.5); vec4 a = texelFetch(cwBones, ivec2(x, y), 0), c = texelFetch(cwBones, ivec2(x + 1, y), 0), d = texelFetch(cwBones, ivec2(x + 2, y), 0);
  return mat4(a.x, c.x, d.x, 0.0, a.y, c.y, d.y, 0.0, a.z, c.z, d.z, 0.0, a.w, c.w, d.w, 1.0); }
mat4 cwSkin() { return cwBone(skinIndex.x) * skinWeight.x + cwBone(skinIndex.y) * skinWeight.y + cwBone(skinIndex.z) * skinWeight.z + cwBone(skinIndex.w) * skinWeight.w; }
`;
const CATTLE_FS = `
varying vec4 vCwLook; varying vec3 vCwP; varying vec3 vCwN; varying vec2 vCwU; varying float vCwC; varying float vCwB; uniform vec3 cwDarks[2]; uniform vec4 cwHeads[2]; uniform vec4 cwAxes[2]; vec3 cwDark; vec4 cwHead, cwAxis; float cwBeef; uniform sampler2D cwHair; uniform sampler2D cwNum;
float cwH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float cwNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(cwH(i), cwH(i + vec3(1,0,0)), f.x), mix(cwH(i + vec3(0,1,0)), cwH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cwH(i + vec3(0,0,1)), cwH(i + vec3(1,0,1)), f.x), mix(cwH(i + vec3(0,1,1)), cwH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float cwRough; float cwHairK;
void cwCoat(inout vec3 c) {
  cwBeef = step(0.5, vCwB); cwDark = mix(cwDarks[0], cwDarks[1], cwBeef); cwHead = mix(cwHeads[0], cwHeads[1], cwBeef); cwAxis = mix(cwAxes[0], cwAxes[1], cwBeef);
  float kind = floor(vCwU.x + 0.02); float hair = 1.0 - step(0.5, kind); cwRough = 0.80; cwHairK = max(hair, step(4.5, kind) * 0.6); cwRough -= 0.06 * cwBeef * hair * (1.0 - vCwC);
  if (kind > 0.5 && kind < 1.5) cwRough = 0.28; else if (kind > 1.5 && kind < 2.5) cwRough = 0.55; else if (kind > 2.5 && kind < 3.5) cwRough = 0.62;
  if (kind > 3.5 && kind < 4.5) { cwRough = 0.45; vec2 u = vec2((vCwU.x - 4.1) / 0.8, 1.0 - vCwU.y); float n = floor(vCwLook.w + 0.5); float d = u.y < 0.62 ? 1.0 : 0.0; vec2 q = vec2(u.x * 2.4 - 0.2, (u.y - 0.06) / 0.54);
    float dig = q.x < 1.0 ? floor(mod(n / 10.0, 10.0)) : mod(n, 10.0); vec2 r = vec2((dig + clamp(fract(q.x), 0.02, 0.98)) / 10.0, 1.0 - clamp(q.y, 0.0, 1.0)); if (q.x > 0.0 && q.x < 2.0 && d > 0.5) c = mix(c, vec3(0.02), texture2D(cwNum, r).r); return; }
  // the eye: near black and wet, the sky's light standing in it
  if (kind > 2.5 && kind < 3.5) c = mix(c, c * vec3(0.92, 0.72, 0.52), vCwC);   // (hair, not bare skin, where a calf has no udder yet)
  if (kind > 5.5) { cwRough = 0.08; vec3 n = normalize(vNormal); float g = 2.4 * smoothstep(0.90, 0.95, dot(n, normalize(vec3(-0.15, 0.62, 0.70)))) + 0.10 * smoothstep(0.2, 0.9, n.y); c = mix(c, vec3(0.92, 0.95, 1.0), clamp(g, 0.0, 2.4)); return; }
  c *= mix(vec3(1.0), vec3(1.0 + vCwLook.x * 0.22, 1.0 + vCwLook.x * 0.12, 1.0 - vCwLook.x * 0.05), hair);
  float dk = clamp(vCwU.y * (0.55 + vCwLook.y) * (1.0 - 0.45 * vCwC * (1.0 - smoothstep(0.86, 0.97, vCwU.y))), 0.0, 0.92) * step(kind, 0.5); c = mix(c, cwDark * (0.30 + dot(c, vec3(0.45))), dk);
  vec3 q = vec3(vCwP.xy - cwHead.xy, vCwP.z); float t = dot(q.xy, cwAxis.xy) / cwHead.z, v = dot(q.xy, vec2(-cwAxis.y, cwAxis.x)) / cwHead.w, z = abs(q.z) / cwAxis.z;
#ifdef CATTLE_FINE
  float on = step(kind, 1.5) * step(0.5, t) * step(-0.12, v) * step(0.9, vCwP.x) * step(t, 1.3);
  if (on > 0.5) { float nz = smoothstep(0.868, 0.888, t + 0.07 * smoothstep(-0.01, 0.045, v) * smoothstep(0.062, 0.03, z)); vec3 skin = vec3(0.028, 0.024, 0.025) * (0.75 + 0.6 * cwNoise(vCwP * 260.0)); c = mix(c, skin, nz); cwRough = mix(cwRough, 0.24, nz); cwHairK *= 1.0 - nz;
    float lip = (1.0 - smoothstep(0.0018, 0.0042, abs(v + 0.038 - 0.012 * (1.0 - t)))) * smoothstep(0.77, 0.82, t); c *= 1.0 - 0.85 * lip; vec2 ns = vec2((t - 0.955) * cwHead.z / 0.018, (z - 0.040 - (t - 0.955) * 0.06) / 0.0085); c *= 1.0 - 0.92 * (1.0 - smoothstep(0.65, 1.15, length(ns))) * smoothstep(-0.045, -0.02, v); }
#endif
  // white she was born with: a star, a sock, a splash on the flank (the Angus all black)
  float w = vCwLook.z * (1.0 - cwBeef); if (w > 0.0 && kind < 0.5) { float s = fract(w * 7.0) * 31.0; float n = cwNoise(vCwP * vec3(3.1, 3.4, 3.4) + s) + 0.32 * cwNoise(vCwP * 9.0 + s) + 0.06 * cwNoise(vCwP * 60.0); float low = smoothstep(0.95, 0.55, vCwP.y) * step(vCwP.x, 0.7); float a = smoothstep(1.02, 1.05, n + low * 0.17 + floor(w * 7.0) * 0.012 - 0.03);
    float star = 1.0 - smoothstep(0.75, 1.0, length(vec2((t - 0.34) / 0.13, z / 0.028)) + 0.35 * cwNoise(vCwP * 55.0 + s)); star *= step(0.55, fract(w * 13.0)) * step(0.0, v) * step(0.95, vCwP.x); c = mix(c, vec3(0.78, 0.72, 0.62) * (0.4 + 0.6 * smoothstep(0.0, 0.12, dot(c, vec3(0.6)))), max(a * step(vCwP.x, 0.9) * step(-0.85, vCwP.x) * step(0.74, fract(w * 5.0)), star)); }
#ifdef CATTLE_FINE
  // hair: laid back along her body and down her legs
  if (cwHairK > 0.0) { vec3 b = pow(abs(vCwN), vec3(3.0)); b /= b.x + b.y + b.z; float legs = smoothstep(0.66, 0.50, vCwP.y); vec2 side = mix(vec2(vCwP.x, vCwP.y + vCwP.x * 0.25), vec2(vCwP.y, vCwP.x), legs), top = vec2(vCwP.x, vCwP.z), fr = vec2(vCwP.y, vCwP.z);
    float g = texture2D(cwHair, side * vec2(5.0, 9.0)).r * b.z + texture2D(cwHair, top * vec2(5.0, 9.0)).r * b.y + texture2D(cwHair, fr * vec2(5.0, 9.0)).r * b.x; float big = cwNoise(vCwP * vec3(6.0, 9.0, 9.0)); c *= mix(1.0, 0.70 + 0.60 * g, cwHairK * 0.85) * (0.93 + 0.14 * big); cwRough += (g - 0.5) * 0.25;
    // (black hair shows by its shine: lighter locks, brown at the tips where the sun has bleached it, curls on her poll)
    float curl = cwBeef * smoothstep(0.42, 0.10, t) * smoothstep(-0.02, 0.04, v) * step(0.85, vCwP.x); c += cwBeef * cwHairK * (max(0.0, g - 0.48) * vec3(0.090, 0.074, 0.064) + smoothstep(0.55, 0.9, big) * vec3(0.007, 0.004, 0.002) + curl * smoothstep(0.35, 0.95, cwNoise(vCwP * 60.0 + cwNoise(vCwP * 30.0) * 2.0)) * vec3(0.026, 0.021, 0.018)); cwRough += cwBeef * (0.5 - big) * 0.25; }
#endif
}
`;
function cattleHairTex() {
      const N = 256, d = new Uint8Array(N * N * 4), f = new Float32Array(N * N); let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 5200; i++) { const x = rnd() * N, y = rnd() * N, l = 14 + rnd() * 34, v = rnd() * 2 - 1, k = (rnd() - 0.5) * 0.22; for (let j = 0; j < l; j++) { const X = Math.floor(x + j) & 255, Y = Math.floor(y + j * k + N) & 255, a = Math.sin(j / l * Math.PI); f[Y * N + X] += v * a; } }
      for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, 128 + f[i] * 62)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
      const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
    }
function cattleNumTex() {
      const c = document.createElement('canvas'); c.width = 640; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 640, 96); g.fillStyle = '#fff'; g.font = 'bold 104px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) g.fillText(String(i), i * 64 + 32, 54, 58);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.flipY = false; return t;
    }
function cattleMats(K, dark) {
      if (!cattle.data) {
        cattle.data = new Float32Array(CATTLE.bones * 3 * CATTLE.rows * 4); cattle.tex = new THREE.DataTexture(cattle.data, CATTLE.bones * 3, CATTLE.rows, THREE.RGBAFormat, THREE.FloatType); cattle.tex.needsUpdate = true; cattle.hair = cattleHairTex(); cattle.num = cattleNumTex();
        cattle.depth = new THREE.MeshDepthMaterial(); cattle.depth.onBeforeCompile = sh => { sh.uniforms.cwBones = { value: cattle.tex }; sh.vertexShader = CATTLE_VS + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (cwSkin() * vec4(mix(position, cwCalf, cwRow.y), 1.0)).xyz;'); }; cattle.depth.customProgramCacheKey = () => 'cattle-shadow';
        cattle.breed = { dark: [new THREE.Vector3(), new THREE.Vector3()], head: [new THREE.Vector4(), new THREE.Vector4()], axis: [new THREE.Vector4(), new THREE.Vector4()] };
      }
      const a = K.face[1] * Math.PI / 180, p = K.head, n = K.kind === 'beef' ? 1 : 0, B = cattle.breed; B.dark[n].set(...dark); B.head[n].set(p[0], p[1], K.face[0], K.face[2]); B.axis[n].set(Math.cos(a), Math.sin(a), K.face[3], 0);
      return cattle.mats || (cattle.mats = [true, false].map(   // (one for both breeds, told apart by the animal: fewer changes of program a frame)
        fine => {
        const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); m.name = 'cattle'; if (fine) m.defines = { ...m.defines, CATTLE_FINE: 1 };
        const u = { cwBones: { value: cattle.tex }, cwDarks: { value: B.dark }, cwHeads: { value: B.head }, cwAxes: { value: B.axis }, cwHair: { value: cattle.hair }, cwNum: { value: cattle.num } };
        m.onBeforeCompile = sh => {
          Object.assign(sh.uniforms, u);
          sh.vertexShader = 'varying vec4 vCwLook; varying vec3 vCwP; varying vec3 vCwN; varying vec2 vCwU; varying float vCwC; varying float vCwB; attribute vec2 cwU;\n' + CATTLE_VS + sh.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 cwM = cwSkin(); vec3 objectNormal = normalize(mat3(cwM) * mix(normal, cwCalfN, cwRow.y)); vCwLook = cwLook; vCwP = position; vCwN = normal; vCwU = cwU; vCwC = cwRow.y; vCwB = cwRow.w;').replace('#include <begin_vertex>', 'vec3 transformed = (cwM * vec4(mix(position, cwCalf, cwRow.y), 1.0)).xyz * step(cwRow.z, 0.5);');
          sh.fragmentShader = sh.fragmentShader.replace('void main() {', CATTLE_FS + 'void main() {').replace('#include <color_fragment>', '#include <color_fragment>\ncwCoat(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(cwRough, 0.05, 1.0);');
        };
        m.customProgramCacheKey = () => 'cattle' + (fine ? 'F' : ''); return m;
      }));
    }
function cattleGeometry(mesh, max) {
      const g0 = mesh.geometry, g = new THREE.BufferGeometry(), P = g0.attributes.position, n = P.count, p = new Float32Array(n * 3), u0 = g0.attributes.uv, u = new Float32Array(n * 2), k = mesh.scale.x || 1;
      for (let i = 0; i < n; i++) { p[i * 3] = P.getX(i) * k; p[i * 3 + 1] = P.getY(i) * k; p[i * 3 + 2] = P.getZ(i) * k; u[i * 2] = u0.getX(i) * 8; u[i * 2 + 1] = u0.getY(i) * 8; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const nn = new Float32Array(n * 3), cc = new Uint8Array(n * 3); for (let i = 0; i < n; i++) { nn[i * 3] = g0.attributes.normal.getX(i); nn[i * 3 + 1] = g0.attributes.normal.getY(i); nn[i * 3 + 2] = g0.attributes.normal.getZ(i); cc[i * 3] = Math.round(g0.attributes.color.getX(i) * 255); cc[i * 3 + 1] = Math.round(g0.attributes.color.getY(i) * 255); cc[i * 3 + 2] = Math.round(g0.attributes.color.getZ(i) * 255); }
      g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3, true)); g.setAttribute('cwU', new THREE.BufferAttribute(u, 2)); g.setAttribute('skinIndex', g0.attributes.skinIndex); g.setAttribute('skinWeight', g0.attributes.skinWeight); g.setIndex(g0.index);
      for (const [a, b, e] of [['_calf', 'cwCalf', k], ['_calfn', 'cwCalfN', 1]]) { const y = g0.attributes[a], o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = y.getX(i) * e; o[i * 3 + 1] = y.getY(i) * e; o[i * 3 + 2] = y.getZ(i) * e; } g.setAttribute(b, new THREE.BufferAttribute(o, 3)); }
      const row = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), look = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); row.setUsage(THREE.DynamicDrawUsage); look.setUsage(THREE.DynamicDrawUsage); g.setAttribute('cwRow', row); g.setAttribute('cwLook', look); return g;
    }
function cattleLoad() {
      if (cattle.asked || typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return; cattle.asked = true;
      const loader = new THREE.GLTFLoader(), kinds = Object.keys(CATTLE.files), got = {};
      kinds.forEach(k => loader.load('assets/models/animals/' + CATTLE.files[k], gltf => { got[k] = gltf.scene; if (kinds.every(q => got[q])) cattleTake(got); }, undefined, () => { /* (the drawn ones stay) */ }));
    }
function cattleTake(got) {
      for (const k in got) {
        const x = got[k].getObjectByName('rig').userData, K = cattle.rigs[k] = cattleRig(k, x); K.head = x.headAt; K.face = x.face; const mats = cattleMats(K, x.dark);
        cattle.tab[k] = cattleTable(K);
        cattle.mesh[k] = [0, 1, 2].map(i => {
          const im = new THREE.InstancedMesh(cattleGeometry(got[k].getObjectByName('lod' + i), CATTLE.max), mats[i ? 1 : 0], CATTLE.max); im.name = 'cattle:' + k + i; im.count = 0; im.castShadow = i > 0; im.receiveShadow = true; im.customDepthMaterial = cattle.depth; im.boundingSphere = new THREE.Sphere(); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(im); return im;
        });
      }
      cattle.ready = true;
    }
// Her neck standing and at the grass, for those far away
function cattleTable(K) { const at = c => { const q = { lie: 0, calf: c, udder: 1, heave: 0, pitch: 0 }; return [cattleNeckTo(K, q, cattleAge(K, c).standH), cattleNeckTo(K, q, 0.015)]; }, a = at(0), b = at(1); return { stand: a[0], graze: a[1], stand1: b[0], graze1: b[1] }; }
function cattleOn() { return cattle.ready; }
const cattleC = { dairy: [0, 0, 0], beef: [0, 0, 0] };
function cattleBegin() {
      cattleLoad(); if (!cattle.ready) return false; cattle.row = 0; cattle.tick = (cattle.tick || 0) + 1; cattle.wore = cattle.wore || [];
      if (!cattle.view) { cattle.view = new THREE.Frustum(); cattle.ball = new THREE.Sphere(new THREE.Vector3(), 2.6 * FARM_U); cattle.pm = new THREE.Matrix4(); } cattle.view.setFromProjectionMatrix(cattle.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const k in cattle.mesh) { cattleC[k].fill(0); cattle.mesh[k].forEach(m => { if (m.parent !== farm2Group) farm2Group.add(m); }); } return true;
    }
// One of them, where s has her now
function cattlePut(s, dt, near, T) {
      const K = cattle.rigs[s.kind]; let r = s.rig; if (!r || r.K !== K) r = s.rig = cattleNew(s, K);
      const lv = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high' ? 'high' : graphicsLevel === 'fast' ? 'low' : 'mid', d = Math.hypot(camera.position.x - s.x, camera.position.y - s.y, camera.position.z - s.z) / FARM_U, a = CATTLE.near[lv], b = CATTLE.mid[lv], hy = 1.08;
      r.lod = d < a * (r.lod === 0 ? hy : 1) ? 0 : d < b * (r.lod <= 1 ? hy : 1) ? 1 : 2;
      if (cattle.row >= CATTLE.rows) return; r.row = cattle.row++;   // (a row of the bones' texture each, given out anew every frame: kept for life, after 64 births and buys two wore one row, a standing calf another's lifted hoof)
      // (in the barn she stands on what is under her fore and her hind end, half on a stall's bed or on the door's edge as she may be)
      if (near && !s.dead && !s.boarded && (s.area === 'barn' || s.barnTrip)) { const e = 0.55 * FARM_U * s.sc, c = Math.cos(s.h) * e, n = -Math.sin(s.h) * e; s.y = (cattleGround(s, s.x + c, s.z + n) + cattleGround(s, s.x - c, s.z - n)) / 2; }
      // (over a step, as the slab's edge at the barn's door, her body goes up or down it as she walks, not in one frame)
      { const go = Math.hypot(s.x - r.x, s.z - r.z), d = s.y - (r.y == null ? s.y : r.y), k = 0.7 * FARM_U * dt; if (!s.boarded && !s.dead && go < 1.5 * FARM_U && Math.abs(d) < 0.8 * FARM_U && Math.abs(d) > k) s.y = r.y + Math.sign(d) * k; r.y = s.y; }
      // (far away, or behind him who looks, she is moved every third or sixth time only, by as much more)
      cattle.ball.center.set(s.x, s.y + 1, s.z); const every = s.dead && r.fall < 1 ? 1 : !cattle.view.intersectsSphere(cattle.ball) ? 6 : r.lod === 2 ? 3 : r.lod === 1 && lv !== 'low' && s.mode !== 'walk' && !r.busy && Math.abs(s.g - r.g) < 0.01 && !(r.st > 0.02) && (s.lie === 0 || s.lie === 1) ? 2 : 1; r.late = (r.late || 0) + dt;
      if (!r.M || cattle.tick % every === 0) { r.g = s.g; cattleMove(r, s, r.late, near, r.M || (r.M = new Float32Array(CATTLE.bones * 12))); r.late = 0; r.wrote = -1; }
      if (r.wrote !== r.row || cattle.wore[r.row] !== r) { r.wrote = r.row; cattle.wore[r.row] = r; cattle.data.set(r.M, r.row * CATTLE.bones * 12); cattle.dirty = true; }   // (all of them on the same frame, so the bones go to the card only then)
      T.q.setFromAxisAngle(T.up, s.h); const k = FARM_U * s.sc; T.m.compose(T.p.set(s.x, s.y, s.z), T.q, T.s.set(k, k, k));
      if (s.dead) { const e = cattleSs(r.fall, 0, 1), a = e * Math.PI / 2; T.r.makeRotationX(a); const f = r.q.foot[1], mid = (K.rest[CB.chest][1] + K.low) / 2;
        // (over her lower hooves first, then down on her side: turned about her middle's height she hung in the air halfway)
        T.r.setPosition(0, Math.min(K.wide, Math.max((f.z + K.toe * 0.6) * Math.sin(a) - f.y * Math.cos(a), K.wide - mid * Math.cos(a))), -0.55 * e); T.m.multiply(T.r); } else r.fall = 0;
      const e = r.seed, num = parseInt(String(s.id).replace(/\D/g, ''), 10) || 0;
      // (near by, the fine body is what is seen and the middle one throws its shadow: seven times fewer triangles for the sun)
      for (let l = r.lod; l < 3; l = l === 0 ? 1 : 3) {
        const m = cattle.mesh[s.kind][l], i = cattleC[s.kind][l]; if (i >= CATTLE.max) return; cattleC[s.kind][l]++; m.setMatrixAt(i, T.m); const W = m.geometry.attributes.cwRow, w = m.wears || (m.wears = []), c = Math.fround(cattleCalfness(s.sc)), g = l > r.lod ? 1 : 0;
        if (w[i] === e && W.array[i * 4] === r.row && W.array[i * 4 + 1] === c && W.array[i * 4 + 2] === g) continue;   // (as she was the last time: nothing to send)
        w[i] = e; m.sent = false; W.setXYZW(i, r.row, c, g, s.kind === 'beef' ? 1 : 0);
        m.geometry.attributes.cwLook.setXYZW(i, ((e >> 3) & 255) / 127.5 - 1, 0.25 + ((e >> 11) & 255) / 255 * 0.6, 0.15 + ((e >> 19) & 255) / 255 * 0.85, num % 100);
      }
    }
function cattleEnd(box) {
      for (const k in cattle.mesh) cattle.mesh[k].forEach((m, i) => { const n = cattleC[k][i]; m.count = n; m.visible = n > 0; if (!n) return; m.instanceMatrix.needsUpdate = true; if (m.sent !== true) { m.sent = true; m.geometry.attributes.cwRow.needsUpdate = true; m.geometry.attributes.cwLook.needsUpdate = true; } if (!box[k].isEmpty()) box[k].getBoundingSphere(m.boundingSphere); m.boundingSphere.radius += 6; });
      if (cattle.dirty) { cattle.tex.needsUpdate = true; cattle.dirty = false; }
    }
