# The penthouse's helicopter, inside: cockpit, cabin for four, washroom, wardrobe and luggage, after Jeremiah's drawing A-402. CC0, own work.
#   PYTHONPATH=<numpy> OIDN=<pyoidn's lib> blender -b --python tools/blender/la-helicopter/cabin.py      (LOOK=<dir>: pictures out of Blender first; cabinbake.py has the rest)
# Real sizes: floor 0.95 m over the pad, 1.80 m clear in the aisle, chairs 0.70 m wide with the seat 0.44 m up; the cabin 3.4 m long, 2.3 m wide.
# Parts: cabin; chair_back (his chair's back, leans), belt (his lap belt, shown when shut), flute (the glass he takes), book > book_cover (what he reads), aftdoor.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helikit import *
from lines import *
from stuffed import puff
cab = begin(); cab.name = 'cabin'; Skin.body = 'cabin'
raw_ = lambda m, F, s=1: raw('cabin', m, F, s)
X0, X1 = 3.55, 6.95
K = lambda v: (lambda X: v)
def x(X): return MAST - X
# --- the walls: cream panels over a fluted walnut dado, round windows with gold rims ---
WALL = [(K(FLOOR), K(1.03), 0), (K(1.45), K(1.165), .02), (K(1.94), K(1.15), .02), (K(2.40), K(1.02), .02), (K(2.62), K(.90), 0)]
def soft(P, r=.07, n=4):
    """An outline with its corners rounded."""
    o = []
    for i, c in enumerate(P):
        c = Vector(c); a, b = (Vector(P[(i+k) % len(P)])-c for k in (-1, 1)); a, b = c+a.normalized()*min(r, a.length*.45), c+b.normalized()*min(r, b.length*.45)
        for k in range(n+1): t = k/n; q = a*(1-t)**2+c*2*t*(1-t)+b*t*t; o.append((q.x, q.y))
    return o
IN2, INR, IND = soft([(3.945, 2.185), (4.505, 2.40), (4.485, 2.56), (3.975, 2.56)]), rounded(6.27, 6.84, 2.18, 2.57, .10), rounded(4.84, 5.74, 1.90, 2.57, .10)
def wall_z(X, y): return on_skin(WALL, X, y)
def by_angle(o, n=44):
    c = (sum(p[0] for p in o)/len(o), sum(p[1] for p in o)/len(o)); return c
def star(o, c, n=44):
    """The outline met by n rays from c."""
    out = []
    for i in range(n):
        a = 2*math.pi*i/n; d = (math.cos(a), math.sin(a)); best = None
        for p, q in zip(o, list(o[1:])+[o[0]]):
            e = (q[0]-p[0], q[1]-p[1]); w = (p[0]-c[0], p[1]-c[1]); k = d[0]*e[1]-d[1]*e[0]
            if abs(k) < 1e-9: continue
            t = (w[0]*e[1]-w[1]*e[0])/k; s = (w[0]*d[1]-w[1]*d[0])/k
            if t > 0 and -1e-6 <= s <= 1+1e-6: best = t if best is None else max(best, t)
        out.append((c[0]+d[0]*best, c[1]+d[1]*best))
    return out
empty('bezel')
def window(inner, outer, side, out=0):
    c = by_angle(inner); I, O = star(inner, c), star(outer, c)
    A = [Vector((x(X), y, wall_z(X, y))) for X, y in I]; B = [Vector((x(X), y, on_skin(LINES, X, y)-.014+out)) for X, y in O]; strip('cabin', A, B, 'lining', side, inward=True)
    # (its padded frame: cream leather that stands out of the wall round the window, a slim gold line along its inner edge)
    ring = lambda g, h: [Vector((x(X), min(y, 2.612), wall_z(X, min(y, 2.612))-h)) for X, y in (star(grow(inner, g), c) if g else I)]
    def band(P, m):
        R = [ring(g, h) for g, h, _ in P]; F = []
        for (A_, B_), (n0, n1) in zip(zip(R, R[1:]), zip([p[2] for p in P], [p[2] for p in P][1:])):
            for i in range(len(I)):
                j = (i+1) % len(I); N = []
                for k, n in ((i, n0), (j, n0), (j, n1), (i, n1)): o = Vector((I[k][0]-c[0], I[k][1]-c[1])).normalized(); N.append(Vector((-o.x*n, o.y*n, -math.sqrt(1-n*n))))
                F.append(([A_[i], A_[j], B_[j], B_[i]], N))
        raw('bezel', m, F, side)      # (a part of its own: its rings are thinner than a dot of the light's picture, so it borrows the wall's light, cabinbake.py)
    band([(0, .004, -.98), (.0005, .017, -.8), (.006, .021, -.2)], 'gold'); band([(.006, .021, -.35), (.018, .025, 0), (.036, .024, .15), (.050, .018, .55), (.060, .006, .9), (.062, -.004, .98)], 'leather')
for side in (1, -1):
    w = Skin(WALL, [X0, 3.8, 4.2, 4.6, 5, 5.4, 5.8, 6.2, 6.6, X1], 3)
    for q in w.F: q[1]['m'] = 'lining'
    w.cut(grow(IN2, .004), m=None, deep=0); w.cut(grow(INR, .004), m=None, deep=0)
    if side < 0: w.cut([(X, min(y, 2.7)) for X, y in grow(DOOR, .0)], m=None, deep=0)
    else: w.cut(grow(IND, .004), m=None, deep=0)
    w.build(side, inside=True)
    window(IN2, SECOND, side, OUT-.02); window(INR, REARW, side)
    if side > 0: window(IND, DOORW, side)
    else:      # the way in: from the body's gold frame to the wall, its sill in gold and walnut
        P = [(X, y) for X, y in denser(grow(DOOR, .0)) if True]; A = [Vector((x(X), y, max(.62, wall_z(X, min(y, 2.62)) - max(0, y-2.62)*1.05))) for X, y in P]; B = [Vector((x(X), y, on_skin(LINES, X, y)-.105)) for X, y in P]; strip('cabin', A, B, 'walnut', side, inward=True)
        box(x(5.62), x(4.62), FLOOR-.02, FLOOR+.006, -1.20, -1.0, 'gold', .003)
# (the joints of its panels: a shadow line with a sewn edge on either side)
for side in (1, -1):
    for X in ((4.63, 6.02) if side > 0 else (6.20,)):
        for a, b, m in ((-.0025, .0025, 'dark'), (-.0085, -.0065, 'gold'), (.0065, .0085, 'gold')):
            Y = [1.63, 1.80, 1.94, 2.1, 2.25, 2.40, 2.52, 2.61]; raw_(m, [([Vector((x(X+q), y, wall_z(X+q, y)-.0016)) for q, y in ((a, y0), (b, y0), (b, y1), (a, y1))], [Vector((0, 0, -1))]*4) for y0, y1 in zip(Y, Y[1:])], side)
# --- soffits, cornices, the starlight ceiling ---
for side in both():
    gap = (4.50, 6.08) if side < 0 else None
    for a, b in ([(X0, X1)] if side > 0 else [(X0, 4.69), (6.09, X1)]):
        loft([[(x(X), 2.62, .92), (x(X), 2.70, .58), (x(X), 2.73, .58), (x(X), 2.66, .92)] for X in (a, b)], 'soffit')
        n = 3 if b-a > 2 else 1
        for i in range(n):
            X = a+(b-a)*(i+.5)/n
            with at(x(X), 2.659, .75, rx=103):
                for dx, r in ((-.09, .028), (.09, .028), (0, .04)): lathe([(r, -.004), (r+.012, -.004), (r+.012, .006), (r, .006)], 'gold', 'z', dx, .0 if r < .03 else .06, 0, 16, cap=False); lathe([(r, .002), (0, .003)], 'spot', 'z', dx, .0 if r < .03 else .06, 0, 14, cap=False)
    if side < 0: loft([[(x(X), 2.86, .64), (x(X), 2.70, .58), (x(X), 2.73, .56), (x(X), 2.88, .60)] for X in (4.69, 6.09)], 'soffit')
    if side < 0:      # (the corners beside the way in, from the low soffit up to the roof: they follow the frame's slope; daylight stood in them)
        for P in ([(4.66, 2.60), (4.69, 2.60), (4.69, 2.70), (4.77, 2.93), (4.66, 2.93)], [(6.12, 2.60), (6.12, 2.93), (5.92, 2.93), (6.09, 2.73), (6.09, 2.60)]): loft([[(x(X), y, .55) for X, y in P], [(x(X), y, on_skin(LINES, X, y)-.03) for X, y in P]], 'soffit', b=0)
    box(x(X1), x(X0), 2.655, 2.735, .50, .58, 'walnut', .012, 2); box(x(X1), x(X0), 2.735, 2.745, .486, .506, 'warm', 0); box(x(X1), x(X0), 2.652, 2.657, .535, .545, 'gold', 0)
raw_('starlight', [([Vector((x(X0), 2.80, -.60)), Vector((x(X1), 2.80, -.60)), Vector((x(X1), 2.80, .60)), Vector((x(X0), 2.80, .60))], [Vector((0, -1, 0))]*4)])
# (a line of warm light behind a walnut lip over each wall: it washes down the cream; as on the drawing)
for side in both():
    for a, b in ([(X0, X1)] if side > 0 else [(X0, 4.67), (6.11, X1)]):
        loft([[(x(X), 2.596, .842), (x(X), 2.642, .842), (x(X), 2.642, .852), (x(X), 2.596, .852)] for X in (a, b)], 'walnut', b=.002); loft([[(x(X), 2.592, .841), (x(X), 2.596, .841), (x(X), 2.596, .853), (x(X), 2.592, .853)] for X in (a, b)], 'gold', b=0)
        loft([[(x(X), 2.620, .856), (x(X), 2.628, .856), (x(X), 2.628, .892), (x(X), 2.620, .892)] for X in (a+.01, b-.01)], 'warm', b=0)
# (in the soffits, between the lamps: air outlets in gold rings, two for every pair of chairs, a loudspeaker, a long slot for the air, seams between its panels)
def on_soffit(X): return at(x(X), 2.659, .75, rx=103)
for side in both():
    for X in ((3.86, 4.62, 5.02, 5.52, 5.98, 6.72) if side > 0 else (3.86, 6.72)):
        with on_soffit(X):
            for dx in (-.035, .035): lathe([(.018, -.004), (.026, -.004), (.028, .004), (.018, .007)], 'gold', 'z', dx, .01, 0, 12, cap=False); lathe([(.017, .003), (.010, -.002), (0, -.004)], 'dark', 'z', dx, .01, 0, 10, cap=False)
    for X in ((4.32, 6.18) if side > 0 else (4.36, 6.52)):
        with on_soffit(X): lathe([(.040, -.003), (.046, -.003), (.047, .004), (.040, .005)], 'gold', 'z', 0, .01, 0, 16, cap=False); lathe([(.040, .002), (.030, .0005), (0, -.001)], 'dark', 'z', 0, .01, 0, 14, cap=False)
    for a, b in ((3.62, 4.40), (4.80, 5.72), (6.16, 6.88)) if side > 0 else ((3.62, 4.40), (6.24, 6.88)):
        with on_soffit((a+b)/2): box(-(b-a)/2, (b-a)/2, -.128, -.116, -.004, .003, 'dark', 0); box(-(b-a)/2-.004, (b-a)/2+.004, -.1325, -.128, -.004, .004, 'gold', 0)
    for X in ((4.70, 5.80) if side > 0 else ()):
        with on_soffit(X): box(-.002, .002, -.17, .17, -.004, .0015, 'dark', 0)
# --- the floor: navy carpet with thin gold lines, as on the plan ---
raw_('carpet', [([Vector((x(X0), FLOOR, -1.04)), Vector((x(X0), FLOOR, 1.04)), Vector((x(X1), FLOOR, 1.04)), Vector((x(X1), FLOOR, -1.04))], [Vector((0, 1, 0))]*4)])
def line(a, b, w=.012): A, B = Vector(a), Vector(b); d = (B-A).normalized(); n = Vector((-d.y, d.x))*w/2; raw_('starline', [([Vector((x(p.x), FLOOR+.002, p.y)) for p in (A-n, A+n, B+n, B-n)], [Vector((0, 1, 0))]*4)])
C = 5.27
for s in (1, -1):
    for u in (1, -1):
        for o in (0, .07): line((C+u*(.25+o), s*.28), (C+u*(1.10+o), s*1.02)); line((C+u*(.25+o), s*1.02), (C+u*(1.25+o), s*.14)); line((C+u*(.62+o), 0), (C+u*(1.62), s*(.88-o)))
    for o in (0, .05): line((C-.24+o, s*(.36+o)), (C-.24+o, s*1.03)); line((C+.24-o, s*(.36+o)), (C+.24-o, s*1.03)); line((C-.24+o, s*(.36+o)), (C+.24-o, s*(.36+o)))
# --- the walnut: fluted dado under a marble ledge along the walls, fluted bulkheads ---
def flutes(P, Q, y0, y1, n_in, w=.032):
    """Half-round staves side by side from P to Q (X, z), standing out along n_in."""
    A, B = Vector(P), Vector(Q); L = (B-A).length; n = max(1, round(L/w)); d = (B-A)/n; N = Vector(n_in); F = []
    h = (lambda t: y1) if not callable(y1) else y1
    for i in range(n):
        q = [(0, 0), (.22, .72), (.5, 1), (.78, .72), (1, 0)]; pt = [A+d*(i+u)+N*v*.011 for u, v in q]; nn = [(d.normalized()*k + N*math.sqrt(1-k*k)) for k in (-.85, -.55, 0, .55, .85)]; H = h(A+d*(i+.5))
        for a in range(4): F.append(([Vector((x(pt[a].x), y0, pt[a].y)), Vector((x(pt[a+1].x), y0, pt[a+1].y)), Vector((x(pt[a+1].x), H, pt[a+1].y)), Vector((x(pt[a].x), H, pt[a].y))], [Vector((-nn[a].x, 0, nn[a].y)), Vector((-nn[a+1].x, 0, nn[a+1].y)), Vector((-nn[a+1].x, 0, nn[a+1].y)), Vector((-nn[a].x, 0, nn[a].y))]))
    raw_('walnut', F)
for s in (1, -1):
    for a, b in ([(X0, X1)] if s > 0 else [(X0, 4.42), (6.12, X1)]):
        flutes((a, s*1.045), (b, s*1.045), FLOOR+.09, 1.555, (0, -s)); z0, z1 = sorted((s*1.03, s*1.05)); box(x(b), x(a), FLOOR, FLOOR+.09, z0, z1, 'walnut', .004)
        z0, z1 = sorted((s*1.0, s*1.19)); box(x(b), x(a), 1.575, 1.615, z0, z1, 'marble', .008, 2); z0, z1 = sorted((s*1.004, s*1.03)); box(x(b), x(a), 1.562, 1.575, z0, z1, 'gold', .002); z0, z1 = sorted((s*1.03, s*1.05)); box(x(b), x(a), 1.550, 1.560, z0, z1, 'warm', 0)
        if b-a > .9 or a > 6: box(x(min(b-.12, a+.55)), x(a+.33), 1.615, 1.619, *sorted((s*1.03, s*1.12)), 'gold', .001)
prof = [(FLOOR, 1.03), (1.45, 1.165), (1.94, 1.15), (2.40, 1.02), (2.62, .90), (2.70, .56), (2.80, .50)]
def half_at(y):
    for (a, za), (b, zb) in zip(prof, prof[1:]):
        if a <= y <= b: return za+(zb-za)*(y-a)/(b-a)
def top_at(z):
    z = abs(z)
    for (a, za), (b, zb) in list(zip(prof, prof[1:]))[1:]:
        if zb <= z <= za: return a+(b-a)*(za-z)/(za-zb)
    return 2.80 if z < .5 else 1.94
for Xb, n, dw in ((X0, 1, .31), (X1, -1, .30)):
    for s in (1, -1): flutes((Xb+n*.012, s*dw), (Xb+n*.012, s*1.03), FLOOR, lambda p: top_at(p.y), (n, 0)); flutes((Xb+n*.012, s*1.03), (Xb+n*.012, s*1.155), 1.30, lambda p: top_at(p.y), (n, 0))
    if n < 0: prism([(half_at(y), y) for y, _ in prof]+[(-half_at(y), y) for y, _ in prof[::-1]], x(Xb)-.012, x(Xb)-.004, 'lining', axis='x', b=0)
    if n > 0:      # (to the cockpit: two walnut-dark halves and a clear door between, so he sees it fly itself)
        for s in (1, -1): prism([(s*dw, FLOOR), (s*1.03, FLOOR), (s*1.165, 1.45), (s*1.15, 1.94), (s*1.02, 2.40), (s*.90, 2.62), (s*.56, 2.70), (s*.5, 2.80), (s*dw, 2.80)], x(X0)+.004, x(X0)+.03, 'panel', axis='x', b=0)
        box(x(X0)+.005, x(X0)+.015, FLOOR+.03, 2.62, -dw, dw, 'clear', 0); box(x(X0)-.02, x(X0)+.03, 2.62, 2.80, -dw, dw, 'walnut', .004)
        for s in both(): box(x(X0)-.016, x(X0)+.03, FLOOR, 2.64, dw-.02, dw+.004, 'gold', .004)
        box(x(X0)-.016, x(X0)+.03, 2.60, 2.62, -dw, dw, 'gold', .004)
# (aft: a dark leather door with gold lines crossing, its arch over it)
box(x(X1)-.0, x(X1)+.02, 2.60, 2.80, -.30, .30, 'soffit', .004)
with on(empty('aftdoor', (x(X1)+.012, FLOOR, 0))):
    box(-.012, .012, .01, 1.65, -.285, .285, 'navyleather', .006)
    def dl(y0, z0, y1, z1): plate([(.0135, y0-.006, z0), (.0135, y0+.006, z0), (.0135, y1+.006, z1), (.0135, y1-.006, z1)], .004, 'gold')
    for q in (1, -1): dl(.06, -.26*q, 1.60, .26*q); dl(.06, 0, .82, .26*q); dl(1.60, 0, .82, .26*q)
    ball(.03, .86, .235, .022, 'gold', 10)
for s in both(): box(x(X1)-.0, x(X1)+.026, FLOOR, 2.62, .285, .305, 'gold', .004)
# --- the armchairs: quilted ivory leather, navy outside the arms, gold line and button ---
def backrest():
    # (narrower towards the shoulders, and there a little forward, round the one who sits)
    def way(c): t = max(0, min(1, (c.y-.36)/.32)); t = t*t*(3-2*t); return (c.x-.012*t+.10*max(0, abs(c.z)-.12)*(1-t), c.y-1.1*max(0, c.y-.5)*max(0, abs(c.z)-.06), c.z*(1-.20*t))
    # (the shell behind; two bolsters, the quilted middle, the headrest on its two posts)
    R = []
    for y, w, xb, xf in ((-.02, .235, -.11, -.02), (.10, .262, -.135, -.02), (.36, .264, -.135, -.03), (.50, .246, -.122, -.035), (.58, .215, -.105, -.04), (.625, .17, -.085, -.045), (.645, .11, -.070, -.050)): R.append([(xb, y, -w*.80), (xb+.012, y, -w*.94), (xb+.05, y, -w), (xf, y, -w*.98), (xf, y, w*.98), (xb+.05, y, w), (xb+.012, y, w*.94), (xb, y, w*.80)])
    loft(R, 'leather', b=0)
    for s in both(): puff((.004, .305, .212), .125, .64, .112, 'leather', .045, (.016, 0, .004), warp=way, cord=(.0028, 'leather', 0, 1, .042), skip=(0, -1))
    puff((.012, .302, 0), .095, .61, .318, 'quilt', .024, (.014, 0, 0), warp=way, cord=(.003, 'leather', 0, 1, .014), skip=(0, -1))
    puff((-.026, .765, 0), .115, .185, .30, 'leather', .048, (.014, .008, .004), cord=(.0028, 'leather', 0, 1, .040)); box(-.143, -.133, .08, .46, -.20, .20, 'navyleather', .004)
    for z in (-.06, .06): cyl((-.045, .60, z), (-.045, .72, z), .008, 'gold')
def chair(Xc, zc, face, back=None, k=0):
    """face 1: looks forward. Origin on the floor under the hip. The covers are padded and piped (stuffed.py), the frame under them wrapped in the same leather."""
    with at(x(Xc), FLOOR, zc, ry=0 if face > 0 else 180):
        box(-.21, .19, 0, .045, -.20, .20, 'dark', .005); box(-.255, .265, .04, .275, -.262, .262, 'leather', .045, 3)
        puff((.035, .345, 0), .545, .165, .505, 'leather', .045, (.016, .014, 0), cord=(.0032, 'leather', 1, 1, .035), skip=(1, -1), dent=(.05, 0, .17, .012))
        puff((.055, .420, 0), .425, .062, .375, 'quilt', .022, (0, .012, 0), cord=(.003, 'leather', 1, 1, .012), skip=(1, -1), dent=(.055, 0, .17, .012))
        for s in both():
            box(-.265, .275, .055, .565, .268, .332, 'leather', .026, 3); puff((.005, .598, .304), .575, .082, .100, 'leather', .032, (.006, .007, .004), cord=(.0028, 'leather', 1, 1, .030))
            box(-.215, .225, .13, .52, .326, .340, 'navyleather', .006, 2); box(-.222, .232, .526, .533, .327, .342, 'gold', .002); box(-.222, .232, .117, .124, .327, .342, 'gold', .002)
            box(.13, .215, .640, .646, .285, .323, 'gold', .003); box(.140, .205, .645, .648, .291, .317, 'dark', .001)
        if back is None:
            with at(-.20, .37, 0, rz=13): backrest()
    if back:
        with on(empty(back, (x(Xc)-.20*face, FLOOR+.37, zc), ry=0 if face > 0 else math.pi, rz=math.radians(13))): backrest()
HIS = (6.25, -.67)
chair(4.15, .67, -1); chair(4.15, -.67, -1); chair(6.25, .67, 1); chair(*HIS, 1, 'chair_back')
# his belt: shut it lies over his lap; open its two halves lie on the seat's sides
with on(empty('belt', (x(HIS[0]), FLOOR+.44, HIS[1]))):
    P = [(-.10, -.03, -.245), (.06, .06, -.225), (.155, .135, -.175), (.205, .180, -.10), (.22, .192, 0), (.205, .180, .10), (.155, .135, .175), (.06, .06, .225), (-.10, -.03, .245)]; R = []
    for i, p in enumerate(P):
        a, b = Vector(P[max(i-1, 0)]), Vector(P[min(i+1, 8)]); t = (b-a).normalized(); w = Vector((.62, -.78, 0)); w = (w - t*w.dot(t)).normalized()*.023; n = t.cross(w).normalized()*.0025; c = Vector(p); R.append([tuple(c+w+n), tuple(c+w-n), tuple(c-w-n), tuple(c-w+n)])
    loft(R, 'navyleather')
    with at(.224, .196, 0, rz=-52): box(-.034, .034, -.007, .009, -.036, .036, 'gold', .005); box(-.018, .018, .008, .011, -.018, .018, 'steel', .002)
with on(empty('belt_open', (x(HIS[0]), FLOOR+.44, HIS[1]))):
    for s in both(): hose([(-.15, -.02, .235), (-.12, .012, .20), (.02, .008, .17), (.12, .008, .15)], .012, 'navyleather', 6, 3); 
    box(.10, .16, .002, .02, .125, .175, 'gold', .005); box(.10, .15, .002, .014, -.17, -.13, 'gold', .004)
# (at the chairs: a well for a glass, gold rimmed, and a small screen in the ledge; a reading lamp on its arm, on the wall)
for Xl, s, Xs, L in ((4.27, 1, 4.52, 4.57), (4.34, -1, None, 4.54), (6.17, 1, 5.94, 5.98), (6.72, -1, None, 6.185)):
        f = 1 if Xl > 5 else -1; q = -s; zw = s*(wall_z(L, 2.02)-.001)
        lathe([(.034, 1.6155), (.044, 1.6155), (.043, 1.621), (.035, 1.621)], 'gold', 'y', x(Xl), 0, s*1.085, 16, cap=False); lathe([(.035, 1.6185), (.031, 1.6165), (0, 1.6162)], 'dark', 'y', x(Xl), 0, s*1.085, 14, cap=False)
        if Xs: box(x(Xs)-.075, x(Xs)+.075, 1.6155, 1.6205, 1.045, 1.135, 'dark', .002); box(x(Xs)-.069, x(Xs)+.069, 1.6205, 1.6212, 1.052, 1.128, 'display', 0)
        with at(x(L), 2.02, zw): box(-.016, .016, -.028, .028, min(0, q*.010), max(0, q*.010), 'gold', .003); hose([(0, 0, q*.008), (0, .012, q*.045), (-f*.012, .020, q*.075), (-f*.030, .012, q*.090)], .0045, 'gold', 6, 3); cyl((-f*.026, .014, q*.088), (-f*.050, -.012, q*.104), .013, 'gold', None, 10); cyl((-f*.050, -.012, q*.104), (-f*.051, -.0131, q*.1047), .010, 'spot', None, 10)
# (his book, shut on the ledge behind his elbow; its upper half opens about its back: js/lahelitrip.js laHeliRead)
BOOK = (x(6.24), 1.6155, -1.155)
with on(empty('book', BOOK)): box(-.105, .105, 0, .003, .0, .140, 'navyleather', .001); box(-.101, .101, .003, .010, .002, .134, 'ceramic', 0); box(-.105, .105, 0, .020, -.004, .0, 'navyleather', .001)
with on(empty('book_cover', (BOOK[0], BOOK[1]+.010, BOOK[2]))): box(-.105, .105, .007, .010, .0, .140, 'navyleather', .001); box(-.101, .101, .0002, .007, .002, .134, 'ceramic', 0); box(-.070, .070, .010, .0104, .045, .049, 'gold', 0); box(-.070, .070, .010, .0104, .091, .095, 'gold', 0)
with on(empty('book_leaf', (BOOK[0], BOOK[1]+.010, BOOK[2]))): box(-.100, .100, -.0001, .0001, .002, .133, 'ceramic', 0)      # (the leaf he turns)
# (a pleated blind at the head of the large window, drawn up)
zb = wall_z(5.29, 2.51)+.016; Z = [(2.556-.007*k, zb+(.005 if k % 2 else -.007)) for k in range(11)]; loft([[(x(X), y, z) for y, z in Z]+[(x(X), y, z+.004) for y, z in Z[::-1]] for X in (4.88, 5.70)], 'lining', b=0)
loft([[(x(X), 2.480, zb-.008), (x(X), 2.480, zb+.010), (x(X), 2.468, zb+.010), (x(X), 2.468, zb-.008)] for X in (4.88, 5.70)], 'gold', b=.002)
# --- the marble table, black with gold veins, a gold band under its top and round its foot; two flutes on gold coasters ---
def slab_(hx, hz, y0, y1, m, r=.09): o = rounded(-hx, hx, -hz, hz, r, 5); loft([[(u, y, v) for u, v in o] for y in (y0, y1)], m, b=.006)
with at(x(C), FLOOR, 0):
    slab_(.40, .165, .0, .035, 'gold'); slab_(.385, .15, .035, .52, 'marble'); slab_(.395, .16, .50, .535, 'gold'); slab_(.415, .18, .535, .585, 'marble', .10); slab_(.42, .185, .548, .562, 'gold', .105)
    for u, v in ((-.33, -.075), (.0, .07)): lathe([(.042, 0), (.045, .004), (.042, .008)], 'gold', 'y', u, .585, v, 18)
def flute():
    lathe([(.0, 0), (.032, .002), (.030, .005), (.005, .012), (.004, .085), (.012, .098), (.024, .13), (.027, .17), (.023, .225), (.0215, .225), (.0255, .17), (.0225, .13), (.0, .104)], 'clear', 'y', 0, 0, 0, 16, cap=False); lathe([(.0, .106), (.0218, .131), (.0248, .17), (.0243, .185), (.0, .185)], 'wine', 'y', 0, 0, 0, 14, cap=False)
with at(x(C), FLOOR+.593, .07): flute()
with on(empty('flute', (x(C)-.33, FLOOR+.593, -.075))): flute()
# --- the cockpit: dark, two seats nobody sits in, screens that work by themselves ---
def hull(d): return [((lambda X, f=l[0], g=l[1]: f(X)), (lambda X, g=l[1]: max(0, g(X)-d)), l[2]) for l in LINES]
hl = hull(.05); lift_ = lambda f, v: (lambda X: max(f(X)+.03, v))
hl = [(lift_(l[0], 0), l[1], l[2]) for l in hl[2:-1]] + [(lambda X: crown(X)-.04, zero, 0)]
hl[-2] = ((lambda X: L_roof[0](X)-.04), hl[-2][1], hl[-2][2])
COCKG = grow(WIND, .02)
for side in (1, -1):
    k = Skin(hl, [1.0, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, X0-.03], 2)
    for q in k.F: q[1]['m'] = 'panel'
    k.cut(COCKG, m=None, deep=0); k.cut(grow(COCK, .03), m=None, deep=0); k.build(side, inside=True)
wide = lambda X, y: on_skin(LINES, X, y)-.055
F = [(1.55, 1.05), (1.95, FLOOR), (X0-.02, FLOOR)]; raw_('carpet', [([Vector((x(a), ya, -wide(a, max(ya, 1.0)))), Vector((x(a), ya, wide(a, max(ya, 1.0)))), Vector((x(b), yb, wide(b, max(yb, 1.0)))), Vector((x(b), yb, -wide(b, max(yb, 1.0))))], [Vector((0, 1, 0))]*4) for (a, ya), (b, yb) in zip(F, F[1:])])
W0, W1 = wide(1.75, 1.5), wide(2.02, 1.5)
loft([[(x(1.62), 1.66, z*wide(1.62, 1.62)*.92), (x(1.98), 1.72, z*W1*.92), (x(2.10), 1.70, z*W1*.92), (x(2.10), 1.66, z*W1*.92), (x(1.70), 1.60, z*W0*.90)] for z in (-1, -.5, 0, .5, 1)], 'dark', b=.006)      # the glare shield
loft([[(x(1.70), 1.60, z*W0*.88), (x(2.10), 1.665, z*W1*.88), (x(2.10), 1.33, z*W1*.86), (x(2.02), 1.22, z*W1*.80), (x(1.72), 1.20, z*W0*.80)] for z in (-1, 0, 1)], 'panel', b=.01)
with at(x(2.102), 1.50, 0, ry=-90):
    with at():
        for u, w in ((-.525, .32), (-.175, .32), (.175, .32), (.525, .32)): box(u-w/2, u+w/2, -.115, .115, -.004, .006, 'dark', .003); box(u-w/2+.012, u+w/2-.012, -.10, .10, .006, .009, 'display', 0)
box(x(2.42), x(1.36), .93, 1.085, -.215, .215, 'panel', .012); box(x(3.30), x(2.12), FLOOR, 1.30, -.15, .15, 'panel', .02, 2);      # (first: the hump over the nose gear's bay)
box(x(3.24), x(2.20), 1.30, 1.312, -.125, .125, 'dark', .004)
for i in range(3): box(x(2.55+i*.24), x(2.36+i*.24), 1.312, 1.318, -.105, .105, 'display' if i == 0 else 'dark', .002)
for i in range(8): cyl((x(2.62+(i % 4)*.10), 1.316, -.05+.1*(i//4)), (x(2.62+(i % 4)*.10), 1.332, -.05+.1*(i//4)), .012, 'gold')
for s in both():
    with at(x(2.95), 0, .44):
        box(-.2, .2, FLOOR, FLOOR+.11, -.18, .18, 'dark', .01); box(-.24, .25, FLOOR+.10, FLOOR+.29, -.255, .255, 'leather', .04, 3)
        puff((.035, FLOOR+.345, 0), .53, .15, .50, 'leather', .045, (.016, .014, 0), cord=(.0032, 'leather', 1, 1, .035), skip=(1, -1)); puff((.055, FLOOR+.412, 0), .41, .06, .37, 'quilt', .022, (0, .012, 0), cord=(.003, 'leather', 1, 1, .012), skip=(1, -1))
        with at(-.20, FLOOR+.36, 0, rz=10): backrest()
        hose([(.42, FLOOR, 0), (.46, FLOOR+.25, 0), (.40, FLOOR+.42, 0), (.38, FLOOR+.56, 0)], .014, 'steel'); cyl((.385, FLOOR+.54, 0), (.365, FLOOR+.68, 0), .02, 'dark'); hose([(-.05, FLOOR+.12, -.27), (.15, FLOOR+.30, -.27), (.32, FLOOR+.38, -.27)], .016, 'dark')
        for z in (-.12, .12): box(.80, .83, FLOOR+.06, FLOOR+.20, z-.04, z+.04, 'steel', .006); cyl((.815, FLOOR-.0, z), (.90, FLOOR+.12, z), .010, 'steel')
# --- aft: washroom to the right, wardrobe to the left, luggage at the back ---
A0, A1, A2 = X1+.03, 8.02, 9.0
al = hull(.06)[2:-1]; al = [((lambda X, f=l[0]: max(f(X)+.03, .96)), l[1], l[2]) for l in al] + [(lambda X: crown(X)-.05, zero, 0)]; al[-2] = ((lambda X: L_roof[0](X)-.05), al[-2][1], al[-2][2])
for side in (1, -1):
    k = Skin(al, [A0, 7.3, 7.6, A1, 8.4, 8.7, A2], 2)
    for q in k.F: q[1]['m'] = 'lining'
    k.build(side, inside=True)
raw_('marble', [([Vector((x(A0), FLOOR, -.98)), Vector((x(A0), FLOOR, .98)), Vector((x(A1), FLOOR+.03, .86)), Vector((x(A1), FLOOR+.03, -.86))], [Vector((0, 1, 0))]*4)])
half = [(z, y) for y, z in ((1.0, .92), (1.6, 1.02), (1.95, 1.0), (2.55, .80), (2.90, .52), (2.98, 0))]
prism(half[:-1]+[(0, 2.98)]+[(-z, y) for z, y in half[:-1][::-1]], x(A1)-.01, x(A1)+.01, 'lining', axis='x', b=0)
with at(x(7.55), FLOOR+.02, .62): lathe([(.13, 0), (.11, .10), (.17, .30), (.19, .38), (.185, .41), (.0, .41)], 'ceramic', 'y', 0, 0, 0, 22); lathe([(.19, .41), (.195, .43), (.15, .435), (.0, .435)], 'dark', 'y', 0, 0, 0, 22); pad(-.19, .19, .30, .80, .20, .34, 'ceramic', .03)
pad(x(7.28), x(A0), FLOOR+.72, FLOOR+.80, .50, .98, 'marble', .02); lathe([(.12, .80), (.135, .86), (.125, .86), (.0, .815)], 'ceramic', 'y', x(7.13), FLOOR, .70, 18, cap=False); hose([(x(7.13), FLOOR+.80, .88), (x(7.13), FLOOR+.98, .88), (x(7.13), FLOOR+.98, .78), (x(7.13), FLOOR+.94, .77)], .010, 'gold')
box(x(7.27), x(7.02), FLOOR+.02, FLOOR+.72, .55, .96, 'walnut', .008)
box(x(7.98), x(7.02), 2.42, 2.445, -.86, -.45, 'walnut', .004); cyl((x(7.98), 2.34, -.66), (x(7.02), 2.34, -.66), .012, 'gold'); box(x(7.98), x(7.02), FLOOR+.0, FLOOR+.22, -.95, -.45, 'walnut', .008)
for i in range(9):
    X = 7.12+i*.095; hose([(x(X), 2.352, -.66), (x(X), 2.30, -.66), (x(X), 2.26, -.80), (x(X), 2.26, -.52), (x(X), 2.30, -.66)], .005, 'gold', 5, 1)
    if i % 2 == 0: loft([[(x(X)-t, y, -.66-w), (x(X)+t, y, -.66-w), (x(X)+t, y, -.66+w), (x(X)-t, y, -.66+w)] for y, w, t in ((1.42, .17, .022), (2.10, .16, .02), (2.27, .11, .014))], ('navyleather', 'lining', 'walnut')[i//2 % 3], b=.01)
box(x(A2), x(A1+.02), 1.28, 1.31, -.62, .62, 'panel', .004)
for z, h, l, m in ((-.36, .34, .44, 'case'), (.05, .42, .38, 'navyleather'), (.42, .30, .46, 'case')):
    pad(x(8.12+l), x(8.12), 1.312, 1.312+h, z-.15, z+.15, m, .03); box(x(8.12)-.02, x(8.12)+.012, 1.312+h*.45, 1.312+h*.55, z-.06, z+.06, 'gold', .005)
    for q in (-.09, .09): box(x(8.12+l)-.003, x(8.12)+.004, 1.312+.02, 1.312+h+.004, z+q-.012, z+q+.012, 'gold', .002)
# (over the basin a mirror between two lines of light; a towel on its gold rail, the paper, a grip by the seat, a walnut dado with its gold line, a line of light under the roof)
M0 = x(X1)-.012
box(M0-.010, M0, 1.86, 2.42, .44, .84, 'gold', .003); box(M0-.0115, M0-.010, 1.87, 2.41, .45, .83, 'steel', 0)
for z in (.415, .865): box(M0-.014, M0, 1.88, 2.40, z-.008, z+.008, 'warm', .002)
M1 = x(A1)+.01
hose([(M1, 1.90, .28), (M1+.05, 1.90, .28), (M1+.05, 1.90, -.06), (M1, 1.90, -.06)], .008, 'gold', 6, 2); loft([[(M1+.036, y, .23), (M1+.064, y, .23), (M1+.064, y, -.01), (M1+.036, y, -.01)] for y in (1.46, 1.70, 1.895, 1.915)], 'ceramic', b=.006)
hose([(M1, 1.62, .90), (M1+.045, 1.62, .90), (M1+.045, 1.62, .78)], .006, 'gold', 6, 2); cyl((M1+.045, 1.62, .89), (M1+.045, 1.62, .79), .045, 'ceramic', None, 14)
box(M1, M1+.012, FLOOR+.05, 1.34, -.90, .90, 'walnut', .003); box(M1, M1+.016, 1.34, 1.352, -.90, .90, 'gold', .002); box(M1, M1+.03, 2.50, 2.512, -.74, .74, 'walnut', .003); box(M1+.004, M1+.024, 2.514, 2.520, -.72, .72, 'warm', 0)
import cabinbake; cabinbake.run(cab)      # (its surfaces, its light worked out beforehand, the file)
