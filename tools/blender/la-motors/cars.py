# Pacific Motors' cars (js/lamotors.js): four in the showroom one can look and sit in, six kinds on the lot.
# blender -b -P tools/blender/la-motors/cars.py -- show-suv show-sedan show-coupe show-pickup lot-a lot-b      ->  assets/models/la-motors/<name>.glb
# No maker's car and no maker's badge: shapes of their own at the published size of their class (metres: length, width, height, wheelbase, tyre):
#   sedan 4.88 1.84 1.45 2.83 .69 (Toyota Camry)   suv 4.60 1.86 1.69 2.69 .73 (Toyota RAV4)   coupe 4.79 1.92 1.38 2.72 .69 (Ford Mustang)
#   pickup 5.89 2.03 1.96 3.68 .80 (Ford F-150)    hatch 4.37 1.79 1.44 2.64 .64 (Toyota Corolla hatchback)    van 5.18 1.99 1.78 3.06 .71 (Toyota Sienna)
# What stands in the file, the look est. from pictures: seat cushions .30 to .33 over the floor, wheel .37 across, screens, belts' posts.
# Parts of show-*.glb: Body, Wheel, and in the suv Door (the driver's, left, on its hinge). Parts of lot-a.glb and lot-b.glb: Paint_<kind>, Rest_<kind> (its wheels too).
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'la-vehicles'))
from carkit import *
import look
FOLDER = 'la-motors'; SG = 'ShowGlass'
colour(SG, 0x9fb7c9, .3, .05); colour('knob_line', 0xb9b4aa, 0, .9); colour('knob_mat', 0x14161a, 0, .95); colour('knob_wood', 0x6b4a30, 0, .45)
SEATS = dict(sedan=(0xb08a63, 0x8f6d4c), suv=(0x4a4f57, 0x5d636c), coupe=(0x7d1f22, 0x24262a), pickup=(0x6a4a34, 0x54392a))
# l half length, w half width, a axles, r tyre, sill, belt, hood (at the cowl), drop (nose under it), cowl, ws (windscreen's top), back (rear glass: foot, top), roof (its edge), rw (roof's half width),
# J doors' joints, post dark posts, cp where the last post begins; fl front lamps (y0, y1, climb, from z), rl rear lamps, gr grille, it intake, bl how blunt nose and tail are
K = dict(
 sedan=dict(l=2.42, w=.915, a=(1.42, -1.41), r=.345, sill=.20, belt=.93, hood=.93, drop=.20, cowl=1.30, ws=.44, back=(-1.80, -1.14), st=1, roof=1.392, crown=.052, rw=.63, J=(.93, -.08, -.985), post=(-.045,), cp=-1.02, fl=(.60, .665, .075, .46), rl=(.70, .80, .30), gr=(.44, .60, .46), it=(.27, .37, .56), bl=(1, 1), sp=5),
 suv=dict(l=2.30, w=.925, a=(1.36, -1.33), r=.365, sill=.27, belt=1.06, hood=1.08, drop=.13, cowl=1.20, ws=.46, back=(-2.12, -1.90), st=.45, roof=1.625, crown=.05, rw=.665, J=(.86, -.13, -1.02), post=(-.10, -1.10), cp=-1.72, fl=(.835, .915, .04, .50), rl=(.86, 1.00, .42), gr=(.58, .835, .50), it=(.36, .47, .60), bl=(.62, .5), sp=5, clad=.42),
 coupe=dict(l=2.395, w=.955, a=(1.38, -1.34), r=.345, sill=.18, belt=.905, hood=.91, drop=.17, cowl=.95, ws=.20, back=(-1.92, -.98), st=1.05, roof=1.325, crown=.045, rw=.61, J=(.64, -.62), post=(-.62,), cp=-.90, fl=(.62, .675, .05, .40), rl=(.70, .78, 0), gr=(.40, .56, .62), it=(.25, .34, .62), bl=(1.05, 1), sp=7),
 pickup=dict(l=2.91, w=1.0, a=(1.84, -1.84), r=.40, sill=.42, belt=1.165, hood=1.15, drop=.10, cowl=1.42, ws=.80, back=(-.535, -.40), st=.35, roof=1.895, crown=.055, rw=.70, J=(1.10, .20, -.50), post=(.235,), cp=-.36, fl=(.86, 1.00, 0, .66), rl=(.80, 1.12, .815), gr=(.66, 1.02, .64), it=(.50, .58, .70), bl=(.45, .22), sp=6, bed=-.575),
 hatch=dict(l=2.185, w=.895, a=(1.30, -1.34), r=.325, sill=.19, belt=.93, hood=.93, drop=.18, cowl=1.17, ws=.36, back=(-1.99, -1.55), st=.6, roof=1.385, crown=.05, rw=.62, J=(.80, -.17, -1.02), post=(-.14,), cp=-1.20, fl=(.63, .71, .08, .42), rl=(.74, .87, .44), gr=(.46, .60, .30), it=(.26, .40, .62), bl=(.95, .65), sp=5),
 van=dict(l=2.59, w=.985, a=(1.62, -1.44), r=.355, sill=.20, belt=.99, hood=1.0, drop=.22, cowl=1.62, ws=.72, back=(-2.42, -2.22), st=.42, roof=1.715, crown=.05, rw=.71, J=(1.08, .12, -1.02), post=(.16, -1.02), cp=-2.05, fl=(.70, .77, .10, .46), rl=(.86, 1.02, .50), gr=(.42, .66, .56), it=(.26, .37, .60), bl=(.85, .5), sp=5, slide=1))
NOSE = [(.005, 0), (.009, .22), (.020, .430), (.022, .445), (.045, .585), (.049, .600), (.091, .716), (.100, .732), (.16, .800), (.25, .858), (.34, .886), (.42, .899)]
TAIL = [(.38, .899), (.29, .886), (.19, .850), (.11, .795), (.055, .712), (.030, .585), (.028, .570), (.018, .445), (.017, .430), (.007, .22), (0, 0)]


def car(n, show=False, marks=None):
    c = K[n]; l, w, (AF, AB), R, SILL = c['l'], c['w'], c['a'], c['r'], c['sill']; kz = w/.906; GL = SG if show else G; XB = c.get('bed'); door_ = show and n == 'suv'; J = c['J']; clad = c.get('clad', 0)
    F = [(l - x*c['bl'][0], z*kz) for x, z in NOSE]; B = [(-l + x*c['bl'][1], z*kz) for x, z in TAIL]; fx, bx = l - .42*c['bl'][0], -l + .38*c['bl'][1]
    belt, hood, cowl = c['belt'], c['hood'], c['cowl']; xe, xt = c['back']; st0 = c['st']; ci1, ci0 = cowl - .27, xe + .22*st0 + .03
    xs = [x + d for x in J for d in (0, -.009)] + [cowl - .13, (J[0]+J[1])/2, (J[1]+J[-1])/2, fx - .10, bx + .08, ci1] + ([ci0] if XB is None else [XB, XB - .014, -2.5])
    if door_: xs = [x for x in xs if abs(x - J[1] - .0) > .02] + [J[1], J[1] + .006, J[0] - .006]
    outl = outline(F, xs, (AF, AB), R, .055, SILL, w, B, 11 if show else 6, SILL + .02 if not XB else .56, SILL + .04 if not XB else .56); H1 = cowl - .30
    def crest(x, z):
        h = max(0, (x - H1)/(l - H1)); y = belt + (hood - belt)*min(1, max(0, (x - H1 + .3)/.3)) - c['drop']*(.5*h**2 + .5*h**6)
        if XB is not None: return y if x > XB else 1.235
        return y + (.012*max(0, -x - .9) if xe > -1.95 else 0) - (.3*(x + l - .2)**2 if x < -l + .2 else 0)
    wide = lambda x: x > (XB if XB is not None else -9)
    line = (SILL + .24, SILL + .26, SILL + .35, SILL + .37)      # (a crease pressed along the doors)
    inset = lambda y, x: .045*max(0, (SILL + .16 - y)/.16)**1.5 + .030*max(0, (y - belt + .31)/.31)**2 + (.045*max(0, (y - crest(x, 0) + .05)/.05)**2 if wide(x) else 0) + (.012 if show and line[0] < y < line[3] and abs(x) < fx - .05 else 0)
    f0, f1, climb, fz = c['fl']; r0, r1, rz = c['rl']; g0, g1, gz = c['gr']; i0, i1, iz = c['it']; reach = .39*c['bl'][0]; e = .009
    t = lambda x: min(1, max(0, (l - .01 - x)/reach)); lb = lambda x: f0 + climb*.75*t(x) if x > 0 else r0; lt = lambda x: f1 + climb*t(x) if x > 0 else r1; mid = lambda x: (lb(x) + lt(x))/2
    isdoor = lambda x, y: door_ and SIDE[0] < 0 and J[1] < x < J[0] and y > SILL + .02
    def kind(x, y, z):
        if isdoor(x, y): return None
        if x > fx:
            if i0 < y < i1 and z < iz*kz: return T
            if g0 < y < g1 and z < gz*kz: return T
            if lb(x) < y < lt(x) and z > fz*kz - .02:
                if RAW[0] < l - .34*c['bl'][0]: return P
                if y < lb(x) + e or y > lt(x) - e or z < fz*kz: return T
                return 'HeadLamp' if RAW[0] > l - .25*c['bl'][0] else 'lamp_amber'
            if g1 <= lb(x) and x > l - .10 and y > crest(x, 0): return D
        elif x < bx:
            if z > rz*kz - .015 and r0 < y < r1:
                if RAW[0] > -l + .27*c['bl'][1]: return P
                if y < r0 + e or y > r1 - e or z < rz*kz: return T
                return 'lamp_white' if .46*kz < z < .60*kz and y < mid(x) and not XB else 'BrakeLamp'
            if y < SILL + .14 and z < .70*kz: return T
            if not XB and y > r1 + .02 and y < r1 + .03 and z < .72: return D
        elif XB is not None and XB - .013 < x < XB + .001: return D
        elif y > SILL + .10 and J[-1] - .01 < x < J[0]:
            if any(q - .010 < x < q + .001 for q in J) or y < SILL + .109: return D
        return P
    Y = sorted({SILL + .02, SILL + .10, SILL + .109, SILL + .14, *(line if show else line[1:2]), i0, i1, g0, g1, r1 + .02, r1 + .03, *([clad] if clad else [])}); Y = [y for y in Y if not any(callable(q) for q in [y])]
    lamps_ = [(f0 + r0)/2, lb, lambda x: lb(x) + e, mid, lambda x: lt(x) - e, lt]; Y = [y for y in Y if y < belt - .03]
    # (rows that climb with the lamps stand between those that lie level: put in where they belong at the nose and at the tail)
    def rows():
        L = [(y, y) for y in Y]; out = []; n_ = len(Y) + 5
        for k in range(n_): out.append(lambda x, k=k: sorted([y for y in Y] + [f(x) for f in lamps_[1:]])[k])
        return out
    E = skin(outl, rows(), crest, inset, kind, roll=(.05, .032, .014) if show else (.05, .02))
    sf, so = (.865, .877)
    onto = lambda x: door_ and SIDE[0] < 0 and J[1] < x < J[0]
    def lid(x, f):
        if XB is not None and x < XB + .002: return None
        if show and ci0 < x < ci1 and f < sf: return None
        if onto(x) and f > sf - .001: return None
        if ci1 < x < cowl - .13 and f < .66: return D
        shut = xe > -1.95 and XB is None and x < xe + .06      # (a boot of its own)
        return D if sf < f < so and (cowl - .28 < x < fx + .32 or shut) or f < so and l - .10 < x < l - .088 else P
    deck(E, .045 if not XB else .03, (0, .35, .65, sf, so, 1) if show else (0, .5, sf, so, 1), lid)
    # the house
    s_ = [(J[1] if door_ and i == 0 else p, True) for i, p in enumerate(c['post'])]; rr = c['rw']/.63; a0, a1 = cowl - .315, c['ws'] - .175; z1, z2 = xe + .78*st0, xt + .36*st0; cp = c['cp']
    top = lambda x: a1 + (x - a0)/(cp - a0)*(z2 - a1)
    Q = [(cowl, 0, c['ws'], 0, GL), (cowl-.03, .24, c['ws']-.013, .20, GL), (cowl-.08, .46, c['ws']-.04, .39, GL), (cowl-.20, .715, c['ws']-.125, .570, P), (a0, .785, a1, .607, 'side' if door_ else GL)]
    for p, _ in s_: Q += [(p, .803, top(p), .627, T if not door_ or p != J[1] else P), (p - .08, .803, top(p) - .07, .627, GL)]
    Q += [(cp, .790, z2, .615, P), (xe + .30*st0 + .02, .745, xt + .15*st0 + .005, .575, GL), (xe + .10*st0, .46, xt + .045*st0, .39, GL), (xe + .03*st0, .24, xt + .01*st0, .20, GL), (xe, 0, xt, 0, GL)]
    if n == 'coupe': Q = [q for q in Q if q[4] != T or q[0] > -.7]
    kb = min(kz, (w - .10)/.803) if n != 'van' else 1.10; Q = [(a, z*kb, b, y*rr, m) for a, z, b, y, m in Q]; Q = seals(Q, g=GL) if show else Q
    yr = c['roof']; H = [(q[2], yr - .012*(q[1] < .5), q[3]) for q in Q]; B0 = [(q[0], crest(q[0], 0) - .026 if q[0] > a0 - .1 or XB is None and q[0] > cp else belt - .026 - (.03 if XB is not None else 0), q[1]) for q in Q]; lv = (0, .10, .125, .93, 1) if show or n in ('sedan', 'van') else (0, .12, .93, 1)
    def pane(i, k):
        m = Q[i][4]
        if m == 'side':
            if SIDE[0] < 0: return T if k > .93 else None
            m = GL
        if m == P: return P
        return (S if .10 < k < .125 and cp - .2 < Q[i][0] < a0 + .05 and n in ('sedan', 'van') else T) if k < .125 or k > .93 else m
    house(B0, H, lv, pane); roof_glass = n in ('sedan', 'suv')
    deck(H, c['crown'], (0, .4, .72, .75, 1), lambda x, f: T if roof_glass and f < .72 and xt + .25 < x < c['ws'] - .12 else P)
    if show: deck([(x, y - .016, max(0, z - .012)) for x, y, z in H], c['crown'] - .002, (0, .5, 1), lambda x, f: 'knob_line', up=(0, -4, 0))
    out = lambda x, y: w - inset(y, x); hy = min(belt - .125, .97)
    # the nose: bars in the grille and in the intake, fog lamps, the plates
    nb = {'suv': 3, 'pickup': 4, 'coupe': 3}.get(n, 3); Fg = [q for q in F if q[1] < gz*kz - .02]
    for i in range(nb):
        y = g0 + (g1 - g0)*(i + .7)/(nb + .4)
        for s in both(): band(Fg, y - (.012 if n == 'pickup' else .005), y + (.012 if n == 'pickup' else .005), .004, S if n != 'coupe' else D)
    for i in range(3 if show else 0): y = i0 + (i1 - i0)*(i + .8)/3.6; box(l - .12, l - .022, y - .005, y + .005, -iz*kz*.72, iz*kz*.72, D, 0)
    if n == 'pickup': box(l - .10, l + .035, .56, .66, -.86, .86, S, .02); box(-l - .035, -l + .10, .56, .68, -.88, .88, S, .02)
    for s in both():
        with wall(l - .028, (i0 + i1)/2, min(.49, iz - .06)*kz, 'x'): box(-.055, .055, -.026, .026, -.05, .008, T, 0); box(-.040, .040, -.016, .016, 0, .014, 'lamp_white', 0)
        if not XB: band([(x, z) for x, z in B[4:9]][::1], SILL + .20, SILL + .225, .006, 'decal_red')
    py = (g0 + i1)/2 if n not in ('suv',) else (i1 + g0)/2; plate_on(l + (.036 if n == 'pickup' else -.004), .61 if n == 'pickup' else py, 'x', t='PACIFIC' if show else ' ', th=.30); plate_on(-l - (.036 if n == 'pickup' else .003), .62 if n == 'pickup' else (r0 - .10 if n in ('sedan', 'coupe') else r0 - .16), '-x', t='PACIFIC' if show else ' ', th=.30)
    if n not in ('pickup', 'suv'): [(cyl((-l + .14, SILL + .035, z), (-l - .012, SILL + .035, z), .032, S, seg=10), cyl((-l + .02, SILL + .035, z), (-l - .0135, SILL + .035, z), .025, D, seg=8)) for z in (-.55, .55)]
    if n == 'suv': box(-l - .006, -l + .06, SILL + .05, SILL + .10, -.40, .40, S, .008); box(l - .05, l - .004, SILL + .035, SILL + .075, -.42, .42, S, .008)
    # the sides: handles, mirrors, flap; what each kind has of its own on roof and tail
    gap = [x for x in ((J[1] + .15), (J[2] + .16 if len(J) > 2 else None)) if x is not None]; mx = a0 - .075
    for s in both():
        for x in gap:
            if not show: box(x - .085, x + .085, hy - .013, hy + .013, out(x, hy) - .01, out(x, hy) + .020, P, 0); continue
            if door_ and s < 0 and x == gap[0]: continue
            handle(x, hy, out(x, hy))
        if not (door_ and s < 0): door_mirror(mx, belt + .012, w - .108, plain=not show)
        if n in ('suv', 'van'):
            pts = [(x, yr + .055, c['rw'] - .035) for x in (c['ws'] - .35, (c['ws'] + xt)/2, xt + .22)]; rail([(pts[0][0] + .10, yr + .01, pts[0][2]), *pts, (pts[2][0] - .10, yr + .01, pts[2][2])], .014, S if n == 'suv' else T, .04, 6)
        if n == 'van': band([(-1.02, out(-1.02, belt - .10)), (-1.9, out(-1.9, belt - .10))], belt - .115, belt - .10, .003, D)
        if clad: # the black arches
            for a in (AF, AB):
                A = [math.pi*i/(14 if show else 7) for i in range(15 if show else 8)]; loft([[(a + math.cos(q)*(R + d), max(SILL, R + math.sin(q)*(R + d)), z) for d, z in ((.050, w - .06), (.050, w + .012), (.095, w + .012), (.125, w - .012), (.125, w - .06))] for q in A], T)
            box(AB + R + .14, AF - R - .14, SILL + .02, SILL + .075, w - .05, w + .012, T, .008)
        if n == 'pickup': rail([(1.15, .44, 1.0), (1.05, .40, 1.03), (-.45, .40, 1.03), (-.55, .44, 1.0)], .038, T, .05, 8)
    with wall(AB - .26 if XB is None else -1.35, hy, out(AB - .26 if XB is None else -1.35, hy)): door(.14, .14, P, gap=.004, t=.004, hinge=0, latch=False, b=0)
    if n == 'coupe': loft([[(x, y, z) for x, y in ((-l + .035, .870), (-l + .17, .895), (-l + .05, .945), (-l + .012, .940))] for z in (-.74, .74)], P)
    if n in ('hatch', 'suv', 'van'): loft([[(x, y, z) for x, y in ((xt + .12, yr + .010), (xt + .12, yr + .046), (xt - .055, yr + .030), (xt - .055, yr + .010))] for z in (-c['rw'] + .10, c['rw'] - .10)], P); box(xt - .058, xt - .050, yr + .013, yr + .027, -.16, .16, 'BrakeLamp', 0)
    if n != 'pickup': yf = yr + c['crown'] - .012; loft([[(xt + .32, yf, -.02), (xt + .32, yf, .02), (xt + .50, yf + .004, .006), (xt + .50, yf + .004, -.006)], [(xt + .27, yf + .058, -.004), (xt + .27, yf + .058, .004), (xt + .31, yf + .058, .002), (xt + .31, yf + .058, -.002)]], P)
    def wipe(z, k):
        a = min(abs(z), .46)/.46; g = 1.6*a; x = cowl - (.08*a**1.4); u = c['ws'] - .04*a**1.4; yb = crest(cowl, 0) - .026; return Vector((x + (u - x)*k + .012, yb + (yr - .012 - yb)*k + .016, z*(1 - .15*k)))
    for z0, z1_ in () if not show else ((.06, .44), (-.42, -.02)): look_sweep([wipe(z1_, .01), wipe(z1_ - .02, .06), wipe((z0 + z1_)/2, .085), wipe(z0, .08)], .007, T, 4)
    if n == 'pickup': bed(c, crest)
    # underneath: floor, the wheel wells, axles
    fl = SILL + .05
    if not show or XB: box(-l + .25, l - .25, fl - .10, fl + .02, -.60, .60, D, 0)
    for x in (AF, AB): cyl((x, R, -w + .20), (x, R, w - .20), .035, D, seg=8)
    if show: inside(n, c, fl, ci0, ci1, door_, marks)
    for s in both():
        lo, hi = -l + .45, l - .45
        for a, b in (((lo, hi),) if not show else ((lo, max(lo + .01, AB + R + .09)), (AF - R - .09, hi))): box(a, b, SILL, min(belt - .13, .80 if not XB else 1.0), .54, .60, D, 0)
    for x in (AF + R + .09, AB - R - .09): box(x - .02, x + .02, SILL + .01, belt - .16, -w + .08, w - .08, D, 0)
    if door_: the_door(n, c, outl, rows(), crest, inset, isdoor, E, sf, so, onto, Q, B0, H, GL, hy, mx, out)
    wz = w - .1625
    if show:
        with on(empty('Wheel', (AF, R, wz))): car_wheel(R, .235, R - .108, c['sp'], 28)
    else:
        for a in (AF, AB):
            for s in both():
                with at(a, R, wz): far_wheel(R, R - .11, c['sp'])


def far_wheel(R, rr, n):
    h = .11; lathe([(rr, -h), (R - .02, -h), (R, -h + .025), (R, h - .025), (R - .02, h), (rr, h)], 'CarTyre', seg=16, cap=False); lathe([(rr, h), (rr - .02, h - .03), (rr - .03, h - .07)], 'CarRim', seg=16, cap=False); lathe([(rr - .02, h - .07), (0, h - .07)], D, seg=10, cap=False)
    for i in range(n):
        with at(rz=360*i/n + 90): flat([(.02, -.036, h - .022), (rr - .015, -.026, h - .016), (rr - .015, .026, h - .016), (.02, .036, h - .022)], 'CarRim')
    lathe([(.05, h - .05), (.05, h - .018), (0, h - .012)], 'CarRim', seg=8, cap=False)


def bed(c, crest):
    XB, RY, AX = c['bed'], .90, 1.84; l = c['l']
    box(-l + .09, XB - .02, RY - .09, RY, -.90, .90, 'bedliner', 0)
    for i in range(7): z = -.72 + i*.24; box(-l + .12, XB - .08, RY - .002, RY + .012, z - .035, z + .035, 'bedliner', 0)
    for s in both():
        box(-l + .09, XB - .02, RY - .02, 1.225, .875, .90, 'bedliner', 0); box(-l + .05, XB - .018, 1.222, 1.250, .872, .985, T, .008)
        prism([(-AX+.50, RY-.02), (-AX+.40, RY+.10), (-AX+.24, RY+.17), (-AX-.24, RY+.17), (-AX-.40, RY+.10), (-AX-.50, RY-.02)], .66, .89, 'bedliner', b=0)
    box(XB - .05, XB - .016, RY - .02, 1.225, -.89, .89, 'bedliner', 0); box(-l + .078, -l + .115, RY - .02, 1.225, -.89, .89, 'bedliner', 0); box(-l + .045, -l + .115, 1.215, 1.240, -.90, .90, T, .006)
    box(XB + .012, XB + .035, .50, 1.18, -.93, .93, P, 0)      # the cab's own back wall, under its window
    with wall(-l + .015, 1.13, 0, '-x'): box(-.13, .13, -.035, .035, -.004, .014, T, .004)
    box(-.33, -.30, 1.925, 1.950, -.16, .16, 'BrakeLamp', 0)


def one_seat(x, top, floor, lean, w=.25, h=.62, head=True):
    """a bucket seat along +x: cushion's top at `top`, its back `lean` from upright, bolsters, seams, rest, rails; the hips' point at x"""
    ox, oy = x - .225, top; al = lambda l, b: (ox - math.sin(lean)*l - math.cos(lean)*b, oy + math.cos(lean)*l - math.sin(lean)*b); k = w/.25
    box(x - .22, x + .275, top - .10, top, -.19*k, .19*k, 'knob_seat', .022); box(x - .25, x + .24, floor + .02, top - .095, -.18*k, .18*k, T, .01); [box(x - .28, x + .26, floor, floor + .025, z - .012, z + .012, S, 0) for z in (-.15, .15)]
    for s in both():
        loft([[(x + .22 + X, top + y, z*k) for y, z in ((-.09, .185), (.036*q, .200), (.046*q, .235), (.026*q, .268), (-.09, .268))] for X, q in ((.050, .5), (-.02, 1), (-.36, 1), (-.43, .8))], 'knob_seat2')
        loft([[(*al(L, b), z*k) for b, z in ((.02, W - .055), (-.046*q, W - .030), (-.052*q, W), (-.020*q, W + .025), (.085, W + .020))] for L, q, W in ((.04, .5, .24), (.14, 1, .245), (.44, 1, .245), (.56, .5, .21), (.62, .1, .175))], 'knob_seat2')
    loft([[(*al(L, b), z*k) for b, z in ((0, -W), (0, W), (.075, W + .02), (.105, W - .03), (.105, -W + .03), (.075, -W - .02))] for L, W in ((-.02, .19), (.10, .205), (.44, .205), (.56, .185), (.63, .14))], 'knob_seat')
    if head: loft([[(*al(L, b), z) for b, z in ((q, -W), (q, W), (.080 - q, W - .01), (.080 - q, -W + .01))] for L, W, q in ((.645, .105, .012), (.670, .130, 0), (.825, .125, 0), (.850, .10, .014))], 'knob_seat'); [cyl((*al(.58, .04), z), (*al(.66, .04), z), .007, S, seg=6) for z in (-.06, .06)]
    for i in range(3): p = al(.15 + i*.12, -.002); box(p[0] - .002, p[0] + .002, p[1] - .002, p[1] + .002, -.17*k, .17*k, T, 0)


def bench(x, top, floor, lean, W, h=.60, rests=(-.40, .40)):
    ox = x - .225; al = lambda l, b: (ox - math.sin(lean)*l - math.cos(lean)*b, top + math.cos(lean)*l - math.sin(lean)*b)
    for a, b in ((-W, -.16), (-.155, .155), (.16, W)):
        loft([[(x + X, top + y, z) for X, y in ((.27, -.11), (.28, -.03), (.24, .012), (-.20, -.01), (-.24, -.11))] for z in (a + .004, b - .004)], 'knob_seat')
        loft([[(*al(L, B), z) for L, B in ((-.02, 0), (.30, -.02), (h - .06, 0), (h, .04), (h - .02, .10), (-.02, .11))] for z in (a + .004, b - .004)], 'knob_seat' if abs(a + b) > .1 else 'knob_seat2')
        with at(0, 0, (a + b)/2): loft([[(*al(L, b_), z) for b_, z in ((q, -.10), (q, .10), (.07 - q, .09), (.07 - q, -.09))] for L, q in ((h - .01, .01), (h + .05, 0), (h + .13, .008))], 'knob_seat')
    box(x - .22, x + .20, floor, top - .10, -W + .02, W - .02, T, 0)


def inside(n, c, fl, x0, x1, door_, marks):
    w, belt, cowl, J = c['w'], c['belt'], c['cowl'], c['J']; xe, xt = c['back']; f = fl + .03; seat, lean, two = SEATS[n], .38, n == 'coupe'; colour('knob_seat', seat[0], 0, .7); colour('knob_seat2', seat[1], 0, .7)
    sx = J[1] + (.36 if not two else .46) + (.10 if n == 'pickup' else 0); top = f + {'sedan': .27, 'suv': .33, 'coupe': .20, 'pickup': .36}[n]; zc = .37*(w/.906); iw = w - .125; lo = x0 + .02 if c.get('bed') is None else c['bed'] + .05
    # the floor with its mats, the tunnel with the console
    box(lo, cowl + .55, fl - .05, f, -w + .10, w - .10, D, 0); box(lo + .05, cowl - .02, f - .001, f + .006, -iw + .04, iw - .04, 'knob_mat', 0)
    for s in both(): box(J[-1], J[0], fl - .05, f + .035, w - .135, w - .06, T, .006)
    h = top + .06; loft([[(x, y, z) for y, z in ((f, -.115), (f, .115), (H - .03, .10), (H, .08), (H, -.08), (H - .03, -.10))] for x, H in ((cowl - .15, h + .16), (cowl - .42, h + .04), (sx + .10, h), (sx - .34, h), (sx - .40, h - .04))], T)
    for z in (-.036, .036): cyl((sx + .16, h - .03, z), (sx + .16, h + .004, z), .034, D, seg=12)
    cyl((sx + .30, h, 0), (sx + .28, h + .09, 0), .012, S, seg=8); ball(sx + .28, h + .105, 0, .026, T, 8); box(sx - .33, sx - .02, h, h + .055, -.085, .085, 'knob_seat', .014)
    # the dash: its body, screens, vents, a strip of wood, the wheel on its column, pedals
    with at(cowl - .95, belt - .905, 0):
        for z0, z1 in ((-iw, iw),): loft([[(x, y, z) for x, y in ((.92, .56), (.66, .56), (.60, .66), (.62, .80), (.70, .860), (.93, .872))] for z in (z0, z1)], T)
        box(.590, .602, .655, .672, -iw + .03, iw - .03, 'knob_wood', 0); box(.575, .588, .70, .845, -.15, .15, 'screen', .004); box(.587, .62, .69, .855, -.16, .16, T, .004)
        for z in (-iw + .10, iw - .10, -.21, .21):
            with wall(.606, .755, z, '-x'): louvre(.10, .05, 3, T)
        with at(.60, .80, -zc): loft([[(x, y, z) for z, y in ((-.17, .0), (.17, .0), (.13, .075), (-.13, .075))] for x in (-.03, .14)], T); box(-.034, -.029, .010, .062, -.13, .13, 'screen', 0)
        WX, WY = .33, .74
        with at(WX, WY, -zc, rz=-22): steering(.185, .0145, (0, 180, 270), .16, T, 26)
        rail([(WX + .12, WY + .03, -zc), (.64, .70, -zc)], .026, T, .02, 8)
        for z, q in ((-zc - .10, .06), (-zc + .03, .10)): box(.795, .810, f + .905 - belt + .06, f + .905 - belt + .17, z - q/2, z + q/2, S, .003); cyl((.806, f + .905 - belt + .12, z), (.90, .56, z), .008, D)
    box(cowl - .06, cowl - .03, f, belt - .05, -iw, iw, D, 0)      # the wall to the engine
    if marks is not None: marks.update(seat=[sx, top, -zc], wheel=[cowl - .95 + WX, belt - .905 + WY, -zc], tilt=22, rim=.185, floor=f, lean=lean, lining=c['roof'] - .016)
    for s in both():
        with at(0, 0, zc): one_seat(sx, top, f, lean)
    rx = {'sedan': -.78, 'suv': -.80, 'coupe': -.80, 'pickup': .02}[n]; bench(rx + .02, top + (.02 if not two else .05), f, .12 if n == 'pickup' else .36 if not two else .5, .64 if n == 'pickup' else iw - .10 if not two else .56, .56 if not two else .46)
    # behind the bench: the shelf under the rear window, or the load floor
    if n in ('sedan', 'coupe'):
        loft([[(x, y, z) for z, x in ((-iw + .08, rx - .38), (iw - .08, rx - .38), (iw - .10, xe + .42), (.40, xe + .16), (-.40, xe + .16), (-iw + .10, xe + .42))] for y in (belt - .045, belt - .028)], 'knob_seat2'); box(rx - .46, rx - .44, f, belt - .03, -iw + .02, iw - .02, D, 0)
        for z in (-.42, .42):
            with wall(rx - .52, belt - .028, z, 'y'): lathe([(.062, -.004), (.062, .005), (.052, .005), (.050, .002), (0, .002)], T, seg=14, cap=False)
    elif n == 'suv': box(-c['l'] + .10, rx - .30, belt - .36, belt - .33, -iw + .02, iw - .02, 'knob_mat', 0); box(-c['l'] + .055, -c['l'] + .10, f, belt - .03, -w + .20, w - .20, T, 0)
    # the doors from inside: card, its pad, arm rest, opener; over them the belts' posts
    for s in both():
        a, b = (lo, cowl - .04)
        for q0, q1 in (((a, J[1]), (J[1], J[0]), (J[0], b))):
            if door_ and s < 0 and q1 == J[0]: continue
            box(q0, q1, fl, belt - .03, iw - .004, iw + .024, T, 0)
        for q0, q1 in zip(J[1:], J):
            if door_ and s < 0 and q1 == J[0]: continue
            card(q0, q1, belt, f, iw)
        p = J[1] if door_ else c['post'][0]; a0, a1 = cowl - .315, c['ws'] - .175; px, pt = p - .04, a1 + (p - a0)/(c['cp'] - a0)*(xt + .36*c['st'] - a1) - .035; rail([(px, belt - .04, iw - .02), (pt, c['roof'] - .05, c['rw'] - .035)], .036, 'knob_line', .02, 5)   # (along the pillar outside: it stood 30 cm before its top)
        box(px - .03, px - .005, belt - .02, belt + .22, iw - .085, iw - .040, D, 0)
    with at(c['ws'] - .02, c['roof'] - .045, 0): cyl((.03, .04, 0), (0, -.01, 0), .008, T, seg=6); box(-.022, .0, -.045, .025, -.115, .115, T, .01); box(-.0235, -.021, -.038, .018, -.105, .105, S, 0)      # his mirror


def card(q0, q1, belt, f, iw):
    m = (q0 + q1)/2; box(q0 + .05, q1 - .05, belt - .30, belt - .10, iw - .022, iw, 'knob_seat', .010); box(m - .27, m + .22, belt - .345, belt - .30, iw - .075, iw, 'knob_seat2', .012); box(q0 + .07, q1 - .10, f + .05, f + .19, iw - .035, iw, T, .010); box(q1 - .30, q1 - .18, belt - .165, belt - .140, iw - .040, iw - .018, S, .004)


def the_door(n, c, outl, Y, crest, inset, isdoor, E, sf, so, onto, Q, B0, H, GL, hy, mx, out):
    """The driver's door, left, in a frame of its own on the hinge: skin, card, glass with its frame, handle, mirror."""
    w, belt, J, SILL = c['w'], c['belt'], c['J'], c['sill']; X0, X1, iw, f = J[1], J[0], w - .125, SILL + .08
    with on(empty('Door', (X1, 0, -(w - .03)))), at(-X1, 0, w - .03):
        ins = lambda x: X0 + .004 < x < X1 - .004
        skin(outl, Y, crest, inset, lambda x, y, z: P if isdoor(x, y) and ins(x) else None, m_in=None, roll=(.05, .032, .014))
        deck(E, .045, (0, .35, .65, sf, so, 1), lambda x, q: P if onto(x) and q > sf - .001 and ins(x) else None)
        i0 = next(i for i, q in enumerate(Q) if q[4] == 'side'); b0, b1, h0, h1 = (Vector(v) for v in (B0[i0], B0[i0+1], H[i0], H[i0+1])); k_ = .014
        a = lambda u, k: tuple(b0.lerp(b1, u).lerp(h0.lerp(h1, u), k))
        for s in both():
            if s > 0: continue
            for u0, u1, k0, k1, m in ((k_, 1 - k_, .125, .93, GL), (0, 1, -.03, .125, T), (0, k_, .125, .93, T), (1 - k_, 1, .125, .93, T)):
                g = [[a(u0, k0), a(u0, k1)], [a(u1, k0), a(u1, k1)]]; cells(g, lambda i, j: m, lambda q: (0, .1, 1))
                if m != GL: cells([[(x, y, z - .012) for x, y, z in r] for r in g], lambda i, j: m, lambda q: (0, -.1, -1))
            box(X0 + .010, X1 - .012, f - .02, belt - .035, iw - .004, iw + .024, T, 0); box(X0 + .012, X1 - .014, belt - .045, belt - .022, iw - .02, w - .075, T, 0); card(X0, X1, belt, f, iw)
            for x in (X0 + .010, X1 - .018): box(x, x + .008, f - .02, belt - .035, iw + .02, w - .035, T, 0)
            handle(X0 + .15, hy, out(X0 + .15, hy)); door_mirror(mx, belt + .012, w - .108)


LOT = {'lot-a': ('sedan', 'suv', 'hatch'), 'lot-b': ('coupe', 'pickup', 'van')}      # (two files: one would pass the size a vehicle's file may have)
HERE = os.path.dirname(os.path.abspath(__file__))
def split(kind):
    """the lot's cars in two pieces: paint, and all the rest"""
    was = look.put; a, b = empty('Paint_' + kind), empty('Rest_' + kind)
    def put(bm, name, uv=False):
        look._part.append(a if name == P else b)
        try: was(bm, name, uv)
        finally: look._part.pop()
    look.put = put; return was
if __name__ == '__main__':
    import json
    for j in [a for a in sys.argv[sys.argv.index('--') + 1:]]:
        look.FOLDER = FOLDER
        if j in LOT:
            begin()
            for k in LOT[j]: was = split(k); car(k); look.put = was
            for (p, m), bm in look._bm.items():
                if m in WELD: bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts], dist=2e-5)
            os.environ['BACKS'] = '0'; finish(j, folder=FOLDER)
        else:
            WELD.add(SG); start(); marks = {}; car(j[5:], True, marks)
            for (p, m), bm in look._bm.items():
                if m in WELD: bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts], dist=2e-5)
            finish(j, folder=FOLDER); mf = os.path.join(HERE, 'cars.json'); old = json.load(open(mf)) if os.path.exists(mf) else {}; old[j[5:]] = {k: [round(q, 4) for q in v] if isinstance(v, list) else round(v, 4) for k, v in marks.items()}; json.dump(old, open(mf, 'w'), indent=1, sort_keys=True)
