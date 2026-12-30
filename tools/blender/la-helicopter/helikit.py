# The penthouse's helicopter after Jeremiah's drawing A-402: what its scripts share (CC0, own work), on tools/blender/vehicles/look.py.
# Metres. Model frame: x forward (the nose), y up from the ground, z to its right; the origin under the rotor's mast.
# The scripts write stations as on the drawing's side view, X metres back from the nose: x = MAST - X.
# A body is a skin over lines that run from nose to tail (keel, chine, belt, shoulder, crown); windows, stripes, the door and the like are
# outlines on the side view (X, y), cut out of the skin exactly, so each follows the body's shape and stands proud of it or lies in it.
import bisect, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'vehicles'))
from look import *
import look, vkit
from mathutils.geometry import tessellate_polygon
MAST = 6.0
FOLDER = 'la-helicopter'
for n, c, m, r in (('lacquer', 0x14233f, .3, .25), ('sapphire', 0x24406f, .3, .25), ('field', 0x16267a, 0, .5), ('steelblue', 0x4d6f9f, .3, .25), ('carbon', 0x141a26, .2, .4), ('gold', 0xc79a4a, 1, .28), ('bronze', 0xa8783a, 1, .38), ('smoked', 0x1a2026, 0, .05), ('dark', 0x0d0f13, 0, .8), ('blade', 0x1b1e23, .1, .5),
                   ('glow', 0x3f6dff, 0, .4), ('headlamp', 0xf6f8ff, 0, .2), ('landing', 0xf6f8ff, 0, .15), ('flood', 0xfff4e0, 0, .2), ('shade', 0x000000, 0, 1), ('navred', 0xff2a1c, 0, .3), ('navgreen', 0x1cff5a, 0, .3), ('navwhite', 0xffffff, 0, .3), ('steel', 0x9aa1a9, .9, .35), ('tyre', 0x17181a, 0, .9), ('rim', 0x6f757d, .8, .35),
                   ('leather', 0xece3d2, 0, .55), ('navyleather', 0x1c2a4c, 0, .55), ('walnut', 0x5a3822, 0, .4), ('marble', 0x14130f, 0, .12), ('carpet', 0x1f2f57, 0, .95), ('starlight', 0x0c1430, 0, .8), ('lining', 0xefe8db, 0, .7),
                   ('soffit', 0x1b2747, 0, .7), ('warm', 0xffe2ae, 0, .5), ('display', 0x0b1626, 0, .15), ('panel', 0x22262d, 0, .7), ('quilt', 0xece3d2, 0, .55), ('starline', 0xc79a4a, .8, .4), ('spot', 0xfff0d0, 0, .3), ('strap', 0xd7a02c, 0, .8), ('farglass', 0x0b0f14, .2, .08), ('clear', 0xdfeaf0, 0, .03), ('wine', 0xe9b949, 0, .1), ('ceramic', 0xf1f0ec, 0, .15), ('case', 0x3a2a1f, 0, .5)):
    colour(n, c, m, r)

def curve(*pts):
    """A smooth line through (X, value) that never overshoots (monotone cubic)."""
    xs = [p[0] for p in pts]; v = [p[1] for p in pts]; n = len(xs); d = [(v[i+1]-v[i])/(xs[i+1]-xs[i]) for i in range(n-1)]
    m = [d[0]] + [0 if d[i-1]*d[i] <= 0 else 2*d[i-1]*d[i]/(d[i-1]+d[i]) for i in range(1, n-1)] + [d[-1]]
    def f(x):
        if x <= xs[0]: return v[0]
        if x >= xs[-1]: return v[-1]
        i = bisect.bisect_right(xs, x) - 1; h = xs[i+1]-xs[i]; t = (x-xs[i])/h
        return (1+2*t)*(1-t)**2*v[i] + t*(1-t)**2*h*m[i] + t*t*(3-2*t)*v[i+1] + t*t*(t-1)*h*m[i+1]
    return f

class Skin:
    body = 'body'
    """Half a body. lines: [(y(X), z(X), bulge of the strip above it)] from the keel to the crown; stations: the X where it has a section."""
    def __init__(s, lines, stations, segs=3):
        s.L, s.F = lines, []; st = sorted(set(stations)); G = []
        for X in st:
            row = []
            for k in range(len(lines)-1):
                (ya, za, b), (yb, zb, _) = lines[k], lines[k+1]; a, c = Vector((X, ya(X), za(X))), Vector((X, yb(X), zb(X))); d = c - a; nn = Vector((0, -d.z, d.y)); q = []
                for j in range(segs+1): t = j/segs; q.append(a + d*t + nn*(4*b*t*(1-t)))
                row.append(q)
            G.append(row)
        # (normals from the strip's own surface, so the lines between strips stay sharp)
        for k in range(len(lines)-1):
            P = [g[k] for g in G]; N = []
            for i in range(len(P)):
                r = []
                for j in range(segs+1):
                    a = P[min(i+1, len(P)-1)][j] - P[max(i-1, 0)][j]; b = P[i][min(j+1, segs)] - P[i][max(j-1, 0)]
                    if b.length < 1e-6: b = P[min(i+1, len(P)-1)][min(j+1, segs)] - P[min(i+1, len(P)-1)][max(j-1, 0)]
                    n = a.cross(b); r.append(n.normalized() if n.length > 1e-9 else Vector((0, 1, 0)))
                N.append(r)
            for i in range(len(P)-1):
                for j in range(segs):
                    v = [tuple(P[a][b]) + tuple(N[a][b]) for a, b in ((i, j), (i, j+1), (i+1, j+1), (i+1, j))]
                    for t in ((v[0], v[1], v[2]), (v[0], v[2], v[3])):
                        if (Vector(t[1][:3])-Vector(t[0][:3])).cross(Vector(t[2][:3])-Vector(t[0][:3])).length > 1e-8: s.F.append([list(t), {'m': 'lacquer', 'k': k}])
    def cut(s, outline, top=False, where=None, **tag):
        """Everything inside the outline [(X, y)] (top: [(X, z)] seen from above) gets the tags: m (material; None: open), part, up (stands proud), wall (its sides)."""
        ax = 2 if top else 1; pcs = tag.pop('pieces', None) or ([outline] if _convex(outline) else [[outline[i] for i in t] for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in outline]])])
        for pc in pcs:
            pc = _ccw(pc); x0, x1, y0, y1 = min(p[0] for p in pc), max(p[0] for p in pc), min(p[1] for p in pc), max(p[1] for p in pc); out = []
            for poly, t in s.F:
                if (where and not where(poly, t)) or max(v[0] for v in poly) <= x0+1e-6 or min(v[0] for v in poly) >= x1-1e-6 or max(v[ax] for v in poly) <= y0+1e-6 or min(v[ax] for v in poly) >= y1-1e-6: out.append([poly, t]); continue
                rest, bits = poly, []
                for a, b in zip(pc, pc[1:]+pc[:1]):
                    i, o = _split(rest, a, b, ax)
                    if o: bits.append(o)
                    rest = i
                    if not rest: break
                if not rest: out.append([poly, t]); continue
                out += [[b, dict(t)] for b in bits]; out.append([rest, {**t, **tag}])
            s.F = out
    def band(s, pts, w, **tag):
        """A stripe w wide along the points (its width may change: [w at each point]) on the side view."""
        P = [Vector(p) for p in pts]; W = w if isinstance(w, (list, tuple)) else [w]*len(P); L, R = [], []
        for i, p in enumerate(P):
            a = (P[i]-P[i-1]).normalized() if i else None; b = (P[i+1]-P[i]).normalized() if i < len(P)-1 else None; t = ((a or b)+(b or a)).normalized(); n = Vector((-t.y, t.x)); k = 1/max(.4, n.dot(Vector((-(b or a).y, (b or a).x))))
            L.append(p + n*W[i]/2*k); R.append(p - n*W[i]/2*k)
        s.cut(None, pieces=[[tuple(L[i]), tuple(L[i+1]), tuple(R[i+1]), tuple(R[i])] for i in range(len(P)-1)], **tag)
    def frame(s, outline, w, **tag): s.band(list(outline)+[outline[0], outline[1]], w, **tag)
    def build(s, side=1, shape=None, inside=False):
        """Into the open parts' meshes; side: 1 right, -1 left. shape(X, y, z, tag) -> how far a point stands out (beside the tag's own `up`)."""
        F = _stitch(s.F); made = {}; key = lambda v: (round(v[0], 4), round(v[1], 4), round(v[2], 4)); mean = {}
        for poly, t in F:      # (a point on a sharp line stands out one way, whichever strip it is asked for: no gap opens along the line)
            for v in poly: mean.setdefault(key(v), set()).add((round(-v[3], 3), round(v[4], 3), round(v[5], 3)))
        def way(v): return sum((Vector(n) for n in mean[key(v)]), Vector()).normalized()
        def lift(v, t):
            u = t.get('up', 0) + (shape(v[0], v[1], v[2], t) if shape else 0); return Vector((MAST - v[0], v[1], v[2])) + way(v)*u
        group = lambda t: (t.get('g'), t.get('part'), t.get('m'), t.get('up', 0)); edges = {}
        for poly, t in F:
            for a, b in zip(poly, poly[1:]+poly[:1]): edges.setdefault((key(a), key(b)), []).append((t, a, b))
        for poly, t in F:
            m = t.get('m')
            if m: made.setdefault((t.get('part'), m), []).append(([lift(v, t) for v in poly], [Vector((-v[3], v[4], v[5])) for v in poly]))
            for a, b in zip(poly, poly[1:]+poly[:1]):          # (a wall where the neighbour lies deeper, or is open)
                o = edges.get((key(b), key(a)))
                if not o or not m: continue
                T = o[0][0]
                if group(T) == group(t) and T.get('m') == m: continue
                A, B = lift(a, t), lift(b, t)
                if T.get('m'): A1, B1 = lift(a, T), lift(b, T)
                else: d = T.get('deep', .06); A1, B1 = [Vector((MAST-v[0], v[1], v[2])) - way(v)*d for v in (a, b)]
                na = Vector((-a[3], a[4], a[5])); h = (A-A1).dot(na) + (B-B1).dot(Vector((-b[3], b[4], b[5])))
                if h < 4e-4: continue
                n = (B-A).cross(A1-A); n = n.normalized() if n.length > 1e-9 else na
                made.setdefault((t.get('part'), T.get('wall') if not T.get('m') and T.get('wall') else t.get('wall') or m), []).append(([A, A1, B1, B], [-n]*4))
        for (part, m), L in made.items(): raw(part or s.body, m, [(P, [-n for n in N]) for P, N in L] if inside else L, side)

_raw = {}
PIVOT = {}      # a part's own origin (model frame), for the pieces of a skin that move with it
def raw(part, m, faces, side=1):
    """Faces with their own normals: [([points], [normals])]."""
    to = _raw.setdefault((part, m), [])
    for P, N in faces:
        if side < 0: P, N = [Vector((p.x, p.y, -p.z)) for p in P], [Vector((n.x, n.y, -n.z)) for n in N]
        k = sum(((P[i]-P[0]).cross(P[i+1]-P[0]) for i in range(1, len(P)-1)), Vector())
        if k.length < 1e-9: continue
        if k.dot(sum(N, Vector())) < 0: P, N = P[::-1], N[::-1]
        to.append((P, N))
def _convex(o):
    s = [(_x(o[i-2], o[i-1], o[i])) for i in range(len(o))]; return all(v >= -1e-9 for v in s) or all(v <= 1e-9 for v in s)
def _x(a, b, c): return (b[0]-a[0])*(c[1]-b[1]) - (b[1]-a[1])*(c[0]-b[0])
def _ccw(o): return list(o) if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(o, list(o[1:])+[o[0]])) > 0 else list(o)[::-1]
def _split(poly, a, b, ax):
    d = [(b[0]-a[0])*(v[ax]-a[1]) - (b[1]-a[1])*(v[0]-a[0]) for v in poly]; l = math.hypot(b[0]-a[0], b[1]-a[1]) or 1; d = [0 if abs(q/l) < 1e-5 else q for q in d]; I, O = [], []
    for i, v in enumerate(poly):
        w = poly[(i+1) % len(poly)]; e, f = d[i], d[(i+1) % len(poly)]
        if e >= 0: I.append(v)
        if e <= 0: O.append(v)
        if e*f < 0: t = e/(e-f); q = [p+(r-p)*t for p, r in zip(v, w)]; I.append(q); O.append(q)
    return (I if any(q > 0 for q in d) else None), (O if any(q < 0 for q in d) else None)
def _stitch(F):
    """Every corner that lies on a neighbour's edge becomes a corner there too: no hair cracks."""
    pts = {}; 
    for poly, t in F:
        for v in poly: pts[(round(v[0], 4), round(v[1], 4), round(v[2], 4))] = v
    H = {}; c = .12
    for k, v in pts.items(): H.setdefault((int(k[0]//c), int(k[1]//c)), []).append((k, v))
    out = []
    for poly, t in F:
        new = []
        for a, b in zip(poly, poly[1:]+poly[:1]):
            new.append(a); A, B = Vector(a[:3]), Vector(b[:3]); d = B-A; l = d.length
            if l < 2e-4: continue
            on = []
            for i in range(int((min(a[0], b[0])-.001)//c), int((max(a[0], b[0])+.001)//c)+1):
                for j in range(int((min(a[1], b[1])-.001)//c), int((max(a[1], b[1])+.001)//c)+1):
                    for k, v in H.get((i, j), ()):
                        p = Vector(v[:3]); q = (p-A).dot(d)/l
                        if 2e-4 < q < l-2e-4 and (p-A-d*q/l).length < 1.5e-4: on.append((q, v))
            for q, v in sorted(on, key=lambda z: z[0]):
                w = [x+(y-x)*q/l for x, y in zip(a, b)]; new.append(list(v[:3])+w[3:])
        ded = [v for i, v in enumerate(new) if (Vector(v[:3])-Vector(new[i-1][:3])).length > 1.2e-4]
        if len(ded) > 2: out.append((ded, t))
    return out

def plates(V, F, side=1, part='body', deep=.10, wall='carbon', up=0, cap=None):
    """Flat facets with sharp edges: V name -> (X, y, z) on the right side, F [(names, material)]; along its rim a wall runs `deep` into the body. up: all of it stands out so far more (z)."""
    P = {k: Vector((MAST-v[0], v[1], v[2]+up)) for k, v in V.items()}; E, made = {}, {}
    for names, m in F:
        p = [P[k] for k in names]; n = sum(((p[i]-p[0]).cross(p[i+1]-p[0]) for i in range(1, len(p)-1)), Vector()).normalized()
        if n.dot(Vector((.15 if n.x > 0 else -.15, .25 if n.y > 0 else -.25, 1))) < 0: n = -n
        if m: made.setdefault(m, []).append((p, [n]*len(p)))
        for a, b in zip(names, list(names[1:])+[names[0]]): E.setdefault(frozenset((a, b)), []).append((a, b, sum(p, Vector())/len(p)))
    for e, L in E.items():
        if len(L) > 1: continue
        a, b, c = L[0]; A, B = P[a], P[b]; d = Vector((0, 0, -deep)); n = (B-A).cross(d)
        if n.length < 1e-9: continue
        n.normalize(); n = -n if n.dot((A+B)/2-c) < 0 else n; made.setdefault(wall, []).append(([A, A+d, B+d, B], [n]*4))
    for m, L in made.items(): raw(part, m, L, side)

def rounded(x0, x1, y0, y1, r, n=5):
    """A rectangle with round corners, [(X, y)]."""
    return [(cx + r*math.cos(math.radians(a0+90*i/n)), cy + r*math.sin(math.radians(a0+90*i/n))) for cx, cy, a0 in ((x1-r, y1-r, 0), (x0+r, y1-r, 90), (x0+r, y0+r, 180), (x1-r, y0+r, 270)) for i in range(n+1)]
def grow(o, d):
    """The outline d wider all round (d < 0: narrower)."""
    o = _ccw(o); out = []
    for i, p in enumerate(o):
        a, b = Vector(p)-Vector(o[i-1]), Vector(o[(i+1) % len(o)])-Vector(p); a.normalize(); b.normalize(); na, nb = Vector((a.y, -a.x)), Vector((b.y, -b.x)); n = (na+nb).normalized(); out.append(tuple(Vector(p)+n*d/max(.35, n.dot(na))))
    return out
def pad(x0, x1, y0, y1, z0, z1, m, r=.03): box(x0, x1, y0, y1, z0, z1, m, r, 3)

def gather():
    """All that was drawn as things in the scene, one for each part and material, in the model's own frame: [(part, material, object)]."""
    out = []
    for (p, m), bm in look._bm.items(): out.append((p, m, bm))
    for (p, m), L in _raw.items():
        bm = bmesh.new(); o = Vector(PIVOT.get(p, (0, 0, 0)))
        for P, N in L:
            f = bm.faces.new([bm.verts.new(vkit.g2b(*(q-o))) for q in P]); f.normal_update()
            if f.normal.dot(vkit.g2b(*sum(N, Vector()))) < 0: f.normal_flip()
        out.append((p, m, bm))
    res = []
    for p, m, bm in out:
        me = bpy.data.meshes.new(p+'__'+m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(p+'__'+m, me); bpy.context.scene.collection.objects.link(o); res.append((p, m, o))
    look._bm.clear(); _raw.clear(); return res

def done(name, angle=38):
    """One mesh for each part and material, its texture laid out in metres, and the file."""
    objs = {}
    for (p, m), bm in look._bm.items():
        me = bpy.data.meshes.new('q'); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o)
        for f in me.polygons: f.use_smooth = True
        me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(angle); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
        bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='w'); me = o.data; me.calc_normals_split(); objs.setdefault((p, m), []).append(([tuple(v.co) for v in me.vertices], [(list(f.vertices), [tuple(me.loops[l].normal) for l in f.loop_indices]) for f in me.polygons])); bpy.data.objects.remove(o)
    look._bm.clear()
    for (p, m), L in _raw.items():
        V, F = [], []
        o = Vector(PIVOT.get(p, (0, 0, 0)))
        for P, N in L: n = len(V); V += [tuple(vkit.g2b(*(q-o))) for q in P]; F.append((list(range(n, n+len(P))), [tuple(vkit.g2b(*q).normalized()) for q in N]))
        objs.setdefault((p, m), []).append((V, F))
    _raw.clear()
    for (p, m), L in objs.items():
        V, F, N = [], [], []
        for v, f in L:
            n = len(V); V += v
            for q, r in f: F.append([i+n for i in q]); N += r
        me = bpy.data.meshes.new(p+'__'+m); me.from_pydata(V, [], F); me.materials.append(M(m)); uv = me.uv_layers.new(name='UVMap')
        for f in me.polygons:
            f.use_smooth = True; a = max(range(3), key=lambda i: abs(f.normal[i]))
            for l in f.loop_indices: c = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = (c[0], c[2]) if a == 1 else (c[0], -c[1]) if a == 2 else (-c[1], c[2])      # (metres: along the body and up; along and across; across and up)
        me.use_auto_smooth = True; me.auto_smooth_angle = math.pi; me.normals_split_custom_set(N); o = bpy.data.objects.new(p+'__'+m, me); bpy.context.scene.collection.objects.link(o); o.parent = bpy.data.objects[p]
    bpy.context.view_layer.update(); path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models', FOLDER, name+'.glb')); export(path); import subprocess; subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'slim.mjs'), path], check=True); subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lod.mjs'), *(('.012', '.012') if name == 'far' else ('.0004', '.005')), path], check=True)

def on_skin(L, X, y):
    """How far out (z) the body lies at X, y (upper side)."""
    P = [(l[0](X), l[1](X)) for l in L]
    for (a, za), (b, zb), l in list(zip(P, P[1:], L))[::-1]:
        if min(a, b) - 1e-6 <= y <= max(a, b) + 1e-6 and abs(b-a) > 1e-6: t = (y-a)/(b-a); n = Vector((-(zb-za), b-a)); return za + (zb-za)*t + abs(b-a)*4*l[2]*t*(1-t)
    return 0
def strip(part, A, B, m, side=1, inward=None):
    """A band of faces between two rings of points (closed), seen from the ring's middle (inward) or from outside."""
    c = sum(A, Vector())/len(A); F = []
    for i in range(len(A)):
        j = (i+1) % len(A); q = [A[i], A[j], B[j], B[i]]; n = (A[j]-A[i]).cross(B[i]-A[i])
        if n.length < 1e-9: continue
        n.normalize(); mid = (A[i]+A[j])/2
        if n.dot(c-mid)*(1 if inward else -1) < 0: n = -n
        F.append((q, [n]*4))
    raw(part, m, F, side)
def denser(o, d=.12):
    """The outline with a corner at least every d."""
    out = []
    for a, b in zip(o, list(o[1:])+[o[0]]):
        n = max(1, math.ceil(math.dist(a, b)/d)); out += [(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    return out
