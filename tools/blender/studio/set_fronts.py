"""The outsides of the studio's lot after his drawing (docs/design/la/la-station-studio-concept.jpg, lower half): the casting offices in two storeys, the three stages
with their gables, the yard's trucks, lamps, towers and cases. Metres, y up, the origin on the ground in the middle of a building's front, the building at -z.
Front: stands always; Roof: goes with the building's roof when one looks in from above. Surfaces: wall = the game's plaster over the painted colour, satin = everything painted or of
steel, window = glass lit from behind after dark, night = lamps, wash = their light on the wall (black = none), baked = the upper floor's rooms.
blender -b -P set_fronts.py -- [casting stage1 stage2 stage3 yard truck]"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_street import Street
from lot_lib import *
U = 1.6; WARMW, TRIM, SOOT, BRZ = 0xeadfc6, 0xd9c8a6, 0x8f7c62, 0x33302c


def noise(a, b): return 0.5 + 0.25 * math.sin(a * 1.7 + 1.3 * math.sin(b * 0.6)) + 0.25 * math.sin(a * 4.1 + b * 0.9 + 2)
def weather(base, top, foot=1.4, streak=0.3):
    """old plaster: darker at its foot and under the eaves, streaks running down from there"""
    def c(x, y, z):
        u = x + z * 1.37; s = max(0.0, noise(u * 1.9, y * 0.12) - 0.45) * streak * max(0.0, 1 - (top - y) / 7.0) * 2 if y < top else 0
        q = 0.34 * max(0.0, 1 - y / foot) * (0.6 + 0.6 * noise(u * 0.8, 1)) + 0.10 * noise(u * 0.35, y * 0.5) + s
        return mix(base, SOOT, min(0.6, q))
    return c


class Front(Street):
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
        n, m = 10, 8; V = [(x + (w0 + (w1 - w0) * j / m) * (i / n - 0.5), y - h * j / m, z) for j in range(m + 1) for i in range(n + 1)]
        def col(px, py, pz): t = (y - py) / h; w = w0 + (w1 - w0) * t; s = abs(px - x) / (w / 2 + 1e-6); return mix(0, c, max(0.0, 1 - s * s) * max(0.0, 1 - t) ** 1.3 * min(1.0, 0.35 + t * 5))
        self.put(V, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)], col, 'wash', True)
    def packlamp(self, x, y, z, s=1.0): self.box(x, y + 0.1 * s, z + 0.12 * s, 0.62 * s, 0.13 * s, 0.34 * s, BRZ, 'satin', rx=0.25); self.box(x, y + 0.03 * s, z + 0.16 * s, 0.5 * s, 0.06 * s, 0.24 * s, 0xffffff, 'night', rx=0.25); self.box(x, y + 0.02, z + 0.02, 0.2 * s, 0.24 * s, 0.05, BRZ, 'satin')
    def pipe(self, pts, r=0.09, c=0x9a8d78):
        """thick pipes with their bends and clips"""
        for p, q in zip(pts, pts[1:]): self.rod(p, q, r, c, 'satin', 10)
        for p in pts[1:-1]: self.push(*p); self.turn([(0.001, -r * 1.25), (r * 0.9, -r * 0.9), (r * 1.25, 0), (r * 0.9, r * 0.9), (0.001, r * 1.25)], c, 'satin', n=10, close=False); self.pop()


# --- the casting and production offices -------------------------------------------------------------------------------------
def casting():
    S = Front(61); S.rest = 1.0; HW, D, F2, T2 = 24.05, 15.0, 5.4, 9.5; wall = weather(0xf0e6d0, T2, 0.9, 0.2)
    L, R = [(-22.2, -17.8), (-16.4, -12.0), (-10.6, -6.2)], [(3.6, 8.2), (11.5, 16.1), (18.1, 22.7)]; low, up = (0.85, 3.35), (6.25, 8.55); dr = (-0.94, 0.94)
    S.part('Front')
    S.face(-HW, HW, 0, F2, 0.0, wall, [(a, b, *low) for a, b in L + R] + [(*dr, 0, 2.95)], reveal=TRIM)
    S.push(0, 0, -0.3, PI); S.face(-HW + 0.3, HW - 0.3, 0.13, 5.0, 0.0, 0xf2ecdf, [(-b, -a, *low) for a, b in L + R] + [(dr[0], dr[1], 0.13, 2.95)], 6, deep=0.0); S.pop()   # (its inside)
    for a, b in L + R:
        S.sash(a, b, *low, -0.16, 4); S.box((a + b) / 2, 0.73, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'); S.box((a + b) / 2, 3.5, 0.42, b - a + 0.5, 0.14, 0.95, TRIM, 'wall')   # (sill, eyebrow)
        # planting under every window: a box of the same plaster, low green in it
        S.box((a + b) / 2, 0, 0.32, b - a - 0.2, 0.5, 0.6, [wall] * 6, 'wall'); S.box((a + b) / 2, 0.44, 0.32, b - a - 0.36, 0.05, 0.44, 0x4a3a2a, 'satin')
        n = int((b - a) / 0.34)
        for k in range(n): S.leaves(a + 0.3 + (b - a - 0.6) * k / (n - 1), 0.68 + 0.06 * (k % 3), 0.32, 0.27, 0.24 + 0.05 * (k % 2), 0.25, 17, (0x4f7a3a, 0x6a944a, 0x3f6a34), 0.12, **({'flowers': (0xd9674a, 0xf3c63a)} if k % 4 == 1 else {}))
    # the entrance: two piers the whole height, the door under its canopy, a light over it; left of it the stepped tower
    S.box(0, 2.13, -0.16, 1.88, 0.07, 0.08, BRZ, 'satin'); S.quad((dr[0], 2.2, -0.18), (dr[1], 2.2, -0.18), (dr[1], 2.95, -0.18), (dr[0], 2.95, -0.18), 0xffffff, 'window'); [S.box(q, 2.2, -0.16, 0.05, 0.75, 0.06, BRZ, 'satin') for q in (-0.92, -0.31, 0.31, 0.92)]
    for s in (-1, 1): S.box(s * 1.02, 0, -0.05, 0.14, 2.95, 0.32, BRZ, 'satin')
    S.box(0, 3.06, 0.95, 4.6, 0.2, 1.9, TRIM, 'wall'); S.box(0, 3.26, 0.9, 4.2, 0.1, 1.7, 0xf0e6d0, 'wall'); S.box(0, 3.045, 0.95, 1.7, 0.02, 0.5, 0xffffff, 'night'); S.box(0, 3.1, 1.905, 4.62, 0.05, 0.02, BRZ, 'satin')
    S.text('CASTING & PRODUCTION', 0, 3.4, 1.62, 0.3, 0xffffff, 'night', 0.05, fat=0.003)
    for x in (-1.9, 1.9): S.box(x, 1.95, 0.06, 0.16, 0.5, 0.1, BRZ, 'satin'); S.box(x, 2.0, 0.14, 0.11, 0.4, 0.1, 0xffffff, 'night'); S.wash(x, 2.0, 0.035, 0.3, 1.3, 1.7)
    # the string course between the storeys and a dark foot; the back of the ground floor: windows with their blinds down, the offices lit behind them
    for a, b in ((-HW, dr[0] - 0.15), (dr[1] + 0.15, HW)): S.box((a + b) / 2, 0, 0.02, b - a, 0.3, 0.08, 0xb3a285, 'wall')
    def blind(x, w, y0=0.95, y1=2.75):
        S.box(x, y0, 0.0, w, y1 - y0, 0.05, 0xffffff, 'window'); S.pane(x - w / 2, x + w / 2, y0, y1, 0.05, BRZ, (4, 2), 0.06, 'satin'); [S.box(x, y0 + 0.03 + 0.15 * k, 0.03, w - 0.1, 0.014, 0.01, 0xb09a72, 'satin') for k in range(int((y1 - y0) / 0.15))]
        S.box(x, y0 - 0.12, 0.06, w + 0.3, 0.12, 0.2, TRIM, 'wall')
    S.push(0, 0, -D, PI); [blind(x, 3.2) for x in (-20.0, -13.6, -7.2, 0.0, 7.2, 13.6, 20.0) if abs(x + 24.05 * 0.16) > 2.4]; S.pop()
    for s in (-1, 1): S.push(s * HW, 0, -D / 2, s * PI / 2); [blind(x, 4.4) for x in (-4.2, 4.2)]; S.pop()

    # ------ the upper storey
    S.part('Roof')
    def holes(l): return [(a, b, *up) for a, b in l]
    front = L + R + [(-1.5, 1.5)]
    S.face(-HW, HW, F2 - 0.15, T2, 0.0, wall, holes(front), reveal=TRIM)
    back = [(-22.4, -17.6), (-16.0, -11.2), (-9.6, -4.8), (-3.0, 3.0), (4.8, 9.6), (11.2, 16.0), (17.6, 22.4)]
    S.push(0, 0, -D, PI); S.face(-HW, HW, F2 - 0.15, T2, 0.0, wall, holes(back), reveal=TRIM); [(S.sash(a, b, *up, -0.16, 4), S.box((a + b) / 2, up[0] - 0.12, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'), S.box((a + b) / 2, up[1] + 0.12, 0.3, b - a + 0.5, 0.12, 0.7, TRIM, 'wall')) for a, b in back]; S.pop()
    side = [(-6.4, -2.0), (2.0, 6.4)]
    for s in (-1, 1): S.push(s * HW, 0, -D / 2, s * PI / 2); S.face(-D / 2, D / 2, F2 - 0.15, T2, 0.0, wall, holes(side), reveal=TRIM); [(S.sash(a, b, *up, -0.16, 4), S.box((a + b) / 2, up[0] - 0.12, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'), S.box((a + b) / 2, up[1] + 0.12, 0.3, b - a + 0.5, 0.12, 0.7, TRIM, 'wall')) for a, b in side]; S.pop()
    for a, b in front[:-1]: S.sash(a, b, *up, -0.16, 4); S.box((a + b) / 2, up[0] - 0.12, 0.06, b - a + 0.3, 0.12, 0.3, TRIM, 'wall'); S.box((a + b) / 2, up[1] + 0.12, 0.42, b - a + 0.5, 0.14, 0.95, TRIM, 'wall')
    S.sash(-1.5, 1.5, *up, -0.16, 3); S.box(0, up[0] - 0.14, 0.42, 3.3, 0.14, 0.9, TRIM, 'wall'); [S.box(x, up[0], 0.82, 0.03, 0.95, 0.03, BRZ, 'satin') for x in [-1.55 + 0.155 * k for k in range(21)]]; [S.box(0, y, 0.82, 3.2, 0.05, 0.05, BRZ, 'satin') for y in (up[0] + 0.03, up[0] + 0.95)]; [S.box(s * 1.58, up[0] + 0.95, 0.42, 0.05, 0.05, 0.8, BRZ, 'satin') for s in (-1, 1)]
    for sd, L9, ry in ((0, HW, 0), (-D, HW, PI)): S.push(0, 0, sd, ry); S.box(0, F2 - 0.1, 0.05, 2 * L9 + 0.2, 0.24, 0.24, TRIM, 'wall'); S.pop()
    for s in (-1, 1): S.push(s * HW, F2 - 0.1, -D / 2, s * PI / 2); S.box(0, 0, 0.05, D, 0.24, 0.24, TRIM, 'wall'); S.pop()
    # the parapet: a fluted band under the coping all round
    for x, z, ry, l in ((0, 0, 0, 2 * HW), (0, -D, PI, 2 * HW), (HW, -D / 2, PI / 2, D), (-HW, -D / 2, -PI / 2, D)):
        S.push(x, 0, z, ry); S.face(-l / 2, l / 2, T2, T2 + 0.95, 0.03, wall, step=1.4); S.quad((l / 2, T2, -0.25), (-l / 2, T2, -0.25), (-l / 2, T2 + 0.95, -0.25), (l / 2, T2 + 0.95, -0.25), SOOT, 'wall'); S.box(0, T2 + 0.93, -0.1, l + 0.24, 0.14, 0.42, TRIM, 'wall'); S.box(0, T2 + 0.02, 0.06, l + 0.12, 0.12, 0.16, TRIM, 'wall')
        for g0, g1 in ((-l / 2 + 0.3, -l / 2 + 3.6), (l / 2 - 3.6, l / 2 - 0.3)): [S.box(g0 + (g1 - g0) * k / 15, T2 + 0.26, 0.05, 0.12, 0.55, 0.06, TRIM, 'wall') for k in range(16)]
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
    # ------ its rooms behind the glass: a corridor in the middle, offices to both sides, ceiling lamps, desks, shelves, blinds half down; nobody goes up there
    I = Hall(62); I.rest = 0.22; y0 = F2 + 0.35; H2 = 3.25
    def rows(q, y, w, d, h, k): [q.box(-w / 2 + 0.06 + (i + 0.5) * (w - 0.12) / 7, y, 0.0, (w - 0.2) / 7 * (0.96 if (i + k) % 3 else 0.6), h * (0.62 + 0.09 * ((i * 5 + k) % 4)), d * 0.7, (0x7a2f2a, 0x2f4f6a, 0xc9b28a, 0x4a6a4a, 0x8a6a3a)[(i * 2 + k) % 5]) for i in range(7)]   # (books by the block: seen from the street)
    def room(x0, x1, w, c, seed):
        """a room 5.6 m deep behind the front (w = 1) or the back wall (-1)"""
        I.push(0, y0, 0 if w > 0 else -D, 0 if w > 0 else PI); a, b = (x0, x1) if w > 0 else (-x1, -x0); m = (a + b) / 2; Z = -5.6
        I.floor(a, b, Z, -0.3, (0x8a6a48, 0x7a5c3e)[seed % 2], 1.3, 0); I.quad((a, 0, Z), (b, 0, Z), (b, H2, Z), (a, H2, Z), c); I.quad((a, 0, -0.3), (a, 0, Z), (a, H2, Z), (a, H2, -0.3), mix(c, WHITE, 0.3)); I.quad((b, 0, Z), (b, 0, -0.3), (b, H2, -0.3), (b, H2, Z), mix(c, WHITE, 0.3)); I.quad((a, H2, Z), (b, H2, Z), (b, H2, -0.3), (a, H2, -0.3), CREAM)
        for k in range(2): x = a + (b - a) * (0.27 + 0.46 * k); I.turn([(0.2, 0), (0.17, 0.12), (0.03, 0.2)], CREAM, 'satin', x, 2.45, -2.6, 12); I.turn([(0.001, 0), (0.19, 0.005)], 0xfff0cf, 'lit', x, 2.44, -2.6, 12, close=False); I.rod((x, 2.6, -2.6), (x, H2, -2.6), 0.012, DARK, 'satin', 5); p = Vector((x, 2.35 + y0, -2.6 if w > 0 else -D + 2.6)); I.lamps.append((x if w > 0 else -x, p.y, p.z, 0.85, 3.2, True))
        q = (NAVY, TEAL, RUST, MUST)[seed % 4]; I.shelf(m + 1.0, Z + 0.25, 0, 2.0, 2.2, 0.32, 5, WALNUT, rows); I.desk(m - 0.9, -2.5, 0); I.swivel(m - 0.9, -3.4, 0, q); I.lamp(m - 1.4, 0.74, -2.5, q); I.papers(m - 0.7, 0.74, -2.4, 3); I.cabinet(a + 0.4, Z + 0.4, 0)
        (I.onesheet(m - 1.2, Z + 0.03, 0, 'STARLIGHT', 'RUN', 0x0b1b33, 0x38bdf8, 0xf1f5f9) if seed % 3 == 0 else I.onesheet(m - 1.2, Z + 0.03, 0, 'DUST AND', 'DAYLIGHT', 0x3b1d0e, 0xfbbf24, 0xffedc0)); I.pop()
    cs = (0xd9c8a6, 0xb9c4b4, 0xd8b592, 0xc7bfae)
    for i, (a, b) in enumerate(((-HW + 0.3, -17.1), (-17.1, -11.3), (-11.3, -3.4), (-3.4, 3.0), (3.0, 9.8), (9.8, 17.1), (17.1, HW - 0.3))): room(a, b, 1, cs[i % 4], i)
    for i, (a, b) in enumerate(((-HW + 0.3, -16.6), (-16.6, -10.4), (-10.4, -3.8), (-3.8, 3.8), (3.8, 10.4), (10.4, 16.6), (16.6, HW - 0.3))): room(a, b, -1, cs[(i + 2) % 4], i + 1)
    P = S.parts['Roof']; [P.__setitem__(k, v) for k, v in I.parts['Set'].items()]; S.shone = I.shone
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
    for q, x in ((-1, dx0 - 0.36), (1, dx1 + 0.36)): S.box(x, 0, 0.24, 0.72, DH + 0.72, 0.48, weather(0xd6c5a2, 99, 1.2), 'wall')
    S.box(door, DH, 0.24, 6.88, 0.72, 0.48, 0xd6c5a2, 'wall'); S.box(door, DH + 0.72, 0.27, 8.6, 0.1, 0.6, TRIM, 'wall')
    # his name over it, a lamp over the name and its light down the wall
    S.text(f'STAGE {n}', door, 9.55, 0.036, 1.45, 0x54402e, 'satin', 0.12, fat=0.012); S.packlamp(door, 12.15, 0.03, 1.5); S.wash(door, 12.1, 0.05, 6.0, 11.0, 4.3)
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


ALL = {'casting': casting, 'stage1': lambda: stage(1, 130 * 0.416, 1.25, -1), 'stage2': lambda: stage(2, 127 * 0.416, -1.875, -1), 'stage3': lambda: stage(3, 125 * 0.416, 1.25, 1), 'yard': yard, 'truck': truck}
if __name__ == '__main__':
    for n in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ALL: ALL[n]()
