# Maple Leaf: a man of maple wood and bark, one great red leaf for a crest, a cape and a kilt of autumn leaves, whirling seeds at his ears, a flask of syrup.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import random
from skinlib import *
import random
from skinlib import *
# --- what he wears: helpers of this script
def outward(o):      # an open shape has no inside for Blender to find: its faces are turned away from its middle
    P = o.data.polygons; c = sum((p.center for p in P), Vector()) / len(P)
    if sum((p.center - c).dot(p.normal) * p.area for p in P) < 0: o.data.flip_normals()
    return o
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
        if edge: r -= tuck
        return (sin(a) * r * sx, y, cos(a) * r * sz)
    return outward(grid(nu, nv, p, closed, M))
def belt(prof, sx, sz, y, w, t=0.012, lift=0.0, seg=40): r = r_at(prof, y) + lift; return lathe([(r - 0.012, y - w / 2), (r + t * 0.8, y - w / 2), (r + t, y - w * 0.4), (r + t, y + w * 0.4), (r + t * 0.8, y + w / 2), (r - 0.012, y + w / 2)], seg, sx, sz, 1)
def cap(r, down=0.68, seg=20, n=10, sx=1, sz=1): e = math.acos(-down); return outward(lathe([(r * sin(e * i / n), r * cos(e * i / n)) for i in range(n, -1, -1)], seg, sx, sz, 1))      # the ball of a joint without the part inside the limb
# --- end of the helpers
C, SX, SZ = CHEST, 1.0, 0.84; H, HX, HZ = SKULL, 1.05, 0.98; R = random.Random(11)
half = [(0, 1.0), (0.055, 0.88), (0.11, 0.78), (0.17, 0.81), (0.24, 0.84), (0.21, 0.66), (0.19, 0.5), (0.27, 0.6), (0.37, 0.69), (0.42, 0.57), (0.53, 0.6), (0.65, 0.62), (0.6, 0.51), (0.57, 0.43), (0.66, 0.37), (0.5, 0.24), (0.35, 0.11), (0.38, 0.03), (0.4, -0.04), (0.2, 0.0), (0.05, 0.02)]
tips = [Vector(q).normalized() for q in ((0, 1), (0.55, 0.42), (-0.55, 0.42), (0.4, -0.25), (-0.4, -0.25))]
def leaf(L, k, M, cup=0.16, curl=0.12, turn=False, rings=3):      # a maple leaf L long, its stem at 0, growing up +y, facing +z; k: which of the four in the picture
    out = half + [(-x, y) for x, y in half[-1:0:-1]]; c = Vector((0, 0.18)); V, UV, F = [], [], []; n = len(out)
    def place(p):
        d = Vector((p[0], p[1] - 0.18)); r = d.length; rib = max((d.normalized().dot(t) for t in tips), default=0) if r > 1e-6 else 1
        z = cup * r * r - 0.07 * r * smooth(0.86, 1, rib) - curl * max(0, p[1]) ** 2 * 1.0 + 0.03 * sin(p[0] * 17 + k) * r
        V.append((p[0] * L, p[1] * L, z * L)); UV.append(((k % 2) * 0.5 + 0.25 + p[0] * 0.34, (k // 2) * 0.5 + 0.045 + (p[1] + 0.05) * 0.42))
    place(c)
    for j in range(1, rings + 1):
        for q in out: place(c.lerp(Vector(q), (j / rings) ** 0.85))
    for i in range(n):
        F.append((0, 1 + i, 1 + (i + 1) % n))
        for j in range(rings - 1): a, b = 1 + j * n + i, 1 + j * n + (i + 1) % n; F.append((a, a + n, b + n, b))
    return mesh(V, [q[::-1] for q in F], UV, M)
def hang(on_, prof, sx, sz, y, a, L, k, lift, tilt, twist=0.0, rings=2):      # sewn on at its stem, lying down over what is below it
    p, q = on(prof, sx, sz, y, a, lift); M = facing(p, q) @ RZ(PI + twist) @ RX(-tilt); put(on_, 'leaf', leaf(L, k, M @ T(0, -0.01, 0), rings=rings), 'keep', 100)
# --- the trunk: smooth maple wood, bark over hips and shoulders, a hollow with a light in it
put('body', 'wood', lathe(C, 36, SX, SZ)); put('body', 'bark', [shell(PELVIS, -0.12, 0.085, 1.07, 0.86, 0.006, 0.01, 3, rows=9, seg=34, m=(5, 9), f=(4, 10)), lathe(PELVIS, 26, 1.03, 0.82)]); shoulders(0.092, 'bark', None, r0=0.1)
put('body', 'cover', lathe([(0, 0.56), (0.12, 0.6), (0.085, 0.64), (0.078, 0.7), (0.082, 0.76), (0, 0.77)], 18, sub=1)); put('body', 'bark', [torus(0.084, 0.016, 20, 6, M=T(0, y, 0)) for y in (0.655, 0.69)])
kn = facing(*on(C, SX, SZ, 0.27, 0, 0.0)); put('body', 'bark', [torus(0.062, 0.018, 24, 7, 0.85, 1.15, kn @ RX(PI / 2))]); put('body', 'joint', xf(disc(0.06, 22), kn @ T(0, 0, 0.004) @ S(0.85, 1.15, 1))); put('body', 'amber', ball(0.034, 16, 10, 0.85, 1.2, 0.6, kn @ T(0, 0, 0.004)))
put('body', 'seam', torus(0.0005 + r_at(C, 0.12), 0.003, 36, 4, SX, SZ, T(0, 0.12, 0)))
# --- the kilt and the cape: leaves over each other, gold at the bottom, red at the top
put('body', 'cover', belt(PELVIS, 1.08, 0.88, 0.075, 0.036, 0.012, 0.008)); K = [(0.235, -0.2), (0.225, -0.05), (0.212, 0.09)]
for row, (y, n, L, c, li) in enumerate(((0.03, 9, 0.2, 2, 0.02), (0.075, 10, 0.17, 1, 0.032))):
    for i in range(n): hang('body', K, 1.08, 0.9, y, (i + row / 2) / n * 2 * PI, L * R.uniform(0.92, 1.1), (c + (i % 3 == 0)) % 4, li, -0.12, R.uniform(-0.2, 0.2))
Q = [(0.3, 0.2), (0.285, 0.35), (0.25, 0.48), (0.19, 0.58), (0.12, 0.64)]
for row, (y, n, L, c, li, a0) in enumerate(((0.4, 8, 0.27, 3, 0.0, 1.0), (0.5, 9, 0.25, 2, 0.006, 0.75), (0.585, 9, 0.23, 1, 0.014, 0.6), (0.635, 8, 0.19, 0, 0.02, 0.0))):
    for i in range(n): a = a0 + (2 * PI - 2 * a0) * (i + 0.5) / n; hang('body', Q, 1.0, 0.94, y, a, L * R.uniform(0.94, 1.1), (c + (i % 4 == 1)) % 4, li, -0.1 - 0.12 * abs(sin(a)) * (row < 3), R.uniform(-0.22, 0.22))
# --- arms and legs: turned maple with a grain, bark at the joints like cuffs, a leaf on each shoulder
def barkring(y0, y1, r, seed, seg=22): return shell([(r * 0.94, y1), (r * 1.04, (y0 + y1) / 2), (r * 0.98, y0)], y1, y0, 1, 1, 0, r * 0.07, seed, seg=seg, rows=5, m=(5, 8), f=(5, 12), tuck=0.02)
both('Arm', 'wood', [cap(0.088, 0.68, 22), capsule(0.07, 0.058, UPPER - 0.01, -0.01, seg=20)]); both('Arm', 'bark', barkring(-0.25, -0.33, 0.068, 4))
both('Arm', 'leaf', [leaf(0.21, 0, facing((0.02, 0.075, 0), (0.55, 1, 0.15)) @ RZ(PI) @ T(0, -0.1, 0.03) @ RX(-0.35), rings=2)], 'keep', 100)
both('Elbow', 'joint', [ball(0.057, 18, 12)] + ribs(0.054, (0.024, 0, -0.024))); both('Elbow', 'wood', capsule(0.064, 0.05, FORE - 0.035, -0.022, seg=20)); both('Elbow', 'bark', barkring(-0.15, -0.275, 0.066, 5)); both('Elbow', 'leaf', leaf(0.1, 3, T(0.066, -0.16, 0.01) @ RY(PI / 2) @ RZ(PI) @ RX(-0.15), rings=2), 'keep', 100)
both('Hand', 'cover', [ball(0.038, 16, 10), cyl(0.031, 0.037, 0.05, 16, M=T(0, -0.008, 0))])
both('Leg', 'joint', ball(0.095, 18, 12)); both('Leg', 'wood', capsule(0.1, 0.084, THIGH - 0.01, -0.01, seg=22)); both('Leg', 'bark', barkring(-0.31, -0.4, 0.094, 6)); both('Knee', 'joint', [ball(0.076, 18, 12)] + ribs(0.072, (0.034, 0, -0.034)))
both('Knee', 'wood', capsule(0.085, 0.072, SHIN - 0.03, -0.03, seg=22)); both('Knee', 'bark', [barkring(-0.2, -0.41, 0.09, 7, 24), ball(0.05, 16, 9, 1, 1.15, 0.5, T(0, 0.002, 0.07))]); both('Knee', 'leaf', [leaf(0.12, k, RY(a) @ T(0, -0.205, 0.094) @ RZ(PI + t) @ RX(-0.12), rings=2) for a, k, t in ((0.2, 1, 0.2), (1.5, 2, -0.2), (-1.0, 0, 0))], 'keep', 100)
both('Foot', 'joint', ball(0.055, 16, 10)); boots(0.106, 0.12, 0.185, r=0.078, slot='bark', sole='cover', trim=None); both('Foot', 'bark', [tube([(x * 0.6, 0.075, 0.1), (x, 0.045, 0.2), (x * 1.25, 0.018, 0.255)], lambda t: 0.034 - 0.016 * t, 8, 3, M=T(0, -ANKLE, 0)) for x in (-0.06, 0, 0.06)])
# --- the head: a wooden face frame, hair of leaves, seeds at his ears, the crest
put('head', 'wood', lathe(H, 36, HX, HZ)); put('head', 'cover', patch(H, HX, HZ, 0.265, 0.205, 1.1, lift=0.007, narrow=0.25)); put('head', 'glass', patch(H, HX, HZ, 0.265, 0.176, 0.98, lift=0.0105, narrow=0.25))
for y, n, L, a0, c, li in ((0.37, 7, 0.26, 1.35, 2, 0.012), (0.48, 9, 0.25, 0.9, 1, 0.02), (0.565, 9, 0.24, 0.0, 0, 0.055)):
    for i in range(n): a = a0 + (2 * PI - 2 * a0) * (i + 0.5) / n; hang('head', H, HX, HZ, y, a, L * R.uniform(0.92, 1.08) * (0.78 if y > 0.5 and abs(a - PI) > 1.9 else 1), (c + (i % 3 == 1)) % 4, li, -0.34 if y > 0.5 else -0.2, R.uniform(-0.25, 0.25))
put('head', 'cover', tube([(0, 0.56, -0.05), (0.0, 0.64, -0.09), (0.0, 0.68, -0.12)], 0.022, 10, 3)); node('crest', 'head', (0, 0.655, -0.1)); put('crest', 'leaf', leaf(0.6, 0, RX(-0.12), 0.12, 0.16, rings=5), 'keep', 100); put('crest', 'cover', [tube([(0, -0.04, 0), (0, 0.12, -0.004), (0, 0.3, 0.0)], lambda t: 0.014 * (1 - 0.6 * t), 7, 3), ball(0.024, 12, 8)])
for s in (1, -1): X = T(s * 0.325, 0.27, 0) @ RZ(-s * PI / 2); put('head', 'bark', lathe([(0.05, -0.04), (0.078, -0.03), (0.082, 0.01), (0.07, 0.028), (0.064, 0.022)], 20, sub=1, M=X)); put('head', 'cream', xf(disc(0.068, 22, RX(-PI / 2)), X @ T(0, 0.022, 0))); put('head', 'cover', [torus(q, 0.0028, 20, 4, M=X @ T(0, 0.022, 0)) for q in (0.022, 0.038, 0.053)])
seed_ = pair('seed', 'head', (0.352, 0.27, 0)); put(seed_, 'cover', [ball(0.016, 10, 8, 1.5, 1, 1)]);
for t in (0.5, PI - 0.5): put(seed_, 'gold', thick(grid(4, 6, lambda u, v: (0.012 + 0.012 * sin(PI * v), (0.004 + 0.15 * v), (u - 0.35) * 0.055 * max(0.05, sin(PI * min(1, v * 0.8 + 0.2)))), False, RX(t + PI / 2)), 0.004))
# --- a flask of syrup on his belt, leaf-stopped
F_ = facing(*on(PELVIS, 1.08, 0.88, 0.06, 0.95, 0.06)); put('body', 'syrup', soft(box(0.095, 0.11, 0.055, 0.016, 1, F_ @ T(0, -0.05, 0)))); put('body', 'cream', [cyl(0.018, 0.024, 0.04, 14, 0.003, F_ @ T(0, 0.012, 0)), cyl(0.022, 0.022, 0.02, 14, 0.004, F_ @ T(0, 0.036, 0))]); put('body', 'cover', [box(0.03, 0.09, 0.05, 0.004, 1, F_ @ T(0, 0.0, -0.03))]); put('body', 'leaf', leaf(0.06, 0, F_ @ T(0, -0.075, 0.0285), 0, 0, rings=1), 'keep', 100)
for i in range(2): node('fall%d' % i, 'body', (0, 0.3, 0)); put('fall%d' % i, 'falling', leaf(0.13, i * 2, T(0, -0.05, 0), 0.3, 0.2, rings=2), 'keep', 100)
save('autumn_maple', real=('wood',))
