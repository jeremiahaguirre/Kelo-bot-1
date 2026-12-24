# What the dressed skins wear, on top of skinlib: cloth shells with folds, bands, belts, buckles, pockets, laces, locks of hair, outlines.
# Same space, same rules as skinlib.py. Every edge of a shell is turned in under itself, so it lies on what is under it.
import random
from skinlib import *
def folds(seed, n=5, m=(1, 4), f=(8, 24)):      # a soft uneven surface: -1..1 at angle a, height y
    R = random.Random(seed); W = [(R.randint(*m) * R.choice((1, -1)), R.uniform(*f), R.uniform(0, 6.28), R.uniform(0.5, 1)) for _ in range(n)]
    return lambda a, y: sum(k * sin(i * a + g * y + p) for i, g, p, k in W) / n * 1.4
def shell(prof, y0, y1, sx=1, sz=1, off=0.012, fold=0.0, seed=1, gap=None, rings=(), seg=32, rows=13, tuck=0.012, M=None, more=None, m=(1, 4), f=(8, 24)):
    # cloth round a turned shape from y0 up to y1. gap: half the angle left open in front, a number or f(y). rings: (y, width, amp) creases right round, as at an elbow. more(a, y): anything added to its radius
    F = folds(seed, m=m, f=f); closed = gap is None; nu, nv = seg, rows + 2; g = gap if callable(gap) else (lambda y: gap or 0)
    def p(u, v):
        j = round(v * nv); y = y0 + (y1 - y0) * max(0, min(1, (j - 1) / rows)); i = round(u * nu); edge = j in (0, nv) or (not closed and i in (0, nu)); q = g(y)
        a = u * 2 * PI + PI if closed else q + (2 * PI - 2 * q) * max(0, min(1, (i - 1) / (nu - 2)))
        r = r_at(prof, y) + off + fold * F(a, y) * min(1, 0.35 + 2 * min(v, 1 - v) * 2) + sum(w * math.exp(-((y - c) / b) ** 2) * (0.75 + 0.25 * sin(2 * a + c * 90)) for c, b, w in rings) + (more(a, y) if more else 0)
        if edge: r = r * 0.35 if closed and j == 0 else r - tuck      # (shut below, round what comes out of it)
        return (sin(a) * r * sx, y, cos(a) * r * sz)
    return outward(grid(nu, nv, p, closed, M))
def sleeve(r0, r1, y0, y1, fold=0.004, seed=1, rings=(), seg=18, rows=11, puff=0.0, top=None, **k):      # a leg or an arm of cloth on a bone, from y0 (r0) down to y1 (r1)
    # top: the ball it turns on, grown out of the cloth in one piece (a ball set into a sleeve cut it along a ragged line)
    if top:
        F = folds(seed); seg = max(seg, 26); up = 8; n = rows + up + 1
        def f(u, v):
            j = round(v * n); a = u * 2 * PI + PI
            if j > rows: b = (j - rows) / (up + 1) * PI / 2; return (sin(a) * top * cos(b), top * sin(b), cos(a) * top * cos(b))      # (the upper half of the ball)
            y = y1 * (1 - max(0, j - 1) / (rows - 1)); q = 1 - smooth(0, 1, -y / (top * 0.95)); r = r1 + (r0 - r1) * (1 - y / y1); r = r + (top - r) * q + (1 - q) * (fold * F(a, y) + sum(w * math.exp(-((y - c) / b) ** 2) * (0.75 + 0.25 * sin(2 * a + c * 90)) for c, b, w in rings)) 
            if j == 0: r *= 0.35      # (shut: a hem one looks into shows the limb coming out of cloth, not through to the other side)
            return (sin(a) * r, y, cos(a) * r)
        return outward(grid(seg, n, f, True))
    n = 12; P = [(r1 + (r0 - r1) * i / n + puff * sin(PI * i / n), y1 + (y0 - y1) * i / n) for i in range(n + 1)]
    return shell(P, y1, y0, off=0, fold=fold, seed=seed, rings=rings, seg=seg, rows=rows, **k)
def band(P, N, w, t, closed=False, M=None):      # a flat strap through points P, lying with its back on the surface whose normals are N
    P = [Vector(p) for p in P]; N = [Vector(n).normalized() for n in N]; k = len(P); rows = []
    for i in range(k):
        d = (P[(i + 1) % k if closed else min(k - 1, i + 1)] - P[i - 1 if closed else max(0, i - 1)]).normalized(); s = d.cross(N[i]).normalized() * w / 2; n = N[i] * t; b = N[i] * -0.006
        rows.append([P[i] - s + b, P[i] - s * 0.96 + n * 0.8, P[i] - s * 0.8 + n, P[i] + s * 0.8 + n, P[i] + s * 0.96 + n * 0.8, P[i] + s + b])
    m = 6; V = [q for r in rows for q in r]; F = [(i * m + j, i * m + (j + 1) % m, ((i + 1) % k) * m + (j + 1) % m, ((i + 1) % k) * m + j) for i in range(k if closed else k - 1) for j in range(m)]
    if not closed: F += [tuple(range(m)), tuple(range((k - 1) * m, k * m))[::-1]]
    o = mesh(V, F, None, M); weld(o); o['ang'] = 50; return o
def lay(prof, sx, sz, L, lift=0.0, sub=6):      # points and normals for a band on a turned shape, through (y, phi) stations
    C = spline([(y, a, 0) for y, a in L], sub); q = [on(prof, sx, sz, c.x, c.y, lift) for c in C]; return [a for a, b in q], [b for a, b in q]
def strap(prof, sx, sz, L, w=0.04, t=0.009, lift=0.0, sub=6): return band(*lay(prof, sx, sz, L, lift, sub), w, t)
def belt(prof, sx, sz, y, w, t=0.012, lift=0.0, seg=40): r = r_at(prof, y) + lift; return lathe([(r - 0.012, y - w / 2), (r + t * 0.8, y - w / 2), (r + t, y - w * 0.4), (r + t, y + w * 0.4), (r + t * 0.8, y + w / 2), (r - 0.012, y + w / 2)], seg, sx, sz, 1)
def frame4(w, h, b, d, M): return [box(w, b, d, b * 0.3, 1, M @ T(0, s * (h - b) / 2, 0)) for s in (1, -1)] + [box(b, h, d, b * 0.3, 1, M @ T(s * (w - b) / 2, 0, 0)) for s in (1, -1)]      # a buckle
def buckle(w, h, M, b=0.009, d=0.012): return frame4(w, h, b, d, M) + [box(w * 0.55, b * 0.7, d * 0.7, 0.002, 1, M @ T(w * 0.18, 0, d * 0.35))]
def pocket(w, h, d, M, flap=0.36):      # a soft box with a flap over it, facing +z
    return [soft(box(w, h, d * 2, 0.012, 1, M)), box(w * 1.06, h * flap, d * 0.7, 0.006, 2, M @ T(0, h * (0.5 - flap / 2) + 0.004, d * 0.95))]
def laces(r, y0, y1, n, w, t=0.0045, zk=1.0, M=None):      # crossed over a round shaft that faces +z
    out = []
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        for s in (1, -1): out.append(tube([(sin(q) * r, a + (b - a) * (q * s / w + 1) / 2, cos(q) * r * zk) for q in (-w, -w * 0.4, w * 0.4, w)], t, 5, 2, M=M))
    return out
def lock(P, w, t=0.35, seg=6, sub=4, root=0.55, M=None):      # a lock of hair, a tongue of fur: flat, full in the middle, drawn to a point
    return tube(P, lambda v: w * (root + (1 - root) * smooth(0, 0.35, v)) * max(0.02, 1 - v ** 2.4), seg, sub, t, M)
def star(R, r, n=5, a0=PI / 2): return [((R if i % 2 == 0 else r) * cos(a0 + i * PI / n), (R if i % 2 == 0 else r) * sin(a0 + i * PI / n)) for i in range(2 * n)]
def flatlay(o, prof, sx, sz, y, phi, lift=0.0):      # something flat drawn round (0, 0) in x, y, laid on a turned shape: x round it, y up it, z out of it
    r = r_at(prof, y) * (sx + sz) / 2
    for v in o.data.vertices: p, n = on(prof, sx, sz, y + v.co.y, phi + v.co.x / r, lift + v.co.z); v.co = p
    return o
def fur(prof, sx, sz, y, n, L, w, seed=1, tilt=0.5, a0=0, a1=2 * PI, M=None):      # a ring of tufts
    R = random.Random(seed); out = []
    for i in range(n):
        a = a0 + (a1 - a0) * (i + R.uniform(-0.3, 0.3)) / n; p, q = on(prof, sx, sz, y + R.uniform(-1, 1) * w * 0.5, a, -0.004); l = L * R.uniform(0.75, 1.2); d = (q + Vector((0, tilt * R.uniform(0.2, 1.6), 0))).normalized()
        out.append(tube([p, p + d * l * 0.55, p + d * l + Vector((0, -l * 0.25, 0))], lambda v: w * (1 - v) ** 0.7, 5, 2, 0.8, M))
    return out
def snug(L, base, prof, sx, sz):      # something laid on a turned shape, moved in or out so that it lies on the real surface under it, folds and all
    f = cling(*base)
    for o in L:
        for v in o.data.vertices:
            a = math.atan2(v.co.x, v.co.z); r = r_at(prof, v.co.y) / math.sqrt((sin(a) / sx) ** 2 + (cos(a) / sz) ** 2); p = f(v.co.y, a)[0]; k = math.hypot(p.x, p.z) - r; v.co.x += sin(a) * k; v.co.z += cos(a) * k
    return L
def coin(r, d=0.02, seg=22): return lathe([(r * 0.98, -d), (r, -0.002), (r * 0.9, 0.003), (r * 0.88, -0.003), (0, -0.003)], seg, sub=1, M=RX(PI / 2))      # a round badge, d deep, for flatlay: its picture (disc r * 0.9) lies in it at 0
def cap(r, down=0.68, seg=20, n=10, sx=1, sz=1): e = math.acos(-down); return outward(lathe([(r * sin(e * i / n), r * cos(e * i / n)) for i in range(n, -1, -1)], seg, sx, sz, 1))      # the ball of a joint without the part inside the limb
def laid(prof, sx, sz, A, B, lift=0.01, nu=4, sub=3, tuck=0.012, puff=0.0):      # a piece of cloth or leather between two lines of (y, phi) stations on a turned shape: a lapel, a yoke, a bib. Its edges are turned in
    A = spline([(y, a, 0) for y, a in A], sub); B = spline([(y, a, 0) for y, a in B], sub); n = len(A) - 1; nv, nw = n + 2, nu + 2
    def f(u, v):
        i, j = round(u * nw), round(v * nv); e = i in (0, nw) or j in (0, nv); x = max(0, min(1, (i - 1) / nu)); q = A[max(0, min(n, j - 1))].lerp(B[max(0, min(n, j - 1))], x)
        return on(prof, sx, sz, q.x, q.y, lift - (tuck if e else 0) + puff * sin(PI * x))[0]
    o = grid(nw, nv, f); P = o.data.polygons
    if sum(p.normal.x * p.center.x + p.normal.z * p.center.z for p in P) < 0: o.data.flip_normals()
    return o
def dress(prof=CHEST, sx=1, sz=0.84, keep=(), lift=0.012, arms=(), back=False, also=None):      # before save(): whatever stands so far out of his chest that an LA shop's jacket would not cover it goes on the group 'dress' (js/skins.js `under: ['dress']`
    # takes that away while he wears one). prof, sx, sz: `shape.torso` of the skin, the shape the jacket is cut to. keep: slots of the suit itself. A pocket on a suit is no suit. back: what he carries on his back too. arms: slots on his arms that go as well.
    # also(slot, middle): what else goes, because what it hangs on goes (a stud on a shirt front)
    out = []
    for k in ('Arm', 'Elbow'):
        L = [i for i, q in enumerate(puts) if q[0] == 'r' + k and q[1] in arms]
        if L: d = pair('dress' + k, k, (0, 0, 0)); out += [puts[i][1] for i in L]; [puts.__setitem__(i, (d, *puts[i][1:])) for i in L]
    for i, (n, slot, o, uv, ang) in enumerate(puts):
        if n != 'body': continue
        Q = [v.co for v in o.data.vertices]; at = Vector([(min(v[k] for v in Q) + max(v[k] for v in Q)) / 2 for k in range(3)])
        if also and also(slot, at): puts[i] = ('dress', slot, o, uv, ang); out.append(slot); continue
        if slot in keep and max(v.co.x for v in o.data.vertices) - min(v.co.x for v in o.data.vertices) > 0.3: continue
        V = [v.co for v in o.data.vertices if 0.0 < v.co.y < 0.57 and abs(v.co.x) < 0.25]; mid = sum((v.co.z for v in o.data.vertices), 0) / len(o.data.vertices)
        if V and (back or mid > -0.17) and max(math.hypot(v.x / sx, v.z / sz) - r_at(prof, v.y) for v in V) > lift: puts[i] = ('dress', slot, o, uv, ang); out.append(slot)
    if out: nodes['dress'] = ('body', Matrix())
    print('KELO_DRESS', len(out), 'parts go under a jacket:', ' '.join(sorted(set(out))))
HX0, HZ0 = 1.1, 0.98
def face0(rim='cream', skin='shell', phones=None):      # Classic's own head and face, for the skins that wear a hat over them
    put('head', skin, lathe(SKULL, 40, HX0, HZ0)); put('head', rim, patch(SKULL, HX0, HZ0, 0.275, 0.215, 1.12, lift=0.006, narrow=0.25, n=18, m=14)); put('head', 'glass', patch(SKULL, HX0, HZ0, 0.275, 0.185, 0.99, lift=0.0095, narrow=0.25, n=18, m=14))
def neck0(slot='joint'): put('head', 'rubber', lathe([(0, -0.09), (0.112, -0.082), (0.09, -0.05), (0.078, -0.03), (0.078, 0.03), (0, 0.035)], 22, sub=1)); put('body', 'rubber', lathe([(0, 0.545), (0.14, 0.555), (0.1, 0.61), (0.079, 0.64), (0.079, 0.77), (0, 0.772)], 24, 1.0, 0.92, 1)); put('body', slot, [torus(0.079, 0.012, 24, 6, M=T(0, y, 0)) for y in (0.665, 0.7)])      # (its foot stays inside every chest)
def flared(prof, folds_, amp, seg=36, sx=1, sz=1, M=None, y0=None, y1=None):      # a turned shape whose lower edge waves: a bell sleeve, a hem
    y0 = prof[0][1] if y0 is None else y0; y1 = prof[-1][1] if y1 is None else y1; o = lathe(prof, seg, sx, sz, 1)
    for v in o.data.vertices:
        k = (y1 - v.co.y) / (y1 - y0); a = math.atan2(v.co.x, v.co.z); f = 1 + amp * k * cos(a * folds_); v.co.x *= f; v.co.z *= f
    return xf(o, M) if M is not None else o
def skirt(name, slot, prof, sx=1, sz=0.86, gap=None, waves=9, amp=0.03, nu=30, nv=11, **k):      # a robe or a coat's tails: prof top to bottom [radius, y]; gap: half the angle left open in front
    q = [(r, -y) for r, y in prof]; y0, y1 = q[0][1], q[-1][1]
    def f(u, v):
        y = y0 + (y1 - y0) * v; a = PI + u * 2 * PI if gap is None else gap + (2 * PI - 2 * gap) * u; r = r_at(q, y) * (1 + amp * v * cos(a * waves)); return (sin(a) * r * sx, -y, cos(a) * r * sz)
    cloth(name, slot, nu, nv, f, closed=gap is None, **k)
