// Kelo-bot-1 — js/hens.js
// Loaded after cattle.js and farmcoop.js. The laying hens and their rooster: their bodies (assets/models/animals/laying-hen.glb, tools/blender/hens/hens.py), one skeleton of 17
// bones and six plumages, and how they live: they walk with the head held still between two steps, scratch and peck in the run, go in by the hatch to eat, drink and lay, step
// aside for him, and sit on the roosts at night. How many there are, their eggs and their feed stay in js/farmlife.js. Built as js/cattle.js is: all bones in one small texture,
// the flock drawn at once. Places in metres of the coop's own frame (js/farmcoop.js), +x her nose in her own.

const HENS = {
  bones: 20, rows: 64, max: 64, file: 'laying-hen.glb', near: { low: 1.6, mid: 2.6, high: 3.4 }, mid: { low: 6, mid: 11, high: 18 },   // metres of the camera the fine and the middle body are drawn at
  stride: 0.24, duty: 0.62, walk: 0.55, home: 0.85, run: 2.6, turn: 5, body: 0.105,                                                   // metres a pair of steps, share a foot is down, metres a second, half a hen
  hatch: [2.62, 4.15], ramp: [3.0, 3.93], inner: [-2.2, 2.75, -0.78, 1.8], him: 0.56, wary: 1.05,                                      // its way through x; the floor she uses; metres he is kept from, and she goes from him at
  roost: { z: [-1.72, -1.4, -1.08], y: 0.655, x0: -1.75, step: 0.2, n: 20, from: -0.62 },
  nest: { x: -2.665, perch: -2.4, from: -2.02, y: [0.555, 0.955], bar: [0.485, 0.885] }, feeder: { x: 0.55, z: 0.55, r: 0.41, lip: 0.17 }, drinker: { x: 1.75, z: 0.55, r: 0.375, lip: 0.165 }
};
// Plumages: breast, neck, back, wing, tail, thigh; then dark edge of a feather, bars across it, a dark streak down the neck's, green sheen; edge's colour
const HEN_COATS = [
  [[0xa85a2c, 0xb5622c, 0x94491f, 0x8a4119, 0x6d3114, 0xc08050], [0.10, 0, 0.10, 0.0], 0x6a3214],    // ISA Brown
  [[0xb9b9b4, 0xc2c2bd, 0xb0b0ab, 0xacaca8, 0xa2a29e, 0xc4c4c0], [0.0, 1.0, 0.0, 0.0], 0x26272a],    // Barred Rock
  [[0xd9a254, 0xdca24a, 0xcf9140, 0xcb8d3e, 0xb97a30, 0xe0b36e], [0.06, 0, 0.0, 0.0], 0xa86d2a],      // Buff Orpington
  [[0x17181b, 0x17181b, 0x141518, 0x141518, 0x111215, 0x1b1c1f], [0.0, 0, 0.0, 1.0], 0x0a0b0d],       // Black Australorp
  [[0xeae6dc, 0xe6e2d8, 0xe6e2d8, 0xe2ded2, 0x222327, 0xebe7de], [0.0, 0, 1.0, 0.0], 0x1b1c20],       // Light Sussex
  [[0xe2dfd6, 0xd8d5cc, 0xdad7ce, 0xdad7ce, 0x1c1d20, 0x8c8a86], [1.0, 0, 0.8, 0.0], 0x17181b],       // Silver-laced Wyandotte
  [[0x17181b, 0xc4681c, 0x8c2f12, 0x74240f, 0x101418, 0x1b1c1f], [0.0, 0, 0.35, 1.0], 0x3a1408]       // the rooster
];
const HB = {}; ['body', 'tail', 'neck1', 'neck2', 'head', 'jaw', 'wingL', 'wingR', 'thL', 'shL', 'ftL', 'toL', 'thR', 'shR', 'ftR', 'toR', 'crop'].forEach((n, i) => { HB[n] = i; });
const hens = { ready: false, asked: false, mesh: [], rigs: [], tick: 0, slots: [], holes: [], seats: {} };
const henSs = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const henWrap = a => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; };

// --- Her bones ----------------------------------------------------------------------------------------------------------
const hR = new Float64Array(HENS.bones * 9), hP = new Float64Array(HENS.bones * 3), hT = new Float64Array(9), hU = new Float64Array(9), hV = [0, 0, 0];
function henPut(K, b, x, y, z, R) { hP[b * 3] = x; hP[b * 3 + 1] = y; hP[b * 3 + 2] = z; for (let i = 0; i < 9; i++) hR[b * 9 + i] = R[i]; }
function henOn(K, b, par) { const p = K.rest[b], q = K.rest[par], x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2], i = par * 9, k = par * 3; for (let r = 0; r < 3; r++) hV[r] = hP[k + r] + hR[i + r * 3] * x + hR[i + r * 3 + 1] * y + hR[i + r * 3 + 2] * z; return hV; }
const henMul = (o, a, ai, b) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[ai + r * 3] * b[c] + a[ai + r * 3 + 1] * b[c + 3] + a[ai + r * 3 + 2] * b[c + 6]; return o; };
// q: down (how far her body is let down), pitch (nose down -), roll, beak {x, y, yaw, tilt} (where its tip is), foot[2] {x, y, z, p (its pitch), c (its toes' curl)}, wing (0 folded, 1 out), flap, tail, jaw
function henPose(K, q, M) {
      const P = K.rest, hip = P[HB.thL], bx = P[0][0] - hip[0], by = P[0][1] - hip[1], c = Math.cos(q.pitch), s = Math.sin(q.pitch), hy = hip[1] - q.down;
      cattleEuler(hT, 0, q.pitch, q.roll); henPut(K, 0, hip[0] + bx * c - by * s + q.fore, hy + bx * s + by * c, q.sway, hT); { const b = HB.crop, v = henOn(K, b, 0); henPut(K, b, v[0], v[1], v[2], hT); }
      cattleEuler(hU, 0, q.tail, 0); { const v = henOn(K, 1, 0); henPut(K, 1, v[0], v[1], v[2], henMul(hT, hR, 0, hU)); }
      for (const [b, g] of [[HB.wingL, -1], [HB.wingR, 1]]) { const v = henOn(K, b, 0), w = q.wing; cattleEuler(hU, g * 1.35 * w, -0.15 * w, g * -q.flap * w); henPut(K, b, v[0], v[1], v[2], henMul(hT, hR, 0, hU)); }
      // the neck: from her shoulders to where the head is held, bent as far as it has to be; it draws out and shortens as a hen's does
      const n = q.beak, t = n.tilt, cy = Math.cos(n.yaw), sy = Math.sin(n.yaw), ct = Math.cos(t), st = Math.sin(t), dx = K.beak[0] - P[4][0], dy = K.beak[1] - P[4][1], hx = n.x - (dx * ct - dy * st) * cy, hh = n.y - (dx * st + dy * ct), hz = q.sway + (dx * ct - dy * st) * sy * 0.35;
      const v = henOn(K, 2, 0), ax = v[0], ay = v[1], az = v[2], r1 = Math.atan2(P[3][1] - P[2][1], P[3][0] - P[2][0]), r2 = Math.atan2(P[4][1] - P[3][1], P[4][0] - P[3][0]), len = Math.hypot(P[4][0] - P[2][0], P[4][1] - P[2][1]), d = Math.hypot(hx - ax, hh - ay), slack = Math.max(0, len - d) * 0.9;
      const mx = ax + (hx - ax) * 0.55 + slack * 0.6 + (P[3][0] - (P[2][0] * 0.45 + P[4][0] * 0.55)), my = ay + (hh - ay) * 0.55, mz = az + (hz - az) * 0.5, a1 = Math.atan2(my - ay, mx - ax) - r1, a2 = Math.atan2(hh - my, hx - mx) - r2;
      cattleEuler(hT, n.yaw * 0.25, q.pitch * 0.35 + a1 * 0.65, q.roll * 0.5); henPut(K, 2, ax, ay, az, hT); cattleEuler(hT, n.yaw * 0.6, (a1 + a2) * 0.5, 0); henPut(K, 3, mx, my, mz, hT);
      cattleEuler(hT, n.yaw, t, 0); henPut(K, 4, hx, hh, hz, hT); cattleEuler(hU, 0, -q.jaw * 0.35, 0); { const w = henOn(K, 5, 4); henPut(K, 5, w[0], w[1], w[2], henMul(hT, hR, 36, hU)); }
      for (let i = 0; i < 2; i++) {
        const b = i ? HB.thR : HB.thL, F = q.foot[i], sg = i ? 1 : -1, w = henOn(K, b, 0), X = w[0], Y = w[1], Z = w[2], A = P[b + 2], J = P[b + 1], H = P[b], l1 = Math.hypot(J[0] - H[0], J[1] - H[1]), l2 = Math.hypot(A[0] - J[0], A[1] - J[1]), g1 = Math.atan2(J[0] - H[0], H[1] - J[1]), g2 = Math.atan2(A[0] - J[0], J[1] - A[1]);
        const cp = Math.cos(F.p), sp = Math.sin(F.p), ex = F.x + A[0] - sp * A[1] * 0.6, ey = F.y + A[1] * cp + Math.max(0, -sp) * 0.02, sl = Math.atan2(F.z + A[2] - Z, Math.max(0.02, Y - ey)), ddx = ex - X, ddy = (ey - Y) / Math.max(0.6, Math.cos(sl)), dd = Math.max(Math.abs(l1 - l2) + 0.004, Math.min((l1 + l2) * 0.998, Math.hypot(ddx, ddy)));
        const a = Math.atan2(ddx, -ddy), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd)))), t1 = a - k, kx = X + l1 * Math.sin(t1), ky = Y - l1 * Math.cos(t1), t2 = Math.atan2(X + ddx - kx, ky - (Y + ddy)), cs = Math.cos(sl), ss = Math.sin(sl);
        const put = (bone, ang, x, y, z) => { const c = Math.cos(ang), s = Math.sin(ang); hT[0] = c; hT[1] = -s; hT[2] = 0; hT[3] = cs * s; hT[4] = cs * c; hT[5] = ss; hT[6] = -ss * s; hT[7] = -ss * c; hT[8] = cs; henPut(K, bone, x, y, z, hT); };
        put(b, t1 - g1, X, Y, Z); put(b + 1, t2 - g2, kx, Y - (Y - ky) * cs, Z + (Y - ky) * ss);
        cattleEuler(hT, F.yaw || 0, F.p, 0); henPut(K, b + 2, ex, ey, F.z + A[2], hT); cattleEuler(hU, 0, -F.c, 0); { const u = henOn(K, b + 3, b + 2); henPut(K, b + 3, u[0], u[1], u[2], henMul(hT, hR, (b + 2) * 9, hU)); }
      }
      for (let b = 0; b < 17; b++) { const i = b * 9, p = b * 3, o = b * 12, r = P[b]; for (let k = 0; k < 3; k++) { const x = hR[i + k * 3], y = hR[i + k * 3 + 1], z = hR[i + k * 3 + 2]; M[o + k * 4] = x; M[o + k * 4 + 1] = y; M[o + k * 4 + 2] = z; M[o + k * 4 + 3] = hP[p + k] - x * r[0] - y * r[1] - z * r[2]; } }
      return M;
    }
function henRig(x, cock) { const beak = x.beak[cock ? 1 : 0]; return { cock, rest: cock ? x.cock : x.hen, beak, low: x.low[cock ? 1 : 0] }; }
function henNew(s) {
      const seed = cattleSeed(s.id + 'h'), cock = s.id === 'hen0', K = hens.rigs[cock ? 1 : 0], u = (seed & 1023) / 1024, coat = cock ? 6 : u < 0.42 ? 0 : u < 0.55 ? 1 : u < 0.68 ? 2 : u < 0.79 ? 3 : u < 0.90 ? 4 : 5;
      return { K, seed, cock, coat, size: 0.95 + ((seed >> 10) & 255) / 2550, ph: Math.random(), x: s.x, z: s.z, h: s.h, v: 0, st: 1, down: 0, pitch: 0, bx: K.beak[0], by: K.beak[1], yaw: 0, yawTo: 0, yawAt: 0, tilt: 0, tilts: 0, wing: 0, feet: [0, 1].map(() => ({ x: 0, z: 0, h: 0, k: -1, T: 0.2, fx: 0, fz: 0, fh: 0, set: false })), t: Math.random() * 60, lod: 2, late: 0, M: null, fall: s.dead ? 1 : 0,
        q: { down: 0, pitch: 0, roll: 0, fore: 0, sway: 0, wing: 0, flap: 0, tail: 0, jaw: 0, beak: { x: 0, y: 0, yaw: 0, tilt: 0 }, foot: [0, 1].map(() => ({ x: 0, y: 0, z: 0, p: 0, c: 0, yaw: 0 })) } };
    }
// How she holds herself now, from what she does and how far she came since the last time
function henMove(r, s, dt) {
      const K = r.K, q = r.q, sz = r.size * FARM_U, U = (r.t += dt), dx = s.x - r.x, dz = s.z - r.z; let dh = henWrap(s.h - r.h); r.x = s.x; r.z = s.z; r.h = s.h;
      const went = Math.min(0.4, (Math.hypot(dx, dz) + Math.abs(dh) * 0.05 * sz) / sz), fwd = dx * Math.cos(s.h) - dz * Math.sin(s.h) >= 0 ? 1 : -1, act = s.mode, ease = k => Math.min(1, dt * k); r.v += (went / Math.max(dt, 1e-3) - r.v) * ease(8);
      const fast = henSs(r.v, 0.9, 2), stride = HENS.stride * (1 + fast * 0.9), air = s.hop ? 1 : 0, sit = act === 'roost' || act === 'nest'; r.ph = (r.ph + fwd * went / stride + 1) % 1; r.st = went > 0.0004 && !air ? Math.max(0, r.st - dt * 8) : Math.min(1, r.st + dt * 3.2);
      // feet: each stands where it was set down, in the world, till she has come so far past it (or turned on it) that it must step; one after the other, never a slide
      const D = HENS.duty, reach = D * stride / 2, go = r.v > 0.06 && !air, cw = Math.cos(s.h), sw = Math.sin(s.h), dir = fwd;
      for (let i = 0; i < 2; i++) { const F = q.foot[i], G = r.feet[i], A = K.rest[HB.ftL + i * 4], wx = (G.x - s.x) / sz, wz = (G.z - s.z) / sz; F.x = wx * cw - wz * sw - A[0]; F.z = wx * sw + wz * cw - A[2]; F.yaw = henWrap(G.h - s.h); if (!G.set || air || Math.hypot(F.x, F.z) > 0.3) { F.x = F.z = F.yaw = 0; G.set = true; G.k = -1; } }
      for (let i = 0; i < 2; i++) {   // (the one farther behind first)
        const n = -q.foot[0].x * dir < -q.foot[1].x * dir ? 1 - i : i, F = q.foot[n], G = r.feet[n], O = r.feet[1 - n], back = -F.x * dir, off = Math.hypot(F.x, F.z), far = go ? back > reach * (r.st > 0.5 ? 0.2 : 1) || Math.abs(F.z) > 0.03 || off > reach * 1.15 : off > 0.02; if (G.k >= 0 || air || !(far || Math.abs(F.yaw) > (go ? 0.6 : 0.3)) || (O.k >= 0 && !(fast > 0.3 && O.k > 0.45) && off < reach * 1.5)) continue;
        G.k = 0; G.fx = G.x; G.fz = G.z; G.fh = G.h; const T0 = (1 - D) / D * 2 * reach / Math.max(0.3, r.v), room = (reach + q.foot[1 - n].x * dir) / Math.max(0.1, r.v); G.T = go ? Math.max(0.07, Math.min(0.26, T0, Math.max(0.08, room))) : 0.2; if (go) r.ph = (r.ph + henWrap((D - n * 0.5 - r.ph) * 6.2832) / 6.2832 * 0.5 + 1) % 1;
      }
      for (let i = 0; i < 2; i++) {
        const F = q.foot[i], G = r.feet[i], A = K.rest[HB.ftL + i * 4]; F.y = 0; F.p = 0; F.c = 0;
        if (G.k >= 0) {   // over to where she will be
          const k1 = G.k + dt / G.T, k = G.k = Math.min(1, k1), e = henSs(k, 0, 1), up = Math.sin(Math.PI * k), X = go ? dir * (reach + r.v * (1 - k1) * G.T) : 0, lx = A[0] + X, lz = A[2], tx = s.x + (lx * cw + lz * sw) * sz, tz = s.z + (lz * cw - lx * sw) * sz; G.x = G.fx + (tx - G.fx) * e; G.z = G.fz + (tz - G.fz) * e; G.h = G.fh + henWrap(s.h - G.fh) * e;
          const wx = (G.x - s.x) / sz, wz = (G.z - s.z) / sz, l = go ? 1 : 0.45; F.x = wx * cw - wz * sw - A[0]; F.z = wx * sw + wz * cw - A[2]; F.yaw = henWrap(G.h - s.h); F.y = up * (0.034 + fast * 0.03) * l; F.p = -up * 0.75 * l; F.c = up * 0.9 * l; if (k >= 1) G.k = -1;
        } else { const lx = A[0] + F.x, lz = A[2] + F.z; G.x = s.x + (lx * cw + lz * sw) * sz; G.z = s.z + (lz * cw - lx * sw) * sz; G.h = s.h + F.yaw; }
        if (air) { F.x = -0.02 - 0.03 * r.wing; F.y = 0.02; F.p = -0.5 * r.wing; F.c = 0.9 * r.wing; }
        if (sit) { F.c = act === 'roost' ? 0.75 : 0.3; }
      }
      r.crouch = (r.crouch || 0) + ((go ? 0.013 + 0.012 * fast : 0) - (r.crouch || 0)) * ease(10);
      // scratching: two rakes with one foot, two with the other, her weight on the one that stands
      let rake = 0; if (act === 'scratch' && r.st > 0.9) { const b = s.scr = (s.scr || 0) + dt / 0.36, n = Math.floor(b), f = b - n, i = (n >> 1) & 1, F = q.foot[i]; if (n < 8) { const go = f < 0.35 ? henSs(f, 0, 0.35) : 1 - henSs(f, 0.35, 0.7) * 1.9 + henSs(f, 0.7, 1) * 0.9; F.x += go * 0.062; F.y += (f < 0.35 ? Math.sin(Math.PI * f / 0.35) * 0.035 : f > 0.7 ? Math.sin(Math.PI * (f - 0.7) / 0.3) * 0.022 : 0); F.p = f < 0.35 ? -0.3 : 0.12; F.c = f < 0.35 ? 0.2 : 0.5; F.yaw = (i ? -1 : 1) * 0.12 * go; rake = i ? -1 : 1; } }
      // head down to the ground, the pan or the cup and up again
      let want = 0, hgt = 0, peck = 0; if (act === 'peck') { const f = (U * 1.9 + r.seed % 7) % 1, k = Math.floor(U * 1.9 + r.seed % 7) % 5; want = 1; peck = k < 4 ? henSs(f, 0.15, 0.42) - henSs(f, 0.5, 0.85) : 0; hgt = 0.006; }
      if (act === 'eat') { const f = (U * 2.1 + r.seed % 5) % 1; want = 0.55; peck = henSs(f, 0.15, 0.45) - henSs(f, 0.55, 0.9); hgt = HENS.feeder.lip - 0.02; }
      if (act === 'drink') { const f = (U * 0.33 + (r.seed % 9) / 9) % 1; peck = henSs(f, 0.05, 0.15) - henSs(f, 0.35, 0.47); want = 0.4 * peck; hgt = HENS.drinker.lip - 0.012; r.up = henSs(f, 0.47, 0.6) - henSs(f, 0.85, 1); } else r.up = 0;
      if (act === 'scratch') want = 0.35;
      hgt = hgt / r.size; r.g = (r.g || 0) + (want - (r.g || 0)) * ease(7); const sitTo = sit ? K.rest[0][1] - (K.rest[0][1] - K.low) - (act === 'nest' ? 0.022 : 0.014) : 0; r.down += ((sit && !air ? sitTo : r.g * (0.018 + 0.030 * peck) + Math.abs(rake) * 0.012) - r.down) * ease(sit ? 2.2 : 12); q.down = Math.max(sit ? 0 : r.crouch, r.down) + (went ? Math.abs(Math.sin(r.ph * 12.566)) * 0.004 : 0);
      const tip = act === 'peck' ? -0.26 - 0.30 * peck : act === 'eat' ? -0.10 - 0.18 * peck : act === 'drink' ? -0.24 * peck + 0.16 * r.up : act === 'scratch' ? -0.20 : fast * -0.12 + (air ? 0.12 : 0); r.pitch += (tip - r.pitch) * ease(13); q.pitch = r.pitch; q.fore = 0; q.sway = (q.foot[0].y > q.foot[1].y ? 1 : -1) * Math.min(0.012, Math.abs(q.foot[0].y - q.foot[1].y) * 0.5); q.roll = q.sway * 2;
      // the head: still in the world while she comes on, then forward with a jerk; else she looks about, one eye and then the other
      const bob = went > 0.0004 && !air ? (() => { const p = (r.ph * 2) % 1, a = 0.052 * (1 - fast * 0.7); return p < 0.62 ? a * (0.5 - p / 0.62) : a * (-0.5 + henSs(p, 0.62, 1)); })() : 0; r.bob = (r.bob || 0) + (bob - (r.bob || 0)) * ease(26);
      if (U > r.yawAt) { r.yawAt = U + 0.6 + Math.random() * 2.6; r.yawTo = act === 'peck' || act === 'eat' || act === 'drink' ? 0 : (Math.random() - 0.5) * (sit ? 1.2 : 1.7); r.tilts = Math.random() * 0.24 - 0.10; }
      const asleep = act === 'roost' && s.sleep, pr = act === 'preen' ? 1 : 0, sd = r.seed & 2 ? 1 : -1; r.yaw += ((pr ? sd * 2.35 : asleep ? sd * 0.35 : fast > 0.3 ? 0 : r.yawTo) - r.yaw) * ease(pr ? 6 : 16); r.tilt += ((pr ? -0.75 : asleep ? -0.35 : want ? -0.55 - 0.45 * peck : r.up ? 0.75 * r.up : r.tilts) - r.tilt) * ease(14);
      const back = K.beak, cp = Math.cos(r.pitch), sp = Math.sin(r.pitch), hip = K.rest[HB.thL], ux = back[0] - hip[0], uy = back[1] - hip[1], low1 = Math.max(want, peck > 0 ? 0.6 : 0), rx = hip[0] + ux * cp - uy * sp * 0.5, ry = hip[1] - q.down + ux * sp + uy * cp; let bx = rx + r.bob, by = ry;
      if (low1) { const k = act === 'drink' ? peck : 0.72 * r.g / Math.max(0.3, want) + 0.28 * peck, gx = act === 'eat' ? (HENS.feeder.r - 0.197) / r.size : act === 'drink' ? (HENS.drinker.r - 0.176) / r.size : 0.185 + 0.012 * Math.sin(U * 0.9 + r.seed); bx = rx + (gx - rx) * Math.min(1, k); by = ry + (hgt - ry) * Math.min(1, act === 'drink' ? peck : k < 0.72 ? k * 1.15 : 0.83 + (k - 0.72) / 0.28 * 0.17); }
      if (sit || asleep) { by -= asleep ? 0.075 : 0.03; bx -= asleep ? 0.065 : 0.02; } if (pr) { bx = hip[0] - 0.035; by = ry - 0.085 + 0.012 * Math.sin(U * 9); } r.bx += (bx - r.bx) * ease(want ? 26 : 20); r.by += (by - r.by) * ease(want ? 26 : 20);
      q.beak.x = r.bx; q.beak.y = Math.max(hgt && low1 ? hgt : 0.004, r.by); q.beak.yaw = r.yaw; q.beak.tilt = r.tilt; q.jaw = act === 'eat' || act === 'peck' ? (peck > 0.5 ? 1 : 0) : 0; if (r.cock && s.crow > 0) { s.crow -= dt; const k = henSs(s.crow, 0, 0.3) * (1 - henSs(s.crow, 1.7, 2)); q.beak.y += 0.055 * k; q.beak.tilt = 0.55 * k; q.beak.yaw *= 1 - k; q.jaw = k * 1.6; q.pitch += 0.18 * k; }
      r.wing += ((air ? 1 : s.flee > 0 && fast > 0.5 ? 0.18 : 0) - r.wing) * ease(air ? 14 : 7); q.wing = r.wing; q.flap = Math.sin(U * 48) * 0.85 + 0.25; q.tail = (act === 'scratch' ? 0.10 : 0) + 0.05 * Math.sin(U * 1.3 + r.seed) + (asleep ? -0.25 : 0) - r.pitch * 0.35;
      if (s.dead) { q.down = 0; q.pitch = 0; q.wing = 0.12; q.flap = 0; q.beak.y = K.beak[1] - 0.05; q.beak.tilt = -0.5; q.beak.yaw = 0; q.foot.forEach((F, i) => { F.x = -0.03 + i * 0.03; F.y = 0; F.z = 0; F.p = -0.5; F.c = 0.9; }); }
      henPose(K, q, r.M || (r.M = new Float32Array(HENS.bones * 12)));
    }

// --- Where she goes -------------------------------------------------------------------------------------------------------
const henTmp = { p: {}, k: {}, run: null, key: '' };
function henLocal(s) { return farmInLocal('coop', s, henTmp.p); }
function henRun() { const A = farm2Areas(); if (henTmp.key !== A.run) { henTmp.key = A.run; const r = A.run, a = farmInLocal('coop', { x: r.x0, z: r.z0 }, {}), b = farmInLocal('coop', { x: r.x1, z: r.z1 }, {}); henTmp.run = [Math.min(a.x, b.x) + 0.25, Math.max(a.x, b.x) - 0.25, Math.min(a.z, b.z) + 0.25, Math.max(a.z, b.z) - 0.25]; } return henTmp.run; }
const henIn = x => x < HENS.hatch[0];
// The floor under a place in the coop's frame, in units: its boards, the plank, the yard
function henFloor(x, z) {
      const g = farmBuildingMeshes.coop, y = g.position.y + FARM_COOP.floor, w = farmInAt('coop', x, z), R = HENS.ramp; if (x < R[0] && x > -3 && Math.abs(z) < 2) return y; const o = getAnalyticalGroundHeight(w.x, w.z);
      if (x < R[1] && x > 0 && Math.abs(z) < 0.21) return Math.max(o, y + 0.03 + (o + 0.05 - y) * (x - R[0]) / (R[1] - R[0])); const b = henBareAt(w.x, w.z, henT.y); return o + (HEN_YARD.lift + henT.y.up) * b;
    }
// Free for her feet: inside the walls and off the nests, the roosts, the feeder, the drinker and what else stands there; in the run off the plank's sides
function henFree(x, z, pan = 0.30) {
      if (x > HENS.hatch[0] && x < HENS.hatch[1]) return Math.abs(z) < 0.07 || (x > 3.45 && Math.abs(z) > 0.36 && henYard(x, z)); if (x >= HENS.hatch[1]) return henYard(x, z);
      const I = HENS.inner; if (x < I[0] || x > I[1] || z < (x < -1.3 ? -0.97 : I[2]) || z > I[3]) return false;   // (to the first nest, past the end of the droppings board)
      for (const k of [HENS.feeder, HENS.drinker]) if (Math.hypot(x - k.x, z - k.z) < pan) return false;
      const sc = farmBarnSolidsHave('coop'), L = sc && sc.userData.solids; if (L) for (const [cx, cz, hw, hd, wall] of L) if (!wall && hw < 0.6 && hd < 0.6 && Math.abs(x - cx) < hw + 0.12 && Math.abs(z - cz) < hd + 0.12 && Math.hypot(cx - 0.55, cz - 0.55) > 0.1 && Math.hypot(cx - 1.75, cz - 0.55) > 0.1) return false; return true;
    }
function henYard(x, z) { const r = henRun(); return x > r[0] && x < r[1] && z > r[2] && z < r[3]; }
// Her way from a to b inside: straight if it is free, else round by one or two of the free places between
const HEN_BENDS = [[2.35, 0], [1.15, -0.35], [1.15, 1.35], [-0.2, -0.35], [-0.2, 1.3], [-1.4, -0.35], [-1.4, 0.8], [2.35, 1.2]];
function henClear(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12); for (let i = 1; i < n; i++) if (!henFree(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, 0.33)) return false; return true; }
function henWay(a, b) {
      if (henClear(a, b)) return [b]; const B = HEN_BENDS.map(([x, z]) => ({ x, z })), A = B.filter(q => henClear(a, q)), E = B.filter(q => henClear(q, b)); let best = null, m = 99; const d = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
      for (const p of A) for (const q of E) { if (p !== q && !henClear(p, q)) continue; const l = d(a, p) + d(p, q) + d(q, b); if (l < m) { m = l; best = p === q ? [p, b] : [p, q, b]; } } return best || [b];
    }
function henGo(s, p, then) {   // from where she is to p (coop's frame), in or out by the hatch as it lies; then: what she does there
      const L = henLocal(s), a = { x: L.x, z: L.z }, i = henIn(a.x), j = henIn(p.x), I = { x: 2.35, z: 0 }, O = { x: 4.3, z: 0 };
      s.way = i === j ? (i ? henWay(a, p) : a.x < HENS.hatch[1] ? [O, p] : p.x < 4.3 && Math.sign(a.z) !== Math.sign(p.z) ? [{ x: 4.4, z: a.z }, p] : [p]) : i ? [...henWay(a, I), O, p] : [O, I, ...henWay(I, p)]; s.wi = 0; s.then = then; s.mode = 'walk'; s.area = j ? 'coop' : 'run';
    }
function henHop(s, x, z, y, then, up = 0.22) { const L = henLocal(s); s.hop = { x0: L.x, z0: L.z, y0: s.lift || 0, x1: x, z1: z, y1: y, k: 0, ms: 0.42 + Math.hypot(x - L.x, z - L.z, y - (s.lift || 0)) * 0.35, up }; s.then = then; s.mode = 'hop'; }
const henLeaves = s => { if (s.slot != null) hens.slots[s.slot] = null; if (s.hole != null) hens.holes[s.hole] = null; if (s.seat) hens.seats[s.seat] = null; s.slot = s.hole = s.seat = null; };
const henAlive = o => o && farm2V.sprites.get(o.id) === o && !o.dead ? o : null;
const henSlotAt = i => ({ x: HENS.roost.x0 + (i % HENS.roost.n + 0.5 * (Math.floor(i / HENS.roost.n) % 2)) * HENS.roost.step, z: HENS.roost.z[Math.floor(i / HENS.roost.n)] });
function henSlot(s) {   // the back bar first: nobody has to go over another
      const L = henLocal(s), N = HENS.roost.n; for (let b = 0; b < 3; b++) { let best = -1, m = 99; for (let i = b * N; i < b * N + N; i++) { if (henAlive(hens.slots[i])) continue; const d = Math.abs(henSlotAt(i).x - L.x); if (d < m) { m = d; best = i; } } if (best >= 0) { hens.slots[best] = s; s.slot = best; return henSlotAt(best); } } return null;
    }
// What she thinks of next
function henNext(s, night, away) {
      const wn = worldNow(), L = henLocal(s), inside = henIn(L.x), X = farm2State(), shut = farm2HensIndoors(), day = !night && wn.hour > 5; s.scr = 0; const R = Math.random(), far = away;
      if (s.lift > 0.1) {   // up on the bar or in the nest
        if (s.slot != null) { if (night) { s.mode = 'roost'; s.sleep = true; s.t = 20 + R * 40; return; } const i = s.slot, N = HENS.roost.n, p = henSlotAt(i); for (const f of [i + N - 1, i + N, i + N + 1, i + 2 * N, i + 2 * N - 1, i + 2 * N + 1]) if (henAlive(hens.slots[f]) && Math.abs(henSlotAt(f).x - p.x) < 0.22) { s.mode = 'roost'; s.sleep = false; s.t = 1 + R * 2; return; }
          s.sleep = false; const x = Math.max(HENS.inner[0], Math.min(HENS.inner[1], p.x)); const him = hens.him; if (!henFree(x, HENS.roost.from) || henCrowd(s, x, HENS.roost.from) || (him && henFromHim(him, x, HENS.roost.from) < 0.95)) { s.mode = 'roost'; s.t = 0.6 + R; return; } henHop(s, x, HENS.roost.from + R * 0.2, 0, 'look', 0.42 - 0.05 * Math.floor(i / N)); hens.slots[i] = null; s.slot = null; return; }
        if (s.hole != null) { const z = henHoleZ(s.hole), to = henLand(s, HENS.nest.from, z); if (!to) { s.t = 0.4 + R * 0.5; s.mode = 'nest'; return; } if (s.lift > HENS.nest.bar[s.hole % 2] + 0.03) { henHop(s, HENS.nest.perch, z, HENS.nest.bar[s.hole % 2], 'look', 0.02); return; } hens.holes[s.hole] = null; s.hole = null; henHop(s, to.x, to.z, 0, 'look', 0.12 + 0.12 * Math.hypot(to.x - HENS.nest.from, to.z - z)); return; }
      }
      henLeaves(s);
      if (night && inside) { const p = henSlot(s); if (p) { const x = Math.max(HENS.inner[0], Math.min(HENS.inner[1], p.x)); henGo(s, { x, z: HENS.roost.from }, 'up'); return; } }
      if (inside) {
        if (day && R < 0.16 && X.flock.n) { const k = Math.floor(Math.random() * 10); if (!henAlive(hens.holes[k]) && !henAlive(hens.holes[k ^ 1]) && !s.cock && s.id !== 'hen0' && wn.hour < 15 && !(s.laid === Math.floor(farmDayNow()))) { hens.holes[k] = s; s.hole = k; henGo(s, { x: HENS.nest.from, z: henHoleZ(k) }, 'nest'); return; } }
        if (R < 0.52) { const f = R < 0.34 ? 'feeder' : 'drinker', P = HENS[f], n = 8, k = Math.floor(Math.random() * n), key = f + k, a = k / n * 6.2832 + 0.3, x = P.x + Math.cos(a) * P.r, z = P.z + Math.sin(a) * P.r; if (!henAlive(hens.seats[key]) && henFree(x, z)) { hens.seats[key] = s; s.seat = key; s.face = Math.atan2(-(P.z - z), P.x - x); henGo(s, { x, z }, f === 'feeder' ? 'eat' : 'drink'); return; } }
        if (!shut && R > 0.6) { const r = henRun(); henGo(s, { x: 4.4 + Math.random() * (r[1] - 4.4), z: r[2] + Math.random() * (r[3] - r[2]) }, 'peck'); return; }
      } else if (!shut && R < 0.05) { let n = 0; farm2V.sprites.forEach(o => { if (o.kind === 'hen' && o.area === 'coop') n++; }); if (n < 9) { henGo(s, { x: 1.2 + R * 10, z: -0.4 }, 'look'); return; } }
      const k = s.mode; if (k !== 'peck' && k !== 'scratch' && R > 0.45) { s.mode = Math.random() < 0.4 ? 'scratch' : 'peck'; s.t = s.mode === 'scratch' ? 2.9 : 1.6 + Math.random() * 3; return; } if (k === 'scratch') { s.mode = 'peck'; s.t = 2 + Math.random() * 3; s.back = 0.09; return; }
      if (R < 0.12) { s.mode = 'preen'; s.t = 3 + Math.random() * 4; return; } if (s.id === 'hen0' && !shut && Math.random() < 0.12) { s.mode = 'look'; s.crow = 2; s.t = 3; return; }
      for (let i = 0; i < 6; i++) { const x = L.x + (Math.random() - 0.5) * 3.4, z = L.z + (Math.random() - 0.5) * 3.4; if (henIn(x) !== inside || !henFree(x, z) || (x > 2.6 && x < 4.2) || (inside && !henClear(L, { x, z })) || henCrowd(s, x, z)) continue; henGo(s, { x, z }, Math.random() < 0.7 ? 'peck' : 'look'); return; } s.mode = 'look'; s.t = 1 + Math.random() * 2;
    }
// Where she comes down from the nests: before her own, or off to a side if he or another stands there
const HEN_LANDS = [[0, 0], [0.1, 0.45], [0.1, -0.45], [0.5, 0], [0.4, 0.8], [0.4, -0.8], [1, 0], [0.9, 0.7], [0.9, -0.7]];
const henOff = (h, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((h.x - ax) * dx + (h.z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(h.x - ax - dx * u, h.z - az - dz * u); };   // (how far he is off the line from a to b)
// How far a spot is from him, and from where he will be in half a second: on her way down she cannot turn aside, and she came down before his feet (5 cm, one frame)
function henFromHim(h, x, z) { return h.to ? henOff({ x, z }, h.x, h.z, h.to.x, h.to.z) : Math.hypot(h.x - x, h.z - z); }
function henLand(s, x, z) { const h = hens.him; for (const [a, b] of HEN_LANDS) { const px = x + a, pz = z + b; if (henFree(px, pz) && !henCrowd(s, px, pz) && !(h && (henFromHim(h, px, pz) < 0.8 || henOff(h, HENS.nest.perch, z, px, pz) < 0.7))) return { x: px, z: pz }; } return null; }
const hensNested = () => hensLive() && (hens.holes.some(o => henAlive(o) && (o.lift > 0.1 || o.hop)) || hens.list.some(o => o.hop && o.lx < -1));   // (one still in the nests: he waits with his hand)
const henHoleZ = k => FARM_COOP.nest.z + (Math.floor(k / 2) + 0.5) * FARM_COOP.nest.w;
function henCrowd(s, x, z) { const w = farmInAt('coop', x, z); let n = false; farm2V.sprites.forEach(o => { if (!n && o !== s && o.kind === 'hen' && !(o.lift > 0.1) && Math.abs(o.x - w.x) < 0.24 * FARM_U && Math.abs(o.z - w.z) < 0.24 * FARM_U) n = true; }); return n; }
// Just made, or unseen for long: where she would be by now
function henSettle(s, night) {
      s.set = true; henLeaves(s); s.lift = 0; s.way = null; s.hop = null; const shut = farm2HensIndoors(), at = (x, z) => { const w = farmInAt('coop', x, z); s.x = w.x; s.z = w.z; };
      if (night) { const p = henSlot(s); if (p) { at(p.x, p.z); s.lift = HENS.roost.y; s.mode = 'roost'; s.sleep = true; s.t = Math.random() * 40; s.area = 'coop'; s.h = henHead(Math.random() < 0.7 ? -Math.PI / 2 : Math.PI / 2); return; } }
      const I = HENS.inner, r = henRun(); for (let i = 0; i < 30; i++) { const x = shut ? I[0] + Math.random() * (I[1] - I[0]) : 4.4 + Math.random() * (r[1] - 4.4), z = shut ? I[2] + Math.random() * (I[3] - I[2]) : r[2] + Math.random() * (r[3] - r[2]); if (henFree(x, z) && !henCrowd(s, x, z)) { at(x, z); break; } } s.area = shut ? 'coop' : 'run'; s.mode = 'look'; s.t = Math.random() * 3;
    }
const henHead = a => (farmInFlip('coop') < 0 ? a + Math.PI : a);   // (a heading of the coop's frame in the world's)
const hensLive = () => hens.ready && Boolean(farmCoopMade());
// One step of her life; the distance she came, in units
function henStep(s, dt, night, him) {
      const NX = hens.nx, NZ = hens.nz, bent = typeof keloReach !== 'undefined' && Boolean(keloReach.fn);
      if (s.boarded) return 0; if (!s.set || s.gone > 60) { if (!s.dead) henSettle(s, night); s.set = true; } s.gone = 0; if (s.dead) { s.lift = 0; return 0; }
      const L = henLocal(s), f = farmInFlip('coop'), x0 = L.x, z0 = L.z; let x = x0, z = z0, h = s.h - (f < 0 ? Math.PI : 0), y = s.lift || 0; s.t -= dt; const turnTo = (a, k = 1) => { const d = henWrap(a - h), m = HENS.turn * k * dt; h += Math.max(-m, Math.min(m, d)); return Math.abs(d); };
      const kd = him.to ? henOff({ x, z }, him.x, him.z, him.to.x, him.to.z) : Math.hypot(him.x - x, him.z - z), low = y < 0.1, home = night || farm2HensIndoors();
      if (home !== s.home) { s.home = home; s.call = Math.random() * 25; } if (s.call > 0) { s.call -= dt; if (s.call <= 0 && home && !s.hop && low && !henIn(x) && s.mode !== 'walk') { henLeaves(s); henGo(s, { x: 0.2 + Math.random() * 1.6, z: -0.55 + Math.random() * 0.4 }, 'look'); } else if (s.call <= 0 && home && low && !henIn(x)) s.call = 1; }
      if (s.hop) {   // up on the bar, or down again: wings out
        const H = s.hop, a = Math.atan2(-(H.z1 - H.z0), H.x1 - H.x0); H.k = Math.min(1, H.k + dt / H.ms); const k = H.k; turnTo(a, 2); x = H.x0 + (H.x1 - H.x0) * k; z = H.z0 + (H.z1 - H.z0) * k; y = H.y0 + (H.y1 - H.y0) * henSs(k, 0, 1) + Math.sin(Math.PI * k) * H.up;
        if (k >= 1) { s.hop = null; y = H.y1; if (s.then === 'roost') { s.mode = 'roost'; s.sleep = false; s.t = 4 + Math.random() * 15; s.ease = Math.random() < 0.7 ? -Math.PI / 2 : Math.PI / 2; } else if (s.then === 'in') henHop(Object.assign(s, { lift: y, ...farmInAt('coop', x, z) }), HENS.nest.x, z, HENS.nest.y[s.hole % 2], 'lay', 0.01); else if (s.then === 'lay') { s.mode = 'nest'; s.laid = Math.floor(farmDayNow()); s.t = 45 + Math.random() * 60; } else { s.mode = 'look'; s.t = 0.4 + Math.random(); } }
      } else if (!low) {
        if (s.ease != null) { if (turnTo(s.ease) < 0.02) s.ease = null; } if (s.hole != null && (kd < 2.6 || (Math.abs(him.x) < FARM_COOP.hw && Math.abs(him.z) < FARM_COOP.hd + 0.6))) s.t = Math.min(s.t, 0.05 + (s.hole % 5) * 0.12); if (s.t <= 0) { henNext(s, night); }
      } else {
        const wary = kd < HENS.wary && s.mode !== 'hop'; if (wary && !(s.flee > 0)) { s.flee = 0.45; henLeaves(s); let best = -9, to = null; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, r = 0.9, ex = x + Math.cos(a) * r, ez = z + Math.sin(a) * r; if (!henFree(ex, ez) || !henFree(x + Math.cos(a) * 0.4, z + Math.sin(a) * 0.4)) continue; const v = (him.to ? henOff({ x: ex, z: ez }, him.x, him.z, him.to.x, him.to.z) : Math.hypot(ex - him.x, ez - him.z)) - 0.5 * Math.max(0, HENS.him - Math.hypot(x + Math.cos(a) * 0.35 - him.x, z + Math.sin(a) * 0.35 - him.z)) * 6 - (henCrowd(s, ex, ez) ? 0.3 : 0); if (v > best) { best = v; to = { x: ex, z: ez }; } } if (to) { s.way = [to]; s.wi = 0; s.then = 'look'; s.mode = 'walk'; } }
        if (s.flee > 0) s.flee -= dt;
        if (s.mode === 'walk' && s.way && s.way[s.wi]) {
          const p = s.way[s.wi], dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), hatch = x > 2.3 && x < 4.35 && (Math.abs(p.z) < 0.01 && Math.abs(z) < 0.3), last = s.wi === s.way.length - 1;
          if (d < (last ? (s.then === 'look' || s.then === 'peck' ? 0.1 : 0.035) : 0.05)) { s.wi++; if (last) { s.way = null; const t = s.then; if (t === 'up') { const q = s.slot != null && henSlotAt(s.slot); if (q) { s.then = null; henHop(s, q.x, q.z, HENS.roost.y, 'roost', 0.30); } else s.mode = 'look'; } else if (t === 'nest') { if (s.hole != null) henHop(s, HENS.nest.perch, henHoleZ(s.hole), HENS.nest.bar[s.hole % 2], 'in', 0.10); else s.mode = 'look'; } else { s.mode = t || 'look'; s.t = t === 'eat' ? 7 + Math.random() * 9 : t === 'drink' ? 6 + Math.random() * 6 : 1 + Math.random() * 3; } } } else {
            const off = turnTo(Math.atan2(-dz, dx), s.flee > 0 ? 3 : 1); let v = s.flee > 0 ? HENS.run : home || hatch ? HENS.home : HENS.walk; if (off > 0.5) v *= s.flee > 0 ? 0.4 : 0;
            // (one behind another through the hatch; and who comes up behind another waits)
            if (!(s.flee > 0) && v) {
              const c = Math.cos(h), n = -Math.sin(h); s.pass = Math.max(0, (s.pass || 0) - dt); let stop = false;
              for (let i = 0; i < NX.length; i++) { const ox = NX[i] - x, oz = NZ[i] - z; if (ox > 0.4 || ox < -0.4 || oz > 0.4 || oz < -0.4 || i === s.nr) continue; const o = hens.list[i], u = ox * c + oz * n; if (u <= 0 || u > (hatch ? 0.34 : 0.30) || Math.abs(oz * c - ox * n) > 0.13) continue; const same = o.mode === 'walk' && Math.cos((o.lh || 0) - h) > 0.3; if (same || (!hatch && !(s.pass > 0) && !(o.mode === 'walk' && s.id < o.id))) { stop = true; if (same) break; } }
              // (held up for long: she makes her way past, or by day thinks of something else)
              if (stop) { v = 0; s.stay = (s.stay || 0) + dt; if (s.stay > 1.2) { s.stay = 0; s.pass = 1.5; if (!hatch && !home) { s.way = null; s.mode = 'look'; s.t = 0.5; henLeaves(s); } } } if (s.pass > 0 && !v) v = HENS.walk * 0.6;
            }
            const k = Math.min(d, v * dt), ux = d > 1e-6 ? dx / d : 0, uz = d > 1e-6 ? dz / d : 0; x += ux * k; z += uz * k;
          }
        } else { if (s.mode === 'walk') { s.mode = 'look'; s.t = 0.4; } if ((s.mode === 'eat' || s.mode === 'drink') && s.face != null) turnTo(s.face); if (s.back > 0) { const k = Math.min(s.back, dt * 0.25), bx = x - Math.cos(h) * k, bz = z + Math.sin(h) * k; s.back -= k; if (henFree(bx, bz)) { x = bx; z = bz; } } if (s.t <= 0) { s.lift = y; henNext(s, night); } }
        // apart from the others, and out from under his feet whatever she was at
        let px = 0, pz = 0; const still = s.mode === 'eat' || s.mode === 'drink'; for (let i = 0; i < NX.length; i++) { const ox = x - NX[i], oz = z - NZ[i], d2 = ox * ox + oz * oz; if (d2 > 0.0484 || d2 < 1e-8 || i === s.nr) continue; const d = Math.sqrt(d2), w = (0.22 - d) * (still ? 0.2 : 1); px += ox / d * w; pz += oz / d * w; }
        if ((px || pz) && !(x > 2.3 && x < 4.2 && Math.abs(z) < 0.12)) { const m = Math.hypot(px, pz), k = Math.min(m, 0.5 * dt); const nx = x + px / m * k, nz = z + pz / m * k; if (henFree(nx, nz)) { x = nx; z = nz; } else if (henFree(x, nz)) z = nz; else if (henFree(nx, z)) x = nx; }
        let mx = him.x, mz = him.z; if (him.to) { const q = Math.min(0.12, dt) / 0.45, ax = mx + (him.to.x - mx) * q, az = mz + (him.to.z - mz) * q; if (Math.hypot(ax - x, az - z) < Math.hypot(mx - x, mz - z)) { mx = ax; mz = az; } }   // (they step before he does: from where he is after it, or she was a step of his too near, 5 cm)
        const c = Math.cos(h), n = -Math.sin(h), u = Math.max(-0.16, Math.min(0.18, (mx - x) * c + (mz - z) * n)), ex = x + c * u - mx, ez = z + n * u - mz, e = Math.hypot(ex, ez), need = HENS.him - 0.05 + (bent ? 0.08 : 0) - e;   // (bent to his work he reaches further out behind)
        if (need > 0 && e > 1e-4) { const k = Math.min(need, Math.max(0, 3.4 * dt - Math.hypot(x - x0, z - z0))), a0 = Math.atan2(ez, ex); for (const t of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const nx = x + Math.cos(a0 + t) * k, nz = z + Math.sin(a0 + t) * k; if (henFree(nx, nz, 0.2)) { x = nx; z = nz; break; } } }
      }
      const w = farmInAt('coop', x, z); s.x = w.x; s.z = w.z; s.h = henWrap(h + (f < 0 ? Math.PI : 0)); if (s.hop && s.hop.k === 0) y = s.hop.y0; s.lift = y; s.lx = x; s.lz = z; s.lh = h; if (s.nr < NX.length) { const up = y > 0.1 || s.hop; NX[s.nr] = up ? 1e6 : x; NZ[s.nr] = z; } s.y = (y > 0.001 ? farmBuildingMeshes.coop.position.y + FARM_COOP.floor : henFloor(x, z)) + y * FARM_U; s.g = 0; s.lie = 0; return Math.hypot(x - x0, z - z0) * FARM_U;
    }
const hensHome = () => { if (!hensLive()) return true; for (const s of hens.list || []) if (!s.dead && s.lx > 2.2) return false; return true; };   // (all in: the hatch may shut)
// All of them, once a step (js/farm2view.js)
function hensStep(dt, night) {
      const live = hensLive(), L = hens.list || (hens.list = []); if (!live) return false; L.length = 0; farm2V.sprites.forEach(s => { if (s.kind === 'hen') { if (s.lx == null) { const p = henLocal(s); s.lx = p.x; s.lz = p.z; } s.nr = 1e6; if (!s.dead && !s.boarded) { s.nr = L.length; L.push(s); } } });
      const NX = hens.nx || (hens.nx = []), NZ = hens.nz || (hens.nz = []); NX.length = NZ.length = L.length; for (let i = 0; i < L.length; i++) { const o = L[i]; NX[i] = o.lift > 0.1 || o.hop ? 1e6 : o.lx; NZ[i] = o.lz; }   // (where they are, side by side: each looks for who is close to her, and the whole flock one by one took a third of their time)
      const him = state.riding || !state.botPos ? { x: 99, z: 99 } : farmInLocal('coop', state.botPos, henTmp.k); { const p = hens.was || (hens.was = { x: him.x, z: him.z }), k = 0.45 / Math.max(dt, 1e-3), vx = (him.x - p.x) * k, vz = (him.z - p.z) * k, m = Math.hypot(vx, vz), o = hens.go || (hens.go = { x: 0, z: 0 }); p.x = him.x; p.z = him.z; him.to = null; if (m > 0.05 && m < 3) { o.x += (vx - o.x) * 0.4; o.z += (vz - o.z) * 0.4; him.to = { x: him.x + o.x, z: him.z + o.z }; } else o.x = o.z = 0; } hens.him = him;   // (to: where he will be in half a second, if he walks: she is out of his way before)
      // (one nobody sees, and far from him, lives every third step, three steps long)
      hens.turn = (hens.turn || 0) + 1; farm2V.sprites.forEach(s => {
        if (s.kind !== 'hen') return; s.owed = Math.min(0.12, (s.owed || 0) + dt); if (s.seen === false && s.set && !s.hop && (hens.turn + s.nr) % 3 && s.owed + dt <= 0.12 && Math.hypot(s.lx - him.x, s.lz - him.z) > 4) return; const t = s.owed; s.owed = 0; henStep(s, t, night, him);
      }); return true;
    }

// --- The ground of their run ------------------------------------------------------------------------------------------------
// Where fifty hens scratch no grass lives: trodden earth from the coop to the fence, four hollows they dust themselves in, a few tufts left along the wire.
// Places as shares of the run, radius in metres; the hollow's rim is thrown up 1.2 cm
const HEN_YARD = { baths: [[0.13, 0.16, 0.42], [0.17, 0.80, 0.36], [0.55, 0.90, 0.46], [0.83, 0.30, 0.38]], rim: 0.012, lift: 0.02, cell: 0.32, fade: 1.1 };
const henNoise = (x, z) => 0.5 + 0.25 * Math.sin(x * 1.7 + 1.3 * Math.sin(z * 0.9)) + 0.25 * Math.sin(z * 2.1 + 1.1 * Math.sin(x * 1.3 + 2));
const henYardOn = () => typeof farm2Done === 'function' && typeof farmSite === 'function' && Boolean(farmSite()) && farm2Done('coop');
// 0 meadow, 1 bare; and in y how far the earth is thrown up there (units)
function henBareAt(x, z, y = null) {
      const R = farm2Areas().run, F = HEN_YARD.fade, west = farmInFlip('coop') < 0, near = west ? R.x1 - x : x - R.x0, d = Math.min(near + 3, west ? x - R.x0 : R.x1 - x, z - R.z0, R.z1 - z);   // (near: to the coop's wall it is bare all the way)
      if (y) { y.up = 0; y.bath = 0; for (const [u, v, m] of HEN_YARD.baths) { const e = Math.hypot(x - R.x0 - u * (R.x1 - R.x0), z - R.z0 - v * (R.z1 - R.z0)) / (m * FARM_U); if (e < 1.7) { y.bath = Math.max(y.bath, 1 - henSs(e, 0.7, 1.15)); y.up = Math.max(y.up, HEN_YARD.rim * FARM_U * Math.exp(-(((e - 1.15) / 0.22) ** 2))); } } }
      return d <= -0.5 ? 0 : henSs(d + (henNoise(x * 1.6, z * 1.6) - 0.5) * 0.9, -0.15, F);
    }
const henGrassOff = (x, z) => { if (!henYardOn()) return false; const R = farm2Areas().run; return x > R.x0 - 3 && x < R.x1 + 3 && z > R.z0 - 1 && z < R.z1 + 1 && henBareAt(x, z) > 0.12; };
function henGroundMesh() {
      if (typeof groundGridMesh !== 'function' || typeof farmGroundMesh === 'undefined' || !farmGroundMesh || !farmGroundMesh.material) return null;
      const R = farm2Areas().run, n = (a, b) => { const k = Math.ceil((b - a) / HEN_YARD.cell); return Array.from({ length: k + 1 }, (_, i) => a + (b - a) * i / k); }, west = farmInFlip('coop') < 0, y = { up: 0, bath: 0 }, earth = new THREE.Color(0x7d6548), dark = new THREE.Color(0x6a5238), dust = new THREE.Color(0xb09a78);
      const M = groundGridMesh(n(R.x0 - (west ? 0.6 : 2), R.x1 + (west ? 2 : 0.6)), n(R.z0 - 0.6, R.z1 + 0.6), (x, z) => { const b = henBareAt(x, z, y); return getAnalyticalGroundHeight(x, z) + HEN_YARD.lift * b + y.up * b; }, (c, x, h, z) => { const b = henBareAt(x, z, y); farmGroundColour(c, x, getAnalyticalGroundHeight(x, z), z); if (b > 0) c.lerp(henT.c.copy(earth).lerp(dark, henNoise(x * 0.8 + 7, z * 0.8) * 0.8).lerp(dust, y.bath * 0.85), b); }, farmGroundMesh.material);   // (the ground's own material: its earth, its wet and its snow)
      M.name = 'henYard'; M.receiveShadow = true; M.castShadow = false; M.userData.solidPass = 'the ground of the hens run'; return M;
    }
const henT = { c: typeof THREE !== 'undefined' && THREE.Color ? new THREE.Color() : null, y: { up: 0, bath: 0 } };

// --- Drawn ------------------------------------------------------------------------------------------------------------------
const HENS_FS = `
varying vec4 vHenC; varying vec2 vHenU; varying vec4 vHenK; uniform sampler2D henCoats; uniform sampler2D henFeather; float henRough;
vec3 henTone(float i) { return texelFetch(henCoats, ivec2(int(i + 0.5), int(vHenK.x + 0.5)), 0).rgb; }
void henCoat(inout vec3 c) {
  float kind = floor(vHenC.r * 16.0 + 0.5), shade = vHenC.g; vec4 P = texelFetch(henCoats, ivec2(6, int(vHenK.x + 0.5)), 0); vec3 edge = henTone(7.0); henRough = 0.78;
  if (kind > 3.5) {
    c = kind < 4.5 ? vec3(0.50, 0.022, 0.018) : kind < 5.5 ? vec3(0.42, 0.27, 0.11) : kind < 6.5 ? mix(vec3(0.50, 0.33, 0.10), vec3(0.30, 0.27, 0.22), P.w * 0.8) : kind < 7.5 ? vec3(0.62, 0.20, 0.025) : kind < 8.5 ? vec3(0.004) : vec3(0.46, 0.05, 0.04);
    if (kind > 5.5 && kind < 6.5) c *= 0.80 + 0.20 * smoothstep(0.15, 0.45, abs(fract(vHenU.x * 15.0) - 0.5) * 2.0);
    henRough = kind < 4.5 ? 0.46 : kind < 6.5 ? 0.42 : kind < 8.5 ? 0.06 : 0.6; c *= shade; return; }
  float neck = 0.0, bar = 0.0; vec4 f;
  if (kind < 0.5) { float u = vHenU.x / 3.75, v = abs(fract(vHenU.y / 4.0 + 0.5) - 0.5) * 2.0; neck = smoothstep(0.50, 0.60, u); float back = smoothstep(0.55, 0.30, v) * (1.0 - neck);   // (v: 0 along her back, 1 under her)
    f = texture2D(henFeather, vec2(vHenU.y * 1.5, vHenU.x * mix(1.15, 2.0, neck))); c = mix(mix(henTone(0.0), henTone(2.0), back), henTone(1.0), neck); c = mix(c, henTone(5.0), smoothstep(0.72, 0.95, v) * (1.0 - neck) * smoothstep(0.42, 0.3, u)); bar = vHenU.x * 15.0; }
  else if (kind < 1.5) { float u = vHenU.x, v = vHenU.y; bar = u * 14.0; c = henTone(3.0);   // (small coverts in rows before, the long quills lying over one another behind)
    vec4 a = texture2D(henFeather, vec2(v * 1.7, 1.0 - u * 1.6)); float n = 10.0, q = v * n + u * 1.6, r = fract(q); f = vec4(smoothstep(0.0, 0.12, r) * 0.6 + 0.4, 0.58 + 0.20 * r - 0.07 * (1.0 - smoothstep(0.03, 0.09, abs(r - 0.6))), fract(floor(q) * 0.37), 1.0); f = mix(a, f, smoothstep(0.40, 0.58, u)); }
  else if (kind < 2.5) { float v = abs(vHenU.y - 0.5) * 2.0; c = henTone(4.0); f = vec4(1.0 - 0.7 * smoothstep(0.80, 1.0, v), 0.56 + 0.16 * vHenU.x - 0.10 * (1.0 - smoothstep(0.03, 0.10, v)) + 0.03 * sin((vHenU.x * 60.0 - v * 9.0) * 3.0), 0.5, 1.0); bar = vHenU.x * 7.0; }
  else { c = henTone(5.0); f = texture2D(henFeather, vec2(vHenU.y * 1.5, 1.0 - vHenU.x * 1.6)); f.r = mix(f.r, 1.0, 0.5); bar = vHenU.x * 9.0; }
  float rim = 1.0 - f.r; c = mix(c, edge, clamp(rim * (P.x * (1.0 - neck) + 0.22), 0.0, 1.0)); c = mix(c, edge, P.y * smoothstep(-0.25, 0.25, sin(bar * 6.2832)) * 0.92);
  c = mix(c, edge, P.z * neck * smoothstep(0.62, 0.40, abs(fract(vHenU.y * 6.0) - 0.5) * 2.0) * 0.9 * smoothstep(0.98, 0.85, vHenU.x / 3.75)); c *= (0.40 + 0.92 * f.g) * (0.93 + 0.14 * f.b) * shade * (1.0 + 0.10 * vHenK.y);
  float dark = P.w * (1.0 - smoothstep(0.02, 0.10, dot(c, vec3(0.33)))); c += dark * vec3(0.002, 0.016, 0.010) * (0.4 + f.g); henRough = mix(0.80, 0.42, dark);
}
`;
// Feathers as tiles lying one over another, tips down: r falls to nought at a feather's own edge, g its light from quill to rim, b each a little unlike the next
function hensFeathers() {
      const N = 128, d = new Uint8Array(N * N * 4), C = 6, R = 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N * C, v = y / N * R * 2; let r = 0, g = 0.2, b = 0.5; for (let k = 0; k < 3; k++) { const row = Math.floor(v) + 1 - k, sh = ((row % 2) + 2) % 2 * 0.5, col = Math.floor(u + sh), dx = u + sh - col - 0.5, dy = v - row + 1.0, e = Math.hypot(dx * 1.75, Math.max(0, 1 - dy)); if (dy < 0 || e > 1.02) continue; r = Math.min(1, (1.02 - e) / 0.17); g = 0.30 + 0.62 * (1 - Math.min(1, dy * 0.42)) - 0.16 * (Math.abs(dx) < 0.035 ? 1 : 0) + 0.07 * Math.sin(dy * 26 + Math.abs(dx) * 40); b = (Math.imul((((row % 8) + 8) % 8) * 7 + (((col % C) + C) % C) * 13 + 5, 2654435761) >>> 24) / 255; break; }
        const i = (y * N + x) * 4; d[i] = r * 255; d[i + 1] = Math.max(0, Math.min(1, g)) * 255; d[i + 2] = b * 255; d[i + 3] = 255; }
      const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
    }
function hensMaterial() {
      hens.data = new Float32Array(HENS.bones * 3 * HENS.rows * 4); hens.tex = new THREE.DataTexture(hens.data, HENS.bones * 3, HENS.rows, THREE.RGBAFormat, THREE.FloatType); hens.tex.needsUpdate = true;
      const c = new THREE.Color(), D = new Float32Array(8 * HEN_COATS.length * 4); HEN_COATS.forEach(([T, P, e], j) => { [...T, null, e].forEach((h, i) => { const o = (j * 8 + i) * 4; if (h === null) D.set(P, o); else { c.setHex(h); D.set([c.r, c.g, c.b, 1], o); } }); }); hens.coats = new THREE.DataTexture(D, 8, HEN_COATS.length, THREE.RGBAFormat, THREE.FloatType); hens.coats.needsUpdate = true;
      const fe = hensFeathers(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); m.name = 'hens'; m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { cwBones: { value: hens.tex }, henCoats: { value: hens.coats }, henFeather: { value: fe } });
        sh.vertexShader = 'varying vec4 vHenC; varying vec2 vHenU; varying vec4 vHenK; attribute vec2 cwU;\n' + CATTLE_VS + sh.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 cwM = cwSkin(); vec3 objectNormal = normalize(mat3(cwM) * mix(normal, cwCalfN, cwRow.y)); vHenC = vec4(color.rgb, 1.0); vHenU = cwU; vHenK = cwLook;').replace('#include <begin_vertex>', 'vec3 transformed = (cwM * vec4(mix(position, cwCalf, cwRow.y), 1.0)).xyz * step(cwRow.z, 0.5);');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', HENS_FS + 'void main() {').replace('#include <color_fragment>', 'henCoat(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(henRough, 0.05, 1.0);');
      }; m.customProgramCacheKey = () => 'hens';
      hens.depth = new THREE.MeshDepthMaterial(); hens.depth.onBeforeCompile = sh => { sh.uniforms.cwBones = { value: hens.tex }; sh.vertexShader = CATTLE_VS + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (cwSkin() * vec4(mix(position, cwCalf, cwRow.y), 1.0)).xyz;'); }; hens.depth.customProgramCacheKey = () => 'hens-shadow'; return m;
    }
function hensLoad() { if (hens.asked || typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return; hens.asked = true; new THREE.GLTFLoader().load('assets/models/animals/' + HENS.file, g => hensTake(g.scene), undefined, () => { /* (the drawn ones stay) */ }); }
function hensTake(sc) {
      const x = sc.getObjectByName('rig').userData, m = hensMaterial(); hens.rigs = [henRig(x, false), henRig(x, true)];
      hens.mesh = [0, 1, 2].map(i => { const im = new THREE.InstancedMesh(cattleGeometry(sc.getObjectByName('lod' + i), HENS.max), m, HENS.max); im.name = 'hens:' + i; im.count = 0; im.castShadow = i > 0; im.receiveShadow = true; im.customDepthMaterial = hens.depth; im.boundingSphere = new THREE.Sphere(); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(im); return im; }); hens.ready = true;
    }
const henC = [0, 0, 0];
function hensBegin() {
      hensLoad(); if (!hens.ready) return false; hens.row = 0; hens.tick++; henC.fill(0); hens.mesh.forEach(m => { if (m.parent !== farm2Group) farm2Group.add(m); });
      if (!hens.view) { hens.view = new THREE.Frustum(); hens.pm = new THREE.Matrix4(); hens.ball = new THREE.Sphere(new THREE.Vector3(), 0.6); hens.box = new THREE.Box3(); } hens.view.setFromProjectionMatrix(hens.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); hens.box.makeEmpty();
      // (those in the shut coop are not drawn while its inside is not, nor from the yard behind its boards)
      const g = farmCoopMade(), c = g && farmInLocal('coop', camera.position, {}); hens.hide = Boolean(g) && !(Math.abs(c.x) < FARM_COOP.hw && Math.abs(c.z) < FARM_COOP.hd) && Math.hypot(Math.max(0, Math.abs(c.x) - 3), Math.max(0, Math.abs(c.z) - 2)) > 12; return true;
    }
// One of them drawn where s has her; false: she is not to be seen
function henDraw(s, dt, T) {
      let r = s.rig; if (!r || !r.coat && r.coat !== 0) r = s.rig = henNew(s); if (hens.hide && s.lx != null && s.lx < 2.7 && !s.boarded) { s.seen = false; r.x = s.x; r.z = s.z; r.h = s.h; return false; }
      const lv = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high' ? 'high' : graphicsLevel === 'fast' ? 'low' : 'mid', d = Math.hypot(camera.position.x - s.x, camera.position.y - s.y, camera.position.z - s.z) / FARM_U, hy = 1.08; r.lod = d < HENS.near[lv] * (r.lod === 0 ? hy : 1) ? 0 : d < HENS.mid[lv] * (r.lod <= 1 ? hy : 1) ? 1 : 2;
      if (hens.row >= HENS.rows) return false; const row = hens.row++; hens.ball.center.set(s.x, s.y + 0.3, s.z); s.seen = hens.view.intersectsSphere(hens.ball); const every = !s.seen ? 6 : r.lod === 2 ? 2 : s.mode === 'roost' && s.sleep ? 3 : 1; r.late += dt;
      if (!r.M || (hens.tick + r.seed) % every === 0) { henMove(r, s, r.late); r.late = 0; } hens.data.set(r.M, row * HENS.bones * 12);
      const k = FARM_U * r.size; T.q.setFromAxisAngle(T.up, s.h); T.m.compose(T.p.set(s.x, s.y, s.z), T.q, T.s.set(k, k, k));
      if (s.dead) { r.fall = Math.min(1, r.fall + dt / 0.7); const a = henSs(r.fall, 0, 1) * Math.PI / 2; T.r.makeRotationX(a); T.r.setPosition(0, 0.095 * Math.sin(a), -0.2 * Math.sin(a)); T.m.multiply(T.r); }
      for (let l = r.lod; l < 3; l = l === 0 ? 1 : 3) { const m = hens.mesh[l], i = henC[l]; if (i >= HENS.max) break; henC[l]++; m.setMatrixAt(i, T.m); m.geometry.attributes.cwRow.setXYZW(i, row, r.cock ? 1 : 0, l > r.lod ? 1 : 0, 0); m.geometry.attributes.cwLook.setXYZW(i, r.coat, ((r.seed >> 18) & 255) / 127.5 - 1, 0, 0); }
      hens.box.expandByPoint(T.v.set(s.x, s.y, s.z)); return !(s.lift > 0.1 || s.hop);
    }
function hensEnd() { hens.mesh.forEach((m, i) => { const n = henC[i]; m.count = n; m.visible = n > 0; if (!n) return; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.cwRow.needsUpdate = true; m.geometry.attributes.cwLook.needsUpdate = true; hens.box.getBoundingSphere(m.boundingSphere); m.boundingSphere.radius += 1.2; }); if (hens.row) hens.tex.needsUpdate = true; }
