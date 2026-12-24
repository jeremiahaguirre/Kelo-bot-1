# The farm's cattle (js/cattle.js): a Jersey dairy cow and a Black Angus, one skeleton of 32 bones for both, calves grow out of them.
# Real sizes in metres, facing +x, feet on y = 0, x = 0 the middle between the legs. Breed figures: Jersey cow 1.20 to 1.30 m at the
# withers, about 450 kg; Angus cow 1.30 to 1.35 m, about 600 kg (est. from breed descriptions, the rest measured off their proportions).
# The body is one closed skin: lofts and muscles joined softly (a distance field), meshed fine, thinned out by Blender for near, middle and far.
# blender -b --python tools/blender/cattle/cattle.py [-- dairy|beef]  ->  assets/models/animals/{dairy,beef}-cattle.glb
import os, sys, json, math, struct
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
OUT = os.path.normpath(os.path.join(HERE, '../../../assets/models/animals'))
V = lambda *a: np.array(a, dtype=np.float32)

BONES = ['pelvis', 'loin', 'chest', 'neck1', 'neck2', 'head', 'jaw', 'earL', 'earR', 'udder', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'] + \
        [l + str(k) for l in ('FL', 'FR', 'HL', 'HR') for k in range(4)]
B = {n: i for i, n in enumerate(BONES)}

# ---- the breeds: everything that differs --------------------------------------------------------------------------
# trunk stations: x, top y, middle y, bottom y, half width, ridge (exponent over the middle), belly (under it)
BREED = {
    'dairy': dict(
        trunk=[(-.865, 1.13, 1.05, .93, .085, 1.9, 2.0), (-.80, 1.205, 1.05, .84, .15, 1.75, 2.0), (-.66, 1.225, 1.04, .74, .185, 1.7, 2.0), (-.47, 1.215, 1.00, .625, .215, 1.75, 2.1), (-.30, 1.205, .93, .555, .262, 1.75, 2.15),
               (-.08, 1.20, .885, .515, .298, 1.72, 2.15), (.14, 1.205, .885, .525, .28, 1.7, 2.1), (.32, 1.225, .90, .56, .235, 1.62, 2.0), (.46, 1.24, .92, .585, .19, 1.55, 2.0), (.60, 1.18, .92, .62, .15, 1.7, 2.0), (.69, 1.09, .90, .72, .10, 2.0, 2.0)],
        neck=[(.42, 1.01, .20, .29, .135), (.60, 1.035, .178, .275, .116), (.76, 1.085, .152, .225, .092), (.90, 1.155, .130, .165, .078), (1.00, 1.215, .105, .125, .074), (1.05, 1.245, .08, .095, .064)],
        poll=(1.035, 1.315), headAng=-52, headL=.475, headW=1.0, headD=1.0,
        hook=(-.445, 1.135, .205, .040), pin=(-.835, 1.095, .095, .032), muscle=.0, legR=1.0, udder=1.0, dewlap=.0,
        F=[(.47, .93, .165), (.415, .665, .165), (.455, .375, .140), (.448, .125, .135), (.485, .0, .135)],
        H=[(-.565, .965, .125), (-.425, .70, .195), (-.715, .475, .150), (-.665, .130, .145), (-.61, .0, .145)], tail=(-.858, 1.17)),
    'beef': dict(
        trunk=[(-.90, 1.17, 1.05, .86, .14, 2.3, 2.2), (-.84, 1.265, 1.04, .74, .23, 2.25, 2.3), (-.68, 1.30, 1.02, .64, .275, 2.3, 2.3), (-.47, 1.305, .98, .565, .295, 2.35, 2.35), (-.27, 1.30, .94, .505, .325, 2.3, 2.3),
               (-.05, 1.295, .91, .475, .345, 2.2, 2.25), (.17, 1.295, .90, .47, .335, 2.15, 2.2), (.36, 1.305, .91, .475, .30, 2.1, 2.1), (.52, 1.31, .92, .485, .26, 2.0, 2.0), (.66, 1.24, .92, .505, .21, 2.0, 2.0), (.77, 1.12, .88, .60, .135, 2.0, 2.0)],
        neck=[(.46, 1.05, .235, .33, .19), (.64, 1.065, .215, .315, .165), (.80, 1.11, .185, .25, .132), (.93, 1.17, .15, .185, .105), (1.03, 1.225, .115, .13, .092), (1.08, 1.25, .085, .10, .08)],
        poll=(1.07, 1.315), headAng=-52, headL=.475, headW=1.14, headD=1.08,
        hook=(-.46, 1.17, .235, .055), pin=(-.85, 1.08, .13, .05), muscle=1.0, legR=1.18, udder=.42, dewlap=1.0,
        F=[(.51, .93, .215), (.445, .64, .21), (.485, .365, .175), (.478, .125, .168), (.515, .0, .168)],
        H=[(-.60, .965, .16), (-.45, .69, .24), (-.745, .47, .185), (-.695, .130, .175), (-.64, .0, .175)], tail=(-.895, 1.21)),
}
NECKB = {'dairy': [(.55, .985), (.80, 1.09), (1.005, 1.255)], 'beef': [(.60, 1.0), (.84, 1.10), (1.04, 1.25)]}

# ---- shapes (distance, outside +) ----------------------------------------------------------------------------------
def pchip(x, xs, ys):
    xs = np.asarray(xs, np.float32); ys = np.asarray(ys, np.float32); h = np.diff(xs); d = np.diff(ys) / h; m = np.zeros_like(ys)
    m[1:-1] = np.where(d[:-1] * d[1:] > 0, 2 * d[:-1] * d[1:] / np.where(d[:-1] + d[1:] == 0, 1, d[:-1] + d[1:]), 0); m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2); t = np.clip((x - xs[i]) / h[i], 0, 1); a, b = ys[i], ys[i + 1]; ma, mb = m[i] * h[i], m[i + 1] * h[i]
    return a + t * (ma + t * (3 * (b - a) - 2 * ma - mb + t * (2 * (a - b) + ma + mb)))
def ringd(u, v, up, dn, w, eu, ed, over):
    e = np.where(v >= 0, eu, ed); hv = np.where(v >= 0, up, dn); L = np.sqrt(u * u + v * v) + 1e-6
    q = (np.abs(u / w) ** e + np.abs(v / hv) ** e + 1e-9) ** (1 / e); d = L - L / q
    return np.where(over > 0, np.sqrt(np.maximum(d, 0) ** 2 + over ** 2) + np.minimum(d, 0) * .2, d)
def cone(p, a, b, ra, rb, sq=None):
    """a round cone from a to b; sq: (axis vector, factor) flattens it across that axis"""
    a, b = V(*a), V(*b); q = p - a; ab = b - a; t = np.clip(q @ ab / (ab @ ab), 0, 1); r = q - t[..., None] * ab
    if sq: n = V(*sq[0]); n = n / np.linalg.norm(n); r = r + ((sq[1] - 1) * (r @ n))[..., None] * n
    return np.sqrt((r * r).sum(-1)) - (ra + (rb - ra) * t)
def ell(p, c, r, rot=0):
    q = p - V(*c)
    if rot: s, k = math.sin(math.radians(rot)), math.cos(math.radians(rot)); q = np.stack([q[..., 0] * k + q[..., 1] * s, -q[..., 0] * s + q[..., 1] * k, q[..., 2]], -1)
    r = V(*r); k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1)) + 1e-9
    return k0 * (k0 - 1) / k1
def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)

class Cow:
    def __init__(s, kind):
        s.kind = kind; D = s.D = BREED[kind]; T = np.array(D['trunk'], np.float32); N = np.array(D['neck'], np.float32); s.parts = []; F, H = D['F'], D['H']; m, lr = D['muscle'], D['legR']
        beef = kind == 'beef'
        a = math.radians(D['headAng']); s.hx, s.hu = V(math.cos(a), math.sin(a), 0), V(-math.sin(a), math.cos(a), 0); s.h0 = V(*D['poll'], 0) - s.hu * .055 - s.hx * .005
        def trunk(p):
            x = p[..., 0]; c = [pchip(x, T[:, 0], T[:, k]) for k in range(1, 7)]; over = np.maximum(np.maximum(T[0, 0] - x, x - T[-1, 0]), 0)
            return ringd(p[..., 2], p[..., 1] - c[1], c[0] - c[1], c[1] - c[2], c[3], c[4], c[5], over)
        def tb(p):   # pelvis, loin, chest along the back
            x = p[..., 0]; w = np.zeros(p.shape[:-1] + (len(BONES),), np.float32); u = np.clip((x + .52) / .30, 0, 1); v = np.clip((x + .12) / .40, 0, 1); u, v = [q * q * (3 - 2 * q) for q in (u, v)]
            w[..., B['pelvis']] = 1 - u; w[..., B['loin']] = u * (1 - v); w[..., B['chest']] = u * v; return w
        def neck(p):
            x = p[..., 0]; cy = pchip(x, N[:, 0], N[:, 1]); d = ringd(p[..., 2], (p[..., 1] - cy), *[pchip(x, N[:, 0], N[:, k]) for k in (2, 3, 4)], 2.0, 2.0, np.maximum(np.maximum(N[0, 0] - x, x - N[-1, 0]), 0)); return d * .86
        nb = NECKB[kind]
        def nw(p):
            x = p[..., 0] + (p[..., 1] - 1.05) * .35; w = np.zeros(p.shape[:-1] + (len(BONES),), np.float32); st = lambda a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1))
            a_, b_, c_ = st(nb[0][0] - .10, nb[0][0] + .12), st(nb[1][0] - .10, nb[1][0] + .12), st(nb[2][0] - .02, nb[2][0] + .12)
            w[..., B['chest']] = 1 - a_; w[..., B['neck1']] = a_ * (1 - b_); w[..., B['neck2']] = b_ * (1 - c_) * a_; w[..., B['head']] = a_ * b_ * c_; return w
        L, W, Dp = D['headL'], D['headW'], D['headD']
        S = np.array([(0, .046, .075, .066), (.12, .056, .125, .084), (.30, .055, .152, .096), (.42, .047, .144, .089), (.58, .043, .118, .074), (.76, .044, .094, .066), (.88, .048, .084, .073), (.96, .043, .072, .070), (1.0, .036, .060, .060)], np.float32)
        def skull(p):
            q = p - s.h0; t = q @ s.hx / L; v = q @ s.hu; c = [pchip(t, S[:, 0], S[:, k]) for k in (1, 2, 3)]
            return ringd(p[..., 2], v, c[0] * Dp, c[1] * Dp, c[2] * W, 2.5, 2.1, np.maximum(np.maximum(-t, t - 1), 0) * L) * .94
        at = s.at = lambda t, v, z: tuple(s.h0 + s.hx * t * L + s.hu * v * Dp + V(0, 0, z * W))
        add = lambda f, k, w: s.parts.append((f, k, w))
        one = lambda n: n
        add(trunk, 0, tb); add(neck, .10, nw)
        if D['dewlap']: add(lambda p: cone(p, (.60, .60, 0), (.84, .885, 0), .075, .03, ((0, 0, 1), 1.9)), .09, 'chest')
        else: add(lambda p: cone(p, (.56, .665, 0), (.72, .80, 0), .055, .035, ((0, 0, 1), 1.4)), .08, 'chest')
        # head: skull, cheek (the jaw's angle), orbit, poll
        def hw(p):
            q = p - s.h0; t = q @ s.hx / L; v = q @ s.hu; w = np.zeros(p.shape[:-1] + (len(BONES),), np.float32); j = np.clip((-v - .035 - .03 * (t < .5)) / .03, 0, 1) * np.clip((t - .22) / .25, 0, 1); w[..., B['jaw']] = j; w[..., B['head']] = 1 - j; return w
        add(skull, .035, hw); add(lambda p: ell(p, at(.27, -.082, .066), (.075, .06, .026), D['headAng'] + 12), .035, 'head'); add(lambda p: ell(p, at(.335, .018, .084), (.040, .030, .024), D['headAng']), .024, 'head')
        add(lambda p: ell(p, at(.035, .022, .0), (.036, .034, .052)), .04, 'head'); add(lambda p: ell(p, at(.93, .012, .040), (.034, .026, .026), D['headAng']), .02, 'head')
        # bones that show through the skin: hooks, pins, the spine; the shoulder blade and its muscles
        hk, pn = D['hook'], D['pin']; add(lambda p: cone(p, (hk[0] + .02, hk[1] + .035, .06), hk[:3], .035, hk[3]), .085, 'pelvis'); add(lambda p: ell(p, pn[:3], (.045, .04, pn[3])), .06, 'pelvis')
        add(lambda p: cone(p, (-.40, D['trunk'][3][1] - .010, 0), (-.80, D['trunk'][1][1] - .008, 0), .018, .024), .05, 'pelvis')
        add(lambda p: ell(p, (.455, .955, F[0][2] - .012), (.105, .20, .052 + .03 * m), -12), .085, 'F0+chest')
        add(lambda p: cone(p, (.60 + .04 * m, .85, F[0][2] - .02), F[1], .068 + .02 * m, .058 + .012 * m), .07, 'F0')
        # ribs, only just there on the Jersey
        # front leg
        e, k_, f, h = F[1], F[2], F[3], F[4]
        add(lambda p: cone(p, (e[0] - .022, e[1] + .035, e[2]), (k_[0], k_[1] + .05, k_[2]), .060 * lr, .033 * lr, ((0, 0, 1), 1.12)), .045, 'F1'); add(lambda p: ell(p, (e[0] + .035, e[1] - .055, e[2] - .003), (.036 * lr, .095, .038 * lr)), .03, 'F1')
        add(lambda p: ell(p, (k_[0] + .004, k_[1], k_[2]), (.037 * lr, .056, .037 * lr)), .025, 'F12')
        add(lambda p: cone(p, (k_[0] - .002, k_[1] - .02, k_[2]), (f[0], f[1] + .01, f[2]), .0265 * lr, .0245 * lr, ((0, 0, 1), .92)), .02, 'F2'); add(lambda p: cone(p, (k_[0] - .024, k_[1] - .03, k_[2]), (f[0] - .022, f[1] + .02, f[2]), .010 * lr, .012 * lr), .018, 'F2')
        s.foot(add, f, h, lr, 'F')
        # hind leg: rump and thigh, gaskin, hock with its point and tendon, cannon, foot
        g, st, hc, f2, h2 = H
        add(lambda p: ell(p, (g[0] - .025, g[1] - .045, g[2] + .015), (.175 + .02 * m, .235, .078 + .035 * m), 8), .11, 'H0+pelvis')
        add(lambda p: cone(p, (g[0] - .13, g[1] + .02, .085 + .03 * m), (hc[0] + .02, hc[1] + .19, .125 + .03 * m), .058 + .022 * m, .042 + .02 * m), .08, 'H0+pelvis')
        add(lambda p: cone(p, (g[0] + .04, g[1] - .04, g[2] + .02), (st[0] - .02, st[1] + .01, st[2] - .02), .088 + .02 * m, .060 + .012 * m, ((0, 0, 1), 1.2)), .08, 'H0')
        add(lambda p: cone(p, (st[0] - .025, st[1] - .005, st[2] - .018), (hc[0] + .012, hc[1] + .06, hc[2]), .066 * lr, .031 * lr, ((0, 0, 1), 1.15)), .055, 'H1')
        add(lambda p: cone(p, (hc[0] + .03, hc[1] + .22, hc[2] - .005), (hc[0] - .052, hc[1] + .042, hc[2]), .022 * lr, .015 * lr), .045, 'H1'); add(lambda p: ell(p, (hc[0] - .048, hc[1] + .035, hc[2]), (.022, .032, .019 * lr)), .025, 'H12')
        add(lambda p: ell(p, (hc[0] - .004, hc[1] + .005, hc[2]), (.044 * lr, .062, .034 * lr), 12), .035, 'H12')
        add(lambda p: cone(p, (hc[0], hc[1] - .03, hc[2]), (f2[0], f2[1] + .01, f2[2]), .031 * lr, .0265 * lr), .025, 'H2'); add(lambda p: cone(p, (hc[0] - .035, hc[1] - .01, hc[2]), (f2[0] - .023, f2[1] + .02, f2[2]), .012 * lr, .012 * lr), .02, 'H2')
        s.foot(add, f2, h2, lr, 'H')
        # udder: fore and rear quarter, four teats, the milk vein along the belly
        u = D['udder']
        if u > .9:
            add(lambda p: ell(p, (-.43, .575, .055), (.175, .112, .088), -5), .05, 'udder'); add(lambda p: ell(p, (-.575, .625, .058), (.110, .175, .088), 8), .05, 'udder')
            for x, y in ((-.375, .487), (-.535, .487)): add(lambda p, x=x, y=y: cone(p, (x, y, .072), (x + .003, y - .044, .076), .0155, .0125), .022, 'udder')
            add(lambda p: cone(p, (-.36, .560, .085), (.16, .552, .120), .013, .010), .05, 'loin')
        else:
            add(lambda p: ell(p, (-.52, .64, .04), (.12, .085, .06), 5), .05, 'udder')
            for x in (-.46, -.56): add(lambda p, x=x: cone(p, (x, .575, .042), (x, .545, .044), .011, .008), .015, 'udder')
        # taken away: the hollow of the flank before the hook, the throat, eye socket, nostril, between udder halves and claws
        s.cut = [(lambda p: ell(p, (-.325, 1.045, .345 + .05 * m), (.10, .080, .10)), .07 if not beef else .03), (lambda p: ell(p, at(.345, .012, .121), (.026, .019, .024), D['headAng']), .008),
                 (lambda p: cone(p, at(.945, .020, .046), at(.985, -.002, .040), .0085, .0065), .006), (lambda p: cone(p, at(.985, -.034, .0), at(.80, -.040, .068), .0035, .003), .006)]
        if u > .9: s.cut.append((lambda p: ell(p, (-.52, .450, 0), (.20, .070, .010)), .035))
        for q, w in ((h, 'F'), (h2, 'H')): s.cut.append((lambda p, q=q: ell(p, (q[0] + .032, .0, q[2]), (.055, .070, .0050)), .006))
    def foot(s, add, f, h, lr, n):
        add(lambda p: ell(p, (f[0] - .003, f[1], f[2]), (.035 * lr, .037, .034 * lr)), .02, n + '23')
        add(lambda p: cone(p, (f[0] + .004, f[1] - .012, f[2]), (h[0] - .006, .070, h[2]), .0295 * lr, .034 * lr), .02, n + '3')
        for z in (-1, 1):
            add(lambda p, z=z: smax(cone(p, (h[0] - .020, .044, h[2] + z * .0225 * lr), (h[0] + .036, .018, h[2] + z * .0205 * lr), .0315 * lr, .0215 * lr), -p[..., 1], .004), .008, n + '3')
            add(lambda p, z=z: ell(p, (f[0] - .034 * lr, f[1] - .018, f[2] + z * .016), (.010, .015, .009)), .008, n + '3')
    def field(s, P):
        p = P.copy(); p[..., 2] = np.abs(p[..., 2]); d = None
        for f, k, _ in s.parts: q = f(p); d = q if d is None else smin(d, q, k)
        for f, k in s.cut: d = smax(d, -f(p), k)
        return d
    def weights(s, P):
        p = P.copy(); p[..., 2] = np.abs(p[..., 2]); R_ = P[..., 2] > 0; W = np.zeros((len(P), len(BONES)), np.float32); ds = np.stack([f(p) for f, _, _ in s.parts], 1); ds -= ds.min(1, keepdims=True); a = np.exp(-ds / .014)
        def bone(n):
            w = np.zeros((len(P), len(BONES)), np.float32)
            if n[0] in 'FH' and n[1].isdigit():
                k = int(n[1]); s2 = n[2:]
                def on(k, v): w[np.arange(len(P)), np.where(R_, B[n[0] + 'R%d' % k], B[n[0] + 'L%d' % k])] += v
                if s2[:1] == '+': on(k, .62); w[:, B[s2[1:]]] += .38
                elif s2.isdigit(): on(k, .5); on(k + 1, .5)
                else: on(k, 1)
            else: w[:, B[n]] = 1
            return w
        for i, (f, k, b) in enumerate(s.parts): W += a[:, i:i + 1] * (b(p) if callable(b) else bone(b))
        return W / W.sum(1, keepdims=True)

# ---- the skin's mesh: surface nets on a grid finer at the head and the feet -------------------------------------------
def steps(segs): return np.concatenate([np.arange(a, b, h, dtype=np.float32) for a, b, h in segs])
def nets(cow, fine=1.0):
    q = fine; X = steps([(-1.0, .95, .0085 * q), (.95, 1.50, .0045 * q)]); Y = steps([(-.02, .16, .005 * q), (.16, 1.44, .0072 * q)]); Z = steps([(-.0026 * q, .13, .0045 * q), (.13, .40, .0065 * q)])
    F = np.empty((len(X), len(Y), len(Z)), np.float32)
    for i in range(0, len(X), 24):
        g = np.stack(np.meshgrid(X[i:i + 24], Y, Z, indexing='ij'), -1).astype(np.float32); F[i:i + 24] = cow.field(g)
    # the other half
    Z = np.concatenate([-Z[:0:-1], Z[1:]]); F = np.concatenate([F[:, :, :0:-1], F[:, :, 1:]], 2)
    s = F < 0; c = np.zeros([n - 1 for n in F.shape], np.uint8)
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1): c += s[i:F.shape[0] - 1 + i, j:F.shape[1] - 1 + j, k:F.shape[2] - 1 + k]
    act = np.argwhere((c > 0) & (c < 8)); idx = -np.ones(c.shape, np.int64); idx[tuple(act.T)] = np.arange(len(act)); acc = np.zeros((len(act), 3)); n = np.zeros(len(act)); G = [X, Y, Z]
    for ax in range(3):
        o = [a for a in range(3) if a != ax]
        for u in (0, 1):
            for v in (0, 1):
                a = act.copy(); a[:, o[0]] += u; a[:, o[1]] += v; b = a.copy(); b[:, ax] += 1; fa, fb = F[tuple(a.T)], F[tuple(b.T)]; m = (fa < 0) != (fb < 0); t = np.where(m, fa / np.where(fa == fb, 1, fa - fb), 0)
                pa = np.stack([G[k][a[:, k]] for k in range(3)], 1); pb = np.stack([G[k][b[:, k]] for k in range(3)], 1); acc += np.where(m[:, None], pa + (pb - pa) * t[:, None], 0); n += m
    P = acc / n[:, None]; quads = []
    for ax in range(3):
        o = [(ax + 1) % 3, (ax + 2) % 3]; sl = [slice(1, -1)] * 3; sl[ax] = slice(0, -1); A = F[tuple(sl)] < 0; sl[ax] = slice(1, None); Bq = F[tuple(sl)] < 0; e = np.argwhere(A != Bq); e[:, o[0]] += 1; e[:, o[1]] += 1
        flip = (F[tuple(e.T)] < 0); c4 = []
        for u, v in ((-1, -1), (0, -1), (0, 0), (-1, 0)): a = e.copy(); a[:, o[0]] += u; a[:, o[1]] += v; c4.append(idx[tuple(a.T)])
        q4 = np.stack(c4, 1); q4[~flip] = q4[~flip][:, ::-1]; quads.append(q4)
    return P, np.concatenate(quads)

# ---- the parts laid on: ears, eyes, tags, tail ----------------------------------------------------------------------
class Mesh:
    def __init__(s): s.P, s.N, s.C, s.U, s.W, s.T = [], [], [], [], [], []; s.n = 0
    def add(s, P, T, N, C, U, W): s.P.append(P); s.N.append(N); s.C.append(C); s.U.append(U); s.W.append(W); s.T.append(np.asarray(T) + s.n); s.n += len(P)
    def done(s): return [np.concatenate(a).astype(np.float32) for a in (s.P, s.N, s.C, s.U, s.W)] + [np.concatenate(s.T).astype(np.int64)]
def normals(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def grid(f, nu, nv, wrap=False):
    P = np.array([f(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]); T = []
    for i in range(nu):
        for j in range(nv): a = i * (nv + 1) + j; b = a + nv + 1; T += [(a, b, a + 1), (a + 1, b, b + 1)]
    return P, np.array(T)
def solid(m, P, T, col, u, w, up=None):
    N = normals(P, T); m.add(P, T, N, np.tile(np.array(col, float), (len(P), 1)) if np.ndim(col) == 1 else col, np.tile(np.array(u, float), (len(P), 1)) if np.ndim(u) == 1 else u, w)
def only(n, b): w = np.zeros((n, len(BONES))); w[:, B[b]] = 1; return w
# what each point is made of (U.x): 0 hair, 1 bare wet skin (muzzle, eye), 2 horn (hooves), 3 bare skin (udder), 4 tag, 5 long hair (switch); U.y: how much darker its breed has it there
srgb = lambda h: np.array([(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255])
def lerp(a, b, t): t = np.asarray(t)[..., None]; return a * (1 - t) + b * t
def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def paint(cow, P, N):
    """colour, kind of surface and darkness of the skin's points"""
    k, x, y, z = cow.kind, P[:, 0], P[:, 1], np.abs(P[:, 2]); q = P - cow.h0; t = q @ cow.hx / cow.D['headL']; v = q @ cow.hu; head = ((x > .93) & (t > -.05) & (v > -.24)).astype(float); U = np.zeros((len(P), 2)); F, H, D = cow.D['F'], cow.D['H'], cow.D
    # shade: how far out of the light a point lies
    ao = np.zeros(len(P))
    for h, a in ((.02, .34), (.06, .33), (.14, .33)): ao += a * np.clip(cow.field((P + N * h).astype(np.float32)) / h, 0, 1)
    ao = .52 + .48 * np.clip(ao * 1.12, 0, 1)
    if k == 'dairy': base, dark, pale, skin = srgb(0xa9713f), srgb(0x3a261b), srgb(0xd9b98e), srgb(0xd9a48c)
    else: base, dark, pale, skin = srgb(0x1d1a19), srgb(0x0f0d0d), srgb(0x2a2422), srgb(0x3a2f2d)
    C = np.tile(base, (len(P), 1)); belly = ss(-N[:, 1], .15, .95) * ss(y, .95, .62) * ss(x, .62, .40); inner = ss(z, .16, .10) * ((y < .85) & (y > .45)); C = lerp(C, pale, np.clip(belly * .85 + inner * .5, 0, .9))
    leg = ((y < .60) & ((np.abs(x - F[2][0]) < .13) | (np.abs(x - H[2][0] - .03) < .17)) & (z > .06)).astype(float); dk = leg * (.25 + .5 * ss(y, .46, .30) - .35 * ss(y, .20, .10))
    dk = np.maximum(dk, ss(x, .55, .95) * .35 * (1 - head)); dk = np.maximum(dk, .30 * ss(y, .95, 1.20) * ss(np.abs(x - .45), .28, .05)); dk = np.maximum(dk, .22 * ss(x, -.62, -.84))
    eye = np.linalg.norm(P - np.array(cow.at(.345, .012, .1)) * [1, 1, 0] - np.stack([0 * z, 0 * z, np.sign(P[:, 2]) * .1 * D['headW']], 1), axis=1)
    fd = np.where(head > 0, .42 + .30 * ss(t, .45, .78) - .55 * ss(v, .02, .055) * ss(t, .62, .30) * ss(z, .07, .02) - .25 * ss(v, -.06, -.12), 0); fd = np.maximum(fd, head * .95 * ss(eye, .050, .026)); dk = np.where(head > 0, np.maximum(fd, 0), dk)
    # the muzzle: its white ring, then the bare black nose
    ring = head * ss(t, .69, .82) * ss(t, .91, .85); nose = head * ss(t + .09 * ss(v, .0, .04) * ss(z, .055, .03), .872, .915)
    if k == 'dairy': C = lerp(C, srgb(0xe6d9c4), ring * .85); dk = dk * (1 - ring)
    lip = head * ss(np.abs(v + .038 * D['headD']), .007, .002) * ss(t, .76, .82); C = lerp(C, srgb(0x2b2524), nose); C = lerp(C, srgb(0x120e0e), np.clip(lip, 0, 1)); U[:, 0] = np.where(nose > .5, 1, U[:, 0]); dk *= 1 - nose
    nost = np.linalg.norm(np.stack([x, y, z], 1) - np.array(cow.at(.965, .010, .043)), axis=1); C = lerp(C, srgb(0x0a0707), head * ss(nost, .016, .009))
    # hooves, dew claws
    hoof = ss(y, .078, .070) if False else (y < .066 + .5 * np.clip(np.where(x < 0, H[4][0], F[4][0]) - x, -.05, .02) * -.4).astype(float); C = lerp(C, srgb(0x2c2622) if k == 'dairy' else srgb(0x171413), hoof); U[:, 0] = np.where(hoof > .5, 2, U[:, 0]); dk *= 1 - hoof
    # udder
    if D['udder'] > .9: ud = ((x > -.70) & (x < -.255) & (z < .155) & (y < .70) & (y > .42)).astype(float) * ss(y, .70, .60) * ss(x, -.265, -.31) * ss(z, .150, .128)
    else: ud = ((x > -.66) & (x < -.38) & (z < .11) & (y < .66) & (y > .5)).astype(float) * ss(y, .64, .59)
    ud = ud * (np.abs(x - H[2][0]) > .0); C = lerp(C, skin, ud * .92); U[:, 0] = np.where(ud > .5, 3, U[:, 0]); dk *= 1 - ud
    U[:, 1] = np.clip(dk, 0, 1); return C * ao[:, None], U, dark

def extras(cow, m, lod):
    D = cow.D; k = cow.kind; hair = srgb(0x7a4f30) if k == 'dairy' else srgb(0x171414); inside = srgb(0xcfa58c) if k == 'dairy' else srgb(0x2b2422); at = cow.at; info = {}
    nu, nv = ((9, 8), (5, 4), (2, 2))[lod]
    for sd, bn in ((-1, 'earL'), (1, 'earR')):
        root = V(*at(.09, -.008, .070)) * [1, 1, sd]; out = np.array([-.14, .02, sd * 1.0]); out /= np.linalg.norm(out); info[bn] = [float(q) for q in root]
        fw = np.array([.80, .42, .0]); fw -= out * (fw @ out); fw /= np.linalg.norm(fw); wd = np.cross(out, fw); L, Wd = .185 if k == 'dairy' else .165, .055
        def ear(u, v, back):
            s_ = (v - .5) * 2; w = Wd * (math.sin(math.pi * min(1, .16 + .84 * u) ** .80) ** .75 if u < 1 else 0) + .003; cup = .040 * (1 - s_ * s_) * (1 - u * .55)
            return root - out * .02 + out * (u * L + .02 * u) - fw * (cup + back * (.007 if abs(s_) < .99 else 0)) + wd * s_ * w + np.array([0, -.045 * u * u, 0])
        for back in (0, 1):
            P, T = grid(lambda u, v: ear(u, v, back), nu, nv)
            if (sd > 0) == (back == 0): T = T[:, ::-1]
            u = np.repeat(np.linspace(0, 1, nu + 1), nv + 1); s_ = np.tile(np.linspace(-1, 1, nv + 1), nu + 1); C = np.tile(hair, (len(P), 1)) if back else lerp(np.tile(inside, (len(P), 1)), hair, np.clip(np.abs(s_) ** 4 + .15 + u * .35, 0, 1)); C = C * (1 if back else (.55 + .45 * np.clip(u * 2, 0, 1)))[:, None] if not back else C
            W = np.zeros((len(P), len(BONES))); e = ss(u, .0, .3); W[:, B[bn]] = e; W[:, B['head']] = 1 - e; solid(m, P, T, C, np.stack([0 * u, .25 + .5 * (np.abs(s_) > .8) * (k == 'dairy') + 0 * u], 1), W)
        # its tag: a stud through the ear and the yellow leaf hanging before it; U.y runs over the leaf for its number
        c = np.array(ear(.42, .30 if sd > 0 else .30, 0)) + fw * .006; dn = np.array([0, -1.0, 0]); ax = out - dn * (out @ dn); ax /= np.linalg.norm(ax); nn = np.cross(ax, dn); nn *= np.sign(nn[0]); tw, th = .029, .070
        if lod < 2:
            Q = [];
            for f in (1, -1): Q += [c + nn * (.003 * f + .004) + ax * a * (.55 if e == 0 else 1) * tw + dn * (e * th - .006) for a, e in ((-1, 0), (1, 0), (-1, .4), (1, .4), (-1, 1), (1, 1))]
            T = [];
            for i in (0, 1): o = i * 6; tt = [(0, 2, 1), (1, 2, 3), (2, 4, 3), (3, 4, 5)]; T += [tuple(o + (a if (i == 0) == (np.dot(np.cross(Q[2] - Q[0], Q[1] - Q[0]), nn) > 0) else b) for a, b in zip(q, q[::-1])) for q in tt]
            sg = np.sign(np.dot(ax, np.cross(np.array([0, 1, 0]), nn))); uv = np.array([(4 + .1 + .8 * (a * sg * (.55 if e == 0 else 1) * .5 + .5), e) if f > 0 else (4 + .1 + .8 * (-a * sg * (.55 if e == 0 else 1) * .5 + .5), e) for f in (1, -1) for a, e in ((-1, 0), (1, 0), (-1, .4), (1, .4), (-1, 1), (1, 1))])
            solid(m, np.array(Q), np.array(T), srgb(0xf0c419), uv, only(12, bn))
        # the eye in its lids
        if lod < 2:
            c = np.array(at(.345, .012, .0905)) * [1, 1, sd]; n1, n2 = (10, 7) if lod == 0 else (6, 4); r = .0225; o = np.array([.18, .10, sd * 1.0]); o /= np.linalg.norm(o); a1 = cow.hx.astype(float); a1 = a1 - o * (a1 @ o); a1 /= np.linalg.norm(a1); a2 = np.cross(o, a1)
            P, T = grid(lambda u, v: c + r * (o * math.cos(v * 1.75) + (a1 * math.cos(u * math.tau) + a2 * math.sin(u * math.tau)) * math.sin(v * 1.75)), n1, n2); nn_ = normals(P, T); T = T if ((P - c) * nn_).sum() > 0 else T[:, ::-1]; N = (P - c) / r
            vv = np.tile(np.linspace(0, 1, n2 + 1), n1 + 1); m.add(P, T, N, lerp(np.tile(srgb(0x0b0808), (len(P), 1)), srgb(0x2e1a10), ss(vv, .35, .6)), np.tile([1.0, 0], (len(P), 1)), only(len(P), 'head'))
            if lod == 0:   # upper and lower lid: two rolls of skin over it, the lashes' dark edge
                for up in (1, -1):
                    a3 = a2 * np.sign(a2 @ cow.hu.astype(float)) * up; op = .0145 if up > 0 else .0135
                    def lid(u, v): w = (u - .5) * 2; ang = v * 2.6 - .5; cen = c + o * (.0145 - .009 * w * w) + a1 * w * .032 + a3 * op * (1 - w * w) ** .8; return cen + (o * math.sin(ang) + a3 * -math.cos(ang) * -1) * (.0058 * (1 - .45 * w * w))
                    P, T = grid(lid, 9, 4); N = normals(P, T); ce = P.mean(0) - o * .02
                    if ((P - ce) * N).sum() < 0: T = T[:, ::-1]
                    solid(m, P, T, srgb(0x2a1c16) if k == 'dairy' else srgb(0x0d0b0b), (0, .0), only(len(P), 'head'))
    # the tail: 6 bones, a rope as thick as a thumb, its switch of long hair
    tx, ty = D['tail']; J = [(tx + .035, ty + .012), (tx - .022, ty - .05), (tx - .036, ty - .19), (tx - .034, ty - .34), (tx - .028, ty - .49), (tx - .022, ty - .63), (tx - .020, ty - .86)]; info['tail'] = J
    ts = np.array([0, .10, .25, .42, .60, .76, 1.0]); jx, jy = [np.array([j[i] for j in J]) for i in (0, 1)]; r0 = 1.0 if k == 'dairy' else 1.2
    ns, nr = ((22, 9), (11, 6), (6, 4))[lod]; rad = lambda u: np.interp(u, [0, .06, .2, .5, .70, .80, .90, .97, 1], np.array([.030, .027, .0175, .0125, .0115, .024, .030, .017, .003]) * r0)
    f = lambda u, v: np.array([np.interp(u, ts, jx) + rad(u) * math.cos(v * math.tau) * 1.0, np.interp(u, ts, jy), rad(u) * math.sin(v * math.tau)]); P, T = grid(f, ns, nr); T = T if (normals(P, T) * (P - np.stack([np.interp(np.repeat(np.linspace(0, 1, ns + 1), nr + 1), ts, jx), P[:, 1], 0 * P[:, 0]], 1))).sum() > 0 else T[:, ::-1]
    def tw(u):
        w = np.zeros((len(u), len(BONES))); e = np.interp(u, ts, np.arange(7)); fl = np.clip(np.floor(e), 0, 5).astype(int); r = e - fl; i = np.arange(len(u)); nx = np.where(r > .5, np.minimum(fl + 1, 5), np.maximum(fl - 1, 0)); b = np.abs(r - .5); w[i, B['tail1'] + fl] += 1 - b * .999; w[i, B['tail1'] + nx] += b * .999; w[u < .04] = 0; w[u < .04, B['pelvis']] = 1; return w
    u = np.repeat(np.linspace(0, 1, ns + 1), nr + 1); sw = ss(u, .70, .80); solid(m, P, T, lerp(np.tile(hair * 1.25 if k == 'dairy' else hair, (len(P), 1)), srgb(0x1a120e), sw), np.stack([np.where(u > .74, 5, 0), .2 + 0 * u], 1), tw(u))
    if lod == 0:
        rng = np.random.default_rng(4)
        for i in range(26):   # locks of the switch
            a, u0, u1 = rng.uniform(0, math.tau), rng.uniform(.72, .84), rng.uniform(.93, 1.05); r = rng.uniform(.010, .026) * r0; w = .006
            def lock(t_, v): uu = u0 + (u1 - u0) * t_; c = np.array([np.interp(uu, ts, jx), np.interp(min(uu, 1), ts, jy) - max(0, uu - 1) * .9, 0]); q = r * (math.sin(min(1, t_ * 1.25) * math.pi * .62) + .25) * (1 - .35 * t_); d = np.array([math.cos(a), 0, math.sin(a)]); e = np.array([-d[2], 0, d[0]]); return c + d * (q + (.003 if abs(v - .5) < .1 else 0)) + e * (v - .5) * 2 * w * (1 - t_ * .92)
            P, T = grid(lock, 4, 2); N = normals(P, T); T = T if N[:, 0].dot(np.full(len(P), math.cos(a))) + N[:, 2].sum() * math.sin(a) > 0 else T[:, ::-1]; uu = np.repeat(np.linspace(0, 1, 5), 3) * (u1 - u0) + u0
            solid(m, P, T, srgb(0x2a1c14) if i % 3 else srgb(0x120c0a), (5, 0), tw(np.minimum(uu, 1)))
    return info

# ---- Blender: thin the skin out, keeping what the eye goes to ------------------------------------------------------
def thin(P, Q, tris, cow):
    import bpy
    me = bpy.data.meshes.new('skin'); me.from_pydata(P.tolist(), [], Q.tolist()); ob = bpy.data.objects.new('skin', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    x, y = P[:, 0], P[:, 1]; w = np.where((x > .97) & (y > .8), .97, np.where(y < .16, .7, np.where((x < -.25) & (x > -.72) & (y < .62) & (np.abs(P[:, 2]) < .16), .8, np.where(y < .6, .5, .25)))); g = ob.vertex_groups.new(name='keep')
    for lv in np.unique(w): g.add(np.nonzero(w == lv)[0].tolist(), float(lv), 'REPLACE')
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris / (2 * len(Q)); md.vertex_group = 'keep'; md.invert_vertex_group = True; md.vertex_group_factor = 1.0; md.use_symmetry = True; md.symmetry_axis = 'Z'; md.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); n = len(e.vertices); a = np.empty(n * 3, np.float32); e.vertices.foreach_get('co', a); e.calc_loop_triangles(); t = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', t); bpy.data.objects.remove(ob); return a.reshape(-1, 3), t.reshape(-1, 3)

def build(kind, tris=(14000, 1900, 420)):
    cow = Cow(kind); P, Q = nets(cow); print(kind, 'fine', len(P), len(Q), P.min(0), P.max(0)); lods = []; info = None
    for lod, n in enumerate(tris):
        p, t = thin(P, Q, n, cow); e = .004 if lod == 0 else .010 if lod == 1 else .02; N = np.stack([cow.field(p + V(*[e * (i == k) for i in range(3)])) - cow.field(p - V(*[e * (i == k) for i in range(3)])) for k in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        gn = normals(p, t)
        if (gn * N).sum() < 0: t = t[:, ::-1]; gn = -gn
        bad = (gn * N).sum(1) < .2; N[bad] = gn[bad]
        C, U, dark = paint(cow, p, N); W = cow.weights(p)
        # weights evened out along the skin
        ed = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
        for _ in range((5, 3, 1)[lod]):
            S = np.zeros_like(W); c = np.zeros(len(W)); np.add.at(S, ed[:, 0], W[ed[:, 1]]); np.add.at(S, ed[:, 1], W[ed[:, 0]]); np.add.at(c, ed[:, 0], 1); np.add.at(c, ed[:, 1], 1); W = W * .5 + .5 * S / np.maximum(c, 1)[:, None]
        m = Mesh(); m.add(p, t, N, C, U, W); i = extras(cow, m, lod); info = info or i; lods.append(m.done()); print(kind, 'lod', lod, 'verts', m.n, 'tris', len(lods[-1][5]))
    D = cow.D; nb = NECKB[kind]; rest = {'pelvis': (-.52, 1.02, 0), 'loin': (-.30, 1.02, 0), 'chest': (.10, 1.0, 0), 'neck1': (*nb[0], 0), 'neck2': (*nb[1], 0), 'head': (*nb[2], 0), 'jaw': cow.at(.16, -.055, 0), 'earL': info['earL'], 'earR': info['earR'], 'udder': (-.48, .72, 0)}
    for k in range(6): rest['tail%d' % (k + 1)] = (*info['tail'][k], 0)
    for l, J in (('F', D['F']), ('H', D['H'])):
        for k in range(4): rest[l + 'L%d' % k] = (J[k][0], J[k][1], -J[k][2]); rest[l + 'R%d' % k] = J[k]
    return lods, dict(bones=BONES, rest=[[round(float(a), 4) for a in rest[b]] for b in BONES], toe={'F': [round(q, 4) for q in D['F'][4]], 'H': [round(q, 4) for q in D['H'][4]]}, tailEnd=[round(float(q), 4) for q in info['tail'][6]],
        muzzle=[round(float(q), 4) for q in cow.at(1.0, -.02, 0)], eye=[round(float(q), 4) for q in cow.at(.345, .012, .1)], dark=[round(float(q), 3) for q in dark], headAt=[round(float(q), 4) for q in cow.h0])

# ---- the file: small numbers, one mesh for each distance -------------------------------------------------------------
def glb(path, lods, extras_):
    buf, views, accs, meshes, nodes = b'', [], [], [], []
    def put(a, ct, typ, norm=False, target=34962, mm=False):
        nonlocal buf
        while len(buf) % 4: buf += b'\0'
        v = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes, 'target': target}
        if target == 34962: v['byteStride'] = a.strides[0]
        views.append(v); buf += a.tobytes(); c = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(a), 'type': typ}
        if norm: c['normalized'] = True
        if mm: c['min'], c['max'] = [int(q) for q in a[:, :3].min(0)], [int(q) for q in a[:, :3].max(0)]
        accs.append(c); return len(accs) - 1
    for i, (P, N, C, U, W, T) in enumerate(lods):
        pad = lambda a, dt: np.concatenate([a, np.zeros((len(a), 1), a.dtype)], 1).astype(dt)
        o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
        at = {'POSITION': put(pad(np.round(P / 2 * 32767), np.int16), 5122, 'VEC3', True, mm=True), 'NORMAL': put(pad(np.round(N * 127), np.int8), 5120, 'VEC3', True), 'COLOR_0': put(pad(np.round(np.clip(C, 0, 1) * 255), np.uint8), 5121, 'VEC4', True), 'TEXCOORD_0': put(np.round(np.clip(U / 8, 0, 1) * 65535).astype(np.uint16), 5123, 'VEC2', True), 'JOINTS_0': put(o.astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': put(wi.astype(np.uint8), 5121, 'VEC4', True)}
        ix = put(T.astype(np.uint16).reshape(-1), 5123, 'SCALAR', target=34963); meshes.append({'name': 'lod%d' % i, 'primitives': [{'attributes': at, 'indices': ix, 'material': 0}]}); nodes.append({'name': 'lod%d' % i, 'mesh': i, 'scale': [2, 2, 2]})
    while len(buf) % 4: buf += b'\0'
    nodes.append({'name': 'rig', 'extras': extras_}); j = {'asset': {'version': '2.0', 'generator': 'tools/blender/cattle/cattle.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': 'coat'}], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(buf)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(buf), b'BIN\0') + buf); print(path, os.path.getsize(path) // 1024, 'KB')

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for kind in [q for q in a if q in BREED] or list(BREED):
        lods, ex = build(kind); glb(os.path.join(OUT, kind + '-cattle.glb'), lods, ex)
        if os.environ.get('KELO_SHOTS'): import shots; shots.shoot(kind, lods, os.environ['KELO_SHOTS'])
