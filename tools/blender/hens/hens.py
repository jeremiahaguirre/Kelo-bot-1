# The farm's laying hens (js/hens.js): one skin of 17 bones for every plumage, and the rooster grows out of the hen, corner by corner (as the calf out of the cow).
# Real sizes in metres, facing +x, feet on y = 0. A laying hen of about 2 kg: some 0.42 m from beak to tail, her back 0.29 m up, her belly 0.10 m and her head 0.39 m: round and heavy, fluff to the hocks; a rooster a sixth taller
# (est. from breed descriptions, not measured off a bird). Feathers, combs and colours: the shape is here, the plumages are painted by js/hens.js.
# blender -b --python tools/blender/hens/hens.py  ->  assets/models/animals/laying-hen.glb
import os, sys, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../cattle'))
import cattle as C
BONES = ['body', 'tail', 'neck1', 'neck2', 'head', 'jaw', 'wingL', 'wingR', 'thL', 'shL', 'ftL', 'toL', 'thR', 'shR', 'ftR', 'toR', 'crop']
B = {n: i for i, n in enumerate(BONES)}; NB = 20; TAU = math.tau
# what a part is painted as (the colour's red channel, sixteenths): 0 the feathered body, 1 wing, 2 tail, 3 thigh, 4 red skin, 5 horn, 6 shank, 7 iris, 8 pupil, 9 ear
# her body from the rump to the beak: x, y, slope of the path (degrees), half width, up, down
HEN = dict(body=[(-.176, .285, 26, .006, .006, .006), (-.156, .270, 20, .056, .044, .066), (-.112, .241, 10, .089, .062, .112), (-.045, .220, 0, .105, .068, .124), (.022, .218, 6, .107, .066, .121),
                 (.082, .231, 22, .097, .062, .104), (.119, .258, 46, .075, .055, .078), (.134, .288, 68, .056, .047, .056), (.141, .317, 78, .043, .039, .042), (.147, .341, 74, .0315, .0305, .0315),
                 (.156, .360, 46, .0250, .0260, .0240), (.174, .3695, 8, .0205, .0205, .0195), (.192, .3655, -14, .0135, .0140, .0135), (.203, .3615, -18, .0070, .0078, .0072)],
           hip=(-.004, .174, .050), hock=(-.022, .082, .050), ank=(.006, .013, .052), thigh=.050, shank=.0060, comb=.86, watt=1.0, toe=.050, spur=.0001,
           tail=[(.112, 60, 3, .05), (.116, 55, 7, .10), (.117, 50, 11, .12), (.115, 45, 15, .14), (.111, 40, 19, .16), (.105, 35, 23, .18), (.097, 30, 27, .20), (.087, 25, 31, .22)], root=(-.142, .278), bw=.0145)
COCK = dict(body=[(-.178, .330, 30, .006, .006, .006), (-.155, .316, 26, .045, .042, .050), (-.112, .286, 18, .074, .060, .080), (-.045, .262, 10, .090, .068, .090), (.026, .264, 14, .092, .066, .088),
                  (.080, .285, 32, .082, .062, .080), (.112, .320, 54, .066, .054, .064), (.127, .362, 74, .051, .046, .051), (.134, .404, 82, .038, .037, .038), (.140, .438, 78, .028, .029, .027),
                  (.150, .461, 48, .0245, .0255, .0235), (.170, .471, 8, .0210, .0210, .0200), (.190, .467, -14, .0140, .0145, .0140), (.202, .463, -18, .0078, .0085, .0080)],
            hip=(-.004, .216, .049), hock=(-.026, .112, .051), ank=(.006, .0145, .054), thigh=.036, shank=.0068, comb=2.05, watt=2.3, toe=.058, spur=.014,
            tail=[(.275, 78, 4, 1.9), (.255, 72, 8, 1.75), (.215, 64, 13, 1.5), (.180, 56, 18, 1.1), (.150, 48, 23, .8), (.132, 41, 28, .5), (.118, 34, 32, .35), (.100, 27, 36, .2)], root=(-.144, .324), bw=.0135)
Q = [dict(nu=42, nv=26, wu=18, wv=12, bl=8, tb=8, cb=22, ell=10, full=True), dict(nu=20, nv=12, wu=8, wv=6, bl=4, tb=5, cb=10, ell=5, full=True), dict(nu=9, nv=7, wu=4, wv=4, bl=2, tb=3, cb=4, ell=3, full=False)]

class Mesh:
    def __init__(s): s.P, s.C, s.U, s.W, s.T, s.n = [], [], [], [], [], 0
    def add(s, P, T, kind, shade, U, W):
        n = len(P); W = np.broadcast_to(W, (n, NB)); s.P.append(P); s.C.append(np.stack([np.full(n, kind / 16), np.broadcast_to(shade, n), np.zeros(n)], 1)); s.U.append(np.broadcast_to(U, (n, 2))); s.W.append(W); s.T.append(np.array(T) + s.n); s.n += n
    def out(s): return [np.concatenate(q).astype(float) for q in (s.P, s.C, s.U, s.W)] + [np.concatenate(s.T)]
def one(**k):
    w = np.zeros(NB)
    for n, v in k.items(): w[B[n]] = v
    return w
def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def quads(nu, nv, flip=False):
    T = []
    for i in range(nu):
        for j in range(nv): a = i * (nv + 1) + j; b = a + nv + 1; T += [(a, a + 1, b), (a + 1, b + 1, b)] if flip else [(a, b, a + 1), (a + 1, b, b + 1)]
    return T
def ell(c, r, n, rot=0):   # c, radii, in the plane of her profile turned by rot
    P = []; m = max(4, n)
    for i in range(n + 1):
        for j in range(m + 1): a, b = math.pi * i / n, TAU * j / m; x, y, z = r[0] * math.cos(a), r[1] * math.sin(a) * math.cos(b), r[2] * math.sin(a) * math.sin(b); P.append((c[0] + x * math.cos(rot) - y * math.sin(rot), c[1] + x * math.sin(rot) + y * math.cos(rot), c[2] + z))
    return np.array(P), quads(n, m)
def tube(pts, rad, n, m=None):
    pts = np.array(pts, float); P = []; d0 = pts[-1] - pts[0]; side = np.cross(d0, (0, 1, 0)); side = (0, 0, 1) if np.linalg.norm(side) < 1e-6 else side / np.linalg.norm(side)
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d = d / np.linalg.norm(d); u = np.cross(side, d); u /= np.linalg.norm(u); v = np.cross(d, u)
        for j in range(n + 1): a = TAU * j / n; P.append(p + rad[i] * (u * math.cos(a) + v * math.sin(a)))
    return np.array(P), quads(len(pts) - 1, n, True)

def bird(K, q):
    m = Mesh(); S = np.array(K['body'], float); s = np.r_[0, np.cumsum(np.hypot(np.diff(S[:, 0]), np.diff(S[:, 1])))]; s /= s[-1]
    t = np.linspace(0, 1, q['nu'] + 1); t = t + .035 * np.sin(TAU * t) * -1 if q['full'] else np.r_[0, .09, .22, .36, .5, .63, .76, .86, .95, 1]
    X = [C.pchip(t, s, S[:, k]) for k in range(6)]; h0 = np.array(HEN['body']); nv = q['nv']; P, U, W, sh = [], [], [], []; rows = 0
    for i in range(len(t)):
        x, y, an, w, up, dn = [float(k[i]) for k in X]; an = math.radians(an); f = t[i]; rows = f * 30
        for j in range(nv + 1):
            a = TAU * j / nv; c, z = math.cos(a), math.sin(a); r = (up if c > 0 else dn) * c; P.append((x - math.sin(an) * r, y + math.cos(an) * r, w * z)); U.append((rows / 8, j / nv * 4))   # (feathers a finger long on her back, short on the neck; the shader has the rest)
            n1, n2, hd = ss(f, .50, .66), ss(f, .64, .77), ss(f, .74, .87); g = one(body=1 - n1, neck1=n1 * (1 - n2), neck2=n2 * (1 - hd), head=hd); g[B['tail']] = .5 * (1 - ss(f, 0, .10)); g[B['body']] *= 1 - g[B['tail']]; W.append(g)
            sh.append(1 - .16 * ss(-c, .1, 1) * (1 - ss(f, .45, .6)) - .12 * abs(z) * (f < .5))
    m.add(np.array(P), quads(len(t) - 1, nv, True), 0, np.array(sh), np.array(U), np.array(W))
    G = lambda f: [float(C.pchip(np.array([f]), s, S[:, k])[0]) for k in range(6)]
    # wings: folded along her side, the shoulder forward, the long feathers one over the other to a point before the tail
    a, b = G(.56), G(.16); nu, nv = q['wu'], q['wv']
    for sg, bone in ((-1, 'wingL'), (1, 'wingR')):
        P, U, sh = [], [], []
        for i in range(nu + 1):
            u = (i / nu) ** 1.4; fr = max(0, 1 - u / .16); x = a[0] - .004 + (b[0] - .035 - a[0]) * u; f = np.interp(-x, -S[::-1, 0][S[::-1, 0] < .12], s[::-1][S[::-1, 0] < .12]); g = G(min(.6, max(.03, f))); hh = (.064 * math.sin(math.pi * min(1, .17 + u * .83) ** .8) ** .7 if u < 1 else 0) * math.sqrt(1 - fr ** 2 * .96) + .004
            yc = g[1] + .012 + .010 * u - .030 * math.sin(math.pi * u) * .5
            for j in range(nv + 1):
                v = 2 * j / nv - 1; yy = yc + hh * v; k = max(0, 1 - ((yy - g[1]) / (g[4] if yy > g[1] else g[5])) ** 2); out = max(g[3] * math.sqrt(k), g[3] * .62) + .014 * (1 - v ** 4) * (1 - u ** 3) * (1 - fr ** 2) + .003 - .009 * fr ** 2
                P.append((x - .010 * v * (1 - u), yy, sg * out)); U.append((u * 7 / 8 * 1.0, (v + 1) / 2)); sh.append(1 - .35 * (1 - ss(v, -1, -.55)))
        P = np.array(P); N = len(P); Pin = P.copy(); vv = np.tile(2 * np.arange(nv + 1) / nv - 1, nu + 1); uu = np.repeat(np.arange(nu + 1) > 0, nv + 1); Pin[:, 2] -= sg * .012 * (1 - vv ** 6) * uu;   # (closed along its edges)
        m.add(P, quads(nu, nv, sg > 0), 1, np.array(sh), np.array(U), one(**{bone: 1})); m.add(Pin, quads(nu, nv, sg < 0), 1, .5, np.array(U), one(**{bone: 1}))
    # tail: eight pairs of feathers closed to a tent, each a little hollow and round at its tip; the rooster's bend over in sickles. Short coverts of the body's colour lie over their roots
    full, mid = q['full'], q['bl'] == 4; pick = range(8) if q['bl'] > 4 else (0, 1, 3, 4, 6, 7) if mid else (0, 3, 7); wk = 1 if q['bl'] > 4 else 1.3 if mid else 2.2; rx, ry = K['root']
    F = [(*K['tail'][k], k, 0) for k in pick] + ([(K['tail'][k][0] * f, K['tail'][k][1] + 2, K['tail'][k][2] + 5, .25, k, 1) for k, f in ((0, .42), (2, .50), (4, .54), (6, .55))] if q['bl'] > 4 else [])
    for (L, an, spread, bend, k, cov) in F:
        for sg in (-1, 1):
            n = 4 if cov else q['bl']; hollow = q['bl'] > 4; P, U, In, Ui = [], [], [], []; p = np.array([rx + (.026 if cov else .012), ry - .002 * k, sg * (.004 + .0024 * k + (.0055 if cov else 0))]); an_, st = math.radians(180 - an), L / n; bw = K['bw'] * wk * (1.1 if cov else 1)
            for i in range(n + 1):
                f = i / n; wd = bw * (.50 + .62 * math.sin(math.pi * min(1, f * .62 + .12))) * math.sqrt(max(.02, 1 - max(0, (f - .72) / .28) ** 2)); d = np.array([math.cos(an_), math.sin(an_), sg * math.sin(math.radians(spread)) * .55 * (1 - .5 * f)]); d /= np.linalg.norm(d); ac = np.cross(d, (0, 0, sg)); ac = ac / np.linalg.norm(ac) * .9 + np.array([0, 0, sg * -.30]); ac /= np.linalg.norm(ac)
                nn = np.cross(ac, d); nn = nn * np.sign(nn[2]) * sg / np.linalg.norm(nn)
                for j in ((-1, 0, 1) if hollow else (-1, 1)): P.append(p + ac * wd * j + nn * (.0026 * (1 - abs(j)) + .0008)); U.append((f, (j + 1) / 2))
                for j in (-1, 1): In.append(p + ac * wd * j); Ui.append((f, (j + 1) / 2))
                p = p + d * st; an_ += bend / n
            P, In = np.array(P), np.array(In); c = 2 if hollow else 1; Ta = quads(n, c); a, b, e_ = P[list(Ta[0])]; fl = np.dot(np.cross(b - a, e_ - a), nn) < 0
            kd = 3 if cov else 2; Uo, Uj = np.array(U), np.array(Ui); W_ = one(tail=.75, body=.25) if cov else one(tail=1); m.add(P, [(a, c_, b) for a, b, c_ in Ta] if fl else Ta, kd, 1 if cov else .95 - .025 * k, Uo * (.55, 1) if cov else Uo, W_)
            if not cov: Ta = quads(n, 1); m.add(In, Ta if fl else [(a, c_, b) for a, b, c_ in Ta], 2, .62, Uj, W_)
    # head: comb, wattles, ears, face, eyes, beak
    hx, hy = G(.885)[:2]; e, hd = q['ell'], one(head=1); cb, n = K['comb'], q['cb']; P, U = [], []; bx = G(.80); ex = G(.965)
    for sd in (-1, 1):
        P = []
        for i in range(n + 1):
            u = i / n; g = G(.965 - .165 * u); top = np.array([g[0] - math.sin(math.radians(g[2])) * g[4], g[1] + math.cos(math.radians(g[2])) * g[4]]); pt = abs(math.sin(math.pi * (u * 5 + .02))) ** .8; hh = cb * (.004 + .016 * math.sin(math.pi * (.12 + .82 * u)) * (.45 + .55 * pt)); lean = -.35 * u
            for j in range(3): v = j / 2; P.append((top[0] + lean * hh * v - .006 * cb * u * v, top[1] - .004 + (hh + .004) * v, sd * (.0030 * (1 - .75 * v) * (.8 + .2 * cb))))
        m.add(np.array(P), quads(n, 2, sd > 0), 4, 1, (0, 0), hd)
    w = K['watt']; jw = one(head=.5, jaw=.5)
    for sg in (-1, 1):
        c = G(.945); P, T_ = ell((c[0] - .001, c[1] - c[5] - .009 * w ** .8, sg * .0055), (.0062 * w ** .7, .0115 * w ** .85, .0026), e, .15); m.add(P, T_, 4, .92, (0, 0), jw)
        c = G(.895); P, T_ = ell((c[0] - .001, c[1] + .001, sg * (c[3] - .0048)), (.0112, .0088, .0058), e, -.2); m.add(P, T_, 4, .85, (0, 0), hd)
        c = G(.85); P, T_ = ell((c[0] - .002, c[1] - .007, sg * (c[3] - .0030)), (.0052 * w ** .4, .0068 * w ** .4, .0040), max(3, e - 2)); m.add(P, T_, 9, .95, (0, 0), hd)
        c = G(.905); r = .0044 if q['full'] else .0052; z = c[3] + .0008; P, T_ = ell((c[0] + .001, c[1] + .0035, sg * (z - .0018)), (r, r, .0034), e); m.add(P, T_, 7 if q['full'] else 8, 1, (0, 0), hd)
        if q['full']: P, T_ = ell((c[0] + .0012, c[1] + .0035, sg * (z + .0004)), (.0023, .0023, .0015), max(4, e - 3)); m.add(P, T_, 8, 1, (0, 0), hd)
    g = G(.985); k = K['shank'] / .0055; L = .021 * k ** .5
    pts = [(g[0] - .004, g[1] + .0010, 0), (g[0] + L * .35, g[1] - .0008, 0), (g[0] + L * .7, g[1] - .0045, 0), (g[0] + L, g[1] - .0110, 0)]; P, T_ = tube(pts, [.0076, .0060, .0038, .0006], max(4, q['tb'])); m.add(P, T_, 5, 1, (0, 0), hd)
    pts = [(g[0] - .005, g[1] - .0045, 0), (g[0] + L * .35, g[1] - .0060, 0), (g[0] + L * .74, g[1] - .0088, 0)]; P, T_ = tube(pts, [.0060, .0044, .0010], max(4, q['tb'])); m.add(P, T_, 5, .8, (0, 0), one(jaw=1))
    # legs
    n = q['tb']; H, J, A = [np.array(K[k_], float) for k_ in ('hip', 'hock', 'ank')]
    for sg, l in ((-1, 'L'), (1, 'R')):
        f = np.array([1, 1, sg]); h, j, a = H * f, J * f, A * f; r = K['thigh']; kk = [0, .3, .6, .85, 1] if q['full'] else [0, .5, 1]; rr = [r * .35, r, r * .88, r * .62, r * .26] if q['full'] else [r * .5, r * .9, r * .34]   # (fluff down to the hock)
        P, T_ = tube([h + (j - h) * (v if v else -.15) + np.array([0, 0, -sg * .022 * (1 - v) ** 3]) + np.array([.008 * math.sin(v * math.pi), 0, 0]) for v in kk], rr, n + 2); vv = np.repeat(kk, n + 3); m.add(P, T_, 3, .95 - .3 * vv, np.stack([vv * .55, np.tile(np.arange(n + 3) / (n + 2), len(kk))], 1), one(**{'th' + l: 1}))
        sr = K['shank']; up = np.array([-.004, .010, 0]); W = np.concatenate([np.tile(one(**{'th' + l: .6, 'sh' + l: .4}), (n + 1, 1)), np.tile(one(**{'sh' + l: 1}), ((n + 1) * 2, 1)), np.tile(one(**{'sh' + l: .4, 'ft' + l: .6}), (n + 1, 1))])
        P, T_ = tube([j + up, j + (a - j) * .15, j + (a - j) * .85, a - np.array([0, .005, 0])], [sr * 1.35, sr, sr * .95, sr * 1.2], n); m.add(P, T_, 6, 1, np.stack([np.repeat([0, .15, .85, 1], n + 1), np.tile(np.arange(n + 1) / n, 4)], 1), W)
        if K['spur'] and q['full']: s0 = j + (a - j) * .72; P, T_ = tube([s0, s0 + np.array([-K['spur'], .003, -sg * .004]) if K['spur'] > .001 else s0 + np.array([-.001, 0, 0])], [sr * .6, .0006], 4); m.add(P, T_, 5, .8, (0, 0), one(**{'sh' + l: 1}))
        for yaw, Lk, front in ((-34, .84, 1), (0, 1, 1), (34, .84, 1), (180, .46, 0)):
            Lt = K['toe'] * Lk; y = math.radians(yaw); d = np.array([math.cos(y), 0, math.sin(y) * (1 if front else 0)]); g_ = a[1]; base = np.array([a[0], 0, a[2]]); vs = [0, .3, .62, .86, 1] if q['full'] else [0, 1]
            P, T_ = tube([base + d * Lt * v + np.array([0, (g_ - .003) * (1 - v) ** 2 + .0042 * (.6 + .4 * math.cos(v * 9)) if q['full'] else .004, 0]) if v < 1 else base + d * Lt + np.array([0, .0012, 0]) for v in vs], [sr * .95, .0046, .0043, .0032, .0006][:len(vs)] if q['full'] else [.0055, .003], max(3, n - 2))
            nn = max(3, n - 2) + 1; W = np.concatenate([np.tile(one(**{('to' if front and v >= .6 else 'ft') + l: 1}), (nn, 1)) for v in vs]); m.add(P, T_, 6, .95, np.stack([np.repeat(np.array(vs) * .6, nn), np.tile(np.arange(nn) / (nn - 1), len(vs))], 1), W)
    return m.out(), G
def rest(K, G):
    g = lambda f: [round(v, 4) for v in G(f)[:2]] + [0]; w = G(.52); b = [[-.01, G(.35)[1], 0], [K['root'][0] + .02, K['root'][1] - .012, 0], g(.55), g(.70), g(.80), [G(.95)[0], G(.95)[1] - .004, 0]]
    for sg in (-1, 1): b.append([w[0], w[1] + .022, sg * w[3] * .8])
    for sg in (-1, 1): b += [[K['hip'][0], K['hip'][1], sg * K['hip'][2]], [K['hock'][0], K['hock'][1], sg * K['hock'][2]], [K['ank'][0], K['ank'][1], sg * K['ank'][2]], [K['ank'][0] + K['toe'] * .55, .004, sg * K['ank'][2]]]
    return [[round(float(v), 4) for v in p] for p in b + [g(.5)]]
if __name__ == '__main__':
    lods, ex = [], {}
    for q in Q:
        (P, C0, U, W, T), G = bird(HEN, q); (P2, _, _, _, T2), G2 = bird(COCK, q); assert len(P) == len(P2) and (T == T2).all()
        keep = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) > 1e-10; T = T[keep]
        def nor(P):   # (a seam's two sides, and a tip's many corners, as one)
            N = C.normals(P, T); k = np.round(P * 20000).astype(int); _, i = np.unique(k, axis=0, return_inverse=True); i = i.reshape(-1); A = np.zeros((i.max() + 1, 3)); np.add.at(A, i, N); A = A[i]; ok = np.linalg.norm(A, axis=1) > .3; N[ok] = A[ok] / np.linalg.norm(A[ok], axis=1)[:, None]; return N
        print(len(T), 'triangles', len(P), 'corners'); lods.append((P, nor(P), C0, U, W, T, P2, nor(P2)))
        if not ex: ex = {'bones': BONES, 'hen': rest(HEN, G), 'cock': rest(COCK, G2), 'beak': [[round(G(.985)[0] + .021, 4), round(G(.985)[1] - .011, 4)], [round(G2(.985)[0] + .0233, 4), round(G2(.985)[1] - .011, 4)]], 'low': [round(float(q_['body'][3][1] - q_['body'][3][5]), 4) for q_ in (HEN, COCK)]}
    C.glb(os.path.join(C.OUT, 'laying-hen.glb'), lods, ex)
