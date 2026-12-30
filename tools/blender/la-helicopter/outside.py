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
skin = Skin(LINES, EVERY[::2]+EVERY[-1:] if FAR else EVERY, 1)
for q in skin.F:      # (light and dark by facet, as drawn: the hood's flank and the back's upper planes are the lighter sapphire)
    X = sum(v[0] for v in q[0])/len(q[0]); q[1]['m'] = 'sapphire' if (q[1]['k'] == 3 and X < 3) or (q[1]['k'] in (4, 5) and X > 6.1) else 'carbon' if q[1]['k'] < 3 and X < 2.6 else 'lacquer'
GOLD = dict(m='gold', up=.012, g='gold'); SLIM = dict(m='gold', up=.010, g='gold')
both_ = lambda f: [f(k) for k in (skin,)]
# --- the canopy: one smoked glass from the hood over the roof, a slim rib along its middle, slim gold round it ---
skin.frame(WIND, .034, **SLIM); skin.cut(WIND, m='smoked', up=-.010, g='glass', wall='carbon')
skin.cut([(.5, -.022), (3.6, -.022), (3.6, .022), (.5, .022)], top=True, m='carbon', up=.004, g='rib', where=lambda P, t: t['k'] == 6 and t['m'] == 'smoked')
# --- its broad gold frame: from the lamps up between canopy and side window, round the window and slim down its back ---
GF = [(1.44, 1.355), (2.36, 1.83), (2.45, 1.91), (2.90, 2.56), (3.30, 2.735), (3.50, 2.79), (3.53, 2.64), (3.43, 2.33), (3.14, 1.96), (2.70, 1.62), (2.42, 1.52), (2.09, 1.45)]
skin.cut(GF, m='gold', up=.022, g='goldframe', wall='gold')
skin.band([(2.56, 1.95), (2.98, 2.51), (3.40, 2.69)], .012, m='dark', up=.012, g='groove', where=lambda P, t: t.get('g') == 'goldframe')
skin.cut(COCK, m='smoked', up=-.012, g='glass', wall='gold')
LAMP = [(1.56, 1.40), (2.31, 1.775), (2.25, 1.64), (2.03, 1.525)]
skin.cut(LAMP, m='dark', up=-.030, g='lampbed', wall='dark')
for i in range(6 if not FAR else 1): X = 1.62+i*.105; w = .075 if not FAR else .55; skin.cut([(X, 1.36), (X+w, 1.36), (X+w+.10, 1.80), (X+.10, 1.80)], m='headlamp', up=-.012, g='lamp', wall='dark', where=lambda P, t: t.get('g') == 'lampbed')
L2 = [(1.19, 1.215), (1.50, 1.385), (1.535, 1.355), (1.36, 1.245)]; skin.frame(L2, .016, **SLIM); skin.cut(L2, m='headlamp', up=-.010, g='lamp2', wall='dark')
L3 = [(1.20, 1.45), (1.24, 1.505), (1.53, 1.675), (1.50, 1.575)]; skin.cut(L3, m='dark', up=-.022, g='slot', wall='carbon'); skin.cut([(1.255, 1.455), (1.33, 1.50), (1.36, 1.565), (1.28, 1.52)], m='headlamp', up=-.006, g='slotlamp', wall='gold')
# --- the nose's sharp gold edge over the dark chin; the bronze plate that ends it ---
skin.band([(.02, 1.098), (.2, 1.052), (.4, 1.014), (.9, 1.004), (1.4, 1.034), (1.70, 1.094)], [.020, .026, .030, .034, .036, .034], **{**SLIM, 'up': .014})
skin.cut([(1.41, 1.05), (1.72, 1.105), (1.70, .84), (1.56, .80)], m='bronze', up=.020, g='chinplate', wall='gold')
# --- the gold line aft of the door and along the boom ---
skin.band([(6.12, 2.30), (6.9, 2.37), (8.1, 2.36), (9.3, 2.33), (10.4, 2.30), (11.4, 2.36), (12.6, 2.41)], [.05, .075, .08, .085, .085, .07, .05], **GOLD)
skin.cut([(6.74, 2.06), (7.02, 2.20), (7.10, 2.03)], m='bronze', up=.008, g='emblem', wall='gold')
left = Skin.__new__(Skin); left.L = skin.L; left.F = [[list(p), dict(t)] for p, t in skin.F]
for k, side in ((skin, 1), (left, -1)):
    k.cut(grow(SECOND, .03), m=None, deep=0, g='hole'); k.frame(REARW, .035, **SLIM); k.cut(REARW, m='smoked', up=-.012, g='glass', wall='carbon')
    p = 'door' if side < 0 and not FAR else None
    k.frame(grow(DOOR, .004), .012, m='dark', up=-.02, g='gap', wall='dark')
    k.cut(DOOR, part=p, g='door', up=0)
    k.band([(4.68, 2.02), (5.2, 2.09), (6.12, 2.05)], .062, part=p, **{**GOLD, 'g': 'doorgold'}, where=lambda P, t: t.get('g') == 'door')
    k.frame(DOORW, .05, part=p, **{**GOLD, 'g': 'doorgold'}); k.cut(DOORW, part=p, m='smoked', up=-.012, g='doorglass', wall='gold')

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
skin.build(1); left.build(-1)

# --- the shield: a raised armour of flat planes from behind the canopy down to the sill, a dark gap all round, a gold sweep across it, the second window in it ---
S = dict(a=(2.05, 1.08, 1.11), a2=(2.00, .66, .99), b=(2.47, 1.02, 1.21), b2=(2.62, .94, 1.215), d0=(2.18, .59, 1.05), d1=(2.38, .59, 1.075), e=(2.50, 1.44, 1.24), f=(3.07, 1.89, 1.315), g=(3.50, 2.34, 1.25), h=(3.63, 2.66, 1.155),
         c1=(2.66, 1.36, 1.315), c2=(3.56, 1.80, 1.425), c3=(3.70, 2.26, 1.315), i=(3.74, 2.77, 1.11), j=(4.38, 2.85, 1.045), k=(4.60, 2.75, 1.10), l=(4.665, 2.40, 1.275),
         g1=(3.90, 2.14, 1.355), g2=(4.58, 2.40, 1.265), g3=(4.53, 2.66, 1.145), g4=(4.36, 2.73, 1.10), g5=(3.94, 2.59, 1.185), l2=(4.665, 2.33, 1.30), m1=(3.92, 1.99, 1.395),
         s1=(2.97, 1.31, 1.365), s2=(3.60, 1.65, 1.445), s3=(4.67, 2.10, 1.385), t1=(3.02, 1.21, 1.365), t2=(3.64, 1.50, 1.455), t3=(4.675, 1.95, 1.425),
         w=(3.30, .98, 1.33), u1=(3.00, .70, 1.17), u2=(3.42, .69, 1.17), u3=(3.95, .69, 1.13), v1=(4.60, 1.20, 1.36), v2=(4.58, 1.09, 1.31), n1=(3.62, 1.71, 1.44), n3=(4.67, 2.15, 1.37))
def armour(side, FAR=False):
    plates(S, [('a e c1 b'.split(), 'sapphire'), ('b c1 s1'.split(), 'sapphire'), ('e f g c2 c1'.split(), 'sapphire'), ('c1 c2 n1 s2 s1'.split(), 'sapphire'), ('g h c3 c2'.split(), 'sapphire'),
               ('a b d0 a2'.split(), 'lacquer'), ('b s1 t1 b2'.split(), 'lacquer'), ('b b2 d1 d0'.split(), 'lacquer'), ('s1 s2 t2 t1'.split(), 'lacquer'), ('s2 n1 n3 s3'.split(), 'lacquer'), ('s2 s3 t3 t2'.split(), 'lacquer'),
               ('c3 h i g5 g1 c2'.split(), 'lacquer'), ('i j g4 g5'.split(), 'lacquer'), ('j k g3 g4'.split(), 'lacquer'), ('k l g2 g3'.split(), 'lacquer'), ('c2 g1 g2 l l2 m1'.split(), 'lacquer'),
               ('c2 m1 l2 n3 n1'.split(), 'sapphire'), ('d1 b2 t1 u1'.split(), 'lacquer'), ('u1 t1 t2 w'.split(), 'lacquer'), ('w t2 t3 v1'.split(), 'lacquer'), ('u1 w v1 u2'.split(), 'lacquer'), ('u2 v1 v2 u3'.split(), 'sapphire')], side, deep=.17, wall='carbon')
    for F in (['b s1 t1 b2', 'b b2 d1 d0', 's1 s2 t2 t1', 's2 s3 t3 t2'], ['c3 h i g5 g1 c2', 'i j g4 g5', 'j k g3 g4', 'c2 g1 g2 l l2 m1']): plates(S, [(f.split(), 'gold') for f in F], side, deep=.03, wall='gold', up=.017)
    plates(S, [('g1 g2 g3 g4 g5'.split(), GL)], side, deep=.004, wall='dark', up=.004)
    # (the light plane that runs in before it, over the dark recess)
    Q = dict(a=(1.66, 1.10, .91), b=(1.79, 1.31, .985), c=(2.39, 1.46, 1.125), d=(2.66, 1.635, 1.17), e=(2.44, 1.38, 1.13), f=(1.90, 1.13, .99)); plates(Q, [('a b f'.split(), 'sapphire'), ('b c e f'.split(), 'sapphire'), ('c d e'.split(), 'sapphire')], side, deep=.08)
for s in (1, -1): armour(s)


# --- the rotor's fairing: it sweeps up from the roof to a flat deck under the hub, a gold swoosh along it; two wedges aft of it over the exhausts ---
cw = [(lambda X: crown(X)-.12, curve((2.75, .05), (3.2, .52), (4.0, .84), (5.4, .90), (7, .86), (8.6, .62), (9.6, .36), (10.3, .12)), 0),
      (curve((2.75, 2.88), (3.6, 3.14), (4.3, 3.34), (5.2, 3.46), (6.8, 3.46), (7.8, 3.34), (9, 3.08), (10.3, 2.86)), curve((2.75, .03), (3.6, .40), (4.3, .56), (5.2, .63), (7, .62), (8, .46), (9.4, .2), (10.3, .04)), -.03),
      (curve((2.75, 2.90), (3.6, 3.25), (4.15, 3.60), (4.45, 3.72), (6, 3.80), (7.3, 3.88), (7.5, 3.82), (7.85, 3.50), (9, 3.14), (10.3, 2.87)), curve((2.75, .02), (3.6, .22), (4.2, .36), (4.6, .45), (6, .50), (7.2, .44), (7.55, .32), (8.2, .2), (10.3, .02)), 0),
      (curve((2.75, 2.91), (3.6, 3.28), (4.15, 3.66), (4.45, 3.77), (6, 3.86), (7.3, 3.94), (7.5, 3.86), (7.85, 3.53), (9, 3.17), (10.3, 2.88)), zero, 0)]
C1 = Skin(cw, [2.75, 3.0, 3.3, 3.6, 3.9, 4.15, 4.3, 4.45, 4.7, 5.2, 5.7, 6.2, 6.8, 7.3, 7.42, 7.5, 7.68, 7.85, 8.2, 8.6, 9, 9.5, 10.3], 1 if FAR else 3)
C1.cut([(3.62, 3.17), (3.80, 3.22), (4.22, 3.56), (4.10, 3.52)], m='dark', up=-.05, g='in', wall='carbon')
C1.cut([(4.55, 3.10), (5.45, 3.50), (6.35, 3.62), (7.05, 3.58), (6.4, 3.50), (5.75, 3.40), (4.82, 3.10)], **{**GOLD, 'up': .018, 'g': 'swoosh'})
C1.cut([(4.45, 3.40), (4.47, 3.70), (7.25, 3.86), (7.25, 3.62), (6.35, 3.66), (5.4, 3.55)], m='sapphire', up=0, g='upper', where=lambda P, t: t.get('g') is None)
C1.build(1); C1.build(-1)
for s in both():
    loft([[(MAST-X, y, z) for y, z in q] for X, q in ((5.75, ((3.30, .70), (3.28, .78), (3.10, .86), (3.08, .60))), (7.00, ((3.44, .52), (3.52, .80), (3.12, .93), (3.02, .52))), (7.95, ((3.50, .30), (3.70, .76), (3.12, .88), (3.00, .36))), (8.12, ((3.40, .30), (3.54, .72), (3.06, .82), (2.98, .36))))], 'sapphire', b=0)
    loft([[(MAST-X, y+dy, z+dz) for dy, dz in ((.012, -.02), (.012, .014), (-.03, .020), (-.03, -.02))] for X, y, z in ((5.85, 3.30, .775), (7.00, 3.525, .80), (7.96, 3.705, .76))], 'gold')
    box(MAST-5.92, MAST-5.74, 3.12, 3.27, .74, .885, 'dark', .01)      # (the intake's mouth at its front)
    prism([(MAST-2.55, 0), (MAST-3.15, -.06), (MAST-3.25, .14), (MAST-2.80, .12)], 0, .01, 'dark') if False else None
SEG = 14 if FAR else 28
for _ in both():      # the two exhausts, their round ends turned out and back
    a, b = Vector((MAST-7.9, 3.24, .56)), Vector((MAST-8.75, 3.26, .70)); d = (b-a).normalized()
    cyl(a, b, .21, 'lacquer', .20, SEG); cyl(b-d*.02, b+d*.05, .215, 'gold', .215, SEG); cyl(b+d*.0502, b+d*.051, .175, 'dark', None, SEG)
    if not FAR: cyl(b+d*.03, b+d*.07, .178, 'steel', .170, SEG, cap=False); cyl(b+d*.052, b+d*.064, .07, 'steel', .02, 16)
# the shoulders behind the cabin: a faceted scoop each side
for s in (1, -1): plates(dict(a=(7.96, 2.08, 1.20), b=(8.30, 2.42, 1.07), c=(9.45, 2.585, .76), d=(10.05, 2.27, .60), e=(8.62, 1.93, 1.09), f=(8.42, 2.17, 1.185)), [('a b f'.split(), 'lacquer'), ('b c d f'.split(), 'sapphire'), ('a f e'.split(), 'lacquer'), ('f d e'.split(), 'lacquer')], s, deep=.22)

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
    for i in range(n if not FAR else max(1, n//2)):
        t = (i+.6)/(n+.2)
        for q in (.34, .68)[:1 if n < 6 else 2]: p = a.lerp(b, t+(.04 if q > .5 else 0)).lerp(d.lerp(c, t+(.04 if q > .5 else 0)), q); ball(p.x, p.y, p.z, .021, 'glow', 8 if not FAR else 5)
def raw_side(m, F): raw('body', m, F, SIDE[0])
SIDE = [1]
for s in both():
    SIDE[0] = s
    slab([(2.10, .92), (2.55, 1.24), (3.98, 1.40), (4.42, 1.22), (4.42, .90)], .645, .690, 'lacquer', (0, 1, 2))
    lamps_([(2.45, .635, 1.08), (4.05, .640, 1.27), (4.05, .52, 1.30), (2.45, .52, 1.12)], 7)
    slab([(1.50, .96), (2.10, 1.38), (3.35, 1.56), (3.98, 1.34), (4.10, .92)], .470, .520, 'lacquer', (0, 1, 2)); box(MAST-4.0, MAST-2.2, .50, .66, .70, 1.06, 'carbon', .01)
    # (the second gold-edged lip, under the chin's bronze plate)
    loft([[(MAST-X, y, z) for y, z in q] for X, q in ((1.36, ((.80, .40), (.80, .66), (.70, .64), (.70, .40))), (1.56, ((.84, .45), (.84, .79), (.66, .74), (.66, .45))), (2.12, ((.80, .60), (.80, .95), (.67, .93), (.67, .60))))], 'carbon', b=0)
    hose([(MAST-1.36, .70, .645), (MAST-1.56, .66, .745), (MAST-2.12, .67, .935)], .014, 'gold', 5 if not FAR else 4, 1)
    # behind the door: a gold-edged blade and two fields of blue lamps over it
    slab([(5.70, .95), (5.86, 1.26), (6.35, 1.36), (7.0, 1.30), (7.1, .90)], .600, .640, 'lacquer', (0, 1, 2)); box(MAST-7.0, MAST-5.75, .61, .80, .80, 1.05, 'carbon', .01)
    lamps_([(5.72, .93, 1.12), (6.18, 1.00, 1.18), (6.22, .65, 1.27), (5.80, .65, 1.22)], 6)
    lamps_([(6.40, 1.02, 1.26), (7.12, .92, 1.34), (7.05, .65, 1.36), (6.40, .65, 1.32)], 6)
    loft([[(MAST-X, y, z) for y, z in ((1.12, 1.10), (1.10, zz+.02), (.93, zz-.01), (.64, zz+.045), (.62, .90))] for X, zz in ((6.27, 1.24), (6.36, 1.28))], 'lacquer', b=0)
    # the fixed step under the door: a gold-edged box with three open vents as drawn; its top is the last tread but one
    HB = [(1.02, .725), (1.02, .515), (1.25, .515), (1.29, .555), (1.29, .705), (1.27, .725)]
    loft([[(MAST-X, .60+(y-.60)*k+(.02 if k < 1 else 0), 1.02+(z-1.02)*q) for z, y in HB] for X, k, q in ((4.30, .35, .35), (4.62, 1, 1), (5.72, 1, 1), (5.98, .5, .35))], 'carbon', b=0)
    for i in range(3 if not FAR else 0):
        X = 4.68+i*.34; loft([[(MAST-(X+dx), y, z) for dx, y in ((.03, .705), (.31, .705), (.35, .54), (.07, .54))] for z in (1.286, 1.293)], 'dark', b=0); loft([[(MAST-(X+dx), y, z) for dx, y in ((.31, .712), (.335, .712), (.375, .535), (.35, .535))] for z in (1.28, 1.302)], 'gold')
        loft([[(MAST-(X+dx), y, z) for dx, y in ((.09, .66), (.24, .69), (.27, .60), (.13, .56))] for z in (1.291, 1.297)], 'carbon', b=0)
    for a, b in (((4.60, .725), (5.74, .725)), ((4.64, .53), (5.78, .53)), ((4.28, .665), (4.61, .724)), ((4.28, .650), (4.65, .53))): z0, z1 = (1.10 if a[0] < 4.5 else 1.285), 1.285; loft([[(MAST-p[0], p[1]+dy, z+dz) for dy, dz in ((-.013, -.01), (.013 if p[1] < .7 else .004, -.01), (.013 if p[1] < .7 else .004, .017), (-.013, .017))] for p, z in ((a, z0), (b, z1))], 'gold')
    if not FAR: box(MAST-5.66, MAST-4.70, .722, .729, 1.13, 1.255, 'dark', .002)
    # the stub: a wedge that stands out over the wheels, its gold edge from high on the body down its front to its tip and back along its foot
    root = [(6.62, .66), (6.36, 1.20), (6.98, 1.56), (8.45, 1.72), (8.96, 1.10), (8.90, .66)]; half = [(7.02, .650), (6.62, 1.21), (7.05, 1.47), (8.10, 1.42), (8.90, .95), (8.88, .650)]; tip = [(7.46, .640), (6.93, 1.17), (7.16, 1.33), (7.66, 1.10), (8.78, .80), (8.82, .640)]
    zr, zh, zt = (1.02, 1.12, 1.02, .82, .80, .86), (1.46, 1.44, 1.32, 1.26, 1.38, 1.46), (1.86, 1.70, 1.62, 1.69, 1.80, 1.86)
    loft([[(MAST-X, y, z) for (X, y), z in zip(P, Z)] for P, Z in ((root, zr), (half, zh), (tip, zt))], 'lacquer', b=0)
    if s: raw_side('sapphire', [([Vector((MAST-tip[i][0], tip[i][1]-.012 if i else tip[i][1]+.02, zt[i]+.006)) for i in I], [Vector((.1, .25, 1)).normalized()]*len(I)) for I in ((1, 2, 3, 0), (3, 4, 5, 0))])
    def ribbon(P, w):      # [(X, y, z)], w: which way it is broad
        loft([[(MAST-p[0], p[1], p[2]), (MAST-(p[0]+q[0]), p[1]+q[1], p[2]+q[2]), (MAST-(p[0]+q[0]), p[1]+q[1], p[2]+q[2]-.05), (MAST-p[0], p[1], p[2]-.05)] for p, q in zip(P, w)], 'gold')
    ribbon([(8.40, 1.93, 1.13), (6.42, 1.235, 1.325), (6.90, 1.20, 1.725)], [(.30, -.05, -.05), (.24, .10, -.01), (.10, .12, -.02)]); ribbon([(6.90, 1.20, 1.725), (7.44, .635, 1.885)], [(.10, .06, .005), (.12, .02, .003)]); ribbon([(7.44, .628, 1.885), (8.86, .628, 1.885)], [(.02, .045, .0), (.0, .045, -.005)])
    if not FAR:
        box(MAST-8.38, MAST-7.22, .628, .646, 1.15, 1.76, 'dark', .004)      # (the wheels' bay)
        ball(MAST-7.70, .80, 1.85, .035, 'navgreen' if s > 0 else 'navred', 10)

# (the nose: gold plate before the glass, lamps under the chin, the landing light)
with at(MAST-1.06, 1.845, 0, rz=-35): box(-.15, .13, -.020, .016, -.085, .085, 'gold', .008)
if not FAR:
    for s in both():
        with at(MAST-.58, .93, .20, ry=-22, rz=-18): box(-.03, .05, -.045, .045, -.09, .09, 'carbon', .012); box(.045, .056, -.032, .032, -.076, .076, 'headlamp', .006)
        ball(MAST-.92, .845, .33, .026, 'glow', 8); ball(MAST-1.10, .80, .38, .022, 'glow', 8)
    cyl((MAST-6.6, .60, 0), (MAST-6.6, .55, 0), .05, 'navred', .035)      # (the beacon below)
    # letters on the boom, gold, as on the drawing (its scribble says nothing)
    for s in (1, -1):
        X, y = 10.75, 2.10; z = on_skin(LINES, X, y); up = math.degrees(math.atan2(on_skin(LINES, X, y+.1)-on_skin(LINES, X, y-.1), .2)); yaw = math.degrees(math.atan2(on_skin(LINES, X-.4, y)-on_skin(LINES, X+.4, y), .8))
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
