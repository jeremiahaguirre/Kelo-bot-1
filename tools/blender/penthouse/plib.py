# Shared by the penthouse's rooms (tools/blender/penthouse/*.py): the P-frame and what kb.py lacks.
# (look() draws with Cycles: this machine has no screen for Workbench)
# Metres, game axes: x east, y up, z south; the origin is the north-west corner of the interior at the main floor
# (.claude/plans/la-penthouse-sizes.md). Materials are named ph:<what>; the game gives each its own surface at real size.
import os, sys, math
import bpy, bmesh
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'buildings'))
import kb
kb.reset(1.0)
COL = {'screentwo': 0x0c1016, 'plantgrey': 0xc9ccca, 'grate': 0x7f858a, 'lampon': 0xfff4de, 'moss': 0x8c9176, 'navy': 0x3b4f6b, 'sand': 0xd9c7a2, 'tan': 0xa07a52, 'felt': 0x5a5d62, 'white': 0xf3f1ec, 'teakin': 0xc4a070, 'globe': 0x4a6f86, 'screed': 0x8d8c88, 'castfloor': 0xcfc9bf, 'mirror': 0xc8d4da, 'screen': 0x0c1016, 'art3': 0xc9a45a, 'art4': 0x6f8f9f, 'art5': 0xa8583a, 'art6': 0x8f9a6a, 'plaster': 0xefebe3, 'concrete': 0xb9b5ac, 'travertine': 0xd9cbb2, 'paving': 0xd8d0c2, 'oak': 0xa87b4d, 'walnut': 0x5b3a24, 'viola': 0xe9e4df,
       'arabescato': 0xe8e8e6, 'zinc': 0x5d666e, 'bronze': 0x7a5a38, 'steel': 0xb8bec4, 'black': 0x1d2024, 'glass': 0x9fc0cc, 'acrylic': 0xa9dcea, 'water': 0x3aa6cf,
       'pooltile': 0x7cc4dc, 'deck': 0x9b7a55, 'sedum': 0x7d8f4e, 'soil': 0x4a3526, 'gravel': 0x9a958c, 'padwhite': 0xe6e3dc, 'padred': 0xc2412d, 'padyellow': 0xd9b23a,
       'net': 0xb9c4c8, 'padlight': 0x8fe0a0, 'downlight': 0xfff4de, 'cushion': 0xe9e3d7, 'cushionrust': 0xc27a3a, 'leather': 0xb5602f, 'lava': 0x2a2826, 'fire': 0xffa640, 'log': 0x4b3626,
       'glazecream': 0xd8cdb9, 'glazedark': 0x3b3733, 'glazegreen': 0x6d775c, 'glazerust': 0x9a5a38, 'curtain': 0xd9cdb8, 'sheer': 0xf1ece2, 'linen': 0xe6dfd2, 'cognac': 0xb0602f, 'rug': 0xd5c8b0, 'rugline': 0x8f7d5e, 'rugleaf': 0xd9c9a8, 'sagepillow': 0x7d8560, 'linenpillow': 0xe2c9ae, 'sage': 0x8c9176, 'greyglass': 0x9fb0ac, 'leafglass': 0x7ea27a, 'shade': 0xfde9bd, 'bulb': 0xfff1d0, 'piano': 0x14110f, 'ivory': 0xf1ecdf, 'brass': 0xb98f45, 'tread': 0xc9a878, 'oakfront': 0xb98f5e, 'bottle': 0x23402c, 'bookred': 0x7a2a22, 'bookblue': 0x2c3f5e, 'bookgreen': 0x33513a, 'booktan': 0x8a5e36, 'bookgrey': 0x4a4a4c, 'bookcream': 0xcdbb98, 'art1': 0xc98a4b, 'art2': 0xb7795a, 'poollamp': 0xe8f6ff, 'teak': 0x9a6b43, 'rustpillow': 0xc27a3a, 'wicker': 0xa8763f, 'pot': 0xcfc4b2, 'potgrey': 0x9a9a98, 'rust': 0xb0592c, 'agave': 0x6f8f5c, 'palmleaf': 0x5c7f3c, 'bark': 0x7a6248, 'spandrel': 0x3f4f4a}
COL.update({'champagne': 0xb9a183, 'led': 0xfff6e8, 'firebrick': 0x2a2724, 'photo': 0xb9ad9a, 'canvas': 0xe8e2d4, 'striplight': 0xffd9a0, 'plasterpot': 0xcfc8bb, 'props': 0xffffff, 'books': 0xffffff, 'castgold': 0xb08a48, 'soundboard': 0xb5884f, 'sheet': 0xf2eee4, 'bedlinen': 0xf4f0e8, 'rugred': 0x7a1f1c, 'blackhide': 0x17150f,
            'boucle': 0xe0d6c5, 'towel': 0xf4efe6, 'crystal': 0xdfe8ea, 'tobacco': 0x5a4030, 'cedar': 0xc08a58, 'navywool': 0x2f3b50, 'charcoal': 0x3a3b3e, 'porcelain': 0xf4f2ec, 'feltwool': 0x575148, 'cognacglass': 0x8a4a1c, 'amberglass': 0x6b3a14, 'glazed': 0x5d6f63, 'opal': 0xfff3e0, 'lemon': 0xe2b93a, 'lime': 0x7f9a3c, 'rustwool': 0xa5532c, 'sagewool': 0x868c70})
CLEAR = {'crystal': .3, 'greyglass': .55, 'leafglass': .6, 'sheer': .7, 'glass': .25, 'acrylic': .3, 'water': .7, 'net': .4}
def M(k): return kb.mat('ph:' + k, COL[k], .5, 0, alpha=CLEAR.get(k))
def slab(P, x0, x1, y0, y1, z0, z1, k, **o):
    """A box by its sides (metres)."""
    o = kb.box(P, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, M(k), **o)
    if o and o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])   # (laid out at real size later: tools/blender/bake/roombake.py uv0, or by the game)
    return o
def solid(P, boxes, k, holes=()):
    """Boxes (x0, x1, y0, y1, z0, z1) that touch, less the holes, as one closed body on a common grid: where separate boxes meet, light came through in hairlines."""
    G = [sorted({round(v, 5) for b in (*boxes, *holes) for v in b[2 * a:2 * a + 2]}) for a in range(3)]; N = [len(g) - 1 for g in G]
    def inside(c): return all(0 <= c[a] < N[a] for a in range(3)) and (lambda m: any(all(b[2 * a] < m[a] < b[2 * a + 1] for a in range(3)) for b in boxes) and not any(all(b[2 * a] < m[a] < b[2 * a + 1] for a in range(3)) for b in holes))([(G[a][c[a]] + G[a][c[a] + 1]) / 2 for a in range(3)])
    full = {(i, j, l) for i in range(N[0]) for j in range(N[1]) for l in range(N[2]) if inside((i, j, l))}; V, F = {}, []
    for c in full:
        for a in range(3):
            for s in (0, 1):
                d = list(c); d[a] += 2 * s - 1
                if tuple(d) in full: continue
                u, v = [q for q in range(3) if q != a]; f = []
                for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)): p = list(c); p[a] += s; p[u] += du; p[v] += dv; f.append(V.setdefault(tuple(p), len(V)))
                F.append(tuple(f))
    return mesh(P, [tuple(G[a][p[a]] for a in range(3)) for p in V], F, k)
def cyl(P, r, y0, y1, x, z, k, n=20, r2=None): return kb.cyl(P, r, y1 - y0, x, (y0 + y1) / 2, z, M(k), verts=n, r2=r2)
def mesh(P, verts, faces, k):
    me = bpy.data.meshes.new('m'); me.from_pydata([kb._g2b(*v) for v in verts], [], faces); bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('m', me); o.data.materials.append(M(k)); return kb._link(o, P)
def ring(P, r0, r1, y0, y1, cx, cz, k, a0=0, a1=360, n=48, lift=0):
    """A ring (or a piece of one), r0 to r1; lift: how much higher its outer edge stands."""
    whole = a1 - a0 >= 360; c = n if whole else n + 1; V, F = [], []
    for i in range(c):
        a = math.radians(a0 + (a1 - a0) * i / n)
        for r, y in ((r0, y0), (r1, y0 + lift), (r1, y1 + lift), (r0, y1)): V.append((cx + math.cos(a) * r, y, cz + math.sin(a) * r))
    for i in range(n):
        p, q = i * 4, ((i + 1) % c) * 4
        for j in range(4): F.append((p + j, p + (j + 1) % 4, q + (j + 1) % 4, q + j))
    if not whole: F += [(0, 1, 2, 3), (4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3)]
    return mesh(P, V, F, k)
def bar(P, a, b, w, k):
    """A square bar from a to b."""
    d = [q - p for p, q in zip(a, b)]; l = math.sqrt(sum(v * v for v in d)); m = [(p + q) / 2 for p, q in zip(a, b)]
    return kb.box(P, w, w, l, *m, M(k), ry=math.atan2(d[0], d[2]), rx=0) if abs(d[1]) < 1e-6 else mesh(P, *_beam(a, b, w), k)
def _beam(a, b, w):
    from mathutils import Vector
    A, B = Vector(a), Vector(b); t = (B - A).normalized(); s = t.cross(Vector((0, 1, 0))); s = s.normalized() if s.length > 1e-6 else Vector((1, 0, 0)); u = s.cross(t); V = []
    for p in (A, B): V += [tuple(p + s * i * w / 2 + u * j * w / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return V, [(0, 1, 2, 3), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
def wall_glass(P, ax, at, a, b, y0, y1, transoms=(), bay=1.5, door=None, frame='zinc', deep=.18, over=None):
    """A curtain wall along ax ('x' or 'z') at `at` from a to b: bars at every bay, transoms, one pane between. door: (from, to, height), left open."""
    def bx(u0, u1, v0, v1, t, k): slab(P, *((u0, u1, v0, v1, at - t / 2, at + t / 2) if ax == 'x' else (at - t / 2, at + t / 2, v0, v1, u0, u1)), k)
    n = max(1, round((b - a) / bay)); posts = [a + .03 + (b - a - .06) * i / n for i in range(n + 1)]
    if door:
        posts = [p for p in posts if not door[0] - .4 < p < door[1] + .4]
        for e in door[:2]: bx(e - .03, e + .03, y0, y1, deep, frame)
        m = round((door[1] - door[0]) / (over or bay))
        for i in range(1, m): e = door[0] + (door[1] - door[0]) * i / m; bx(e - .03, e + .03, door[2] + .08, y1, deep, frame)
        bx(door[0], door[1], y0 + door[2], y0 + door[2] + .08, deep, frame)
    for p in posts: bx(p - .03, p + .03, y0, y1, deep, frame)
    for t in [y0 + .04, *transoms, y1 - .04]:
        for u0, u1 in ([(a, door[0]), (door[1], b)] if door and t < y0 + door[2] else [(a, b)]): bx(u0, u1, t - .04, t + .04, deep * .8, frame)
    if door: bx(a, door[0], y0, y1, .03, 'glass'); bx(door[1], b, y0, y1, .03, 'glass'); bx(door[0], door[1], y0 + door[2], y1, .03, 'glass')
    else: bx(a, b, y0, y1, .03, 'glass')
def leaf(P, ax, at, a, b, y0, h):
    """One sliding door leaf (its own node, so it moves)."""
    def bx(u0, u1, v0, v1, t, k): slab(P, *((u0, u1, v0, v1, at - t / 2, at + t / 2) if ax == 'x' else (at - t / 2, at + t / 2, v0, v1, u0, u1)), k)
    for u in (a, b - .06): bx(u, u + .06, y0, y0 + h, .05, 'zinc')
    for v in (y0, y0 + h - .06): bx(a + .06, b - .06, v, v + .06, .05, 'zinc')
    bx(a + .06, b - .06, y0 + .06, y0 + h - .06, .025, 'glass'); bx(b - .14, b - .11, y0 + .9, y0 + 1.2, .11, 'bronze')
def rail(P, ax, at, a, b, y=0, h=1.1):
    """A glass guard: 12 mm panes 1.5 m long, a shoe, a slim cap."""
    def bx(u0, u1, v0, v1, t, k): slab(P, *((u0, u1, v0, v1, at - t / 2, at + t / 2) if ax == 'x' else (at - t / 2, at + t / 2, v0, v1, u0, u1)), k)
    n = max(1, round((b - a) / 1.5)); w = (b - a) / n
    for i in range(n): bx(a + i * w + .012, a + (i + 1) * w - .012, y + .02, y + h, .012, 'glass')
    bx(a, b, y, y + .12, .07, 'steel'); bx(a, b, y + h, y + h + .035, .045, 'steel')
def tube(P, pts, r, k, n=8):
    """A round bar through the points."""
    from mathutils import Vector
    Q = [Vector(p) for p in pts]; V, F = [], []
    for i, p in enumerate(Q):
        t = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); s = t.cross(Vector((0, 1, 0))); s = s.normalized() if s.length > 1e-3 else Vector((1, 0, 0)); u = s.cross(t)
        for a in range(n): c = 2 * math.pi * a / n; V.append(tuple(p + (s * math.cos(c) + u * math.sin(c)) * r))
    for i in range(len(Q) - 1):
        for a in range(n): F.append((i * n + a, i * n + (a + 1) % n, i * n + n + (a + 1) % n, i * n + n + a))
    F += [tuple(range(n)), tuple(range((len(Q) - 1) * n, len(Q) * n))]
    return mesh(P, V, F, k)
def turned(P, prof, x, z, k, n=20):
    """A turned body: prof = (radius, height) from its foot up, closed top and bottom."""
    V = [(x + math.cos(2 * math.pi * a / n) * r, y, z + math.sin(2 * math.pi * a / n) * r) for r, y in prof for a in range(n)]
    F = [(i * n + a, i * n + (a + 1) % n, i * n + n + (a + 1) % n, i * n + n + a) for i in range(len(prof) - 1) for a in range(n)] + [tuple(range(n)), tuple(range((len(prof) - 1) * n, len(prof) * n))]
    return mesh(P, V, F, k)
def pad(P, x0, x1, y0, y1, z0, z1, k, r=.04, at=None, seam=True):
    """A cushion: a box with round edges, soft to look at. at: (matrix) turns it into place."""
    o = slab(P, x0, x1, y0, y1, z0, z1, k); m = o.modifiers.new('b', 'BEVEL'); m.width = min(r, (x1 - x0) * .45, (y1 - y0) * .45, (z1 - z0) * .45); m.segments = 3; m.limit_method = 'NONE'
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
    for f in o.data.polygons: f.use_smooth = True
    d = (x1 - x0, y1 - y0, z1 - z0)
    if seam and min(d) >= .05 and sorted(d)[1] >= .28: q = piping(P, x0, x1, y0, y1, z0, z1, d.index(min(d)), m_w := min(r, min(d) * .45), k); kb._parts[P].remove(q); bpy.context.view_layer.objects.active = o; q.select_set(True); o.select_set(True); bpy.ops.object.join(); o.select_set(False)
    return o
def piping(P, x0, x1, y0, y1, z0, z1, ax, r, k, w=.006):
    """The cord sewn into a cushion's edge, half way up its thin side."""
    lo, hi = (x0, y0, z0), (x1, y1, z1); u, v = [i for i in range(3) if i != ax]; mid = (lo[ax] + hi[ax]) / 2; pts = []
    for su, sv, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for j in range(3):
            a = math.radians(a0 + 45 * j); p = [0, 0, 0]; p[ax] = mid; p[u] = (hi[u] - r if su > 0 else lo[u] + r) + math.cos(a) * r; p[v] = (hi[v] - r if sv > 0 else lo[v] + r) + math.sin(a) * r; pts.append(tuple(p))
    pts.append(pts[0]); return tube(P, pts, w, k, 5)
import random
def lava(P, x0, x1, z0, z1, y, n, inside=lambda x, z: True, k='lava'):
    """Lava stones of 4 to 9 cm, thrown together in a tray."""
    rn = random.Random(n)
    for i in range(n):
        x, z = rn.uniform(x0, x1), rn.uniform(z0, z1)
        if not inside(x, z): continue
        r = rn.uniform(.022, .045); V, F = [], []
        for a, b, m in ((-1, .0001, 1), (-.45, .85, 6), (.35, .95, 6), (1, .0001, 1)):
            for j in range(m): t = math.tau * (j + .3 * a) / m; q = rn.uniform(.8, 1.15); V.append((x + math.cos(t) * r * b * q, y + r * .6 + a * r * .75 * q, z + math.sin(t) * r * b * q))
        for j in range(6): h = (j + 1) % 6; F += [(0, 1 + j, 1 + h), (1 + j, 1 + h, 7 + h, 7 + j), (7 + j, 7 + h, 13)]
        mesh(P, V, F, k)
LAY = []   # (real.py: uv0, each piece laid out along its own grain before it is turned)
class Put:
    """Everything made inside is turned by yaw (radians about y) and moved to x, y, z: with Put(x, y, z, yaw): ..."""
    def __init__(s, x, y, z, yaw=0): s.a = (x, y, z, yaw)
    def __enter__(s): s.was = set(bpy.data.objects); s.lit = len(getattr(sys.modules.get('real'), 'GLOWS', ()))
    def __exit__(s, *e):
        from mathutils import Matrix
        x, y, z, w = s.a
        for g in getattr(sys.modules.get('real'), 'GLOWS', ())[s.lit:]: a, b, c = g[0]; g[0] = [x + a * math.cos(w) + c * math.sin(w), y + b, z - a * math.sin(w) + c * math.cos(w)]   # (a lamp's light goes where the lamp goes)
        T = Matrix.Translation(kb._g2b(x, y, z)) @ Matrix.Rotation(w, 4, 'Z'); bpy.context.view_layer.update()
        for o in bpy.data.objects:
            if o not in s.was and o.type == 'MESH' and LAY and len(o.data.polygons) and not o.data.uv_layers: LAY[0](o)
            if o not in s.was and o.type == 'MESH': o.data.transform(T @ o.matrix_world); o.matrix_world = Matrix.Identity(4)
# The rooms whose light is baked (bakedrooms.py, bake.py ROOM=<name>): what lies in one, of whichever model, is taken out of that model by out() and handed on in
# RAW=<folder>/<model>.<room>.blend; without RAW everything stays where it was made. (floors' boards are laid by the game)
from bakedrooms import ROOMS
GREAT = ROOMS['great']['boxes']
def _rooms(name):
    for room, R in ROOMS.items(): _take(name, room, R['boxes'], R.get('only'))
    import json; g = getattr(sys.modules.get('real'), 'GLOWS', []); f = os.path.join(os.environ['RAW'], f'glows-{name}.json')
    if g: json.dump(g, open(f, 'w'))
    elif os.path.exists(f): os.remove(f)
def _take(name, room, BOXES, only=None):
    """Split what lies in the room from the rest, piece by piece."""
    from mathutils import Matrix
    bpy.context.view_layer.update(); mine = []
    for part, objs in kb._parts.items():
        stay = []
        if only and part not in only: continue
        for o in objs:
            M4 = o.matrix_world.copy(); P = [M4 @ v.co for v in o.data.vertices]; lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]; box = (lo[0], hi[0], lo[2], hi[2], -hi[1], -lo[1]); e = 1e-4
            hit = [b for b in BOXES if box[0] < b[1] - e and box[1] > b[0] + e and box[2] < b[3] - e and box[3] > b[2] + e and box[4] < b[5] - e and box[5] > b[4] + e]
            if box[2] == box[3] or box[0] == box[1] or box[4] == box[5]: hit = hit or [b for b in BOXES if all(b[2 * i] - e <= (box[2 * i] + box[2 * i + 1]) / 2 <= b[2 * i + 1] + e for i in range(3))]
            if not hit or part in KEEP: stay.append(o); continue
            if any(all(b[2 * i] - e <= box[2 * i] and box[2 * i + 1] <= b[2 * i + 1] + e for i in range(3)) for b in hit): o['part'] = part; mine.append(o); continue
            bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(M4)
            for b in hit:
                for ax, at in ((0, b[0]), (0, b[1]), (2, b[2]), (2, b[3]), (1, -b[4]), (1, -b[5])): co, no = [0, 0, 0], [0, 0, 0]; co[ax] = at; no[ax] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
            inside = [f for f in bm.faces if any(b[0] - e <= c.x <= b[1] + e and b[2] - e <= c.z <= b[3] + e and b[4] - e <= -c.y <= b[5] + e for c in (f.calc_center_median(),) for b in hit)]; ids = {f.index for f in inside}
            if not ids: stay.append(o); bm.free(); continue
            for take in (True, False):
                q = bm.copy(); q.faces.ensure_lookup_table(); bmesh.ops.delete(q, geom=[f for f in q.faces if (f.index in ids) != take], context='FACES')
                if q.faces: me = bpy.data.meshes.new('cut'); q.to_mesh(me); n = bpy.data.objects.new('cut', me); n.data.materials.append(o.data.materials[0]); bpy.context.scene.collection.objects.link(n); n['part'] = part; n.__setitem__('laid', 1) if o.get('laid') and not take else None; [me.uv_layers.remove(u) for u in list(me.uv_layers) if not o.get('laid') and take]; (mine if take else stay).append(n)
                q.free()
            bm.free(); bpy.data.objects.remove(o)
        kb._parts[part] = stay
    bpy.context.view_layer.update(); data = set(mine); f = os.path.join(os.environ['RAW'], f'{name}.{room}.blend'); os.makedirs(os.environ['RAW'], exist_ok=True)
    for o in mine: o.name = 'G'
    if data: bpy.data.libraries.write(f, data, fake_user=True)
    elif os.path.exists(f): os.remove(f)
    for o in mine: bpy.data.objects.remove(o)
    print('great room' if room == 'great' else room, len(data), 'pieces from', name) if data else None
KEEP = ('pool_water', 'spa_water')
def out(name, smooth=None, **meta):
    if os.environ.get('RAW'): _rooms(name)
    for part in [p for p, o in kb._parts.items() if not o]: del kb._parts[part]
    p = os.path.join(ROOT, 'assets', 'models', 'la-penthouse', name + '.glb'); r = kb.finish(p, meta={'prop': 'la_penthouse_' + name, 'units_per_model': 1.0, **meta}, render=None, smooth=smooth)
    f = p.replace('.glb', '.footprint.json')
    if os.path.exists(f): os.remove(f)
    import subprocess; subprocess.run(['node', os.path.join(HERE, 'slim.mjs'), p], check=True)
    return r
def look(path, cam, at, lens=30, hide=(), size=(1000, 750)):
    """A quick picture (Workbench) from cam to at, both in the P-frame."""
    sc = bpy.context.scene; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.lens = lens; c.data.clip_end = 500; sc.collection.objects.link(c)
    from mathutils import Vector
    A, B = Vector(kb._g2b(*cam)), Vector(kb._g2b(*at)); c.location = A; c.rotation_euler = (B - A).to_track_quat('-Z', 'Y').to_euler(); sc.camera = c
    for o in sc.objects:
        if o.parent and o.type == 'MESH': o.hide_render = o.parent.name in hide
    s = sc.display.shading; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; _sun(sc); s.light = 'STUDIO'; s.color_type = 'MATERIAL'; s.show_shadows = True; s.show_cavity = True
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.render.film_transparent = False
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
def _sun(sc):
    if 'sun' in bpy.data.objects: return
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3; o = bpy.data.objects.new('sun', l); o.rotation_euler = (.7, -.5, 0); sc.collection.objects.link(o)
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.75, .85, 1, 1); bg.inputs[1].default_value = .8
