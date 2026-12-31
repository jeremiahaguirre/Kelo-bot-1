# Furniture as it really is, for rooms with baked light (.claude/plans/la-realism.md): sewn and stuffed cushions out of Blender's cloth, rounded
# wood, bent leather. Each piece faces +z before it is turned (Put). Original work, CC0. Real sizes (est. from common furniture).
import os, sys, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bake'))
from plib import *
from roombake import uv0
import numpy as np
from mathutils import Matrix, Vector
import furn, plib
plib.LAY[:] = [uv0]
def S(): return furn.S
def _new(me, k, name='r', smooth=True):
    if smooth:
        for f in me.polygons: f.use_smooth = True
    o = bpy.data.objects.new(name, me); o.data.materials.append(M(k)); return kb._link(o, S())
def rbox(x0, x1, y0, y1, z0, z1, k, r=.003, seg=1):
    """A box whose edges are eased by r."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); d = (x1 - x0, z1 - z0, y1 - y0); c = kb._g2b((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    for v in bm.verts: v.co = Vector((v.co.x * d[0] + c[0], v.co.y * d[1] + c[1], v.co.z * d[2] + c[2]))
    r = min(r, min(d) * .3)
    if r > .0004: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); o = _new(me, k); uv0(o); return o
def taper(a, b, w0, w1, k, r=.004, d0=None, d1=None):
    """A leg from a (w0 square) to b (w1 square), edges eased, it may lean."""
    A, B = Vector(kb._g2b(*a)), Vector(kb._g2b(*b)); d0, d1 = d0 or w0, d1 or w1; bm = bmesh.new(); vs = [bm.verts.new(P + Vector((i * w / 2, j * q / 2, 0))) for P, w, q in ((A, w0, d0), (B, w1, d1)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), *((i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4))): bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, w0 * .3, w1 * .3), segments=1, affect='EDGES'); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o = _new(me, k); uv0(o); return o
def smoothpts(P, n, closed=False):
    """n points on a soft curve through P (Catmull-Rom)."""
    Q = [Vector(p) for p in P]; m = len(Q); out = []; seg = m if closed else m - 1
    for i in range(n):
        t = i / (n if closed else n - 1) * seg; j = min(int(t), seg - 1); u = t - j; g = (lambda q: Q[q % m]) if closed else (lambda q: Q[max(0, min(m - 1, q))]); a, b, c, d = g(j - 1), g(j), g(j + 1), g(j + 2)
        out.append(tuple(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)))
    return out
def grid(P, k, closed_u=False, uv=True, thick=0):
    """A sheet through rows of points P[i][j] (metres, game axes); its texture laid along its own length. thick: made into a body."""
    n, m = len(P), len(P[0]); V = [kb._g2b(*q) for row in P for q in row]; F = []; U = n if closed_u else n - 1
    for i in range(U):
        for j in range(m - 1): a, b = i * m + j, ((i + 1) % n) * m + j; F.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new('g'); me.from_pydata(V, [], F); me.update(); o = _new(me, k)
    if uv:
        A = np.array(V).reshape(n, m, 3); du = np.zeros((n + 1, m)); B = np.concatenate([A, A[:1]]); du[1:] = np.linalg.norm(np.diff(B, axis=0), axis=2).mean(1)[:, None].cumsum(0); dv = np.zeros((n + 1, m)); dv[:, 1:] = np.linalg.norm(np.diff(B, axis=1), axis=2).mean(0)[None].cumsum(1); long_ = min(1, 24 / max(du.max(), dv.max(), 1e-6)); du, dv = du * long_, dv * long_; L = me.uv_layers.new(name='UVMap').data; q = 0; ox = random.Random(len(kb._parts.get(S(), []))).uniform(0, 5)
        for i in range(U):
            for j in range(m - 1):
                for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)): L[q].uv = (du[a][b] + ox, dv[a][b]); q += 1
        o['sheet'] = 0 if thick else 1
    if thick: bpy.context.view_layer.objects.active = o; md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = thick; md.offset = 0; o.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); o.select_set(False)
    return o

# --- cloth: sewn covers with their stuffing ---
_sewn = {}
def sewn(w, h, d, seed=0, fill=3.0, sag=0.0, res=.03, side=None, soft=1.0, keep=.4):
    """A cushion w x h (its broad face, in x and y) and d thick, as a stuffed cover stands: full in the middle, its edges drawn in between the
    corners, folds running in from the corners, puckers along the seams. side None: two sheets sewn together; else a band between them, bulging.
    Worked out point by point: cloth let settle and then thinned out had torn and folded triangles. Kept: the same cushion is only made once."""
    key = (round(w, 2), round(h, 2), round(d, 2), seed % 5, side)
    if key in _sewn: return _sewn[key]
    rn = random.Random(seed % 5 + 11); ph = [rn.uniform(0, 6.28) for _ in range(12)]; B = min(side or 0, d * .8); n, m = (max(8, min(12, round(q / .062))) for q in (w, h)); c = .05 if side else .03
    at = lambda i, k: math.copysign(1 - (1 - abs(2 * i / k - 1)) ** 1.35, 2 * i / k - 1) if 0 < i < k else (-1.0 if i == 0 else 1.0)   # (closer together towards the seam)
    V, F, G = [], [], {}
    def plan(u, v, out=0.0):
        x, y = u * (w / 2 + out), v * (h / 2 + out); pull = .010 if side else .045 * min(w, h)
        x -= math.copysign(pull * (1 - v * v) * abs(u) ** 5, u) * (1 + .3 * math.sin(v * 4 + ph[0])); y -= math.copysign(pull * (1 - u * u) * abs(v) ** 5, v) * (1 + .3 * math.sin(u * 4 + ph[1]))
        ax, ay = abs(x) - (w / 2 - c), abs(y) - (h / 2 - c)   # (corners a little round)
        if ax > 0 and ay > 0: l = math.hypot(ax, ay); k = max(ax, ay) / max(l, 1e-9); x, y = math.copysign(w / 2 - c + ax * k, x), math.copysign(h / 2 - c + ay * k, y)
        return x, y
    def high(u, v, s):
        full = ((1 - abs(u) ** 2.4) * (1 - abs(v) ** 2.4)) ** (.42 if side else .62); q = 0
        for i, (a, b) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))): e = math.hypot((a - u) * w / 2, (b - v) * h / 2); t = math.atan2((b - v) * h * b, (a - u) * w * a); q += (.0075 if side else .010) * math.exp(-(e - .05) ** 2 / .010) * math.sin(t * 10 + ph[i])
        edge = min((1 - abs(u)) * w / 2, (1 - abs(v)) * h / 2); q += .0028 * math.exp(-edge / .035) * math.sin((u * w - v * h) * 62 + ph[4] + s) + .0035 * math.sin(u * w * 11 + ph[5] + s) * math.sin(v * h * 13 + ph[6])
        return s * (B / 2 + (d - B) / 2 * full + (q if side else max(-.4 * d / 2 * full, q)) * min(1, edge / .02))
    def vert(k, p): G[k] = G[k] if k in G else (V.append(p) or len(V) - 1); return G[k]
    def top(i, j, s): u, v = at(i, n), at(j, m); r = i in (0, n) or j in (0, m); return vert((i, j, s if side or not r else 0), (*plan(u, v), high(u, v, s) if not r else s * B / 2))
    for s in (1, -1):
        for i in range(n):
            for j in range(m): q = (top(i, j, s), top(i + 1, j, s), top(i + 1, j + 1, s), top(i, j + 1, s)); F.append(q if s > 0 else q[::-1])
    E = [(i, 0) for i in range(n)] + [(n, j) for j in range(m)] + [(i, m) for i in range(n, 0, -1)] + [(0, j) for j in range(m, 0, -1)]; k = len(E)
    if side:
        L = [(-1, 0.0), (-.45, .008), (.45, .008), (1, 0.0)]; ring = lambda e, t: top(*E[e % k], int(L[t][0])) if t in (0, 3) else vert(('b', e % k, t), (*plan(at(E[e % k][0], n), at(E[e % k][1], m), L[t][1] * (1 + .4 * math.sin(e * 2.1 + ph[7]))), B / 2 * L[t][0]))
        for e in range(k):
            for t in range(3): F.append((ring(e, t), ring(e + 1, t), ring(e + 1, t + 1), ring(e, t + 1)))
    seams = [[Vector(V[top(i, j, s)]) for i, j in E] for s in ((1, -1) if side else (1,))]; me = bpy.data.meshes.new('sew'); me.from_pydata(V, [], F); me.update(); _sewn[key] = (me, seams); return _sewn[key]
def cushion(at, w, h, d, k, tilt=0, yaw=0, roll=0, seed=0, fill=3.0, sag=0, side=None, res=.03, piping=None, dent=None, soft=1.0, keep=.22):
    """A sewn cushion, its middle at `at`; broad face to +z, tilted back by tilt degrees (90: it lies flat). dent: (u, v, radius, depth) where somebody sat."""
    me, seams = sewn(w, h, d, seed, fill, sag, res, side, soft, keep); me = me.copy(); flip = -1 if seed // 3 % 2 else 1; n = len(me.vertices); co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    if dent: u, v, rr, dp = dent; q = np.exp(-((co[:, 0] - u * w) ** 2 + (co[:, 1] - v * h) ** 2) / rr ** 2); co[:, 2] -= np.where(co[:, 2] > 0, q * dp, 0)
    def bent(c):   # (the cord goes where the cover goes)
        c = c.copy()
        if dent: u, v, rr, dp = dent; q = np.exp(-((c[:, 0] - u * w) ** 2 + (c[:, 1] - v * h) ** 2) / rr ** 2); c[:, 2] -= np.where(c[:, 2] > 0, q * dp, 0)
        c[:, 0] *= flip; return c
    if flip < 0: co[:, 0] *= -1; me.flip_normals()
    me.vertices.foreach_set('co', co.ravel()); me.update()
    T = Matrix.Translation(kb._g2b(*at)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(-tilt), 4, 'X') @ Matrix.Rotation(math.radians(roll), 4, 'Y') @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    o = _new(me, k); uv0(o, seed); out = [o]
    if piping:   # (the cord in its seams)
        for loop in seams:
            c = np.array([p[:] for p in loop], 'f'); c = bent(c); q = np.roll(c, 1, 0) * .25 + c * .5 + np.roll(c, -1, 0) * .25; f = c.mean(0); g = c - f; g[:, 2] = 0; g /= np.linalg.norm(g, axis=1)[:, None]; q = q + g * .0035
            out.append(_cord(smoothpts([tuple(float(e) for e in v) for v in q], min(32, len(q) * 2), True), .0042, piping, 3))
    for q in out: q.data.transform(T)
    return o
def _cord(ring, r, k, n=5):
    V, F = [], []; m = len(ring); R = [Vector(p) for p in ring]
    for i, p in enumerate(R):
        t = (R[(i + 1) % m] - R[i - 1]).normalized(); s = t.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(t)
        for a in range(n): c = math.tau * a / n; V.append(p + (s * math.cos(c) + u * math.sin(c)) * r)
    for i in range(m):
        for a in range(n): F.append((i * n + a, i * n + (a + 1) % n, ((i + 1) % m) * n + (a + 1) % n, ((i + 1) % m) * n + a))
    me = bpy.data.meshes.new('cord'); me.from_pydata(V, [], F); me.update(); o = _new(me, k); uv0(o); return o
def padded(x0, x1, y0, y1, z0, z1, k, r=.05, puff=.012, res=.17, seed=0, crease=.004):
    """A fixed upholstered part (arm, back, frame): round edges, stuffed a little, the cover not quite even."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); d = (x1 - x0, z1 - z0, y1 - y0); c = Vector(kb._g2b((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    for v in bm.verts: v.co = Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
    r = min(r, min(d) * .46); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=3, profile=.55, affect='EDGES')
    for ax in range(3):
        n = int((d[ax] - 2 * r) / res)
        for i in range(1, n + 1): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=[(-d[ax] / 2 + r + (d[ax] - 2 * r) * i / (n + 1)) if q == ax else 0 for q in range(3)], plane_no=[1 if q == ax else 0 for q in range(3)])
    bm.normal_update(); rn = random.Random(seed); ph = [rn.uniform(0, 6.3) for _ in range(6)]
    for v in bm.verts:
        q = [abs(v.co[i]) / (d[i] / 2) for i in range(3)]; s = sorted(q); e = (1 - s[0] ** 4) * (1 - s[1] ** 4); w = math.sin(v.co.x * 13 + ph[0]) * math.sin(v.co.z * 17 + ph[1]) + .6 * math.sin(v.co.y * 23 + v.co.x * 9 + ph[2]); v.co += v.normal * (puff * e + crease * w * .5)
    for v in bm.verts: v.co += c
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o = _new(me, k); uv0(o); return o

# --- seats ---
def sofa(x, z, yaw, l=2.6, pillows=(), throw=None, k='linen', seed=0, sat=(1,)):
    """2.6 x 0.95: low, deep, loose cushions, on a recessed walnut plinth and short feet. Seat 0.45 over the floor (js/lapenthouseuse.js)."""
    with Put(x, 0, z, yaw):
        rbox(-l / 2 + .05, l / 2 - .05, .085, .15, -.42, .42, 'walnut', .004)
        for a in (-1, 1):
            for b in (-.36, .36): taper((a * (l / 2 - .12), 0, b), (a * (l / 2 - .12), .09, b), .035, .05, 'black')
            padded(*sorted((a * l / 2, a * (l / 2 - .19))), .14, .61, -.47, .475, k, .055, .014, seed=seed + a)
        padded(-l / 2 + .03, l / 2 - .03, .14, .76, -.475, -.27, k, .06, .012, seed=seed + 5); padded(-l / 2 + .17, l / 2 - .17, .14, .31, -.3, .455, k, .025, .006, seed=seed + 6)
        n = 3 if l < 2.9 else 4; w = (l - .385) / n
        for i in range(n):
            u = -l / 2 + .1925 + (i + .5) * w; cushion((u, .375, .115), w - .004, .75, .165, k, 90, seed=seed + i, side=.12, fill=5, res=.05, keep=.26, piping=k, dent=(.04, -.02, .2, .022 if i in sat else .008), soft=1.6)
            cushion((u + .004 * (i % 2), .665, -.19), w - .012, .47, .19, k, 13, seed=seed + i + 1, fill=5.5, side=.07, res=.05, keep=.26, piping=k, roll=(-1) ** i * .8, dent=(0, -.1, .17, .02 if i in sat else .01), soft=1.2)
        for j, (px, c, *r) in enumerate(pillows): cushion((px, .645, -.02 + .012 * j), .47, .45, .17, c, 22 + 5 * (j % 2), roll=(r[0] if r else 6 - 11 * (j % 2)), yaw=8 - 13 * (j % 2), seed=seed + j, fill=4.6, keep=.2)
        if throw: drape(throw, -l / 2 + .095 if throw != 'x' else 0)
def drape(k, x, w=.46):
    """A folded wool throw over the arm of the seat it is made on: hangs down on both sides, its folds a little open."""
    P = []; n = 22; path = smoothpts([(-.17, .20, 0), (-.155, .42, 0), (-.13, .585, 0), (-.075, .635, 0), (0, .642, 0), (.075, .636, 0), (.125, .595, 0), (.135, .50, 0)], 26)
    for i in range(n + 1):
        t = i / n; s = -w / 2 + w * t; f = .008 * math.sin(t * 19) + .005 * math.sin(t * 41 + 1); P.append([(x + p[0] + (f * (1 if p[0] > 0 else -1) if abs(p[0]) > .09 else 0), p[1] + .006 + abs(f) * .4 + .012 * math.sin(t * 5 + p[0] * 9) * (p[1] < .4), .12 + s * (1 + .05 * (.6 - p[1])) + .01 * math.sin(p[1] * 9)) for p in path])
    o = grid(P, k); s = sum(f.normal.z * f.area for f in o.data.polygons if f.center.z > .6)   # (one sheet: made into a body its two sides shared one place in the light picture)
    if s < 0: o.data.flip_normals()
def club(x, z, yaw, k='cognac', seed=0):
    """A low leather armchair 0.82 wide: arms and back one bent piece, loose seat and back cushion, walnut feet. Seat 0.45."""
    with Put(x, 0, z, yaw):
        n = 24; W, D, T = .41, .42, .12; path = []
        for i in range(n + 1):   # (from the right arm's front round the back to the left one's)
            t = i / n; L1 = .52; arc = math.pi * .27 * 2; tot = 2 * L1 + arc; s = t * tot
            if s < L1: path.append((W - T / 2, D - s, (-1, 0)))
            elif s < L1 + arc: a = (s - L1) / arc * math.pi; path.append(((W - T / 2) * math.cos(a), D - L1 - .27 * math.sin(a), (-math.cos(a), math.sin(a) * .9)))
            else: path.append((-(W - T / 2), D - L1 + (s - L1 - arc), (1, 0)))
        rows = []
        for i, (px, pz, (nx, nz)) in enumerate(path):
            t = i / n; up = .60 + .17 * math.sin(math.pi * min(1, max(0, (t - .22) / .56))) ** 1.3; e = min(t, 1 - t) * n; tuck = 1; sec = []
            for j in range(11):
                a = j / 10; q = [(-.5, .13), (-.52, .30), (-.53, .50), (-.50, .86), (-.33, .975), (0, 1.0), (.33, .975), (.5, .86), (.52, .50), (.5, .13)]; r = a * 9; b = min(8, int(r)); f = r - b; u = q[b][0] * (1 - f) + q[b + 1][0] * f; v = q[b][1] * (1 - f) + q[b + 1][1] * f; wob = .0025 * math.sin(i * 1.7 + j * 2.3 + seed)
                sec.append((px + nx * (u * T * tuck + wob), (v if v < .2 else v * (1 - (1 - tuck) * .05)) * up + (0 if v > .2 else 0), pz + nz * u * T * tuck))
            rows.append(sec + [sec[0]])
        def shut(row):   # (the arm's front, round as an apple's side)
            c = np.array(row).mean(0); return [[tuple(c + (np.array(q) - c) * f + np.array((0, 0, z))) for q in row] for f, z in ((.02, .030), (.45, .028), (.75, .021), (.92, .011))]
        rows = shut(rows[0]) + rows + shut(rows[-1])[::-1]; grid(rows, k)
        padded(-.29, .29, .11, .29, -.27, .41, k, .03, .006, seed=seed + 2); cushion((0, .365, .085), .575, .66, .17, k, 90, seed=seed, side=.11, fill=5, piping=k, dent=(0, -.03, .2, .025), soft=2)
        cushion((0, .61, -.215), .54, .42, .16, k, 14, seed=seed + 1, fill=5, side=.05, piping=k, dent=(0, -.05, .16, .015), soft=2)
        for a in (-1, 1):
            for b in (-.2, .33): taper((a * .33, 0, b), (a * .31, .125, b), .026, .042, 'walnut')
def _tubeg(pts, r, k, n=6):
    o = tube(S(), pts, r, k, n)
    for f in o.data.polygons: f.use_smooth = True
    uv0(o); return o
def diner(x, z, yaw, k='cognac', seed=0):
    """A dining chair: walnut legs that taper and lean, a leather seat 0.48 over the floor, a bent leather back."""
    with Put(x, 0, z, yaw):
        for a in (-1, 1): taper((a * .215, 0, .205), (a * .195, .435, .185), .024, .036, 'walnut'); taper((a * .20, 0, -.265), (a * .185, .46, -.19), .024, .036, 'walnut'); rbox(*sorted((a * .178, a * .20)), .385, .435, -.18, .18, 'walnut', .003)
        rbox(-.18, .18, .385, .435, .172, .197, 'walnut', .003); rbox(-.18, .18, .385, .435, -.2, -.175, 'walnut', .003)
        cushion((0, .463, .005), .465, .455, .075, k, 90, seed=seed, side=.04, fill=4, piping=k, res=.045, dent=(0, 0, .14, .008), soft=2)
        P = []
        for i in range(9):
            u = i / 8 * 2 - 1; col = []
            for j in range(8):
                v = j / 7; w = .225 - .02 * v ** 3; col.append((u * w, .53 + v * .40, -.215 - .10 * v + .045 * u * u + .006 * math.sin(v * math.pi) * (1 - u * u)))
            P.append(col)
        o = grid(P, k, thick=.034); md = o.modifiers.new('b', 'BEVEL'); md.width = .012; md.segments = 1; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(60); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
        for f in o.data.polygons: f.use_smooth = True
        for a in (-1, 1): taper((a * .185, .45, -.196), (a * .19, .62, -.225), .03, .022, 'walnut')

# --- scanned small things (tools/blender/bake/props.py lays their pictures out) ---
PROPS = {'leaves': (0, 0, .5, 1024 / 1536), 'bark': (.5, 0, .25, 1 / 3), 'ceramic_vase_01': (.75, 0, .25, 1 / 3), 'ceramic_vase_03': (.5, 1 / 3, .25, 1 / 3), 'ceramic_vase_04': (.75, 1 / 3, .25, 1 / 3), 'wooden_bowl_01': (0, 2 / 3, .25, 1 / 3), 'potted_plant_04': (.25, 2 / 3, .25, 1 / 3)}
_got = {}
TURNED = {   # (surfaces, [radius, height] in metres)
  'ceramic_vase_01': (('glazecream', 'glazedark', 'glazegreen'), ((.001, 0), (.062, 0), (.068, .006), (.098, .07), (.108, .14), (.098, .20), (.066, .262), (.038, .305), (.030, .345), (.031, .375), (.040, .398), (.037, .400), (.026, .372), (.025, .33), (.001, .32))),
  'ceramic_vase_03': (('glazegreen', 'glazecream', 'glazerust'), ((.001, 0), (.055, 0), (.062, .005), (.105, .045), (.128, .10), (.122, .15), (.088, .192), (.052, .21), (.046, .222), (.052, .234), (.048, .235), (.040, .22), (.001, .205))),
  'ceramic_vase_04': (('glazedark', 'glazerust', 'glazecream'), ((.001, 0), (.044, 0), (.050, .005), (.062, .08), (.068, .18), (.066, .25), (.052, .30), (.038, .322), (.037, .335), (.042, .342), (.038, .342), (.031, .325), (.001, .31))),
  'wooden_bowl_01': ('walnut', ((.001, 0), (.062, 0), (.068, .006), (.112, .034), (.150, .072), (.163, .100), (.158, .102), (.143, .076), (.104, .042), (.055, .020), (.001, .017)))}
def prop(name, x, y, z, yaw=0, size=1.0, tris=900, part=None, k='props'):
    """One of Poly Haven's CC0 models (SCANS=<folder>), thinned to about tris triangles, its foot at x, y, z."""
    if name in TURNED:   # (scans of thin vases fell to splinters when thinned: these are turned)
        c, prof = TURNED[name]; n = 36 if tris > 330 else 16; return turnedr([(q * size, y + v * size) for q, v in prof], x, z, c[int(abs(x * 7.3 + z * 13.7 + y * 5.1) * 10) % len(c)] if isinstance(c, tuple) else c, n)
    key = (name, tris, part)
    if key not in _got:
        was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{os.environ['SCANS']}/{name}/{name}.gltf"); new = [o for o in bpy.data.objects if o not in was]; bpy.context.view_layer.update(); L = [o for o in new if o.type == 'MESH' and (not part or o.name.split('.')[0].endswith(part)) and 'dirt' not in o.name]; out = []
        tot = sum(len(p.vertices) - 2 for o in L for p in o.data.polygons)
        for o in L:
            me = o.data.copy(); me.transform(o.matrix_world); q = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(q); md = q.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tris / tot); me2 = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(q); me2.materials.clear(); s = 'leaves' if 'leaves' in o.name else 'bark' if 'bark' in o.name else name
            U0 = me2.uv_layers[0]; U0.name = 'UVMap'
            if s in PROPS: a, b, w, h = PROPS[s]; uv = np.empty(len(me2.loops) * 2, 'f'); U0.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) % 1.0; uv[:, 0] = a + w * uv[:, 0]; uv[:, 1] = 1 - b - h * (1 - uv[:, 1]); U0.data.foreach_set('uv', uv.ravel() * 16)
            out.append((me2, s == 'leaves'))
        for o in new: bpy.data.objects.remove(o)
        P = np.concatenate([np.array([v.co for v in m.vertices]) for m, _ in out]); lo, hi = P.min(0), P.max(0); T = Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
        for m, _ in out: m.transform(T)
        _got[key] = out
    for m, leaf in _got[key]: o = _new(m.copy(), k); o['leaves'] = int(leaf); o.data.transform(Matrix.Translation(kb._g2b(x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(size, 4)); o['laid'] = 1
def pot(x, z, r=.24, h=.44, k='plasterpot'):
    P = [[(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in ((.001, 0), (r * .74, 0), (r * .78, .012), (r * .93, h * .55), (r, h - .02), (r * .995, h), (r * .94, h), (r * .92, h - .03), (r * .9, h - .05))] for a in [math.tau * i / 36 for i in range(36)]]; grid(P, k, True); cyl(S(), r * .905, h - .07, h - .05, x, z, 'soil', 28)
def tree(x, z, h=1.9, yaw=0, r=.24, tris=9000, kind='d'):
    """A pachira in a plaster pot."""
    H = {'d': 1.35, 'c': 1.0, 'a': 1.9, 'b': .6}[kind]; pot(x, z, r); pre = len(kb._parts[S()]); q = (h - .38) / H
    for p in ('leaves', 'bark'): prop('pachira_aquatica_01', x, .38, z, yaw, q, tris if p == 'leaves' else 600, f'{p}_{kind}')
def turnedr(prof, x, z, k, n=36):
    """A turned body with a soft outline: prof as in turned()."""
    P = [[(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in prof] for a in [math.tau * i / n for i in range(n)]]; o = grid(P, k, True); return flattop(o, x, z, k) if k in ('walnut', 'tread', 'cedar', 'viola') and max(p[0] for p in prof) > .15 else o
def flattop(o, x, z, k):
    """The flat top of a turned table as a sheet of its own, its grain running straight across (turned with the rest it ran out like sun rays)."""
    top = max(v.co.z for v in o.data.vertices); bm = bmesh.new(); bm.from_mesh(o.data); up = [f for f in bm.faces if abs(f.normal.z) > .98 and abs(f.calc_center_median().z - top) < .003]; r = max((((v.co.x - x) ** 2 + (v.co.y + z) ** 2) ** .5 for f in up for v in f.verts), default=0)
    if r < .12: bm.free(); return o
    bmesh.ops.delete(bm, geom=up, context='FACES'); bm.to_mesh(o.data); bm.free(); n = 48; me = bpy.data.meshes.new('top'); me.from_pydata([(x + math.cos(math.tau * i / n) * r, -z + math.sin(math.tau * i / n) * r, top) for i in range(n)], [], [tuple(range(n))]); me.update(); q = _new(me, k); L = me.uv_layers.new(name='UVMap').data; off = random.Random(int(x * 91 + z * 37)).uniform(0, 5)
    for l in me.loops: v = me.vertices[l.vertex_index].co; L[l.index].uv = (v.x - x + off, v.y + z + off)
    q['sheet'] = 1
    if not o.data.polygons: kb._parts[S()].remove(o); bpy.data.objects.remove(o); return q   # (it was a disc and nothing else)
    return o

# --- books ---
def _book(V, F, UV, x, y, z, w, h, d, cell, lean=0.0, lie=False):
    """One book: its spine at x looking to -x, z from z to z + w (lying: flat, its spine still to -x)."""
    i, j = cell % 42, cell // 42; u0, u1 = (i * 48 + 1) / 2048, (i * 48 + 47) / 2048; v1, v0 = 1 - (j * 480 + 2) / 1024, 1 - (j * 480 + 478) / 1024; n0 = len(V); q = [(0, 0), (.12, .06), (.5, .0), (.88, .06), (1, 0)]; arc = [(d * 0 + (.006 if t in (0, 1) else 0) , t) for _, t in ((0, 0), (0, .18), (0, .5), (0, .82), (0, 1))]
    loc = [(a, t * w) for a, t in arc] + [(d, w), (d, 0)]; c, s = math.cos(lean), math.sin(lean)
    for yy in (0, h):
        for a, b in loc: V.append((x + a, y + b, z + yy) if lie else (x + a, y + yy * c - (b - (w if lean > 0 else 0)) * s * (1 if lean else 0) + 0, z + b * c + yy * s))
    m = len(loc)
    for a in range(4): F.append((n0 + a, n0 + a + 1, n0 + m + a + 1, n0 + m + a)); t0, t1 = arc[a][1], arc[a + 1][1]; U0, U1 = u0 + (u1 - u0) * t0, u0 + (u1 - u0) * t1; UV.append([(U0, v0), (U1, v0), (U1, v1), (U0, v1)])
    for a, b, U in ((4, 5, u1), (6, 0, u0)): U = U - .0035 if U == u1 else U + .0035; F.append((n0 + a, n0 + b, n0 + m + b, n0 + m + a)); UV.append([(U, v0), (U + .001, v0), (U + .001, v1), (U, v1)])
    pu = (cell * 37 % 1900) / 2048; top = [n0 + m + a for a in range(m)]; F.append(tuple(top)); UV.append([(pu + b * .9, .008 + a * .16) for a, b in loc]); 
    # (its back, against the case, is not made)
def bookmesh(V, F, UV):
    me = bpy.data.meshes.new('books'); me.from_pydata([kb._g2b(*v) for v in V], [], F); L = me.uv_layers.new(name='UVMap').data; i = 0
    for p, q in zip(me.polygons, UV):
        for t in q: L[i].uv = (t[0] * 16, t[1] * 16); i += 1
    bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); C = {}
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = _new(me, 'books', smooth=False); o['laid'] = 1; return o
def shelf_of_books(B, x, y, z0, z1, g, rn, full=.86):
    """Fill one shelf from z0 to z1, g high in the clear, with books as people put them: sets, singles, one that leans, a pile, a gap with something in it."""
    z = z0 + rn.uniform(.002, .012); last = None
    while z < z1 - .03:
        t = rn.random(); left = z1 - z
        if t < .22 and left > .16:   # (a set)
            c, w, h, d = rn.randrange(84), rn.uniform(.024, .04), rn.uniform(.62, .84) * g, rn.uniform(.16, .21)
            for _ in range(rn.randrange(3, 8)):
                if z + w > z1: break
                _book(*B, x + rn.uniform(0, .004), y, z, w, h, d, c); z += w + .0006
        elif t < .31 and left > .34:   # (a pile, sometimes a thing on it)
            yy = y; l = rn.uniform(.22, .28)
            for i in range(rn.randrange(2, 5)): w, q = rn.uniform(.02, .04), l - i * rn.uniform(.006, .018); _book(*B, x + rn.uniform(.0, .02), yy, z + rn.uniform(0, .015), w, q, rn.uniform(.16, .2), rn.randrange(84), lie=True); yy += w + .0005
            if rn.random() < .5: THINGS.append((x + .09, yy, z + l / 2, g - (yy - y)))
            z += l + rn.uniform(.012, .03)
        elif t < .40 and left > .24: THINGS.append((x + .12, y, z + .11, g)); z += .22
        elif t < .47 and left > .2:   # (one that leans against those before it)
            w, h = rn.uniform(.02, .032), rn.uniform(.6, .78) * g; a = rn.uniform(.12, .22); _book(*B, x + .003, y, z + math.sin(a) * h + .004, w, h, rn.uniform(.15, .19), rn.randrange(84), lean=-a); z += math.sin(a) * h + w / math.cos(a) + rn.uniform(.03, .08)
        elif t < .47 + (1 - full) and left > .12: z += rn.uniform(.05, .12)
        else:
            for _ in range(rn.randrange(2, 7)):
                w, h = rn.choice((rn.uniform(.012, .022), rn.uniform(.02, .038), rn.uniform(.03, .052))), min(.94, max(.5, rn.gauss(.73, .11))) * g
                if z + w > z1 - .004: z = z1; break
                _book(*B, x + abs(rn.gauss(0, .006)), y, z, w, h, rn.uniform(.13, .22), rn.randrange(84)); z += w + .0007
THINGS = []
def library(P, y, h, z0, z1, x=14.55, deep=.36, low=.78, seed=1, lamps=True):
    """A walnut wall of shelves over cupboards, facing -x."""
    was = furn.S; furn.S = P; rn = random.Random(seed); THINGS.clear(); n = max(1, round((z1 - z0) / .98)); w = (z1 - z0) / n; B = ([], [], [])
    slab(P, x + deep - .02, x + deep, y, y + h, z0, z1, 'walnut'); rbox(x - .015, x + deep - .02, y, y + .09, z0 + .01, z1 - .01, 'walnut', .002); rbox(x - .045, x + deep, y + h - .11, y + h - .001, z0, z1, 'walnut', .004); rbox(x - .03, x + deep, y + h - .135, y + h - .11, z0, z1, 'walnut', .004); rbox(x - .05, x + deep - .02, y + low, y + low + .035, z0, z1, 'walnut', .004)
    for i in range(n + 1): u = z0 + i * w; rbox(x - .02, x + deep - .02, y + .09, y + h - .135, u - .022, u + .022, 'walnut', .003)
    rows = max(1, int((h - low - .2) / .36)); g = (h - low - .17) / rows
    for i in range(n):
        a, b = z0 + i * w + .022, z0 + (i + 1) * w - .022; m = (a + b) / 2
        for u0, u1, hz in ((a + .003, m - .0015, m - .05), (m + .0015, b - .003, m + .05)):
            rbox(x - .012, x + .008, y + .094, y + low - .004, u0, u1, 'walnut', .003); 
            for q in ((u0, u0 + .065, y + .094, y + low - .004), (u1 - .065, u1, y + .094, y + low - .004), (u0 + .065, u1 - .065, y + .094, y + .16), (u0 + .065, u1 - .065, y + low - .07, y + low - .004)): rbox(x - .02, x - .011, q[2], q[3], q[0], q[1], 'walnut', .003)
            _tubeg([(x - .021, y + low - .22, hz), (x - .042, y + low - .215, hz), (x - .042, y + low - .115, hz), (x - .021, y + low - .11, hz)], .0045, 'brass', 5)
        for r in range(rows):
            yy = y + low + .035 + r * g
            if r: rbox(x + .004, x + deep - .02, yy - .026, yy, a - .001, b + .001, 'walnut', .003)
            if lamps: slab(P, x + .02, x + .028, yy + g - .0285, yy + g - .0262, a + .02, b - .02, 'striplight')
            shelf_of_books(B, x + .035, yy, a + .004, b - .004, g - .03, rn)
    o = bookmesh(*B); N = 0
    for tx, ty, tz, room in THINGS:
        N += 1; q = N % 5; s = min(.2, room * .8)
        if q == 0: prop('ceramic_vase_01', tx, ty, tz, N, s / .4, 150)
        elif q == 1: prop('brass_vase_02', tx, ty, tz, N, s / .53, 170, k='brass')
        elif q == 2: prop('ceramic_vase_04', tx, ty, tz, N, s / .34, 150)
        elif q == 3: r = min(.05, s * .3); turnedr(((.001, ty), (r * .7, ty), (r * .7, ty + .012), (.006, ty + .016), (.006, ty + .03)), tx, tz, 'black', 20); ball(tx, ty + .03 + r, tz, r, 'viola' if N % 2 else 'brass')
        else: rbox(tx - .015, tx - .006, ty + .002, ty + s * .95, tz - s * .36, tz + s * .36, 'brass', .002); rbox(tx - .017, tx - .0145, ty + .012, ty + s * .95 - .01, tz - s * .36 + .01, tz + s * .36 - .01, 'photo', .0005); taper((tx + .05, ty, tz), (tx - .006, ty + s * .5, tz), .012, .01, 'brass')
    furn.S = was; return len(B[1])
def ball(x, y, z, r, k, n=16):
    return turnedr([(max(.0005, r * math.sin(math.pi * i / 8)), y - r * math.cos(math.pi * i / 8)) for i in range(9)], x, z, k, n)
def pile(x, y, z, yaw, cells, w=.24, d=.30):
    """Big flat books on a table."""
    with Put(x, y, z, yaw):
        B = ([], [], []); t = 0
        for i, c in enumerate(cells): h = .022 + .011 * (c % 3); _book(*B, -d / 2 + .012 * i, t, -w / 2 + .008 * i, h, w - .012 * i, d - .02 * i, c, lie=True); t += h + .0005
        bookmesh(*B)
    return y + t

# --- tables, lamps, cloth by the window ---
def lowtable(x, z, yaw, w, d, h=.4, top='viola'):
    """A thick marble top with an eased edge on a blackened steel frame, a walnut shelf low in it."""
    with Put(x, 0, z, yaw):
        rbox(-w / 2, w / 2, h - .04, h, -d / 2, d / 2, top, .005, 2); a, b = w / 2 - .07, d / 2 - .07
        for i in (-1, 1):
            for j in (-1, 1): rbox(i * a - .014, i * a + .014, 0, h - .04, j * b - .014, j * b + .014, 'black', .002)
            rbox(-a, a, h - .062, h - .04, i * b - .014, i * b + .014, 'black', .002); rbox(i * a - .014, i * a + .014, h - .062, h - .04, -b, b, 'black', .002)
        rbox(-a, a, .11, .135, -b, b, 'walnut', .003)
def dining(x, z, w=1.2, l=4.9, h=.75):
    """A walnut top 5 cm thick, its edge drawn in under it, on three bronze blades."""
    rbox(x - w / 2, x + w / 2, h - .028, h, z - l / 2, z + l / 2, 'walnut', .008, 2); rbox(x - w / 2 + .035, x + w / 2 - .035, h - .055, h - .028, z - l / 2 + .035, z + l / 2 - .035, 'walnut', .008)
    for q in (-1.75, 0, 1.75):
        rbox(x - .34, x + .34, 0, .016, z + q - .17, z + q + .17, 'bronze', .003)
        for s in (-1, 1): mesh_blade(x, z + q, s, h - .055)
def mesh_blade(x, z, s, h):
    P = [[(x + s * (.30 - .20 * math.sin(math.pi * j / 10) ** 1.2) + a * .012, .016 + (h - .016) * j / 10, z + b * (.14 - .02 * math.sin(math.pi * j / 10))) for j in range(11)] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; o = grid(P, 'bronze', True)
    for f in o.data.polygons: f.use_smooth = True
def floorlamp(x, z, h=1.55):
    turnedr(((.001, 0), (.14, 0), (.145, .008), (.14, .02), (.03, .026), (.014, .034)), x, z, 'brass', 36); _tubeg([(x, .02, z), (x, h - .1, z)], .009, 'brass', 12); shade(x, h - .16, z, .21, .17, .27)
def shade(x, y, z, r0, r1, h):
    P = [[(x + math.cos(a) * (r0 + (r1 - r0) * t + q), y + h * t, z + math.sin(a) * (r0 + (r1 - r0) * t + q)) for t, q in ((0, -.003), (0, 0), (.33, 0), (.66, 0), (1, 0), (1, -.003))] for a in [math.tau * i / 40 for i in range(40)]]; grid(P, 'shade', True)
    for t, r in ((0, r0), (1, r1)): _tubeg([(x + math.cos(a) * r, y + h * t, z + math.sin(a) * r) for a in [math.tau * i / 40 for i in range(41)]], .0025, 'brass', 5)
    ball(x, y + h * .45, z, .035, 'bulb', 14); _tubeg([(x - r1, y + h - .01, z), (x + r1, y + h - .01, z)], .002, 'brass', 5)
def pendant(x, z, y, top):
    """A spun bronze shade on its cord over a table."""
    _tubeg([(x, y + .2, z), (x, top, z)], .0028, 'black', 6); turnedr(((.05, top - .022), (.052, top - .004), (.001, top - .002)), x, z, 'bronze', 24)
    turnedr(((.001, y + .245), (.018, y + .24), (.022, y + .19), (.05, y + .175), (.12, y + .13), (.175, y + .06), (.195, y), (.191, y), (.17, y + .058), (.115, y + .125), (.045, y + .168)), x, z, 'bronze', 44); ball(x, y + .085, z, .042, 'bulb', 18)
def drapes(ax, at, a, b, y0, y1, k='curtain', seed=0, full=2.1, deep=.075):
    """A curtain with real fullness: folds of uneven width that run from its heading to the floor, open a little and shift on the way down, the hem turned up."""
    rn = random.Random(seed); L = b - a; nf = max(3, round(L / .115)); m = nf * 7; e = [rn.uniform(.75, 1.25) for _ in range(nf + 1)]; ph = rn.uniform(0, 6); c = [0]
    for i in range(nf): c.append(c[-1] + e[i])
    P = []
    for i in range(m + 1):
        t = i / m * nf; j = min(nf - 1, int(t)); f = t - j; s0 = (c[j] + e[j] * f) / c[-1]; row = []
        for q in range(15):
            v = q / 14; down = 1 - v; amp = deep * (.62 + .38 * down ** .6) * (.8 + .35 * math.sin(j * 2.1 + ph)) ; w = math.sin(f * math.tau); w = math.copysign(abs(w) ** .75, w); sway = .018 * math.sin(v * 3.1 + j * .9 + ph) * math.sin(math.pi * v) + .006 * math.sin(v * 9 + j * 2.7)
            u = a + L * s0 + .30 * L / nf * math.sin(f * 2 * math.tau) * .35 * (.5 + down * .5) + sway * .7; o = at + amp * w * .5 + sway + .012 * down * math.sin(j * 1.3 + ph); y = y0 + (y1 - y0) * v
            row.append((u, y, o) if ax == 'x' else (o, y, u))
        P.append(row)
    return grid(P, k)
def rail_curtain(ax, at, a, b, y):
    pts = [(a, y, at), (b, y, at)] if ax == 'x' else [(at, y, a), (at, y, b)]; _tubeg(pts, .014, 'bronze', 12); [ball(*p, .024, 'bronze', 14) for p in pts]
def carpet(x0, x1, z0, z1, k, line=None, seed=0):
    """A wool rug 14 mm thick: soft edges, never quite flat."""
    n, m = max(8, int((x1 - x0) / .3)), max(8, int((z1 - z0) / .3)); rn = random.Random(seed); ph = [rn.uniform(0, 6) for _ in range(4)]; P = []; X = [0, .012 / (x1 - x0)] + [i / n for i in range(1, n)] + [1 - .012 / (x1 - x0), 1]; Z = [0, .012 / (z1 - z0)] + [i / m for i in range(1, m)] + [1 - .012 / (z1 - z0), 1]
    for i, u in enumerate(X):
        P.append([(x0 + (x1 - x0) * u + (.004 * math.sin(v * 23 + ph[2]) if i in (0, len(X) - 1) else 0), (.0012 if i in (0, len(X) - 1) or j in (0, len(Z) - 1) else .014 + .0016 * math.sin(u * 9 + ph[0]) * math.sin(v * 11 + ph[1])), z0 + (z1 - z0) * v + (.004 * math.sin(u * 27 + ph[3]) if j in (0, len(Z) - 1) else 0)) for j, v in enumerate(Z)])
    o = grid(P, k); o.data.flip_normals() if o.data.polygons[len(o.data.polygons) // 2].normal.z < 0 else None
    if line:
        for d, w in ((.16, .012), (.2, .004)):
            for a in ((x0 + d, x1 - d, z0 + d, z0 + d + w), (x0 + d, x1 - d, z1 - d - w, z1 - d), (x0 + d, x0 + d + w, z0 + d, z1 - d), (x1 - d - w, x1 - d, z0 + d, z1 - d)): slab(S(), a[0], a[1], .0135, .0168, a[2], a[3], line)
    return o

# --- the grand piano ---
def grand(x, z, yaw):
    """2.1 x 1.5 m, black lacquer, its lid up; keys to +z, bed 0.62 to 0.72, keys' top 0.755 (js/lapenthouseuse.js)."""
    with Put(x, 0, z, yaw):
        out = smoothpts([(-.75, 0, .60), (-.75, 0, .1), (-.75, 0, -.5), (-.75, 0, -1.15), (-.70, 0, -1.36), (-.52, 0, -1.47), (-.28, 0, -1.46), (-.06, 0, -1.33), (.10, 0, -1.08), (.26, 0, -.80), (.46, 0, -.58), (.64, 0, -.42), (.735, 0, -.2), (.75, 0, .05), (.75, 0, .60)], 72); n = len(out)
        def ring(P, y0, y1, k, inset=0.0, cap=None):
            C = Vector((0, 0, -.35)); Q = []
            for i, p in enumerate(P):
                a, b = Vector(P[max(0, i - 1)]), Vector(P[min(n - 1, i + 1)]); t = (b - a).normalized(); nn = Vector((-t.z, 0, t.x)); nn = nn if nn.dot(C - Vector(p)) > 0 else -nn; Q.append(tuple(Vector(p) + nn * inset))
            return Q
        inn = ring(out, 0, 0, 0, .035); R = []
        for p, q in zip(out, inn): R.append([(p[0], .615, p[2]), (p[0], .62, p[2]), (p[0], .945, p[2]), (p[0] * .3 + p[0] * .7, .952, p[2]), (q[0], .952, q[2]), (q[0], .945, q[2]), (q[0], .80, q[2])])
        grid(R, 'piano')
        def lidof(P, y0, y1, k): m = len(P); return mesh(S(), [(p[0], y, p[2]) for y in (y0, y1) for p in P], [tuple(range(m)), tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], k)
        lidof(out, .60, .62, 'piano'); inn2 = [p for p in inn if p[2] < .1]; lidof([(-.713, 0, .1)] + inn2 + [(.713, 0, .1)], .83, .838, 'soundboard')
        # the iron frame, painted gold, and the strings over it
        for a, b in (((-.70, -1.1), (.70, .02)), ):
            pass
        rbox(-.71, .71, .845, .87, -.06, .08, 'castgold', .006)
        for i in range(5): xx = -.62 + i * .3; ends = -1.36 + max(0, xx + .35) * 1.05; taper((xx, .862, .0), (xx - .05, .862, ends + .06), .018, .03, 'castgold', .003)
        for i in range(46): xx = -.68 + i * .0297; ze = min(-.3, -1.38 + max(0, xx + .45) * .98); _wire((xx, .885, .05), (xx - .03, .885, ze))
        for i in range(44): cyl(S(), .0035, .87, .895, -.66 + i * .0302, .055 + .012 * (i % 2), 'steel', 5)
        # keys
        rbox(-.75, .75, .62, .70, .58, .87, 'piano', .006); 
        for a in (-1, 1): rbox(*sorted((a * .75, a * .665)), .70, .80, .60, .87, 'piano', .012, 2)
        rbox(-.665, .665, .70, .712, .60, .862, 'black', .001); kw = 1.226 / 52
        for i in range(52): u = -.613 + i * kw; rbox(u + .0006, u + kw - .0006, .712, .7535, .705, .853, 'ivory', .0012)
        for o_ in range(8):
            for j in (0, 2, 3, 5, 6):
                u = -.613 + (o_ * 7 + j + 1) * kw
                if u < .6: rbox(u - .0055, u + .0055, .745, .7655, .705, .803, 'piano', .0018)
        for a in (-1, 1): rbox(*sorted((a * .613, a * .664)), .712, .755, .70, .853, 'piano', .003)
        rbox(-.665, .665, .755, .765, .695, .704, 'rugred', .0005); P = [[(u, .765 + .165 * math.sin(t * math.pi / 2), .698 - .05 * (1 - math.cos(t * math.pi / 2)) - .0 * t) for t in [j / 6 for j in range(7)]] for u in (-.664, .664)]; grid(P, 'piano', thick=.012)
        rbox(-.75, .75, .93, .952, .30, .645, 'piano', .005, 2)
        # music desk with a sheet on it
        with_desk = lean3(rbox(-.36, .36, .955, 1.21, .235, .247, 'piano', .004), 14, .955, .24); rbox(-.36, .36, .952, .962, .245, .30, 'piano', .003)
        for a in (-.115, .115): lean3(rbox(a - .105, a + .105, .966, 1.245, .249, .2505, 'sheet', .0002), 14, .955, .24)
        # the lid on its prop, the front part folded over
        lid = [p for p in out if p[2] < .3]; lid = [(-.75, 0, .3)] + lid + [(.75, 0, .3)]; lid = [(p[0] * 1.012, 0, p[2] * 1.008) for p in lid]; m = len(lid); o = lidof(lid, .958, .977, 'piano'); T = Matrix.Translation(Vector(kb._g2b(-.76, .958, 0))) @ Matrix.Rotation(-math.radians(37), 4, 'Y') @ Matrix.Translation(-Vector(kb._g2b(-.76, .958, 0))); bpy.context.view_layer.update(); o.data.transform(T)
        md = o.modifiers.new('b', 'BEVEL'); md.width = .004; md.limit_method = 'ANGLE'; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
        taper((.66, .94, -.25), (.355, 1.80, -.25), .018, .018, 'piano')
        # legs, casters, the lyre with its pedals
        for px, pz in ((-.60, .44), (.60, .44), (-.32, -1.08)):
            rbox(px - .075, px + .075, .57, .615, pz - .075, pz + .075, 'piano', .006); turnedr(((.062, .57), (.058, .52), (.044, .47), (.05, .44), (.04, .30), (.032, .14), (.036, .10), (.026, .085)), px, pz, 'piano', 28); turnedr(((.026, .086), (.024, .06), (.012, .055)), px, pz, 'brass', 20); kb.cyl(S(), .029, .016, px, .029, pz, M('brass'), verts=22, axis='x')
        for a in (-1, 1): taper((a * .05, .13, .30), (a * .085, .60, .30), .022, .028, 'piano')
        rbox(-.12, .12, .085, .135, .24, .36, 'piano', .008)
        for a in (-1, 0, 1): rbox(a * .055 - .012, a * .055 + .012, .095, .104, .35, .455, 'brass', .003)
        # the bench: buttoned leather
        with Put(0, 0, 1.30, 0):
            rbox(-.42, .42, .36, .42, -.17, .17, 'piano', .005); cushion((0, .452, 0), .86, .36, .085, 'blackhide', 90, seed=1, fill=4, side=.05, piping='blackhide', soft=2)
            for a in (-1, 1):
                for b in (-1, 1): taper((a * .375, 0, b * .135), (a * .375, .36, b * .135), .03, .045, 'piano')
def _wire(a, b):
    mesh(S(), [a, b, (b[0] + .0016, b[1], b[2]), (a[0] + .0016, a[1], a[2])], [(0, 1, 2, 3)], 'steel')
def lean3(o, deg, y, z):
    return furn.lean(o, deg, y, z)

# --- light of the future (Jeremiah, 2026-12-30: "Use futuristic chandeliers and lighting"): thin bodies of black and champagne metal, light only as lines ---
GLOWS = []   # (what each lamp throws for the bake: (x, y, z), watts, radius, 'POINT' or 'SPOT', cone; salon.py hands them to bake.py)
def glow(x, y, z, w, r=.05, kind='POINT', cone=120): GLOWS.append([[x, y, z], w, r, kind, cone])
def band(pts, ups, w, h, closed=True, body='champagne'):
    """A light profile along points: a metal back w wide and h high, its under and inner sides one even line of light. ups: which way is up at each point."""
    Q = [Vector(p) for p in pts]; n = len(Q); A, B = [], []
    for i, p in enumerate(Q):
        t = (Q[(i + 1) % n] - Q[i - 1]) if closed else (Q[min(n - 1, i + 1)] - Q[max(0, i - 1)]); t = t.normalized(); u = Vector(ups[i] if isinstance(ups, list) else ups); s = t.cross(u).normalized(); u = s.cross(t).normalized(); a, b = s * (w / 2), u * (h / 2)
        A.append([tuple(q) for q in (p - a * .86 - b, p - a - b, p - a + b, p + a + b, p + a - b, p + a * .86 - b)]); B.append([tuple(q) for q in (p + a * .86 - b * .97, p - a * .86 - b * .97)])
    for R_, k in ((A, body), (B, 'led')):
        o = grid(R_, k, closed); o['open'] = 1; f = o.data.polygons[2 if k == body else 0]; c = f.center; q = min((Vector(kb._g2b(*v)) for v in Q), key=lambda v: (v - c).length)
        if f.normal.dot(c - q) < 0: o.data.flip_normals()
def ringlight(x, y, z, r, tilt, turn, top, watts, w=.034, h=.05, n=84):
    """A floating ring r round, tilted, on three wires as thin as hairs."""
    T = Matrix.Rotation(turn, 3, 'Y') @ Matrix.Rotation(tilt, 3, 'X'); C = Vector((x, y, z)); up = tuple(T @ Vector((0, 1, 0))); P = [tuple(C + T @ Vector((math.cos(a) * r, 0, math.sin(a) * r))) for a in [math.tau * i / n for i in range(n)]]; band(P, up, w, h)
    for i in range(3): a = math.tau * (i + .25) / 3; p = C + T @ Vector((math.cos(a) * r, h / 2, math.sin(a) * r)); taper(tuple(p), (x + (p.x - x) * .25, top, z + (p.z - z) * .25), .0022, .0022, 'black', .0002)
    for i in range(8): a = math.tau * i / 8; p = C + T @ Vector((math.cos(a) * r, -h, math.sin(a) * r)); glow(*p, watts / 8, .05)
def rose(x, z, top, r=.16): turnedr(((.001, top - .03), (r * .94, top - .03), (r, top - .024), (r, top - .001)), x, z, 'champagne', 40)
def orbit(x, z, y, top, size=1.0, turn=0):
    """The salon's chandelier: four rings through each other round a small bright core, 2.6 m across."""
    rose(x, z, top); w = 300 * size
    for r, t, a, d, q in ((1.3, .20, 0, 0, .34), (.98, -.42, 1.1, .16, .27), (.68, .62, 2.3, .05, .22), (.40, -.25, 3.9, -.22, .17)): ringlight(x, y + d * size, z, r * size, t, a + turn, top, w * q)
def ribbon_light(x, z, y, top, l=3.7):
    """A band of light that turns over once on its way down the table."""
    n = 110; P, U = [], []
    for i in range(n):
        t = i / (n - 1); a = math.tau * t * 1.0; P.append((x + .13 * math.sin(a * 1.5), y + .11 * math.sin(a * 2 + .6), z - l / 2 + l * t)); U.append((math.sin(math.sin(a) * .75), math.cos(math.sin(a) * .75), 0))
    band(P, U, .075, .018, False); T_ = []
    for i in range(n): t = (Vector(P[min(n - 1, i + 1)]) - Vector(P[max(0, i - 1)])).normalized(); q = t.cross(Vector(U[i])).normalized(); u = q.cross(t); T_.append([tuple(Vector(P[i]) + q * e + u * .0105) for e in (-.032, .032)])
    grid(T_, 'led')['open'] = 1   # (it glows on both its faces: it turns over on its way)
    for t in (.12, .38, .62, .88): i = int(t * (n - 1)); taper((P[i][0], P[i][1] + .008, P[i][2]), (P[i][0], top, P[i][2]), .0022, .0022, 'black', .0002)
    rbox(x - .03, x + .03, top - .025, top - .001, z - l * .42, z + l * .42, 'champagne', .004)
    for i in range(9): j = int((i + .5) / 9 * (n - 1)); glow(P[j][0], P[j][1] - .06, P[j][2], 13, .05, 'SPOT', 150)
def cascade(x, z, y0, y1, top, r=.34, n=30):
    """Rods of clear light down the middle of the stair, turning with it."""
    turnedr(((.001, top - .03), (r + .05, top - .03), (r + .06, top - .02), (r + .06, top - .001)), x, z, 'champagne', 48)
    for i in range(n):
        t = i / (n - 1); a = -t * math.tau * 2.4; q = r * (.55 + .45 * ((i * 7) % 5) / 4); l = .55 + .35 * ((i * 3) % 4) / 3; y = y1 - (y1 - y0 - l) * t; px, pz = x + math.cos(a) * q, z + math.sin(a) * q
        turnedr(((.001, y - l), (.011, y - l + .004), (.013, y - l + .02), (.013, y - .05), (.001, y - .05)), px, pz, 'led', 10); turnedr(((.0145, y - .055), (.0145, y), (.001, y + .004)), px, pz, 'champagne', 10); taper((px, y, pz), (px, top, pz), .0018, .0018, 'black', .0002); i % 3 or glow(px, y - l / 2, pz, 17, .05)
def halo(x, z, y, top, r=.27, watts=34):
    """A slim halo over the kitchen's island, its light straight down."""
    rose(x, z, top, .05); P = [(x + math.cos(a) * r, y, z + math.sin(a) * r) for a in [math.tau * i / 56 for i in range(56)]]; band(P, (0, 1, 0), .026, .03)
    for i in range(3): a = math.tau * i / 3; taper((x + math.cos(a) * r, y + .014, z + math.sin(a) * r), (x, top - .02, z), .002, .002, 'black', .0002)
    glow(x, y - .05, z, watts, .2, 'SPOT', 140)
def lightline(P, x0, x1, z0, z1, y, r=.6, w=.05, watts=60):
    """A line of light let into the ceiling, a long loop with round corners."""
    was = furn.S; furn.S = P; L = []
    for cx, cz, a0 in ((x1 - r, z1 - r, 0), (x0 + r, z1 - r, 90), (x0 + r, z0 + r, 180), (x1 - r, z0 + r, 270)): L += [(cx + math.cos(math.radians(a0 + a)) * r, y, cz + math.sin(math.radians(a0 + a)) * r) for a in range(0, 91, 10)]
    n = len(L); A, B = [], []
    for i in range(n):
        p = Vector(L[i]); t = (Vector(L[(i + 1) % n]) - Vector(L[i - 1])).normalized(); s = t.cross(Vector((0, 1, 0))); A.append([tuple(p + s * q + Vector((0, d, 0))) for q, d in ((-w / 2, -.003), (w / 2, -.003))]); B.append([tuple(p + s * q + Vector((0, d, 0))) for q, d in ((-w / 2 - .006, 0), (-w / 2 - .006, -.004), (-w / 2, -.004), (-w / 2, -.003))]); B[-1] += []
    o = grid(A, 'led', True); o['open'] = 1; o.data.flip_normals() if o.data.polygons[0].normal.z > 0 else None; grid(B, 'champagne', True)['open'] = 1; grid([[tuple(Vector(q) + (Vector(L[i]) - (Vector(b[1]) + Vector(b[0])) / 2) * 0) for q in b] for i, b in enumerate(A)], 'led', True) if 0 else None
    long_ = 2 * (x1 - x0 + z1 - z0); m = int(long_ / 1.3); step = [sum((Vector(L[(j + 1) % n]) - Vector(L[j])).length for j in range(i)) for i in range(n)]
    for i in range(m):
        d = (i + .5) / m * step[-1]; j = max(j for j in range(n) if step[j] <= d); e = (Vector(L[(j + 1) % n]) - Vector(L[j])); q = Vector(L[j]) + e.normalized() * (d - step[j]); glow(q.x, q.y - .10, q.z, watts * long_ / m / 50, .06, 'SPOT', 165)
    furn.S = was
def ringlamp(x, y, z, h=1.6, r=.24, turn=0, watts=20):
    """A floor or table lamp: a ring of light standing on edge on a slim stem and a stone foot."""
    f = r * .62; turnedr(((.001, y), (f, y), (f, y + .022), (f * .95, y + .028), (.001, y + .028)), x, z, 'viola', 40); c, s = math.cos(turn), math.sin(turn); cy = y + h - r; _tubeg([(x, y + .02, z), (x, cy - r, z)], .008, 'champagne', 10); n = 60
    P = [(x + math.cos(a) * r * c, cy + math.sin(a) * r, z + math.cos(a) * r * s) for a in [math.tau * i / n for i in range(n)]]; U = [(-(p[0] - x), -(p[1] - cy), -(p[2] - z)) for p in P]; band(P, [tuple(-q for q in u) for u in U], .03, .022); glow(x, cy, z, watts, r * .6)
