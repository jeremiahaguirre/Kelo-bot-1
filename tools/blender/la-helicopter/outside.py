# The penthouse's helicopter, outside: Jeremiah's drawing A-402 ("Aero-X190 Apex"). CC0, own work.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/la-helicopter/outside.py
# Written on the sheet: rotor 15.3 m, length 15.9 m, five blades, twin nose wheels. The rest is measured off its side view (73.5 px a metre) and its big view.
# Parts: body, door (gull-wing, left), strut_1/2 > rod_1/2 (its gas struts), step (slides out under it), rotor > blade_1..5, fan, gear_nose, gear_left, gear_right (swing up), ties (straps on the pad),
#        clearglass is the material `smoked`. FAR=1: the far model (no inside, few faces).
import bisect, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helikit import *
from lines import *
FAR = bool(os.environ.get('FAR'))
body = begin()
EVERY = [.1, .125, .16, .2, .25, .32, .4, .5, .6, .8, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.3, 3.6, 4, 4.4, 4.8, 5.2, 5.6, 6, 6.4, 6.8, 7.2, 7.6, 8, 8.4, 8.8, 9.3, 9.8, 10.4, 11, 11.8, 12.6, 13.6]
skin = Skin(LINES, EVERY[::2]+EVERY[-1:] if FAR else EVERY, 1)
for q in skin.F:      # (light and dark by facet, as drawn: the hood's flank and the back's upper planes are the lighter sapphire)
    X = sum(v[0] for v in q[0])/len(q[0]); q[1]['m'] = 'sapphire' if (q[1]['k'] == 3 and X < 3) or (q[1]['k'] in (4, 5) and X > 6.1) else 'carbon' if q[1]['k'] < 3 and X < 2.6 else 'lacquer'
GOLD = dict(m='gold', up=.012, g='gold'); SLIM = dict(m='gold', up=.010, g='gold')
both_ = lambda f: [f(k) for k in (skin,)]
# --- the canopy: one smoked glass from the hood over the roof, a slim rib along its middle, slim gold round it ---
skin.frame(WIND, .030, m='carbon', up=.008, g='edge'); skin.cut(WIND, m='smoked', up=-.010, g='glass', wall='carbon')
rim_ = lambda k, o, w=.026, **t: k.frame(grow(o, -w/2), w, m='dark', up=-.009, g='seal', where=lambda P, q: q.get('m') == 'smoked', **t)      # (the ceramic edge of a pane, black, on the glass itself)
if not FAR: rim_(skin, WIND, .034)
# (one smooth sweep: its shine is that of a round pane, not of the hull's flat strips under it)
def ring_at(X):
    P = [Vector((X, l[0](X), l[1](X))) for l in LINES[4:]]; Q = P[:-1]+[Vector((X, P[-1].y, 0))]+[Vector((X, p.y, -p.z)) for p in P[:-1][::-1]]; D = [0]
    for a, b in zip(Q, Q[1:]): D.append(D[-1]+(b-a).length)
    return Q, D
def on_ring(R, d):
    Q, D = R; d = max(0, min(D[-1], d)); i = min(len(Q)-2, max(0, bisect.bisect_right(D, d)-1)); return Q[i].lerp(Q[i+1], (d-D[i])/max(1e-9, D[i+1]-D[i]))
_rings = {}
def sleek(v):
    X = round(v[0], 4); g = lambda x: _rings.get(x) or _rings.setdefault(x, ring_at(x)); R = g(X); p = Vector((X, v[1], v[2])); L = R[1][-1]
    f = min((i/160 for i in range(161)), key=lambda t: (on_ring(R, t*L)-p).length); T = Vector()
    for w in (.12, .24, .36, .48): T += (on_ring(R, f*L+w)-on_ring(R, f*L-w)).normalized()
    A, B = g(round(X-.12, 4)), g(round(X+.12, 4)); n = (on_ring(B, f*B[1][-1])-on_ring(A, f*A[1][-1])).cross(T).normalized(); n = -n if n.y < 0 else n; return list(v[:3])+list(n)
for q in skin.F:
    if q[1].get('m') == 'smoked' or q[1].get('g') == 'seal': q[0] = [sleek(v) for v in q[0]]
# --- its broad gold frame: from the lamps up between canopy and side window, round the window and slim down its back ---
# (the hood's fold: from the slot lamp up to the canopy's peak; the plane under it is the lighter one and stands a little proud)
skin.cut([(1.19, 1.42), (1.52, 1.645), (1.94, 1.895), (2.12, 1.775), (1.225, 1.20), (1.175, 1.25), (1.165, 1.33)], m='sapphire', up=.012, g='hood', wall='sapphire')
GF = [(1.215, 1.195), (1.34, 1.315), (1.49, 1.448), (2.33, 1.885), (2.41, 1.95), (2.84, 2.57), (3.24, 2.76), (3.52, 2.83), (3.54, 2.64), (3.44, 2.33), (3.14, 1.96), (2.70, 1.61), (2.42, 1.51), (2.01, 1.44), (1.54, 1.358), (1.46, 1.305), (1.35, 1.262)]
skin.cut([(1.98, 1.45), (2.44, 1.53), (2.56, 1.50), (1.95, 1.38)], m='dark', up=-.02, g='gapu', wall='dark')
skin.cut(GF, m='gold', up=.024, g='goldframe', wall='gold')
skin.band([(2.56, 1.95), (2.98, 2.51), (3.40, 2.69)], .012, m='dark', up=.012, g='groove', where=lambda P, t: t.get('g') == 'goldframe')
skin.cut(COCK, m='smoked', up=-.012, g='glass', wall='gold')
if not FAR: rim_(skin, COCK)
# the main lamp: a deep black housing, a bright line along its upper edge, a polished floor, six slanted lens blocks over it
LAMP = [(1.535, 1.408), (2.44, 1.882), (2.285, 1.648), (2.02, 1.508)]; INNER = [(1.62, 1.432), (2.375, 1.822), (2.255, 1.665), (2.01, 1.532)]
skin.cut(LAMP, m='dark', up=-.012, g='lampbed', wall='dark'); skin.cut(INNER, m='rim', up=-.055, g='lampfloor', wall='dark')
if not FAR:
    skin.band([(1.60, 1.434), (2.40, 1.850)], .011, m='drl', up=-.006, g='drl', wall='dark', where=lambda P, t: t.get('g') in ('lampbed', 'lampfloor'))
    for i in range(6):
        X = 1.665+i*.106; w = .052+.005*i; q = lambda d0, d1: [(X+d0, 1.40), (X+d1, 1.40), (X+d1+.17, 1.84), (X+d0+.17, 1.84)]
        skin.cut(q(0, w), m='headlamp', up=-.018, g='lens%d' % i, wall='headlamp', where=lambda P, t: t.get('g') == 'lampfloor')
        skin.cut(q(w, w+.012), m='steel', up=-.012, g='blade%d' % i, wall='steel', where=lambda P, t: t.get('g') == 'lampfloor')
else: skin.cut(grow(INNER, -.004), m='headlamp', up=-.02, g='lens', wall='dark')
# the small one before it: two lens blocks between the gold tip and a black round sensor
skin.cut([(1.335, 1.283), (1.45, 1.388), (1.49, 1.392), (1.50, 1.352), (1.455, 1.322)], m='dark', up=-.014, g='bed2', wall='dark')
for a, b in ((0, .036), (.046, .082)): skin.cut([(1.342+a, 1.27), (1.342+b, 1.27), (1.372+b, 1.42), (1.372+a, 1.42)], m='headlamp', up=.004, g='l2%d' % int(a*1000), wall='headlamp', where=lambda P, t: t.get('g') == 'bed2')
# the slot beside the fold: a deep black eye with a gold barrel and a round lens in it (below, `eyes`)
skin.cut([(1.215, 1.422), (1.212, 1.486), (1.545, 1.680), (1.565, 1.640), (1.265, 1.418)], m='carbon', up=.004, g='slotrim', wall='carbon'); skin.cut([(1.223, 1.430), (1.222, 1.480), (1.500, 1.642), (1.505, 1.618), (1.268, 1.427)], m='dark', up=-.045, g='slot', wall='dark')
# --- the nose's sharp gold edge over the dark chin; the bronze plate that ends it ---
skin.band([(.150, 1.050), (.2, 1.030), (.4, 1.007), (.9, 1.004), (1.4, 1.034), (1.70, 1.094)], [.020, .026, .030, .034, .036, .034], **{**SLIM, 'up': .014})
skin.cut([(1.37, 1.012), (1.72, 1.10), (1.62, .825), (1.42, .815)], m='bronze', up=.022, g='chinplate', wall='gold')
# the chin right under the tip: a lamp housing each side, a bronze blade behind it
skin.cut([(.27, .955), (.47, .925), (.60, .81), (.49, .800), (.36, .885)], m='dark', up=.010, g='chinbed', wall='carbon')
for P in ([(.315, .935), (.365, .925), (.505, .825), (.480, .822), (.38, .885)], [(.395, .915), (.45, .905), (.565, .815), (.530, .814)]): skin.cut(P, m='headlamp', up=.018, g='chinlamp%d' % int(P[0][0]*100), wall='rim', where=lambda P_, t: t.get('g') == 'chinbed')
skin.cut([(.49, .945), (.60, .93), (.74, .845), (.70, .815), (.60, .845)], m='bronze', up=.016, g='chinblade', wall='gold')
# the dark channel before the shield: two blades in it
skin.band([(1.70, .80), (1.96, 1.09), (2.36, 1.33)], [.05, .05, .04], m='lacquer', up=.035, g='rib1', wall='carbon'); skin.band([(1.86, .76), (2.10, 1.02), (2.40, 1.20)], [.04, .04, .03], m='lacquer', up=.05, g='rib2', wall='carbon')
skin.cut([(4.64, .955), (5.58, .955), (5.40, .775), (4.64, .775)], m='bronze', up=.006, g='sillplate', wall='gold')
# the nose gear's bay is open below
skin.cut([(BAY[0], -.01), (BAY[1], -.01), (BAY[1], BAY[2]), (BAY[0], BAY[2])], top=True, m=None, deep=.02, wall='dark', where=lambda P, t: sum(v[1] for v in P)/len(P) < .80)
# --- the gold line aft of the door and along the boom ---
skin.band([(6.12, 2.30), (6.9, 2.37), (8.1, 2.36), (9.3, 2.33), (10.4, 2.30), (11.4, 2.36), (12.6, 2.41)], [.05, .075, .08, .085, .085, .07, .05], **GOLD)
skin.cut([(6.74, 2.06), (7.02, 2.20), (7.10, 2.03)], m='bronze', up=.008, g='emblem', wall='gold')
left = Skin.__new__(Skin); left.L = skin.L; left.F = [[list(p), dict(t)] for p, t in skin.F]
for k, side in ((skin, 1), (left, -1)):
    k.cut(grow(SECOND, .03), m=None, deep=0, g='hole'); k.frame(REARW, .035, **SLIM); k.cut(REARW, m='smoked', up=-.012, g='glass', wall='carbon'); FAR or rim_(k, REARW)
    p = 'door' if side < 0 and not FAR else None
    k.frame(grow(DOOR, .004), .012, m='dark', up=-.02, g='gap', wall='dark')
    k.cut(DOOR, part=p, g='door', up=0)
    for q in k.F:      # (its face is the lighter sapphire down to the belt, as drawn)
        if q[1].get('g') == 'door' and q[1]['k'] in (4, 5): q[1]['m'] = 'sapphire'
    k.band([(4.68, 2.02), (5.2, 2.09), (6.12, 2.05)], .062, part=p, **{**GOLD, 'g': 'doorgold'}, where=lambda P, t: t.get('g') == 'door')
    k.band([(4.55, 1.13), (6.12, 1.70)], .085, part=p, **{**GOLD, 'g': 'doorgold'}, where=lambda P, t: t.get('g') == 'door')      # (the gold band across its lower face: on the open door it runs over the end that hangs down, as drawn)
    k.frame(DOORW, .05, part=p, **{**GOLD, 'g': 'doorgold'}); k.cut(DOORW, part=p, m='smoked', up=-.012, g='doorglass', wall='gold'); FAR or rim_(k, DOORW, part=p)

HINGE = (MAST - 5.3, 2.975, -.69)
if not FAR:
    door = empty('door', HINGE); PIVOT['door'] = HINGE
    # a broad shell: a dark rim 13 cm wide and 11 cm deep all round, the lining set back in it with its ribs, the window's reveal, two gas struts
    from helikit import _stitch
    T, TL = .11, .055; into = lambda v, d: Vector((MAST-v[0], v[1], v[2])) - Vector((-v[3], v[4], v[5]))*d
    # (upholstered as the walls are: cream over the armrest, dark leather under it; cut along the armrest's middle)
    def half(p, up, y=1.795):
        o = []
        for a, b in zip(p, list(p[1:])+[p[0]]):
            ia, ib = (a[1] >= y) == up, (b[1] >= y) == up
            if ia: o.append(a)
            if ia != ib: t = (y-a[1])/(b[1]-a[1]); o.append(tuple(u+(w-u)*t for u, w in zip(a, b)))
        return o
    inner = [p for p, t in left.F if t.get('part') == 'door' and t.get('g') != 'doorglass']
    for m, up in (('lining', True), ('navyleather', False)): raw('door', m, [([into(v, TL) for v in q], [-Vector((-v[3], v[4], v[5])) for v in q]) for q in (half([tuple(v) for v in p], up) for p in inner) if len(q) > 2], -1)
    lay = lambda P, d: [Vector((MAST-X, y, on_skin(LINES, X, y)-d)) for X, y in P]
    def edge(o, d0, d1): P = denser(o); return lay(P, d0), lay(P, d1)
    A, B = edge(grow(DOOR, -.004), .0, T); strip('door', A, B, 'lacquer', -1); A, B = edge(DOORW, .0, TL+.02); strip('door', A, B, 'gold', -1, inward=True)
    R0 = denser(grow(DOOR, -.004)); R1 = grow(R0, -.13); A, B, C_ = lay(R0, T), lay(R1, T), lay(R1, TL-.01); F_ = []
    for i in range(len(A)):
        j = (i+1) % len(A); n = (A[j]-A[i]).cross(B[i]-A[i]).normalized(); n = -n if n.z > 0 else n; F_.append(([A[i], A[j], B[j], B[i]], [n]*4))
    raw('door', 'lacquer', F_, -1); strip('door', B, C_, 'carbon', -1, inward=True)
    A, B = edge(grow(DOOR, .010), .02, .125); strip('body', A, B, 'carbon', -1, inward=True)      # (the frame he steps through: dark, a slim gold line on its inner edge)
    R0 = denser(grow(DOOR, .010)); R1, R2 = grow(R0, -.045), grow(R0, -.057); A, B, C_, D_ = lay(R0, .125), lay(R1, .125), lay(R2, .125), lay(R2, .150)
    for U, V_, m in ((A, B, 'carbon'), (B, C_, 'gold')): raw('body', m, [([U[i], U[(i+1) % len(U)], V_[(i+1) % len(U)], V_[i]], [Vector((0, .1, 1)).normalized()]*4) for i in range(len(U))], -1)
    strip('body', C_, D_, 'gold', -1, inward=True)
    dl = lambda X, y, d, w=0: (MAST-X-HINGE[0]+w, y-HINGE[1], -(on_skin(LINES, X, y)-d)-HINGE[2])
    with on(door):
        for x in (-.45, .45): cyl((x-.10, .0, .03), (x+.10, .0, .03), .022, 'gold'); box(x-.05, x+.05, -.10, .0, -.10, .02, 'carbon', .01)
        # (its lower half: a quilted cream panel with a piped edge, a padded armrest over it with a slim gold line, a pocket for maps at the foot)
        def pad_(X0_, X1_, y0, y1, out, m, n=7, lip=.012): loft([[dl(X, y0, TL-.01), dl(X, y0, TL+lip*k), dl(X, y0+.018, TL+out*k), dl(X, (y0+y1)/2, TL+(out+.006)*k), dl(X, y1-.018, TL+out*k), dl(X, y1, TL+lip*k), dl(X, y1, TL-.01)] for X, k in [(X0_+(X1_-X0_)*i/n, .45 if i in (0, n) else 1) for i in range(n+1)]], m, b=0)
        pad_(4.88, 5.88, 1.445, 1.735, .056, 'leather', lip=.040); pad_(4.90, 5.60, 1.12, 1.285, .048, 'navyleather', 5, .036)
        rail([dl(4.91, 1.290, TL+.034), dl(5.25, 1.290, TL+.044), dl(5.59, 1.290, TL+.034)], .0045, 'gold')
        loft([[dl(X, 1.765, TL-.01), dl(X, 1.770, TL+.066*k), dl(X, 1.785, TL+.080*k), dl(X, 1.808, TL+.080*k), dl(X, 1.822, TL+.064*k), dl(X, 1.826, TL-.01)] for X, k in ((4.79, .5), (4.83, 1), (5.4, 1), (5.96, 1), (6.0, .5))], 'leather', b=0)
        rail([dl(4.84, 1.757, TL+.030), dl(5.4, 1.757, TL+.030), dl(5.95, 1.757, TL+.030)], .004, 'gold')
        rail([dl(5.0, 1.36, TL-.01), dl(5.0, 1.36, TL+.09), dl(5.42, 1.36, TL+.09), dl(5.42, 1.36, TL-.01)], .014, 'gold')      # (the handle inside)
        for X in (4.79, 5.96): ball(MAST-X-HINGE[0], -1.225, -.46, .013, 'steel', 10); cyl((MAST-X-HINGE[0], -1.225, -.46), (MAST-X-HINGE[0], -1.225, -.405), .007, 'steel', None, 8)      # (two small chromed ball joints)
    # (LA_HELI.strut has the same two points: on the frame, on the door)
    for i, X in ((1, 4.79), (2, 5.96)):
        e = -1 if i == 1 else 1; ball(MAST-X, 2.42, -.93, .013, 'steel', 10); cyl((MAST-X, 2.42, -.93), (MAST-X-e*.05, 2.42, -1.0), .007, 'steel', None, 8)
        with on(empty('strut_%d' % i, (MAST-X, 2.42, -.93))): cyl((0, 0, 0), (0, -.62, 0), .0095, 'steel', None, 10); cyl((0, -.605, 0), (0, -.625, 0), .0115, 'gold', None, 10)
        with on(empty('rod_%d' % i, (0, -.705, 0), bpy.data.objects['strut_%d' % i])): cyl((0, .60, 0), (0, 0, 0), .0050, 'steel', None, 8)
    for x in (.25, 1.15): box(x-.05, x+.05, 2.86, 2.955, -.70, -.56, 'carbon', .01)
GL = 'farglass' if FAR else 'smoked'
for k in (skin, left):
    for q in k.F:
        if q[1].get('m') == 'smoked': q[1]['m'] = GL
skin.build(1); left.build(-1)

# --- the shield: a raised armour of flat planes from behind the canopy down to the sill, a dark gap all round, a gold sweep across it, the second window in it ---
S = dict(aL=(2.00, 1.085, 1.045), a=(2.11, 1.062, 1.135), a2=(2.04, .665, 1.085), a3=(1.89, .715, .985), b=(2.47, 1.02, 1.21), b2=(2.60, .955, 1.225), p0=(1.95, .575, 1.17), ug=(2.74, .650, 1.265), u0=(2.61, .775, 1.225), e=(2.50, 1.44, 1.24), f=(3.07, 1.89, 1.315), g=(3.50, 2.34, 1.25), h=(3.63, 2.66, 1.155),
         c1=(2.66, 1.36, 1.315), c2=(3.56, 1.80, 1.425), c3=(3.70, 2.26, 1.315), i=(3.74, 2.77, 1.11), j=(4.38, 2.85, 1.045), k=(4.60, 2.75, 1.10), l=(4.665, 2.40, 1.275),
         g1=(3.90, 2.14, 1.355), g2=(4.58, 2.40, 1.265), g3=(4.53, 2.66, 1.145), g4=(4.36, 2.73, 1.10), g5=(3.94, 2.59, 1.185), l2=(4.665, 2.33, 1.30), m1=(3.92, 1.99, 1.395),
         s1=(2.97, 1.31, 1.365), s2=(3.60, 1.65, 1.445), s3=(4.67, 2.10, 1.385), t1=(3.02, 1.21, 1.365), t2=(3.64, 1.50, 1.455), t3=(4.675, 1.95, 1.425),
         w=(3.28, 1.04, 1.345), u1=(3.07, .772, 1.235), u3=(3.53, .745, 1.225), v1=(4.60, 1.20, 1.365), v2=(4.58, 1.09, 1.325), x3=(3.62, .715, 1.205), x2=(4.57, 1.025, 1.295), n1=(3.62, 1.71, 1.44), n3=(4.67, 2.15, 1.37))
def armour(side, FAR=False):
    plates(S, [('aL a e'.split(), 'sapphire'), ('a e c1 b'.split(), 'sapphire'), ('b c1 s1'.split(), 'sapphire'), ('e f g c2 c1'.split(), 'sapphire'), ('c1 c2 n1 s2 s1'.split(), 'sapphire'), ('g h c3 c2'.split(), 'sapphire'),
               ('aL a a2 a3'.split(), 'sapphire'), ('a b p0 a2'.split(), 'lacquer'), ('b s1 t1 b2'.split(), 'lacquer'), ('b b2 p0'.split(), 'lacquer'), ('s1 s2 t2 t1'.split(), 'lacquer'), ('s2 n1 n3 s3'.split(), 'lacquer'), ('s2 s3 t3 t2'.split(), 'lacquer'),
               ('c3 h i g5 g1 c2'.split(), 'lacquer'), ('i j g4 g5'.split(), 'lacquer'), ('j k g3 g4'.split(), 'lacquer'), ('k l g2 g3'.split(), 'lacquer'), ('c2 g1 g2 l l2 m1'.split(), 'lacquer'),
               ('c2 m1 l2 n3 n1'.split(), 'sapphire'), ('p0 b2 u0'.split(), 'lacquer'), ('p0 u0 ug'.split(), 'lacquer'), ('b2 t1 u0'.split(), 'lacquer'), ('u0 t1 t2 w'.split(), 'lacquer'), ('w t2 t3 v1'.split(), 'lacquer'), ('u0 w u1'.split(), 'lacquer'), ('u1 w v1'.split(), 'lacquer'), ('u1 v1 v2 u3'.split(), 'sapphire'), ('u3 v2 x2 x3'.split(), 'gold')], side, deep=.17, wall='carbon')
    for F in (['b s1 t1 b2', 'b b2 p0', 's1 s2 t2 t1', 's2 s3 t3 t2'], ['c3 h i g5 g1 c2', 'i j g4 g5', 'j k g3 g4', 'c2 g1 g2 l l2 m1']): plates(S, [(f.split(), 'gold') for f in F], side, deep=.03, wall='gold', up=.017)
    # (its foot: a slim gold edge from the sweep's point back and up to the vents; dark grooves where its planes meet)
    E = dict(p=(1.955, .566, 1.176), q=(2.765, .640, 1.274), r=(2.74, .672, 1.268), s=(2.05, .605, 1.185), t=(2.625, .790, 1.232), u=(2.592, .772, 1.228)); plates(E, [('p q r s'.split(), 'gold'), ('q t u r'.split(), 'gold')], side, deep=.05, wall='gold', up=.014)
    plates(S, [('g1 g2 g3 g4 g5'.split(), GL)], side, deep=.004, wall='dark', up=.004)
    # (the light plane that runs in before it, over the dark recess)
    Q = dict(a=(1.66, 1.10, .91), b=(1.79, 1.31, .985), c=(2.39, 1.46, 1.125), d=(2.66, 1.635, 1.17), e=(2.44, 1.38, 1.13), f=(1.90, 1.13, .99)); plates(Q, [('a b f'.split(), 'sapphire'), ('b c e f'.split(), 'sapphire'), ('c d e'.split(), 'sapphire')], side, deep=.08)
for s in (1, -1): armour(s)


# --- the rotor's fairing: it sweeps up from the roof to a flat deck under the hub, a gold swoosh along it; two wedges aft of it over the exhausts ---
rim_y = curve((3.05, 2.95), (3.6, 3.12), (4.05, 3.36), (4.38, 3.62), (4.62, 3.735), (5.3, 3.80), (6.2, 3.86), (7.1, 3.90), (7.42, 3.84), (7.8, 3.40), (9, 3.12), (10.3, 2.87)); rim_z = curve((3.05, .02), (3.6, .15), (4.1, .23), (4.6, .33), (5.3, .40), (6.2, .42), (7.0, .40), (7.42, .33), (7.8, .22), (8.4, .18), (10.3, .02))
neck = curve((3.05, .005), (4.2, .03), (5.0, .07), (6.5, .09), (7.3, .12), (7.8, .02), (10.3, .005))
cw = [(lambda X: crown(X)-.12, curve((3.05, .05), (3.35, .42), (3.9, .72), (4.6, .84), (7, .84), (8.6, .62), (9.6, .36), (10.3, .12)), -.115),      # (one hollow sweep from the roof up to the neck, as drawn)
      (lambda X: rim_y(X)-neck(X), lambda X: max(.01, rim_z(X)-.045), -.012, .03), (rim_y, rim_z, .0, .03), (lambda X: rim_y(X)+.045, zero, 0)]
C1 = Skin(cw, [3.05, 3.2, 3.4, 3.6, 3.8, 3.95, 4.1, 4.25, 4.4, 4.6, 4.9, 5.3, 5.8, 6.05, 6.3, 6.55, 6.8, 7.1, 7.3, 7.42, 7.6, 7.8, 8.3, 9, 9.6, 10.3], 2 if FAR else 4)
AFT = [(3.28, 2.90), (3.45, 3.06), (4.70, 3.55), (5.35, 3.76), (7.3, 3.83), (7.5, 3.6), (7.5, 2.9)]
C1.cut(AFT, m='sapphire', up=.004, g='aft', wall='sapphire', where=lambda P, t: t['k'] == 0)
C1.cut([(3.84, 3.20), (3.98, 3.30), (4.32, 3.60), (4.17, 3.40)], m='dark', up=-.07, g='in', wall='carbon')
C1.band([(4.90, 3.10), (5.12, 3.235), (5.34, 3.365), (5.54, 3.475), (5.72, 3.56), (5.90, 3.625), (6.10, 3.672), (6.32, 3.70), (6.60, 3.715), (6.95, 3.722)], [.045, .080, .094, .098, .098, .094, .088, .080, .064, .036], **{**GOLD, 'up': .008, 'g': 'swoosh'})      # (one sweep that bends without a corner and thins out towards the engine, above where the fairing draws in: seen from ahead it stays one line)
def ramp(v, a, b): t = max(0, min(1, (v-a)/(b-a))); return t*t*(3-2*t)
def give(X, y, z, t): return -.15*ramp(X, 5.55, 6.25)*(1-ramp(X, 6.95, 7.3))*ramp(y, 2.82, 3.22)*(1-ramp(y, 3.50, 3.68))      # (before the engine's mouth the fairing draws in, so that air gets there and one sees the whole round of it)
C1.build(1, give); C1.build(-1, give)
SEG = 14 if FAR else 26
def hull_(secs, m, side, inside=False, deg=72, core=None):
    """A smooth hull over closed sections of one and the same count [[Vector]]; m: material, or by side (the sections' corners come three points each from soften)."""
    F, M_ = [], []
    for A, B in zip(secs, secs[1:]):
        c = (sum(A, Vector())+sum(B, Vector()))/(2*len(A)); n_ = len(A)
        for i in range(n_):
            j = (i+1) % n_
            for t in ((A[i], A[j], B[j]), (A[i], B[j], B[i])):
                n = (t[1]-t[0]).cross(t[2]-t[0])
                if n.length < 1e-8: continue
                n.normalize(); w = sum(t, Vector())/3-c; w.x *= .1; w = w if core is None else sum(t, Vector())/3-core(i+.5); n = -n if (n.dot(w) < 0) != inside else n; F.append((list(t), [n]*3)); M_.append(m(i//CORN) if callable(m) else m)
    for f, k in zip(smooth(F, deg), M_): raw('body', k, [f], side)
CORN = 2 if FAR else 4
for s in (1, -1):
    # the shoulder that runs into the engine: slim beside the door, then the nacelle with its open mouth
    tone = lambda i: 'sapphire' if i in (0, 1, 2, 3) else 'lacquer'
    sec = lambda X, o, r=.07, l=0: [Vector((MAST-X-(3.60-y)*.30*l, y, z)) for y, z in soften(o, r, CORN)]      # (the mouth leans: its upper lip in front)
    # (the shoulder beside the door rises a little and runs out flat into the roof well before the mouth)
    hull_([sec(4.90, [(3.06, .60), (3.08, .66), (3.06, .70), (2.95, .70), (2.92, .60)], .02), sec(5.20, [(3.20, .52), (3.21, .62), (3.12, .69), (2.93, .695), (2.90, .50)], .05), sec(5.50, [(3.18, .45), (3.19, .57), (3.08, .68), (2.90, .69), (2.88, .42)], .07), sec(5.85, [(3.03, .42), (3.04, .56), (2.98, .66), (2.86, .68), (2.84, .40)], .05), sec(6.20, [(2.90, .42), (2.90, .54), (2.87, .62), (2.80, .64), (2.78, .40)], .03)], tone, s)
    # (the mouth: a round duct that stands free of roof and fairing, a rolled polished lip all the way round, painted outside; behind it the pod grows its foot down to the roof, and through it: its round lower corner lies under the paint, or it is a dark edge)
    CY, CZ = 3.30, .765; ring_ = lambda X, k, l=.45, sq=0: [Vector((MAST-X-(CY-y)*.30*l, y, z)) for y, z in ((CY+k*math.sin(a), CZ+k*math.cos(a)) for a in (math.radians(145-60*i+20-j*60/CORN) for i in range(6) for j in range(CORN)))]
    lip = lambda X, k, l=.45: [Vector((MAST-X-(CY-y)*.30*l, y, z)) for y, z in ((CY+k*math.sin(a), CZ+k*math.cos(a)) for a in (2*math.pi*i/(14 if FAR else 36) for i in range(14 if FAR else 36)))]
    # (all of it titanium that the heat has coloured, js/laheli.js: the colour for afar goes by its rings)
    for m, L in (('titan3', [(6.80, .222, 0), (6.60, .232, .2)]), ('titan2', [(6.60, .232, .2), (6.47, .246), (6.425, .256)])): hull_([lip(*q) for q in L], m, s, True)
    hull_([lip(6.425, .256), lip(6.402, .264), lip(6.394, .275), lip(6.402, .287), lip(6.440, .297)], 'titan1', s, deg=80, core=lambda i, C=lip(6.45, .275): C[int(i)].lerp(C[(int(i)+1) % len(C)], .5))      # (a rolled edge: outwards is away from the middle of its own round)
    N1 = [(3.63, .44), (3.655, .69), (3.38, .955), (3.10, 1.00), (2.48, .97), (2.48, .44)]; N2 = [(3.66, .36), (3.735, .73), (3.36, .93), (3.10, .96), (2.42, .91), (2.42, .40)]; N3 = [(3.36, .34), (3.40, .62), (3.24, .84), (3.08, .88), (2.54, .79), (2.54, .36)]
    mix = lambda A, B, t, y=0: [(a[0]+(b[0]-a[0])*t+y, a[1]+(b[1]-a[1])*t) for a, b in zip(A, B)]
    O_ = ring_(6.432, .293); O2 = ring_(6.56, .305, .3); N_ = sec(7.04, N1, .20); bl = lambda X, t, b: [Vector((MAST-X, p.y+(q.y-p.y)*(t if p.y > 3.2 else b), p.z+(q.z-p.z)*t)) for p, q in zip(O2, N_)]
    hull_([O_, O2, bl(6.68, .20, .12), bl(6.80, .46, .38), bl(6.92, .76, .76), N_, sec(7.4, mix(N1, N2, .5, -.008), .18), sec(7.74, N2, .09)], tone, s)
    E_ = sec(7.98, N3, .09); hull_([sec(7.74, N2, .09), sec(7.775, mix(N2, N3, .06), .09), E_], tone, s, deg=40)
    raw('body', 'carbon', [(E_, [Vector((-1, 0, 0))]*len(E_))], s)
for s in both():
    # the compressor's face deep in the mouth: its casing, twisted blades one behind the other, a polished spinner
    with at(MAST-6.735, 3.30, .765):
        cyl((-.075, 0, 0), (-.055, 0, 0), .236, 'dark', None, 14)
        if not FAR:
            for i in range(18):
                with at(rx=i*20): loft([[(u*k+d, r, u*w) for u, d in ((-1, 0), (1, 0), (1, .005), (-1, .005))] for r, k, w in ((.045, .030, .007), (.13, .024, .020), (.221, .013, .036))], 'titanfan')
        lathe([(0, .15), (.018, .138), (.042, .088), (.055, .02), (.057, -.03)], 'gold', 'x', 0, 0, 0, 16, cap=False)
    # the turbine's round vent in the nacelle's flank: an arched hood that stands out, a rolled lip, blades deep in it
    with at(MAST-7.38, 3.505, .835, ry=-5, rx=-42):
        lathe([(.250, -.16), (.236, -.03), (.230, .070), (.222, .096), (.206, .106), (.190, .098), (.182, .078), (.176, .010)], 'sapphire', 'z', 0, 0, 0, 20, cap=False); lathe([(.181, .084), (.186, .100), (.176, .088), (.174, .070)], 'gold', 'z', 0, 0, 0, 20, cap=False); lathe([(.177, .012), (0, .008)], 'dark', 'z', 0, 0, 0, 20, cap=False)
        if not FAR:
            lathe([(.118, .030), (.118, .046), (.108, .046), (.108, .030)], 'bronze', 'z', 0, 0, 0, 20, ring=True)
            for i in range(14):
                with at(rz=i*360/14): loft([[(r, u*w, .026+u*t+d) for u, d in ((-1, 0), (1, 0), (1, .004), (-1, .004))] for r, w, t in ((.045, .009, .010), (.174, .026, .014))], 'bronze')
        lathe([(.054, .008), (.050, .044), (.026, .062), (0, .066)], 'gold', 'z', 0, 0, 0, 14, cap=False)
    # the exhaust: a thick pipe that turns out and back, a gold collar, the nozzle that the heat has coloured (straw, violet, blue), petals and a cone in its throat
    a, b = Vector((MAST-7.86, 3.18, .57)), Vector((MAST-8.72, 3.165, .74)); d = (b-a).normalized()
    with at(*a, ry=math.degrees(math.atan2(-d.z, d.x)), rz=math.degrees(math.asin(d.y))):
        L = (b-a).length; lathe([(.17, -.05), (.205, .12), (.217, .34), (.212, L-.27)], 'sapphire', 'x', 0, 0, 0, 20, cap=False); lathe([(.210, L-.275), (.226, L-.268), (.228, L-.250), (.226, L-.232), (.212, L-.225)], 'gold', 'x', 0, 0, 0, 20, cap=False)
        for m, P in (('titan1', [(.212, L-.226), (.2105, L-.185)]), ('titan1', [(.2105, L-.185), (.208, L-.130)]), ('titan2', [(.208, L-.130), (.205, L-.080)]), ('titan3', [(.205, L-.080), (.201, L-.020), (.196, L), (.188, L+.004), (.181, L-.008)])): lathe(P, m, 'x', 0, 0, 0, 20, cap=False)
        lathe([(.181, L-.010), (.176, L-.11), (.186, L-.11), (.190, L-.010)], 'titan2', 'x', 0, 0, 0, 20, ring=True); lathe([(.177, L-.10), (.160, L-.42), (.170, L-.42), (.187, L-.10)], 'dark', 'x', 0, 0, 0, SEG//2, ring=True); lathe([(.162, L-.40), (0, L-.40)], 'dark', 'x', 0, 0, 0, 20, cap=False); lathe([(.098, L-.40), (.092, L-.24), (.055, L-.10), (.012, L-.035), (0, L-.03)], 'titan1', 'x', 0, 0, 0, 16, cap=False)
        if not FAR:
            for i in range(12):
                with at(rx=i*30): loft([[(x, r, w) for r, w in ((.09, -.005), (.172, -.007), (.172, .007), (.09, .005))] for x in (L-.30, L-.21)], 'steel', b=0)
    # a small scoop on the roof before the fairing
    loft([[(MAST-X, y, z) for y, z in q] for X, q in ((3.42, ((3.045, .40), (3.02, .60), (2.93, .62), (2.93, .40))), (4.05, ((3.05, .50), (3.03, .60), (2.95, .62), (2.95, .50))))], 'carbon', b=0); box(MAST-3.425, MAST-3.412, 2.955, 3.02, .42, .585, 'dark', 0)
# the shoulders behind the cabin: a faceted scoop each side
for s in (1, -1): plates(dict(a=(7.96, 2.08, 1.20), b=(8.30, 2.42, 1.07), c=(9.45, 2.585, .76), d=(10.05, 2.27, .60), e=(8.62, 1.93, 1.09), f=(8.42, 2.17, 1.185)), [('a b f'.split(), 'lacquer'), ('b c d f'.split(), 'sapphire'), ('a f e'.split(), 'lacquer'), ('f d e'.split(), 'lacquer')], s, deep=.22)

# --- the rotor: mast, open gold-bronze hub under a dark cap, five blades (each hinged at its root: blade_1 to 5) ---
RY, RR = 4.42, 7.65
cyl((0, 3.85, 0), (0, 4.24, 0), .10, 'steel'); lathe([(.34, 0), (.34, .05), (.26, .09)], 'bronze', 'y', 0, 3.94, 0, SEG)
rotor = empty('rotor', (0, RY, 0)); AF = [(.0, .055), (.10, .030), (.30, 0), (.62, -.018), (1, 0), (.62, .016), (.30, .062), (.10, .070)]      # (share of the chord, height in chords .4)
with on(rotor):
    cyl((0, -.20, 0), (0, .12, 0), .115, 'bronze'); lathe([(.36, -.06), (.40, -.03), (.40, .03), (.36, .06)], 'bronze', 'y', 0, 0, 0, 20 if not FAR else SEG)
    lathe([(.0, .40), (.17, .39), (.33, .355), (.46, .295), (.56, .215), (.59, .175), (.56, .155), (.30, .145), (.0, .145)], 'lacquer', 'y', 0, 0, 0, SEG); lathe([(.592, .170), (.600, .184), (.588, .192)], 'gold', 'y', 0, 0, 0, SEG, cap=False)
    cyl((0, .05, 0), (0, .16, 0), .24, 'bronze', .30, SEG)
    for i in range(0 if FAR else 10): a = math.pi*i/5+.3; cyl((.375*math.cos(a), -.062, .375*math.sin(a)), (.375*math.cos(a), .066, .375*math.sin(a)), .013, 'chrome', None, 6)
    if FAR:
        for i in range(5): a = math.radians(72*i); cyl((.3*math.cos(a), 0, -.3*math.sin(a)), (1.46*math.cos(a), 0, -1.46*math.sin(a)), .06, 'bronze', .05, 6)
    else:
        lathe([(.20, -.36), (.27, -.35), (.27, -.30), (.20, -.29)], 'bronze', 'y', 0, 0, 0, 20 if not FAR else SEG); lathe([(.21, -.28), (.25, -.27), (.25, -.23), (.21, -.22)], 'chrome', 'y', 0, 0, 0, 18)      # the swashplate
        for i in range(5):
            with at(ry=i*72):
                cyl((.24, -.26, .12), (.62, -.02, .16), .014, 'chrome'); ball(.24, -.26, .12, .022, 'bronze', 8); ball(.62, -.02, .16, .022, 'bronze', 8)      # pitch link
                cyl((.12, .05, 0), (.30, .14, 0), .03, 'bronze'); box(.30, .52, -.075, -.05, -.10, .10, 'bronze', .01); box(.30, .52, .05, .075, -.10, .10, 'bronze', .01); cyl((.45, -.10, 0), (.45, .10, 0), .035, 'gold')
                cyl((.40, .0, .17), (.78, .0, .10), .024, 'chrome'); cyl((.44, .0, .165), (.60, .0, .13), .036, 'bronze')      # damper
for i in range(5):
    with on(empty('blade_%d' % (i+1), (.45*math.cos(math.radians(72*i)), 0, -.45*math.sin(math.radians(72*i))), rotor, ry=math.radians(72*i))):
        if not FAR:
# the open fork: two gold-bronze arms with ribbed collars, a spar between them, bolts through
            lathe([(.045, -.20), (.062, -.16), (.062, .10), (.086, .13), (.086, .19), (.062, .22), (.062, .60), (.092, .63), (.092, .73), (.072, .76), (.072, .81), (.095, .84), (.095, .92), (.045, 1.0)], 'bronze', 'x', 0, 0, 0, 10)
            for q in (1, -1):
                loft([[(xx, q*(h+.018), -w), (xx, q*(h+.018), w), (xx, q*(h-.018), w), (xx, q*(h-.018), -w)] for xx, h, w in ((-.24, .060, .12), (.02, .095, .115), (.20, .10, .085), (.30, .088, .07))], 'gold', b=.008)
            for xx in (.02, .20, .68, .88): cyl((xx, -.122, 0), (xx, .122, 0), .018, 'gold', None, 8); cyl((xx, .118, 0), (xx, .134, 0), .027, 'chrome', None, 6); cyl((xx, -.134, 0), (xx, -.118, 0), .027, 'chrome', None, 6)
        def ring(r, c, tw, back=0, th=1): cs, sn = math.cos(tw), math.sin(tw); return [(r-.45, (-(u-.3)*sn*c + (v-.02)*.45*th*cs), back + (u-.3)*c) for u, v in AF]
        R = [ring(r, c, math.radians(t), b, th) for r, c, t, b, th in ((1.36, .13, 10, 0, 1.5), (1.65, .19, 10, 0, 1.3), (2.3, .44, 9, 0, .9), (3.6, .46, 6, 0, .75), (5.4, .46, 3, 0, .7), (6.55, .46, 1, 0, .65))]
        E_ = [ring(r, c, math.radians(t), b, th) for r, c, t, b, th in ((6.55, .465, 1, 0, .67), (7.05, .42, 0, .02, .62), (7.42, .28, -.5, .10, .6), (RR, .08, -1, .24, .55))]
        loft(R, 'blade'); loft(E_, 'gold')
        if not FAR:      # (the bright nickel guard along its leading edge)
            def lip(r, c, tw, back=0, th=1): cs, sn = math.cos(tw), math.sin(tw); return [(r-.45, (-(u-.3)*sn*c + (v-.02)*.45*th*cs), back + (u-.3)*c) for u, v in ((-.012, .054), (.105, .024), (.105, .076))]
            loft([lip(r, c, math.radians(t), 0, th) for r, c, t, th in ((2.3, .44, 9, .96), (3.6, .46, 6, .81), (5.4, .46, 3, .76), (6.55, .465, 1, .73))], 'steel', b=0)

# --- the tail: shroud, fan, fins, tailplane ---
FX, FY = 14.6, 2.54; OUT = [(13.55, 2.88), (13.80, 3.30), (14.12, 3.66), (15.50, 3.62), (16.0, 2.56), (15.66, 1.72), (14.95, 1.34), (14.05, 1.42), (13.55, 1.98)]
def reach(a):
    d = (math.cos(a), math.sin(a)); best = 9
    for p, q in zip(OUT, OUT[1:]+OUT[:1]):
        e = (q[0]-p[0], q[1]-p[1]); w = (p[0]-FX, p[1]-FY); k = d[0]*e[1]-d[1]*e[0]
        if abs(k) > 1e-9: t = (w[0]*e[1]-w[1]*e[0])/k; s = (w[0]*d[1]-w[1]*d[0])/k; best = t if t > 0 and -1e-6 <= s <= 1+1e-6 and t < best else best
    return best
N = 24 if FAR else 48; angs = sorted({2*math.pi*i/N for i in range(N)} | {math.atan2(p[1]-FY, p[0]-FX) % (2*math.pi) for p in OUT})
def round_(k, z, r=None): return [Vector((MAST-FX-math.cos(a)*(r or (.88 + (reach(a)-.88)*k)), FY+math.sin(a)*(r or (.88 + (reach(a)-.88)*k)), z)) for a in angs]
def tube_(rings, m):
    F = []
    for A, B in zip(rings, rings[1:]):
        for i in range(len(A)):
            j = (i+1) % len(A); F.append((A[i], A[j], B[j], B[i]))
    bm = bmesh.new(); 
    for q in F: bm.faces.new([bm.verts.new(p) for p in q])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); put(bm, m)
for s in (1, -1):
    rr = [round_(0, .235*s, .835), round_(0, .255*s, .86), round_(0, .25*s, .90), round_(.5, .20*s), round_(.85, .12*s), round_(1, .045*s)]
    tube_(rr if s < 0 else [r[::-1] for r in rr], 'lacquer') if False else None
def skinring(rings, m, inside=False):
    F = []
    for A, B in zip(rings, rings[1:]):
        for i in range(len(A)):
            j = (i+1) % len(A); n = (A[j]-A[i]).cross(B[i]-A[i]) if (A[j]-A[i]).length > 1e-6 else Vector((0, 1, 0)); c = Vector((MAST-FX, FY, 0)); mid = (A[i]+B[j])/2
            o = Vector(((mid-c).x*(.15 if not inside else -1), (mid-c).y*(.15 if not inside else -1), mid.z*4 if not inside else 0))
            if n.dot(o) < 0: n = -n
            if n.length > 1e-9: F.append(([A[i], A[j], B[j], B[i]], [n.normalized()]*4))
    raw('body', m, _smooth(F, 34))
def _smooth(F, deg):
    """Faces with flat normals: rounded over where the bend is small."""
    at_ = {}; k = lambda p: tuple(round(c, 4) for c in p)
    for P, Nn in F:
        for p in P: at_.setdefault(k(p), []).append(Nn[0])
    c = math.cos(math.radians(deg)); return [(P, [sum((n for n in at_[k(p)] if n.dot(Nn[0]) > c), Vector()).normalized() for p in P]) for P, Nn in F]
for s in (1, -1): skinring([round_(0, .255*s, .87), round_(.12, .25*s), round_(.5, .20*s), round_(.85, .12*s), round_(1, .05*s)], 'lacquer'); skinring([round_(0, .235*s, .835), round_(0, .258*s, .848), round_(0, .255*s, .87)], 'gold')
skinring([round_(1, .05), round_(1, -.05)], 'lacquer'); skinring([round_(0, .235, .835), round_(0, -.235, .835)], 'carbon', True)
with at(MAST-FX, FY, 0):
    for a in (20, 140, 260):      # the vanes that hold the fan's gearbox
        with at(rz=a): box(.15, .84, -.02, .02, -.17, -.09, 'carbon', .01)
    cyl((0, 0, -.19), (0, 0, -.02), .17, 'carbon')
with on(empty('fan', (MAST-FX, FY, 0))):
    lathe([(.0, .27), (.09, .255), (.18, .20), (.235, .11), (.25, .0), (.235, -.11), (.18, -.20), (.09, -.255), (0, -.27)], 'gold', 'z', 0, 0, 0, 20, cap=False)      # (a dome to both sides, as drawn)
    for i in range(11):
        with at(rz=i*360/11): loft([[(r, u*c*math.cos(t)+0, .03+u*c*math.sin(t)+v) for u, v in ((-.5, 0), (0, .008), (.5, 0), (0, -.008))] for r, c, t in ((.22, .09, 1.0), (.45, .13, .85), (.815, .12, .6))], 'gold')
def fin(pts, t0, t1, m='lacquer'):      # a plate from its root (first two points) to its tip, thick at the root
    (a, b, c, d) = [Vector((MAST-p[0], p[1], 0)) for p in pts]; R = []
    for p, q, t in ((a, b, t0), (d, c, t1)): R.append([tuple(p+(q-p)*u+Vector((0, 0, s*t*k))) for u, k, s in ((0, .15, 1), (.25, 1, 1), (.65, .8, 1), (1, .08, 1), (1, .08, -1), (.65, .8, -1), (.25, 1, -1), (0, .15, -1))])
    loft(R, m, b=0 if FAR else .008)
fin([(14.02, 3.50), (15.62, 3.45), (15.86, 5.02), (14.92, 5.02)], .10, .045); fin([(14.05, 1.55), (15.40, 1.60), (15.12, 1.10), (14.42, 1.06)], .07, .03)
if not FAR:
    for s in (1, -1): loft([[(MAST-X, y+w, s*(z+.004)), (MAST-X, y-w, s*(z+.004)), (MAST-X, y-w, s*(z-.03)), (MAST-X, y+w, s*(z-.03))] for X, y, z in ((14.62, 3.95, .087), (15.0, 4.22, .078), (15.40, 4.42, .063), (15.72, 4.52, .034)) for w in (.03,)], 'gold')
    cyl((MAST-15.35, 5.0, 0), (MAST-15.35, 5.075, 0), .035, 'navwhite'); box(MAST-15.45, MAST-15.25, 5.0, 5.03, -.05, .05, 'carbon', .008)
for s in both():
    ws = lambda z: 1 if FAR else 1
    loft([[(MAST-(X0+u*c), 2.40+z*.02+v*c, z) for u, v in ((0, 0), (.2, .055), (.6, .045), (1, 0), (.6, -.03), (.2, -.045))] for z, X0, c in ((.12, 12.44, .80), (1.52, 13.02, .74))], 'lacquer', b=0)
    P = [(12.98, 2.42), (13.72, 3.06), (14.36, 3.08), (13.84, 2.42), (13.96, 1.72), (13.46, 1.72)]
    z = lambda y: 1.50 + abs(y-2.42)*.22
    loft([[(MAST-X, y, z(y)+t) for X, y in P] for t in (-.022, .022)], 'lacquer', b=.006 if not FAR else 0)
    if not FAR: loft([[(MAST-X, y, z(y)+t) for X, y in ((13.24, 2.44), (13.80, 2.56), (13.86, 2.48), (13.30, 2.38))] for t in (-.026, .026)], 'gold')


# (its own small lamps, that light its fin and its flanks by night: on the tailplane and on the stubs; js/laheli.js LA_HELI_OWN reckons what they light)
if not FAR:
    for s in both():
        for X, y, z, h in ((12.90, 2.40, .95, .075), (7.95, .95, 1.60, .20)):
            cyl((MAST-X, y, z), (MAST-X, y+h, z), .040, 'carbon', .034, 8)
            with at(MAST-X, y+h, z): lathe([(.030, -.006), (.026, .014), (.012, .024), (0, .026)], 'flood', 'y', 0, 0, 0, 8, cap=False)
# --- below: the sill in layers, each with its gold edge, blue lamps between; the fixed step with its open vents; the stubs over the main wheels ---
def slab(P, y0, y1, m, edge=None, w=.03, inz=.0):
    """A flat blade from its outline [(X, z)], its outer edge in gold (edge: which of its sides, by their first corner)."""
    loft([[(MAST-X, y, z) for X, z in P] for y in (y0, y1)], m, b=0)
    for i in edge or ():
        (X, z), (U, v) = P[i], P[(i+1) % len(P)]; d = Vector((U-X, v-z)).normalized(); n = Vector((d.y, -d.x)); c = Vector((sum(p[0] for p in P)/len(P), sum(p[1] for p in P)/len(P)))
        if n.dot(Vector((X, z))-c) < 0: n = -n
        loft([[(MAST-X_, y, z_) for X_, z_, y in ((p[0]+n.x*.012, p[1]+n.y*.012, y0-.006), (p[0]+n.x*.012, p[1]+n.y*.012, y1+.006), (p[0]-n.x*w, p[1]-n.y*w, y1+.006), (p[0]-n.x*w, p[1]-n.y*w, y0-.006))] for p in (Vector((X, z)), Vector((U, v)))], 'gold')
def lamps_(P, n, m='field'):
    """A lamp field: a blue plane [(X, y, z)] with n small lamps along it."""
    a, b, c, d = [Vector((MAST-p[0], p[1], p[2])) for p in P]; loft([[tuple(q), tuple(q+Vector((0, 0, -.05)))] for q in (a, b)] , m) if False else None
    k = (b-a).cross(d-a).normalized(); k = -k if k.z < 0 else k; raw_side(m, [([a, b, c, d], [k]*4)])
    for i in range(0 if FAR else n):
        t = (i+.6)/(n+.2)
        for q in (.34, .68)[:1 if n < 6 else 2]: p = a.lerp(b, t+(.04 if q > .5 else 0)).lerp(d.lerp(c, t+(.04 if q > .5 else 0)), q); ball(p.x, p.y, p.z, .021, 'glow', 8 if not FAR else 5)
def raw_side(m, F): raw('body', m, F, SIDE[0])
SIDE = [1]
for s in both():
    SIDE[0] = s
    # (the blade: a long black point that runs out from under the channel, a light lower plane, a gold edge that grows broad towards its end)
    V = dict(T=(1.16, .505, 1.06), A=(2.36, .485, 1.495), B=(2.57, .505, 1.465), C=(2.95, .52, 1.20), D=(1.50, .69, .90), F=(1.95, .60, 1.11), G=(2.80, .56, 1.20), H=(1.42, .530, 1.13), T2=(1.18, .455, 1.03), A2=(2.35, .430, 1.47), B2=(2.56, .445, 1.44), C2=(2.95, .47, 1.10), D2=(1.50, .50, .80), I=(2.95, .60, .95), I2=(2.95, .47, .80))
    plates(V, [('T H F D'.split(), 'lacquer'), ('H A F'.split(), 'sapphire'), ('A B G F'.split(), 'sapphire'), ('B C G'.split(), 'lacquer'), ('D F G I'.split(), 'carbon'), ('T T2 A2 A H'.split(), 'gold'), ('A A2 B2 B'.split(), 'gold'), ('B B2 C2 C'.split(), 'carbon')], s, deep=0)
    raw_side('carbon', [([Vector((MAST-V[k][0], V[k][1], V[k][2])) for k in q], [Vector((0, -1, 0))]*len(q)) for q in (('T2', 'A2', 'B2', 'C2', 'I2', 'D2'), ('T', 'T2', 'D2', 'D'))])
    # (the blue field between the shield's foot and the blade, six lamps in it)
    FP = [(1.80, .560, 1.165), (2.74, .636, 1.255), (2.97, .560, 1.30), (2.80, .500, 1.345), (2.30, .505, 1.32), (1.90, .530, 1.21)]
    raw_side('field', [([Vector((MAST-p[0], p[1], p[2])) for p in q], [Vector((.12, .62, .78)).normalized()]*len(q)) for q in ((FP[0], FP[1], FP[4], FP[5]), (FP[1], FP[2], FP[3], FP[4]))]); box(MAST-2.95, MAST-1.85, .50, .62, .85, 1.16, 'carbon', 0)
    if not FAR:
        for X, y, z in ((2.06, .565, 1.215), (2.22, .570, 1.245), (2.38, .570, 1.268), (2.55, .572, 1.285), (2.71, .600, 1.275), (2.78, .555, 1.312)):
            with at(MAST-X, y, z, ry=-14): loft([[(u*k, v*k+.0, d) for u, v in ((-.034, 0), (-.022, .013), (.022, .013), (.034, 0), (.022, -.013), (-.022, -.013))] for d, k in ((-.004, 1.25), (.012, .85))], 'glow')
    # the ledge under the chin, its bronze end plate, the shelf under the channel with its gold edge, the small bronze fin
    loft([[(MAST-X, y, z) for y, z in q] for X, q in ((.72, ((.80, .30), (.79, .44), (.765, .45), (.76, .30))), (1.38, ((.80, .45), (.765, .66), (.70, .67), (.68, .45))), (1.62, ((.80, .50), (.79, .80), (.655, .76), (.64, .50))), (2.16, ((.79, .60), (.765, .95), (.72, .955), (.68, .60))))], 'carbon', b=0)
    plates(dict(a=(1.36, .775, .672), b=(1.645, .808, .815), c=(1.655, .668, .775), d=(1.49, .642, .705)), [('a b c d'.split(), 'bronze')], s, deep=.05, wall='gold', up=.008)
    hose([(MAST-1.645, .668, .785), (MAST-2.16, .735, .965)], .012, 'gold', 5 if not FAR else 4, 1)
    plates(dict(a=(1.37, .655, .62), b=(1.56, .650, .66), c=(1.57, .530, .65), d=(1.47, .525, .635)), [('a b c d'.split(), 'bronze')], s, deep=.035, wall='gold')
    # behind the door: two housings of deep blue, each with its lamps, a gold-edged blade under the first; the bronze under the sill
    zA, zF = lambda X: 1.30+.22*(X-6.26), lambda X: 1.235+.075*(X-5.66)
    def panel_(o_, zf_, m, up, deep, wall=None): plates({i: (X, y, zf_(X)) for i, (X, y) in enumerate(o_)}, [(list(range(len(o_))), m)], s, deep=deep, wall=wall or m, up=up)
    def dots(L, zf_, up, k=1.0):
        for X, y, w in L if not FAR else ():
            with at(MAST-X, y, zf_(X)+up, ry=-10): loft([[(u*w*q, v*k*q, d) for u, v in ((-1, 0), (-.6, .017), (.6, .017), (1, 0), (.6, -.017), (-.6, -.017))] for d, q in ((-.004, 1), (.014, .72))], 'glow')
    panel_([(6.58, 1.225), (6.26, .81), (6.71, .585), (7.34, .600), (6.68, 1.205)], zA, 'lacquer', 0, .32)
    panel_([(6.385, .915), (6.98, .935), (7.215, .690), (6.61, .690), (6.45, .78)], zA, 'sapphire', .010, .03); panel_([(6.42, .895), (6.96, .912), (7.17, .712), (6.63, .712), (6.49, .79)], zA, 'field', .014, .02, 'dark'); dots([(6.59, .775, .036), (6.86, .775, .036), (7.07, .775, .030), (6.77, .860, .024), (6.98, .868, .022)], zA, .014)
    panel_([(6.52, 1.225), (5.98, 1.10), (5.66, .80), (5.66, .690), (6.26, .690), (6.26, .81)], zF, 'lacquer', 0, .26)
    panel_([(5.90, 1.015), (6.09, .925), (6.205, .80), (6.02, .715), (5.68, .720), (5.68, .80)], zF, 'sapphire', .010, .03); panel_([(5.90, .990), (6.07, .910), (6.175, .80), (6.01, .735), (5.70, .740), (5.70, .80)], zF, 'field', .014, .02, 'dark'); dots([(5.915, .940, .024), (5.835, .870, .032), (6.035, .872, .026), (5.785, .785, .032)], zF, .014)
    panel_([(5.92, .800), (6.10, .812), (6.13, .775), (5.95, .752)], zF, 'steel', .020, .02)
    slab([(5.64, 1.05), (5.70, 1.36), (6.30, 1.42), (6.62, 1.25), (6.62, 1.0)], .585, .625, 'carbon', (0, 1, 2)); box(MAST-6.6, MAST-5.7, .60, .74, .80, 1.12, 'carbon', 0)
    # the vents before the door, as drawn: a broad gold rim, a light plate, three deep openings between gold bars, a fin in each, a blue lamp in the first
    zf = lambda y: 1.362 - (y-.42)*.10 + .06
    def pan(o, m, up=0, deep=.14, wall=None): plates({i: (X, y, zf(y)) for i, (X, y) in enumerate(o)}, [(list(range(len(o))), m)], s, deep=deep, wall=wall or m, up=up)
    RIM, RIN = [(2.43, .790), (2.86, .545), (3.49, .405), (4.655, .462), (4.435, .742)], [(2.545, .772), (2.90, .572), (3.50, .442), (4.605, .495), (4.400, .728)]
    for i in range(4): pan([RIM[i], RIM[i+1], RIN[i+1], RIN[i]], 'gold', .012, .10)
    pan([(2.545, .772), (2.96, .772), (3.185, .513), (2.90, .572)], 'sapphire', 0, .12, 'carbon')
    for a, b in (((3.585, .738), (3.815, .455)), ((3.985, .735), (4.205, .474))): pan([(a[0]-.016, a[1]), (a[0]+.020, a[1]), (b[0]+.020, b[1]), (b[0]-.016, b[1])], 'gold', .012, .16)
    pan([(2.96, .772), (3.585, .742), (3.585, .722), (2.98, .750)], 'carbon', .004, .16); pan([(3.60, .742), (4.42, .742), (4.41, .722), (3.60, .722)], 'carbon', .004, .16)
    raw_side('dark', [([Vector((MAST-X, y, zf(y)-.15)) for X, y in ((2.86, .772), (4.44, .735), (4.64, .47), (3.49, .42), (2.88, .56))], [Vector((0, 0, 1))]*5)])
    if not FAR:
        for A in ([(3.10, .74), (3.17, .74), (3.50, .47), (3.42, .47)], [(3.72, .725), (3.78, .725), (3.98, .478), (3.90, .474)], [(4.10, .725), (4.16, .725), (4.38, .492), (4.30, .488)]): pan(A, 'lacquer', -.035, .10, 'carbon')
        with at(MAST-3.42, .645, zf(.645)-.135): ball(0, 0, 0, .026, 'glow', 8)
    loft([[(MAST-X, y, z) for y, z in ((.768, .95), (.768, 1.385), (.742, 1.385), (.742, .95))] for X in (2.62, 3.20)]+[[(MAST-X, y, z) for y, z in ((.742, .95), (.742, 1.385), (.722, 1.385), (.722, .95))] for X in (3.60, 4.50)], 'carbon', b=0)
    loft([[(MAST-X, y+dy, z) for dy, z in ((0, .95), (0, 1.41), (-.012, 1.41), (-.012, .95))] for X, y in ((2.87, .555), (3.50, .424), (4.62, .478))], 'carbon', b=0)
    # the hood over the last of them, up to the shield's gold edge
    plates(dict(a=(3.88, .768, 1.30), b=(4.14, .905, 1.32), c=(4.52, .955, 1.315), d=(4.36, .765, 1.32)), [('a b c d'.split(), 'dark')], s, deep=.16)
    plates(dict(a=(4.14, .905, 1.33), b=(4.555, .985, 1.33), c=(4.40, .760, 1.345), d=(4.355, .768, 1.345), e=(4.49, .948, 1.33), f=(4.16, .885, 1.33)), [('a b e f'.split(), 'gold'), ('b c d e'.split(), 'gold')], s, deep=.05, wall='gold', up=.008)
    # the last tread but one, under the door
    loft([[(MAST-X, y, z) for y, z in ((.725, 1.02), (.60, 1.02), (.60, 1.24), (.63, 1.29), (.705, 1.29), (.725, 1.27))] for X in (4.60, 5.64)], 'carbon', b=0)
    for y0, y1 in ((.592, .618), (.706, .728)): box(MAST-5.65, MAST-4.60, y0, y1, 1.262, 1.302, 'gold', .003)
    if not FAR: box(MAST-5.66, MAST-4.70, .722, .729, 1.13, 1.255, 'dark', .002)
    # the stub: a wedge over the wheels, its angles as in the big view: a gold V whose point lies in front, one arm high on the body, one down to its foot
    root = [(6.72, .645), (6.50, 1.20), (7.20, 1.50), (8.35, 1.58), (8.95, 1.05), (8.90, .645)]; half = [(7.05, .645), (6.86, 1.20), (7.33, 1.45), (7.64, 1.37), (8.86, .87), (8.90, .645)]; tip = [(7.54, .645), (7.42, .78), (7.58, .87), (7.66, .87), (8.82, .770), (8.92, .645)]
    zr, zh, zt = (1.02, 1.12, 1.02, .82, .80, .86), (1.46, 1.42, 1.42, 1.44, 1.44, 1.46), (1.86, 1.72, 1.70, 1.70, 1.74, 1.86)
    secs = [[Vector((MAST-X, y, z)) for (X, y), z in zip(P, Z)] for P, Z in ((root, zr), (half, zh), (tip, zt))]; mid_ = sum((v for q in secs for v in q), Vector())/18
    def out_(p, m='lacquer', ref=None):
        n = sum(((p[i]-p[0]).cross(p[i+1]-p[0]) for i in range(1, len(p)-1)), Vector()).normalized(); c = sum(p, Vector())/len(p); n = -n if n.dot((c-mid_) if ref is None else ref) < 0 else n; raw_side(m, [(p, [n]*len(p))])
    for A, B in zip(secs, secs[1:]):
        for i in range(5): out_([A[i], A[i+1], B[i+1], B[i]][:3]); out_([A[i], B[i+1], B[i]])
    out_(secs[2])
    # (its underside round the wheels' bay, and the bay: dark walls, ribs, a pipe)
    u, bx, bz = .645, (7.36, 8.36), (1.06, 1.55); dn = Vector((0, -1, 0)); vv = lambda X, z, y=u: Vector((MAST-X, y, z))
    out_([secs[0][0], secs[1][0], secs[2][0], vv(bx[0], bz[1]), vv(bx[0], bz[0])], ref=dn); out_([secs[0][5], secs[1][5], secs[2][5], vv(bx[1], bz[1]), vv(bx[1], bz[0])], ref=dn); out_([secs[2][0], secs[2][5], vv(bx[1], bz[1]), vv(bx[0], bz[1])], ref=dn); out_([secs[0][0], secs[0][5], vv(bx[1], bz[0]), vv(bx[0], bz[0])], ref=dn)
    hi = lambda X, z: 1.16 if z < 1.5 else (1.10 if X < 8 else .985)
    for (X0_, z0), (X1_, z1), r in (((bx[0], bz[0]), (bx[1], bz[0]), (0, 0, 1)), ((bx[0], bz[1]), (bx[1], bz[1]), (0, 0, -1)), ((bx[0], bz[0]), (bx[0], bz[1]), (-1, 0, 0)), ((bx[1], bz[0]), (bx[1], bz[1]), (1, 0, 0))): out_([vv(X0_, z0), vv(X1_, z1), vv(X1_, z1, hi(X1_, z1)), vv(X0_, z0, hi(X0_, z0))], 'dark', Vector(r))
    out_([vv(bx[0], bz[0], 1.16), vv(bx[1], bz[0], 1.16), vv(bx[1], bz[1], .985), vv(bx[0], bz[1], 1.10)], 'dark', dn)
    if not FAR:
        for X in (7.55, 8.22): box(MAST-X-.012, MAST-X+.012, .70, 1.0, bz[0], bz[0]+.05, 'steel', 0)
    # (its armour: the bright upper plane with the bent rear edge, the bevel before it down to the foot; the gold V; the tail's line, its small fin)
    W_ = dict(a=(6.95, 1.318, 1.49), b=(7.31, 1.560, 1.475), c=(7.66, 1.430, 1.475), d=(7.62, 1.205, 1.60), e=(7.50, 1.030, 1.695), f=(7.58, .925, 1.745), g=(7.60, .665, 1.862), h=(7.52, .665, 1.868), i=(6.80, 1.275, 1.50))
    plates(W_, [('a b c d e f'.split(), 'sapphire'), ('i a f g h'.split(), 'steelblue')], s, deep=.10, wall='carbon', up=.022)
    V_ = dict(a=(6.52, 1.250, 1.47), b=(7.60, 1.700, 1.27), c=(8.42, 1.905, 1.02), d=(8.52, 1.855, 1.035), e=(7.78, 1.640, 1.285), f=(6.78, 1.285, 1.515), g=(8.74, 1.880, .94), h=(8.55, 1.470, .98), i=(8.02, 1.470, 1.24), j=(7.36, 1.590, 1.44), k=(7.49, .650, 1.885), l=(7.39, .640, 1.870))
    plates(V_, [('a b e f'.split(), 'gold'), ('b c d e'.split(), 'gold'), ('a f k l'.split(), 'gold')], s, deep=.16, wall='gold', up=.010); plates(V_, [('f e i j'.split(), 'bronze'), ('e d g h i'.split(), 'bronze')], s, deep=.18, wall='bronze')
    T_ = dict(a=(7.64, 1.235, 1.60), b=(8.84, .800, 1.755), c=(8.86, .765, 1.765), d=(7.65, 1.195, 1.615)); plates(T_, [('a b c d'.split(), 'gold')], s, deep=.05, wall='gold', up=.008)
    loft([[(MAST-X, y, z) for X, y, z in q] for q in (((8.12, .800, 1.70), (8.86, .775, 1.76), (8.72, .640, 1.80), (8.38, .700, 1.76)), ((8.14, .815, 1.79), (8.88, .790, 1.86), (8.72, .640, 1.86), (8.38, .700, 1.83)))], 'sapphire', b=0)
    plates(dict(a=(7.50, .655, 1.885), b=(8.96, .640, 1.875), c=(8.98, .605, 1.875), d=(7.46, .610, 1.885)), [('a b c d'.split(), 'gold')], s, deep=.06, wall='gold')
    if not FAR:
        ball(MAST-8.62, .735, 1.87, .026, 'navgreen' if s > 0 else 'navred', 10)

raw('body', 'lacquer', [([Vector((MAST-.1, l[0](.1), k_*l[1](.1))) for k_, L in ((1, LINES), (-1, LINES[::-1])) for l in L], [Vector((1, 0, 0))]*(2*len(LINES)))])      # (the blunt tip)
# (the nose: gold plate before the glass, lamps under the chin, the landing light)
with at(MAST-1.12, crown(1.12)+.004, 0, rz=-35.5): box(-.17, .15, -.030, .003, -.115, .115, 'gold', .003); box(-.10, .08, -.01, .0045, -.065, .065, 'bronze', 0)
if not FAR:
    for s in both():
        SIDE[0] = s
        # (the eye in the slot: a gold barrel, a black round lens; the black sensor before the main lamp)
        q = lambda X, y, d=0: (MAST-X, y, on_skin(LINES, X, y)+d)
        def eye(X, y, r):      # (a round projector lamp: black ring, polished ring, a lens that stands out)
            x_, y_, z_ = q(X, y)
            with at(x_, y_, z_, ry=38, rx=-20): lathe([(r*.78, -.02), (r, -.02), (r, .016), (r*.86, .024), (r*.78, .012)], 'carbon', 'z', 0, 0, 0, 16, ring=True); lathe([(r*.78, .004), (r*.80, .014), (r*.66, .012)], 'rim', 'z', 0, 0, 0, 16, cap=False); lathe([(r*.68, .008), (r*.56, .022), (r*.30, .032), (0, .035)], 'headlamp', 'z', 0, 0, 0, 14, cap=False)
        cyl(q(1.312, 1.498, .0), q(1.385, 1.542, .0), .030, 'gold', .028, 14); cyl(q(1.392, 1.546, -.004), q(1.44, 1.575, -.006), .026, 'bronze', .020, 12); eye(1.265, 1.460, .036)
        eye(1.487, 1.368, .040)
        # (under the chin: the housing, its small tube lamps and pipes, a bronze boss, the blue lamps, the gold-edged lip)
        loft([[(MAST-X, y, z) for y, z in p] for X, p in ((.53, ((.79, .0), (.785, .08), (.71, .07), (.70, .0))), (.72, ((.78, .0), (.78, .22), (.63, .21), (.62, .0))), (1.10, ((.76, .0), (.77, .32), (.64, .31), (.63, .0))))], 'carbon', b=0)
        cyl((MAST-.485, .735, .06), (MAST-.60, .725, .10), .030, 'dark', None, 12); cyl((MAST-.476, .736, .057), (MAST-.487, .735, .061), .024, 'headlamp', None, 12); cyl((MAST-.55, .762, .10), (MAST-.70, .752, .22), .015, 'steel', None, 8); cyl((MAST-.62, .70, .12), (MAST-.76, .675, .225), .013, 'rim', None, 8); hose([(MAST-.66, .735, .19), (MAST-.76, .705, .24), (MAST-.90, .725, .28), (MAST-1.06, .70, .315)], .010, 'dark', 5, 3)
        with at(MAST-.70, .700, .225, ry=36): cyl((0, 0, -.02), (0, 0, .022), .034, 'bronze', .028, 12); cyl((0, 0, .02), (0, 0, .026), .018, 'gold', None, 10)
        raw_side('field', [([Vector((MAST-p[0], p[1], p[2])) for p in ((.75, .772, .240), (1.09, .762, .328), (1.09, .645, .326), (.76, .635, .235))], [Vector((.18, 0, 1)).normalized()]*4)])
        for X, y, z, k in ((.93, .742, .290, 1.2), (.865, .682, .272, 1.0), (.82, .655, .258, .8)):
            with at(MAST-X, y, z, ry=-12): loft([[(u*k*w, v*k*w, d) for u, v in ((-.036, 0), (-.024, .014), (.024, .014), (.036, 0), (.024, -.014), (-.024, -.014))] for d, w in ((-.004, 1), (.016, .72))], 'glow')
        loft([[(MAST-X, y, z) for X, y, z in ((.54, .660+dy, 0), (.55, .660+dy, .04), (.86, .588+dy, .315), (1.18, .632+dy, .375), (1.18, .632+dy, 0))] for dy in (0, -.022)], 'carbon', b=0)
        plates(dict(a=(.538, .670, .035), b=(.855, .596, .330), c=(1.19, .640, .390), a1=(.538, .634, .035), b1=(.855, .560, .330), c1=(1.19, .606, .390)), [('a b b1 a1'.split(), 'gold'), ('b c c1 b1'.split(), 'gold')], s, deep=.03, wall='gold')
    cyl((MAST-6.6, .60, 0), (MAST-6.6, .55, 0), .05, 'navred', .035)      # (the beacon below)
    # letters on the boom, gold, as on the drawing (its scribble says nothing)
    for s in (1, -1):
        X, y = 10.75, 2.10; z = on_skin(LINES, X, y); up = math.degrees(math.atan2(on_skin(LINES, X, y+.1)-on_skin(LINES, X, y-.1), .2)); yaw = math.degrees(math.atan2(on_skin(LINES, X-.4, y)-on_skin(LINES, X+.4, y), .8))
        with at(MAST-X, y, s*(z+.022), ry=(-yaw if s > 0 else 180+yaw), rx=up): text('KELO 1', .19, 'gold')

# --- the wheels: legs that swing up into the body and the stubs, each with the lid that closes its bay ---
def twin(r, w, gap, m='tyre'):
    """Two wheels: a tyre with three grooves, a polished rim, a dark dish with five bolts, the hub's cap."""
    n = 16 if not FAR else 8
    for s in (1, -1):
        z = s*gap/2
        if FAR: H = [(r*.60, -w/2+.014), (r*.80, -w/2), (r*.93, -w*.44), (r, -w*.26)]; H += [(a, -b) for a, b in H[::-1]]
        else:      # (from the face one sees: bead, a side wall that bulges with a ridge on it, the shoulder, three grooves; the other face plain)
            H = [(r*.60, w/2-.016), (r*.66, w/2-.003), (r*.80, w/2+.002), (r*.815, w/2+.005), (r*.835, w/2-.001), (r*.94, w*.43), (r, w*.29)]
            for g in (.19, 0, -.19): H += [(r, w*(g+.035)), (r*.972, w*(g+.022)), (r*.972, w*(g-.022)), (r, w*(g-.035))]
            H += [(r, -w*.29), (r*.93, -w*.45), (r*.60, -w/2+.014)]; H = [(a, b*s) for a, b in H]; H = H[::-1] if s > 0 else H
        lathe(H, m, 'z', 0, 0, z, n, cap=False)
        if not FAR: lathe([(r*.61, -s*(w/2-.016)), (0, -s*(w/2-.03))], 'dark', 'z', 0, 0, z, 12, cap=False)      # (the sides that face each other: a plain dark disc)
        for k in (s,):
            lathe([(r*.61, k*(w/2-.014)), (r*.585, k*(w/2+.002)), (r*.52, k*(w/2-.004)), (r*.50, k*w*.26)], 'chrome', 'z', 0, 0, z, n, cap=False); lathe([(r*.51, k*w*.27), (r*.24, k*w*.20), (r*.22, k*w*.42), (r*.10, k*w*.46), (0, k*w*.46)], 'rim', 'z', 0, 0, z, n-6 if not FAR else 6, cap=False)
        if not FAR:
            for i in range(5): a = math.pi*i/2.5; cyl((math.cos(a)*r*.37, math.sin(a)*r*.37, z+s*w*.10), (math.cos(a)*r*.37, math.sin(a)*r*.37, z+s*w*.30), r*.055, 'chrome', None, 5)
NG, MG = (MAST-1.52, .84), (MAST-7.85, 1.08); NW, MW = (MAST-1.52, .20), (MAST-7.85, .175); MZ = 1.32
def scissor(x0, y0, x1, y1, r):
    """The two links that keep the wheels straight, their pins."""
    k = (max(x0, x1)+.0 if False else x0-.115, (y0+y1)/2)
    for a, b in (((x0, y0), k), (k, (x1, y1))):
        for z in (-.028, .028): cyl((*a, z), (*b, z*.6), .011, 'steel', None, 8)
    for p in ((x0, y0), k, (x1, y1)): cyl((*p, -.045), (*p, .045), .013, 'rim', None, 8)
def light(x, y, z, r, tilt=0):
    """A landing light: its bell, a polished ring, a thick lens; it looks forward and a little down."""
    with at(x, y, z, rz=-8): lathe([(0, -.055), (r*.55, -.05), (r*.95, -.01), (r, .02), (r, .035)], 'carbon', 'x', 0, 0, 0, 14); lathe([(r*.98, .02), (r*1.10, .025), (r*1.10, .045), (r*.92, .048)], 'rim', 'x', 0, 0, 0, 16, cap=False); lathe([(r*.94, .034), (r*.7, .046), (0, .052)], 'landing', 'x', 0, 0, 0, 14, cap=False)
with on(empty('gear_nose', (NG[0], NG[1], 0))):      # (it folds back into its bay behind it, two lids over it)
    e = (NW[0]-NG[0], NW[1]-NG[1])
    cyl((0, .03, 0), (0, -.36, 0), .055, 'alloy', None, 16); cyl((0, -.36, 0), (0, -.40, 0), .064, 'gold', None, 16); cyl((0, -.40, 0), (0, e[1]+.02, 0), .038, 'chrome', None, 14); cyl((0, e[1], -.15), (0, e[1], .15), .028, 'steel'); cyl((0, 0, -.165), (0, 0, .165), .036, 'steel')
    if not FAR:
        cyl((0, -.10, 0), (0, -.125, 0), .062, 'steel', None, 16); cyl((0, -.27, 0), (0, -.295, 0), .062, 'rim', None, 16); cyl((0, e[1]+.06, 0), (0, e[1]-.02, 0), .050, 'dark', None, 14)
        scissor(-.055, -.38, -.045, e[1]+.03, .012)
        # (the drag brace behind the leg: two plates with holes, as drawn, and its jack)
        for z in (-.036, .036): loft([[(x, y, z+d) for x, y in ((-.05, -.12), (-.05, -.30), (-.13, -.235), (-.30, -.165), (-.30, -.13))] for d in (-.005, .005)], 'steel', b=.002)
        for x, y, r in ((-.10, -.185, .034), (-.19, -.165, .024)): lathe([(r*.7, -.046), (r, -.046), (r, .046), (r*.7, .046)], 'dark', 'z', x, y, 0, 12, ring=True)
        cyl((-.27, -.148, 0), (-.05, -.03, 0), .017, 'rim', None, 10)
        hose([(.052, -.03, .03), (.066, -.20, .035), (.06, -.38, .045), (.05, e[1]+.05, .07)], .007, 'dark', 5, 3); hose([(.052, -.03, -.03), (.062, -.22, -.03), (.055, -.40, -.05), (.05, e[1]+.05, -.07)], .006, 'gold', 5, 3)
        box(.035, .062, -.350, -.305, -.135, .135, 'carbon', .006)
        for z in (-.105, .105): light(.085, -.328, z, .046)
        loft([[(x, y, z*k) for y, z in ((.0, -.10), (.0, .10), (-.17, .08), (-.17, -.08))] for x, k in ((.090, 1), (.102, 1))], 'carbon', b=.002) if False else None
with on(empty('wheel_nose', (0, NW[1]-NG[1], 0), bpy.data.objects['gear_nose'])): twin(.20, .12, .205)
# its bay: walls, ribs, pipes; the two lids are parts
X0_, X1_, hz = BAY; yk = lambda X: keel(X)
for q, r in (([(X0_, .66, -hz), (X0_, .66, hz), (X0_, 1.06, hz), (X0_, 1.06, -hz)], (-1, 0, 0)), ([(X1_, .60, -hz), (X1_, .60, hz), (X1_, 1.06, hz), (X1_, 1.06, -hz)], (1, 0, 0)), ([(X0_, .66, hz), (X1_, .61, hz), (X1_, 1.06, hz), (X0_, 1.06, hz)], (0, 0, -1)), ([(X0_, .66, -hz), (X1_, .61, -hz), (X1_, 1.06, -hz), (X0_, 1.06, -hz)], (0, 0, 1)), ([(X0_, 1.06, -hz), (X1_, 1.06, -hz), (X1_, 1.06, hz), (X0_, 1.06, hz)], (0, -1, 0))):
    raw('body', 'panel', [([Vector((MAST-p[0], p[1], p[2])) for p in q], [Vector(r)]*4)])
if not FAR:
    for s in both():
        for X in (1.62, 1.86, 2.10): box(MAST-X-.010, MAST-X+.010, .68, 1.05, hz-.022, hz, 'steel', 0)
        box(MAST-X1_, MAST-X0_, .86, .885, hz-.020, hz, 'steel', 0); hose([(MAST-1.44, .97, hz-.035), (MAST-1.8, .99, hz-.03), (MAST-2.33, .95, hz-.035)], .009, 'gold' if s > 0 else 'dark', 5, 3)
        with at(MAST-1.52, .84, hz-.035): cyl((0, 0, 0), (0, 0, .04), .05, 'rim', None, 12)
    ball(MAST-1.90, 1.045, 0, .022, 'headlamp', 8)      # (the bay's own small lamp)
for n, s in (('left', -1), ('right', 1)):
    if FAR: break
    with on(empty('lid_nose_'+n, (MAST-(X0_+X1_)/2, yk(1.9)+.004, s*hz))):      # (hinged along the bay's edge)
        L = (X1_-X0_)/2; loft([[(x, yk(MAST-(MAST-(X0_+X1_)/2+x))-yk(1.9)+d, -s*z) for z in (0, hz-.004)] + [(x, yk(MAST-(MAST-(X0_+X1_)/2+x))-yk(1.9)+d+.012, -s*z) for z in (hz-.004, 0)] for x in (-L+.004, L-.004) for d in (-.006,)], 'carbon', b=0)
        for x in (-.34, 0, .34): box(x-.012, x+.012, .004, .022, *sorted((-s*.02, -s*(hz-.03))), 'steel', 0); cyl((x-.03, 0, 0), (x+.03, 0, 0), .011, 'steel', None, 8)
# the main legs: the bogie rides straight up into the stub on its sliding tube, lids over it
for n, s in (('left', -1), ('right', 1)):
    g = empty('gear_'+n, (MG[0], MG[1], s*MZ)); e = MW[1]-MG[1]
    with on(g):
        cyl((0, .04, 0), (0, -.58, 0), .062, 'alloy', None, 18 if not FAR else 8); cyl((0, -.58, 0), (0, -.62, 0), .072, 'gold', None, 18 if not FAR else 8)
        if not FAR:
            cyl((-.30, -.10, 0), (-.04, -.52, 0), .022, 'steel', None, 10); cyl((-.275, -.14, 0), (-.17, -.31, 0), .031, 'rim', None, 10); cyl((-.31, -.10, -.08), (-.31, -.10, .08), .026, 'steel', None, 10); cyl((-.12, .02, 0), (.12, .02, 0), .05, 'steel', None, 10)
            light(.105, -.545, 0, .042)
    with on(empty('wheel_'+n, (0, e, 0), g)):
        cyl((0, .02, 0), (0, .31, 0), .042, 'chrome', None, 16 if not FAR else 8); box(-.26, .26, -.035, .045, -.035, .035, 'alloy', .012 if not FAR else 0)
        if not FAR: cyl((0, .0, 0), (0, .085, 0), .056, 'dark', None, 14); scissor(-.045, .285, -.045, .075, .012); [hose([(k*.20, .035, .05), (k*.13, .085, .055), (k*.045, .10, .05), (k*.03, .27, .045)], .007, 'rubber', 5, 3) for k in (1, -1)]; [cyl((k*.205, .02, -.05), (k*.205, .02, .05), .044, 'rim', None, 12) for k in (1, -1)]
        for x in (-.205, .205):
            cyl((x, 0, -.16), (x, 0, .16), .026, 'steel')
            with at(x, 0, 0): twin(.175, .12, .225)
    if FAR: continue
    for m, zz, k in (('in', 1.06, 1), ('out', 1.55, -1)):
        with on(empty('lid_%s_%s' % (n, m), (MAST-7.86, .640, s*zz))): box(-.495, .495, -.006, .006, *sorted((0, s*k*.242)), 'lacquer', 0); box(-.45, .45, .006, .020, *sorted((s*k*.10, s*k*.13)), 'steel', 0)

if FAR: PIVOT.clear(); done('far')
else:
    # what throws the belly's and the sills' shadow in place of a thousand small parts: plain, never seen itself (js/laheli.js `shade`)
    empty('shade'); shade = Skin(LINES[:4], [.1, .5, 1, 1.7, 2.6, 3.6, 5, 6.8, 7.8, 8.8, 10.2, 13.6], 1); shade.F = [[p, {'m': 'shade', 'part': 'shade', 'k': t['k']}] for p, t in shade.F if t['k'] < 2 or max(v[0] for v in p) < 2.7]
    shade.build(1); shade.build(-1)
    # (and a plain shell just under the paint round cabin and crew, open where the door is: the paint's own shadow is thrown by its far side only, and the sun would stand on the chairs through the roof)
    for sd in (1, -1):
        room = Skin([l[:3] for l in LINES], [1.7, 2.6, 3.6, 4.2, 5, 6.1, 7, 7.9], 1)
        if sd < 0: room.cut(DOOR, m=None, g='hole', deep=0)
        room.F = [[p, {'m': 'shade', 'part': 'shade', 'k': 9}] for p, t in room.F if t.get('g') != 'hole']; room.build(sd, lambda *a: -.022)
    with on(bpy.data.objects['shade']):
        for s in both():
            loft([[(MAST-X, y, z) for X, z in ((1.13, 1.07), (2.36, 1.53), (2.60, 1.49), (2.99, 1.20), (2.95, .80), (1.50, .80))] for y in (.445, .52)], 'shade', b=0); box(MAST-4.62, MAST-2.70, .46, .76, .90, 1.41, 'shade', 0); box(MAST-6.60, MAST-4.60, .59, .73, .90, 1.305, 'shade', 0)
            # (the stub's foot with its gold edge, round the wheels' bay; the engine's lip)
            loft([[(MAST-X, y, z) for X, z in ((7.42, 1.60), (7.46, 1.885), (8.98, 1.875), (8.90, 1.60))] for y in (.61, .65)], 'shade', b=0)
            box(MAST-8.45, MAST-7.28, .93, .96, 1.0, 1.62, 'shade', 0)
            with at(MAST, 3.30, .765): lathe([(.297, -6.60), (.295, -6.44), (.275, -6.394), (.256, -6.43), (.240, -6.60)], 'shade', 'x', 0, 0, 0, 14, cap=False)
    for x in (-.40, .40): box(MAST-5.18+x-.024, MAST-5.18+x+.024, .476, .63, -1.13, -1.03, 'steel', .004)      # (the guides its rails run in)
    # the two lower treads: a tray under the fixed step that slides out, and a tread on two arms that swings down from it (rest: both in)
    with on(empty('step', (MAST-5.18, .48, -1.10))):
        box(-.44, .44, -.028, -.004, -.17, .10, 'carbon', .006); box(-.42, .42, -.005, 0, -.15, .06, 'dark', .001); box(-.44, .44, -.030, .002, -.182, -.168, 'gold', .003)
        for x in (-.40, .40): box(x-.015, x+.015, .004, .030, -.10, .52, 'steel', .003); cyl((x-.03, -.016, -.15), (x+.03, -.016, -.15), .012, 'steel')
    with on(empty('step_arm', (0, -.016, -.15), bpy.data.objects['step'])):      # (its arms lie straight in under the tray)
        for x in (-.41, .41): box(x-.008, x+.008, -.045, -.017, -.01, .325, 'steel', .004)
    with on(empty('step_low', (0, -.05, .165), bpy.data.objects['step'])):       # (its middle on the arms' ends)
        box(-.40, .40, -.024, -.002, -.13, .13, 'carbon', .006); box(-.38, .38, -.003, .001, -.11, .11, 'dark', .001); box(-.40, .40, -.026, .003, -.142, -.128, 'gold', .003)
    # on the pad: four straps from its lugs to rings in the deck, their ratchets on them; the rings stay when it flies
    FLOODS = [(x, z) for x in (5.3, -5.3) for z in (4.7, -4.7)]; RINGS = ((2.7, 2.8), (2.7, -2.8), (-3.3, 3.0), (-3.3, -3.0)); LUGS = ((2.45, .41, 1.10), (2.45, .41, -1.10), (-2.55, .635, 1.66), (-2.55, .635, -1.66))
    for (X, y, z) in LUGS: cyl((X, y+.03, z), (X, y-.03, z), .022, 'steel'); lathe([(.030, -.008), (.046, -.008), (.046, .008), (.030, .008)], 'steel', 'z', X, y-.055, z, 9, ring=True)
    with on(empty('rings')):
        for x, z in RINGS: lathe([(0, .012), (.085, .010), (.10, 0)], 'steel', 'y', x, 0, z, 18, cap=False); box(x-.085, x+.085, .008, .115, z-.06, z+.06, 'steel', .02, 2); cyl((x, .075, z-.075), (x, .075, z+.075), .032, 'dark')
        for x, z in FLOODS:      # (the pad's floodlights: low boxes near its edge, their glass turned to the machine; js/laheli.js reckons what they light)
            with at(x, 0, z, ry=math.degrees(math.atan2(z, -x))): box(-.10, .06, 0, .03, -.15, .15, 'steel', .004); loft([[(a, b, w) for a, b in ((-.08, .03), (.05, .03), (.02, .15), (-.08, .15))] for w in (-.14, .14)], 'dark', b=.006); loft([[(a+.004, b, w) for a, b in ((.044, .045), (.048, .047), (.022, .137), (.018, .135))] for w in (-.12, .12)], 'flood', b=0)
    for i, ((x, z), (X, y, Z)) in enumerate(zip(RINGS, LUGS)):      # (each strap runs from its winch in the deck; it lets go above and is wound in by itself)
        A, B = Vector((x, .075, z)), Vector((X, y-.09, Z)); d = B-A
        with on(empty('tie_%d' % (i+1), tuple(A), ry=math.atan2(-d.z, d.x), rz=math.atan2(d.y, math.hypot(d.x, d.z)))):
            box(.05, d.length-.05, -.002, .002, -.024, .024, 'strap', 0); box(d.length-.09, d.length-.03, -.006, .006, -.028, .028, 'steel', .003); cyl((d.length-.02, 0, -.03), (d.length-.02, 0, .03), .011, 'steel')
    done('outside')
