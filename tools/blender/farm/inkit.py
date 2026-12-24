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
            concrete=3, straw=.5, rope=.1, kraft=.12, canvas=.27, treadplate=.16, brass=.14, terracotta=.12)
R = random.Random(7)
_buf, _surf = {}, {}

def M(surface, tag, rgb, metal=0.0, rough=.7, **k):
    n = surface + '.' + tag
    _surf[n] = surface
    mat(n, rgb, metal, rough, **k)
    return n

def add(node, m, verts, faces, uvs, smooth=False):
    """verts [(x,y,z)] game frame metres, faces index lists (counter-clockwise from outside), uvs one list a face, in metres"""
    b = _buf.setdefault((node, m), dict(v=[], f=[], u=[], s=[]))
    o = len(b['v'])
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

def bale(node, m, twine, at, size=(.9, .36, .46), turn=0, tilt=0):
    """a small square bale (90 x 46 x 36 cm): packed, a little uneven, two twines"""
    q = rotm((0, turn, tilt)); at = Vector(at); n = (4, 1, 2)
    for ax in range(3):
        a, b = [i for i in range(3) if i != ax]
        for s in (-1, 1):
            V, F, U = [], [], []
            for i in range(n[a] + 1):
                for j in range(n[b] + 1):
                    p = [0, 0, 0]; p[ax] = s * .5; p[a] = i / n[a] - .5; p[b] = j / n[b] - .5
                    h = math.sin(p[0] * 91.7 + p[1] * 47.3 + p[2] * 63.1 + at.x * 7 + at.z * 5 + at.y * 3) * .5
                    edge = sum(abs(abs(c) - .5) < 1e-6 for c in p)
                    k = 1 - (.03 if edge >= 2 else 0) + h * .022
                    V.append(q @ Vector([p[c] * size[c] * k for c in range(3)]) + at)
            ou, ov = R.random(), R.random()
            for i in range(n[a]):
                for j in range(n[b]):
                    w = n[b] + 1; f = [i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1]
                    u = [(x / n[a] * size[a] + ou, y / n[b] * size[b] + ov) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                    if (s > 0) == (ax == 1): f, u = f[::-1], u[::-1]
                    F.append(f); U.append(u)
            add(node, m, V, F, U)
    for x in (-.2, .2):
        c = [(x, sy * size[1] * .508, sz * size[2] * .508) for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]
        pipe(node, twine, [q @ Vector(p) + at for p in c], .004, 3, caps=False)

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
    export(os.path.join(OUT, name + '.glb'))
    _buf.clear()
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)   # (the next file has its own parts only: barn_in.glb had the whole barn in it again, drawn twice)
