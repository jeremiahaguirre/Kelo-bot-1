# The pier's carousel round its horses (js/lacoast.js laCarouselHouse): what turns with them and the pavilion that stands (CC0, own work).
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/la-vehicles/carousel.py   ->  assets/models/la-vehicles/carousel.glb
#
# After the old wooden carousels (Philadelphia Toboggan, Looff; shapes est. from pictures) on the pier's plan (L-102): platform 7.2 u in radius and 0.4 high, eight posts at
# 8.0 u, an octagonal roof with a dome and a lantern, 13.6 u high. Drawn in the game's units round the carousel's middle on the pier's deck (y up, z to the gate), stored in metres.
# Turn: planks with trim, the drum with five painted panels and five mirrors, sweeps and ceiling, ten rounding boards. Stay: posts, eaves, striped canopy, dome.
# Horse i hangs at the angle i/10 of a turn, 5.4 u out, its pole 0.46 u before it: the ceiling has a brass ring there. No lamps: the bulbs only glow (js/lacoast.js lights them after dark).
import bpy, bmesh, math, os, random, sys
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'vehicles'))
from look import pack
U, PI = 1.6, math.pi; sin, cos, tan = math.sin, math.cos, math.tan
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(5)
lin = lambda h: tuple((c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (((h >> k) & 255)/255 for k in (16, 8, 0)))
mix = lambda a, b, t: tuple(x + (y-x)*t for x, y in zip(a, b))
IVORY, CREAM, RED, WINE, NAVY, TEAL, WHITE, DARK = map(lin, (0xeadfc6, 0xfde68a, 0xb91c1c, 0x7a1420, 0x1d3f86, 0x1f7a78, 0xf1ebdf, 0x2a1a10)); GOLD = (1, 1, 1)
parts = {}
def add(node, mat, P, F, c=WHITE, out=None, light=None):
    """Points and faces, one colour or one a point; light: which way each point is lit, if not as it lies; out: which way a sheet faces (a direction, or None for a closed shape)."""
    b = bmesh.new(); L = b.verts.layers.float_color.new('Color'); NL = b.verts.layers.float_vector.new('N'); vs = []
    for i, p in enumerate(P): v = b.verts.new(p); v[L] = (*(c[i] if isinstance(c, list) else c), 1); v[NL] = light[i] if light else (0, 0, 0); vs.append(v)
    for f in F:
        if len(set(f)) > 2:
            try: b.faces.new([vs[i] for i in f])
            except ValueError: pass
    if out is None: bmesh.ops.recalc_face_normals(b, faces=b.faces)
    else:
        b.normal_update(); o = V(out); w = [f for f in b.faces if f.normal.dot(o) < 0]
        if w: bmesh.ops.reverse_faces(b, faces=w)
    me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); k = (node + SUF, mat)
    if k not in parts: parts[k] = bmesh.new(); parts[k].verts.layers.float_color.new('Color'); parts[k].verts.layers.float_vector.new('N')
    parts[k].from_mesh(me); bpy.data.meshes.remove(me)
def rings(R, closed=False, caps=True):
    n, m = len(R), len(R[0]); P = [p for r in R for p in r]; F = [(i*m+j, i*m+(j+1) % m, ((i+1) % n)*m+(j+1) % m, ((i+1) % n)*m+j) for i in range(n if closed else n-1) for j in range(m)]
    if caps and not closed: F += [tuple(range(m))[::-1], tuple(range((n-1)*m, n*m))]
    return P, F
def lathe(node, mat, prof, c=(0, 0, 0), seg=12, col=WHITE, caps=True, turn=0):
    """prof: (radius, height[, colour])."""
    if len(prof) == 3 and seg < 16: seg = 8          # (a small ring round a post)
    if not Q and len(prof) == 3 and seg == 8: prof = [(prof[1][0]-.029, prof[0][1]), (prof[1][0]-.029, prof[2][1])]
    if not Q and seg != 8: seg = seg if seg in (10, 16) and prof[0][0] > .5 else 5 if prof[0][0] < .12 else min(seg, 40) if seg > 16 else 8
    if DIST: seg = seg if prof[0][0] > .5 and seg <= 16 else 20 if prof[0][0] > .5 else 8 if prof[0][0] > .14 else 4; prof = dist_line(prof)
    if len(prof) < 2: return
    P, F = rings([[V((c[0]+q[0]*cos(a), c[1]+q[1], c[2]+q[0]*sin(a))) for a in (2*PI*(j+turn)/seg for j in range(seg))] for q in prof], caps=caps); add(node, mat, P, F, [q[2] if len(q) > 2 else col for q in prof for _ in range(seg)])
pol = lambda a, r, y: V((cos(a)*r, y, sin(a)*r))
def on(a, d):
    """A flat wall facing out at the angle a, d from the middle: (across, up, off it)."""
    n, t = V((cos(a), 0, sin(a))), V((sin(a), 0, -cos(a))); return lambda u, v, w=0: n*(d+w) + t*u + V((0, v, 0))
def sheet(node, mat, f, poly, w, c, back=False): add(node, mat, [f(u, v, w) for u, v in poly], [tuple(range(len(poly)))], c, (f(0, 0, 1)-f(0, 0, 0))*(-1 if back else 1))
def prism(node, mat, f, poly, w0, w1, c):
    if DIST and len(poly) != 4: sheet(node, mat, f, poly, w0, c, True)
    if not Q and (DIST or len(poly) == 4): sheet(node, mat, f, poly, w1, c); return
    P, F = rings([[f(u, v, w) for u, v in poly] for w in (w0, w1)]); add(node, mat, P, F, c)
def fewer(P, by):
    """The same line with the points left out that lie within `by` of it."""
    if len(P) < 3: return P
    (ax, ay), (bx, by_) = P[0], P[-1]; l = math.hypot(bx-ax, by_-ay); D = [abs((bx-ax)*(ay-y)-(ax-x)*(by_-ay))/l if l > 1e-6 else math.hypot(x-ax, y-ay) for x, y in P[1:-1]]; k = D.index(max(D)) + 1
    return fewer(P[:k+1], by)[:-1] + fewer(P[k:], by) if D[k-1] > by else [P[0], P[-1]]
def dist_line(prof):
    """From 38 u on: only what is higher than a dot or two, or changes the colour by much."""
    if prof[-1][1]-prof[0][1] < .2 and prof[0][0] < 3: return []
    keep = [prof[0]]
    for q, z in zip(prof[1:], prof[2:]+[None]):
        if z is None or abs(q[1]-keep[-1][1]) + abs(q[0]-keep[-1][0]) > .10 or (len(q) > 2 and max(abs(a-b) for a, b in zip(q[2], keep[-1][2])) > .25): keep.append(q)
    return keep
def ridge(node, mat, f, path, wide, high, w=0, c=GOLD, closed=False):
    """A carved moulding along a line on a wall: two slopes that meet in a crest."""
    if DIST and callable(wide):          # (a leaf is one flat lozenge, a scroll a flat band)
        if len(path) == 3: (a, b), (m, n), (e, g) = path; k = wide(.5)/2; l = math.dist(path[0], path[2]) or 1; x, y = (g-b)/l*k, (e-a)/l*k; add(node, mat, [f(u, v, w+.02) for u, v in ((a, b), (m+x, n-y), (e, g), (m-x, n+y))], [(0, 1, 2, 3)], c, f(0, 0, 1)-f(0, 0, 0)); return
        if node != 'Turn' and wide(0) < .02: return
    elif DIST and wide < .04: return
    if DIST: path = fewer(path + [path[0]], .05)[:-1] if closed else fewer(path, .03)
    elif not Q and not (callable(wide) and len(path) < 5): path = fewer(path + [path[0]], .012)[:-1] if closed else fewer(path, .012)
    n = len(path); P = []; F = []; E = []; o, x, y = f(0, 0, 0), f(1, 0, 0), f(0, 1, 0); out = f(0, 0, 1)-o
    for i, (u, v) in enumerate(path):
        p, q = path[(i-1) % n if closed else max(i-1, 0)], path[(i+1) % n if closed else min(i+1, n-1)]; du, dv = q[0]-p[0], q[1]-p[1]; l = math.hypot(du, dv) or 1; t = i/max(n-1, 1); k = (wide(t) if callable(wide) else wide)/2; h = (high(t) if callable(high) else high)
        z = ((x-o)*-dv + (y-o)*du)/l*min(1.4, h/max(k, .004)); E += [out+z, out-z] if not Q else [out+z, out, out-z]       # (lit as a round moulding; from further off flat, but lit the same)
        if not Q: P += [f(u-dv/l*k, v+du/l*k, w+min(h*.5, .010)), f(u+dv/l*k, v-du/l*k, w+min(h*.5, .010))]; continue
        P += [f(u-dv/l*k, v+du/l*k, w), f(u, v, w+h), f(u+dv/l*k, v-du/l*k, w)]
    if not Q: add(node, mat, P, [(i*2, (i+1) % n*2, (i+1) % n*2+1, i*2+1) for i in range(n if closed else n-1)], c, out, E); return
    for i in range(n if closed else n-1): j = (i+1) % n; F += [(i*3, j*3, j*3+1, i*3+1), (i*3+1, j*3+1, j*3+2, i*3+2)]
    add(node, mat, P, F, c, out, E)
def boss(node, mat, f, u, v, r, h, w=0, c=GOLD, seg=6):
    if DIST:
        if r >= .1: add(node, mat, [f(u+x*r*.8, v+y*r*.8, w+h*.6) for x, y in ((1, 0), (0, 1), (-1, 0), (0, -1))], [(0, 1, 2, 3)], c, f(0, 0, 1)-f(0, 0, 0))
        return
    if not Q: seg = 5
    add(node, mat, [f(u, v, w+h)] + [f(u+r*cos(2*PI*j/seg), v+r*sin(2*PI*j/seg), w) for j in range(seg)], [(0, 1+j, 1+(j+1) % seg) for j in range(seg)], c, f(0, 0, 1)-f(0, 0, 0))
def bulb(node, p, n, r=.045):
    if DIST: q = V((0, 1, 0)).rotation_difference(V(n)); add(node, 'Bulb', [V(p) + q @ V((r*1.1*cos(a), r*.3, r*1.1*sin(a))) for a in (0, PI/2, PI, 3*PI/2)], [(0, 1, 2, 3)], WHITE, V(n)); return
    q = V((0, 1, 0)).rotation_difference(V(n)); m = 6 if Q else 4; R = [V(p) + q @ V((k*r*cos(a), h*r, k*r*sin(a))) for k, h in ((.6, -.3 if Q else -1.5), (1, .5)) for a in (2*PI*j/m for j in range(m))] + [V(p) + q @ V((0, 1.4*r, 0))]
    add(node, 'Bulb', R, [(j, (j+1) % m, m+(j+1) % m, m+j) for j in range(m)] + [(m+j, m+(j+1) % m, 2*m) for j in range(m)], WHITE, None)
def scroll(f, node, u, v, r, a0, way, tail, w=0, turns=1.25, wide=.075, n=9):
    """A carved C: from the end of its tail in to a curl round (u, v)."""
    A = (u+r*cos(a0), v+r*sin(a0)); l = math.dist(tail, A)*.55; K = (A[0]+way*sin(a0)*l, A[1]-way*cos(a0)*l)       # (the tail sweeps into the curl, no corner)
    P = [tuple((1-t)**2*p + 2*t*(1-t)*q + t*t*e for p, q, e in zip(tail, K, A)) for t in (0, .33, .67)]
    for i in range(n+1): t = i/n; q = r*(1-.80*t); a = a0 + way*2*PI*turns*t; P.append((u+q*cos(a), v+q*sin(a)))
    ridge(node, 'Gold', f, P, lambda t: wide*(1.15-.65*t)*min(1, .25+t*6), lambda t: .035*(1-.4*t), w); boss(node, 'Gold', f, u, v, r*.30, .05, w)
def leaf(f, node, u, v, a, l, w=0, k=.34): ridge(node, 'Gold', f, [(u+cos(a)*l*t, v+sin(a)*l*t) for t in ((0, .4, 1) if Q else (0, .45, .9))], lambda t: l*k*4*max(.02, t*(1-t)) + .01, .03, w)
def arc(u, v, r, a, b, n): return [(u+r*cos(a+(b-a)*i/n), v+r*sin(a+(b-a)*i/n)) for i in range(n+1)]
T10 = tan(PI/10)

def house():
    # --- Turn: the platform -------------------------------------------------------------------------------------------------------------------------------------
    TOP = .4; OAK = [lin(h) for h in (0xb9803f, 0xa86f33, 0xc48d4a, 0x9c6630, 0xb57a3a)]
    P = [V((0, TOP-.012, 0))] + [pol(2*PI*j/20, 7.0, TOP-.012) for j in range(20)]; add('Turn', 'Paint', P, [(0, 1+j, 1+(j+1) % 20) for j in range(20)], DARK, (0, 1, 0))
    for s in range(10):
        a = 2*PI*s/10; f = on(a, 0); d = 2.2
        if DIST: add('Turn', 'Paint', [f(t*x*T10, TOP, x) for x in (2.2, 6.52) for t in (-1, 1)], [(0, 1, 3, 2)], tuple(.93*sum(c[k] for c in OAK)/5 for k in range(3)), (0, 1, 0)); d = 9
        while d < 6.5:                   # painted planks from trim to trim, each its own piece of oak, a shade darker at its ends
            e = min(d+.30, 6.52); g = .010; c = mix(OAK[random.randrange(5)], OAK[0], random.random()*.5); k = random.uniform(.86, 1.08); c = tuple(min(1, x*k) for x in c); n = 2
            P, C = [], []
            for i in range(n+1): t = -1+2*i/n; P += [f(t*(d+g)*T10, TOP, d+g), f(t*(e-g)*T10, TOP, e-g)]; C += [tuple(x*(.80 if abs(t) == 1 else random.uniform(.94, 1.04)) for x in c)]*2
            add('Turn', 'Paint', P, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(n)], C, (0, 1, 0)); d += .30
        b = a + PI/10; t, m = V((sin(b), 0, -cos(b))), lambda r, u, y: pol(b, r, y) + V((sin(b), 0, -cos(b)))*u
        for w, y, c in ((.13, .004, WINE), (.085, .007, CREAM), (.055, .009, RED)): add('Turn', 'Paint', [m(2.25, -w, TOP+y), m(6.62, -w, TOP+y), m(6.62, w, TOP+y), m(2.25, w, TOP+y)], [(0, 1, 2, 3)], c, (0, 1, 0))
    N = 60 if Q else 40; edge = lambda j, d: d/cos(((2*PI*j/N + PI/10) % (PI/5)) - PI/10)
    def ring(r0, r1, y, c, node='Turn', mat='Paint'):
        P = []; [P.extend((pol(2*PI*j/N, r0(j), y), pol(2*PI*j/N, r1(j), y))) for j in range(N)]; add(node, mat, P, [(2*j, 2*j+1, 2*((j+1) % N)+1, 2*((j+1) % N)) for j in range(N)], c, (0, 1, 0))
    ring(lambda j: edge(j, 6.50), lambda j: 6.94, TOP+.005, RED); ring(lambda j: edge(j, 6.50), lambda j: edge(j, 6.55), TOP+.008, CREAM); ring(lambda j: 6.89, lambda j: 6.945, TOP+.008, CREAM)
    lathe('Turn', 'Paint', [(6.94, TOP-.03, CREAM), (6.94, TOP, CREAM), (7.16, TOP, CREAM), (7.2, TOP-.012, CREAM), (7.2, TOP-.055, CREAM), (7.14, TOP-.07, WINE), (7.14, .06, RED), (7.19, .055, WINE), (7.19, .012, WINE), (6.9, .012, WINE)], seg=N, caps=False)
    lathe('Turn', 'Gold', [(7.196, TOP-.052), (7.215, TOP-.043), (7.215, TOP-.030), (7.196, TOP-.020)], seg=N, caps=False)
    for s in range(30):                  # the rim: raised cream panels, a gold diamond in each
        f = on(2*PI*(s+.5)/30, 7.13*cos(PI/N)); w = 7.13*sin(PI/30)-.055; prism('Turn', 'Paint', f, [(-w, .085), (w, .085), (w, .305), (-w, .305)], -.02, .022, CREAM); prism('Turn', 'Paint', f, [(-w+.05, .12), (w-.05, .12), (w-.05, .27), (-w+.05, .27)], .0, .028, RED)
        add('Turn', 'Gold', [f(0, .195, .055), f(-.13, .195, .026), f(0, .135, .026), f(.13, .195, .026), f(0, .255, .026)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1)], GOLD, f(0, 0, 1)-f(0, 0, 0))

    # --- the drum: five painted panels and five mirrors ----------------------------------------------------------------------------------------------------------
    D = 2.2; HW = D*T10; CEIL = 6.5
    lathe('Turn', 'Paint', [((D-.002)/cos(PI/10), TOP-.01, IVORY), ((D-.002)/cos(PI/10), CEIL+.05, IVORY)], seg=10, caps=False)
    def frame(w, y0, y1, r): return [(-w, y0), (w, y0), (w, y1-r)] + [(w-r+r*cos(a), y1-r+r*sin(a)) for a in (PI/8, PI/4, 3*PI/8)] + [(w-r, y1), (-w+r, y1)] + [(-w+r-r*sin(a), y1-r+r*cos(a)) for a in (PI/8, PI/4, 3*PI/8)] + [(-w, y1-r)]
    X, Y0, Y1 = HW-.20, 1.30, 4.55
    def sky(f, *cols):
        n = len(cols)-1; P, C = [], []
        for i, h in enumerate(cols): y = Y0 + (Y1-Y0)*i/n; P += [f(-X, y, .012), f(X, y, .012)]; C += [lin(h)]*2
        add('Turn', 'Paint', P, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(n)], C, f(0, 0, 1)-f(0, 0, 0))
    LAY = [0]
    def art(f, poly, h, h2=None):
        if DIST and max(v for _, v in poly)-min(v for _, v in poly) < .16: return
        if DIST: poly = fewer(poly + [poly[0]], .02)[:-1]
        LAY[0] += 1; ys = [v for _, v in poly]; lo, hi = min(ys), max(ys); c = [mix(lin(h), lin(h2 if h2 is not None else h), (v-lo)/max(hi-lo, .01)) for _, v in poly]; poly = [(max(-X, min(X, u)), v) for u, v in poly]; sheet('Turn', 'Paint', f, poly, .012 + .0005*LAY[0], c)
    disc = lambda u, v, r, n=14: [(u+r*cos(2*PI*i/n), v+r*sin(2*PI*i/n)) for i in range(n)]
    def hills(f, y, amp, ph, h, h2, base=None): art(f, [(-X, base or Y0), (X, base or Y0)] + [(X-2*X*i/12, y + amp*(sin(i*.62+ph) + .45*sin(i*1.31+ph*2))) for i in range(13)], h, h2)
    def palm(f, u, v, h, lean, c, c2):
        top = (u+lean, v+h); art(f, [(u-.035, v), (u+.035, v), (u+lean*.55+.026, v+h*.5), (top[0]+.018, top[1]), (top[0]-.018, top[1]), (u+lean*.55-.026, v+h*.5)], c)
        for a in (-.5, .1, .7, 1.35, 2.0, 2.6, 3.3, 3.75): l = .30; e = (top[0]+cos(a)*l, top[1]+sin(a)*l*.7-.10); m = (top[0]+cos(a)*l*.55, top[1]+sin(a)*l*.6+.05); art(f, [top, (m[0], m[1]-.045), e, (m[0], m[1]+.03)], c2)
    def boat(f, u, v, k): art(f, [(u-.20*k, v+.07*k), (u-.13*k, v), (u+.13*k, v), (u+.21*k, v+.08*k)], 0x7a2f1a); art(f, [(u-.01*k, v+.10*k), (u+.17*k, v+.13*k), (u-.01*k, v+.62*k)], 0xfffaf0, 0xffe2b8); art(f, [(u-.04*k, v+.10*k), (u-.17*k, v+.12*k), (u-.04*k, v+.50*k)], 0xd8433a)
    def gull(f, u, v, k): [art(f, [(u, v), (u+s*.05*k, v+.035*k), (u+s*.11*k, v+.01*k), (u+s*.05*k, v+.018*k)], 0xffffff) for s in (1, -1)]
    def waves(f, y0, y1, h, n=5):
        for i in range(n): y = y0 + (y1-y0)*(i+.5)/n; u = -X + X*2*((i*.37) % 1)*.6; art(f, [(u, y), (u+.12, y-.012), (u+.34, y), (u+.12, y+.014)], h)
    def picture(f, k):
        LAY[0] = 0
        if k == 0: sky(f, 0xffd27a, 0xff9e57, 0xe8637a, 0x7a4a94, 0x39346e); art(f, disc(.10, 2.55, .30, 18), 0xfff0b0, 0xffd15e); art(f, [(-X, Y0), (X, Y0), (X, 2.42), (-X, 2.42)], 0x274b7a, 0xe0785a); waves(f, 1.75, 2.38, 0xffd58a, 6); art(f, [(-X, Y0), (X, Y0), (X, 1.42), (.1, 1.62), (-X, 1.78)], 0xc98f52, 0xe7b877); palm(f, -.22, 1.62, 2.05, .16, 0x2a1c26, 0x1c2f2c); palm(f, -.38, 1.68, 1.45, -.03, 0x2a1c26, 0x24403a)
        if k == 1: sky(f, 0xd9f1f7, 0xa9dcf0, 0x6dbbe4, 0x3f8fd0); [art(f, [(u-.26, v), (u+.28, v)] + arc(u+.14, v+.06, .12, 0, PI, 5) + arc(u-.08, v+.07, .16, 0, PI, 6), 0xf4fbff, 0xffffff) for u, v in ((-.12, 3.55), (.2, 4.0))]; art(f, [(-X, Y0), (X, Y0), (X, 2.45), (-X, 2.45)], 0x0f5e86, 0x3fa7bf); hills(f, 2.50, .05, 1.0, 0x5f9c8a, 0x8fc0a4, 2.44); boat(f, .02, 1.98, 1.35); waves(f, 1.36, 2.0, 0xd7f3f3, 6); boat(f, -.32, 2.42, .42); [gull(f, *g) for g in ((-.28, 3.2, 1.2), (.30, 3.35, .9), (.18, 3.0, .7))]
        if k == 2:
            sky(f, 0xf6b7a0, 0xc98bb5, 0x6a63b0, 0x2b3a7c, 0x18234f); [art(f, disc(u, v, .013, 5), 0xfff4cf) for u, v in ((-.4, 4.2), (-.1, 4.35), (.3, 4.1), (.42, 3.8), (-.3, 3.85))]; art(f, [(-X, Y0), (X, Y0), (X, 2.0), (-X, 2.0)], 0x1b2f66, 0xb878a0); waves(f, 1.36, 1.9, 0xffc9b0, 6); C = (.0, 2.92, .52)
            for j in range(16): a, b = 2*PI*j/16, 2*PI*(j+1)/16; art(f, [(C[0]+r*cos(q), C[1]+r*sin(q)) for r, q in ((C[2], a), (C[2], b), (C[2]-.035, b), (C[2]-.035, a))], 0xffe08a)
            for j in range(8): a = PI*j/8; n_ = (-sin(a)*.007, cos(a)*.007); art(f, [(C[0]+s*C[2]*cos(a)+q*n_[0], C[1]+s*C[2]*sin(a)+q*n_[1]) for s, q in ((1, 1), (1, -1), (-1, -1), (-1, 1))], 0xf0c0a8)
            for j in range(16): art(f, disc(C[0]+C[2]*cos(2*PI*j/16), C[1]+C[2]*sin(2*PI*j/16), .035, 6), (0xd8433a, 0xf7d154, 0x4fb6c9, 0xffffff)[j % 4])
            [art(f, [(C[0]+s*.02, C[1]), (C[0]+s*.36, 2.12), (C[0]+s*.41, 2.12)], 0xf3e3d0) for s in (1, -1)]; art(f, [(-X, 2.02), (X, 2.02), (X, 2.14), (-X, 2.14)], 0x6b3f2c, 0x9a6044); [art(f, [(u, 1.62), (u+.03, 1.62), (u+.03, 2.03), (u, 2.03)], 0x4b2c25) for u in (-.45, -.22, .02, .25, .45)]
        if k == 3:
            sky(f, 0xfff0c9, 0xf9dca0, 0xa9d6df, 0x62aeda); art(f, disc(-.2, 3.75, .17), 0xfff6cf); hills(f, 3.02, .16, .4, 0x7f8fb8, 0xb9bfdb); hills(f, 2.72, .13, 2.1, 0x5c8a66, 0x94b57a); hills(f, 2.35, .09, 3.6, 0x3f7a3f, 0x9dbd58); art(f, [(-.05, Y0), (.22, Y0), (.10, 1.9), (.16, 2.2), (.11, 2.34), (.08, 2.2), (-.0, 1.9)], 0xe9c98a, 0xf3dfae); hills(f, 1.72, .05, 5.0, 0x2f6a34, 0x6da144)
            for j in range(26): u, v = random.uniform(-X+.05, X-.05), random.uniform(Y0+.04, 1.74); art(f, disc(u, v, random.uniform(.022, .04), 5), (0xf97316, 0xfb923c, 0xef4444)[j % 3]); LAY[0] -= 1
        if k == 4: sky(f, 0xffe7c2, 0xc7e4ea, 0x7cc0dc, 0x3f86bd); art(f, [(-X, Y0), (X, Y0), (X, 2.2), (-X, 2.2)], 0x14506f, 0x4ba3b4); waves(f, 1.4, 2.14, 0xe2f6f4, 7); art(f, [(-X, Y0), (.16, Y0), (.20, 1.6), (.08, 1.95), (.12, 2.25), (-.02, 2.42), (-X, 2.52)], 0x5a4638, 0xa58a62); art(f, [(-X, 2.42), (-.02, 2.36), (.03, 2.42), (-.1, 2.50), (-X, 2.60)], 0x5f9a4e, 0x86b85e); [art(f, [(-.24-w0, a), (-.24+w0, a), (-.24+w1, b), (-.24-w1, b)], c) for a, b, w0, w1, c in ((2.48, 2.76, .135, .125, 0xffffff), (2.76, 3.04, .125, .113, 0xd8332f), (3.04, 3.32, .113, .101, 0xffffff), (3.32, 3.58, .101, .09, 0xd8332f), (3.58, 3.63, .13, .13, 0x33302f), (3.63, 3.82, .07, .07, 0xfff0a8), (3.82, 3.98, .10, .008, 0xb0261f))]; [gull(f, *g) for g in ((.2, 3.5, 1.3), (.34, 3.25, .9), (.05, 4.05, 1.0))]
    for s in range(10):
        a = 2*PI*(s+.5)/10; f = on(a, D)
        prism('Turn', 'Paint', f, [(-HW, TOP), (HW, TOP), (HW, .98), (-HW, .98)], -.04, .05, WINE); prism('Turn', 'Paint', f, [(-HW+.17, .52), (HW-.17, .52), (HW-.17, .86), (-HW+.17, .86)], .03, .066, RED); ridge('Turn', 'Gold', f, [(-HW+.17, .52), (HW-.17, .52), (HW-.17, .86), (-HW+.17, .86)], .04, .022, .062, closed=True); leaf(f, 'Turn', 0, .69, 0, .30, .066); leaf(f, 'Turn', 0, .69, PI, .30, .066); boss('Turn', 'Gold', f, 0, .69, .06, .04, .066)
        ridge('Turn', 'Gold', f, [(-HW, 1.0), (HW, 1.0)], .07, .05, .02)
        if s % 2: picture(f, s//2)
        else:
            P = frame(X, Y0, Y1, .22); m = [f(0, 2.7, .012)] + [f(u, v, .012) for u, v in P]; hi, lo = lin(0xf4fbff), lin(0x9fb9c9); add('Turn', 'Mirror', m, [(0, 1+j, 1+(j+1) % len(P)) for j in range(len(P))], [mix(hi, lo, .25)] + [mix(lo, hi, (v-Y0)/(Y1-Y0)*.8+(u+X)/(2*X)*.2) for u, v in P], f(0, 0, 1)-f(0, 0, 0))
            ridge('Turn', 'Mirror', f, frame(X-.07, Y0+.07, Y1-.07, .18), .03, .008, .013, hi, closed=True)
            for sd in (1, -1): [bulb('Turn', f(sd*(X+.045), y, .075), f(0, 0, 1)-f(0, 0, 0)) for y in (1.55, 2.25, 2.95, 3.65)]
        ridge('Turn', 'Gold', f, frame(X+.045, Y0-.045, Y1+.045, .24), .11, .065, .004, closed=True)
        if s % 2: [sheet('Turn', 'Paint', f, [(q*X, Y1), (q*(X-.24), Y1), (q*(X-.10), Y1-.03), (q*(X-.03), Y1-.10), (q*X, Y1-.24)], .062 if Q else .018, IVORY) for q in (1, -1)]
        # the crest over it: a blue shield, scrolls, a small round mirror
        prism('Turn', 'Paint', f, [(-HW+.06, 4.80), (HW-.06, 4.80), (HW-.06, 5.55)] + arc(0, 5.55, HW-.06, 0, PI, 10)[1:-1] + [(-HW+.06, 5.55)], -.03, .045, NAVY if s % 2 else RED); ridge('Turn', 'Gold', f, [(-HW+.09, 4.83), (HW-.09, 4.83), (HW-.09, 5.55)] + arc(0, 5.55, HW-.09, 0, PI, 10)[1:-1] + [(-HW+.09, 5.55)], .06, .035, .042, closed=True)
        add('Turn', 'Mirror', [f(u, v, .06) for u, v in disc(0, 5.52, .22, 14)], [tuple(range(14))], [mix(lo_, hi_, .5+.5*sin(2*PI*j/14)) for j in range(14) for lo_, hi_ in ((lin(0x9fb9c9), WHITE),)], f(0, 0, 1)-f(0, 0, 0)); ridge('Turn', 'Gold', f, disc(0, 5.52, .245, 14), .07, .05, .042, closed=True)
        for q in (1, -1): scroll(f, 'Turn', q*.36, 5.12, .15, PI/2 if q > 0 else PI/2, -q, (q*.10, 5.02), .044); leaf(f, 'Turn', q*.42, 5.32, PI/2+q*-.25, .34, .044)
        leaf(f, 'Turn', 0, 5.80, PI/2, .30, .044, .6); bulb('Turn', f(0, 6.30, .02), f(0, 0, 1)-f(0, 0, 0), .055)
        b = 2*PI*s/10; c = pol(b, D/cos(PI/10), 0); lathe('Turn', 'Paint', [(.135, TOP, WINE), (.135, .98, WINE), (.085, 1.05, IVORY), (.078, 2.6, WHITE), (.07, 4.55, IVORY), (.07, 4.72, IVORY), (.11, 4.80, IVORY), (.09, 4.86, RED), (.09, CEIL, RED)], c, 8, caps=False)
        [lathe('Turn', 'Gold', [(r, y), (r+.035, y+.04), (r, y+.08)], c, 8, caps=False) for r, y in ((.10, .99), (.074, 1.30), (.068, 4.30), (.11, 4.76))]
    lathe('Turn', 'Gold', [(D/cos(PI/10), CEIL-.16), (D/cos(PI/10)+.09, CEIL-.07), (D/cos(PI/10)+.12, CEIL)], seg=10, caps=False)

    # --- sweeps and ceiling ----------------------------------------------------------------------------------------------------------------------------------------
    RB = 6.78                            # the rounding boards' wall
    for s in range(10):
        a = 2*PI*s/10; f = lambda r, u, y=CEIL: pol(a, r, y) + V((sin(a), 0, -cos(a)))*u; n = 4; R0 = [2.2, 3.4, 4.7, 5.9, RB]; SKY = [lin(0xf6ecd4), lin(0xdcecf2), lin(0xb4d8ea), lin(0x8fc3e0), lin(0x79b2d6)]
        P, C = [], []; [(P.extend((f(r, -r*T10), f(r, r*T10))), C.extend([SKY[i]]*2)) for i, r in enumerate(R0)]; add('Turn', 'Paint', P, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(n)], C, (0, -1, 0))
        g = lambda u, v, w=0: f(3.95+v, u, CEIL-w)          # a gold rosette on the blue, and the ring the pole runs through
        [ridge('Turn', 'Gold', g, [(.09*cos(q), .09*sin(q)), (.24*cos(q), .24*sin(q)), (.42*cos(q), .42*sin(q))], lambda t: .02+.38*t*(1-t)*1.4, .02, .002) for q in (2*PI*j/8 for j in range(8))]; boss('Turn', 'Gold', g, 0, 0, .11, .06, .002, seg=8)
        c = f(5.4, -.46, 0); lathe('Turn', 'Gold', [(.075, CEIL-.05), (.13, CEIL-.05), (.19, CEIL-.012), (.19, CEIL+.01)], c, 10, caps=False)
        b = a + PI/10; h = lambda r, u, y: pol(b, r, y) + V((sin(b), 0, -cos(b)))*u; P, F = rings([[h(r, u, y) for u, y in ((-.10, CEIL+.02), (.10, CEIL+.02), (.10, CEIL-.17), (.05, CEIL-.22), (-.05, CEIL-.22), (-.10, CEIL-.17))] for r in (2.12, 7.05)]); add('Turn', 'Paint', P, F, RED)
        add('Turn', 'Gold', [h(r, u, y) for r in (2.35, 7.0) for u, y in ((-.03, CEIL-.215), (0, CEIL-.24), (.03, CEIL-.215))], [(0, 1, 4, 3), (1, 2, 5, 4)], GOLD, (0, -1, 0)); [bulb('Turn', h(r, 0, CEIL-.235), (0, -1, 0)) for r in (3.2, 4.1, 5.0, 5.9)]

    # --- rounding boards ---------------------------------------------------------------------------------------------------------------------------------------------
    W = RB*T10; BOT, HIGH = 5.62, 6.62
    for s in range(10):
        a = 2*PI*s/10; f = on(a, RB); k = 5; w = 2*W/k; B = [(W, HIGH), (-W, HIGH)]
        for i in range(k): B += [(q[0], q[1]) for q in arc(-W+w*(i+.5), BOT, w/2, PI, 2*PI, 5)[0 if i == 0 else 1:]]
        B = [(u, BOT + (v-BOT)*.55 if v < BOT else v) for u, v in B]; prism('Turn', 'Paint', f, B, 0, .09, IVORY); ridge('Turn', 'Gold', f, B[2:], .07, .035, .088); ridge('Turn', 'Gold', lambda u, v, w=0, f=f: f(u, v, -w), B[2:], .05, .02, .0)
        sheet('Turn', 'Paint', f, [(-W+.16, 5.72), (W-.16, 5.72), (W-.16, 6.36), (-W+.16, 6.36)], .094, RED if s % 2 else NAVY); ridge('Turn', 'Gold', f, [(-W+.16, 5.72), (W-.16, 5.72), (W-.16, 6.36), (-W+.16, 6.36)], .045, .025, .09, closed=True)
        prism('Turn', 'Paint', f, [(-W-.03, 6.44), (W+.03, 6.44), (W+.03, 6.66), (-W-.03, 6.66)], .05, .16, RED); [ridge('Turn', 'Gold', f, [(-W-.05, y), (W+.05, y)], .05, .03, .158) for y in (6.45, 6.65)]; [bulb('Turn', f(-W+2*W*(i+.5)/7, 6.55, .17), f(0, 0, 1)-f(0, 0, 0)) for i in range(7)]
        E = [(.36*cos(2*PI*j/18), 6.04+.255*sin(2*PI*j/18)) for j in range(18)]; add('Turn', 'Mirror', [f(u, v, .112) for u, v in E], [tuple(range(18))], [mix(lin(0x9fb9c9), WHITE, .5+.5*sin(2*PI*j/18)) for j in range(18)], f(0, 0, 1)-f(0, 0, 0)); ridge('Turn', 'Gold', f, [(u*1.10, 6.04+(v-6.04)*1.14) for u, v in E], .10, .07, .09, closed=True)
        for q in (1, -1):
            scroll(f, 'Turn', q*.78, 6.10, .20, PI if q > 0 else 0, q, (q*.42, 5.86), .094); scroll(f, 'Turn', q*1.36, 5.98, .20, PI if q > 0 else 0, -q, (q*.98, 6.24), .094); scroll(f, 'Turn', q*1.80, 6.12, .12, PI if q > 0 else 0, q, (q*1.52, 5.90), .094, wide=.06, n=10)
            leaf(f, 'Turn', q*.62, 5.84, 0 if q > 0 else PI, .34, .094); leaf(f, 'Turn', q*1.08, 6.26, 0 if q > 0 else PI, .32, .094); leaf(f, 'Turn', q*1.62, 5.84, (0 if q > 0 else PI), .28, .094)
        b = a + PI/10; g = on(b, RB/cos(PI/10)); prism('Turn', 'Paint', g, [(-.13, 5.72), (0, 5.34), (.13, 5.72), (.15, 6.70), (0, 6.80), (-.15, 6.70)], -.05, .12, WINE); ridge('Turn', 'Gold', g, [(-.105, 5.74), (0, 5.42), (.105, 5.74), (.12, 6.62), (-.12, 6.62)], .04, .025, .118, closed=True); leaf(g, 'Turn', 0, 5.60, PI/2, .62, .12, .28); boss('Turn', 'Gold', g, 0, 6.38, .075, .06, .12, seg=8); boss('Turn', 'Gold', g, 0, 5.36, .05, .04, .03)

    # --- Stay: posts, eaves, canopy, dome -----------------------------------------------------------------------------------------------------------------------------
    C8 = cos(PI/8); EY = 6.62
    for k_ in range(8):
        b = (k_+.5)/8*2*PI; c = pol(b, 8.0, 0)
        lathe('Stay', 'Paint', [(.235, 0, WINE), (.235, .10, WINE), (.205, .13, RED), (.205, .62, RED), (.225, .65, CREAM), (.225, .71, CREAM), (.16, .78, IVORY), (.165, 1.6, IVORY), (.16, 3.0, WHITE), (.15, 4.9, IVORY), (.146, 5.33, IVORY), (.145, 5.34, RED), (.145, 5.62, RED), (.148, 5.63, IVORY), (.20, 5.78, IVORY), (.215, 5.95, IVORY), (.17, 5.97, IVORY), (.17, 6.5, IVORY)], c, 10, caps=False)
        [lathe('Stay', 'Gold', [(r, y), (r+.035, y+.04), (r, y+.08)], c, 12, caps=False) for r, y in ((.20, .60), (.155, .80), (.148, 5.28), (.148, 5.60), (.19, 5.86))]
        for q in (1, -1):                # carved brackets along both eaves
            e = b + q*PI/8; f = on(e, 8.0*C8); x = 8.0*sin(PI/8); s = q       # (seen along the eave; the post stands at x on the side it comes from)
            S = lambda u, v, w=0, f=f, s=s: f(s*(x-u), v, w); prism('Stay', 'Paint', S, [(.12, 5.62), (.24, 5.66)] + arc(1.10, 5.52, .86, PI, PI/2, 5)[1:] + [(1.10, 6.48), (.12, 6.48)], -.035, .035, IVORY)
            for side in (1, -1): G = lambda u, v, w=0, side=side, S=S: S(u, v, side*w); ridge('Stay', 'Gold', G, [(.17, 5.66)] + arc(1.10, 5.52, .86, PI, PI/2, 6)[1:], .06, .03, .034); scroll(G, 'Stay', .34, 6.20, .15, 0, 1, (.72, 6.38), .034, wide=.06, n=10)
        a = k_/8*2*PI; f = on(a, 0); H = lambda d: d*tan(PI/8); beam = [(7.34, 6.36), (7.60, 6.36), (7.60, EY-.01), (7.34, EY-.01)]
        P, F = rings([[f(t*H(d), y, d) for d, y in beam] for t in (-1, 1)]); add('Stay', 'Paint', P, F, WINE)
        # the ceiling between boards and eave, the canopy in stripes, its hanging edge in scallops of the same stripes
        A = 8.7*C8; add('Stay', 'Paint', [f(-H(6.3), EY-.01, 6.3), f(H(6.3), EY-.01, 6.3), f(H(A), EY-.01, A), f(-H(A), EY-.01, A)], [(0, 1, 2, 3)], IVORY, (0, -1, 0))
        m = 6       # (the poles go up to 7.43, 5.42 out: the canopy is over them)
        Yr = lambda d: EY + 2.68*(1-d/A) - .03*sin(PI*min(1, max(0, (d-2.4)/(A-2.4)))); lev = (A, 6.4, 4.4, 2.3)
        for i in range(m):
            t0, t1 = -1+2*i/m, -1+2*(i+1)/m; c = (RED, IVORY)[i % 2]; P = [f(t*H(d), Yr(d), d) for d in lev for t in (t0, t1)]; add('Stay', 'Paint', P, [(2*j, 2*j+1, 2*j+3, 2*j+2) for j in range(3)], c, f(0, 1, 1)-f(0, 0, 0))
            u0, u1 = t0*H(A), t1*H(A); g = on(a, A); q = [(u1, EY+.03), (u0, EY+.03)] + [((u0+u1)/2 - (u1-u0)/2*cos(z), 6.36 - .19*sin(z)) for z in (PI*j/6 for j in range(7))]; prism('Stay', 'Paint', g, q, -.03, .03, c); ridge('Stay', 'Gold', g, q[2:], .045, .02, .028)
            bulb('Stay', g((u0+u1)/2, 6.50, .035), f(0, 0, 1)-f(0, 0, 0), .055)
        ridge('Stay', 'Gold', on(a, A), [(-H(A)-.02, EY+.02), (H(A)+.02, EY+.02)], .10, .05, .025)
        P = [p for d in lev for p in [pol(b, d/C8, Yr(d)+.055)] + [pol(b, d/C8, Yr(d)-.01) + V((sin(b), 0, -cos(b)))*z for z in (-.07, .07)]]; add('Stay', 'Gold', P, [x for j in range(3) for x in ((j*3, j*3+3, j*3+4, j*3+1), (j*3, j*3+2, j*3+5, j*3+3))], GOLD, (0, 1, 0)); c = pol(b, 8.7, EY); lathe('Stay', 'Gold', [(.0, -.36), (.07, -.27), (.09, -.18), (.05, -.08), (.10, .0), (.12, .10), (.06, .20), (.045, .28), (.08, .36), (.0, .48)], c, 8, caps=False)
    RD = 2.5; lathe('Stay', 'Paint', [(2.3/C8, Yr(2.3), WINE), (2.3/C8, 8.62, WINE)], seg=8, turn=.5, caps=False); lathe('Stay', 'Paint', [(RD+.10, 8.30, WINE), (RD+.10, 8.46, WINE), (RD, 8.48, IVORY), (RD, 8.98, IVORY), (RD+.12, 9.02, RED), (RD+.12, 9.12, RED), (RD-.1, 9.13, RED)], seg=16, turn=.5, caps=False)
    for k_ in range(16): f = on(2*PI*k_/16, RD*cos(PI/16)); h = RD*sin(PI/16); prism('Stay', 'Paint', f, [(-h+.09, 8.55), (h-.09, 8.55), (h-.09, 8.92), (-h+.09, 8.92)], -.02, .012, NAVY if k_ % 2 else RED); boss('Stay', 'Gold', f, 0, 8.735, .10, .05, .012, seg=8); bulb('Stay', pol(2*PI*(k_+.5)/16, RD+.11, 9.07), pol(2*PI*(k_+.5)/16, 1, 0), .055)
    DOME = [(RD*cos(t)**.9, 9.12 + 2.25*sin(t)) for t in (PI/2*j/6*.93 for j in range(7))]
    for k_ in range(16): a0, a1 = 2*PI*(k_-.5)/16, 2*PI*(k_+.5)/16; P = [pol(a, r, y) for r, y in DOME for a in (a0, a1)]; add('Stay', 'Paint', P, [(2*j, 2*j+1, 2*j+3, 2*j+2) for j in range(6)], (RED, IVORY)[k_ % 2], pol((a0+a1)/2, 1, .6)); t = V((sin(a1), 0, -cos(a1))); P = [p for r, y in DOME for p in (pol(a1, r+.045, y+.02), pol(a1, r, y)+t*.035, pol(a1, r, y)-t*.035)]; add('Stay', 'Gold', P, [x for j in range(6) for x in ((j*3, j*3+3, j*3+4, j*3+1), (j*3, j*3+2, j*3+5, j*3+3))], GOLD, pol(a1, 1, .6))
    lathe('Stay', 'Paint', [(.62, 11.28, WINE), (.62, 11.40, WINE), (.42, 11.42, IVORY), (.42, 12.05, IVORY), (.62, 12.10, RED), (.60, 12.18, RED), (.30, 12.46, RED), (.08, 12.66, RED)], seg=12)
    for k_ in range(6): a = 2*PI*k_/6; f = on(a, .42*cos(PI/12)); sheet('Stay', 'Mirror', f, [(-.09, 11.52), (.09, 11.52), (.09, 11.86), (0, 11.95), (-.09, 11.86)], .012 if Q else .004, lin(0xd8e8f0)); c = pol(a+PI/6, .53, 0); lathe('Stay', 'Gold', [(.045, 11.39), (.03, 11.48), (.03, 11.98), (.045, 12.11)], c, 6, caps=False)
    lathe('Stay', 'Gold', [(.08, 12.62), (.13, 12.70), (.06, 12.78), (.05, 12.84), (.15, 12.93), (.17, 13.04), (.13, 13.14), (.04, 13.20), (.03, 13.40), (.0, 13.60)], seg=10)
    # the crest the name hangs on (js/lacoast.js: 3.4 x 0.72, its middle 7.24 up, 8.17 before the middle), over the gate
    f = on(PI/2, 8.7*C8); B = [(-1.86, 6.58), (1.86, 6.58), (1.86, 7.66), (1.2, 7.72)] + arc(0, 7.66, .8, .35, PI-.35, 7) + [(-1.2, 7.72), (-1.86, 7.66)]; prism('Stay', 'Paint', f, B, .02, .11, WINE); ridge('Stay', 'Gold', f, B, .09, .05, .105, closed=True)
    for q in (1, -1): scroll(f, 'Stay', q*.34, 7.86, .16, PI if q > 0 else 0, -q, (q*.02, 7.70), .112, wide=.07); leaf(f, 'Stay', q*.62, 7.74, 0 if q > 0 else PI, .46, .112); [prism('Stay', 'Paint', f, [(q*1.5-.05, 6.7), (q*1.5+.05, 6.7), (q*1.5+.05, 7.5), (q*1.5-.05, 7.5)], -.62, .03, WINE)]
    leaf(f, 'Stay', 0, 7.98, PI/2, .36, .112, .5); [bulb('Stay', f(u, 6.72 if v else 7.62, .12), f(0, 0, 1)-f(0, 0, 0)) for v in (0,) for u in (-1.6, -1.25, 1.25, 1.6)]
# Drawn three times: Turn and Stay; TurnFar and StayFar, the same with flat carving and fewer sides for further off; TurnDist and StayDist without what is smaller than a dot or two from 38 u on; and the plain shape of each that throws the shadow
Q, SUF, DIST = 1, '', 0; house()
Q, SUF = 0, 'Far'; random.seed(5); house()
Q, SUF, DIST = 0, 'Dist', 1; random.seed(5); house()
Q, SUF, DIST = 1, 'Shade', 0
lathe('Turn', 'Paint', [(7.15, .02), (7.15, .38)], seg=20); lathe('Turn', 'Paint', [(2.2, .3), (2.2, 6.5)], seg=10); lathe('Turn', 'Paint', [(7.02, 6.5), (7.02, 6.6)], seg=10, turn=.5); lathe('Turn', 'Paint', [(6.95, 5.6), (6.95, 6.6), (6.85, 6.6), (6.85, 5.6)], seg=10, turn=.5, caps=False)
for k_ in range(8): b = (k_+.5)/8*2*PI; lathe('Stay', 'Paint', [(.21, 0), (.15, .75), (.15, 6.5)], pol(b, 8.0, 0), 5)
lathe('Stay', 'Paint', [(8.62, 6.25), (8.62, 6.6), (2.6, 8.4), (2.55, 9.1), (2.1, 10.2), (1.2, 11.1), (.5, 11.4), (.5, 12.1), (.1, 12.6), (.1, 13.4)], seg=8, turn=.5, caps=False)

# --- shade from what is near, normals, out ------------------------------------------------------------------------------------------------------------------------
MAT = {'Paint': (0xffffff, 0, .58), 'Gold': (0xd9a235, .85, .44), 'Mirror': (0xffffff, .55, .16), 'Bulb': (0xfff0c8, 0, .35)}
DIRS = [V((cos(2.39996*i)*math.sqrt(1-((i+.5)/24)**2), sin(2.39996*i)*math.sqrt(1-((i+.5)/24)**2), (i+.5)/24)) for i in range(24)]; G = Matrix(((1/U, 0, 0, 0), (0, 0, -1/U, 0), (0, 1/U, 0, 0), (0, 0, 0, 1)))
NODE = {n + s: bpy.data.objects.new(n + s, None) for s in ('', 'Far', 'Dist', 'Shade') for n in ('Turn', 'Stay')}; [bpy.context.scene.collection.objects.link(o) for o in NODE.values()]
for node in NODE:
    al = bmesh.new()
    for (n, m), bm in parts.items():
        bmesh.ops.triangulate(bm, faces=bm.faces)
        if n == node and m != 'Bulb': me = bpy.data.meshes.new('t'); bm.to_mesh(me); al.from_mesh(me)
    tree = BVHTree.FromBMesh(al)
    for (n, name), bm in parts.items():
        if n != node: continue
        bm.normal_update(); L = bm.verts.layers.float_color['Color']; es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(80 if name == 'Bulb' else 50 if n.endswith(('Far', 'Dist')) else 38)]
        if es: bmesh.ops.split_edges(bm, edges=es); bm.normal_update()
        if name != 'Bulb':
            for v in bm.verts:
                q = V((0, 0, 1)).rotation_difference(v.normal); free = sum(1 for d in DIRS if tree.ray_cast(v.co + v.normal*.006, q @ d, .55)[0] is None)/len(DIRS); k = .55 + .45*min(1, free*1.2); v[L] = (*(min(1, c*k) for c in v[L][:3]), 1)
        # drawn from the outside in: what faces out furthest first, the upper paint before what it covers (it was painted from the bottom up: 772,000 dots shaded for 453,000 seen)
        bm.faces.index_update(); out = lambda f: (f.calc_center_median() - V((0, 3.4, 0))).dot(f.normal); at = lambda f: (lambda c: int((math.atan2(c.z, c.x) + PI)/PI*9.999))(f.calc_center_median())
        rank = {f.index: i for i, f in enumerate(sorted(bm.faces, key=lambda f: (-round(out(f)*3), at(f), -out(f))))}; bm.faces.sort(key=lambda f: rank[f.index])
        bm.verts.index_update(); bm.faces.index_update()
        NL = bm.verts.layers.float_vector['N']; LIT = [(lambda q: (q.x, -q.z, q.y))((v[NL] if v[NL].length > .1 else v.normal).normalized()) for v in bm.verts]
        bm.transform(G); me = bpy.data.meshes.new(node + name); bm.to_mesh(me); o = bpy.data.objects.new(node + name, me); bpy.context.scene.collection.objects.link(o); o.parent = NODE[node]
        if name not in bpy.data.materials:
            rgb, metal, rough = MAT[name]; M = bpy.data.materials.new(name); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(rgb), 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
        me.materials.append(bpy.data.materials[name]); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.use_auto_smooth = True; me.auto_smooth_angle = PI; me.normals_split_custom_set_from_vertices(LIT); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
print('CAROUSEL', {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
path = os.path.abspath(os.path.join(HERE, '../../../assets/models/la-vehicles/carousel.glb'))
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_extras=False, export_cameras=False, export_lights=False)
pack(path)
print('CAROUSEL', os.path.getsize(path)//1024, 'KB')
