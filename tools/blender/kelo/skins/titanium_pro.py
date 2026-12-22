# Jet Pilot: a flight suit with a harness, a silver helmet with a blue visor and an oxygen mask, two jet engines on his back.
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
def sleeve(r0, r1, y0, y1, fold=0.004, seed=1, rings=(), seg=18, rows=11, puff=0.0, **k):      # a leg or an arm of cloth on a bone, from y0 (r0) down to y1 (r1)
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
def flatlay(o, prof, sx, sz, y, phi, lift=0.0):      # something flat drawn round (0, 0) in x, y, laid on a turned shape: x round it, y up it, z out of it
    r = r_at(prof, y) * (sx + sz) / 2
    for v in o.data.vertices: p, n = on(prof, sx, sz, y + v.co.y, phi + v.co.x / r, lift + v.co.z); v.co = p
    return o
def coin(r, d=0.02, seg=22): return lathe([(r * 0.98, -d), (r, -0.002), (r * 0.9, 0.003), (r * 0.88, -0.003), (0, -0.003)], seg, sub=1, M=RX(PI / 2))      # a round badge, d deep, for flatlay: its picture (disc r * 0.9) lies in it at 0
def cap(r, down=0.68, seg=20, n=10, sx=1, sz=1): e = math.acos(-down); return outward(lathe([(r * sin(e * i / n), r * cos(e * i / n)) for i in range(n, -1, -1)], seg, sx, sz, 1))      # the ball of a joint without the part inside the limb
# --- end of the helpers
C, SX, SZ = CHEST, 1.0, 0.84; H, HX, HZ = SKULL, 1.06, 1.0
# --- the flight suit: chest, zip, collar, pockets, patches
put('body', 'suit', [shell(C, 0.0, 0.615, SX, SZ, 0.006, 0.006, 3, rows=13, rings=((0.03, 0.03, 0.012), (0.09, 0.02, 0.006))), lathe(PELVIS, 34, 1.09, 0.86)])
put('body', 'suit', lathe([(0.08, 0.59), (0.118, 0.6), (0.122, 0.625), (0.112, 0.665), (0.103, 0.668), (0.096, 0.63)], 28, 1.02, 0.95, 1)); put('body', 'rubber', lathe([(0, 0.6), (0.085, 0.61), (0.078, 0.75), (0, 0.76)], 20, sub=1)); put('body', 'joint', [torus(0.079, 0.013, 24, 6, M=T(0, y, 0)) for y in (0.68, 0.705)])
shoulders(0.1, 'suit', None, r0=0.105)
put('body', 'frame', strap(C, SX, SZ, [(0.1, 0), (0.3, 0), (0.5, 0), (0.59, 0)], 0.014, 0.006, 0.01)); put('body', 'frame', box(0.012, 0.03, 0.008, 0.003, 1, facing(*on(C, SX, SZ, 0.53, 0, 0.018))))
for s in (1, -1): put('body', 'suit', pocket(0.09, 0.075, 0.012, facing(*on(C, SX, SZ, 0.2, s * 0.62, 0.008), s * -0.12)))
put('body', 'harness', belt(C, SX, SZ, 0.075, 0.045, 0.012, 0.012)); put('body', 'frame', buckle(0.062, 0.052, facing(*on(C, SX, SZ, 0.075, 0, 0.024))))
for s in (1, -1):      # the harness: over his shoulders, a cross strap with a round release
    put('body', 'harness', strap(C, SX, SZ, [(0.09, s * 0.42), (0.25, s * 0.5), (0.4, s * 0.62), (0.52, s * 0.86), (0.605, s * 1.35), (0.6, s * 1.9), (0.5, s * 2.4), (0.3, s * 2.65), (0.1, s * 2.7)], 0.042, 0.009, 0.011, 4)); put('body', 'frame', [box(0.05, 0.02, 0.012, 0.004, 1, facing(*on(C, SX, SZ, y, s * a, 0.022), s * 0.15)) for y, a in ((0.16, 0.45), (0.43, 0.66))])
put('body', 'harness', strap(C, SX, SZ, [(0.35, -0.57), (0.35, 0), (0.35, 0.57)], 0.036, 0.009, 0.013, 8))
Q = facing(*on(C, SX, SZ, 0.35, 0, 0.02)) @ RX(PI / 2); put('body', 'frame', [lathe([(0, 0), (0.04, 0), (0.042, 0.008), (0.034, 0.014), (0, 0.015)], 24, sub=1, M=Q)]); put('body', 'amber', [box(0.05, 0.006, 0.012, 0.002, 1, Q @ T(0, 0.016, 0) @ RY(a)) for a in (PI / 4, -PI / 4)])
put('body', 'patch', flatlay(disc(0.0415, 26), C, SX, SZ, 0.46, 0.33, 0.018), 'keep'); put('body', 'amber', flatlay(coin(0.046), C, SX, SZ, 0.46, 0.33, 0.018))
w = [(0, 0.012), (0.02, 0.012), (0.055, 0.02), (0.05, 0.006), (0.04, -0.002), (0.02, -0.01), (0, -0.013)]; put('body', 'frame', flatlay(plate(w + [(-x, y) for x, y in w[-2:0:-1]], 0.022, 0.002), C, SX, SZ, 0.47, -0.36, 0.01))      # his wings
# --- the engines: nacelles on a back plate, a fan in each mouth, petals round the nozzle, a flame, a winglet
put('body', 'cover', [soft(box(0.24, 0.3, 0.1, 0.02, 1, T(0, 0.36, -0.215))), box(0.3, 0.05, 0.09, 0.012, 2, T(0, 0.45, -0.25)), box(0.3, 0.05, 0.09, 0.012, 2, T(0, 0.25, -0.25))]); put('body', 'amber', [box(0.05, 0.008, 0.006, 0.002, 1, T(0, 0.43 - i * 0.02, -0.262) @ RZ(0.5)) for i in range(4)])
E = [(0.05, -0.2), (0.058, -0.2), (0.075, -0.1), (0.09, 0.02), (0.096, 0.12), (0.094, 0.18), (0.086, 0.2), (0.076, 0.196), (0.072, 0.17), (0.07, 0.12)]
for s in (1, -1):
    n = 'LR'[s > 0]; X = T(s * 0.135, 0.36, -0.315) @ RZ(-s * 0.06) @ RX(-0.08)
    put('body', 'shell', lathe(E, 30, sub=1, M=X)); put('body', 'joint', [disc(0.074, 24, X @ T(0, 0.125, 0) @ RX(-PI / 2)), torus(0.0945, 0.003, 28, 4, M=X @ T(0, 0.15, 0)), torus(0.0885, 0.003, 28, 4, M=X @ T(0, 0.0, 0))]); put('body', 'amber', torus(0.0965, 0.005, 28, 4, 1, 1, X @ T(0, 0.11, 0)))
    put('body', 'frame', rivets(E[2:6], 1, 1, 0.06, 14, 0.005, k=6)); 
    for o in puts[-14:]: xf(o[2], X)
    put('body', 'cover', lathe([(0.05, -0.19), (0.062, -0.19), (0.05, -0.245), (0.044, -0.245), (0.044, -0.2)], 20, sub=1, M=X)); put('body', 'joint', [box(0.004, 0.05, 0.004, 0, 1, X @ RY(i * PI / 5) @ T(0, -0.218, 0.0565) @ RX(0.21)) for i in range(10)])
    node('fan' + n, 'body', tuple(X @ Vector((0, 0.15, 0)))); D = X.to_3x3().to_4x4(); put('fan' + n, 'frame', [lathe([(0, -0.03), (0.02, -0.03), (0.018, 0.0), (0.008, 0.026), (0, 0.032)], 14, sub=1, M=D)] + [thick(grid(1, 2, lambda u, v: ((0.012 + 0.058 * v) * sin((u - 0.5) * (1.1 - 0.5 * v)), (u - 0.5) * 0.026, (0.012 + 0.058 * v) * cos((u - 0.5) * (1.1 - 0.5 * v))), False, D @ RY(i * 2 * PI / 9)), 0.002) for i in range(9)])
    node('jet' + n, 'body', tuple(X @ Vector((0, -0.21, 0)))); put('jet' + n, 'jet', weld(grid(14, 8, lambda u, v: (sin(u * 2 * PI) * 0.0455 * math.sqrt(1 - v) * (1 + 0.6 * v), -v * 0.24, cos(u * 2 * PI) * 0.0455 * math.sqrt(1 - v) * (1 + 0.6 * v)), True, D)), 'keep')
    f = [(0, 0.07), (0.13, 0.0), (0.135, -0.05), (0.12, -0.055), (0, -0.05)]; W = X @ T(s * 0.08, 0.0, 0) @ (S(s, 1, 1)); put('body', 'shell', plate(f, 0.012, 0.004, 1, W)); put('body', 'red', plate([(0.1, 0.017), (0.132, 0.0), (0.137, -0.052), (0.118, -0.057), (0.1, -0.055)], 0.0145, 0.004, 1, W))
# --- the helmet: a shell with a rolled edge, a visor with its cover and knobs, a mask with valves and a ribbed hose
put('head', 'shell', lathe(H, 40, HX, HZ)); put('head', 'joint', patch(H, HX, HZ, 0.255, 0.2, 1.06, lift=0.004, narrow=0.18)); R_ = [on(H, HX, HZ, 0.255 + b * 0.2, x * 1.06 * (0.82 + 0.18 * b), 0.004)[0] for x, b in [(a * math.sqrt(1 - c * c / 2), c * math.sqrt(1 - a * a / 2)) for a, c in [(1, i / 5) for i in range(-5, 5)] + [(-i / 5, 1) for i in range(-5, 5)] + [(-1, -i / 5) for i in range(-5, 5)] + [(i / 5, -1) for i in range(-5, 6)]]]
put('head', 'rubber', tube(R_, 0.011, 8, 2)); put('head', 'visorblue', patch(H, HX, HZ, 0.315, 0.13, 1.02, lift=0.013, narrow=0.05, n=24, m=12))
put('head', 'shell', flatlay(plate([(x * 0.36, 0.045 + 0.05 * (1 - x * x) + 0.0 * x) for x in [i / 8 for i in range(-8, 9)]] + [(x * 0.36, -0.03 + 0.035 * (1 - x * x) * 0.6) for x in [i / 8 for i in range(8, -9, -1)]], 0.026, 0.008, 2), H, HX, HZ, 0.42, 0, 0.012)); put('head', 'frame', flatlay(box(0.05, 0.018, 0.03, 0.006, 2), H, HX, HZ, 0.455, 0, 0.03))
for s in (1, -1):
    G = facing(*on(H, HX, HZ, 0.31, s * 1.42, 0.0)) @ RX(PI / 2); put('head', 'cover', lathe([(0, -0.02), (0.07, -0.02), (0.072, 0.02), (0.06, 0.034), (0, 0.036)], 26, sub=1, M=G)); put('head', 'frame', lathe([(0, 0.03), (0.03, 0.034), (0.028, 0.048), (0, 0.05)], 8, sub=1, M=G))
    put('head', 'harness', band(*zip(*[on(H, HX, HZ, y, s * a, 0.006) for y, a in ((0.28, 1.32), (0.22, 1.05), (0.17, 0.75), (0.15, 0.5))]), 0.03, 0.008)); put('head', 'frame', box(0.045, 0.03, 0.02, 0.006, 1, facing(*on(H, HX, HZ, 0.215, s * 1.02, 0.016), s * 0.3)))
for x, ww, c in ((0, 0.05, 'blue'), (0.033, 0.018, 'red'), (-0.033, 0.018, 'red')):      # a blue stripe with a red edge over the crown
    L_ = [0.52, 0.55, 0.58, 0.6, 0.61]; pts = [Vector((x, y, r_at(H, y) * HZ)) for y in L_] + [Vector((x, 0.6165, 0))] + [Vector((x, y, -r_at(H, y) * HZ)) for y in L_[::-1] + [0.47, 0.39, 0.3, 0.21, 0.12, 0.06]]
    put('head', c, band(pts, [(0, (p.y - 0.3), p.z) for p in pts], ww, 0.005))
m0 = sculpt([ball(0.092, 20, 14, 1.0, 0.86, 0.8, T(0, 0.135, 0.245)), ball(0.06, 16, 12, 1, 1, 1, T(0, 0.195, 0.262)), ball(0.05, 16, 12, 1, 1, 1, T(0, 0.075, 0.27))], 0.014, 420, 5); put('head', 'rubber', m0)
put('head', 'cover', [lathe([(0, -0.02), (0.034, -0.02), (0.036, 0.01), (0.03, 0.022), (0, 0.022)], 20, sub=1, M=T(s * 0.066, 0.13, 0.3) @ RY(s * 0.7) @ RX(PI / 2)) for s in (1, -1)]); put('head', 'frame', [torus(0.022, 0.004, 18, 5, M=T(s * 0.066, 0.13, 0.3) @ RY(s * 0.7) @ RX(PI / 2) @ T(0, 0.022, 0)) for s in (1, -1)])
h = spline([(0, 0.1, 0.31), (0, 0.05, 0.345), (0.0, -0.0, 0.31), (0.0, -0.03, 0.21), (0, -0.01, 0.1), (0, 0.03, 0.02)], 5); put('head', 'joint', tube(h, lambda t: 0.034 + 0.005 * cos(t * 26 * 2 * PI / 2), 12, 2)); put('head', 'rubber', lathe([(0.0, -0.02), (0.12, -0.015), (0.14, 0.02), (0.0, 0.05)], 26, sub=1))
# --- arms: suit sleeves with creases, a pen pocket and a patch, silver bracers, gloves
both('Arm', 'suit', [cap(0.094, 0.68, 24), sleeve(0.082, 0.074, -0.01, -0.35, 0.006, 5, ((-0.33, 0.02, 0.008), (-0.28, 0.018, 0.006)))]); both('Elbow', 'suit', [cap(0.07), sleeve(0.072, 0.066, 0.0, -0.15, 0.005, 6, ((-0.03, 0.016, 0.008), (-0.08, 0.015, 0.006)), rows=9)])
both('Arm', 'suit', pocket(0.055, 0.09, 0.01, T(0.076, -0.19, 0) @ RY(PI / 2))); both('Arm', 'frame', [cyl(0.005, 0.005, 0.05, 8, 0.001, T(0.09, -0.15, z)) for z in (-0.01, 0.008)])
both('Elbow', 'shell', lathe([(0.04, -0.13), (0.074, -0.13), (0.077, -0.14), (0.066, -0.275), (0.062, -0.285), (0.03, -0.285)], 24, sub=1)); both('Elbow', 'blue', torus(0.073, 0.006, 26, 5, M=T(0, -0.165, 0))); both('Elbow', 'joint', [box(0.05, 0.05, 0.02, 0.008, 2, T(0, -0.21, 0.068)), cyl(0.045, 0.045, 0.04, 16, M=T(0, -0.29, 0))]); both('Elbow', 'led', box(0.036, 0.034, 0.006, 0.003, 1, T(0, -0.21, 0.079)))
both('Hand', 'cover', [ball(0.039, 16, 10), cyl(0.034, 0.042, 0.05, 16, M=T(0, -0.005, 0))])
# --- legs: suit trousers, a G-suit over the thighs, knee pads, tall black boots with laces
both('Leg', 'suit', [cap(0.103, 0.68, 24), sleeve(0.108, 0.092, -0.01, -0.43, 0.007, 7, ((-0.4, 0.02, 0.008), (-0.34, 0.018, 0.006)), seg=22, rows=11)]); both('Knee', 'suit', [cap(0.083), sleeve(0.09, 0.084, 0.0, -0.27, 0.006, 8, ((-0.04, 0.016, 0.008), (-0.24, 0.02, 0.012), (-0.2, 0.015, 0.006)), rows=13, seg=21)])
both('Leg', 'harness', [lathe([(0.09, y - 0.018), (0.111, y - 0.018), (0.112, y), (0.11, y + 0.018), (0.09, y + 0.018)], 26, sub=1) for y in (-0.09, -0.3)]); both('Leg', 'suit', pocket(0.075, 0.12, 0.013, T(0.098, -0.195, 0.02) @ RY(PI / 2 - 0.2))); both('Leg', 'frame', box(0.028, 0.03, 0.012, 0.004, 1, T(0.03, -0.09, 0.108) @ RY(0.25)))
both('Knee', 'cover', soft(box(0.11, 0.13, 0.05, 0.02, 1, T(0, -0.01, 0.075)))); both('Knee', 'frame', box(0.05, 0.012, 0.01, 0.003, 1, T(0, 0.02, 0.099)))
both('Knee', 'boot', lathe([(0.04, -0.235), (0.093, -0.235), (0.095, -0.245), (0.083, -0.4), (0.03, -0.42)], 26, sub=1)); both('Knee', 'frame', [box(0.02, 0.016, 0.01, 0.003, 1, T(0.03, y, 0.089)) for y in (-0.27, -0.3)]); both('Knee', 'joint', laces(0.093, -0.395, -0.25, 4, 0.3))
both('Foot', 'joint', ball(0.06, 18, 10)); boots(0.104, 0.12, 0.185, r=0.078, slot='boot', trim='joint')
save('titanium_pro', real=('suit',))
