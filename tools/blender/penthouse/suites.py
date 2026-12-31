# What stands in dressing rooms, baths, lounges, cinemas and guest rooms with baked light: clothes on their hangers, wardrobes, wash-stands, tubs, showers,
# towels, cinema seats, desks, bars, a telescope. Each piece faces +z before it is turned. Original work, CC0. Real sizes (est. from common furniture).
from halls import *
import linen
FAB = ('bedlinen', 'navywool', 'sagewool', 'charcoal', 'linen', 'rustwool', 'bedlinen', 'charcoal', 'boucle', 'navywool')
# --- turned about a level axis ---
def turnedax(prof, x, y, z, k, ax='z', n=28):
    """prof: (radius, how far along the axis)."""
    P = [[(x + math.cos(a) * r, y + math.sin(a) * r, z + d) if ax == 'z' else (x + d, y + math.sin(a) * r, z - math.cos(a) * r) for r, d in prof] for a in [math.tau * i / n for i in range(n)]]
    o = grid(P, k, True); return o
def swept(pts, r, k='bronze', n=10, m=24): return real_tube(smoothpts(pts, m), r, k, n)
# --- clothes ---
def garment(x, y, z, k, l=.95, w=.22, seed=0, coat=False):
    """A shirt or coat on its hanger, seen edge on along x: its shoulders from y, its cloth falling in soft folds."""
    rn = random.Random(seed); n = 18; ph = [rn.uniform(0, 6.3) for _ in range(4)]; t0 = .030 if coat else .021; V = ((0, .16, .55), (.035, .30, .8), (.085, .78, .95), (.13, 1.0, 1), (.30, .97, 1), (.55, .98, 1.12), (.8, 1.0, 1.25), (1, 1.02, 1.32)); P = []
    for i in range(n):
        a = math.tau * i / n; c, s = math.cos(a), math.sin(a); row = []
        for v, hw, th in V:
            d = l * v if v > .13 else v * .95; f = v * (.42 * math.sin(3 * a + ph[0]) + .26 * math.sin(5 * a + ph[1] + v)); q = w * hw * (abs(c) ** .8) * (1 if c > 0 else -1)
            row.append((x + t0 * th * (s * (1 + f) + .10 * v * math.sin(2 * a + ph[2])) + .006 * v * math.sin(ph[3] + v * 3), y - .045 - d + .008 * v * math.cos(2 * a + ph[1]), z + q))
        P.append(row)
    o = grid(P, k, True); fair(o, (x, y - l * .5, z)); swept([(x, y - .05, z), (x, y - .005, z), (x, y + .018, z + .012), (x, y + .018, z - .008), (x, y + .004, z - .016)], .0022, 'steel', 5, 9); return o
def fair(o, c):
    """Its shown side outwards from c."""
    C = Vector(kb._g2b(*c)); s = sum(f.normal.dot(f.center - C) * f.area for f in o.data.polygons)
    if s < 0: o.data.flip_normals()
def folded(x, y, z, k, w=.27, d=.33, h=.045, seed=0): return padded(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, k, h * .46, .003, .16, seed=seed, crease=.006)
def shoes(x, y, z, k, seed=0, heel=.0):
    """A pair, toes to +z, 0.285 long."""
    S_ = ((-.140, .012, .030, .062), (-.128, .027, .012, .075), (-.09, .034, .010, .082), (-.045, .033, .012, .076), (0, .036, .012, .064), (.05, .043, .010, .052), (.09, .045, .010, .045), (.12, .038, .012, .038), (.138, .022, .014, .030), (.145, .006, .018, .024))
    for e in (-1, 1):
        P = []
        for i in range(14):
            a = math.tau * i / 14; row = []
            for zz, hw, y0, y1 in S_: c, s = math.cos(a), math.sin(a); row.append((x + e * .058 + hw * abs(c) ** .75 * (1 if c > 0 else -1) + e * -.006 * (zz > 0) * zz * 6, y + (y0 + y1) / 2 + (y1 - y0) / 2 * abs(s) ** .8 * (1 if s > 0 else -1), z + zz))
            P.append(row)
        o = grid(P, k, True); fair(o, (x + e * .058, y + .04, z)); P = [[(x + e * .058 + (hw + .003) * c, y + q, z + zz * 1.01) for zz, hw, *_ in S_] for c, q in ((-1, .0005), (-1, .013), (1, .013), (1, .0005))]; o = grid(P, 'black', True); fair(o, (x + e * .058, y + .006, z))
        o = turnedr(((.001, y + .066), (.018, y + .068), (.026, y + .077), (.022, y + .083), (.012, y + .07)), x + e * .058, z - .092, 'black', 12)
def handbag(x, y, z, k='cognac', w=.30, seed=0):
    padded(x - w / 2, x + w / 2, y, y + .20, z - .065, z + .065, k, .03, .008, .1, seed=seed); rbox(x - w / 2 + .01, x + w / 2 - .01, y + .11, y + .2, z + .066, z + .074, k, .003); rbox(x - .022, x + .022, y + .095, y + .125, z + .074, z + .080, 'brass', .002)
    for q in (-.03, .03): swept([(x - .08, y + .19, z + q), (x - .07, y + .28, z + q), (x, y + .315, z + q), (x + .07, y + .28, z + q), (x + .08, y + .19, z + q)], .005, k, 6, 18)
def hatbox(x, y, z, r=.17, h=.16, k='glazecream'): turnedr(((.001, y), (r, y), (r, y + h * .72), (r + .004, y + h * .72), (r + .004, y + h), (r - .002, y + h + .003), (.001, y + h + .003)), x, z, k, 36); turnedr(((r + .0045, y + h * .8), (r + .0058, y + h * .8), (r + .0058, y + h * .86), (r + .0045, y + h * .86)), x, z, 'black', 36)
def wardrobe(x, z, yaw, w, h=2.62, deep=.58, seed=0, bags=True):
    """Open walnut cases to +z, 9 mm of light down each side of a bay and under each shelf: coats and shirts on a bronze rail, folded wool, shoes on sloping shelves, drawers."""
    rn = random.Random(seed); n = max(1, round(w / .92)); q = w / n
    with Put(x, 0, z, yaw):
        rbox(-w / 2, w / 2, 0, h, .004, .022, 'walnut', .001); rbox(-w / 2, w / 2, h - .045, h, .02, deep, 'walnut', .003); rbox(-w / 2, w / 2, .0, .07, .02, deep - .05, 'black', .001); rbox(-w / 2, w / 2, .07, .10, .02, deep, 'walnut', .003)
        for i in range(n + 1): u = -w / 2 + i * q; rbox(max(-w / 2, u - .016), min(w / 2, u + .016), .10, h - .045, .02, deep, 'walnut', .003)
        for i in range(n):
            a, b = -w / 2 + i * q + .017, -w / 2 + (i + 1) * q - .017; m = (a + b) / 2; kind = (i + seed) % 3
            for e, s in ((a, 1), (b, -1)): slab(S(), *sorted((e, e + s * .005)), .12, h - .06, deep - .075, deep - .066, 'striplight')
            for j in range(9): yy = .28 + j * .27; glow(a + .05, yy, deep - .06, .42, .05); glow(b - .05, yy, deep - .06, .42, .05)
            def drawers(y0, r):
                for e in range(r): rbox(a + .003, b - .003, y0 + e * .20 + .003, y0 + (e + 1) * .20 - .003, .04, deep - .012, 'walnut', .003); rbox(m - .11, m + .11, y0 + (e + 1) * .20 - .030, y0 + (e + 1) * .20 - .020, deep - .012, deep + .002, 'bronze', .002)
            def shelf(y): rbox(a, b, y - .022, y, .024, deep - .02, 'walnut', .002); slab(S(), a + .02, b - .02, y - .0265, y - .0225, deep - .05, deep - .042, 'striplight')
            def shoeshelf(y):
                rbox(a, b, y - .018, y, .024, deep - .06, 'walnut', .002); g = (b - a) / 3
                for c in range(3): shoes(a + (c + .5) * g, y, deep - .26, ('cognac', 'blackhide', 'bedlinen', 'blackhide', 'rustpillow')[(c + int(y * 10)) % 5])
            def hang(y, l, t):
                turnedax(((.001, a), (.0115, a), (.0115, b), (.001, b)), 0, y, deep / 2 + .02, 'bronze', 'x', 12); g = t; u = a + .05; j = 0
                while u < b - .04:
                    coat = t > .06; garment(u, y - .013, deep / 2 + .02, FAB[(j * 3 + i * 4 + seed + j // 3) % len(FAB)], l * rn.uniform(.86, 1.0), .215 * rn.uniform(.94, 1.03), rn.randrange(9999), coat); u += t * rn.uniform(.8, 1.35) + (.06 if rn.random() < .16 else 0); j += 1
            def stack(y, room):
                g = (b - a) / 2
                for c in range(2):
                    k0 = rn.randrange(len(FAB)); t = y; hh = rn.uniform(.036, .055)
                    for e in range(rn.randrange(2, 5)):
                        if t + hh > y + room - .05: break
                        folded(a + (c + .5) * g + rn.uniform(-.008, .008), t, .30 + rn.uniform(-.01, .01), FAB[(k0 + (e // 2) * 3) % len(FAB)], .29, .36, hh, rn.randrange(99)); t += hh + .001
            if kind == 0: drawers(.10, 2); hang(h - .20, 1.62, .072); [slab(S(), a + .02, b - .02, h - .0495, h - .0455, deep - .05, deep - .042, 'striplight')]
            elif kind == 1:
                for y in (.12, .34, .56): shoeshelf(y) if y > .13 else [shoes(a + (c + .5) * (b - a) / 3, .10, deep - .26, ('blackhide', 'cognac', 'bedlinen')[c]) for c in range(3)]
                for r in range(4): y = .80 + r * .335; shelf(y); stack(y, .33)
                shelf(2.14); (handbag(m - .19, 2.14, .30, 'cognac', .30, 1), hatbox(m + .22, 2.14, .30, .16)) if bags else stack(2.14, .4)
            else: hang(h - .20, .92, .052); shelf(1.38); hang(1.30, .86, .050); drawers(.10, 1)
def island(x, z, w, l, h=.92):
    """A chest that stands free, drawers on both its long sides, a slab of marble with a leather tray, watches under glass, a carafe."""
    x0, x1, z0, z1 = x - w / 2, x + w / 2, z - l / 2, z + l / 2; rbox(x0 + .06, x1 - .06, 0, .08, z0 + .06, z1 - .06, 'black', .002); rbox(x0 + .018, x1 - .018, .08, h - .035, z0, z1, 'walnut', .003); rbox(x0 - .02, x1 + .02, h - .035, h, z0 - .02, z1 + .02, 'viola', .006, 2); n = round(l / .73); q = l / n
    slab(S(), x0 + .062, x1 - .062, .074, .078, z0 + .058, z0 + .0595, 'striplight')
    for s, u in ((-1, x0), (1, x1)):
        for i in range(n):
            for a, b in ((.09, .355), (.361, .625), (.631, h - .045)): rbox(*sorted((u - s * .018, u)), a, b, z0 + i * q + .003, z0 + (i + 1) * q - .003, 'walnut', .003); rbox(*sorted((u, u + s * .014)), b - .034, b - .024, z0 + (i + .5) * q - .12, z0 + (i + .5) * q + .12, 'bronze', .002)
def tray(x, y, z, w=.34, d=.26, k='cognac', watches=3):
    rbox(x - w / 2, x + w / 2, y, y + .012, z - d / 2, z + d / 2, k, .004)
    for a in ((-w / 2, -w / 2 + .012, -d / 2, d / 2), (w / 2 - .012, w / 2, -d / 2, d / 2), (-w / 2 + .012, w / 2 - .012, -d / 2, -d / 2 + .012), (-w / 2 + .012, w / 2 - .012, d / 2 - .012, d / 2)): rbox(x + a[0], x + a[1], y + .012, y + .038, z + a[2], z + a[3], k, .004)
    for i in range(watches):
        u = x - w / 2 + .07 + i * (w - .14) / max(1, watches - 1); P = [[(u + e, y + .044 + .030 * math.sin(a), z + .038 * math.cos(a)) for e in (-.011, .011)] for a in [math.tau * j / 20 for j in range(20)]]; o = grid(P, ('blackhide', 'cognac', 'steel')[i % 3], True, thick=.003); turnedr(((.001, y + .074), (.020, y + .074), (.021, y + .078), (.020, y + .083), (.017, y + .0835), (.001, y + .0835)), u, z, ('brass', 'steel')[i % 2], 24); turnedr(((.001, y + .0838), (.0168, y + .0838)), u, z, 'bedlinen', 20)
def tallmirror(x, z, yaw, w=.7, h=2.1, y=.10):
    """A tall mirror 4 cm before the wall, light all round behind its edge."""
    with Put(x, 0, z, yaw): slab(S(), -w / 2 + .03, w / 2 - .03, y + .03, y + h - .03, .001, .028, 'black'); rbox(-w / 2, w / 2, y, y + h, .030, .036, 'champagne', .001); rbox(-w / 2 + .004, w / 2 - .004, y + .004, y + h - .004, .0365, .042, 'mirror', .0015); edge(w, y, h)
def edge(w, y, h, z=.020, r=2.2):
    for a in ((-w / 2 + .012, -w / 2 + .029, y + .012, y + h - .012), (w / 2 - .029, w / 2 - .012, y + .012, y + h - .012), (-w / 2 + .029, w / 2 - .029, y + .012, y + .029), (-w / 2 + .029, w / 2 - .029, y + h - .029, y + h - .012)): slab(S(), *a, .012, .028, 'striplight')
    n = max(4, round(h / .13)); [glow(e * (w / 2 + .05), y + h * (i + .5) / n, .085, r * h / n / .5, .06) for i in range(n) for e in (-1, 1)]
# --- baths ---
def flutes(x0, x1, y0, y1, z, k='walnut', q=.036, r=.011):
    """Half-round staves side by side, their front at z."""
    n = round((x1 - x0) / q); q = (x1 - x0) / n; P = []
    for i in range(n):
        for t in (0, .12, .5, .88): u = t * 2 - 1; P.append((x0 + (i + t) * q, z - r + r * math.sqrt(max(0, 1 - u * u)) if t else z - r - .003))
    P.append((x1, z - r - .003)); o = grid([[(u, y, w) for y in (y0, y1)] for u, w in P], k); o.data.flip_normals() if sum(f.normal.y * f.area for f in o.data.polygons) > 0 else None; o['keep'] = 1; o['across'] = min(4.5, 18 / (x1 - x0)); return o
def tap(u, y, z, reach=.155, h=.26, k='bronze'):
    """A tall mixer: its spout ends reach before its foot, h less 5 cm over the slab."""
    turnedr(((.001, y), (.027, y), (.027, y + .006), (.016, y + .010), (.0155, y + .05)), u, z, k, 24); swept([(u, y + .03, z), (u, y + h * .7, z), (u, y + h * .96, z + reach * .25), (u, y + h, z + reach * .62), (u, y + h * .93, z + reach * .95), (u, y + h - .05, z + reach)], .0115, k, 12, 26); swept([(u + .014, y + .055, z), (u + .055, y + .062, z), (u + .075, y + .075, z)], .0055, k, 8, 8)
def pump(x, y, z, k='glazedark', h=.13): turnedr(((.001, y), (.032, y), (.034, y + .004), (.034, y + h), (.028, y + h + .008), (.012, y + h + .012), (.012, y + h + .024), (.001, y + h + .024)), x, z, k, 24); swept([(x, y + h + .02, z), (x, y + h + .05, z), (x, y + h + .053, z + .045)], .004, 'bronze', 7, 9)
def vanity(x, z, yaw, l=1.7, n=2, mirror=True, bowl='porcelain'):
    """Hung on the wall at z 0: fluted walnut, a marble top drawn up behind, n bowls standing on it, tall taps (their water falls 0.215 before the wall), a mirror with light behind it, a line of light under the chest."""
    with Put(x, 0, z, yaw):
        h = l / 2; rbox(-h, h, .34, .80, .003, .488, 'walnut', .003); flutes(-h + .004, h - .004, .352, .795, .502); slab(S(), -h + .03, h - .03, .334, .3395, .05, .06, 'striplight'); [glow(-h + .1 + i * (l - .2) / 11, .28, .10, .8, .05) for i in range(12)]
        rbox(-h - .015, h + .015, .80, .84, .002, .53, 'viola', .005, 2); rbox(-h - .015, h + .015, .84, .93, .002, .016, 'viola', .002)
        for i in range(n):
            u = -h + (i + .5) * l / n; turnedr(((.001, .8405), (.115, .8405), (.128, .846), (.172, .90), (.196, .962), (.200, .972), (.1965, .977), (.189, .972), (.163, .908), (.115, .862), (.03, .856), (.001, .856)), u, .29, bowl, 48); turnedr(((.001, .8565), (.021, .8565), (.022, .859), (.018, .861), (.001, .861)), u, .29, 'bronze', 20); tap(u, .84, .06, .155, .31)
        for i in range(n if mirror else 0):
            u = -h + (i + .5) * l / n; w = min(.86, l / n - .1)
            slab(S(), u - w / 2 + .03, u + w / 2 - .03, 1.14, 2.12, .001, .028, 'black'); rbox(u - w / 2, u + w / 2, 1.11, 2.15, .030, .036, 'champagne', .001); rbox(u - w / 2 + .004, u + w / 2 - .004, 1.114, 2.146, .0365, .042, 'mirror', .0015)
            with Put(u, 0, 0): edge(w, 1.11, 1.04, r=3.4)
        pump(h - .09, .84, .14); pump(h - .17, .84, .125, 'glazecream', .11); folded(-h + .15, .8405, .20, 'towel', .17, .26, .042, 3); folded(-h + .15, .883, .20, 'towel', .165, .25, .04, 4)
        if n > 1: prop('ceramic_vase_03', 0, .84, .22, 1, .62, 420)
def wc(x, z, yaw):
    """Hung on the wall at z 0, its lid shut, the plate to flush it over it in bronze."""
    with Put(x, 0, z, yaw):
        n = 40
        def loop(r, y, k=1.0, back=.285): return [(math.copysign(abs(math.cos(a)) ** (.72 if math.sin(a) < 0 else .95), math.cos(a)) * .182 * r, y, .295 + (math.sin(a) * .245 * k if math.sin(a) > 0 else math.copysign(abs(math.sin(a)) ** .6, math.sin(a)) * back)) for a in [math.tau * i / n for i in range(n)]]
        def body(L, k): P = [[q[i] for q in L] for i in range(n)]; o = grid(P, k, True); fair(o, (0, L[0][0][1] * .5 + L[-1][0][1] * .5, .29)); return o
        body([loop(.02, .115, .02), loop(.50, .117, .42), loop(.62, .13, .55), loop(.78, .20, .76), loop(.93, .30, .93), loop(1, .372, 1), loop(1, .392, 1), loop(.98, .397, .985)], 'porcelain')
        body([loop(1.02, .400, 1.02, .235), loop(1.035, .404, 1.035, .24), loop(1.035, .416, 1.035, .24), loop(1.02, .421, 1.02, .235)], 'porcelain'); body([loop(1.02, .4225, 1.02, .235), loop(1.03, .426, 1.03, .24), loop(1.02, .438, 1.02, .235), loop(.90, .446, .92, .2), loop(.02, .449, .02, .01)], 'porcelain')
        rbox(-.125, .125, 1.0, 1.16, .001, .010, 'bronze', .003); rbox(-.115, -.004, 1.012, 1.148, .010, .015, 'bronze', .002); rbox(.004, .115, 1.012, 1.148, .010, .015, 'bronze', .002)
        swept([(.36, .74, .002), (.36, .74, .05), (.36, .735, .062), (.30, .735, .062), (.27, .735, .062)], .006, 'bronze', 8, 16); turnedax(((.018, -.05), (.053, -.05), (.055, -.045), (.055, .045), (.053, .05), (.018, .05)), .315, .70, .062, 'bedlinen', 'x', 28); turnedax(((.001, -.05), (.0175, -.05), (.0175, .05), (.001, .05)), .315, .70, .062, 'canvas', 'x', 16)
def tub(x, z, yaw, l=1.80, w=.84, tapside=0, caddy=True):
    """A tub that stands free, cast in one piece, its rim 0.58 high and a little higher at both ends, long along x; the tap stands on the floor at -z, tapside along it."""
    with Put(x, 0, z, yaw):
        n = 72; Q = ((.60, .001, 0), (.86, .001, 0), (.885, .012, 0), (.895, .06, 0), (.915, .22, 0), (.950, .40, 0), (.990, .545, 1), (1, .575, 1), (.996, .588, 1), (.982, .594, 1), (.965, .588, 1), (.950, .565, 1), (.915, .42, .5), (.875, .26, 0), (.82, .17, 0), (.70, .135, 0), (.30, .125, 0), (.001, .124, 0)); P = []
        for i in range(n):
            a = math.tau * i / n; c, s = math.cos(a), math.sin(a); e = (abs(c) ** 2.5 + abs(s) ** 2.5) ** (-1 / 2.5); P.append([(c * e * l / 2 * r, y + .045 * abs(c) ** 3 * up, s * e * w / 2 * (r if y > .5 or r > .9 else r * .99)) for r, y, up in Q])
        o = grid(P, 'porcelain', True)
        # (outside looks out: judged by its lowest wall)
        s = sum((f.normal.x * (f.center.x) + f.normal.y * f.center.y) * f.area for i, f in enumerate(o.data.polygons) if i % (len(Q) - 1) in (3, 4))
        if s < 0: o.data.flip_normals()
        turnedr(((.001, .1255), (.028, .1255), (.029, .128), (.022, .130), (.001, .130)), 0, 0, 'bronze', 24)
        t, zz = tapside, -w / 2 - .11; turnedr(((.001, .0), (.055, .0), (.055, .008), (.022, .014), (.018, .05)), t, zz, 'bronze', 32); swept([(t, .02, zz), (t, .70, zz), (t, .93, zz), (t, 1.0, zz + .03), (t, 1.02, zz + .09), (t, 1.01, zz + .18), (t, .965, zz + .205)], .016, 'bronze', 12, 34); rbox(t - .03, t + .03, .74, .80, zz - .028, zz + .028, 'bronze', .008, 2)
        swept([(t + .03, .77, zz), (t + .075, .77, zz), (t + .09, .80, zz)], .006, 'bronze', 8, 10); swept([(t - .03, .77, zz), (t - .07, .765, zz), (t - .085, .78, zz)], .009, 'bronze', 8, 10); swept([(t - .085, .78, zz), (t - .085, .86, zz), (t - .085, 1.0, zz + .01)], .011, 'bronze', 10, 10); swept([(t - .085, .775, zz), (t - .10, .55, zz - .01), (t - .05, .34, zz), (t + .0, .42, zz + .02), (t + .012, .70, zz + .02)], .0055, 'bronze', 7, 30)
        if caddy:
            u = -l / 2 + .42; rbox(u - .09, u + .09, .600, .620, -w / 2 - .03, w / 2 + .03, 'tread', .005, 2); folded(u, .621, -.20, 'towel', .15, .22, .035, 5); turnedr(((.001, .621), (.033, .621), (.034, .624), (.034, .69), (.0315, .69), (.031, .665), (.001, .665)), u, .05, 'glazecream', 24); turnedr(((.001, .665), (.0012, .665), (.0012, .675), (.001, .675)), u, .05, 'black', 6)
            with Put(u, .621, .27, .1): pile(0, 0, 0, math.pi / 2, (61,), .13, .19)
def rainhead(x, y, z, r=.17):
    turnedr(((.001, y), (r - .004, y), (r, y + .004), (r, y + .012), (r - .01, y + .017), (.02, y + .021), (.014, y + .05)), x, z, 'bronze', 44)
def showerwall(x, z, yaw, h=2.16, reach=.40):
    """On the wall at z 0: a mixer, a rail with its hand shower, an arm to the rain head."""
    with Put(x, 0, z, yaw):
        for u in (-.075, .075): turnedax(((.001, .001), (.034, .001), (.034, .008), (.024, .012), (.024, .045), (.021, .049), (.001, .049)), u, 1.08, 0, 'bronze', 'z', 28)
        rbox(-.13, .13, 1.055, 1.105, .001, .010, 'bronze', .003); swept([(0, 1.10, .045), (0, 1.6, .045), (0, h - .02, .045), (0, h + .05, .07), (0, h + .06, .16), (0, h + .06, reach)], .010, 'bronze', 12, 34); rainhead(0, h, reach); [turnedax(((.001, .001), (.016, .001), (.016, .006), (.008, .010), (.008, .045)), 0, y, 0, 'bronze', 'z', 18) for y in (1.25, 1.95)]
        swept([(.30, 1.02, .04), (.30, 1.75, .04)], .008, 'bronze', 10, 6); [turnedax(((.001, .001), (.015, .001), (.015, .006), (.008, .010), (.008, .04)), .30, y, 0, 'bronze', 'z', 18) for y in (1.06, 1.71)]; swept([(.30, 1.50, .055), (.30, 1.60, .07), (.30, 1.66, .10)], .012, 'bronze', 10, 10); turnedax(((.001, 0), (.045, 0), (.048, .006), (.04, .018), (.012, .024)), .30, 1.655, .105, 'bronze', 'z', 28); swept([(.13, 1.07, .03), (.20, .72, .05), (.27, .62, .06), (.31, .82, .06), (.30, 1.48, .055)], .0055, 'bronze', 7, 28)
def niche(x, z, yaw, w=.6, y=1.12, h=.34):
    """A shelf of marble with light over it, bottles on it: against the wall at z 0."""
    with Put(x, 0, z, yaw):
        rbox(-w / 2, w / 2, y - .025, y, .001, .125, 'viola', .004); slab(S(), -w / 2 + .01, w / 2 - .01, y - .0295, y - .0255, .006, .014, 'striplight'); [glow(-w / 2 + (i + .5) * w / 5, y - .07, .05, .9, .04) for i in range(5)]; pump(-w / 2 + .08, y, .065); pump(-w / 2 + .17, y, .065, 'glazecream', .15); jar(w / 2 - .09, y, .065, 'greyglass', .08, .04); folded(.06, y, .066, 'towel', .13, .1, .03, 3)
def glasswall(ax, at, a, b, door=None, h=2.12):
    """Clear glass 10 mm thick in a slim bronze channel, its door (from, to) left open."""
    for u, v in ([(a, door[0]), (door[1], b)] if door else [(a, b)]):
        if v - u < .05: continue
        q = lambda u0, u1, y0, y1, t, k, r=.002: (rbox(u0, u1, y0, y1, at - t, at + t, k, r) if ax == 'x' else rbox(at - t, at + t, y0, y1, u0, u1, k, r)) if k != 'glass' else slab(S(), *((u0, u1, y0, y1, at - t, at + t) if ax == 'x' else (at - t, at + t, y0, y1, u0, u1)), k)
        q(u + .008, v - .008, .03, h - .02, .005, 'glass'); q(u, v, .0125, .03, .011, 'bronze'); q(u, v, h - .02, h, .011, 'bronze'); q(u, u + .012, .03, h - .02, .011, 'bronze'); q(v - .012, v, .03, h - .02, .011, 'bronze')
    if door: (rbox(door[0], door[1], h - .02, h, at - .011, at + .011, 'bronze', .002) if ax == 'x' else rbox(at - .011, at + .011, h - .02, h, door[0], door[1], 'bronze', .002))
def towelrail(x, z, yaw, w=.6):
    """A ladder of bronze on the wall at z 0 with two thick towels over it."""
    with Put(x, 0, z, yaw):
        for a in (-1, 1): real_tube([(a * w / 2, .5, .075), (a * w / 2, 1.62, .075)], .011); [turnedax(((.001, .001), (.017, .001), (.017, .006), (.008, .010), (.008, .07)), a * w / 2, y, 0, 'bronze', 'z', 16) for y in (.62, 1.5)]
        for y in (.55, .80, 1.05, 1.30, 1.56): turnedax(((.001, -w / 2), (.009, -w / 2), (.009, w / 2), (.001, w / 2)), 0, y, .075, 'bronze', 'x', 12)
        for y, l0, l1, u, d in ((1.56, .52, .40, -.03, w - .12), (.80, .36, .28, .04, w - .20)): hangtowel(u, y, .075, d, l0, l1)
def hangtowel(x, y, z, w, l0, l1, k='towel', r=.012, seed=0):
    P = []; n = 22
    for i in range(n + 1):
        t = i / n; u = x - w / 2 + w * t; f = .005 * math.sin(t * 9 + y * 5) + .003 * math.sin(t * 23); path = smoothpts([(-r - .008 + f * .6, y - l1, 0), (-r - .007 + f * .4, y - l1 * .5, 0), (-r - .004, y - .02, 0), (-r * .55, y + r * .75, 0), (r * .1, y + r + .003, 0), (r * .8, y + r * .5, 0), (r + .005, y - .03, 0), (r + .009 + f, y - l0 * .5, 0), (r + .010 + f * 1.8, y - l0, 0)], 20)
        P.append([(u + .004 * math.sin(q[1] * 13), q[1], z + q[0]) for q in path])
    return grid(P, k, thick=.013)
def rolls(x, y, z, k='towel', n=3, r=.055, l=.30):
    """Rolled towels in a small heap, lying along x."""
    for i, (a, b) in enumerate(((-1, 0), (1, 0), (0, 1), (-2, 1), (2, 1))[:n]):
        c = [(.004, -l / 2 - .004), (r * .35, -l / 2 + .006), (r * .5, -l / 2 - .003), (r * .72, -l / 2 + .006), (r * .9, -l / 2), (r, -l / 2 + .014), (r, l / 2 - .014), (r * .9, l / 2), (r * .72, l / 2 - .006), (r * .5, l / 2 + .003), (r * .35, l / 2 - .006), (.004, l / 2 + .004)]; o = turnedax(c, x, y + r + b * r * 1.72, z + a * r * 1.02, k, 'x', 24); fair(o, (x, y + r + b * r * 1.72, z + a * r * 1.02))
def tiles(x0, x1, z0, z1, w=.9, d=.9, k='arabescato', y=.0095, off=(0, 0), under=True):
    """Large slabs with joints of 2 mm on a grey bed."""
    if under: slab(S(), x0, x1, .0004, y - .0008, z0, z1, 'castfloor')['keep'] = 1
    n, m = max(1, round((x1 - x0) / w)), max(1, round((z1 - z0) / d)); w, d = (x1 - x0) / n, (z1 - z0) / m
    for i in range(n):
        for j in range(m): rbox(x0 + i * w + .001, x0 + (i + 1) * w - .001, .0005, y, z0 + j * d + .001, z0 + (j + 1) * d - .001, k, .0007)
def wallslabs(ax, at, a, b, y0, y1, s, w=1.5, k='viola'):
    """Marble slabs on a wall at `at`, standing 14 mm out to the side s, a fine joint between two."""
    n = max(1, round((b - a) / w)); q = (b - a) / n
    for i in range(n): u0, u1 = a + i * q + .0008, a + (i + 1) * q - .0008; rbox(*((u0, u1, y0, y1, *sorted((at, at + s * .014))) if ax == 'x' else (*sorted((at, at + s * .014)), y0, y1, u0, u1)), k, .001)
# --- cinema, desk, bar ---
def cinemaseat(x, z, yaw, k='cognac', rest=True, seed=0):
    """A deep seat 0.90 wide with thick arms, its foot rest half out; a ring of light in the cup's place. Seat 0.45."""
    with Put(x, 0, z, yaw):
        rbox(-.40, .40, 0, .06, -.36, .34, 'black', .004)
        for a in (-1, 1): padded(*sorted((a * .45, a * .295)), .06, .60, -.44, .44, k, .055, .014, .16, seed=seed + a); turnedr(((.036, .612), (.046, .612), (.047, .616), (.046, .619), (.036, .619)), a * .372, .30, 'champagne', 28); turnedr(((.001, .6125), (.036, .6125)), a * .372, .30, 'black', 20)
        padded(-.29, .29, .06, .30, -.36, .42, k, .03, .008, seed=seed + 4); cushion((0, .372, .11), .575, .74, .17, k, 90, seed=seed, side=.12, fill=5, piping=k, dent=(0, -.02, .2, .022), soft=1.8)
        padded(-.29, .29, .30, .86, -.46, -.34, k, .045, .01, seed=seed + 6); cushion((0, .665, -.215), .555, .50, .18, k, 15, seed=seed + 2, fill=5.5, side=.07, piping=k, dent=(0, -.08, .18, .016), soft=1.4); cushion((0, .965, -.315), .50, .25, .15, k, 17, seed=seed + 3, fill=5, side=.05, piping=k, soft=1.4)
        if rest: padded(-.275, .275, .25, .34, .47, .90, k, .04, .012, .15, seed=seed + 9); rbox(-.20, -.18, .20, .25, .38, .80, 'black', .002); rbox(.18, .20, .20, .25, .38, .80, 'black', .002)
def speaker(x, z, yaw, h=1.12):
    with Put(x, 0, z, yaw):
        rbox(-.14, .14, .02, h, -.17, .17, 'walnut', .02, 3); rbox(-.125, .125, .035, h - .015, .169, .178, 'black', .006); rbox(-.16, .16, 0, .02, -.19, .19, 'black', .003)
        for y, r in ((h * .30, .098), (h * .54, .098), (h * .76, .062), (h * .89, .024)): turnedax(((r + .010, .178), (r + .009, .184), (r, .185), (r * .92, .179), (r * .45, .166), (r * .34, .168), (r * .2, .174), (.001, .176)), 0, y, 0, 'steel' if r < .03 else 'plantgrey', 'z', 32); turnedax(((r + .013, .1785), (r + .013, .183), (r + .009, .1845)), 0, y, 0, 'champagne', 'z', 32)
def acoustic(x0, x1, y0, y1, z, n, m=1, k='feltwool', seed=0):
    """Soft panels side by side on a wall at z, facing +z: wool over wadding."""
    q, p = (x1 - x0) / n, (y1 - y0) / m
    for i in range(n):
        for j in range(m): padded(x0 + i * q + .006, x0 + (i + 1) * q - .006, y0 + j * p + .006, y0 + (j + 1) * p - .006, z, z + .055, k, .018, .008, .3, seed=seed + i + 7 * j)
def desk(x, z, yaw, l=1.5, lamp=True):
    """A walnut top on two bronze hoops, a drawer let in; a leather pad, a thin computer, a lamp, books, pens. He sits at -z."""
    with Put(x, 0, z, yaw):
        rbox(-l / 2, l / 2, .715, .75, -.34, .34, 'walnut', .006, 2); rbox(-l / 2 + .16, l / 2 - .16, .635, .715, -.29, .29, 'walnut', .003); rbox(-.1, .1, .668, .676, -.305, -.29, 'bronze', .002)
        for a in (-1, 1): b = a * (l / 2 - .1); real_tube(smoothpts([(b, .714, -.27), (b, .03, -.285), (b, .012, -.26), (b, .012, .26), (b, .03, .285), (b, .714, .27)], 34), .013)
        rbox(-.33, .33, .7505, .7535, -.31, .08, 'blackhide', .001); laptop(0, .7535, -.06); ringlamp(-l / 2 + .2, .75, .14, .46, .12, .3, 5) if lamp else None; pile(l / 2 - .26, .75, .10, math.pi / 2 + .1, (24, 5, 48), .17, .24)
        turnedr(((.001, .75), (.036, .75), (.037, .754), (.037, .845), (.034, .845), (.033, .757), (.001, .757)), l / 2 - .13, -.16, 'cognac', 24); [taper((l / 2 - .13 + a * .01, .76, -.16 + b * .01), (l / 2 - .13 + a * .028, .90, -.16 + b * .028), .0065, .0065, k, .002) for a, b, k in ((1, 0, 'black'), (-.5, .9, 'bronze'), (-.4, -.9, 'walnut'))]
def laptop(x, y, z, w=.33, d=.23, open_=112):
    rbox(x - w / 2, x + w / 2, y, y + .012, z - d / 2, z + d / 2, 'steel', .004, 2); rbox(x - w / 2 + .025, x + w / 2 - .025, y + .012, y + .0126, z - .03, z + d / 2 - .02, 'black', .0002); rbox(x - .055, x + .055, y + .012, y + .0124, z - d / 2 + .012, z - .042, 'plantgrey', .0001)
    a = math.radians(open_ - 90); c, s = math.cos(a), math.sin(a)
    def pl(u0, u1, v0, v1, t0, t1, k): P = lambda u, v, t: (x + u, y + .012 + v * c - t * s, z + d / 2 + v * s + t * c); mesh(S(), [P(u, v, t) for t in (t0, t1) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], k)
    pl(-w / 2, w / 2, 0, d * .96, 0, .007, 'steel'); pl(-w / 2 + .008, w / 2 - .008, .010, d * .96 - .008, -.0008, 0, 'black')
def closet(x, z, yaw, w, h=2.62, deep=.60):
    """Shut: tall walnut doors, a bronze bar down the edge of each, a line of light along its top."""
    n = max(2, round(w / .5)); q = w / n
    with Put(x, 0, z, yaw):
        rbox(-w / 2, w / 2, .06, h, .003, deep - .022, 'walnut', .003); rbox(-w / 2 + .02, w / 2 - .02, 0, .06, .003, deep - .06, 'black', .001); slab(S(), -w / 2 + .03, w / 2 - .03, h + .0005, h + .008, deep - .14, deep - .12, 'striplight'); [glow(-w / 2 + .1 + i * (w - .2) / 11, h + .06, deep - .13, 1.7, .05) for i in range(12)]
        for i in range(n):
            a = -w / 2 + i * q; rbox(a + .0025, a + q - .0025, .062, h - .002, deep - .021, deep, 'walnut', .003); e = a + (q - .035 if i % 2 == 0 else .035); rbox(e - .006, e + .006, .70, 1.75, deep, deep + .022, 'bronze', .003)
def tumbler(x, y, z, r=.037, h=.085): turnedr(((.001, y), (r * .92, y), (r, y + .006), (r, y + h), (r - .002, y + h), (r - .003, y + .012), (.001, y + .010)), x, z, 'crystal', 20)
def stem(x, y, z, r=.040, h=.21): turnedr(((.001, y), (.034, y), (.034, y + .002), (.004, y + .006), (.0035, y + h * .45), (.012, y + h * .48), (r * .85, y + h * .58), (r, y + h * .72), (r * .82, y + h), (r * .80, y + h), (r * .97, y + h * .72), (r * .82, y + h * .59), (.001, y + h * .49)), x, z, 'crystal', 18)
def bottle(x, y, z, i=0):
    """Wine, spirits, a decanter: one of five shapes."""
    k, r, h, nk = (('bottle', .037, .30, .0135), ('cognacglass', .042, .26, .014), ('glazedark', .039, .28, .013), ('amberglass', .046, .22, .015), ('bottle', .041, .31, .0135))[i % 5]; b = h * (.62 if i % 2 else .58)
    turnedr(((.001, y), (r, y), (r, y + b), (r * .86, y + b + h * .07), (nk * 1.15, y + b + h * .17), (nk, y + h - .035), (nk * 1.15, y + h - .033), (nk * 1.15, y + h - .02)), x, z, k, 20); turnedr(((nk * 1.2, y + h - .05), (nk * 1.22, y + h), (.001, y + h + .001)), x, z, ('brass', 'black', 'bookred', 'walnut', 'black')[i % 5], 14); turnedr(((r + .0006, y + b * .28), (r + .0006, y + b * .78)), x, z, ('bookcream', 'bedlinen', 'bookcream')[i % 3], 20)
def decanter(x, y, z): turnedr(((.001, y), (.045, y), (.075, y + .02), (.082, y + .06), (.05, y + .12), (.018, y + .16), (.016, y + .21), (.026, y + .235), (.024, y + .235), (.013, y + .21), (.001, y + .17)), x, z, 'crystal', 28); turnedr(((.001, y + .008), (.042, y + .008), (.071, y + .024), (.077, y + .058), (.07, y + .075), (.001, y + .075)), x, z, 'cognacglass', 28); ball(x, y + .262, z, .026, 'crystal', 18)
def sideboardbar(x, z, yaw, l=2.2, shelves=2, sink=True, seed=0):
    """A small bar against the wall at z 0: fluted walnut under a marble top, a marble back with lit walnut shelves of bottles and glasses, a sink, an ice bucket."""
    rn = random.Random(seed)
    with Put(x, 0, z, yaw):
        h = l / 2; rbox(-h, h, .10, .88, .003, .518, 'walnut', .003); rbox(-h + .04, h - .04, 0, .10, .02, .46, 'black', .001); flutes(-h + .004, h - .004, .11, .872, .532); rbox(-h - .015, h + .015, .88, .92, .002, .56, 'viola', .005, 2); rbox(-h, h, .92, 1.42 + .42 * (shelves - 1) + .38, .002, .014, 'viola', .001); real_tube([(-h + .3, .80, .545), (h - .3, .80, .545)], .007)
        for r in range(shelves):
            y = 1.40 + r * .42; rbox(-h, h, y, y + .028, .015, .25, 'walnut', .003); slab(S(), -h + .03, h - .03, y - .0045, y - .0005, .04, .05, 'striplight'); [glow(-h + .08 + i * (l - .16) / 13, y - .045, .09, .85, .04) for i in range(14)]; u = -h + .07; i = seed
            while u < h - .06:
                if (r + int(u * 2 + 9)) % 3: bottle(u, y + .029, .13, i := i + 1); u += rn.uniform(.088, .11)
                else: (stem if r else tumbler)(u, y + .029, .10); (stem if r else tumbler)(u + .02, y + .029, .19); u += .092
        if sink: slab(S(), h - .62, h - .22, .9202, .9212, .12, .46, 'steel'); rbox(h - .61, h - .23, .915, .9214, .13, .45, 'black', .001); tap(h - .42, .92, .075, .17, .33)
        decanter(-h + .22, .92, .24); [tumbler(-h + .40 + a, .92, .20 + b) for a, b in ((0, 0), (.09, .03), (.05, .12))]; turnedr(((.001, .92), (.085, .92), (.10, .93), (.108, 1.10), (.112, 1.105), (.104, 1.105), (.095, .94), (.001, .935)), -h + .72, .25, 'steel', 40); turnedr(((.001, .92), (.13, .92), (.17, .955), (.166, .96), (.12, .93), (.001, .927)), -.06, .27, 'walnut', 40); [ball(-.06 + a, .965, .27 + b, .036, k, 14) for a, b, k in ((-.05, .02, 'lemon'), (.03, -.05, 'lemon'), (.04, .045, 'lime'))]
def telescope(x, z, yaw):
    """A brass-bound refractor on a walnut tripod; its eyepiece at 1.06, looking up along +z."""
    with Put(x, 0, z, yaw):
        for i in range(3):
            a = i * math.tau / 3 + math.pi / 3; s, c = math.sin(a), math.cos(a); taper((s * .055, 1.04, c * .055), (s * .43, .02, c * .43), .040, .024, 'walnut', .004); turnedr(((.001, 0), (.016, 0), (.016, .02), (.001, .03)), s * .432, c * .432, 'brass', 14); taper((s * .045, .52, c * .045), (s * .24, .54, c * .24), .010, .010, 'brass', .002)
        turnedr(((.001, 1.02), (.075, 1.02), (.078, 1.03), (.078, 1.05), (.05, 1.06), (.03, 1.075), (.03, 1.13), (.001, 1.135)), 0, 0, 'brass', 32); turnedr(((.001, .50), (.05, .50), (.052, .505), (.05, .515), (.001, .516)), 0, 0, 'brass', 24)
        A, B = Vector((0, 1.075, -.36)), Vector((0, 1.42, .56)); d = (B - A).normalized()
        def seg(t0, t1, r, k, n=30): p = lambda t: tuple(A + (B - A) * t); real_tube([p(t0), p(t1)], r, k, n)
        seg(0, 1, .043, 'bedlinen'); seg(.985, 1.15, .053, 'bedlinen'); [seg(a, b, r, 'brass') for a, b, r in ((-.02, .02, .046), (.30, .33, .0455), (.52, .55, .0455), (.97, .995, .0555), (1.14, 1.155, .0555), (-.14, -.02, .027), (-.20, -.14, .021))]; seg(-.23, -.20, .024, 'black')
        C = Vector((0, .085, -.03)); real_tube([tuple(A + (B - A) * .08 + C), tuple(A + (B - A) * .36 + C)], .013, 'brass', 14); turnedax(((.001, .03), (.022, .03), (.022, .045), (.001, .05)), 0, 1.215, 0, 'brass', 'x', 18)
def candles(x, y, z): [turnedr(((.001, y), (r, y), (r, y + h), (r * .8, y + h - .004), (.001, y + h - .006)), x + a, z + b, 'bedlinen', 22) for a, b, r, h in ((0, 0, .035, .12), (.075, .02, .03, .08), (.03, .07, .028, .055))]
def nested(x, z, k0='viola', k1='walnut'):
    """Two round tables, one half under the other."""
    for u, v, r, h, k in ((x, z, .38, .42, k0), (x + .42, z + .26, .26, .33, k1)): turnedr(((.001, h - .03), (r - .006, h - .03), (r, h - .024), (r, h - .006), (r - .006, h), (.001, h)), u, v, k, 56); turnedr(((.001, 0), (r * .62, 0), (r * .62, .012), (.03, .018), (.022, .04), (.022, h - .05), (.05, h - .032), (.001, h - .031)), u, v, 'bronze', 36)
