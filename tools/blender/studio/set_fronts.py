"""The outsides of the studio's lot after his drawing (docs/design/la/la-station-studio-concept.jpg, lower half): the casting offices in two storeys, the three stages
with their gables, the yard's trucks, lamps, towers and cases. Metres, y up, the origin on the ground in the middle of a building's front, the building at -z.
Front: stands always; Roof: goes with the building's roof when one looks in from above. Surfaces: wall = the game's plaster over the painted colour, satin = everything painted or of
steel, window = glass lit from behind after dark, night = lamps, wash = their light on the wall (black = none), baked = the upper floor's rooms.
blender -b -P set_fronts.py -- [casting stage1 stage2 stage3 yard truck gear backs]"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_street import Street
from lot_lib import *
U = 1.6; WARMW, TRIM, SOOT, BRZ = 0xeadfc6, 0xd9cdb4, 0x8f7c62, 0x33302c


def noise(a, b): return 0.5 + 0.25 * math.sin(a * 1.7 + 1.3 * math.sin(b * 0.6)) + 0.25 * math.sin(a * 4.1 + b * 0.9 + 2)
def weather(base, top, foot=1.4, streak=0.3):
    """old plaster: darker at its foot and under the eaves, streaks running down from there"""
    def c(x, y, z):
        u = x + z * 1.37; s = max(0.0, noise(u * 1.9, y * 0.12) - 0.45) * streak * max(0.0, 1 - (top - y) / 7.0) * 2 if y < top else 0
        q = 0.34 * max(0.0, 1 - y / foot) * (0.6 + 0.6 * noise(u * 0.8, 1)) + 0.10 * noise(u * 0.35, y * 0.5) + s
        return mix(base, SOOT, min(0.6, q))
    return c


class Front(Street):
    def put(self, vs, fs, c, k='matte', smooth=False): Street.put(self, vs, fs, c, 'satin' if k == 'matte' else k, smooth)
    def face(self, x0, x1, y0, y1, z, c, holes=(), step=0.9, k='wall', deep=0.3, reveal=None):
        """a wall to +z with its openings, cut fine enough for its weather to be painted; the openings' sides go deep"""
        def cuts(a, b, own):
            q = sorted({a, b, *[v for v in own if a < v < b]}); o = []
            for e, f in zip(q, q[1:]): n = max(1, math.ceil((f - e) / step)); o += [e + (f - e) * i / n for i in range(n)]
            return o + [b]
        X, Y = cuts(x0, x1, [v for h in holes for v in h[:2]]), cuts(y0, y1, [v for h in holes for v in h[2:]]); n = len(X)
        F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(Y) - 1) for i in range(n - 1) if not any(h[0] - 1e-6 <= X[i] and X[i + 1] <= h[1] + 1e-6 and h[2] - 1e-6 <= Y[j] and Y[j + 1] <= h[3] + 1e-6 for h in holes)]
        self.put([(x, y, z) for y in Y for x in X], F, c, k)
        for a, b, e, f in holes:
            r = reveal or TRIM; q = z - deep
            self.quad((a, e, q), (a, e, z), (a, f, z), (a, f, q), r, k); self.quad((b, e, z), (b, e, q), (b, f, q), (b, f, z), r, k); self.quad((a, f, z), (b, f, z), (b, f, q), (a, f, q), r, k); e > 0.02 and self.quad((a, e, q), (b, e, q), (b, e, z), (a, e, z), r, k)
    def sash(self, x0, x1, y0, y1, z, n, m=(0.72,), lit=0xffffff):
        """a steel window: n lights wide, bars at the heights m (parts of it), one pane of glass behind"""
        self.quad((x0, y0, z - 0.03), (x1, y0, z - 0.03), (x1, y1, z - 0.03), (x0, y1, z - 0.03), lit, 'window')
        for i in range(n + 1): self.box(min(max(x0 + (x1 - x0) * i / n, x0 + 0.04), x1 - 0.04), y0, z, 0.08 if i in (0, n) else 0.05, y1 - y0, 0.06, BRZ, 'satin')
        for q in (0, *m, 1): self.box((x0 + x1) / 2, y0 + (y1 - y0 - 0.06) * q, z, x1 - x0, 0.06, 0.055, BRZ, 'satin')
    def wash(self, x, y, z, w0, w1, h, c=0xffc777):
        """a lamp's light down a wall: bright under it, gone at the edges"""
        n, m = 16, 14; V = [(x + (w0 + (w1 - w0) * j / m) * (i / n - 0.5), y - h * j / m, z) for j in range(m + 1) for i in range(n + 1)]
        def col(px, py, pz): t = (y - py) / h; w = w0 + (w1 - w0) * t; s = abs(px - x) / (w / 2 + 1e-6); return mix(0, c, max(0.0, 1 - s * s) ** 2.2 * max(0.0, 1 - t) ** 1.6 * (lambda q: q * q * (3 - 2 * q))(min(1.0, t * 5)))   # (soft at all four edges)
        self.put(V, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)], col, 'wash', True)
    def hedge(self, x0, x1, y0, y1, z, dz, n, flowers=False):
        """clipped shrubs in a box, one into the other: a dark heart, over it single leaves that look outward, tufts at the top; nothing on the wall's side"""
        W, H = (x1 - x0) / 2, y1 - y0; m = (x0 + x1) / 2; top = lambda x: 0.86 + 0.2 * noise(x * 2.3, 3); self.box(m, y0, z, 2 * W - 0.12, H * 0.72, 1.5 * dz, 0x1f3119, 'satin')
        for i in range(n):
            x = m + self.R.uniform(-W, W); t = self.R.random(); h = H * top(x)   # (t: from the foot in front over the edge to the back of the top)
            y, q, rx = (y0 + h * t / 0.5, z + dz * (0.86 + 0.16 * math.sin(x * 11)), -0.25) if t < 0.5 else (y0 + h * (1 + 0.1 * self.R.random()), z + dz * (1 - (t - 0.5) * 3.6), -1.2); e = min(1.0, (W - abs(x - m)) / 0.18); y = y0 + (y - y0) * (0.7 + 0.3 * e)
            c = mix(self.R.choice((0x5f8a44, 0x4a7538, 0x3f6a34, 0x7a9a50)), 0, 0.45 * max(0.0, 1 - (y - y0) / h)); s = self.R.uniform(0.13, 0.2); f = flowers and i % 11 == 0 and t > 0.3
            if f: c, s = self.R.choice((0xd9674a, 0xf3c63a)), 0.09
            self.push(x, y - s * 0.4, q, self.R.uniform(-0.9, 0.9), rx + self.R.uniform(-0.45, 0.45), self.R.uniform(-0.6, 0.6)); self.put([(0, 0, 0), (s * 0.42, s * 0.6, 0.012), (0, s * 1.25, 0), (-s * 0.42, s * 0.6, 0.012)], [(0, 1, 2, 3)], c, 'satin'); self.pop()
    def packlamp(self, x, y, z, s=1.0): self.box(x, y + 0.1 * s, z + 0.12 * s, 0.62 * s, 0.13 * s, 0.34 * s, BRZ, 'satin', rx=0.25); self.box(x, y + 0.03 * s, z + 0.16 * s, 0.5 * s, 0.06 * s, 0.24 * s, 0xffffff, 'night', rx=0.25); self.box(x, y + 0.02, z + 0.02, 0.2 * s, 0.24 * s, 0.05, BRZ, 'satin')
    def pipe(self, pts, r=0.09, c=0x9a8d78):
        """thick pipes with their bends and clips"""
        for p, q in zip(pts, pts[1:]): self.rod(p, q, r, c, 'satin', 10)
        for p in pts[1:-1]: self.push(*p); self.turn([(0.001, -r * 1.25), (r * 0.9, -r * 0.9), (r * 1.25, 0), (r * 0.9, r * 0.9), (0.001, r * 1.25)], c, 'satin', n=10, close=False); self.pop()


# --- the casting and production offices -------------------------------------------------------------------------------------
def casting():
    S = Front(61); S.rest = 1.0; HW, D, F2, T2 = 24.05, 15.0, 5.4, 9.5; wall = weather(0xf0e6d0, T2, 0.9, 0.2)
    L, R = [(-22.2, -17.8), (-16.4, -12.0), (-10.6, -6.2)], [(3.6, 8.2), (11.5, 16.1), (18.1, 22.7)]; low, up = (0.85, 3.35), (6.25, 8.55); dr = (-0.94, 0.94); CO = lambda a, b: 0.75 if b > 22 else -1.0 if a < -22 else 0.0
    S.part('Front')
    S.face(-HW, HW, 0, F2, 0.0, wall, [(a, b, *low) for a, b in L + R] + [(*dr, 0, 2.95)], reveal=TRIM)
    S.push(0, 0, -0.3, PI); S.face(-HW + 0.3, HW - 0.3, 0.13, 5.0, 0.0, 0xf2ecdf, [(-b, -a, *low) for a, b in L + R] + [(dr[0], dr[1], 0.13, 2.95)], 6, deep=0.0); S.pop()   # (its inside)
    for a, b in L + R:
        S.sash(a, b, *low, -0.16, 4); S.box((a + b) / 2, 0.73, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'); S.box((a + b) / 2 + CO(a, b), 3.5, 0.42, b - a + 0.5 + 2 * abs(CO(a, b)), 0.14, 0.95, TRIM, 'wall')   # (sill, eyebrow; at the corners it runs on round them)
        # planting under every window: a box of the same plaster, low green in it
        S.box((a + b) / 2, 0, 0.32, b - a - 0.2, 0.5, 0.6, [wall] * 6, 'wall'); S.box((a + b) / 2, 0.44, 0.32, b - a - 0.36, 0.05, 0.44, 0x4a3a2a, 'satin')
        S.hedge(a + 0.24, b - 0.24, 0.46, 0.84, 0.32, 0.22, 170, True)
    # the entrance: two piers the whole height, the door under its canopy, a light over it; left of it the stepped tower
    S.box(0, 2.13, -0.16, 1.88, 0.07, 0.08, BRZ, 'satin'); S.quad((dr[0], 2.2, -0.18), (dr[1], 2.2, -0.18), (dr[1], 2.95, -0.18), (dr[0], 2.95, -0.18), 0xffffff, 'window'); [S.box(q, 2.2, -0.16, 0.05, 0.75, 0.06, BRZ, 'satin') for q in (-0.92, -0.31, 0.31, 0.92)]
    for s in (-1, 1): S.box(s * 1.02, 0, -0.05, 0.14, 2.95, 0.32, BRZ, 'satin')
    S.box(0, 3.06, 0.95, 4.6, 0.2, 1.9, TRIM, 'wall'); S.box(0, 3.26, 0.9, 4.2, 0.1, 1.7, 0xf0e6d0, 'wall'); S.box(0, 3.045, 0.95, 1.7, 0.02, 0.5, 0xffffff, 'night'); S.box(0, 3.1, 1.905, 4.62, 0.05, 0.02, BRZ, 'satin')
    S.text('CASTING & PRODUCTION', 0, 3.4, 1.62, 0.3, 0xffffff, 'night', 0.05, fat=0.003)
    for x in (-1.9, 1.9): S.box(x, 1.95, 0.06, 0.16, 0.5, 0.1, BRZ, 'satin'); S.box(x, 2.0, 0.14, 0.11, 0.4, 0.1, 0xffffff, 'night'); S.wash(x, 2.0, 0.06, 0.3, 1.3, 1.7)
    # the string course between the storeys and a dark foot; the ground floor's sides and back in the same plaster, over the shell's own wall; windows with
    # their blinds down, the offices lit behind them (each as bright as its room is), the door for deliveries with its lamp
    for a, b in ((-HW, dr[0] - 0.15), (dr[1] + 0.15, HW)): S.box((a + b) / 2, 0, 0.02, b - a, 0.3, 0.08, 0xb3a285, 'wall')
    def blind(x, w, on, y0=0.95, y1=2.75):
        n = 9; slat = lambda px, py, pz: Own(mix(0, mix(0xf3cf98, 0xfff0d0, min(1, on)), 0.14 + 0.66 * on * (0.55 + 0.45 * (py - y0) / (y1 - y0))))
        for k in range(n): h = (y1 - y0) / n; y = y0 + h * k; S.put([(x - w / 2, y, 0.012), (x + w / 2, y, 0.012), (x + w / 2, y + h, 0.03), (x - w / 2, y + h, 0.03)], [(0, 1, 2, 3)], slat, 'baked')
        [S.box(x - w / 2 + w * q / 4, y0, 0.05, 0.06, y1 - y0, 0.06, BRZ, 'satin') for q in range(5)] + [S.box(x, y, 0.05, w, 0.05, 0.055, BRZ, 'satin') for y in (y0, (y0 + y1) / 2, y1 - 0.05)]
        S.box(x, y0 - 0.12, 0.08, w + 0.3, 0.12, 0.2, TRIM, 'wall')
    DK = -3.85
    S.push(0, 0, -D - 0.06, PI); S.face(-HW - 0.06, HW + 0.06, 0, F2, 0.0, wall, step=1.2); S.box(0, 0, 0.02, 2 * HW + 0.12, 0.3, 0.08, 0xb3a285, 'wall')
    [blind(x, 3.2, on) for x, on in ((-20.0, 0.9), (-13.6, 0.12), (-7.6, 0.7), (0.0, 1.0), (7.2, 0.3), (13.6, 0.85), (20.0, 0.1))]
    S.box(DK, 0, 0.03, 1.12, 2.24, 0.06, BRZ, 'satin'); S.box(DK, 0.02, 0.05, 0.96, 2.14, 0.06, 0x66705f, 'satin'); S.box(DK + 0.36, 1.0, 0.1, 0.13, 0.03, 0.06, 0x9aa0a4, 'satin'); S.packlamp(DK, 2.4, 0.03, 0.7); S.wash(DK, 2.4, 0.05, 0.8, 2.2, 2.3); S.pop()
    # the two ends as his drawing has them: a wide window at the street's corner, the tower of two shafts with a fluted field between them, a second window, shrubs in long boxes under
    # both. t: from the building's back (-) to the street (+)
    SW, MID = ((2.6, 6.9), (-6.9, -2.9)), (-0.95, 0.35)
    def end(s): S.push(s * (HW + 0.06), 0, -D / 2, s * PI / 2); return lambda a, b: tuple(sorted((-s * a, -s * b)))
    def shafts(y0, y1, tops):   # (tops: how high each of the two rises; None: to the storey's end)
        for (t, w), top in zip(((-1.62, 1.05), (1.02, 1.05)), tops):
            for w9, z9, dy in ((w, 0.52, 0.0), (w - 0.34, 0.68, -0.0), ): S.box(at(t, t)[0], y0, z9 / 2 - 0.1, w9, (y1 or top + dy) - y0, z9 + 0.2, 0xf0e6d0, 'wall')
            if not y1: S.box(at(t, t)[0], top, 0.2, w + 0.16, 0.16, 0.95, TRIM, 'wall'); S.box(at(t, t)[0], top + 0.16, 0.1, w - 0.3, 0.14, 0.6, 0xf0e6d0, 'wall')
    def flutes(y0, y1): S.box(at(-0.3, -0.3)[0], y0, 0.06, 1.6, y1 - y0, 0.12, TRIM, 'wall'); [S.box(at(-0.3, -0.3)[0] + (k - 3) * 0.21, y0, 0.15, 0.1, y1 - y0, 0.08, 0xf0e6d0, 'wall') for k in range(7)]
    for s in (-1, 1):
        at = end(s); S.face(-D / 2 - 0.06, D / 2 + 0.06, 0, F2, 0.0, wall, step=1.2); S.box(0, 0, 0.02, D, 0.3, 0.08, 0xb3a285, 'wall')
        for (a, b), on in zip((*SW, MID), ((1.0, 0.75, 0.9), (0.5, 1.0, 0.8))[s > 0]): x0, x1 = at(a, b); blind((x0 + x1) / 2, x1 - x0, on, *low)
        for i, (a, b) in enumerate(SW):
            x0, x1 = at(a, b + (0.6 if i == 0 else 0)); S.box((x0 + x1) / 2, 3.5, 0.42, x1 - x0 + 0.3, 0.14, 0.95, TRIM, 'wall')
            x0, x1 = at(a, b); S.box((x0 + x1) / 2, 0, 0.55, x1 - x0 + 0.2, 0.55, 1.05, [wall] * 6, 'wall'); S.box((x0 + x1) / 2, 0.5, 0.55, x1 - x0, 0.05, 0.86, 0x4a3a2a, 'satin')
            S.hedge(x0 + 0.06, x1 - 0.06, 0.5, 1.15, 0.55, 0.42, 300)
        shafts(0, F2 - 0.15, (0, 0)); flutes(3.62, F2 - 0.15); S.pop()

    # ------ the upper storey
    S.part('Roof')
    def holes(l): return [(a, b, *up) for a, b in l]
    front = L + R + [(-1.5, 1.5)]
    S.face(-HW, HW, F2 - 0.15, T2, 0.0, wall, holes(front), reveal=TRIM)
    back = [(-22.4, -17.6), (-16.0, -11.2), (-9.6, -4.8), (-3.0, 3.0), (4.8, 9.6), (11.2, 16.0), (17.6, 22.4)]
    S.push(0, 0, -D, PI); S.face(-HW, HW, F2 - 0.15, T2, 0.0, wall, holes(back), reveal=TRIM); [(S.sash(a, b, *up, -0.16, 4), S.box((a + b) / 2, up[0] - 0.12, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'), S.box((a + b) / 2, up[1] + 0.12, 0.3, b - a + 0.5, 0.12, 0.7, TRIM, 'wall')) for a, b in back]; S.pop()
    for s in (-1, 1):
        S.push(s * HW, 0, -D / 2, s * PI / 2); at = lambda a, b: tuple(sorted((-s * a, -s * b))); W9 = [at(a, b) for a, b in SW]
        S.face(-D / 2, D / 2, F2 - 0.15, T2, 0.0, wall, holes(W9), reveal=TRIM)
        for k, (a, b) in enumerate(W9): x0, x1 = at(SW[k][0], SW[k][1] + (0.6 if k == 0 else 0)); S.sash(a, b, *up, -0.16, 4); S.box((a + b) / 2, up[0] - 0.12, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'); S.box((x0 + x1) / 2, up[1] + 0.12, 0.42, x1 - x0 + 0.3, 0.14, 0.95, TRIM, 'wall')
        x0, x1 = at(*MID); blind((x0 + x1) / 2, x1 - x0, 0.9, *up); S.push(0, 0, 0.06); shafts(F2 - 0.15, 0, (T2 + 2.1, T2 + 1.7)); flutes(F2 - 0.15, up[0] - 0.1); flutes(up[1] + 0.12, T2 + 1.35); S.pop(); S.pop()
    for a, b in front[:-1]: S.sash(a, b, *up, -0.16, 4); S.box((a + b) / 2, up[0] - 0.12, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'); S.box((a + b) / 2 + CO(a, b), up[1] + 0.12, 0.42, b - a + 0.5 + 2 * abs(CO(a, b)), 0.14, 0.95, TRIM, 'wall')
    S.sash(-1.5, 1.5, *up, -0.16, 3); S.box(0, up[0] - 0.14, 0.42, 3.3, 0.14, 0.9, TRIM, 'wall'); [S.box(x, up[0], 0.82, 0.03, 0.95, 0.03, BRZ, 'satin') for x in [-1.55 + 0.155 * k for k in range(21)]]; [S.box(0, y, 0.82, 3.2, 0.05, 0.05, BRZ, 'satin') for y in (up[0] + 0.03, up[0] + 0.95)]; [S.box(s * 1.58, up[0] + 0.95, 0.42, 0.05, 0.05, 0.8, BRZ, 'satin') for s in (-1, 1)]
    for sd, L9, ry in ((0, HW, 0), (-D, HW, PI)): S.push(0, 0, sd, ry); S.box(0, F2 - 0.1, 0.05, 2 * L9 + 0.2, 0.24, 0.24, TRIM, 'wall'); S.pop()
    for s in (-1, 1): S.push(s * HW, F2 - 0.1, -D / 2, s * PI / 2); S.box(0, 0, 0.05, D, 0.24, 0.24, TRIM, 'wall'); S.pop()
    # the parapet: a fluted band under the coping all round
    for x, z, ry, l in ((0, 0, 0, 2 * HW), (0, -D, PI, 2 * HW), (HW, -D / 2, PI / 2, D), (-HW, -D / 2, -PI / 2, D)):
        S.push(x, 0, z, ry); S.face(-l / 2, l / 2, T2, T2 + 0.95, 0.03, wall, step=1.4); S.quad((l / 2, T2, -0.25), (-l / 2, T2, -0.25), (-l / 2, T2 + 0.95, -0.25), (l / 2, T2 + 0.95, -0.25), SOOT, 'wall'); S.box(0, T2 + 0.93, -0.1, l + 0.24, 0.14, 0.42, TRIM, 'wall'); S.box(0, T2 + 0.02, 0.06, l + 0.12, 0.12, 0.16, TRIM, 'wall')
        if ry == PI: [S.box(e * (l / 2 - 1.9 + 0.22 * k), T2 + 0.26, 0.05, 0.12, 0.55, 0.06, TRIM, 'wall') for e in (-1, 1) for k in range(-7, 8)]
        else:   # (ribs with a face and two sides: nobody sees their backs)
            m = round((l - 0.3) / 0.27); S.box(0, T2 + 0.2, 0.035, l + 0.06, 0.05, 0.05, TRIM, 'wall'); S.box(0, T2 + 0.84, 0.035, l + 0.06, 0.05, 0.05, TRIM, 'wall')
            for k in range(m + 1): x = -l / 2 + 0.15 + (l - 0.3) * k / m; S.put([(x - 0.065, y, z9) for y in (T2 + 0.25, T2 + 0.84) for z9 in (0.03, 0.09)] + [(x + 0.065, y, z9) for y in (T2 + 0.25, T2 + 0.84) for z9 in (0.09, 0.03)], [(0, 1, 3, 2), (1, 4, 6, 3), (4, 5, 7, 6)], TRIM, 'wall')
        S.pop()
    # piers and tower (they stand before the wall and go through both storeys: their lower half is the front's)
    for part, y0, y1 in (('Front', 0, F2 - 0.15), ('Roof', F2 - 0.15, 0)):
        S.part(part)
        for x, w, z, top in ((-2.62, 0.75, 0.42, T2 + 1.35), (2.62, 0.75, 0.42, T2 + 1.35), (-3.9, 1.1, 0.7, T2 + 2.3), (-4.95, 1.0, 0.5, T2 + 1.7), (-5.72, 0.56, 0.3, T2 + 1.2)):
            t = y1 or top; S.box(x, y0, z / 2 - 0.1, w, t - y0, z + 0.2, 0xf0e6d0, 'wall')
            if w > 0.7: [S.box(x + (k - 1) * w * 0.27, max(y0, 0.6), z + 0.02, w * 0.12, (t if y1 else top - 0.5) - max(y0, 0.6), 0.06, TRIM, 'wall') for k in range(3)]
            if part == 'Roof': S.box(x, top, z / 2 - 0.1, w + 0.14, 0.16, z + 0.34, TRIM, 'wall')
            else: S.box(x, 0, z / 2 - 0.08, w + 0.12, 0.42, z + 0.24, 0xb3a285, 'wall')
    S.part('Roof'); S.box(-4.3, T2 + 0.5, -1.0, 2.6, 1.3, 1.9, 0xf0e6d0, 'wall'); S.box(-4.3, T2 + 1.8, -1.0, 2.8, 0.14, 2.1, TRIM, 'wall')
    # ------ its rooms behind the glass, as much of them as the street sees through a window over its head: walls and ceiling with the lamps' light on them, a high shelf,
    # a film poster, a plant, the blind part way down. Nobody goes up there. on: how brightly each is lit; some are dark, somebody works late in others
    I = Hall(62); I.rest = 0.07; I.GRID = 9; y0 = F2 + 0.35; H2 = 3.25
    def grid(a, b, c0, d, nx, ny, c):   # (a wall from corner a: along b, up d)
        V = [[a[q] + (b[q] - a[q]) * i / nx + (d[q] - a[q]) * j / ny for q in range(3)] for j in range(ny + 1) for i in range(nx + 1)]
        I.put(V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], c, 'baked', True)
    def room(x0, x1, w, c, seed, on):
        """a room 5.6 m deep behind the front (w = 1) or the back wall (-1)"""
        I.push(0, y0, 0 if w > 0 else -D, 0 if w > 0 else PI); a, b = (x0, x1) if w > 0 else (-x1, -x0); m = (a + b) / 2; Z = -5.6; W2 = mix(c, WHITE, 0.3)
        grid((a, 0, -0.3), (b, 0, -0.3), 0, (a, 0, Z), 1, 1, (0x8a6a48, 0x7a5c3e)[seed % 2]); grid((a, 0, Z), (b, 0, Z), 0, (a, H2, Z), 7, 4, c); grid((a, 0, -0.3), (a, 0, Z), 0, (a, H2, -0.3), 5, 4, W2); grid((b, 0, Z), (b, 0, -0.3), 0, (b, H2, Z), 5, 4, W2); grid((a, H2, Z), (b, H2, Z), 0, (a, H2, -0.3), 7, 5, CREAM)
        for k in range(2):
            x = a + (b - a) * (0.27 + 0.46 * k); lit = on > 0.05
            I.turn([(0.26, 0), (0.2, 0.14), (0.03, 0.22)], (NAVY, 0x2f5d50, 0x6b3a2a, CREAM)[seed % 4], 'satin', x, 2.45, -2.3, 14); I.turn([(0.001, 0), (0.25, 0.005)], 0xfff0cf if lit else 0x6a6258, 'lit' if lit else 'satin', x, 2.44, -2.3, 14, close=False); I.box(x, 2.6, -2.3, 0.02, H2 - 2.6, 0.02, DARK)
            if lit: I.lamps.append((x if w > 0 else -x, y0 + 2.35, -2.3 if w > 0 else -D + 2.3, 1.5 * on, 2.6, False))
        sh = m + (0.9 if seed % 2 else -0.9); I.box(sh, 0, Z + 0.2, 2.0, 2.3, 0.34, WALNUT)   # (a tall shelf, its books by the block)
        for r in range(4):
            y = 0.12 + 0.55 * r; I.box(sh, y, Z + 0.375, 1.88, 0.46, 0.004, DARK); [I.box(sh - 0.8 + 0.27 * k, y, Z + 0.4, 0.24, 0.3 + 0.045 * ((k * 5 + r * 3 + seed) % 4), 0.04, (0x7a2f2a, 0x2f4f6a, 0xc9b28a, 0x4a6a4a, 0x8a6a3a)[(k * 2 + r + seed) % 5]) for k in range(7) if (k + r + seed) % 6]
        px = 2 * m - sh; I.box(px, 1.0, Z + 0.03, 1.02, 1.44, 0.03, DARK); I.box(px, 1.05, Z + 0.05, 0.92, 1.34, 0.01, (0x0b1b33, 0x3b1d0e, 0x4a2370)[seed % 3]); I.push(px + 0.1, 1.95, Z + 0.058, 0, PI / 2); I.turn([(0.24, 0), (0.001, 0.001)], (0x38bdf8, 0xfbbf24, 0xffd1e6)[seed % 3], 'satin', n=16, close=False); I.pop(); I.box(px, 1.12, Z + 0.057, 0.7, 0.16, 0.003, 0xf1f5f9)
        if seed % 3 == 1: I.turn([(0.17, 0.0), (0.22, 0.42)], RUST, 'satin', b - 0.6, 0, -1.1, 10); [I.put([(b - 0.6, 0.4, -1.1), (b - 0.6 + 0.16 * math.cos(q) - 0.05, 1.1, -1.1 + 0.16 * math.sin(q)), (b - 0.6 + 0.55 * math.cos(q), 1.55 + 0.1 * (k % 3), -1.1 + 0.55 * math.sin(q)), (b - 0.6 + 0.16 * math.cos(q) + 0.05, 1.1, -1.1 + 0.16 * math.sin(q) + 0.05)], [(0, 1, 2, 3), (3, 2, 1, 0)], (0x4f7a3a, 0x3f6a34)[k % 2]) for k in range(9) for q in [k * 0.7]]
        else: I.box(m + 0.2, 0.72, -2.4, 1.6, 0.05, 0.75, WALNUT); I.box(m, 0.77, -2.4, 0.5, 0.34, 0.05, DARK)
        I.pop()
    cs = (0xd9c8a6, 0xb9c4b4, 0xd8b592, 0xc7bfae)
    def blinds(a, b, k, on):   # (part way down inside the glass, slats closed: the room's light comes through)
        h = (0.0, 0.45, 0.8, 1.3)[k % 4]; n = max(1, round(h / 0.09)); h and [S.put([(a, up[1] - 0.09 * (q + 1), -0.36), (b, up[1] - 0.09 * (q + 1), -0.36), (b, up[1] - 0.09 * q, -0.34), (a, up[1] - 0.09 * q, -0.34)], [(0, 1, 2, 3)], mix(0, mix(0xffc98a, CREAM, 0.6), 0.16 + 0.5 * min(1, on)), 'satin') for q in range(n)]
    litF = (0.95, 0.25, 0.0, 0.8, 1.0, 0.0, 1.0); litB = (0.0, 0.9, 0.5, 1.0, 0.0, 0.85, 0.25)
    for i, (a, b) in enumerate(((-HW + 0.3, -17.1), (-17.1, -11.3), (-11.3, -3.4), (-3.4, 3.0), (3.0, 9.8), (9.8, 17.1), (17.1, HW - 0.3))): room(a, b, 1, cs[i % 4], i, litF[i])
    for i, (a, b) in enumerate(((-HW + 0.3, -16.6), (-16.6, -10.4), (-10.4, -3.8), (-3.8, 3.8), (3.8, 10.4), (10.4, 16.6), (16.6, HW - 0.3))): room(a, b, -1, cs[(i + 2) % 4], i + 1, litB[i])
    P = S.parts['Roof']; S.now = 'Roof'
    [blinds(a, b, k + 1, litF[(0, 1, 2, 4, 5, 6)[k]]) for k, (a, b) in enumerate(L + R)]
    for a, b in (L[0], R[-1]):   # (the corner rooms have a window round the corner too: the street's one has its blind right down, or one looked through the room at the sky)
        for q in range(round((up[1] - up[0]) / 0.09)): y = up[1] - 0.09 * q; S.put([(a, y - 0.09, -0.36), (b, y - 0.09, -0.36), (b, y, -0.34), (a, y, -0.34)], [(0, 1, 2, 3)], mix(0, mix(0xffc98a, CREAM, 0.6), 0.6), 'satin')
        S.put([(b + 0.05, up[0] - 0.02, -0.39), (a - 0.05, up[0] - 0.02, -0.39), (a - 0.05, up[1] + 0.05, -0.39), (b + 0.05, up[1] + 0.05, -0.39)], [(0, 1, 2, 3)], lambda px, py, pz: Own(mix(0, 0xf3dfb4, 0.62 + 0.14 * (py - up[0]) / 2.3)), 'baked')   # (its inside, lit by the room's lamps)
    for k, v in I.parts['Set'].items():
        if k in P: n = len(P[k][0]); P[k][0].extend(v[0]); P[k][1].extend([[n + q for q in f] for f in v[1]]); P[k][2].extend(v[2]); P[k][3].extend(v[3])
        else: P[k] = v
    S.shone = lambda p, n: I.shone(p, n) if p.y > F2 else 1.0
    # the flat roof's own things are the game's (js/laroofs.js)
    S.export('lot-casting')


# --- a stage: gable, name, lamp, pipes, stairs --------------------------------------------------------------------------------
def stage(n, wu, door, east):
    """wu: its width in units; door: the big door's middle (metres); east: on which side its stairs are (-1 left, 1 right, seen from before it)"""
    S = Front(70 + n); S.rest = 1.0; W, D, H = wu / U, 145 * 0.416 / U, 12.5; h = W / 2; EV, RG = 13.35, 18.2; wall = weather(WARMW, EV + 0.6, 1.6, 0.34); s = -1 if door > 0 else 1   # (s: the side of the small door)
    dx0, dx1, DH = door - 3.44, door + 3.44, 7.5; small = {1: (door - 6.25 - 0.8, door - 6.25 + 0.8), 0: (3.75, 5.0)}[n != 2]
    S.part('Front'); hole = [(dx0, dx1, 0, DH), (*small, 0, 2.45)]
    S.face(-h, h, 0, H, 0.03, wall, hole, 0.85, deep=0.03)
    # joints of the plaster fields, a thick surround to the door
    for y in (4.1, 8.75): [S.box((a + b) / 2, y, 0.034, b - a, 0.035, 0.05, SOOT, 'satin') for a, b in ((-h, dx0 - 0.8), (dx1 + 0.8, h))] if y < 8 else S.box(0, y, 0.034, W, 0.035, 0.05, SOOT, 'satin')
    for q, x in ((-1, dx0 - 0.36), (1, dx1 + 0.36)): S.box(x, 0, 0.24, 0.72, DH + 0.72, 0.48, weather(0xd3c8b0, 99, 1.2), 'wall')
    S.box(door, DH, 0.24, 6.88, 0.72, 0.48, 0xd3c8b0, 'wall'); S.box(door, DH + 0.72, 0.27, 8.6, 0.1, 0.6, TRIM, 'wall')
    # his name over it (from the gate they read 1, 2, 3 from the left: js/lastudio.js LA_STAGE_SAYS), a lamp over the name and its light down the wall
    S.text(f'STAGE {4 - n}', door, 9.55, 0.036, 1.45, 0x54402e, 'satin', 0.12, fat=0.012); S.packlamp(door, 12.2, 0.03, 2.2); S.wash(door, 12.1, 0.09, 6.0, 11.0, 4.3)
    # three thick pipes come along the wall, climb round the door and go on; two rise to the eaves
    for k in range(3):
        o = 0.27 * k; y = 5.3 + o; a, b, t = dx0 - 1.05 - o, dx1 + 1.05 + o, DH + 1.1 + o; z = 0.2; L = [(-h + 0.05, y, z), (a, y, z), (a, t, z), (b, t, z)]
        L += [(b, y, z), (h - 0.05, y, z)]; S.pipe(L, 0.1)
        for x in [q for q in [-h + 1.2 + 2.6 * i for i in range(14)] if (q < a - 0.4 or q > b + 0.4) and q < h - 0.5]: S.box(x, y - 0.13, 0.13, 0.09, 0.26, 0.2, SOOT, 'satin')
    px = dx1 + 2.7 if dx1 + 3.6 < h else dx0 - 2.7
    for k in range(2): S.pipe([(px + 0.32 * k, 5.84, 0.2), (px + 0.32 * k, 11.9 - 0.3 * k, 0.2), (px + 0.9, 11.9 - 0.3 * k, 0.2), (px + 0.9 + 0.001, 11.0, 0.2)] if k == 0 else [(px + 0.32, 5.84, 0.2), (px + 0.32, 11.2, 0.2)], 0.1)
    e = -h + 2.0 if s < 0 else h - 2.0   # (a filter box with its elbow on the wall, as beside his Stage 1)
    S.box(e, 2.6, 0.45, 0.95, 1.5, 0.75, 0x8d8577, 'satin', b=0.04); S.pipe([(e, 4.1, 0.45), (e, 5.0, 0.45), (e, 5.0, 0.05)], 0.24, 0x8d8577); [S.box(e, 2.8 + 0.2 * k, 0.835, 0.8, 0.05, 0.02, SOOT, 'satin') for k in range(6)]; [S.box(e + q * 0.4, 2.3, 0.35, 0.06, 0.35, 0.6, SOOT, 'satin') for q in (-1, 1)]
    S.packlamp(sum(small) / 2, 2.75, 0.03, 0.8)
    # outside stairs of steel up the side to the door of the lamp gallery: two flights and their landings
    S.push(east * h, 0, -4.4 if east < 0 else -5.6, east * PI / 2); IR = 0x55504a; w = 1.05; zz = 0.72; Lr = 7.0; q = 1 if east > 0 else -1   # (here +x runs along the wall, +z away from it)
    def flight(x0, y0, x1, y1, z):
        m = round((y1 - y0) / 0.19); [S.box(x0 + (x1 - x0) * (i + 0.5) / m, y0 + (y1 - y0) * (i + 1) / m - 0.035, z, abs(x1 - x0) / m * 1.05, 0.035, w - 0.1, IR, 'satin') for i in range(m)]
        for a in (-1, 1): S.rod((x0, y0 + 0.05, z + a * w / 2), (x1, y1 + 0.02, z + a * w / 2), 0.06, IR, 'satin', 4); S.rod((x0, y0 + 1.0, z + a * w / 2), (x1, y1 + 1.0, z + a * w / 2), 0.022, IR, 'satin', 5); [S.rod((x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5, z + a * w / 2), (x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5 + 1.0, z + a * w / 2), 0.018, IR, 'satin', 5) for i in range(6)]
    def landing(x0, x1, y, z0, z1, rail):
        S.box((x0 + x1) / 2, y - 0.08, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, IR, 'satin')
        for a, b in rail: [S.rod((a[0], y + t, a[1]), (b[0], y + t, b[1]), 0.022, IR, 'satin', 5) for t in (0.55, 1.05)]; [S.rod((a[0] + (b[0] - a[0]) * i / 2, y, a[1] + (b[1] - a[1]) * i / 2), (a[0] + (b[0] - a[0]) * i / 2, y + 1.05, a[1] + (b[1] - a[1]) * i / 2), 0.018, IR, 'satin', 5) for i in range(3)]
    A, B = -3.0, 2.4; Y1, Y2 = 3.8, 7.6; za, zb = 0.85, 1.97; flight(A, 0, B, Y1, zb); landing(B, B + 1.2, Y1, 0.05, 2.5, [((B + 1.2, 0.05), (B + 1.2, 2.5)), ((B, 2.5), (B + 1.2, 2.5))]); flight(B, Y1, A, Y2, za); landing(A - 2.0, A, Y2, 0.05, 1.4, [((A - 2.0, 0.05), (A - 2.0, 1.4)), ((A - 2.0, 1.4), (A, 1.4))])
    [S.rod((x, 0, z), (x, y, z), 0.05, IR, 'satin', 6) for x, y, z in ((B + 1.15, Y1, 2.45), (B + 1.15, Y1, 0.15), (B + 0.05, Y1, 2.45), (A - 1.95, Y2, 1.35), (A - 0.05, Y2, 1.35))]
    S.box(A - 1.0, Y2, 0.03, 1.1, 2.2, 0.08, 0x5d6a62, 'satin'); S.box(A - 1.0, Y2 + 2.2, 0.05, 1.3, 0.1, 0.14, TRIM, 'wall'); S.packlamp(A - 1.0, Y2 + 2.45, 0.02, 0.7); S.wash(A - 1.0, Y2 + 2.5, 0.03, 0.8, 2.4, 2.4); S.pop()

    S.part('Roof'); O = 0.38; ov = 0.42
    G = lambda x: EV + (RG - EV) * (1 - abs(x) / (h + ov))
    for z, r in ((0.03, 0), (-D - 0.03, PI)):   # (the gable's field over the wall, front and back)
        S.push(0, 0, z, r); m = 36; X = [-h + W * i / m for i in range(m + 1)]; rows = 4
        S.put([(x, H + (G(x) - 0.1 - H) * j / rows, 0) for j in range(rows + 1) for x in X], [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(rows) for i in range(m)], wall, 'wall'); S.pop()
    for a in (-1, 1): S.push(a * h, 0, -D / 2, a * PI / 2); S.face(-D / 2, D / 2, H, EV - 0.02, 0.21, wall, step=1.4); S.quad((-D / 2, H, 0), (D / 2, H, 0), (D / 2, H, 0.21), (-D / 2, H, 0.21), SOOT, 'wall'); S.pop()
    roofc = lambda x, y, z: mix(0x8f8a80, 0x6b6257, 0.6 * noise(x * 0.5, z * 0.4) + 0.25 * max(0, 1 - (y - EV) / 1.5))
    for a in (-1, 1):   # (two slopes of ribbed sheet, their edge boards, the gutter; the ridge with its vents)
        nz, nx = 24, 5; V = [(a * (h + ov) * (1 - i / nx), EV + (RG - EV) * i / nx + 0.12, O - (D + 2 * O) * j / nz) for i in range(nx + 1) for j in range(nz + 1)]
        F = [(i * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j) for i in range(nx) for j in range(nz)]; S.put(V, F if a > 0 else [f[::-1] for f in F], roofc, 'satin')
        S.put([(v[0], v[1] - 0.13, v[2]) for v in V], [f[::-1] for f in F] if a > 0 else F, SOOT, 'satin')
        for z in (O, -D - O): S.stack.append(S.stack[-1]); S.rod((a * (h + ov), EV, z), (0, RG, z), 0.17, TRIM, 'satin', 4); S.pop()
        S.box(a * (h + ov), EV - 0.05, -D / 2, 0.2, 0.2, D + 2 * O, 0x7d7466, 'satin'); [S.rod((a * (h + ov) * (1), EV + 0.13, O - (D + 2 * O) * j / 30), (0, RG + 0.13, O - (D + 2 * O) * j / 30), 0.028, 0x7d776c, 'satin', 4) for j in range(31)]
    S.box(0, RG + 0.05, -D / 2, 0.7, 0.16, D + 2 * O, 0x7d776c, 'satin'); [(S.turn([(0.34, 0), (0.34, 0.5), (0.55, 0.55), (0.5, 0.85), (0.1, 1.0)], 0x9b9588, 'satin', 0, RG + 0.15, z, 12)) for z in (-7, -15, -23, -31)]
    S.export(f'lot-front{n}')


# --- what stands about before the doors -------------------------------------------------------------------------------------------
def yardlamp(S, x, z, ry, h=2.6, on=True):
    """a big lamp on its rolling stand, its barn doors open"""
    S.push(x, 0, z, ry)
    for k in range(3): a = k * 2.094 + 0.5; S.rod((0, 0.5, 0), (0.62 * math.cos(a), 0.09, 0.62 * math.sin(a)), 0.025, DARK, 'satin', 6); S.turn([(0.075, 0), (0.075, 0.05)], BLACK, 'satin', 0.62 * math.cos(a), 0.03, 0.62 * math.sin(a), 8)
    S.rod((0, 0.4, 0), (0, h - 0.5, 0), 0.04, IRON, 'satin', 8); S.rod((0, h * 0.5, 0), (0, h - 0.4, 0), 0.028, 0xb7bcc0, 'satin', 8); S.push(0, h, 0, 0, 0.12); r = 0.34
    [S.box(q * (r + 0.06), -0.42, 0, 0.03, 0.62, 0.07, IRON, 'satin') for q in (-1, 1)]; S.box(0, -0.44, 0, 2 * r + 0.16, 0.04, 0.07, IRON, 'satin'); S.push(0, 0, 0, 0, PI / 2); S.turn([(r * 0.72, -0.4), (r, -0.3), (r, 0.2), (r * 1.07, 0.24)], 0x2f3a45, 'satin', n=18); S.turn([(r * 0.93, 0.245), (0.001, 0.25)], 0xffffff, 'night' if on else 'satin', n=18, close=False); [S.turn([(r * 1.02, q), (r * 1.02, q + 0.03)], 0x222a31, 'satin', n=18) for q in (-0.24, -0.12, 0.0)]
    for q in range(4): S.push(0, 0.25, 0, q * PI / 2); S.push(0, 0, r * 1.03, 0, 0.75 + 0.1 * (q % 2)); S.box(0, 0, 0, r * 1.5, 0.34, 0.01, BLACK, 'satin'); S.pop(); S.pop()
    S.pop(); S.pop(); S.pop(); S.sandbag(x + 0.1, 0.12, z + 0.1)
class Yard(Front):
    cstand, fresnel, case, horse, scaffold, coil, trestle, can = Hall.cstand, Hall.fresnel, Hall.case, Hall.horse, Hall.scaffold, Hall.coil, Hall.trestle, Hall.can
    def put(self, vs, fs, c, k='matte', smooth=False): Front.put(self, vs, fs, c, k if k == 'night' else 'satin', smooth)   # (two meshes, no more)
def yard():
    """one stage's things, to the right of its door: 3 to 12 m from the door's middle, not over 4.2 m from the wall (the painted walk begins at 4.6)"""
    S = Yard(81); S.rest = 1.0
    S.scaffold(4.9, 1.3, 0, 2, 2.2, 1.3, 0x5a5148); yardlamp(S, 3.7, 3.4, -0.35); yardlamp(S, 7.4, 3.3, 0.5, 2.3); yardlamp(S, 11.2, 3.2, -0.8, 2.1, False)
    for x, z, a, l in ((7.0, 1.3, 0.1, ((0.8, 0.55, 0.55, 0x26282d), (0.75, 0.4, 0.5, 0x3a4550), (0.6, 0.34, 0.4, 0x4b4f55))), (8.4, 1.2, -0.15, ((0.9, 0.6, 0.6, 0x32363b), (0.7, 0.4, 0.5, 0x7a4a34))), (11.4, 1.3, 0.2, ((0.8, 0.6, 0.6, 0x26282d), (0.8, 0.45, 0.55, 0x44505a), (0.5, 0.3, 0.4, 0x9c3b2e)))):
        y = 0.16; S.box(x, 0.12, z, 1.15, 0.05, 0.75, IRON, ry=a); [S.turn([(0.06, 0), (0.06, 0.05)], BLACK, 'satin', x + q * 0.45, 0.06, z + r * 0.28, 8) for q in (-1, 1) for r in (-1, 1)]
        for w, h, d, c in l: S.case(x, y, z, a, w, h, d, c); y += h + 0.004
    S.trestle(9.6, 2.9, 0.1, 1.8, 0.75); S.case(9.3, 0.75, 2.9, 0.2, 0.5, 0.24, 0.36); S.coil(10.0, 0.75, 2.95, 0.17, 4); S.coil(6.0, 0, 3.0, 0.3, 6); S.coil(9.9, 0, 1.2, 0.32, 6, 0x5a2f1c)
    [S.box(6.3 + 0.32 * k, 0, 2.3, 0.3, 0.2 * (1 + k % 2), 0.5, 0xc49a62, b=0.008) for k in range(2)]; [S.cstand(5.0 + 0.6 * k, 2.8 + 0.3 * k, 1.9 + 0.2 * k, 0.4 * k, k == 0) for k in range(2)]; S.rope([(3.7, 0.02, 3.4), (3.6, 0.02, 2.2), (3.3, 0.02, 1.0), (3.2, 0.02, 0.5)], 0.018, BLACK, 'satin', 5)
    S.export('lot-yard')
def backs():
    """POST OFFICE and BAKERY from behind, as the yard sees them: false fronts are ply on a timber frame, held up by raking shores on concrete blocks, a gallery for the lamps between them.
    The origin on the ground at the first one's middle, its back at z = 0, the yard at +z"""
    S = Yard(84); S.rest = 1.0; P1, P2, TB = 0x9c8f7a, 0x897b66, 0xb0a084; WT, MT = 7.54, 8.96; R = random.Random(5)
    for cx, w, h, name in ((0.0, 21.9, 6.6, 'POST OFFICE'), (22.75, 21.9, 7.98, 'BAKERY'), (-45.5, 21.9, 7.98, 'BANK')):
        n = 18; bw = w / n; m = math.ceil(h / 2.44)   # (sheets of 1.22 x 2.44, no two of one colour, some patched or painted over)
        for j in range(m):
            y0, y1 = 0.03 + 2.44 * j, min(h, 2.44 * (j + 1)); 
            for i in range(n):
                q = R.random(); c = mix(P1, P2, R.random()) if q > 0.12 else mix(0x8f948f, P1, 0.3) if q > 0.05 else 0x6f5a40; x = cx - w / 2 + bw * (i + 0.5); v = lambda px, py, pz, c=c: mix(c, SOOT, min(0.55, 0.5 * max(0.0, 1 - py / 1.1) + 0.2 * noise(px * 1.3, py * 0.4)))
                S.quad((x - bw / 2 + 0.006, y0, 0.03), (x + bw / 2 - 0.006, y0, 0.03), (x + bw / 2 - 0.006, y1 - 0.008, 0.03), (x - bw / 2 + 0.006, y1 - 0.008, 0.03), v, 'satin')
        S.quad((cx - w / 2, 0, 0.022), (cx + w / 2, 0, 0.022), (cx + w / 2, h, 0.022), (cx - w / 2, h, 0.022), 0x3a2f22, 'satin')
        for i in range(0, n + 1, 1): x = min(max(cx - w / 2 + bw * i, cx - w / 2 + 0.05), cx + w / 2 - 0.05); S.box(x, 0, 0.1, 0.09 if i % 3 else 0.14, h, 0.14, mix(TB, 0, 0.06 * (i % 3)))
        for y in [0.05] + [2.44 * k - 0.045 for k in range(1, m)] + [h - 0.1]: S.box(cx, y, 0.095, w, 0.09, 0.125, mix(TB, 0, 0.08))
        for k in range(4):   # (the raking shores: two members and their tie, a block of concrete on the foot, a stake plate)
            x = cx + (k - 1.5) * w / 4; O9 = 2.6; S.rod((x, h * 0.86, 0.16), (x, 0.1, O9), 0.075, TB, 'satin', 4); S.rod((x, h * 0.45, 0.16), (x, 0.1, O9 * 0.62), 0.06, TB, 'satin', 4); S.box(x, 0.0, O9 / 2 + 0.1, 0.16, 0.12, O9, mix(TB, 0, 0.12)); S.rod((x, h * 0.30, 0.16), (x, h * 0.86 * 0.36, O9 * 0.63), 0.045, TB, 'satin', 4)
            S.box(x, 0.12, O9 - 0.35, 0.85, 0.5, 0.6, 0xa9a59b, b=0.03); [S.rod((x + e * 0.2, 0.62, O9 - 0.35), (x + e * 0.2, 0.7, O9 - 0.35), 0.02, IRON, 'satin', 5) for e in (-1, 1)]
        y = h * 0.62; [S.box(cx + e * w / 8, y - 0.1, 0.6, 0.08, 0.1, 1.0, TB) for e in (-3, -1, 1, 3)]; S.box(cx, y, 0.62, w * 0.78, 0.05, 0.9, 0x94866c)   # (the gallery: joists, deck, a rail; lamps for the street stand on it by day too)
        [S.box(cx + (k - 5) * w * 0.078, y + 0.05, 1.04, 0.06, 1.05, 0.06, TB) for k in range(11)]; [S.box(cx, y + q, 1.04, w * 0.78, 0.08, 0.05, TB) for q in (0.55, 1.05)]
        for e in (-1, 1): x = cx + e * w * 0.39; [S.rod((x + e * 0.03 + o9, 0, 1.0), (x + e * 0.03 + o9, y + 1.0, 0.95), 0.03, 0xc9a032, 'satin', 6) for o9 in (-0.2, 0.2)]; [S.rod((x + e * 0.03 - 0.2, 0.3 * q, 1.0), (x + e * 0.03 + 0.2, 0.3 * q, 1.0), 0.016, 0xc9a032, 'satin', 5) for q in range(1, int(y / 0.3) + 1)]
        S.text(name, cx + bw * 1.5, 1.75, 0.032, 0.13, 0x2f3b46, 'satin', 0.002); S.packlamp(cx, h * 0.8, 0.17, 0.9)
    # the picture palace: its wings, its high middle and the foyer's box, which stands out at the back; the set's own scaffold towers hold it (set_palace.py)
    def skin(x0, x1, y0, y1, w=1.22, hs=2.44):
        """ply on studs over a wall to +z at z = 0"""
        n, m = max(1, round((x1 - x0) / w)), max(1, math.ceil((y1 - y0) / hs - 0.05)); S.quad((x0, y0, 0.004), (x1, y0, 0.004), (x1, y1, 0.004), (x0, y1, 0.004), 0x3a2f22, 'satin'); b = (x1 - x0) / n; h = (y1 - y0) / m
        for i in range(n):
            for j in range(m): q = R.random(); c = mix(P1, P2, R.random()) if q > 0.1 else 0x7d745f; X, Y = x0 + b * i, y0 + h * j; S.quad((X + 0.006, Y + 0.004, 0.012), (X + b - 0.006, Y + 0.004, 0.012), (X + b - 0.006, Y + h - 0.004, 0.012), (X + 0.006, Y + h - 0.004, 0.012), lambda px, py, pz, c=c: mix(c, SOOT, min(0.55, 0.5 * max(0.0, 1 - py / 1.1) + 0.2 * noise(px * 1.3, py * 0.4))), 'satin')
        for i in range(n + 1): S.box(min(max(x0 + b * i, x0 + 0.045), x1 - 0.045), y0, 0.05, 0.09, y1 - y0, 0.09, mix(TB, 0, 0.06 * (i % 3)))
        for y in [y0 + 0.02] + [y0 + h * j - 0.045 for j in range(1, m)] + [y1 - 0.1]: S.box((x0 + x1) / 2, y, 0.045, x1 - x0, 0.09, 0.08, mix(TB, 0, 0.08))
    CX, B0, B1 = -22.75, 0.52, 4.82   # (B0: the windows' boards reach 0.62 m back)
    S.push(CX, 0, B0); skin(-10.95, -5.32, 0, WT); skin(5.32, 10.95, 0, WT); skin(-5.32, 5.32, 3.42, MT); [S.box(e * x, y0, -0.12, 0.05, y1 - y0, 0.26, TB) for e in (-1, 1) for x, y0, y1 in ((10.95, 0, WT), (5.32, WT, MT))]; [S.box(x, y, -0.12, w9, 0.05, 0.3, TB) for x, y, w9 in ((-8.13, WT, 5.68), (8.13, WT, 5.68), (0, MT, 10.7))]; S.pop()
    S.push(CX, 0, B1); skin(-5.24, 5.24, 0, 3.38); S.pop(); S.box(CX, 3.36, (B0 + B1) / 2 + 0.03, 10.62, 0.05, B1 - B0 + 0.16, 0x7d745f)
    for e in (-1, 1): S.push(CX + e * 5.24, 0, (B0 + B1) / 2, e * PI / 2); skin(-(B1 - B0) / 2, (B1 - B0) / 2, 0, 3.38); S.pop()
    for x, c in ((-7.9, 0x9a978f), (6.2, 0x7a8a7c), (17.3, 0xb08a5a), (28.6, 0x9c7a5a)):   # (spare flats and sheets leaning between the shores)
        for q in range(3): S.push(x + 0.12 * q, 0, 0.72 + 0.1 * q, 0, -0.16); S.box(0, 0, 0, 1.9 - 0.2 * q, 2.4 - 0.3 * q, 0.04, mix(c, WHITE, 0.12 * q)); S.pop()
    S.case(2.6, 0, 1.7, 0.2, 0.9, 0.6, 0.6, 0x32363b); S.case(2.6, 0.6, 1.7, 0.1, 0.7, 0.4, 0.5, 0x7a4a34); S.coil(13.2, 0, 1.8, 0.32, 6, 0x5a2f1c); S.trestle(9.6, 1.9, 0.05, 1.8, 0.75); S.can(9.2, 0.75, 1.9, 0x9c3b2e); S.can(9.5, 0.75, 1.8, 0x2f6d70)
    S.export('lot-backs')
def truck():
    """a box truck, 7.6 x 2.4 x 3.45 m, its nose to +z, the origin under its middle"""
    S = Yard(82); S.rest = 1.0; C, B, G9 = 0xcfc8ba, 0xd8d2c4, 0x2a343c; w = 1.2
    S.box(0, 0.62, -0.3, 0.9, 0.2, 6.6, DARK, b=0.0); S.box(0, 1.02, -1.15, 2 * w, 2.42, 5.1, B, b=0.05); [S.box(q * (w + 0.008), 1.0, -1.15, 0.03, 0.12, 5.1, 0x9a948a) for q in (-1, 1)]; [S.box(q * (w + 0.006), 1.1, -3.4 + 0.5 * k, 0.02, 2.25, 0.03, mix(B, 0, 0.12)) for q in (-1, 1) for k in range(10)]
    S.box(0, 1.15, -3.715, 2.1, 2.1, 0.03, mix(B, 0, 0.1)); [S.box(0, 1.2 + 0.26 * k, -3.735, 2.06, 0.02, 0.02, 0x8b857a) for k in range(8)]; S.box(0, 0.5, -3.7, 2.3, 0.14, 0.12, IRON); S.box(w + 0.02, 1.35, -0.2, 0.03, 1.75, 0.85, mix(B, 0, 0.08)); S.box(0, 3.4, -1.15, 2.3, 0.03, 5.0, 0xb9b3a6)
    # the cab: its side as one outline, windows laid on it
    P = [(1.45, 0.55), (3.62, 0.55), (3.72, 0.75), (3.72, 1.42), (3.5, 1.62), (3.02, 2.5), (2.8, 2.62), (1.45, 2.62)]; c = 1.08
    for q in (-1, 1): S.put([(q * c, y, z) for z, y in P], [list(range(8))[::-1 if q > 0 else 1]], C)
    n = len(P); S.put([(-c, y, z) for z, y in P] + [(c, y, z) for z, y in P], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], C)
    S.quad((-0.95, 1.72, 3.47), (0.95, 1.72, 3.47), (0.9, 2.45, 3.07), (-0.9, 2.45, 3.07), G9) ; S.put([(-0.95, 1.71, 3.475), (0.95, 1.71, 3.475), (0.9, 2.44, 3.075), (-0.9, 2.44, 3.075)], [(0, 1, 2, 3)], G9)
    for q in (-1, 1):
        x = q * (c + 0.006); V = [(x, 1.62, 1.95), (x, 1.62, 3.28), (x, 2.42, 2.86), (x, 2.42, 1.95)]; S.put(V, [(0, 1, 2, 3) if q < 0 else (3, 2, 1, 0)], G9); S.box(q * (c + 0.004), 0.75, 1.9, 0.012, 1.7, 0.02, 0x8b857a); S.box(q * (c + 0.004), 0.75, 3.0, 0.012, 0.85, 0.02, 0x8b857a); S.box(q * (c + 0.02), 1.42, 2.1, 0.03, 0.04, 0.16, DARK); S.box(q * 1.3, 1.65, 3.25, 0.16, 0.36, 0.05, DARK); S.rod((q * c, 1.75, 3.2), (q * 1.26, 1.85, 3.25), 0.015, DARK)
        S.box(q * 0.82, 0.92, 3.725, 0.34, 0.2, 0.03, 0xe8e4d8); S.box(q * 0.55, 0.92, 3.725, 0.16, 0.2, 0.03, 0xd88a2a); S.box(q * 1.0, 0.75, -3.75, 0.2, 0.14, 0.03, 0x9c2a22)
    S.box(0, 0.9, 3.725, 0.72, 0.36, 0.03, DARK); [S.box(0, 0.95 + 0.08 * k, 3.745, 0.7, 0.025, 0.02, 0x9aa0a4) for k in range(4)]; S.box(0, 0.5, 3.74, 2.2, 0.22, 0.16, IRON, b=0.03); S.box(0, 1.5, 3.62, 1.7, 0.02, 0.1, mix(C, 0, 0.15), rx=0.8)
    for z, tw in ((2.7, 0.25), (-2.0, 0.5)):
        for q in (-1, 1): S.push(q * (1.08 - tw / 2 + 0.02), 0.46, z, 0, 0, PI / 2); S.turn([(0.28, -tw / 2), (0.43, -tw / 2), (0.46, -tw / 2 + 0.04), (0.46, tw / 2 - 0.04), (0.43, tw / 2), (0.28, tw / 2)], BLACK, 'satin', n=22); S.turn([(0.26, -tw / 2 - 0.004), (0.26, tw / 2 + 0.004)], 0xb4b0a6, 'satin', n=16); S.turn([(0.1, -tw / 2 - 0.03), (0.1, tw / 2 + 0.03)], IRON, 'satin', n=10); S.pop()
        for q in (-1, 1): S.box(q * 1.0, 0.97, z, 0.3, 0.05, 1.15, DARK)
    S.export('lot-truck')


def gear():
    """what stands in the yard behind the gate, off his ways: a camera crane with its counterweights, two lamps on their stands, a cart of cases, folding chairs, cable.
    8 x 8 m round the origin"""
    S = Yard(83); S.rest = 1.0; IR, CR = 0x343a40, 0x8f959a
    # the crane: a low truck on four wheels with its jacks, the post, the arm of box section up to the camera, the weights behind
    S.push(0.4, 0, -1.2, 0.55); S.box(0, 0.38, 0, 1.3, 0.16, 2.3, IR, b=0.03); [S.push(a * 0.72, 0.3, b * 0.82, 0, 0, PI / 2) or S.turn([(0.16, -0.09), (0.28, -0.09), (0.3, -0.05), (0.3, 0.05), (0.28, 0.09), (0.16, 0.09)], BLACK, 'satin', n=18) or S.turn([(0.15, -0.1), (0.15, 0.1)], CR, 'satin', n=12) or S.pop() for a in (-1, 1) for b in (-1, 1)]
    [S.box(a * 0.86, 0.36, b * 0.3, 0.5, 0.08, 0.1, CR) or S.rod((a * 1.08, 0.06, b * 0.3), (a * 1.08, 0.5, b * 0.3), 0.03, CR, 'satin', 7) or S.turn([(0.12, 0), (0.12, 0.05)], BLACK, 'satin', a * 1.08, 0, b * 0.3, 12) for a in (-1, 1) for b in (-1, 1)]
    S.turn([(0.26, 0.54), (0.22, 0.6), (0.16, 0.66), (0.14, 1.75), (0.24, 1.8), (0.24, 1.92)], CR, 'satin', n=18); [S.box(q * 0.2, 1.9, 0, 0.05, 0.42, 0.36, IR, b=0.01) for q in (-1, 1)]
    S.push(0, 2.16, 0, 0, -0.42)   # (the arm: +z to the camera, up)
    S.box(0, -0.13, 1.35, 0.24, 0.26, 4.7, 0x55606a, b=0.02); S.box(0, -0.09, 4.9, 0.17, 0.18, 2.6, 0x66717a, b=0.015); [S.box(q * 0.123, -0.02, 0.2 + 0.62 * k, 0.012, 0.04, 0.34, IR) for q in (-1, 1) for k in range(6)]
    [S.box(0, -0.42 + 0.0 * k, -1.35 - 0.1 * k, 0.62, 0.58, 0.085, (0x3b4046, 0x4a5057)[k % 2], b=0.01) for k in range(6)]; [S.rod((q * 0.12, 0.42, 0.0), (q * 0.06, 0.1, 6.0), 0.012, CR, 'satin', 5) for q in (-1, 1)]; S.rod((0, 0.1, 0.0), (0, 0.44, 0.0), 0.035, CR, 'satin', 6); S.rod((-0.14, 0.42, 0), (0.14, 0.42, 0), 0.02, CR, 'satin', 5)
    S.push(0, -0.1, 6.2, 0, 0.42); S.rod((0, 0.1, 0), (0, -0.34, 0), 0.05, CR, 'satin', 10); S.box(0, -0.42, 0.0, 0.34, 0.08, 0.34, IR, b=0.01); S.box(0, -0.72, 0.02, 0.2, 0.26, 0.42, 0x23262a, b=0.02); S.push(0, -0.6, 0.23, 0, PI / 2); S.turn([(0.07, 0), (0.075, 0.16), (0.085, 0.18)], BLACK, 'satin', n=14); S.pop(); S.box(0, -0.7, 0.45, 0.26, 0.2, 0.07, BLACK, b=0.006); S.turn([(0.12, 0), (0.12, 0.05)], 0x3a3f45, 'satin', 0.0, -0.44, -0.12, 14); S.pop()
    S.pop(); S.sandbag(-0.35, 0.55, -0.6, 0.3); S.sandbag(0.3, 0.55, -0.7, 0.1); S.pop()
    yardlamp(S, -2.6, 1.6, 0.4, 2.7); yardlamp(S, 2.9, 2.4, -0.5, 2.3)
    for x, z, a, l in ((-2.9, -1.6, 0.25, ((0.8, 0.55, 0.55, 0x26282d), (0.75, 0.4, 0.5, 0x3a4550), (0.6, 0.34, 0.4, 0x4b4f55))), (-1.7, -2.3, -0.1, ((0.9, 0.6, 0.6, 0x32363b), (0.7, 0.4, 0.5, 0x7a4a34)))):
        y = 0.16; S.box(x, 0.12, z, 1.15, 0.05, 0.75, IRON, ry=a); [S.turn([(0.06, 0), (0.06, 0.05)], BLACK, 'satin', x + q * 0.45, 0.06, z + r * 0.28, 8) for q in (-1, 1) for r in (-1, 1)]
        for w, h, d, c in l: S.case(x, y, z, a, w, h, d, c); y += h + 0.004
    for x, z, a in ((2.4, -1.4, -1.2), (2.7, -2.3, -0.9)):   # (folding chairs of canvas and beech)
        S.push(x, 0, z, a); [S.rod((q * 0.27, 0.02, r * 0.22), (q * 0.27, 0.46, -r * 0.22), 0.016, PINE, 'satin', 6) for q in (-1, 1) for r in (-1, 1)]; [S.box(q * 0.27, 0.62, 0, 0.05, 0.03, 0.46, PINE) or S.box(q * 0.27, 0.45, -0.2, 0.03, 0.46, 0.03, PINE) or S.box(q * 0.27, 0.45, 0.19, 0.03, 0.18, 0.03, PINE) for q in (-1, 1)]; S.box(0, 0.45, 0, 0.54, 0.015, 0.42, 0x23303c); S.box(0, 0.7, -0.2, 0.54, 0.18, 0.012, 0x23303c); S.pop()
    S.coil(-1.4, 0, 0.6, 0.32, 6); S.coil(1.9, 0, 3.0, 0.3, 5, 0x5a2f1c); S.rope([(-2.6, 0.02, 1.6), (-1.9, 0.02, 1.2), (-1.4, 0.02, 0.9)], 0.018, BLACK, 'satin', 5); S.rope([(2.9, 0.02, 2.4), (2.4, 0.02, 2.9), (1.9, 0.02, 3.0)], 0.018, BLACK, 'satin', 5)
    S.export('lot-gear')


ALL = {'casting': casting, 'stage1': lambda: stage(1, 130 * 0.416, 1.25, -1), 'stage2': lambda: stage(2, 127 * 0.416, -1.875, -1), 'stage3': lambda: stage(3, 125 * 0.416, 1.25, 1), 'yard': yard, 'truck': truck, 'gear': gear, 'backs': backs}
if __name__ == '__main__':
    for n in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ALL: ALL[n]()
