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
                   ('glow', 0x3f6dff, 0, .4), ('headlamp', 0xf6f8ff, 0, .2), ('landing', 0xf6f8ff, 0, .15), ('titan1', 0xd9a860, .9, .32), ('titan2', 0xa8557f, .9, .32), ('titan3', 0x4a5cc4, .9, .32), ('titan4', 0x4f9fb0, .9, .32), ('titanfan', 0x4b4a55, .9, .4), ('drl', 0xf6f8ff, 0, .2), ('chrome', 0xdfe3e8, 1, .1), ('alloy', 0x9aa1a9, .9, .35), ('flood', 0xfff4e0, 0, .2), ('shade', 0x000000, 0, 1), ('navred', 0xff2a1c, 0, .3), ('navgreen', 0x1cff5a, 0, .3), ('navwhite', 0xffffff, 0, .3), ('steel', 0x9aa1a9, .9, .35), ('heat1', 0xb08a55, .9, .35), ('heat2', 0x7a5058, .9, .35), ('heat3', 0x46507c, .9, .35), ('tyre', 0x17181a, 0, .9), ('rim', 0x6f757d, .8, .35),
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

def section(L, X):
    """The strips at X as they lie between their rounded edges: [(from, to)]."""
    P = [Vector((X, l[0](X), l[1](X))) for l in L]; w = [(l[3] if len(l) > 3 else 0) for l in L]; out = []
    for k in range(len(P)-1):
        d = P[k+1]-P[k]; l = d.length; e = d/l if l > 1e-9 else d; a, b = [min(v, .3*l) for v in (w[k], w[k+1])]; out.append((P[k]+e*a, P[k+1]-e*b))
    return out
def _edge(L, X, k):
    """The middle of the rounded edge along line k: a quarter of its corner's height is taken off."""
    S = section(L, X); m = (S[k-1][1]+S[k][0])/2; return m + (Vector((X, L[k][0](X), L[k][1](X)))-m)*.75
def _bow(p, d, b, t, own):
    l = d.length
    if l < 1e-9: return own
    e = d/l; u = Vector((0, -e.z, e.y)); u = u if u.dot(own) > 0 else -u; g = 4*b*(1-2*t)*(1 if Vector((0, -e.z, e.y)).dot(own) > 0 else -1); return (own - e*g).normalized()

class Skin:
    body = 'body'
    """Half a body. lines: [(y(X), z(X), bulge of the strip above it)] from the keel to the crown; stations: the X where it has a section."""
    def __init__(s, lines, stations, segs=3):
        s.L, s.F = lines, []; st = sorted(set(stations)); n = len(lines)-1
        # one row of points for each station: every strip with its own normal, and between two strips a rounded edge as wide as the line says (its 4th number)
        S = [section(lines, X) for X in st]; way = []
        for i in range(len(st)):
            r = []
            for k in range(n):
                a, b = S[i][k]; u = S[min(i+1, len(st)-1)][k]; d = S[max(i-1, 0)][k]; al = ((u[0]+u[1])-(d[0]+d[1])); ac = b-a
                if ac.length < 1e-6: ac = u[1]-u[0]
                v = al.cross(ac); r.append(v.normalized() if v.length > 1e-9 else Vector((0, 1, 0)))
            way.append(r)
        flat = lambda v: Vector((v.x, v.y, 0)).normalized() if abs(v.y) > .05 else v
        def lean(i, k, up):       # (towards its neighbour the surface already bends a little, as lacquer over a real edge does)
            v = way[i][k]; j = k+1 if up else k-1
            if j < 0 or j >= n: return flat(v) if v.y*(1 if up else -1) > .5 else v
            w = lines[max(k, j)][3:]; q = way[i][j]; return (v + q*.45).normalized() if w and w[0] and v.dot(q) > .25 else v
        for k in range(n):
            b = lines[k][2]; rows = []
            for i in range(len(st)):
                p, q = S[i][k]; d = q-p; nn = Vector((0, -d.z, d.y)); lo, hi = lean(i, k, False), lean(i, k, True); own = way[i][k]; r = []
                if k and lines[k][3:]: m = S[i][k-1][1]; r.append((_edge(lines, st[i], k), (lean(i, k-1, True)+lo).normalized()))
                for j in range(segs+1):
                    t = j/segs; v = own if segs == 1 else (own + (nn.normalized()*0 if nn.length < 1e-9 else -d.normalized()*(4*b*(1-2*t)))).normalized() if b else own
                    r.append((p + d*t + nn*(4*b*t*(1-t)), (lo if t == 0 else hi if t == 1 else own) if not b or segs == 1 else _bow(p, d, b, t, own)))
                if k < n-1 and lines[k+1][3:]: r.append((_edge(lines, st[i], k+1), (hi+lean(i, k+1, False)).normalized()))
                rows.append(r)
            for A, B in zip(rows, rows[1:]):
                for j in range(len(A)-1):
                    v = [tuple(p)+tuple(q) for p, q in (A[j], A[j+1], B[j+1], B[j])]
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

SOFT = .011      # (how wide a plate's edges are rounded, metres; 0: sharp)
def plates(V, F, side=1, part='body', deep=.10, wall='carbon', up=0, soft=None):
    """Flat facets whose edges are rounded a little: V name -> (X, y, z) on the right side, F [(names, material)]; along its rim a wall runs `deep` into the body. up: all of it stands out so far more (z)."""
    P = {k: Vector((MAST-v[0], v[1], v[2]+up)) for k, v in V.items()}; E, made, w = {}, {}, soft; T = []
    if w is None: size = max((P[a]-P[b]).length for f, _ in F for a in f for b in f); w = SOFT if size > .55 else 0      # (small ones stay sharp: nobody sees it)
    for names, m in F:
        p = [P[k] for k in names]; n = sum(((p[i]-p[0]).cross(p[i+1]-p[0]) for i in range(1, len(p)-1)), Vector()).normalized()
        if n.dot(Vector((.15 if n.x > 0 else -.15, .25 if n.y > 0 else -.25, 1))) < 0: n = -n
        T.append((names, m, p, n))
    for f, (names, m, p, n) in enumerate(T):
        for i, a in enumerate(names): b = names[(i+1) % len(names)]; E.setdefault(frozenset((a, b)), []).append((f, a, b))
    deep_ = Vector((0, 0, -1)); inn = {}; wn = {}
    for e, L in E.items():      # (the wall's own way out, along the rim)
        if len(L) == 1:
            f, a, b = L[0]; n = (P[b]-P[a]).cross(deep_); c = sum(T[f][2], Vector())/len(T[f][2])
            if n.length > 1e-9: n.normalize(); wn[e] = -n if n.dot((P[a]+P[b])/2-c) < 0 else n
    def width(e, f):
        L = E[e]
        if len(L) == 1: return min(w, deep*.4) if e in wn else 0
        g = [q[0] for q in L if q[0] != f]; return w if g and T[f][3].dot(T[g[0]][3]) < .9986 else 0
    for f, (names, m, p, n) in enumerate(T):
        q = len(names)
        for i, a in enumerate(names):
            u, v = p[i-1]-p[i], p[(i+1) % q]-p[i]; lu, lv = u.length, v.length; u = u/lu; v = v/lv; sn = v.cross(u).dot(n); w0, w1 = width(frozenset((names[i-1], a)), f), width(frozenset((a, names[(i+1) % q])), f)
            ccw = 1 if sum(((p[j]-p[0]).cross(p[(j+1)]-p[0]) for j in range(1, q-1)), Vector()).dot(n) > 0 else -1; sn *= ccw
            d = (v*w0 + u*w1)/sn if abs(sn) > .2 else (n.cross(v)*ccw*max(w0, w1)); mx = .33*min(lu, lv); d = d*(mx/d.length) if d.length > mx else d
            t = Vector(n)      # (its shine leans to the neighbours' at the corner)
            for e in (frozenset((names[i-1], a)), frozenset((a, names[(i+1) % q]))):
                for g, *_ in E[e]:
                    if g != f and T[g][3].dot(n) > .3: t += T[g][3]*.32
                if e in wn: t += wn[e]*.12
            inn[f, a] = (p[i]+d, t.normalized())
        if m: made.setdefault(m, []).append(([inn[f, a][0] for a in names], [inn[f, a][1] for a in names]))
    low = {}
    for e, L in E.items():
        m = T[L[0][0]][1]
        if len(L) > 1:
            (f, a, b), (g, *_) = L[:2]; m = m or T[g][1]
            if m and width(e, f): A, B, C, D = inn[f, a], inn[f, b], inn[g, b], inn[g, a]; made.setdefault(m, []).append(([A[0], B[0], C[0], D[0]], [A[1], B[1], C[1], D[1]]))
            continue
        if e not in wn: continue
        f, a, b = L[0]; k = min(w, deep*.4); A, B = P[a]+deep_*k, P[b]+deep_*k; n = wn[e]
        for q in (a, b): low.setdefault(q, []).append((f, n))
        if m and w: made.setdefault(m, []).append(([inn[f, a][0], inn[f, b][0], B, A], [inn[f, a][1], inn[f, b][1], (n+T[f][3]*.35).normalized(), (n+T[f][3]*.35).normalized()]))
        made.setdefault(wall, []).append(([A, P[a]+deep_*deep, P[b]+deep_*deep, B], [n]*4))
    if w:
        for k in P:      # (where edges meet: the little face between their corners)
            fs = [f for f in range(len(T)) if k in T[f][0]]
            if not fs or not T[fs[0]][1] or len(fs)+(k in low) < 2 or (len(fs) == 2 and k not in low): continue
            c = [inn[f, k] for f in fs]; n = sum((q[1] for q in c), Vector()).normalized()
            if k in low: c.append((P[k]+deep_*min(w, deep*.4), (n+sum((q for _, q in low[k]), Vector()).normalized()*1.2).normalized()))
            o = sum((q[0] for q in c), Vector())/len(c); x = (c[0][0]-o); x = x-n*x.dot(n)
            if x.length < 1e-7: continue
            x.normalize(); y = n.cross(x); c.sort(key=lambda q: math.atan2((q[0]-o).dot(y), (q[0]-o).dot(x))); made.setdefault(T[fs[0]][1], []).append(([q[0] for q in c], [q[1] for q in c]))
    for m, L in made.items(): raw(part, m, L, side)

def smooth(F, deg):
    """Faces with flat normals [([points], [normals])]: rounded over where the bend is small, the larger face leading."""
    at_ = {}; k = lambda p: tuple(round(c, 4) for c in p)
    size = lambda P: sum(((P[i]-P[0]).cross(P[i+1]-P[0]) for i in range(1, len(P)-1)), Vector()).length
    for P, Nn in F:
        for p in P: at_.setdefault(k(p), []).append((Nn[0], size(P)**.5))
    c = math.cos(math.radians(deg)); return [(P, [sum((n*a for n, a in at_[k(p)] if n.dot(Nn[0]) > c), Vector()).normalized() for p in P]) for P, Nn in F]
def soften(o, r, n=3):
    """An outline [(y, z)] with its corners rounded: n points each, never more than a third of a side."""
    out = []
    for i, p in enumerate(o):
        p = Vector(p); a, b = Vector(o[i-1])-p, Vector(o[(i+1) % len(o)])-p; ra, rb = min(r, a.length*.33), min(r, b.length*.33); A, B = p+a.normalized()*ra, p+b.normalized()*rb
        for j in range(n): t = j/(n-1); out.append(tuple(A*(1-t)**2 + p*2*t*(1-t) + B*t*t))
    return out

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
    bpy.context.view_layer.update(); path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models', FOLDER, name+'.glb')); export(path); import subprocess; subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'slim.mjs'), path], check=True); import shutil; os.environ.get('RAW') and shutil.copy(path, os.environ['RAW']); subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lod.mjs'), *(('.012', '.012') if name == 'far' else ('.0012', '.0035')), path], check=True)

def on_skin(L, X, y):
    """How far out (z) the body lies at X, y (upper side)."""
    Q = []
    for k, (p, q) in enumerate(section(L, X)):
        if k and L[k][3:]: Q.append((_edge(L, X, k), 0))
        Q += [(p, L[k][2]), (q, 0)]
    for (p, b), (q, _) in list(zip(Q, Q[1:]))[::-1]:
        a, za, c, zc = p.y, p.z, q.y, q.z
        if min(a, c)-1e-6 <= y <= max(a, c)+1e-6 and abs(c-a) > 1e-6: t = (y-a)/(c-a); return za + (zc-za)*t + abs(c-a)*4*b*t*(1-t)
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
