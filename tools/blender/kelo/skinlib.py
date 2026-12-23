# Kelo-1's skins, built in Blender: the shared tools. One script per skin in tools/blender/kelo/skins/, one file per
# skin in assets/models/kelo/skins/<id>.glb:   blender -b --python tools/blender/kelo/skins/<id>.py
#
# Everything is written in the game's own space (x right, y up, z forward, 1.6 units a metre) and in the space of the joint
# it hangs on (js/kelo-body.js); it is turned to Blender's axes and metres only when it is written.
# A part is put(joint or moving part, material slot, object). A moving part is node(name, joint, place): the game gets it
# by that name (R.parts.<name>, js/kelo-model.js) and turns it. Slots are his palette (KELO_MAT_DEFS) or the skin's own
# `stuff` (js/skins.js). uv: none (plain colour), 'm' = metres on the side it faces (real-size surfaces; save's `real` names
# the slots that are always so), 'keep' = the shape's own (colour runs).
# save() bakes contact shading into the vertices, writes the file and packs it (16-bit places, 8-bit normals).
import bpy, bmesh, math, os, sys, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import far
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PI, U = math.pi, 1 / 1.6
sin, cos = math.sin, math.cos
HIP, LEG_Y, SH, UPPER, FORE, THIGH, SHIN = 1.06, 1.04, (0.33, 0.60), 0.36, 0.32, 0.44, 0.45
ANKLE = LEG_Y - THIGH - SHIN      # his ankle above his soles
JOINTS = {'body': (None, (0, HIP, 0)), 'pack': ('body', (0, 0.34, 0)), 'head': ('body', (0, 0.71, 0))}
for sd, s in (('l', -1), ('r', 1)):
    JOINTS.update({sd + 'Arm': ('body', (s * SH[0], SH[1], 0)), sd + 'Elbow': (sd + 'Arm', (0, -UPPER, 0)), sd + 'Hand': (sd + 'Elbow', (0, -FORE, 0)),
        sd + 'Leg': (None, (s * 0.12, LEG_Y, 0)), sd + 'Knee': (sd + 'Leg', (0, -THIGH, 0)), sd + 'Foot': (sd + 'Knee', (0, -SHIN, 0))})
bpy.ops.wm.read_factory_settings(use_empty=True)
COL = bpy.context.scene.collection
nodes, puts = {}, []      # name -> (parent, matrix); (node, slot, object, uv)
twins = {'r' + k: 'l' + k for k in ('Arm', 'Elbow', 'Hand', 'Leg', 'Knee', 'Foot')}      # right -> left: the same shape, mirrored
def node(name, parent, at=(0, 0, 0)): nodes[name] = (parent, Matrix.Translation(at)); return name
def pair(name, parent, at):      # a moving part on both sides: name + 'R' is built, name + 'L' is its mirror image
    R, L = (parent, parent) if parent in JOINTS else ('r' + parent, 'l' + parent) if 'r' + parent in JOINTS else (parent + 'R', parent + 'L'); node(name + 'R', R, at); node(name + 'L', L, (-at[0], at[1], at[2])); twins[name + 'R'] = name + 'L'; return name + 'R'
def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
FLIP = S(-1, 1, 1)
def smooth(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def facing(p, n, turn=0):
    z = Vector(n).normalized(); up = Vector((0, 1, 0)) if abs(z.y) < 0.99 else Vector((0, 0, -1)); x = up.cross(z).normalized(); y = z.cross(x)
    return Matrix(((x.x, y.x, z.x, p[0]), (x.y, y.y, z.y, p[1]), (x.z, y.z, z.z, p[2]), (0, 0, 0, 1))) @ RZ(turn)

# --- shapes: every one is a Blender object ---------------------------------------------------------------
def mesh(v, f, uv=None, M=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], f)
    if uv:
        L = me.uv_layers.new(name='UVMap')
        for lp in me.loops: L.data[lp.index].uv = uv[lp.vertex_index]
    o = bpy.data.objects.new('o', me); COL.objects.link(o)
    return xf(o, M) if M is not None else o
def xf(o, M):
    o.data.transform(M)
    if M.determinant() < 0: o.data.flip_normals()
    return o
def copy(o, M=None): c = o.copy(); c.data = o.data.copy(); COL.objects.link(c); return xf(c, M) if M is not None else c
def grid(nu, nv, f, closed=False, M=None):
    w = nu + 1; v = [f(0 if closed and i == nu else i / nu, j / nv) for j in range(nv + 1) for i in range(w)]; uv = [(i / nu, j / nv) for j in range(nv + 1) for i in range(w)]
    F = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
    o = mesh(v, F, uv, M)
    if closed: weld(o)
    return o
def weld(o, d=1e-5, out=True):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6)
    if out: bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(o.data); b.free(); return o
def spline(P, sub=4):
    P = [Vector(p) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(sub): t = k / sub; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
def lathe(prof, seg=28, sx=1, sz=1, sub=2, M=None):      # [radius, y] bottom to top; sub 1 keeps the corners
    p = [(max(0, q[0]), q[1]) for q in (spline(prof, sub) if sub > 1 else prof)]; n = len(p) - 1
    return grid(seg, n, lambda u, v: (p[round(v * n)][0] * sin(u * 2 * PI) * sx, p[round(v * n)][1], p[round(v * n)][0] * cos(u * 2 * PI) * sz), True, M)
def ball(r, seg=20, rings=12, sx=1, sy=1, sz=1, M=None): return lathe([(r * sin(PI * i / rings), -r * cos(PI * i / rings) * sy) for i in range(rings + 1)], seg, sx, sz, 1, M)
def rounded(o, sides): o['ang'] = 100 if sides < 5 else 80 if sides < 9 else 40; return o      # few sides, still smooth (and half the corners)
def torus(R, r, seg=28, tube=6, sx=1, sz=1, M=None): return rounded(grid(seg, tube, lambda u, v: ((R + r * cos(v * 2 * PI)) * sin(u * 2 * PI) * sx, r * sin(v * 2 * PI), (R + r * cos(v * 2 * PI)) * cos(u * 2 * PI) * sz), True, M), tube)
def tube(P, r, seg=8, sub=4, flat=1, M=None):      # through points; r: one radius or f(t); closed ends
    C = spline(P, sub); n = len(C) - 1; R = r if callable(r) else (lambda t: r); fr = []; up = None
    if len(P) > 4 and (C[0] - C[-1]).length < R(0) + R(1): raise ValueError('a tube that ends where it began has a notch there: use loop()')
    for i, c in enumerate(C):
        t = (C[min(n, i + 1)] - C[max(0, i - 1)]).normalized()
        if up is None: up = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
        up = (up - t * up.dot(t)).normalized(); fr.append((c, up.copy(), t.cross(up)))
    def f(u, v):
        j = v * (n + 2); k = max(0, min(n, round(j) - 1)); c, a, b = fr[k]; q = 0 if round(j) in (0, n + 2) else R(k / n)
        return c + a * cos(u * 2 * PI) * q + b * sin(u * 2 * PI) * q * flat
    return rounded(grid(seg, n + 2, f, True, M), seg)
def loop(P, r, seg=8, sub=1, M=None):      # a closed ring through points (the last one is not the first again): no ends, no notch where it meets itself
    P = [Vector(p) for p in P]; n = len(P); C = [q for i in range(n) for q in [0.5 * (2 * P[i] + (P[(i + 1) % n] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[(i + 1) % n] - P[(i + 2) % n]) * t * t + (3 * P[i] - P[i - 1] - 3 * P[(i + 1) % n] + P[(i + 2) % n]) * t ** 3) for t in [k / sub for k in range(sub)]]]; m = len(C); c = sum(C, Vector()) / m
    def f(u, v):
        i = round(u * m) % m; t = (C[(i + 1) % m] - C[i - 1]).normalized(); a = C[i] - c; a = (a - t * a.dot(t)).normalized(); b = t.cross(a); return C[i] + a * cos(v * 2 * PI) * r + b * sin(v * 2 * PI) * r
    return rounded(grid(m, seg, f, True, M), seg)
def cyl(rt, rb, h, seg=24, bev=0.006, M=None): return lathe([(0, -h / 2), (rb - bev, -h / 2), (rb, -h / 2 + bev), (rt, h / 2 - bev), (rt - bev, h / 2), (0, h / 2)], seg, sub=1, M=M)
def box(w, h, d, r=0.012, seg=2, M=None):
    v = [(x * w / 2, y * h / 2, z * d / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    return fine(bevel(xf(weld(mesh(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])), M or Matrix()), r, seg), 0.1)
def fine(o, most):      # big flat faces cut up, so that the shade baked into their corners is not the whole face's
    b = bmesh.new(); b.from_mesh(o.data)
    for ax in range(3):
        E = [e for e in b.edges if e.calc_length() > most and max(range(3), key=lambda i: abs((e.verts[0].co - e.verts[1].co)[i])) == ax]
        if E: n = max(e.calc_length() for e in E); bmesh.ops.subdivide_edges(b, edges=E, cuts=max(1, round(n / most * 1.2) - 0), use_grid_fill=True)
    b.to_mesh(o.data); b.free(); return o
def sticker(w, h, M):
    o = grid(3, 1, lambda u, v: (((0, 0.004, 0.996, 1)[round(u * 3)] - 0.5) * w, (v - 0.5) * h, 0.0012 if 0.1 < u < 0.9 else -0.006)); [setattr(l, 'uv', ((0, 0.004, 0.996, 1)[round(l.uv[0] * 3)], l.uv[1])) for l in o.data.uv_layers.active.data]; return xf(o, M)      # a printed strip on a flat side, its ends tucked in
def plate(pts, d, r=0.004, seg=1, M=None):      # an outline (x, y) made d thick (z)
    n = len(pts); return bevel(xf(weld(mesh([(x, y, z) for z in (-d / 2, d / 2) for x, y in pts], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])), M or Matrix()), r, seg)
def mod(o, kind, **k):
    m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return o
def bevel(o, w, seg=2, ang=35): return mod(o, 'BEVEL', width=w, segments=seg, limit_method='ANGLE', angle_limit=math.radians(ang)) if w else o
def soft(o, n=1): return mod(o, 'SUBSURF', levels=n, render_levels=n)
def thick(o, t, off=0): return mod(o, 'SOLIDIFY', thickness=t, offset=off)
def cut(o, c, op='DIFFERENCE'): mod(o, 'BOOLEAN', object=c, operation=op, solver='EXACT'); bpy.data.objects.remove(c); return o
def join(L):
    b = bmesh.new()
    for o in L: b.from_mesh(o.data)
    o = L[0]; b.to_mesh(o.data); b.free()
    for x in L[1:]: bpy.data.objects.remove(x)
    return o
def sculpt(L, vox=0.014, faces=1600, rounds=6):      # shapes grown into one skin: melted together, smoothed, thinned out
    o = join(L); mod(o, 'REMESH', mode='VOXEL', voxel_size=vox); mod(o, 'SMOOTH', factor=0.5, iterations=rounds)
    return mod(o, 'DECIMATE', ratio=min(1, faces * 2 / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))
# a feather growing up +y, facing +z: w half width, cup across, curl back; slits: notches in its edge
def feather(L, w, cup=0.25, curl=0.1, nu=4, nv=8, slits=(), tip=7, root=0.35, M=None):
    def f(u, v):
        k = u * 2 - 1; q = w * max(0.02, 1 - v ** tip) ** 0.6 * (root + (1 - root) * smooth(0, 0.45, v))
        for s in slits: q *= 1 - 0.22 * max(0, 1 - abs(v - s) * nv)
        return (k * q, L * v * (1 - 0.25 * abs(curl) * v) - abs(k) * L * 0.05 * (1 - v), cup * q * k * k - curl * L * v * v - (0.06 * w if abs(k) < 0.01 else 0) + 0.06 * w)
    return grid(nu, nv, f, False, M)
def flame(L, w, wave=0, curl=0.3, t=0.35, nv=9, M=None):      # a solid tongue of fire: round at the root, a hooked tip
    q = lambda v: w * (1 - v) * (0.62 + 2.7 * v * (1 - v)); return weld(grid(8, nv, lambda u, v: (cos(u * 2 * PI) * q(v) + wave * sin(v * 5) * v, L * v, sin(u * 2 * PI) * q(v) * t - curl * L * v * v), True, M))

# --- putting it on him --------------------------------------------------------------------------------------
def put(on, slot, o, uv=None, ang=None):
    for x in (o if isinstance(o, list) else [o]): puts.append((on, slot, x, uv, ang or x.get('ang', 40)))
def both(on, slot, o, uv=None, ang=None): put('r' + on, slot, o, uv, ang)      # on 'Arm', 'Leg'...: the left one is the same shape, mirrored (in save)
cloths = {}
def cloth(name, slot, nu, nv, f, closed=False, **o):      # an apron, a cape, a skirt: f(u across, v down) in his body's space, its top row sewn on. The game lets it hang on his legs
    G = [Vector(f(i / nu, 0.5)) for i in range(w)] if (w := nu + 1) else 0; H = [Vector(f(0.5, j / nv)) for j in range(nv + 1)]; size = [round(sum((b - a).length for a, b in zip(L, L[1:])) * U, 3) for L in (G, H)]
    node(name, 'body'); cloths[name] = dict(size=size, nu=nu, nv=nv, closed=closed, **o)      # (o: gap, legs, swing; js/skins.js skinCloth)
    put(name, slot, mesh([f(0 if closed and i == nu else i / nu, j / nv) for j in range(nv + 1) for i in range(w)], [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)],
        [(i / nu, j / nv) for j in range(nv + 1) for i in range(w)]), 'keep', 180)
def world(n):
    if n in nodes: p, M = nodes[n]; return world(p) @ M
    p, at = JOINTS[n]; return (world(p) if p else Matrix()) @ T(*at)
def bone(n): return bone(nodes[n][0]) if n in nodes else n
def r_at(prof, y):
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        if y <= y1: return r0 + (r1 - r0) * max(0, min(1, (y - y0) / ((y1 - y0) or 1)))
    return prof[-1][0]
def on(prof, sx, sz, y, phi, lift=0):      # a point on a turned shape and the way it faces, as js/kelo-body.js keloOnSurface
    r = r_at(prof, y); n = Vector((sin(phi) / sx, 0, cos(phi) / sz)).normalized(); return Vector((r * sin(phi) * sx, y, r * cos(phi) * sz)) + n * lift, n

def cling(*objs):      # where the real surface is, seen from outside at height y, phi round from the front: f(y, phi, lift) -> point, normal
    V, F = [], []
    for o in objs: k = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(V, F)
    def f(y, phi, lift=0, x=0, z=0):
        d = Vector((sin(phi), 0, cos(phi))); p, n, _, _ = tree.ray_cast(Vector((x, y, z)) + d * 3, -d)
        if p is None: p, n, _, _ = tree.find_nearest(Vector((x, y, z)) + d * 0.3)
        n = n if n.dot(d) > 0 else -n; return p + n * lift, n
    return f
def along(P, t, sub=6): C = spline(P, sub); q = t * (len(C) - 1); i = min(len(C) - 2, int(q)); return C[i].lerp(C[i + 1], q - i)      # a point on a curve

def pieces(polys):      # which faces hang together: a number for each
    up = {}
    def root(i):
        while up.setdefault(i, i) != i: up[i] = up[up[i]]; i = up[i]
        return i
    for f in polys:
        for i in f[1:]: up[root(i)] = root(f[0])
    return [root(f[0]) for f in polys]
def bury(M, clear=(), rays=48):      # what can never be seen goes: a face from which every way out ends on the inside of another part of the same rigid piece.
    by, gone, was = {}, 0, 0      # Where two parts go into each other, one ring of faces stays (tests/skin-attach.js looks for it)
    for (n, slot), o in M.items():
        if n not in cloths: by.setdefault(n, []).append((slot, o))
    ring = [((i + .5) / rays, i * 2.39996) for i in range(rays)]; ring = [Vector((cos(a) * math.sqrt(1 - z * z), sin(a) * math.sqrt(1 - z * z), z)) for z, a in ring]
    for n, L in by.items():
        V, F, own = [], [], []
        for slot, o in L: k = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons]; own += [slot in clear] * len(o.data.polygons)
        solid = [f for f, c in zip(F, own) if not c]; tree = BVHTree.FromPolygons(V, solid) if solid else None; every = BVHTree.FromPolygons(V, F); part = welded(V, F)
        def out(p, d):
            for _ in range(12):
                h, m, _, _ = tree.ray_cast(p, d)
                if h is None: return True
                if m.dot(d) > 0.02: return False
                p = h + d * 1e-4
            return True
        dead, at = [], 0
        for slot, o in L:
            me = o.data; sides = (1, -1) if 'keep' in o else (1,)
            for f in me.polygons if tree else ():
                P = [me.vertices[i].co for i in f.vertices]; c = f.center; z = f.normal; x = z.orthogonal().normalized(); y = z.cross(x)
                spots = [c] + [c.lerp(p, 0.96) for p in P] + [c.lerp((P[i] + P[i - 1]) / 2, 0.96) for i in range(len(P))]
                if not any(out(q + z * s * 2e-4, (x * d.x + y * d.y + z * d.z) * s) for s in sides for q in spots for d in ring): dead.append(at + f.index)
            at += len(me.polygons)
        dead = set(dead); was += at
        # scraps of a part cut off from the rest of it go too
        rest = [i for i in range(at) if i not in dead]; isl = welded(V, [F[i] for i in rest]); size, most = {}, {}
        for i, q in zip(rest, isl): size.setdefault(q, []).append(i)
        for q, I in size.items(): most[part[I[0]]] = max(most.get(part[I[0]], 0), len(I))
        for q, I in size.items():
            if len(I) < 0.08 * most[part[I[0]]] or len(I) < 4 <= most[part[I[0]]]: dead |= set(I)
        # a joint between two parts that went with them comes back
        cross = {}
        for i, j in every.overlap(every):
            if part[i] != part[j]: cross.setdefault((min(part[i], part[j]), max(part[i], part[j])), []).append((i, j))
        lives = {part[i] for i in range(at) if i not in dead}; up = {q: q for q in lives}
        def root(i):
            while up[i] != i: i = up[i]
            return i
        for (p, q), L2 in cross.items():
            if p in lives and q in lives and sum(i not in dead and j not in dead for i, j in L2) >= min(4, len(L2)): up[root(p)] = root(q)      # (a graze is no joint)
        near = {}
        for i, f in enumerate(F):
            for v in f: near.setdefault(key(V[v]), []).append(i)
        for (p, q), L2 in sorted(cross.items(), key=lambda e: len(e[1])):
            if p in lives and q in lives and root(p) != root(q): up[root(p)] = root(q); back = set(sum(map(list, L2), [])); dead -= back; dead -= bridge({i for i in back if part[i] == p}, dead, F, V, near) | bridge({i for i in back if part[i] == q}, dead, F, V, near)
        # what went may have been the link between two pieces that stay (an arm inside a cuff, a chest inside a pullover): the shortest strip of it comes back
        over = {}
        for L2 in cross.values():
            for i, j in L2: over.setdefault(i, []).append(j); over.setdefault(j, []).append(i)
        for _ in range(60):
            rest = [i for i in range(at) if i not in dead]; isl = dict(zip(rest, welded(V, [F[i] for i in rest]))); up = {q: q for q in isl.values()}; n = {}
            for i in over:
                if i in isl:
                    for j in over[i]:
                        if j in isl and j > i: k = (isl[i], isl[j]); n[k] = n.get(k, 0) + 1
            for (i, j), c in n.items():
                if c >= 4: up[root(i)] = root(j)
            many = {}
            for i in rest: many.setdefault(root(isl[i]), []).append(i)
            if len(many) < 2: break
            way = set()
            for q in sorted(many.values(), key=len)[:-1]:
                seen, todo, frm = set(q), list(q), {}
                while todo:
                    i = todo.pop(0); found = None
                    for j in [j for v in F[i] for j in near[key(V[v])]] + over.get(i, []):
                        if j in seen: continue
                        seen.add(j); frm[j] = i
                        if j not in dead: found = i; break
                        todo.append(j)
                    if found is not None:
                        while found in frm: way.add(found); found = frm[found]
                        break
            if not way: break
            for i in list(way): way |= {j for v in F[i] for j in near[key(V[v])] if part[j] == part[i]}      # (a strip, not a thread: it is still there when the shape is trimmed)
            dead -= way
        at = 0
        for slot, o in L:
            me = o.data; k = len(me.polygons); D = [i - at for i in dead if at <= i < at + k]; at += k; gone += len(D)
            if D: b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in D], context='FACES'); b.to_mesh(me); b.free()
    print('KELO_BURIED', gone, 'of', was, 'faces')
    for o in [o for o in M.values() if not len(o.data.polygons)]: bpy.data.objects.remove(o)      # (nothing of it is ever seen: it must not be written as an empty thing on no joint, BUG-234)
    return {k: o for k, o in M.items() if alive(o)}
def alive(o):
    try: return len(o.data.polygons) > 0
    except ReferenceError: return False
key = lambda v: (round(v.x * 2e4), round(v.y * 2e4), round(v.z * 2e4))
def welded(V, F): ids = {}; return pieces([[ids.setdefault(key(V[i]), len(ids)) for i in f] for f in F])
def bridge(back, dead, F, V, near):      # the faces from what came back to what never left
    seen, todo, frm = set(back), list(back), {}
    while todo:
        i = todo.pop(0)
        for v in F[i]:
            for j in near[key(V[v])]:
                if j in seen: continue
                seen.add(j); frm[j] = i
                if j not in dead:
                    way = set()
                    while i in frm: way.add(i); i = frm[i]
                    return way
                todo.append(j)
    return set()

def shade(M, far=0.22, rays=20):      # contact shading: how much of the sky each point sees within `far`, on its own bone
    by = {}
    for (n, slot), o in M.items(): by.setdefault(bone(n), []).append((n, o))
    dirs = [Vector((sin(i * 2.39996) * math.sqrt(1 - ((i + .5) / rays) ** 2), cos(i * 2.39996) * math.sqrt(1 - ((i + .5) / rays) ** 2), (i + .5) / rays)) for i in range(rays)]
    for b, L in by.items():
        V, F = [], []
        for n, o in L: W = world(n); k = len(V); V += [W @ v.co for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons]
        tree = BVHTree.FromPolygons(V, F)
        for n, o in L:
            W = world(n); a = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
            G, hid = [], set()
            for v in o.data.vertices:
                got = []
                for side in (1, -1) if n in cloths else (1,):      # (a cloth hangs free: the side that looks away from him counts)
                    p, z = W @ v.co, (W.to_3x3() @ v.normal).normalized() * side; x = z.orthogonal().normalized(); y = z.cross(x); s = under = 0
                    for d in dirs:
                        w = x * d.x + y * d.y + z * d.z; _, m, _, h = tree.ray_cast(p + z * 0.004, w, far)
                        if h is not None: s += (1 - h / far) * 1.0; under += m.dot(w) > 0 or h < 0.016
                    got.append(max(0.3, 1 - 1.05 * s / rays))
                    if under > rays * 0.6 and n not in cloths: hid.add(v.index)
                G.append(0.62 + 0.38 * max(got) if o.get('ruff') else max(got))
            # a corner that lies inside something set on this surface (under a button, a buckle) is dark, and on a coarse surface it blackened the whole face round it: it takes the shade of the open corners next to it
            near, at = {}, {}
            for v in o.data.vertices: at.setdefault(key(v.co), []).append(v.index)
            for e in o.data.edges: i, j = e.vertices; near.setdefault(i, []).append(j); near.setdefault(j, []).append(i)
            V = o.data.vertices; todo = [i for i in hid if any((V[i].co - V[j].co).length > 0.03 for j in near.get(i, ()))]
            for _ in range(6):
                new = {}
                for i in todo:
                    L2 = [G[j] for q in at[key(V[i].co)] for j in near.get(q, ()) if j not in hid]
                    if L2: new[i] = sum(L2) / len(L2)
                if not new: break
                for i, g in new.items(): G[i] = g; hid.discard(i)
                todo = [i for i in todo if i not in new]
            for i, g in enumerate(G): a.data[i].color = (g, g, g, 1)

def save(name, real=(), out=None, clear=()):      # clear: slots one sees through
    M, mine = {}, {p[2].name for p in puts}
    both_sides = {n for n, *_ in puts}; twice = [n for n in both_sides if twins.get(n) in both_sides]
    if twice: raise ValueError('%s is mirrored onto %s, which has parts of its own: give them nodes of their own' % (twice, [twins[n] for n in twice]))
    for o in [x for x in COL.objects if x.name not in mine]: bpy.data.objects.remove(o)      # (shapes only measured on)
    from far import LIT
    for n, slot, o, uv, ang in puts:
        me = o.data; ang = 180 if slot in LIT else ang      # (its own light has no shine: no crisp edges, fewer corners)
        uv = uv or ('m' if slot in real else None)
        for p in me.polygons: p.use_smooth = True
        if uv is None:
            while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        else: L = me.uv_layers.active or me.uv_layers.new(name='UVMap'); L.name = 'UVMap'
        if uv == 'm':
            for p in me.polygons:
                k = max(range(3), key=lambda i: abs(p.normal[i])); a, b = ((2, 1), (0, 2), (0, 1))[k]
                for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; L.data[li].uv = (c[a] * U, c[b] * U)
        # crisp edges where two faces meet sharply
        b = bmesh.new(); b.from_mesh(me); sharp = [e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang)]
        bmesh.ops.split_edges(b, edges=sharp); b.to_mesh(me); b.free()
        M.setdefault((n, slot), []).append(o)
    seen = {k: any(x.data.uv_layers for x in v) and k[1] not in real for k, v in M.items()}
    M = {k: join(v) for k, v in M.items()}
    for k, o in M.items():
        if seen[k]: o['keep'] = 1      # (feathers and flames are seen from both sides)
        if k[1] == 'ruff': o['ruff'] = 1      # (light falls through fur: its roots are not black)
    M = bury(M, clear); shade(M)
    for (n, slot), o in M.items():      # (the big faces decide the shine at a rounded edge: a flat side stays flat right up to it)
        if n not in cloths and slot not in LIT: mod(o, 'WEIGHTED_NORMAL', weight=50, keep_sharp=True)
    conv = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); objs, mats = {}, {}
    def empty(n):
        if n in objs: return objs[n]
        par, at = (nodes[n][0], nodes[n][1].to_translation()) if n in nodes else JOINTS[n]
        e = objs[n] = bpy.data.objects.new(n, None); COL.objects.link(e); e.location = (conv @ Vector(at)) * U
        if n in nodes: e['kelo_move'] = 1
        if n in cloths: e['kelo_cloth'] = json.dumps(cloths[n])
        if par: e.parent = empty(par)
        return e
    for j in list(JOINTS) + list(nodes): empty(j)
    tris = 0
    for (n, slot), o in M.items():
        o.data.transform(S(U) @ conv); o.name = n + '.' + slot; o.parent = objs[n]
        m = mats.get(slot) or bpy.data.materials.new(slot); mats[slot] = m; m.use_nodes = True; o.data.materials.clear(); o.data.materials.append(m)
        for p in o.data.polygons: p.material_index = 0
        if n in twins: c = bpy.data.objects.new(twins[n] + '.' + slot, o.data); COL.objects.link(c); c.parent = objs[twins[n]]; c.scale = (-1, 1, 1)
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles) * (2 if n in twins else 1); print('KELO_T', n, slot, len(o.data.loop_triangles), len(o.data.vertices))
    path = out or os.path.join(ROOT, 'assets', 'models', 'kelo', 'skins', name + '.glb'); os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.environ.get('KELO_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['KELO_BLEND'])
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_extras=True, export_yup=True, export_texcoords=True, export_normals=True, export_colors=True, export_animations=False)
    pack(path); far.add(path); print('KELO', name, 'triangles', tris, 'meshes', len(M), 'bytes', os.path.getsize(path))

# --- packing: the exporter writes 48 bytes a corner; this writes 12 to 16 (KHR_mesh_quantization, read by three.js as it is) ----
def pack(path):
    d = open(path, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]
    size, code = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}, {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
    num = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}; out, views, acc = bytearray(), [], []
    def read(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = num[a['type']]
        return list(struct.unpack_from('<%d%s' % (a['count'] * k, code[a['componentType']]), B, v.get('byteOffset', 0) + a.get('byteOffset', 0))), a, k
    def write(fmt, vals, comp, typ, count, target, extra={}, stride=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': 0, 'target': target, **({'byteStride': stride} if stride else {})}); at = len(out)
        out.extend(struct.pack('<%d%s' % (len(vals), fmt), *vals)); views[-1]['byteLength'] = len(out) - at
        acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': count, 'type': typ, **extra}); return len(acc) - 1
    host = {}
    for nd in J['nodes']:
        if 'mesh' in nd: host.setdefault(nd['mesh'], []).append(nd)
    for mi, me in enumerate(J['meshes']):
        for p in me['primitives']:
            A = p['attributes']; P, a, _ = read(A['POSITION']); c = a['count']
            lo = [min(P[k::3]) for k in range(3)]; hi = [max(P[k::3]) for k in range(3)]; mid = [(x + y) / 2 for x, y in zip(lo, hi)]; ext = max(max(y - x for x, y in zip(lo, hi)) / 2, 1e-6)
            q = [round((P[i] - mid[i % 3]) / ext * 32767) for i in range(len(P))]; q4 = [w for i in range(c) for w in (*q[i * 3:i * 3 + 3], 0)]
            assert 'COLOR_0' in A, 'no shade on ' + me['name'] + ' of ' + str([nd['name'] for nd in host[mi]])
            N, _, _ = read(A['NORMAL']); C, ca, k = read(A['COLOR_0']); top = {5121: 255, 5123: 65535, 5126: 1}[ca['componentType']]      # (the baked shade rides in the byte a normal leaves free)
            byte = lambda x: x - 256 if x > 127 else x
            n4 = [w for i in range(c) for w in (*[max(-127, min(127, round(x * 127))) for x in N[i * 3:i * 3 + 3]], byte(round(C[i * k] / top * 255)))]
            new = {'POSITION': write('h', q4, 5122, 'VEC3', c, 34962, {'normalized': True, 'min': [min(q[k::3]) for k in range(3)], 'max': [max(q[k::3]) for k in range(3)]}, 8),
                   'NORMAL': write('b', n4, 5120, 'VEC3', c, 34962, {'normalized': True}, 4)}
            if 'TEXCOORD_0' in A: uv, _, _ = read(A['TEXCOORD_0']); new['TEXCOORD_0'] = write('h', [max(-32767, min(32767, round(x / 4 * 32767))) for x in uv], 5122, 'VEC2', c, 34962, {'normalized': True})      # (a quarter of its size: up to 4)
            I, _, _ = read(p['indices']); p['attributes'] = new; p['indices'] = write('H' if c < 65536 else 'I', I, 5123 if c < 65536 else 5125, 'SCALAR', len(I), 34963)
            assert len(me['primitives']) == 1
            for nd in host[mi]: m = -1 if 'scale' in nd else 1; nd.pop('rotation', None); assert 'translation' not in nd; nd['translation'] = [m * mid[0], mid[1], mid[2]]; nd['scale'] = [m * ext, ext, ext]
    J.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(out)}], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    J['materials'] = [{'name': m['name']} for m in J['materials']]      # (the game gives him his materials)
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); out += b'\0' * (-len(out) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out)

# --- the robot body most skins share, from a few sizes. Every joint is a ball on its pivot, seated in the part before it: joined in any pose --------
CHEST = [(0, 0.0), (0.17, 0.02), (0.215, 0.08), (0.24, 0.18), (0.245, 0.3), (0.237, 0.42), (0.21, 0.52), (0.16, 0.6), (0.09, 0.645), (0, 0.66)]
SKULL = [(0, 0.0), (0.12, 0.01), (0.215, 0.05), (0.278, 0.12), (0.303, 0.21), (0.31, 0.3), (0.302, 0.39), (0.272, 0.47), (0.215, 0.545), (0.125, 0.598), (0, 0.615)]
PELVIS = [(0, -0.14), (0.09, -0.135), (0.16, -0.1), (0.2, -0.04), (0.21, 0.03), (0.2, 0.09), (0, 0.13)]
def capsule(rt, rb, L, y0=0, bulge=0.008, seg=22):
    p = [(rb * sin(i / 4 * PI / 2), y0 - L - rb * cos(i / 4 * PI / 2) + rb) for i in range(5)] + [(rb + (rt - rb) * f + bulge * sin(PI * f), y0 - L + rb + (L - rb - rt) * f) for f in (0.2, 0.4, 0.6, 0.8)] + [(rt * cos(i / 4 * PI / 2), y0 - rt + rt * sin(i / 4 * PI / 2)) for i in range(5)]
    return lathe(p, seg, sub=1)
def shoulders(R=0.088, slot='shell', ring='amber', x0=0.17, y0=0.565, r0=0.1):      # a sleeve from inside the chest to round the ball of each arm
    for s in (1, -1):
        put('body', slot, tube([(s * x0, y0, 0), (s * (SH[0] - 0.1), SH[1] - 0.01, 0), (s * (SH[0] - 0.045), SH[1], 0)], lambda t: r0 + (R * 0.93 - r0) * t, 24, 3)); put('body', 'joint', torus(max(R * 0.86, math.sqrt(max(0, R * R - 0.0018)) - 0.004), 0.012, 28, 6, M=T(s * (SH[0] - 0.042), SH[1], 0) @ RZ(PI / 2)))
        if ring: put('body', ring, torus(R * 0.98, 0.008, 28, 6, M=T(s * (SH[0] - 0.062), SH[1], 0) @ RZ(PI / 2)))
def ribs(r, ys, slot='joint'): return [torus(r, r * 0.16, 22, 6, M=T(0, y, 0)) for y in ys]
def arms(ball_r=0.088, upper=(0.07, 0.058), elbow=0.056, fore=(0.064, 0.05), slots=('shell', 'shell', 'shell'), cuff='amber', limbs=True):
    both('Arm', slots[0], ball(ball_r, 24, 14)); both('Elbow', 'joint', [ball(elbow, 20, 12)] + ribs(elbow * 0.95, (0.026, 0, -0.026)))
    if limbs:
        both('Arm', slots[1], capsule(*upper, UPPER - 0.01, -0.01)); both('Arm', 'seam', torus(upper[0] * 0.985, 0.0032, 26, 4, M=T(0, -0.105, 0)))
        both('Elbow', slots[2], capsule(*fore, FORE - 0.035, -0.022)); both('Elbow', 'seam', torus(fore[0] * 1.0, 0.0032, 26, 4, M=T(0, -0.12, 0)))
    if cuff: both('Elbow', cuff, torus(fore[1] * 0.99, 0.011, 26, 6, M=T(0, -FORE + 0.045, 0)))
    both('Hand', 'joint', [ball(0.037, 16, 10), cyl(0.03, 0.034, 0.05, 16, M=T(0, -0.012, 0))])
def legs(hip=0.095, thigh=(0.1, 0.082), knee=0.075, shin=(0.085, 0.07), slots=('shell', 'shell'), cap='cover', limbs=True):
    both('Leg', 'joint', ball(hip, 20, 12)); both('Knee', 'joint', [ball(knee, 20, 12)] + ribs(knee * 0.95, (0.034, 0, -0.034)))
    if limbs:
        both('Leg', slots[0], capsule(*thigh, THIGH - 0.01, -0.01)); both('Leg', 'seam', torus(thigh[1] + (thigh[0] - thigh[1]) * 0.55 + 0.0072, 0.0036, 28, 4, M=T(0, -0.2, 0))); both('Knee', slots[1], capsule(*shin, SHIN - 0.03, -0.03)); both('Knee', 'seam', torus(shin[1] + (shin[0] - shin[1]) * 0.45 + 0.0075, 0.0036, 28, 4, M=T(0, -0.23, 0)))
    if cap: both('Knee', cap, ball(0.05, 20, 10, 1, 1.15, 0.5, T(0, 0.002, knee * 0.92)))
    both('Foot', 'joint', ball(0.055, 18, 10))
def boots(w=0.105, h=0.12, l=0.18, toe=0.05, shaft=0.17, r=0.078, slot='shell', sole='rubber', trim='seam', out=None, tread=True):      # upper, shaft, toe seam, a treaded sole with a heel; soles at 0
    X = max(0, w + 0.012 - 0.12) if out is None else out; s0 = 0.03; z = lambda t: toe - l + 2 * l * t; W = lambda t: w * max(0, 1 - abs(2 * t - 1) ** 5) ** (1 / 2.6) * (0.84 - 0.1 * smooth(0.1, 0.36, t) + 0.26 * smooth(0.36, 0.7, t))
    H = lambda t: h * (1 - 0.42 * smooth(0.4, 0.74, t)) * max(0, 1 - abs(2 * t - 1) ** 9) ** (1 / 3); pw = lambda c, e: math.copysign(abs(c) ** e, c); M = T(X, -ANKLE, 0)
    both('Foot', slot, weld(grid(18, 16, lambda u, v: (pw(cos(PI * u), 0.62) * W(v), s0 - 0.006 + pw(sin(PI * u), 0.7) * H(v), z(v)), False, M)))
    if shaft: both('Foot', slot, lathe([(r * 0.9, s0 + h * 0.4), (r, shaft * 0.7), (r * 1.02, shaft - 0.02), (r * 1.1, shaft - 0.012), (r * 1.1, shaft), (r * 0.98, shaft + 0.004), (0.03, shaft - 0.012)], 24, sub=1, M=T(X * 0.5, -ANKLE, 0)))
    out_ = [(math.copysign(1, 0.5 - i / 36) * (W(t) + 0.008), z(t) + (t - 0.5) * 0.016) for i in range(36) for t in ((1 - cos(2 * PI * i / 36)) / 2,)]
    both('Foot', sole, plate(out_, s0, 0.005, 2, M @ T(0, s0 / 2, 0) @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))))
    if trim: both('Foot', trim, tube([(pw(cos(PI * i / 12), 0.62) * (W(0.68) + 0.001), s0 + pw(sin(PI * i / 12), 0.7) * (H(0.68) + 0.001), z(0.68)) for i in range(13)], 0.0035, 5, 1, M=M))
def trunk(chest=CHEST, sx=1.0, sz=0.82, pelvis=PELVIS, slot='shell', hips='cover', belt='amber', neck=True, seams=(0.075, 0.5)):
    put('body', slot, lathe(chest, 40, sx, sz)); put('body', hips, lathe(pelvis, 34, 1.05, 0.82))
    if belt: put('body', belt, torus(r_at(pelvis, 0.06) + 0.002, 0.013, 40, 6, 1.05, 0.82, T(0, 0.06, 0)))
    for y in seams: put('body', 'seam', torus(r_at(chest, y) + 0.001, 0.0045, 44, 4, sx, sz, T(0, y, 0)))
    if neck: put('body', 'rubber', lathe([(0, 0.58), (0.09, 0.6), (0.078, 0.65), (0.076, 0.75), (0, 0.76)], 22, sub=1)); put('body', 'joint', [torus(0.079, 0.013, 24, 6, M=T(0, y, 0)) for y in (0.64, 0.67, 0.7)])
def patch(prof, sx, sz, yc, hy, phi, d=0.012, lift=0.006, narrow=0.2, n=18, m=14):      # a rounded panel lying on a turned shape, its rim turned in
    # (rings round its middle, on the rounded profile the shape is turned from: on the straight one the rim wandered in and out of the shape and looked torn)
    R = spline([(r, y, 0) for r, y in prof], 4); R = [(q.x, q.y) for q in R]; ring = [0, 0.3, 0.55, 0.76, 0.9, 0.97, 1.0]; seg = max(28, 2 * (n + m)); over = 1 + 0.35 * d / hy
    def f(u, v):
        j = round(v * (len(ring))); k = ring[j] if j < len(ring) else over; a = u * 2 * PI; x, y = k * sin(a), k * cos(a)
        return on(R, sx, sz, yc + y * hy, x * phi * (1 - narrow + narrow * y), lift if j < len(ring) else lift - d)[0]
    return outward(weld(grid(seg, len(ring), f, True)))
def outward(o):      # an open shape has no inside for Blender to find: its faces are turned away from its middle
    P = o.data.polygons; c = sum((p.center for p in P), Vector()) / len(P)
    if sum((p.center - c).dot(p.normal) * p.area for p in P) < 0: o.data.flip_normals()
    return o
# --- small things several skins wear --------
def rivets(prof, sx, sz, y, n, r=0.013, a0=0, a1=2 * PI, k=8):      # a row of round heads on a turned shape
    out = []
    for i in range(n): p, q = on(prof, sx, sz, y, a0 + (a1 - a0) * (i + 0.5) / n, 0); out.append(lathe([(r, -r * 0.5), (r * 0.8, r * 0.4), (0, r * 0.62)], k, sub=1, M=facing(p, q) @ RX(PI / 2))); out[-1]['ang'] = 100
    return out
def hoop(prof, sx, sz, y, t, lift=0.002, seg=44, sides=6): return torus(r_at(prof, y) + lift, t, seg, sides, sx, sz, T(0, y, 0))
def disc(r, seg=28, M=None): o = mesh([(0, 0, 0)] + [(r * cos(i / seg * 2 * PI), r * sin(i / seg * 2 * PI), 0) for i in range(seg)], [(0, i + 1, (i + 1) % seg + 1) for i in range(seg)], [(0.5, 0.5)] + [(0.5 + 0.5 * cos(i / seg * 2 * PI), 0.5 + 0.5 * sin(i / seg * 2 * PI)) for i in range(seg)]); return xf(o, M) if M is not None else o      # facing +z, a picture across it
def dome(r, th=1.35, t=0.012, seg=26, n=8, M=None):      # a cap with a rolled rim, over +y; th: how far down it comes
    p = [(0, r * cos(th))] + [(r * sin(th * i / n), r * cos(th * i / n)) for i in range(n + 1)][::-1]; o = lathe(p, seg, sub=1, M=M)
    return join([o, torus(r * sin(th), t, seg, 6, M=(M or Matrix()) @ T(0, r * cos(th), 0))]) if t else o
def noisy(o, amp, k=0, f=1):      # rough, as if broken or grown
    for v in o.data.vertices: c = v.co; v.co = c + v.normal * amp * (sin(c.x * 31 * f + k) * cos(c.y * 27 * f + c.z * 23 * f + k) + 0.5 * sin(c.y * 47 * f + k * 2 + c.x * 19 * f))
    return o
def facet(o, amp=0, k=0): o = noisy(o, amp, k) if amp else o; o['ang'] = 1; return o      # flat faces with crisp edges
def crystal(r, h, M=None, n=6): return facet(lathe([(0, -0.02 * h), (0.8 * r, 0), (r, 0.12 * h), (0.72 * r, 0.62 * h), (0, h)], n, sub=1, M=M))      # a six-sided spire along +y
def rock(r, k=0, M=None, amp=0.12, seg=9, rings=6): o = noisy(ball(r, seg, rings), r * amp, k, 0.12 / r); return facet(xf(o, M) if M is not None else o)
def blade(L, w, kind='leaf', cup=0.2, curl=0.2, nu=4, nv=8, wave=0, M=None):      # a petal or a leaf growing up +y from its stalk, facing +z
    q = (lambda v: sin(PI * min(1, 0.08 + v * 0.92)) ** 0.7) if kind == 'petal' else (lambda v: sin(PI * min(1, 0.03 + v * 0.97) ** 0.72) ** 0.9)
    return grid(nu, nv, lambda u, v: ((u * 2 - 1) * w * q(v), L * v, cup * w * (u * 2 - 1) ** 2 * q(v) - curl * L * v * v + wave * sin(v * 9 + u * 3) * w), False, M)
def ballhead(r, drop, squash, n=16): return [(0 if i in (0, n) else r * cos(-PI / 2 + PI * i / n), -drop + (sin(-PI / 2 + PI * i / n) + 1) * r * squash) for i in range(n + 1)]      # js/skins.js skinBallHead
def zigzag(P, amp, n, seed, r=0.008):      # a lightning bolt along a curve
    import random; q = random.Random(seed); C = [along(P, i / n) for i in range(n + 1)]; C = [c if i in (0, n) else c + Vector((q.uniform(-amp, amp), q.uniform(-amp, amp), q.uniform(-amp, amp))) for i, c in enumerate(C)]
    return tube(C, lambda t: r * (0.55 + 0.9 * sin(PI * t)), 4, 1)
def web(A, B, C, D, nu=6, nv=8, scallop=0.16, billow=-0.05):      # a wing skin between two fingers A-B and C-D (roots A, C; tips B, D), its edge hanging in a curve
    A, B, C, D = map(Vector, (A, B, C, D))
    def f(u, v): k = u * (1 - scallop * sin(PI * v) * u); p = A.lerp(B, k).lerp(C.lerp(D, k), v); return p + Vector((0, 0, billow * sin(PI * v) * u))
    return grid(nu, nv, f)
def iced(o, seed=0, coarse=0):      # every flat face with a depth of its own: its picture runs from the middle (v 0) to the rim (v 1), a stretch of cracks across (u)
    b = bmesh.new(); b.from_mesh(o.data); quads = [f for f in b.faces if len(f.verts) >= 3]; uv = b.loops.layers.uv.verify(); mids = set(bmesh.ops.poke(b, faces=quads)['verts'])
    for i, f in enumerate(b.faces):
        c = f.calc_center_median(); k = (sin(c.x * 91 + c.y * 57 + seed) + sin(c.z * 83 + c.y * 31)) * 0.5
        for l in f.loops: p = l.vert.co; l[uv].uv = (k + (p.x + p.z) * 1.6 + p.y * 0.7, 0.02 if l.vert in mids else 0.98)
    b.to_mesh(o.data); b.free(); o['ang'] = 12; return o
def gear(r, n, t, spokes=5, tooth=0.16, hub=0.22, M=None):      # a toothed wheel across z, open between its spokes
    P = []
    for i in range(n):
        for d, k in ((-0.30, 1 - tooth), (-0.17, 1), (0.17, 1), (0.30, 1 - tooth)): a = (i + d) / n * 2 * PI; P.append((r * k * cos(a), r * k * sin(a)))
    o = plate(P, t, t * 0.12, 1)
    if spokes:
        a0, a1, ri, ro = 0.16, 2 * PI / spokes - 0.16, r * (hub + 0.08), r * (1 - tooth) * 0.8
        for i in range(spokes):
            b = i / spokes * 2 * PI; Q = [(ro * cos(b + a0 + (a1 - a0) * j / 5), ro * sin(b + a0 + (a1 - a0) * j / 5)) for j in range(6)] + [(ri * cos(b + a0 * 1.9 + (a1 - a0 * 2.8) * j / 2), ri * sin(b + a0 * 1.9 + (a1 - a0 * 2.8) * j / 2)) for j in (2, 1, 0)]
            cut(o, plate(Q, t * 3, 0))
    return xf(o, M) if M is not None else o
