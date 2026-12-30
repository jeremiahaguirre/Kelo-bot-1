// Kelo-bot-1 — js/lahelitour.js
// Where the penthouse's helicopter (js/laheli.js) flies: four tours over LA, each a round from the pad and back to it, LA-local units. A tour
// is a smooth curve near its points (its bends never sharper than the machine banks for), flown at a sightseeing pace: up off the pad, out to
// the west, round, in again from the east with the nose to the west as it stands. It is a function of time, so where it is never depends on
// the frame rate. tests/la-helicopter.test.js flies them all against the heights of everything that is drawn (measured in the game).

const LA_HELI_LIFT = 15;          // units it goes straight up before it sets off, and comes straight down at the end
const LA_HELI_FLY = { cruise: 25, gain: 3.0, brake: 2.4, up: 7.5, down: 9, still: 0.8, bank: 0.3, view: 1.6 };   // (units and seconds: 25 = 15.6 m/s, 30 knots; bank: at most, rad)
const LA_HELI_TOURS = {
  beach: { name: 'the beach and the pier', say: 'The pier, and the whole ocean behind it!', pts: [[160, 104, -106], [70, 110, -128], [-50, 108, -150], [-170, 102, -150], [-290, 94, -135], [-400, 86, -110], [-478, 80, -30], [-470, 78, 70], [-420, 80, 160], [-340, 86, 235], [-220, 92, 262], [-90, 96, 245], [50, 102, 235], [180, 106, 225], [300, 110, 170], [365, 112, 95], [395, 110, 15]] },
  hills: { name: 'the hills and the big sign', say: 'My name, in letters as tall as a house!', pts: [[160, 108, -106], [80, 116, -130], [0, 122, -170], [-90, 124, -205], [-190, 122, -205], [-290, 112, -160], [-360, 100, -80], [-350, 96, 20], [-265, 98, 85], [-150, 102, 95], [-40, 106, 60], [60, 110, 50], [170, 112, 75], [280, 114, 90], [362, 113, 70], [395, 110, 5]] },
  studio: { name: 'the studio lot', say: 'There is the studio! I know every stage down there.', pts: [[165, 104, -108], [100, 108, -130], [20, 108, -120], [-50, 104, -60], [-90, 102, 20], [-155, 100, 90], [-165, 98, 170], [-100, 98, 235], [10, 98, 250], [110, 102, 225], [195, 106, 165], [290, 110, 125], [362, 111, 75], [395, 110, 5]] },
  downtown: { name: 'the towers downtown', say: 'All of downtown, and my own roof in the middle of it.', pts: [[165, 108, -108], [100, 113, -128], [40, 114, -100], [15, 112, -30], [40, 110, 60], [125, 110, 140], [225, 112, 145], [318, 113, 112], [380, 111, 50], [398, 110, -10]] }
};
const laHeliSmooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); };

// The curve over the ground from the pad's middle at p back to it: points every unit and a half, with the way it turns
function laHeliPath(tour, p) {
      const top = p.y + LA_HELI_LIFT, P0 = [p.x, top, p.z], C = [P0, P0, P0, [p.x - 34, top + 6, p.z], ...tour.pts, [393, 109, p.z + 58], [368, 106, p.z + 20], [328, 102, p.z + 1], [284, 97, p.z], [p.x + 34, top + 5, p.z], P0, P0, P0];
      const X = [], Y = [], Z = [], S = [0], B = (t, a, b, c, d) => ((1 - t) ** 3 * a + (3 * t ** 3 - 6 * t * t + 4) * b + (-3 * t ** 3 + 3 * t * t + 3 * t + 1) * c + t ** 3 * d) / 6;
      for (let i = 0; i + 3 < C.length; i++) for (let k = 0; k < 40; k++) { const t = k / 40; [X, Y, Z].forEach((A, j) => A.push(B(t, C[i][j], C[i + 1][j], C[i + 2][j], C[i + 3][j]))); }
      X.push(p.x); Y.push(top); Z.push(p.z);
      for (let i = 1; i < X.length; i++) S.push(S[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1], Z[i] - Z[i - 1]));
      const len = S[S.length - 1], n = Math.ceil(len / 1.5), path = { len, n, x: new Float32Array(n + 1), y: new Float32Array(n + 1), z: new Float32Array(n + 1), yaw: new Float32Array(n + 1), turn: new Float32Array(n + 1) };
      for (let i = 0, j = 0; i <= n; i++) { const s = len * i / n; while (j < S.length - 2 && S[j + 1] < s) j++; const k = (s - S[j]) / Math.max(1e-9, S[j + 1] - S[j]); path.x[i] = X[j] + (X[j + 1] - X[j]) * k; path.y[i] = Y[j] + (Y[j + 1] - Y[j]) * k; path.z[i] = Z[j] + (Z[j + 1] - Z[j]) * k; }
      // (its nose along the way; unwound, so it turns the short way and goes on counting)
      const raw = new Float32Array(n + 1);
      let last = Math.PI;
      for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 3), b = Math.min(n, i + 3), y = Math.atan2(-(path.z[b] - path.z[a]), path.x[b] - path.x[a]); last += Math.atan2(Math.sin(y - last), Math.cos(y - last)); path.yaw[i] = last; }
      for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 8), b = Math.min(n, i + 8); raw[i] = (path.yaw[b] - path.yaw[a]) / ((b - a) * len / n); }
      // (it does not roll in a snap: the bend is felt a little before and after)
      for (let i = 0; i <= n; i++) { let q = 0, c = 0; for (let j = -24; j <= 24; j++) { const w = 1 - Math.abs(j) / 25; q += w * raw[Math.max(0, Math.min(n, i + j))]; c += w; } path.turn[i] = q / c; }
      return path;
    }
// The whole flight, from the wheels leaving the deck to their standing on it again
function laHeliPlan(name, p) {
      const F = LA_HELI_FLY, path = laHeliPath(LA_HELI_TOURS[name], p), a = F.gain, b = F.brake, v = F.cruise, d1 = v * v / (2 * a), d2 = v * v / (2 * b), t1 = v / a, t2 = v / b, tc = (path.len - d1 - d2) / v;
      const T0 = F.up + F.still, T1 = T0 + t1 + tc + t2, T = T1 + F.still + F.down;
      return { name, path, p, T0, T1, T, d1, d2, t1, t2, tc };
    }
// Where it is t seconds into the flight, into out: x, y, z (its wheels), yaw, pitch, roll, v, gear (1 down), high (0 on the deck to 1)
function laHeliAt(Q, t, out) {
      const F = LA_HELI_FLY, P = Q.path, p = Q.p; t = Math.max(0, Math.min(Q.T, t));
      let s = 0, v = 0, acc = 0, y = null;
      if (t < Q.T0) y = p.y + LA_HELI_LIFT * laHeliSmooth(t / F.up);
      else if (t > Q.T1) { s = P.len; y = p.y + LA_HELI_LIFT * (1 - laHeliSmooth((t - Q.T1 - F.still) / F.down)); }
      else {
        const u = t - Q.T0;
        if (u < Q.t1) { v = F.gain * u; s = v * u / 2; acc = F.gain; } else if (u < Q.t1 + Q.tc) { v = F.cruise; s = Q.d1 + v * (u - Q.t1); } else { const r = Q.T1 - t; v = F.brake * r; s = P.len - v * r / 2; acc = -F.brake; }
      }
      const f = Math.max(0, Math.min(P.n - 1e-6, s / P.len * P.n)), i = Math.floor(f), k = f - i, at = A => A[i] + (A[i + 1] - A[i]) * k;
      // (it leans into its bends as it must: tan(bank) = v2 / (r g); 9.81 m/s2 = 15.7 units. The nose dips to gather way and lifts to brake)
      const ease = Math.min(1, Math.max(0, Math.min(t - Q.T0, Q.T1 - t) / 2.5)), e = ease * ease * (3 - 2 * ease), air = laHeliSmooth(Math.min(t, Q.T - t) / 3);
      const roll = Math.max(-F.bank, Math.min(F.bank, Math.atan(v * v * at(P.turn) / 15.7)));
      out.x = at(P.x); out.z = at(P.z); out.y = y === null ? at(P.y) : y; out.yaw = at(P.yaw); out.v = v;
      const lean = acc > 0 ? laHeliSmooth((1 - v / F.cruise) * 2.5) : acc < 0 ? laHeliSmooth((t - Q.T1 + Q.t2) / 3) * Math.min(1, v / 8) : 0;
      out.pitch = -(acc > 0 ? 0.11 * lean : acc < 0 ? -0.09 * lean : 0) * e - 0.025 * v / F.cruise + Math.sin(t * 0.83) * 0.006 * air; out.roll = -roll * e + Math.sin(t * 0.61 + 1) * 0.008 * air;
      out.y += Math.sin(t * 0.9) * 0.12 * air;
      const drop = out.y - p.y, near = Math.min(t - F.up * 0.75, Q.T1 + F.still - 3.5 - t); out.gear = 1 - laHeliSmooth(near / 4); out.high = Math.min(1, drop / LA_HELI_LIFT);
      return out;
    }
// The next tour: not the one he saw last (what he asked for, if he asked)
function laHeliNext(L, wish = null, rnd = Math.random) {
      if (wish && LA_HELI_TOURS[wish]) return wish;
      const seen = Array.isArray(L.heliSeen) ? L.heliSeen : [], left = Object.keys(LA_HELI_TOURS).filter(k => !seen.includes(k));
      return left[Math.floor(rnd() * left.length) % left.length] || Object.keys(LA_HELI_TOURS).find(k => k !== seen[seen.length - 1]);
    }
