# The penthouse's helicopter, outside: Jeremiah's drawing A-402 ("Aero-X190 Apex"). CC0, own work.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/la-helicopter/outside.py
# Written on the sheet: rotor 15.3 m, length 15.9 m, five blades, twin nose wheels. The rest is measured off its side view (73.5 px a metre) and its big view.
# Parts: body, door (gull-wing, left), step (slides out under it), rotor > blade_1..5, fan, gear_nose, gear_left, gear_right (swing up), ties (straps on the pad),
#        clearglass is the material `smoked`. FAR=1: the far model (no inside, few faces).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helikit import *
from lines import *
FAR = bool(os.environ.get('FAR'))
body = begin()
EVERY = [0, .06, .14, .25, .4, .6, .8, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.3, 3.6, 4, 4.4, 4.8, 5.2, 5.6, 6, 6.4, 6.8, 7.2, 7.6, 8, 8.4, 8.8, 9.3, 9.8, 10.4, 11, 11.8, 12.6, 13.6]
skin = Skin(LINES, EVERY[::2]+EVERY[-1:] if FAR else EVERY, 1 if FAR else 3)
# --- windows (the drawing's outlines): glass 15 mm in, thick gold frames round it ---
WIND = [(.93, 1.66), (1.20, 1.665), (1.86, 1.86), (2.46, 2.60), (2.80, 2.86), (2.78, 3.1), (.93, 3.1)]
GOLD = dict(m='gold', up=.012, g='gold')
def windows(k, side):
    # the pod: the armour in front of the door, an air intake's mouth at its front (shape() below lifts it)
    k.cut(POD, m='lacquer', g='pod', wall='dark')
    k.band([(2.60, .82), (3.05, 1.18), (3.55, 1.52), (4.05, 1.78), (4.45, 1.915)], [.05, .075, .08, .075, .065], **{**GOLD, 'g': 'pod'}, where=lambda P, t: t.get('g') == 'pod')
    k.frame(COCK, .11, **GOLD); k.frame(SECOND, .13, **GOLD)
    k.band([(1.22, 1.62), (1.90, 1.80), (2.52, 2.56), (2.90, 2.74), (3.22, 2.70)], [.05, .10, .13, .12, .08], **GOLD)
    k.cut(WIND, m='smoked', up=-.012, g='glass', wall='carbon', where=lambda P, t: sum(v[1] for v in P)/len(P) > 1.60)
    k.cut([(.5, -.055), (3.0, -.055), (3.0, .055), (.5, .055)], top=True, m='lacquer', up=0, g=None, where=lambda P, t: t['k'] == 6 and t['m'] == 'smoked')
    k.cut(COCK, m='smoked', up=-.012, g='glass', wall='gold'); k.cut(SECOND, m='smoked', up=-.012, g='glass', wall='gold'); k.cut(REARW, m='smoked', up=-.012, g='glass', wall='carbon')
POD = [(2.62, .80), (2.50, 1.22), (3.05, 1.72), (3.42, 1.94), (4.40, 2.06), (4.43, 1.40), (4.60, .98), (4.40, .80)]
def shape(X, y, z, t):
    if t.get('g') != 'pod': return 0
    a = max(0, 1 - max(0, X - 2.5)/1.95); return .02 + .17*a**1.1 * (1 - .75*min(1, max(0, (y - 1.05)/.95)))
# the gold line from under the nose up past the door to the tail, as on the side view, and the one below it that runs down the pod to the sill
SWEEP = [(1.75, 1.02), (2.3, 1.28), (3.0, 1.58), (3.8, 1.80), (4.42, 1.92)]
def stripes(k):
    k.band([(X, curve((6.1, 2.02), (7, 2.10), (8, 2.26), (9.2, 2.40), (10.5, 2.50), (12.9, 2.58))(X)) for X in (6.12, 6.6, 7.1, 7.7, 8.3, 9, 10, 11, 12, 12.9)], [.06, .06, .065, .07, .08, .09, .08, .06, .05, .03], **GOLD)
    # the nose: a thin gold line on its sharp edge, dark under it
    k.cut([(-.1, .3), (2.2, .3), (2.2, .97), (1.5, .92), (.9, 1.02), (-.1, 1.115)], m='carbon', g='chin')
    k.band([(-.05, 1.13), (.3, 1.135), (.7, 1.14), (1.2, 1.155), (1.72, 1.20)], .028, **GOLD)
    k.cut([(1.62, .93), (2.04, .90), (1.96, 1.20), (1.70, 1.20)], **{**GOLD, 'm': 'bronze'})
    k.band([(7.0, 1.44), (7.6, 1.72), (8.3, 1.92), (8.9, 2.04)], [.05, .06, .05, .02], **GOLD)
    
def lamps(k):
    H = [(1.06, 1.265), (1.20, 1.395), (2.02, 1.655), (2.10, 1.60), (1.62, 1.375)]
    k.frame(H, .045, **GOLD); k.cut(grow(H, -.02), m='dark', up=-.02, g='lampbed', wall='dark')
    for i in range(6 if not FAR else 1): X = 1.28+i*.125; k.cut([(X, 1.2), (X+(.085 if not FAR else .7), 1.2), (X+(.145 if not FAR else .7), 1.75), (X+.06, 1.75)], m='headlamp', up=-.008, g='lamp', where=lambda P, t: t.get('g') == 'lampbed')
    k.frame([(.66, 1.335), (.88, 1.45), (.90, 1.50), (.70, 1.405)], .018, **GOLD); k.cut([(.66, 1.335), (.88, 1.45), (.90, 1.50), (.70, 1.405)], m='headlamp', up=-.012, g='lamp', wall='dark')
stripes(skin); lamps(skin)
left = Skin.__new__(Skin); left.L = skin.L; left.F = [[list(p), dict(t)] for p, t in skin.F]
for k, side in ((skin, 1), (left, -1)):
    windows(k, side)
    p = 'door' if side < 0 and not FAR else None
    k.frame(grow(DOOR, .004), .012, m='dark', up=-.02, g='gap', wall='dark')
    k.cut(DOOR, part=p, g='door', **({'m': 'lacquer', 'up': 0}))
    k.band([(4.40, 1.90), (4.9, 1.965), (5.5, 1.99), (6.14, 2.02)], .062, part=p, **{**GOLD, 'g': 'doorgold'}, where=lambda P, t: t.get('g') == 'door')
    k.frame(DOORW, .09, part=p, **{**GOLD, 'g': 'doorgold'}); k.cut(DOORW, part=p, m='smoked', up=-.012, g='doorglass', wall='gold')
    if side < 0 and not FAR:      # (the way in: the strip between door and frame is the seal)
        pass
HINGE = (MAST - 5.3, 2.975, -.69)
if not FAR:
    door = empty('door', HINGE); PIVOT['door'] = HINGE
    # the door's own thickness: a leather lining 70 mm inside its skin, its edge, the window's reveal
    from helikit import _stitch
    T = .07; into = lambda v, d: Vector((MAST-v[0], v[1], v[2])) - Vector((-v[3], v[4], v[5]))*d
    raw('door', 'navyleather', [([into(v, T) for v in p], [-Vector((-v[3], v[4], v[5])) for v in p]) for p, t in left.F if t.get('part') == 'door' and t.get('g') != 'doorglass'], -1)
    def edge(o, y_in, d0, d1):
        P = denser(o); A, B = [], []
        for X, y in P: z = on_skin(LINES, X, y); A.append(Vector((MAST-X, y, z-d0))); B.append(Vector((MAST-X, y, z-d1)))
        return A, B
    A, B = edge(grow(DOOR, -.004), 0, .0, T+.01); strip('door', A, B, 'carbon', -1); A, B = edge(DOORW, 0, .0, T+.005); strip('door', A, B, 'gold', -1, inward=True)
    A, B = edge(grow(DOOR, .010), 0, .02, .115); strip('body', A, B, 'gold', -1, inward=True)      # (the frame he steps through)
    with on(door):
        for x in (-.45, .45): cyl((x-.10, .0, .03), (x+.10, .0, .03), .022, 'gold'); box(x-.05, x+.05, -.10, .0, -.10, .02, 'carbon', .01)
        rail([(.30, -1.62, -.55), (.30, -1.62, -.47), (-.10, -1.62, -.47), (-.10, -1.62, -.55)], .014, 'gold')      # (the handle inside)
    for x in (.25, 1.15): box(x-.05, x+.05, 2.86, 2.955, -.70, -.56, 'carbon', .01)
GL = 'farglass' if FAR else 'smoked'
for k in (skin, left):
    for q in k.F:
        if q[1].get('m') == 'smoked': q[1]['m'] = GL
skin.build(1, shape); left.build(-1, shape)

# --- the engines' cowling and the rotor's fairing on the roof ---
top = curve((3.35, 2.92), (3.9, 3.22), (4.6, 3.46), (5.3, 3.56), (6.6, 3.56), (7.8, 3.52), (8.8, 3.36), (9.6, 3.10), (10.3, 2.86))
cw = [(lambda X: crown(X)-.18, curve((3.35, .30), (4.2, .74), (5.4, .86), (7, .84), (8.6, .62), (9.6, .36), (10.3, .12)), .03),
      (lambda X: crown(X)+(top(X)-crown(X))*.45, curve((3.35, .20), (4.2, .66), (5.4, .82), (7, .82), (8.6, .60), (9.6, .32), (10.3, .08)), .04),
      (lambda X: crown(X)+(top(X)-crown(X))*.92-.01, curve((3.35, .08), (4.2, .34), (5.4, .46), (7, .48), (8.6, .34), (9.6, .14), (10.3, .03)), .03), (top, zero, 0)]
C1 = Skin(cw, [3.35, 3.5, 3.7, 3.95, 4.25, 4.6, 5, 5.4, 5.8, 6.2, 6.6, 7, 7.4, 7.8, 8.2, 8.6, 9, 9.3, 9.6, 9.95, 10.3][::2 if FAR else 1], 1 if FAR else 3)
C1.cut([(4.35, 3.10), (4.95, 3.12), (5.10, 3.42), (4.62, 3.36)], m='dark', up=-.06, g='in', wall='carbon'); C1.frame([(4.35, 3.10), (4.95, 3.12), (5.10, 3.42), (4.62, 3.36)], .035, **GOLD)
C1.band([(5.35, 3.12), (6.2, 3.20), (7.1, 3.22), (7.9, 3.16), (8.6, 3.12)], [.05, .07, .08, .07, .03], **GOLD)
C1.cut([(6.75, 3.28), (6.95, 3.28), (6.95, 3.50), (6.75, 3.50)], m='dark', up=-.03, g='vent', wall='carbon')
C1.build(1); C1.build(-1)
ptop = lambda X: 3.97 - .02*(X-5.2)
pw = [(lambda X: 3.30, curve((4.45, .02), (4.9, .30), (5.6, .50), (6.6, .52), (7.6, .30), (8.2, .02)), .02), (curve((4.45, 3.42), (4.9, 3.60), (5.25, 3.80), (7.4, 3.78), (8.2, 3.40)), curve((4.45, .015), (4.9, .24), (5.4, .38), (6.6, .40), (7.5, .22), (8.2, .015)), .03),
      (curve((4.45, 3.44), (4.9, 3.66), (5.25, 3.93), (7.5, 3.90), (8.2, 3.42)), curve((4.45, .01), (4.9, .22), (5.25, .40), (6.4, .46), (7.5, .26), (8.2, .01)), .0), (curve((4.45, 3.445), (4.9, 3.67), (5.25, 3.97), (7.5, 3.93), (8.2, 3.425)), zero, 0)]
C2 = Skin(pw, [4.45, 4.65, 4.9, 5.05, 5.15, 5.25, 5.6, 6, 6.4, 6.8, 7.2, 7.5, 7.7, 7.95, 8.2], 1 if FAR else 2); C2.band([(4.7, 3.44), (5.3, 3.60), (6.1, 3.68), (7.0, 3.66), (7.7, 3.52)], [.03, .06, .08, .07, .03], **GOLD); C2.build(1); C2.build(-1)
SEG = 14 if FAR else 28
for _ in both():      # the two exhausts, their round ends turned out and back
    a, b = Vector((MAST-8.25, 3.12, .44)), Vector((MAST-9.05, 3.20, .62)); d = (b-a).normalized()
    cyl(a, b, .20, 'lacquer', .185, SEG); cyl(b-d*.02, b+d*.05, .20, 'gold', .20, SEG); cyl(b+d*.0502, b+d*.051, .165, 'dark', None, SEG)
    if not FAR: cyl(b+d*.03, b+d*.07, .168, 'steel', .160, SEG, cap=False); cyl(b+d*.052, b+d*.064, .07, 'steel', .02, 16)

# --- the rotor: mast, open gold-bronze hub under a dark cap, five blades (each hinged at its root: blade_1 to 5) ---
RY, RR = 4.42, 7.65
cyl((0, 3.85, 0), (0, 4.24, 0), .10, 'steel'); lathe([(.34, 0), (.34, .05), (.26, .09)], 'bronze', 'y', 0, 3.94, 0, SEG)
rotor = empty('rotor', (0, RY, 0)); AF = [(.0, .055), (.10, .030), (.30, 0), (.62, -.018), (1, 0), (.62, .016), (.30, .062), (.10, .070)]      # (share of the chord, height in chords .4)
with on(rotor):
    cyl((0, -.20, 0), (0, .12, 0), .115, 'bronze'); lathe([(.36, -.06), (.40, -.03), (.40, .03), (.36, .06)], 'bronze', 'y', 0, 0, 0, SEG)
    lathe([(.0, .335), (.14, .325), (.27, .29), (.37, .235), (.43, .17), (.44, .145), (.41, .13), (.0, .13)], 'lacquer', 'y', 0, 0, 0, SEG); lathe([(.442, .143), (.452, .152), (.442, .165)], 'gold', 'y', 0, 0, 0, SEG, cap=False)
    if FAR:
        for i in range(5): a = math.radians(72*i); cyl((.3*math.cos(a), 0, -.3*math.sin(a)), (1.46*math.cos(a), 0, -1.46*math.sin(a)), .06, 'bronze', .05, 6)
    else:
        lathe([(.20, -.36), (.27, -.35), (.27, -.30), (.20, -.29)], 'bronze', 'y', 0, 0, 0, SEG); lathe([(.21, -.28), (.25, -.27), (.25, -.23), (.21, -.22)], 'steel', 'y', 0, 0, 0, SEG)      # the swashplate
        for i in range(5):
            with at(ry=i*72):
                cyl((.24, -.26, .12), (.62, -.02, .16), .014, 'steel'); ball(.24, -.26, .12, .022, 'bronze', 8); ball(.62, -.02, .16, .022, 'bronze', 8)      # pitch link
                cyl((.12, .05, 0), (.30, .14, 0), .03, 'bronze'); box(.30, .52, -.075, -.05, -.10, .10, 'bronze', .01); box(.30, .52, .05, .075, -.10, .10, 'bronze', .01); cyl((.45, -.10, 0), (.45, .10, 0), .035, 'gold')
                cyl((.40, .0, .17), (.78, .0, .10), .024, 'steel'); cyl((.44, .0, .165), (.60, .0, .13), .036, 'bronze')      # damper
for i in range(5):
    with on(empty('blade_%d' % (i+1), (.45*math.cos(math.radians(72*i)), 0, -.45*math.sin(math.radians(72*i))), rotor, ry=math.radians(72*i))):
        if not FAR:
            lathe([(.05, 0), (.075, .02), (.075, .12), (.055, .15), (.055, .42), (.085, .45), (.085, .52), (.05, .54)], 'bronze', 'x', 0, 0, 0, 14); box(.42, .78, -.028, .028, -.085, .085, 'bronze', .012)
            for x in (.52, .66): cyl((x, -.05, -.04), (x, .05, -.04), .016, 'gold'); cyl((x, -.05, .05), (x, .05, .05), .016, 'gold')
        def ring(r, c, tw, back=0, th=1): cs, sn = math.cos(tw), math.sin(tw); return [(r-.45, (-(u-.3)*sn*c + (v-.02)*.45*th*cs), back + (u-.3)*c) for u, v in AF]
        R = [ring(r, c, math.radians(t), b, th) for r, c, t, b, th in ((1.0, .16, 10, 0, 1.3), (1.35, .24, 10, 0, 1.1), (1.9, .40, 9, 0, .9), (3.6, .42, 6, 0, .75), (5.4, .42, 3, 0, .7), (6.72, .42, 1, 0, .65))]
        E_ = [ring(r, c, math.radians(t), b, th) for r, c, t, b, th in ((6.72, .425, 1, 0, .67), (7.15, .40, 0, .02, .62), (7.45, .30, -.5, .09, .6), (RR, .13, -1, .22, .55))]
        loft(R, 'blade'); loft(E_, 'gold')

# --- the tail: shroud, fan, fins, tailplane ---
FX, FY = 14.6, 2.54; OUT = [(13.55, 2.88), (13.80, 3.30), (14.12, 3.66), (15.50, 3.62), (16.0-.10, 2.56), (15.66, 1.72), (14.95, 1.34), (14.05, 1.42), (13.55, 1.98)]
def reach(a):
    d = (math.cos(a), math.sin(a)); best = 9
    for p, q in zip(OUT, OUT[1:]+OUT[:1]):
        e = (q[0]-p[0], q[1]-p[1]); w = (p[0]-FX, p[1]-FY); k = d[0]*e[1]-d[1]*e[0]
        if abs(k) > 1e-9: t = (w[0]*e[1]-w[1]*e[0])/k; s = (w[0]*d[1]-w[1]*d[0])/k; best = t if t > 0 and -1e-6 <= s <= 1+1e-6 and t < best else best
    return best
N = 24 if FAR else 60; angs = sorted({2*math.pi*i/N for i in range(N)} | {math.atan2(p[1]-FY, p[0]-FX) % (2*math.pi) for p in OUT})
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
    lathe([(.0, .20), (.07, .19), (.14, .15), (.19, .08), (.20, .0), (.20, -.03)], 'gold', 'z', 0, 0, 0, SEG)
    for i in range(11):
        with at(rz=i*360/11): loft([[(r, u*c*math.cos(t)+0, .03+u*c*math.sin(t)+v) for u, v in ((-.5, 0), (0, .008), (.5, 0), (0, -.008))] for r, c, t in ((.17, .075, 1.0), (.45, .11, .85), (.815, .13, .6))], 'gold')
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
    loft([[(MAST-(X0+u*c), 2.40+z*.02+v*c, z) for u, v in ((0, 0), (.2, .055), (.6, .045), (1, 0), (.6, -.03), (.2, -.045))] for z, X0, c in ((.12, 12.40, .72), (1.52, 12.72, .50))], 'lacquer', b=0)
    P = [(12.62, 2.42), (12.86, 3.02), (13.22, 3.02), (13.18, 2.44), (13.48, 1.62), (13.10, 1.58)]
    z = lambda y: 1.50 + abs(y-2.42)*.22
    loft([[(MAST-X, y, z(y)+t) for X, y in P] for t in (-.022, .022)], 'lacquer', b=.006 if not FAR else 0)
    if not FAR: loft([[(MAST-X, y, z(y)+t) for X, y in ((12.60, 2.40), (12.84, 3.03), (12.875, 3.03), (12.65, 2.42), (13.115, 1.575), (13.08, 1.575))] for t in (-.026, .026)], 'gold')

# --- below: the sill's blades with blue lamps, the step's housing, the stubs that carry the main wheels ---
for s in both():
    loft([[(MAST-2.35, .60, .90), (MAST-2.35, .57, .90), (MAST-2.42, .57, 1.00), (MAST-2.42, .60, 1.00)], [(MAST-2.62, .63, 1.02), (MAST-2.62, .57, 1.02), (MAST-2.75, .57, 1.44), (MAST-2.75, .60, 1.44)], [(MAST-4.10, .66, .98), (MAST-4.10, .58, .98), (MAST-4.20, .58, 1.52), (MAST-4.20, .61, 1.52)], [(MAST-4.42, .66, .98), (MAST-4.42, .60, .98), (MAST-4.42, .60, 1.12), (MAST-4.42, .63, 1.12)]], 'lacquer')
    loft([[(MAST-X, y+h, z+w), (MAST-X, y+h, z-.03), (MAST-X, y-h, z-.03), (MAST-X, y-h, z+w)] for X, y, z, w, h in ((2.38, .585, .985, .012, .017), (2.75, .585, 1.445, .014, .02), (4.20, .595, 1.525, .014, .02), (4.44, .615, 1.115, .012, .017))], 'gold')
    box(MAST-3.95, MAST-2.95, .64, .76, .95, 1.10, 'carbon', .02)
    for X in ((3.08, 3.30, 3.52, 3.74) if not FAR else (3.3, 3.6)): box(MAST-X-.05, MAST-X+.05, .68, .715, 1.09, 1.112, 'glow', .008)
    # (behind the door: two fields of blue lamps under a gold edge)
    loft([[(MAST-X, y+h, z+w), (MAST-X, y+h, z-.10), (MAST-X, y-h, z-.10), (MAST-X, y-h, z+w)] for X, y, z, w, h in ((5.75, .62, 1.10, .015, .017), (6.3, .61, 1.30, .015, .02), (7.1, .61, 1.32, .015, .02))], 'gold'); loft([[(MAST-X, y, z) for y, z in ((.60, .95), (.625, zz), (.90, .98))] for X, zz in ((5.8, 1.08), (6.3, 1.27), (7.1, 1.29))], 'lacquer')
    if not FAR:
        for X in (6.15, 6.38, 6.61, 6.84):
            for q in (.35, .62): y = .625+.275*q; z = 1.27-(1.27-.98)*q; ball(MAST-X, y+.006, z+.004, .020, 'glow', 8)
    # the fixed step under the door: a gold edge and three dark slots, as drawn; its top is the last tread but one
    HB = [(1.02, .725), (1.02, .56), (1.27, .56), (1.29, .60), (1.29, .705), (1.27, .725)]
    loft([[(MAST-X, .56+(y-.56)*k+(.05 if k < 1 else 0), 1.02+(z-1.02)*q) for z, y in HB] for X, k, q in ((4.44, .5, .35), (4.62, 1, 1), (5.72, 1, 1), (5.92, .5, .35))], 'lacquer')
    for i in range(3 if not FAR else 0):
        X = 4.70+i*.34
        box(MAST-X-.28, MAST-X, .60, .695, 1.285, 1.292, 'dark', 0); box(MAST-X-.31, MAST-X-.28, .59, .705, 1.28, 1.300, 'gold', .004)
    box(MAST-5.72, MAST-4.64, .572, .597, 1.27, 1.303, 'gold', .005); box(MAST-5.72, MAST-4.64, .703, .729, 1.27, 1.300, 'gold', .005); box(MAST-4.70, MAST-4.66, .59, .705, 1.28, 1.300, 'gold', .004)
    if not FAR: box(MAST-5.66, MAST-4.70, .722, .729, 1.13, 1.255, 'dark', .002)
    # the stub: a swept wing root with a gold edge: along its root up and back, round the front, along its outer lower edge
    S = [(1.00, 6.72, 8.85, .68, 1.30, 1.74), (1.30, 6.86, 8.86, .645, 1.24, 1.50), (1.60, 7.06, 8.90, .625, 1.14, 1.31), (1.82, 7.26, 8.94, .635, .90, .96)]      # z, front, back, underside, top at 0.28, top at 0.62
    loft([[(MAST-a, u+.10, z), (MAST-(a+.10), u, z), (MAST-(b-.12), u, z), (MAST-b, u+.06, z), (MAST-(b-.10), u+(h2-u)*.72, z), (MAST-(a+(b-a)*.62), h2, z), (MAST-(a+(b-a)*.28), h, z)] for z, a, b, u, h, h2 in S], 'lacquer', b=0 if FAR else .012)
    r = .022; z, a, b, u, h, h2 = S[-1]
    hose([(MAST-8.05, 1.68, 1.03), (MAST-7.32, 1.30, 1.03), (MAST-6.74, .80, 1.03), (MAST-6.88, .765, 1.30), (MAST-7.08, .745, 1.60), (MAST-7.27, .74, 1.815)], r, 'gold', 6 if not FAR else 4, 3 if not FAR else 1); hose([(MAST-7.27, .74, 1.815), (MAST-7.38, .645, 1.82), (MAST-8.82, .645, 1.82), (MAST-8.93, .70, 1.82)], r, 'gold', 6 if not FAR else 4, 2)
    if not FAR:
        box(MAST-8.56, MAST-7.30, .612, .640, 1.20, 1.70, 'dark', .004)      # (the wheels' bay)
        ball(MAST-7.62, .76, 1.825, .035, 'navgreen' if s > 0 else 'navred', 10)
# (the nose: gold plate before the glass, lamps under the chin, the landing light)
with at(MAST-.80, 1.655, 0, rz=-33): box(-.11, .11, -.012, .012, -.075, .075, 'gold', .008)
if not FAR:
    for s in both():
        with at(MAST-.58, .93, .20, ry=-22, rz=-18): box(-.03, .05, -.045, .045, -.09, .09, 'carbon', .012); box(.045, .056, -.032, .032, -.076, .076, 'headlamp', .006)
        ball(MAST-.92, .845, .33, .026, 'glow', 8); ball(MAST-1.10, .80, .38, .022, 'glow', 8)
    cyl((MAST-6.6, .60, 0), (MAST-6.6, .55, 0), .05, 'navred', .035)      # (the beacon below)
    # letters on the boom, gold, as on the drawing (its scribble says nothing)
    for s in (1, -1):
        X, y = 10.55, 2.16; z = on_skin(LINES, X, y); up = math.degrees(math.atan2(on_skin(LINES, X, y+.1)-on_skin(LINES, X, y-.1), .2)); yaw = math.degrees(math.atan2(on_skin(LINES, X-.4, y)-on_skin(LINES, X+.4, y), .8))
        with at(MAST-X, y, s*(z+.022), ry=(-yaw if s > 0 else 180+yaw), rx=up): text('KELO 1', .19, 'gold')

# --- the wheels: legs that swing up into the body and the stubs, each with the lid that closes its bay ---
def twin(r, w, gap, m='tyre'):
    for s in (1, -1):
        z = s*gap/2; lathe([(r*.62, -w/2+.012), (r*.90, -w/2), (r*.985, -w*.32), (r, -w*.14), (r, w*.14), (r*.985, w*.32), (r*.90, w/2), (r*.62, w/2-.012)], m, 'z', 0, 0, z, 24 if not FAR else 12, cap=False)
        lathe([(r*.63, -w/2+.012), (r*.56, -w*.25), (r*.2, -w*.18), (r*.2, -w*.40), (0, -w*.42)], 'rim', 'z', 0, 0, z, 20 if not FAR else 10, cap=False); lathe([(r*.63, w/2-.012), (r*.56, w*.25), (r*.2, w*.18), (r*.2, w*.40), (0, w*.42)], 'rim', 'z', 0, 0, z, 20 if not FAR else 10, cap=False)
        if not FAR:
            for i in range(6): a = math.pi*i/3; cyl((math.cos(a)*r*.38, math.sin(a)*r*.38, z-w*.24), (math.cos(a)*r*.38, math.sin(a)*r*.38, z+w*.24), r*.045, 'steel')
NG, MG = (MAST-1.72, .96), (MAST-7.55, 1.0); NW, MW = (MAST-1.63, .225), (MAST-7.56, .31)
with on(empty('gear_nose', (NG[0], NG[1], 0))):
    e = (NW[0]-NG[0], NW[1]-NG[1]); m_ = (e[0]*.55, e[1]*.55)
    cyl((0, 0, 0), (*m_, 0), .048, 'steel'); cyl((*m_, 0), (e[0], e[1], 0), .032, 'rim'); cyl((e[0], e[1], -.15), (e[0], e[1], .15), .028, 'steel'); cyl((0, 0, -.10), (0, 0, .10), .04, 'steel')
    if not FAR: hose([(.05, -.05, .03), (.07, -.25, .04), (.05, -.5, .04)], .008); box(m_[0]-.09, m_[0]-.02, m_[1]-.02, m_[1]+.02, -.02, .02, 'steel', .004); cyl((m_[0]+.05, m_[1]+.05, -.0), (m_[0]+.085, m_[1]+.05, 0), .045, 'headlamp')
with on(empty('wheel_nose', (NW[0]-NG[0], NW[1]-NG[1], 0), bpy.data.objects['gear_nose'])): twin(.225, .11, .20)
for n, s in (('left', -1), ('right', 1)):
    g = empty('gear_'+n, (MG[0], MG[1], s*1.45)); e = (MW[0]-MG[0], MW[1]-MG[1]); u = Vector((e[0], e[1], 0)).normalized()
    with on(g):
        cyl((0, 0, 0), tuple(u*.42), .055, 'steel'); cyl(tuple(u*.42), (e[0], e[1], 0), .038, 'rim'); cyl((e[0], e[1], -.21), (e[0], e[1], .21), .032, 'steel'); cyl((0, 0, -.18), (0, 0, .18), .045, 'steel')
        if not FAR: cyl((-.26, -.06, 0), tuple(u*.42), .024, 'steel')
    with on(empty('wheel_'+n, (e[0], e[1], 0), g)): twin(.31, .17, .30)

if FAR: PIVOT.clear(); done('far')
else:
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
    RINGS = ((2.7, 2.8), (2.7, -2.8), (-3.3, 3.0), (-3.3, -3.0)); LUGS = ((2.45, .60, .92), (2.45, .60, -.92), (-2.55, .635, 1.66), (-2.55, .635, -1.66))
    for (X, y, z) in LUGS: cyl((X, y+.03, z), (X, y-.03, z), .022, 'steel'); lathe([(.030, -.008), (.046, -.008), (.046, .008), (.030, .008)], 'steel', 'z', X, y-.055, z, 14, ring=True)
    with on(empty('rings')):
        for x, z in RINGS: lathe([(0, .012), (.085, .010), (.10, 0)], 'steel', 'y', x, 0, z, 18, cap=False); box(x-.085, x+.085, .008, .115, z-.06, z+.06, 'steel', .02, 2); cyl((x, .075, z-.075), (x, .075, z+.075), .032, 'dark')
    for i, ((x, z), (X, y, Z)) in enumerate(zip(RINGS, LUGS)):      # (each strap runs from its winch in the deck; it lets go above and is wound in by itself)
        A, B = Vector((x, .075, z)), Vector((X, y-.09, Z)); d = B-A
        with on(empty('tie_%d' % (i+1), tuple(A), ry=math.atan2(-d.z, d.x), rz=math.atan2(d.y, math.hypot(d.x, d.z)))):
            box(.05, d.length-.05, -.002, .002, -.024, .024, 'strap', 0); box(d.length-.09, d.length-.03, -.006, .006, -.028, .028, 'steel', .003); cyl((d.length-.02, 0, -.03), (d.length-.02, 0, .03), .011, 'steel')
    done('outside')
