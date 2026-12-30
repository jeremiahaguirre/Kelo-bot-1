"""The halls and shops of the studio's lot (set_lot.py): everything in them has the light of its lamps painted on, with the shadows the things throw
(rays from every corner to the lamps), so that a whole building is two or three meshes that ask nothing of a lamp in the game. Metres, y up, the origin on the
floor in the middle of the front, the room at -z."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from set_lib import lin, Own
from set_rooms import Room, mix, PI, WHITE, CREAM, DARK, STEEL, BRASS, OAK, WALNUT, NAVY, TEAL, MUST, RUST, GREEN, GREY, PAPER, WARM
PINE, PLY, BLACK, YEL, RED, IRON, KRAFT = 0xb98f5c, 0xc9a56f, 0x16171a, 0xe0b52c, 0xb3271e, 0x6d747b, 0xb08a5a
OWN = {'glow', 'lit', 'pane', 'mirror', 'floor'}   # (what keeps its own surface)


class Hall(Room):
    tree = None
    GRID = 1.3   # (a face longer than this is cut, or no shadow could be painted on it)

    flip = False   # (set while a wall is lined whose fields would look outward)

    def put(self, vs, fs, c, k='matte', smooth=False):
        if k in ('lit', 'glow'): c = [(lambda x, y, z, q=q: Own(q(x, y, z))) if callable(q) else Own(lin(q)) for q in (c if isinstance(c, list) and not isinstance(c[0], float) else [c] * len(fs))]; k = 'baked'   # (what glows by itself: in the painted mesh too, one drawing fewer)
        Room.put(self, vs, [list(f)[::-1] for f in fs] if self.flip else fs, c, k if k in OWN else 'baked', smooth)

    def turn(self, prof, c, k='satin', x=0, y=0, z=0, n=16, close=True): Room.turn(self, prof, c, k if k in OWN else 'baked', x, y, z, n, close)   # (baked: fewer sides)

    def box(self, x, y, z, w, h, d, c, k='matte', ry=0, rx=0, rz=0, b=0.0):
        if b or max(w, h, d) <= self.GRID or k in OWN: return Room.box(self, x, y, z, w, h, d, c, k, ry, rx, rz, b)
        self.push(x, y + h / 2, z, ry, rx, rz); cs = c if isinstance(c, list) and not isinstance(c[0], float) else [c] * 6
        for (u, v, n, s, q) in ((0, 1, 2, -1, 0), (0, 1, 2, 1, 1), (0, 2, 1, -1, 2), (0, 2, 1, 1, 3), (2, 1, 0, -1, 4), (2, 1, 0, 1, 5)):
            L = (w, h, d); nu, nv = max(1, math.ceil(L[u] / self.GRID)), max(1, math.ceil(L[v] / self.GRID)); V = []
            for j in range(nv + 1):
                for i in range(nu + 1): p = [0, 0, 0]; p[u] = L[u] * (i / nu - 0.5); p[v] = L[v] * (j / nv - 0.5); p[n] = s * L[n] / 2; V.append(tuple(p))
            F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
            a, e, o = (Vector(V[F[0][m]]) for m in (0, 1, 2)); out = Vector([0, 0, 0]); out[n] = s
            if (e - a).cross(o - a).dot(out) < 0: F = [f[::-1] for f in F]
            self.put(V, F, cs[q], k)
        self.pop()

    def shone(self, p, n):
        """as in set_lib, but what stands between a corner and a lamp keeps its light off"""
        if self.tree is None:
            V, F = [], []
            for cl in self.parts.values():
                for k, (v, f, _, _) in cl.items():
                    if k == 'baked': m = len(V); V += v; F += [[m + i for i in q] for q in f]
            self.tree = BVHTree.FromPolygons(V, F)
        t = self.rest * (1 + 0.3 * n.y); o = p + n * 0.05
        for x, y, z, k, far, down in self.lamps:
            d = Vector((x, y, z)) - o; L = max(d.length, 0.3); c = max(0.0, (d @ n) / L * 0.8 + 0.2)
            if down: c *= max(0.0, d.y / L) ** 0.6
            q = k * c / (1 + (L / far) ** 2)
            if q < 0.012: continue
            hit = self.tree.ray_cast(o, d / L, L - 0.35)
            t += q * (0.12 if hit[0] is not None else 1)
        return min(t, 1.12)

    # --- the building ---
    def floor(self, x0, x1, z0, z1, c, step=0.6, y=0.012):
        nx, nz = round((x1 - x0) / step), round((z1 - z0) / step); X = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]; Z = [z0 + (z1 - z0) * j / nz for j in range(nz + 1)]
        self.put([(x, y, z) for z in Z for x in X], [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)], (lambda x, y, z: [1.0, 1.0, 1.0]) if c is None else c, 'floor' if c is None else 'baked', True)
    def dust(self, x, z, rx, rz, c, n, seed=3):
        """what lies about under a saw or a paint bench: many small flat flecks, thick in the middle, thin at the edge"""
        import random; R = random.Random(seed)
        for _ in range(n): a, q = R.uniform(0, 2 * PI), abs(R.gauss(0, 0.45)); self.turn([(R.uniform(0.012, 0.055) * (1.4 - min(1, q)), 0.0155 + R.uniform(0, 0.002)), (0.001, 0.018)], c[R.randrange(len(c))], 'satin', x + rx * q * math.cos(a), 0, z + rz * q * math.sin(a), 9, close=False)
    def tape(self, pts, c, w=0.05):
        """tape stuck to the floor along pts"""
        for (a, b), (d, e) in zip(pts, pts[1:]): L = math.hypot(d - a, e - b); self.box((a + d) / 2, 0.0135, (b + e) / 2, L + w, 0.0015, w, c, 'satin', ry=-math.atan2(e - b, d - a))

    def lining(self, u0, u1, at, H, field, foot, holes=(), step=(1.2, 2.4)):
        """field(S, at, a, b, y0, y1, i, j) draws one field over the painted ply foot; holes (u0, u1, y0, y1)"""
        o9, a9, b9, n9 = (Vector(at(*q)) for q in ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 0, 1))); self.flip = (a9 - o9).cross(b9 - o9).dot(n9 - o9) < 0
        nu, nv = max(1, round((u1 - u0) / step[0])), max(1, round((H - foot) / step[1])); du, dv = (u1 - u0) / nu, (H - foot) / nv; open9 = lambda a, b, y0, y1: any(b > h[0] + 0.02 and a < h[1] - 0.02 and y1 > h[2] + 0.02 and y0 < h[3] - 0.02 for h in holes)
        for i in range(nu):
            a, b = u0 + i * du, u0 + (i + 1) * du
            for j in range(nv):
                if not open9(a, b, foot + j * dv, foot + (j + 1) * dv): field(self, at, a, b, foot + j * dv, foot + (j + 1) * dv, i, j)
            if not open9(a, b, 0, foot):
                for y0, y1, c, o in self.FOOT(foot): self.quad(at(a, y0, o), at(b, y0, o), at(b, y1, o), at(a, y1, o), c)
        self.flip = False
    def FOOT(self, f): return ((0, 0.18, 0x23262a, 0.05), (0.18, f - 0.07, 0x4b5661, 0.02), (f - 0.07, f, 0x7a6448, 0.07))
    def walls(self, HW, D, H, field, foot=1.2, holes=(), step=(1.2, 2.4)):
        self.lining(0.3, D, lambda u, v, o: (-HW + o, v, u - D - 0.3), H, field, foot, (), step); self.lining(0.3, D, lambda u, v, o: (HW - o, v, -u), H, field, foot, (), step); self.lining(-HW, HW, lambda u, v, o: (u, v, -D + o), H, field, foot, (), step)
        self.lining(-HW, HW, lambda u, v, o: (-u, v, -0.3 - o), H, field, foot, [(-b, -a, y0, y1) for a, b, y0, y1 in holes], step)
    def deck(self, HW, D, y, c, n=14, m=16):
        for i in range(n):
            for j in range(m): x0, x1 = -HW + 2 * HW * i / n, -HW + 2 * HW * (i + 1) / n; z0, z1 = -0.3 - (D - 0.3) * j / m, -0.3 - (D - 0.3) * (j + 1) / m; self.quad((x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0), c[(i + j) % len(c)])
    def bay(self, x, y, z, top, k=0.8, far=5.0, shade=0x3c5548, r=0.27):
        """a high-bay lamp on its pipe: its light and the thing itself"""
        self.lamps.append((x, y - 0.12, z, k, far, True)); self.rod((x, y + r * 1.2, z), (x, top, z), 0.012, DARK, 'satin', 5); self.turn([(r, 0), (r * 0.9, r * 0.37), (r * 0.37, r * 0.9), (r * 0.26, r * 1.26)], shade, 'satin', x, y, z, 14, close=False); self.turn([(0.001, 0.0), (r * 0.96, 0.001)], 0xfff0cf, 'lit', x, y, z, 14, close=False)

    def shutter(self, x0, x1, clear, top, c=0x7d858c):
        """the big door from inside: its curtain down to where it hangs, the drum over it, the tracks, a yellow and black post on both sides"""
        z = -0.42; w = x1 - x0
        for i in range(max(0, round((top - clear) / 0.3))): self.box((x0 + x1) / 2, clear + i * 0.3, z + 0.05, w, 0.285, 0.05, (c, mix(c, 0, 0.1))[i % 2])
        self.push(x0 - 0.1, top + 0.3, z - 0.22, 0, 0, -PI / 2); self.turn([(0.3, 0), (0.3, w + 0.2)], mix(c, 0, 0.15), 'satin', n=16); self.pop(); self.box((x0 + x1) / 2, clear - 0.05, z + 0.05, w, 0.07, 0.09, DARK)
        for q, x in ((-1, x0 - 0.06), (1, x1 + 0.06)):
            self.box(x, 0, z, 0.12, top + 0.5, 0.16, IRON)
            for i in range(5): self.box(x + q * 0.14, 0.15 + i * 0.36, z, 0.15, 0.35, 0.05, YEL if i % 2 else BLACK)
    def rug(self, x, z, w, d, c1, c2): self.push(0, 0.013, 0); Room.rug(self, x, z, w, d, c1, c2); self.pop()
    def spill(self, x, z, r, c): self.turn([(r, 0.016), (0.001, 0.017)], c, 'satin', x, 0, z, 9, close=False)

    # --- what stands about in halls and shops ---
    def cstand(self, x, z, h, ry=0.3, bag=True):
        self.push(x, 0, z, ry)
        for i in range(3): self.push(0, 0, 0, i * 2.094); self.rod((0, 0.3 + i * 0.03, 0), (0.12, 0.3 + i * 0.03, 0), 0.013, STEEL, 'metal', 6); self.rod((0.12, 0.3 + i * 0.03, 0), (0.4, 0.015, 0), 0.013, STEEL, 'metal', 6); self.pop()
        self.rod((0, 0.25, 0), (0, h, 0), 0.015, STEEL, 'metal', 6); [self.turn([(0.024, 0), (0.024, 0.06)], DARK, 'satin', 0, h * q, 0, 8) for q in (0.45, 0.72)]; self.pop(); bag and self.sandbag(x + 0.2, 0.05, z + 0.05, ry)
    def fresnel(self, x, y, z, ry=0, rx=0.3, r=0.17, c=0x2b3138, on=False):
        """a lamp head with its yoke and barn doors, looking to +z"""
        self.push(x, y, z, ry); [self.box(q * (r + 0.05), -0.06, 0, 0.012, 0.3, 0.05, STEEL, 'metal') for q in (-1, 1)]; self.box(0, 0.24, 0, 2 * r + 0.112, 0.012, 0.05, STEEL, 'metal'); self.push(0, 0, 0, 0, rx + PI / 2)
        self.turn([(r * 0.7, -0.24), (r, -0.17), (r, 0.12), (r * 1.08, 0.16)], c, 'satin', n=14); self.turn([(r * 0.92, 0.163), (0.001, 0.165)], 0xfff0cf if on else 0xaab6bb, 'lit' if on else 'satin', n=14, close=False)
        for q in range(4): self.push(0, 0.17, 0, q * PI / 2); self.push(0, 0, r * 1.05, 0, 0.7); self.box(0, 0, 0, r * 1.7, 0.2, 0.006, BLACK, 'satin'); self.pop(); self.pop()
        self.pop(); self.pop()
    def case(self, x, y, z, ry=0, w=0.6, h=0.34, d=0.4, c=0x26282d):
        self.push(x, y, z, ry); self.box(0, 0, 0, w, h, d, c, b=0.012); [self.box(0, h * q, 0, w + 0.008, 0.02, d + 0.008, STEEL, 'metal') for q in (0.62,)]; [self.box(a * (w / 2 - 0.02), e * (h - 0.045), f * (d / 2 - 0.02), 0.06, 0.045, 0.06, STEEL, 'metal') for a in (-1, 1) for e in (0, 1) for f in (-1, 1)]; [self.box(a * w * 0.26, h * 0.5, d / 2 + 0.004, 0.07, 0.08, 0.012, STEEL, 'metal') for a in (-1, 1)]; self.box(0, h * 0.36, d / 2 + 0.01, 0.14, 0.03, 0.02, DARK); self.pop()
    def horse(self, x, z, ry, l=1.1, h=0.75, c=PINE):
        self.push(x, 0, z, ry); self.box(0, h - 0.09, 0, l, 0.09, 0.045, c); [self.box(a * (l / 2 - 0.12), 0, b * 0.17, 0.09, h - 0.02, 0.022, mix(c, 0, 0.12), rx=-b * 0.3) for a in (-1, 1) for b in (-1, 1)]; self.pop()
    def can(self, x, y, z, c, r=0.085, h=0.19, lid=True, tin=0xb9bfc4): self.turn([(r, 0), (r, h), (r * 0.92, h + 0.004)], tin, 'metal', x, y, z, 14, close=False); self.turn([(r * 1.012, h * 0.2), (r * 1.012, h * 0.8)], c, 'satin', x, y, z, 14, close=False); self.turn([(r * 0.93, h if lid else h * 0.86), (0.001, h if lid else h * 0.86)], tin if lid else c, 'satin', x, y, z, 14, close=False)
    def ladder(self, x, z, ry, h=2.4, c=0xd9902f):
        """a pair of steps"""
        self.push(x, 0, z, ry)
        for s, w in ((1, 0.3), (-1, 0.27)):
            foot = s * h * 0.2
            for a in (-1, 1): self.rod((a * w, 0, foot), (a * w * 0.7, h, s * 0.04), 0.022, c, 'satin', 6)
            for i in range(1, int(h / 0.29)): t = i * 0.29 / h; q = w * (1 - 0.3 * t); (self.box(0, i * 0.29, foot + (s * 0.04 - foot) * t, 2 * q, 0.025, 0.08 if s > 0 else 0.02, STEEL, 'metal'))
        self.box(0, h - 0.01, 0, 0.42, 0.03, 0.2, c, 'satin'); self.pop()
    def lumber(self, x, z, ry, l=3.6, n=9, rows=5, c=PINE):
        self.push(x, 0, z, ry); [self.box(q * l * 0.32, 0, 0, 0.09, 0.09, n * 0.1 + 0.1, mix(c, 0, 0.3)) for q in (-1, 0, 1)]
        for r in range(rows):
            for i in range(n): e = self.R.uniform(-0.12, 0.12); (r < rows - 1 or i < n * 0.6) and self.box(e, 0.09 + r * 0.047, (i - (n - 1) / 2) * 0.1, l, 0.044, 0.092, mix(c, (0x8a6238, 0xe6c896)[(i + r) % 2], self.R.uniform(0, 0.4)))
        self.pop()
    def coil(self, x, y, z, r=0.2, n=4, c=BLACK, up=False):
        """cable in rings: lying, or hung on a wall that faces +z"""
        for k in range(n):
            P = []; q = r * (1 - 0.06 * (k % 3))
            for i in range(17): a = i * PI / 8; P.append((x + q * math.cos(a), y + 0.018 + k * 0.02, z + q * math.sin(a)) if not up else (x + q * 0.8 * math.cos(a), y - q + q * 1.15 * math.sin(a), z + 0.02 + k * 0.022))
            self.rope(P, 0.014, c, 'matte', 5)
    def barrel(self, x, z, c=0x3a5f7a, r=0.29, h=0.88): self.turn([(r, 0), (r, h * 0.33), (r * 1.03, h * 0.35), (r, h * 0.37), (r, h * 0.66), (r * 1.03, h * 0.68), (r, h * 0.7), (r, h), (r * 0.94, h), (r * 0.92, h * 0.8)], c, 'satin', x, 0, z, 18, close=False); self.turn([(r * 0.92, h * 0.8), (0.001, h * 0.82)], KRAFT, 'matte', x, 0, z, 14, close=False)
    def scaffold(self, x, z, ry=0, lifts=2, l=2.5, w=1.3, c=0xc9a032):
        self.push(x, 0, z, ry); T = 0.18 + lifts * 2.0
        for a in (-1, 1):
            for b in (-1, 1): self.turn([(0.075, -0.0), (0.075, 0.05)], BLACK, 'satin', a * l / 2, 0.05, b * w / 2, 10) ; self.rod((a * l / 2, 0.1, b * w / 2), (a * l / 2, T + 1.05, b * w / 2), 0.024, c, 'satin', 7)
            for j in range(int((T + 0.9) / 0.5)): self.rod((a * l / 2, 0.35 + j * 0.5, -w / 2), (a * l / 2, 0.35 + j * 0.5, w / 2), 0.018, c, 'satin', 6)
        for j in range(lifts):
            for b in (-1, 1): self.rod((-l / 2, 0.3 + j * 2, b * w / 2), (l / 2, 2.1 + j * 2, b * w / 2), 0.016, STEEL, 'metal', 6); self.rod((l / 2, 0.3 + j * 2, b * w / 2), (-l / 2, 2.1 + j * 2, b * w / 2), 0.016, STEEL, 'metal', 6)
        for i in range(5): self.box(0, T, -w / 2 + 0.13 + i * 0.26, l, 0.045, 0.24, (PINE, mix(PINE, 0, 0.12))[i % 2])
        for b in (-1, 1): [self.rod((-l / 2, T + q, b * w / 2), (l / 2, T + q, b * w / 2), 0.02, c, 'satin', 6) for q in (0.5, 1.0)]; self.box(0, T + 0.045, b * (w / 2 - 0.02), l, 0.14, 0.025, YEL)
        self.pop()
    def trestle(self, x, z, ry, w=2.0, d=0.8, h=0.75, c=PLY): self.push(x, 0, z, ry); [self.horse(q * (w / 2 - 0.3), 0, PI / 2, d - 0.05, h - 0.03) for q in (-1, 1)]; self.box(0, h - 0.03, 0, w, 0.03, d, c); self.pop()
    def leaning(self, x, z, ry, sheets, tilt=0.13):
        """flats and boards leant on a wall behind (z-): sheets [(w, h, colour, back)], the front of each to the room or its frame"""
        self.push(x, 0, z, ry)
        for i, (w, h, c, back) in enumerate(sheets):
            self.push(self.R.uniform(-0.1, 0.1), 0, i * 0.09, 0, -tilt)
            if back: self.box(0, 0, 0, w, h, 0.012, PLY); [self.box(0, y, 0.03, w, 0.07, 0.045, PINE) for y in (0, h / 2, h - 0.07)]; [self.box(-w / 2 + 0.035 + (w - 0.07) * q / 2, 0.07, 0.03, 0.07, h - 0.14, 0.045, PINE) for q in range(3)]
            else: self.box(0, 0, 0.03, w, h, 0.05, [PINE, c, PINE, PINE, PINE, PINE])
            self.pop()
        self.pop()
