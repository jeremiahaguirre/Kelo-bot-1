# Haas VS-1 and VS-3 (vertical machining centres): travels 2540 / 3810 x 1270 x 1270 mm (Haas), outside 6.71 x 6.73 x 3.89 m and 10.19 x 6.78 x
# 4.24 m (est., js/machinemodels.js haasVsModel). The long enclosure with two sliding doors, the column with the ram behind it, chip conveyor and
# cart at the left, pendant at the right, coolant tank and electrical cabinet behind; colours, cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
def build(key, name, tl):
    M = MARKS[key]; S = M['size']; W, H, D = S['w'], S['h'], S['d']; big = key == 'haasvs3'
    w = W - 1.75; F = D/2 - .0625; zb = F - 3.5; h = 2.875; T = .88; wz = F - .453; mid = (F+zb)/2; td = 1.245; X = w/2; DW = 1.5; SY = .3125; DT = SY + 2.0625
    fr = lambda n: [i/n for i in range(1, n)]
    # the base: casting on levelling pads, a dark skirt
    box(-X+.05, X-.05, .055, .235, zb+.03, F-.06, 'anthracite', .010)
    n = 8 if big else 5
    for i in range(n):
        for z in (zb+.25, F-.25): x = -X+.25+i*(w-.5)/(n-1); cyl((x, 0, z), (x, .02, z), .075, 'steel', seg=16, bev=.004); cyl((x, .015, z), (x, .07, z), .022, 'steel', seg=10, fine=False)
    # side walls in panels with gaps, each with a window, a service door, louvres; top rail round the open roof
    for s, f in ((-1, '-x'), (1, 'x')):
        a, b = (s*X, s*(X-.045)) if s < 0 else (X-.045, X)
        cuts = (zb, zb+1.05, zb+2.02, F-.10)
        for i, (z0, z1) in enumerate(zip(cuts, cuts[1:])):
            box(a, b, .235, 1.18, z0+.003, z1-.003, 'haas', .008)
            if i != 1: box(a, b, 1.186, h-.12, z0+.003, z1-.003, 'haas', .008)
        z0, z1 = cuts[1], cuts[2]
        box(a, b, 1.186, 1.28, z0+.003, z1-.003, 'haas', .006); box(a, b, 2.10, h-.12, z0+.003, z1-.003, 'haas', .006); box(a, b, 1.28, 2.10, z0+.003, z0+.10, 'haas', 0); box(a, b, 1.28, 2.10, z1-.10, z1-.003, 'haas', 0)
        box(s*(X-.022)-.004, s*(X-.022)+.004, 1.27, 2.11, z0+.09, z1-.09, 'glass', 0)
        for q in ((1.262, 1.29, z0+.082, z1-.082), (2.09, 2.118, z0+.082, z1-.082), (1.28, 2.10, z0+.082, z0+.108), (1.28, 2.10, z1-.108, z1-.082)): box(*sorted((s*(X-.01), s*(X+.010))), *q, 'black', .003)
        louvre(s*X, .60, zb+.52, .62, .34, 9, f); label('volt', s*(X+.0015), 1.0, zb+.52, .10, .10, f)
        with at(s*X, 1.05, (z0+z1)/2+.30, ry=90*s): handle(0, 0, 0, .18, out=.034, r=.008, mat='black')
        box(*sorted((s*(X-.05), s*(X+.012))), h-.12, h, zb, F-.05, 'anthracite', .010, 2)
    box(-X, X, h-.12, h, F-.17, F-.045, 'anthracite', .010, 2); box(-X, X, h-.11, h-.02, zb, zb+.12, 'anthracite', .008)
    for x in [(-X+(i+1)*w/(n-1)) for i in range(n-2)]:
        if abs(x) > .75: box(x-.03, x+.03, h-.10, h-.03, zb+.08, F-.12, 'haas', .005)
    # the front: the fixed panels each side with a window, sill, the header with a dark band and the name, the doors' rails
    for s in (-1, 1):
        a, b = sorted((s*DW, s*X)); nb = 2 if big else 1
        box(a+.003, b, .235, 1.155, F-.045, F, 'haas', .010, 2)
        box(a+.003, b, 2.22, DT, F-.045, F, 'haas', .006)
        L = (b-a)/nb
        for i in range(nb):
            p, q = a+i*L, a+(i+1)*L; box(p+.003, p+.13, 1.161, 2.217, F-.045, F, 'haas', .006); box(q-.13, q-.0, 1.161, 2.217, F-.045, F, 'haas', .006)
            box(p+.12, q-.12, 1.15, 2.225, F-.028, F-.020, 'glass', 0); frame(p+.112, q-.112, 1.165, 2.205, F-.02, F+.010, .030, 'black', .004)
        louvre((a+b)/2, .55, F, min(.62, (b-a)-.3), .24, 7)
    box(-DW, DW, .235, SY, F-.05, F-.004, 'haas', .004); box(-2*DW+.05 if big else -X+.04, 2*DW-.05 if big else X-.04, SY-.016, SY+.004, F-.02, F+.030, 'steel', .003)
    box(-X, X, DT+.003, h-.115, F-.06, F-.004, 'haas', .010, 2); box(-X+.02, X-.02, DT+.10, DT+.33, F-.010, F+.004, 'anthracite', .004); box(-X+.02, X-.02, DT+.085, DT+.097, F-.010, F+.005, 'haasRed', .001, fine=False)
    label('name-'+name, -X+.72, DT+.215, F+.0055, .88, .22)
    box(-min(X-.04, 2.17), min(X-.04, 2.17), DT-.004, DT+.045, F-.02, F+.058, 'steel', .004)
    # the doors, each on its rollers: folded sheet, a big window in rubber, the tall pull
    for i, s in enumerate((-1, 1)):
        c = M['doors%d' % i]['at'][0]; a, b, z0, z1 = c-.742, c+.742, F-.0005, F+.030
        with part('doors%d' % i):
            box(a, b, SY+.012, .79, z0, z1, 'haas', .008, 2); box(a, b, 2.05, DT-.002, z0, z1, 'haas', .008, 2); box(a, a+.13, .785, 2.055, z0, z1-.0005, 'haas', 0); box(b-.13, b, .785, 2.055, z0, z1-.0005, 'haas', 0)
            box(a+.12, b-.12, .78, 2.06, F+.010, F+.018, 'glass', 0); frame(a+.108, b-.108, .768, 2.072, z1-.006, z1+.009, .030, 'black', .004)
            hx = c - s*.675; box(hx-.016, hx+.016, .53, 1.343, z1+.018, z1+.044, 'chrome', .006, 2); [box(hx-.012, hx+.012, y-.03, y+.03, z1-.004, z1+.022, 'steel', .004) for y in (.60, 1.27)]
            box(a+.0 if s > 0 else b-.02, a+.02 if s > 0 else b, SY+.02, DT-.01, z0+.002, z1+.004, 'rubber', .003)
            label('hand', c+s*.45, .66, z1+.0015, .12, .12); label('mask', c+s*.30, .66, z1+.0015, .11, .11)
            for x in (a+.18, b-.18): cyl((x, SY+.012, F+.014), (x, SY+.0, F+.014), .012, 'steel', seg=8, fine=False)
    # inside: the bed with its telescoping way covers, the table with T-slots, chip augers in the pan, wash-down walls
    t0, t1 = wz+.206-td, wz+.206
    box(-X+.04, X-.04, .22, .30, zb+.05, F-.06, 'steel', 0)
    box(-tl*.4, tl*.4, .28, T-.18, (t0+t1)/2-td*.37, (t0+t1)/2+td*.37, 'castIron', .012)
    box(-tl/2, tl/2, T-.17, T-.003, t0, t1, 'castIron', .008, 2)
    N = 7
    for i in range(N+1):   # (the top between the slots)
        za, zz = t0+i*td/(N+1)+(.009 if i else 0), t0+(i+1)*td/(N+1)-(.009 if i < N else 0); box(-tl/2+.002, tl/2-.002, T-.03, T, za, zz, 'steel', 0)
    for s in (-1, 1):
        for i in range(5):
            x = s*(tl/2 + i*.075); a, b = sorted((x, x+s*.09)); o = .012*i
            if abs(b) < X-.05 and abs(a) < X-.05: prism([(t0+.10+o, .30), (t1-.10-o, .30), (t1-.10-o, T-.16-o), ((t0+t1)/2, T-.10-o), (t0+.10+o, T-.16-o)], a, b, 'steel', 'x', .003)
        cyl((s*(tl*.36), .338, F-.17), (s*(X-.03), .338, F-.17), .040, 'castIron', seg=12)
    # the column behind: a ribbed casting in its cover, the ways with the ram's saddle opening, way covers, cable chain, motor on top
    cw = M['size']['h'] > 4 and 1.25 or 1.0; cf, cb = zb+.3125, zb-1.375
    for s in (-1, 1):
        a, b = sorted((s*cw, s*.36)); box(a, b, .06, H-.05, cf-.30, cf, 'haas', .014, 2); a, b = sorted((s*cw, s*(cw-.05))); box(a, b, .06, H-.05, cb, cf-.29, 'haas', .010, 2)
        box(*sorted((s*.36, s*.33)), .30, H-.06, cf-.5, cf-.01, 'dark', 0); box(*sorted((s*.42, s*.52)), .45, H-.45, cf-.004, cf+.040, 'steel', .004); box(*sorted((s*.44, s*.50)), .45, H-.45, cf+.038, cf+.052, 'groundSteel', .002)
        a, b = sorted((s*(cw-.01), s*(X-.02))); box(a, b, .235, h-.115, zb+.005, zb+.05, 'haas', .006)
    box(-cw+.02, cw-.02, .06, H-.05, cb, cb+.05, 'haas', .010); box(-.36, .36, .06, .55, cf-.35, cf-.01, 'haas', .006); box(-cw, cw, H-.055, H, cb, cf, 'anthracite', .012, 2); box(-.36, .36, H-.40, H-.05, cf-.35, cf-.004, 'haas', .006)
    grid(-cw+.02, cw-.02, .10, H-.08, cb-.002, (.5,), (.33, .66), 'haas', .008, .016, .006); louvre(-.45, H-.75, cb-.012, .5, .4, 10, '-z')
    for i in range(int((H-.45-T-1.35)/.055)): box(-.335, .335, T+1.32+i*.055, T+1.36+i*.055, cf-.14, cf-.03-.03*(i % 2), 'rubber', .003)
    for i in range(14): box(cw-.36, cw-.24, h-.02+i*.055 if h+.0+i*.055 < H-.2 else H-.25, (h+.025+i*.055) if h+i*.055 < H-.2 else H-.205, cf-.004, cf+.055, 'plasticDark', .004)
    # the head on its ram: the box of the ram, the spindle head's cover, motor, cable hose, coolant nozzles' ring, a work light on it
    y = M['head']['at'][1]
    with part('head'):
        box(-.30, .30, y+.36, y+1.05, cf-.32, wz-.56, 'castIron', .014, 2); [box(s*.30-.012, s*.30+.012, y+.42, y+.99, cf-.30, wz-.60, 'steel', .003) for s in (-1, 1)]
        prism([(wz-.70, y+.25), (wz-.10, y+.25), (wz+.115, y+.36), (wz+.125, y+.98), (wz-.02, y+1.17), (wz-.70, y+1.17)], -.335, .335, 'haas', 'x', .018, 2)
        box(-.30, .30, y+.46, y+.88, wz+.118, wz+.128, 'anthracite', .003); label('name-'+name, 0, y+.67, wz+.1295, .52, .13)
        lathe([(.11, 0), (.125, .02), (.125, .25), (.17, .26), (.17, .30)], 0, wz, 'steel', y, 28); lathe([(.045, 0), (.075, .012), (.11, .014)], 0, wz, 'dark', y-.012, 24)
        for k in range(6): a = k*math.pi/3+.3; cyl((.095*math.cos(a), y-.004, wz+.095*math.sin(a)), (.095*math.cos(a), y+.004, wz+.095*math.sin(a)), .008, 'chrome', seg=6)
        for s in (-1, 1): tube([(s*.11, y+.24, wz+.06), (s*.135, y+.12, wz+.07), (s*.12, y+.03, wz+.065), (s*.06, y-.05, wz+.035), (s*.028, y-.075, wz+.018)], .010, 'blue', 8, .03, .016, False)
        cyl((0, y+1.16, wz-.32), (0, y+1.32, wz-.32), .15, 'anthracite', seg=28, bev=.008); cyl((0, y+1.315, wz-.32), (0, y+1.3555, wz-.32), .11, 'dark', seg=24)
        tube([(.16, y+1.16, wz-.55), (.17, y+1.30, wz-.70), (.17, y+1.24, wz-1.0), (.17, y+1.04, wz-1.25)], .035, 'cable', 10, .05, .02, False)
        box(-.24, .24, y+.235, y+.252, wz-.62, wz-.20, 'white', .003)
    with part('workLamp'): box(-w*.30, w*.30, 2.6865, 2.7177, F-.3375, F-.2875, 'glow', .004)
    box(-w*.31, w*.31, 2.715, 2.757, F-.35, F-.275, 'alu', .004); [box(x-.02, x+.02, 2.75, 2.80, F-.33, F-.10, 'alu', .003) for x in (-w*.25, w*.25)]
    # the tool changer's housing at the column's left, its drive (the wheel and arm are the machine's own)
    cx, cy, cz = M['carousel']['at']; cyl((cx, cy, cz-.17), (cx, cy, cz-.03), .50, 'anthracite', seg=40, bev=.010); cyl((cx, cy, cz-.035), (cx, cy, cz+.10), .10, 'steel', seg=20); box(cx-.12, cx+.12, .28, cy-.35, cz-.17, cz-.05, 'anthracite', .008)
    ax, ay, az = M['atcArm']['at']; cyl((ax, ay, zb+.30), (ax, ay, az+.03), .055, 'steel', seg=18); box(ax-.11, ax+.11, ay-.15, ay+.15, zb+.04, zb+.33, 'anthracite', .010, 2)
    # the pendant on its bent arm: screen, keys in blocks, jog wheel, stop, the green Cycle Start where his finger goes
    px, py, pz = X+.3125, .875, F-.094; B = M['startBtn']['at']
    box(X-.02, X+.10, 1.56, 1.74, pz-.24, pz-.07, 'anthracite', .010); cyl((X+.04, 1.65, pz-.156), (px, 1.65, pz-.156), .034, 'haas', seg=16); ball(px, 1.65, pz-.156, .040, 'haas', seg=14); cyl((px, 1.65, pz-.156), (px, 1.10, pz-.055), .030, 'haas', seg=16)
    box(px-.194, px+.194, py-.25, py+.25, pz-.045, pz+.024, 'anthracite', .012, 2); box(px-.18, px+.18, py-.236, py+.236, pz+.022, pz+.0275, 'dark', .003)
    quad(px-.02, py+.125, pz+.0295, .27, .19, 'hmi'); frame(px-.165, px+.125, py+.02, py+.230, pz+.026, pz+.0335, .009, 'black', .002)
    for r in range(5):
        for c in range(11):
            if c == 7: continue
            x = px-.155+c*.0245; box(x-.0095, x+.0095, py-.012-r*.024-.0085, py-.012-r*.024+.0085, pz+.026, pz+.0325, 'haasRed' if (r, c) == (0, 10) else 'lightGrey' if c < 7 else 'plasticGrey', .001, fine=True)
    estop(px+.155, py+.19, pz+.026, .016); cyl((px+.150, py-.17, pz+.024), (px+.150, py-.17, pz+.040), .030, 'black', seg=24, bev=.003); cyl((px+.162, py-.158, pz+.038), (px+.162, py-.158, pz+.050), .006, 'steel', seg=8)
    for k, m in ((0, 'lampGreen'), (1, 'red')): cyl((B[0]+k*.045, B[1], pz+.022), (B[0]+k*.045, B[1], pz+.030), .017, 'steel', seg=14); cyl((B[0]+k*.045, B[1], pz+.028), (B[0]+k*.045, B[1], B[2]-.0005), .0125, m, seg=14)
    box(px-.13, px+.13, py-.27, py-.245, pz-.03, pz+.07, 'dark', .003); keyswitch(px+.155, py+.10, pz+.026)
    tube([(px-.05, py+.24, pz-.03), (px-.06, 1.35, pz-.09), (px-.05, 1.58, pz-.13), (X+.06, 1.61, pz-.13)], .012, 'cable', 8, fine=False)
    # an air gun and a coolant hose on hooks beside the door, the beacon
    ex = X-.10
    for y, m in ((1.02, 'blue'), (.86, 'haasRed')): cyl((ex, y, F-.002), (ex, y, F+.045), .008, 'steel', fine=False); [tube([(ex+(.075-.012*q)*math.sin(k*math.pi/6), y-.125+(.13-.012*q)*math.cos(k*math.pi/6), F+.018+q*.014) for k in range(13)], .008, m, 8, fine=False) for q in (0, 1)]
    t = M['tower']['at']; box(t[0]-.05, t[0]+.05, h-.02, h+.004, t[2]-.10, t[2]+.20, 'anthracite', .004); tower(t[0], h, t[2], M['tower']['box'][3], .022)
    # the chip conveyor: trough out of the side, the inclined channel, its head over the cart; the cart on casters full of chips
    cz = mid-.25; cc = -W/2+.32; ang = math.degrees(math.atan2(.94, (X+.19)-(-cc)))
    box(-X-.36, -X+.06, .10, .42, cz-.20, cz+.20, 'haas', .010)
    z0, z1 = cz-.17, cz+.17; a = (-X-.10, .30); b = (cc+.02, 1.27); L = math.hypot(b[0]-a[0], b[1]-a[1]); nx, ny = -(b[1]-a[1])/L*.115, (b[0]-a[0])/L*.115
    prism([(a[0]+nx, a[1]+ny), (a[0]-nx, a[1]-ny), (b[0]-nx, b[1]-ny), (b[0]+nx, b[1]+ny)], z0, z1, 'haas', 'z', .010, 2)
    for k in (.3, .55, .8): x, yy = a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k; prism([(x+nx*1.08, yy+ny*1.08), (x-nx*1.08, yy-ny*1.08), (x-nx*1.08+.03, yy-ny*1.08+.03), (x+nx*1.08+.03, yy+ny*1.08+.03)], z0-.008, z1+.008, 'anthracite', 'z', .002)
    box(cc-.17, cc+.17, 1.05, 1.42, cz-.21, cz+.21, 'haas', .012, 2); box(cc-.13, cc+.13, .93, 1.06, cz-.15, cz+.15, 'anthracite', .006); cyl((cc, 1.25, cz+.205), (cc, 1.25, cz+.36), .075, 'blue', seg=20, bev=.006); box(cc-.05, cc+.05, 1.31, 1.37, cz+.22, cz+.32, 'dark', .004); label('hand', cc, 1.20, cz-.2115, .11, .11, '-z')
    box(cc-.02, cc+.10, 0, 1.06, cz-.285, cz-.205, 'anthracite', .004); box(cc-.02, cc+.10, 1.06, 1.12, cz-.285, cz-.19, 'anthracite', .004)
    c0, c1, k0, k1 = cc-.29, cc+.29, cz-.19, cz+.42
    for q in ((c0, c1, k0, k0+.012), (c0, c1, k1-.012, k1), (c0, c0+.012, k0, k1), (c1-.012, c1, k0, k1)): box(q[0], q[1], .16, .68, q[2], q[3], 'blue', .003)
    box(c0, c1, .15, .17, k0, k1, 'blue', .003); box(c0-.006, c1+.006, .665, .69, k0-.006, k0+.02, 'blue', .003); box(c0-.006, c1+.006, .665, .69, k1-.02, k1+.006, 'blue', .003)
    box(c0+.01, c1-.01, .165, .50, k0+.01, k1-.01, 'alu', 0); ball(cc, .48, (k0+k1)/2, .20, 'alu', .55, 14)
    for x in (c0+.08, c1-.08):
        for z in (k0+.09, k1-.09): caster(x, z, .055, False, top=.152)
    handle(cc, .56, k1, .34, 'x', .05, .011, 'steel')
    # behind: the electrical cabinet with two doors and its cooler, the coolant tank with pumps, filter bags and hoses, the main switch, air unit
    zc = -D/2; e0, e1 = X-2.0, X-.125
    box(e0+.02, e1-.02, 0, .07, zc+.03, zc+.66, 'dark', .004); box(e0, e1, .065, 2.19, zc+.012, zc+.69, 'haas', .012, 2)
    m0 = (e0+e1)/2
    for a, b in ((e0+.03, m0-.004), (m0+.004, e1-.03)): box(a, b, .11, 2.15, zc-.0, zc+.014, 'haas', .008, 2); louvre((a+b)/2, .40, zc, .42, .26, 8, '-z')
    for x in (m0-.07, m0+.07): box(x-.014, x+.014, 1.05, 1.22, zc-.022, zc+.004, 'black', .004)
    cbox(e0+.30, 1.62, zc-.006, .10, .10, .014, 'yellow', .003); cyl((e0+.30, 1.62, zc-.012), (e0+.30, 1.62, zc-.026), .030, 'red', seg=16, bev=.004); label('volt', e0+.62, 1.65, zc-.0014, .16, .16, '-z'); label('plate', e1-.35, 1.65, zc-.0014, .22, .14, '-z')
    box(m0-.32, m0+.32, 2.185, 2.50, zc+.12, zc+.60, 'lightGrey', .010, 2); louvre(m0, 2.34, zc+.12, .5, .22, 7, '-z')
    for x in (e0+.2, e1-.2): tube([(x, 2.18, zc+.45), (x, 2.55 if x < m0 else 2.40, zc+.50), (x, 2.50, zb-.05 if abs(x) > cw else cb-.02), (x, 2.40, zb+.02 if abs(x) > cw else cb+.02)], .045, 'cable', 10, .06, .03, False)
    g0, g1 = -X+.125, -X+2.125
    box(g0, g1, .07, .74, zc+.02, zc+1.20, 'lightGrey', .014, 2); [caster(x, z, .035, False, top=.085) for x in (g0+.12, g1-.12) for z in (zc+.14, zc+1.08)]
    box(g0+.03, g1-.03, .735, .755, zc+.05, zc+1.17, 'steel', .004); box(g0+.10, g0+.75, .752, .80, zc+.62, zc+1.10, 'steel', .005)
    for i, x in enumerate((g0+.95, g0+1.25, g0+1.55)): cyl((x, .75, zc+.85), (x, .86, zc+.85), .085, 'castIron', seg=20); cyl((x, .86, zc+.85), (x, 1.14, zc+.85), .078, 'blue', seg=22, bev=.006); cyl((x, 1.138, zc+.85), (x, 1.17, zc+.85), .070, 'dark', seg=20); box(x-.035, x+.035, .95, 1.03, zc+.745, zc+.79, 'dark', .004); tube([(x, .80, zc+.92), (x, .90, zc+1.02), (x, .92, zc+1.12), (x, .70, zc+1.35), (x, .60, zb+.01)], .024, ('black', 'blue', 'black')[i], 10, fine=False)
    cyl((g0+1.72, .75, zc+.36), (g0+1.72, 1.20, zc+.36), .10, 'steel', seg=24, bev=.008); cyl((g0+1.72, 1.19, zc+.36), (g0+1.72, 1.23, zc+.36), .112, 'steel', seg=24); gauge(g0+1.72, 1.02, zc+.36+.112, .032)
    label('plate', g0+.5, .45, zc+.0186, .2, .13, '-z'); box(g0+1.2, g0+1.26, .20, .60, zc+.014, zc+.024, 'glass', .002)
    box(X-.02, X+.75, .56, 1.56, zb+.19, zb+.56, 'lightGrey', .012, 2); box(X+.50, X+.58, 0, .57, zb+.34, zb+.42, 'steel', .004)
    for a, b in ((X+.02, X+.36), (X+.37, X+.72)): box(a, b, .60, 1.52, zb+.555, zb+.570, 'haas', .006)
    gauge(X+.19, 1.36, zb+.582, .045); gauge(X+.54, 1.36, zb+.582, .045); cyl((X+.19, .80, zb+.56), (X+.19, .80, zb+.64), .05, 'glass', seg=18, fine=False); cyl((X+.19, .92, zb+.565), (X+.19, 1.02, zb+.60), .03, 'blue', seg=14); box(X+.42, X+.66, .72, .98, zb+.565, zb+.576, 'dark', .003); label('gas', X+.54, 1.12, zb+.5715, .10, .10)
    save(key)
