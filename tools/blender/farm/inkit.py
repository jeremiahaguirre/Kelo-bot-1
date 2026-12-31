# Farm interiors kit (headless Blender 4.x; original work, CC0): many small real parts, joined as they are made, one
# mesh per node and material, every part with its own texture coordinates in metres of the real material (js/surfaces.js
# SURFACES tile), grain along the part, its own piece of the picture. A material is named "<surface>.<tag>": the game
# takes surfaceMaterial('<surface>', colour) for it (js/farmmodels.js farmGlbMat), "own.<tag>" keeps the file's.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
from fkit import FY, OUT, empty, export, mat, reset  # noqa: F401
TILE = dict(pine=1, oak=1, plywood=.5, paintedwood=.4, galvanised=.16, steel=.14, castiron=.06, machined=.14, paint=.05, plastic=.04, rubber=.1,
            concrete=3, stone=1, straw=.5, rope=.1, kraft=.12, canvas=.27, treadplate=.16, brass=.14, terracotta=.12)
R = random.Random(7)
_buf, _surf = {}, {}

def M(surface, tag, rgb, metal=0.0, rough=.7, **k):
    n = surface + '.' + tag
    _surf[n] = surface
    mat(n, rgb, metal, rough, **k)
    return n

_solids = []
FIXED = {}   # node: its bounds as given (x0, x1, z0, z1), joined with nothing: a shower he goes into is no closed box
def _solid(node, m, verts):
    """what a walker 1 m high meets of this part, 0.23 to 1.05 m over the floor: its bounds in plan (moving doors have their own shape)"""
    if node.startswith(('door__', 'stock__', 'tool__', 'fit__shade')) or _surf.get(m) in ('straw', 'rope'): return   # (nor loose straw or a rope; the bales are laid out by the game)
    if node in FIXED: return
    X, Y_, Z = zip(*[tuple(v) for v in verts])
    if max(Y_) > FY + .23 and min(Y_) < FY + 1.05: _solids.append([min(X), max(X), min(Z), max(Z), 1 if node.startswith(('walls__b_long', 'walls__c_', 'walls__d_end')) else 0])
def solids():
    """the parts' bounds joined where one box covers two without taking in more than 0.03 m2 of free floor"""
    L = [b for b in _solids]; area = lambda b: (b[1] - b[0]) * (b[3] - b[2])
    changed = True
    while changed:
        changed = False; out = []
        for b in sorted(L, key=area, reverse=True):
            for q in out:
                if q[4] != b[4]: continue
                u = [min(q[0], b[0]), max(q[1], b[1]), min(q[2], b[2]), max(q[3], b[3]), q[4]]
                over = max(0, min(q[1], b[1]) - max(q[0], b[0])) * max(0, min(q[3], b[3]) - max(q[2], b[2]))
                if area(u) - area(q) - area(b) + over < (.12 * max(u[1] - u[0], u[3] - u[2]) if q[4] else .03) and max(q[0], b[0]) - min(q[1], b[1]) < .3 and max(q[2], b[2]) - min(q[3], b[3]) < .3: q[:] = u; changed = True; break
            else: out.append(list(b))
        L = out
    return [[round((b[0] + b[1]) / 2, 3), round((b[2] + b[3]) / 2, 3), round((b[1] - b[0]) / 2, 3), round((b[3] - b[2]) / 2, 3), b[4]] for b in L + [[*b, 0] for q in FIXED.values() for b in q]]

def add(node, m, verts, faces, uvs, smooth=False):
    """verts [(x,y,z)] game frame metres, faces index lists (counter-clockwise from outside), uvs one list a face, in metres"""
    b = _buf.setdefault((node, m), dict(v=[], f=[], u=[], s=[], part=[])); b['part'] += [len(b['v'])] * len(faces)   # (which part a face is of: its first corner)
    o = len(b['v'])
    _solid(node, m, verts)
    b['v'] += [tuple(v) for v in verts]
    t = TILE.get(_surf.get(m), 1)
    for f, u in zip(faces, uvs):
        b['f'].append([i + o for i in f]); b['u'] += [(p[0] / t, p[1] / t) for p in u]; b['s'].append(smooth)

def rotm(rot):
    return Matrix.Rotation(rot[0], 3, 'X') @ Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[2], 3, 'Z') if rot else Matrix.Identity(3)

_F = [([1, 2, 6, 5], 0), ([0, 4, 7, 3], 0), ([3, 7, 6, 2], 1), ([0, 1, 5, 4], 1), ([4, 5, 6, 7], 2), ([0, 3, 2, 1], 2)]
def box(node, m, size, at, rot=None, jitter=0, mtx=None):
    sx, sy, sz = (s / 2 for s in size)
    P = [Vector(p) for p in [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz), (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]]
    L = max(range(3), key=lambda i: size[i])
    ou, ov = R.random() * 3, R.random() * 3
    q = mtx if mtx is not None else rotm(rot); at = Vector(at)
    uv = []
    for f, ax in _F:
        o = [i for i in range(3) if i != ax]
        a = L if L in o else o[0]; b = [i for i in o if i != a][0]
        uv.append([(P[i][a] + ou, P[i][b] + ov + ax * .37) for i in f])
    add(node, m, [q @ p + at for p in P], [f for f, _ in _F], uv)

def beam(node, m, a, b, w, h, up=(0, 1, 0)):
    """a timber w wide, h high from a to b"""
    a, b = Vector(a), Vector(b); d = b - a; x = d.normalized(); u = Vector(up)
    if abs(x.dot(u)) > .99: u = Vector((1, 0, 0))
    z = x.cross(u).normalized(); y = z.cross(x)
    box(node, m, (d.length, h, w), (a + b) / 2, mtx=Matrix((x, y, z)).transposed())

def _ring(c, x, y, r, n):
    return [c + x * (math.cos(i / n * math.tau) * r) + y * (math.sin(i / n * math.tau) * r) for i in range(n)]

def pipe(node, m, pts, r, n=8, bend=0, caps=True, closed=False):
    """a round bar or tube through points; bend: radius of its corners"""
    P = [Vector(p) for p in pts]
    if bend and len(P) > 2:
        Q = [P[0]]
        for i in range(1, len(P) - 1):
            a, c, b = P[i - 1], P[i], P[i + 1]; k = min(bend, (a - c).length * .49, (b - c).length * .49)
            s, e = c + (a - c).normalized() * k, c + (b - c).normalized() * k
            Q += [s.lerp(c, t).lerp(c.lerp(e, t), t) for t in (0, .25, .5, .75, 1)]
        P = Q + [P[-1]]
    V, F, U = [], [], []; ln = 0; prev = None
    for i, p in enumerate(P):
        d = ((P[i + 1] - p).normalized() if i + 1 < len(P) else Vector()) + ((p - P[i - 1]).normalized() if i else Vector()); d.normalize()
        u = prev if prev else (Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0)))
        x = d.cross(u).normalized(); y = x.cross(d).normalized(); prev = y
        V += _ring(p, x, y, r, n)
        if i:
            l2 = ln + (p - P[i - 1]).length; o = (i - 1) * n; c = math.tau * r
            for j in range(n):
                k = (j + 1) % n
                F.append([o + j, o + k, o + n + k, o + n + j]); U.append([(ln, j / n * c), (ln, (j + 1) / n * c), (l2, (j + 1) / n * c), (l2, j / n * c)])
            ln = l2
    add(node, m, V, [f[::-1] for f in F], [u[::-1] for u in U], True)
    if caps:
        for o, rev in ((0, False), ((len(P) - 1) * n, True)):
            f = list(range(n)); f = f if not rev else f[::-1]
            add(node, m, V[o:o + n], [f], [[(math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r) for i in f]])

def lathe(node, m, prof, at, n=16, axis='y', smooth=True, mtx=None):
    """prof [(radius, height)] bottom to top, turned round `axis` at `at`"""
    q = mtx if mtx is not None else {'y': Matrix.Identity(3), 'x': rotm((0, 0, -math.pi / 2)), 'z': rotm((math.pi / 2, 0, 0))}[axis]; at = Vector(at)
    V = [q @ Vector((math.cos(i / n * math.tau) * r, h, math.sin(i / n * math.tau) * r)) + at for r, h in prof for i in range(n)]
    F, U = [], []; ln = 0
    for k in range(len(prof) - 1):
        l2 = ln + math.dist(prof[k], prof[k + 1]); c = math.tau * max(r for r, _ in prof)
        for j in range(n):
            e = (j + 1) % n
            F.append([k * n + j, (k + 1) * n + j, (k + 1) * n + e, k * n + e]); U.append([(j / n * c, ln), (j / n * c, l2), ((j + 1) / n * c, l2), ((j + 1) / n * c, ln)])
        ln = l2
    add(node, m, V, F, U, smooth)

def torus(node, m, at, r, tube, axis='y', n=18, k=6, a0=0, a1=math.tau):
    q = {'y': Matrix.Identity(3), 'x': rotm((0, 0, math.pi / 2)), 'z': rotm((math.pi / 2, 0, 0))}[axis]; c = Vector(at)
    steps = max(3, int(n * (a1 - a0) / math.tau))
    pipe(node, m, [c + q @ Vector((math.cos(a0 + (a1 - a0) * i / steps) * r, 0, math.sin(a0 + (a1 - a0) * i / steps) * r)) for i in range(steps + 1)], tube, k, caps=a1 - a0 < math.tau - .01)

def _hay(p, size, at, cols, groove=.011):
    """a point of a bale's skin: p in -0.5..0.5; uneven, its edges rounded, pressed in where a twine goes round it"""
    h = math.sin(p[0] * 91.7 + p[1] * 47.3 + p[2] * 63.1 + at.x * 7 + at.z * 5 + at.y * 3) * .5
    edge = sum(abs(abs(c) - .5) < 1e-6 for c in p); k = 1 - (.03 if edge >= 2 else 0) + h * .022
    v = [p[c] * size[c] * k for c in range(3)]
    if any(abs(p[0] - c) < 1e-6 for c in cols):
        v[0] = p[0] * size[0]
        for c in (1, 2): v[c] -= math.copysign(groove, v[c]) if abs(p[c]) > .49 else 0
    return Vector(v)
def bale(node, m, twine, at, size=(.9, .36, .46), turn=0, tilt=0):
    """a small square bale (90 x 46 x 36 cm): packed, a little uneven, two twines lying in the hay"""
    q = rotm((0, turn, tilt)); at = Vector(at); T = (-.2 / size[0], .2 / size[0]); w = .032 / size[0]
    G = ([-.5] + [t + d for t in T for d in (-w, 0, w)] + [.5], [-.5, .5], [-.5, 0, .5])
    for ax in range(3):
        a, b = [i for i in range(3) if i != ax]; A, B = G[a], G[b]
        for s in (-1, 1):
            V, F, U = [], [], []
            for x in A:
                for y in B:
                    p = [0, 0, 0]; p[ax] = s * .5; p[a] = x; p[b] = y; V.append(q @ _hay(p, size, at, T) + at)
            ou, ov = R.random(), R.random(); w_ = len(B)
            for i in range(len(A) - 1):
                for j in range(len(B) - 1):
                    f = [i * w_ + j, (i + 1) * w_ + j, (i + 1) * w_ + j + 1, i * w_ + j + 1]
                    u = [(x * size[a] + ou, y * size[b] + ov) for x, y in ((A[i], B[j]), (A[i + 1], B[j]), (A[i + 1], B[j + 1]), (A[i], B[j + 1]))]
                    if (s > 0) == (ax == 1): f, u = f[::-1], u[::-1]
                    F.append(f); U.append(u)
            add(node, m, V, F, U)
    # each twine a flat band 7 mm wide on the bottom of its groove, 1.5 mm proud of it, round the corners with it
    for t in T:
        ring = [_hay((t, y, z), size, at, T) for y, z in ((-.5, -.5), (-.5, 0), (-.5, .5), (.5, .5), (.5, 0), (.5, -.5))]
        ring = [p + Vector((0, math.copysign(.0015, p.y), math.copysign(.0015, p.z) if abs(p.z) > .1 else 0)) for p in ring]
        V = [q @ (p + Vector((d, 0, 0))) + at for p in ring for d in (-.0035, .0035)]; n = len(ring)
        F = [[2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n)] for i in range(n)]
        add(node, twine, V, F, [[(0, 0), (.007, 0), (.007, .3), (0, .3)]] * n)
def flake(node, m, at, size=(.15, .36, .46), seed=1):
    """one of the six slabs a bale falls apart into once its strings are off: loose at its edges, stalks sticking out"""
    r = random.Random(seed); at = Vector(at); n = (2, 3, 4)
    J = lambda p: Vector([p[c] * size[c] * (1 + .10 * math.sin(p[0] * 31 + p[1] * 57 + p[2] * 83 + c * 2.1 + seed)) for c in range(3)]) + at
    for ax in range(3):
        a, b = [i for i in range(3) if i != ax]
        for s in (-1, 1):
            V, F, U = [], [], []
            for i in range(n[a] + 1):
                for j in range(n[b] + 1): p = [0, 0, 0]; p[ax] = s * .5; p[a] = i / n[a] - .5; p[b] = j / n[b] - .5; V.append(J(p))
            w = n[b] + 1
            for i in range(n[a]):
                for j in range(n[b]):
                    f = [i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1]; u = [(x / n[a] * size[a], y / n[b] * size[b]) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                    if (s > 0) == (ax == 1): f, u = f[::-1], u[::-1]
                    F.append(f); U.append(u)
            add(node, m, V, F, U, True)
    for _ in range(26):
        p = Vector((r.uniform(-.5, .5) * size[0], size[1] * r.uniform(.2, .5), r.choice((-.5, .5)) * size[2] * r.uniform(.7, 1))) + at; t = r.random() * math.tau; l = r.uniform(.06, .16)
        beam(node, m, p, p + Vector((math.cos(t) * l, r.uniform(-.02, .07), math.sin(t) * l)), .005, .003)

def litter(node, m, x0, x1, z0, z1, y, h, step=.22, seed=0, blades=30, blade_m=None):
    """loose straw lying from its edge up to h, uneven, blades sticking out"""
    nx, nz = max(2, round((x1 - x0) / step)), max(2, round((z1 - z0) / step)); r = random.Random(seed)
    def H(i, j):
        e = min(i, nx - i, j, nz - j)
        return 0 if e == 0 else h * (.55 + .45 * math.sin(i * 1.7 + seed) * math.cos(j * 1.3 + seed * 2) + r.random() * .35) * (.7 if e == 1 else 1)
    V = [(x0 + (x1 - x0) * i / nx + (r.uniform(-.3, .3) * step if 0 < i < nx else 0), y + max(0, H(i, j)), z0 + (z1 - z0) * j / nz + (r.uniform(-.3, .3) * step if 0 < j < nz else 0)) for i in range(nx + 1) for j in range(nz + 1)]
    w = nz + 1; F = [[i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j] for i in range(nx) for j in range(nz)]
    add(node, m, V, F, [[(V[k][0], V[k][2]) for k in f] for f in F], True)
    for _ in range(blades):
        x, z, a, l = r.uniform(x0, x1), r.uniform(z0, z1), r.random() * math.tau, r.uniform(.1, .28)
        yy = y + h * .75; e = .12 * l
        beam(node, blade_m or m, (x, yy, z), (x + math.cos(a) * l, yy + r.uniform(.0, .3) * l, z + math.sin(a) * l), .005, .003)

def bolt(node, m, at, axis='z', r=.018):
    lathe(node, m, [(0, 0), (r, 0), (r, .014), (0, .014)], at, 6, axis, False)

def pack(path, solid=()):
    """Smaller on the way to the player: places as 16-bit steps of the mesh's own size (under half a millimetre in a 30 m barn), normals as bytes, texture
    places as 16-bit steps with their size in extras.uv, short indexes (KHR_mesh_quantization). js/farmmodels.js farmGlbFloats makes them numbers again."""
    import json, struct
    import numpy as np
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); D = b[28 + n:]; A, W = J['accessors'], J['bufferViews']; out, views, accs = bytearray(), [], []
    def raw(i): a = A[i]; v = W[a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(D, {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    def acc(x, kind, target, ct, **k):
        while len(out) % 4: out.append(0)
        d = x.tobytes(); views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), 'target': target, **({'byteStride': x.strides[0]} if target == 34962 else {})}); out.extend(d)
        accs.append({'bufferView': len(views) - 1, 'componentType': ct, 'count': len(x), 'type': kind, **k}); return len(accs) - 1
    at = {q['mesh']: q for q in J['nodes'] if 'mesh' in q}
    for i, m in enumerate(J['meshes']):
        P = [raw(p['attributes']['POSITION']) for p in m['primitives']]; lo, hi = np.min([p.min(0) for p in P], 0), np.max([p.max(0) for p in P], 0); c, h = (lo + hi) / 2, float(max((hi - lo).max() / 2, 1e-4)); q = at[i]
        assert not any(k in q for k in ('translation', 'rotation', 'scale', 'matrix')), q
        q['translation'], q['scale'] = [float(v) for v in c], [h] * 3
        for p, pos in zip(m['primitives'], P):
            a = p['attributes']; uv = raw(a['TEXCOORD_0']); uv = uv - np.floor(uv.min(0)); s = float(max(np.abs(uv).max(), 1e-6)) / 32767; I = raw(p['indices']).ravel()
            X = np.zeros((len(pos), 4), '<i2'); X[:, :3] = np.round((pos - c) / h * 32767); N = np.zeros((len(pos), 4), 'i1'); N[:, :3] = np.round(raw(a['NORMAL']) * 127); T = np.round(uv / s).astype('<i2')
            short = len(pos) < 65535
            p['attributes'] = {'POSITION': acc(X, 'VEC3', 34962, 5122, normalized=True, min=[int(v) for v in X[:, :3].min(0)], max=[int(v) for v in X[:, :3].max(0)]), 'NORMAL': acc(N, 'VEC3', 34962, 5120, normalized=True), 'TEXCOORD_0': acc(T, 'VEC2', 34962, 5122)}
            p['indices'] = acc(I.astype('<u2' if short else '<u4'), 'SCALAR', 34963, 5123 if short else 5125); p['extras'] = {'uv': s}
    while len(out) % 4: out.append(0)
    J['accessors'], J['bufferViews'], J['buffers'] = accs, views, [{'byteLength': len(out)}]
    for k in ('extensionsUsed', 'extensionsRequired'): J[k] = sorted(set(J.get(k, [])) | {'KHR_mesh_quantization'})
    J['scenes'][0]['extras'] = {'solids': solid}   # (js/farm.js farmBuildingObstacles: [x, z, half width, half depth, wall] in metres)
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)); print('packed %s: %.0f KB' % (os.path.basename(path), os.path.getsize(path) / 1024))

# --- What a building shows from outside ------------------------------------------------------------------------------------------
# Every building with an inside goes through this before save(): its faces sorted into three, by the material's name.
#   "<surface>.<tag>"     seen from outside with its doors shut: always drawn, few and large
#   "<surface>.<tag>~h"   seen too, but small (nothing over 7 cm thick on its second side): brackets, bolts, handles; drawn from near
#   "<surface>.<tag>~i"   not seen from out there: frame, inner boards, the backs and edges of the boards; drawn with the inside only
# A face is seen when a straight line from it gets away over the ground without meeting another one (glass counts as shut: the game
# puts a dark pane there while the inside is not drawn). js/farminside.js farmInSplit takes them apart.
def wellington(node, m, sole, at=(0, 0, 0), h=.24, q=None, inside=None, n=18):
    """A rubber boot, its foot along z (0.25 long, 0.09 wide, after a real short farm boot), its leg over the origin, open at the top, a heel and a barred tread under it"""
    q = q if q is not None else Matrix.Identity(3); at = Vector(at)
    def ring(y, zb, zf, w, foot, grow=0.0):
        """one outline round it at height y: zb to zf along the foot, w half its width; foot 0 the leg (an oval), 1 the foot (wide at the ball, narrow at the heel)"""
        c, l, P = (zb + zf) / 2, (zf - zb) / 2 + grow, []
        for i in range(n):
            a = i / n * math.tau; sz, sx = math.cos(a), math.sin(a); e = 1 - .22 * foot; z = math.copysign(abs(sz) ** e, sz); x = math.copysign(abs(sx) ** e, sx); u = (z + 1) / 2
            P.append(q @ Vector((x * (w * (1 - foot * (.22 * (1 - u) ** 1.5 - .06 * math.sin(math.pi * min(1, u * 1.15)) * u)) + grow), y, c + z * l)) + at)
        return P
    def skin(mat, R, cap0=False, cap1=False):
        V = [p for r in R for p in r]; F, U, ln = [], [], 0
        for k in range(len(R) - 1):
            l2 = ln + (R[k + 1][0] - R[k][0]).length
            for j in range(n): e = (j + 1) % n; F.append([k * n + j, k * n + e, (k + 1) * n + e, (k + 1) * n + j]); U.append([(j / n * .3, ln), ((j + 1) / n * .3, ln), ((j + 1) / n * .3, l2), (j / n * .3, l2)])
            ln = l2
        for on, k in ((cap0, 0), (cap1, len(R) - 1)):
            if on: f = [k * n + j for j in range(n)]; f = f if k else f[::-1]; F.append(f); U.append([(V[i].x, V[i].z) for i in f])
        add(node, mat, V, F, U, True)
    H = h - .15
    # out from the sole, over the toe and the instep, up the leg to a rolled rim, over it and down inside
    O = [(.018, -.070, .172, .043, 1), (.030, -.073, .175, .0445, 1), (.043, -.073, .172, .0440, 1), (.055, -.072, .163, .0425, .95), (.066, -.071, .146, .0405, .85), (.076, -.069, .122, .0385, .7), (.087, -.067, .096, .0370, .5), (.100, -.064, .074, .0360, .3), (.118, -.060, .060, .0360, .12), (.15, -.056, .053, .0375, 0),
         (.15 + H * .5, -.057, .054, .0420, 0), (h - .013, -.059, .056, .0455, 0), (h - .011, -.062, .059, .0485, 0), (h - .003, -.062, .059, .0485, 0), (h, -.059, .056, .0455, 0), (h - .003, -.055, .052, .0415, 0), (.15 + H * .4, -.052, .049, .0375, 0), (.125, -.050, .050, .0320, 0), (.085, -.055, .080, .0320, .4)]
    skin(m, [ring(*r) for r in O])
    skin(inside or sole, [ring(.086, -.056, .082, .0325, .4), ring(.0855, -.03, .05, .015, .4)], cap1=True)
    skin(sole, [ring(.0215, -.071, .173, .0435, 1, .0035), ring(.0105, -.071, .173, .0435, 1, .0035)], True, True)   # the welt all round
    skin(sole, [ring(.0110, -.072, -.012, .0350, .0, .002), ring(0, -.071, -.014, .0340, .0, .001)], True, True)      # the heel's block
    skin(sole, [ring(.0110, .030, .172, .0405, .5, .002), ring(.0045, .032, .170, .0395, .5, .001)], True, True)       # the ball of it, off the ground by its bars
    for k in range(5): w = (.062, .074, .078, .074, .056)[k]; box(node, sole, (w, .0046, .012), at + q @ Vector((0, .0023, .048 + k * .025)), mtx=q)


def outside(rays=72, small=.07, extra=0, skip=('fit__shade',), near=('castiron',), never=('pine', 'paint.', 'stone.floor'), eaves={'pine.timber': 'paintedwood.purlin', 'paint.under': 'paintedwood.soffit'}):   # near: always a small thing, never: a glimpse of it through a crack is no part of the outside, eaves: what shows under the roof's edge, in the one paint
    from mathutils.bvhtree import BVHTree
    r = random.Random(3); V, F, own = [], [], []
    for (node, m), b in _buf.items():
        if node in skip or m.startswith('own.shade'): continue
        o = len(V); V += b['v']
        for k, f in enumerate(b['f']): F.append([i + o for i in f]); own.append((node, m, k))
    n0 = len(V); V += [(-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60)]; F.append([n0, n0 + 1, n0 + 2, n0 + 3])   # the ground
    tree = BVHTree.FromPolygons(V, F, all_triangles=False); seen = {}
    dirs = [Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() for _ in range(400)]
    for k, (node, m, j) in enumerate(own):
        P = [Vector(V[i]) for i in F[k]]; c = sum(P, Vector()) / len(P); n = Vector()
        for a in range(1, len(P) - 1): n += (P[a] - P[0]).cross(P[a + 1] - P[0])
        if n.length < 1e-12: continue
        n.normalize(); spots = [c] + [c.lerp(p, .93) for p in P] + [c.lerp((p + q) / 2, .9) for p, q in zip(P, P[1:] + P[:1])] + [c.lerp(p, .988) for p in P]; hit = False
        for a in range(extra): u, v = r.random(), r.random(); spots.append((P[0].lerp(P[1], u)).lerp(P[-1].lerp(P[2], u) if len(P) > 3 else P[2], v))   # (anywhere on it: the sheet over a door, its middle and corners all behind ribs, was taken for hidden)
        for a in range(rays):
            d = r.choice(dirs); d = d if d.dot(n) > 0 else -d
            if d.dot(n) < .03: continue
            if tree.ray_cast(spots[a % len(spots)] + n * .0015, d, 80)[0] is None: hit = True; break
        if hit: seen.setdefault((node, m), set()).add(j)
    out = {}; count = [0, 0, 0]
    for (node, m), b in list(_buf.items()):
        if node in skip or m.startswith('own.shade'): continue
        S = seen.get((node, m), set()); parts = b.pop('part'); u0 = [0]
        for f in b['f']: u0.append(u0[-1] + len(f))
        if node.startswith('door__'):   # (a leaf slides away from what covered it: its boards stay whole)
            whole = {parts[j] for j in S if not m.startswith(('pine', 'galvanised'))}; S = {j for j in range(len(b['f'])) if parts[j] in whole}
        if node.startswith('frame__'): S = set()   # (its feet, by a crack at the slab)
        soffit = eaves.get(m) if node.startswith('roof__') else None
        if m.startswith(never) and not soffit: S = set()
        if soffit and soffit.endswith('soffit'): S = set(range(len(b['f'])))   # (large sheets, seen only along their ends)
        size = {}
        for j, f in enumerate(b['f']): size.setdefault(parts[j], []).extend(f)
        thin = {p: sorted(max(b['v'][i][a] for i in I) - min(b['v'][i][a] for i in I) for a in range(3))[1] < small or m.startswith(near) for p, I in size.items()}
        for j, f in enumerate(b['f']):
            t = 1 if j in S and thin[parts[j]] else 0 if j in S else 2; count[t] += len(f) - 2; name = soffit if soffit and t < 2 else m + ('', '~h', '~i')[t]
            if name not in bpy.data.materials: q = bpy.data.materials[m].copy(); q.name = name; _surf[name] = name.split('.')[0]
            q = out.setdefault((node, name), dict(v=[], f=[], u=[], s=[], at={})); I = []
            for i in f:
                if i not in q['at']: q['at'][i] = len(q['v']); q['v'].append(b['v'][i])
                I.append(q['at'][i])
            q['f'].append(I); q['u'] += b['u'][u0[j]:u0[j + 1]]; q['s'].append(b['s'][j])
        del _buf[(node, m)]
    _buf.update(out); print('from outside: %d triangles, small things %d, inside only %d' % tuple(count))

def save(name):
    nodes = {}
    for (node, m), b in _buf.items():
        if node not in nodes: nodes[node] = empty(node)
        me = bpy.data.meshes.new(node + '_' + m)
        me.from_pydata([(x, -z, y) for x, y, z in b['v']], [], b['f']); me.materials.append(bpy.data.materials[m])
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', [c for p in b['u'] for c in p])
        me.polygons.foreach_set('use_smooth', b['s']); me.update()
        o = bpy.data.objects.new(node + '_' + m, me); bpy.context.scene.collection.objects.link(o); o.parent = nodes[node]
    bpy.context.view_layer.update()
    export(os.path.join(OUT, name + '.glb')); pack(os.path.join(OUT, name + '.glb'), solids()); _solids.clear()
    _buf.clear()
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)   # (the next file has its own parts only: barn_in.glb had the whole barn in it again, drawn twice)
