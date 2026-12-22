# Spy: a black dinner suit with satin lapels and a red bow tie, night-vision goggles with four red lenses on a carbon skull cap, an earpiece, a locked briefcase on his back.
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
def cap(r, down=0.68, seg=20, n=10, sx=1, sz=1): e = math.acos(-down); return outward(lathe([(r * sin(e * i / n), r * cos(e * i / n)) for i in range(n, -1, -1)], seg, sx, sz, 1))      # the ball of a joint without the part inside the limb
def laid(prof, sx, sz, A, B, lift=0.01, nu=4, sub=3, tuck=0.012, puff=0.0):      # a piece of cloth or leather between two lines of (y, phi) stations on a turned shape: a lapel, a yoke, a bib. Its edges are turned in
    A = spline([(y, a, 0) for y, a in A], sub); B = spline([(y, a, 0) for y, a in B], sub); n = len(A) - 1; nv, nw = n + 2, nu + 2
    def f(u, v):
        i, j = round(u * nw), round(v * nv); e = i in (0, nw) or j in (0, nv); x = max(0, min(1, (i - 1) / nu)); q = A[max(0, min(n, j - 1))].lerp(B[max(0, min(n, j - 1))], x)
        return on(prof, sx, sz, q.x, q.y, lift - (tuck if e else 0) + puff * sin(PI * x))[0]
    o = grid(nw, nv, f); P = o.data.polygons
    if sum(p.normal.x * p.center.x + p.normal.z * p.center.z for p in P) < 0: o.data.flip_normals()
    return o
# --- end of the helpers
C, SX, SZ = CHEST, 1.0, 0.84; H = [(0, 0.0), (0.13, 0.01), (0.205, 0.05), (0.255, 0.12), (0.28, 0.21), (0.29, 0.31), (0.283, 0.4), (0.255, 0.48), (0.2, 0.55), (0.115, 0.6), (0, 0.615)]; HX, HZ = 1.06, 1.06
# --- shirt, studs, a sash; the jacket over it, open in a V, one button; satin lapels, a pocket square, pockets
J = [(0.262, -0.075), (0.252, 0.0), (0.238, 0.08), (0.243, 0.18), (0.25, 0.3), (0.242, 0.42), (0.216, 0.52), (0.165, 0.6), (0.1, 0.645)]
put('body', 'white', [lathe(C, 30, SX, SZ)]); put('body', 'white', [strap(C, SX, SZ, [(0.2, x), (0.35, x), (0.5, x * 0.8)], 0.012, 0.004, 0.002, 3) for x in (-0.24, -0.17, -0.1, 0.1, 0.17, 0.24)] + [lathe([(0.075, 0.6), (0.107, 0.605), (0.1, 0.645), (0.094, 0.668), (0.088, 0.67), (0.082, 0.64)], 26, sub=1)])
put('body', 'joint', [cyl(0.074, 0.08, 0.16, 20, M=T(0, 0.68, 0)), torus(0.076, 0.012, 22, 6, M=T(0, 0.7, 0))] + [lathe([(0.012, -0.003), (0.011, 0.004), (0, 0.006)], 10, sub=1, M=facing(*on(C, SX, SZ, y, 0, 0.002)) @ RX(PI / 2)) for y in (0.3, 0.38, 0.46)])
put('body', 'red', laid(C, SX, SZ, [(0.05, -1.0), (0.11, -1.0), (0.17, -1.0)], [(0.05, 1.0), (0.11, 1.0), (0.17, 1.0)], 0.009, 14, 3, 0.02)); put('body', 'cloth', [lathe([(0, -0.14), (0.1, -0.135), (0.175, -0.1), (0.215, -0.04), (0.226, 0.03), (0.215, 0.08), (0, 0.1)], 30, 1.07, 0.88)])
gap = lambda y: 0.02 + 0.62 * smooth(0.17, 0.5, y) + 0.42 * smooth(0.16, -0.08, y)
put('body', 'cloth', shell(J, -0.075, 0.62, SX, SZ, 0.014, 0.004, 41, gap, rows=17, seg=42, f=(4, 14), m=(1, 3)))
for s in (1, -1):
    put('body', 'satin', laid(J, SX, SZ, [(0.17, s * 0.0), (0.25, s * 0.09), (0.35, s * 0.24), (0.45, s * 0.42), (0.53, s * 0.62), (0.6, s * 1.1), (0.615, s * 1.9), (0.618, s * PI)], [(0.175, s * 0.03), (0.26, s * 0.3), (0.35, s * 0.6), (0.45, s * 0.98), (0.5, s * 0.92), (0.545, s * 1.25), (0.565, s * 1.95), (0.57, s * PI)], 0.024, 3, 3, 0.016))
    put('body', 'satin', [strap(J, SX, SZ, [(0.05, s * 0.62), (0.055, s * 1.05)], 0.03, 0.006, 0.014, 4)])
put('body', 'joint', lathe([(0, 0), (0.017, 0), (0.017, 0.007), (0.012, 0.01), (0, 0.008)], 14, sub=1, M=facing(*on(J, SX, SZ, 0.155, 0.0, 0.02)) @ RX(PI / 2)))
put('body', 'red', [plate([(-0.022, 0), (0.022, 0), (0.026, 0.028), (0.008, 0.014), (0.0, 0.036), (-0.012, 0.016), (-0.026, 0.026)], 0.016, 0.003, 1, facing(*on(J, SX, SZ, 0.405, 0.98, 0.018), 0.1))]); put('body', 'satin', strap(J, SX, SZ, [(0.398, 0.8), (0.408, 1.16)], 0.018, 0.007, 0.014, 3))
bow = [(0.0, 0.012), (0.03, 0.02), (0.075, 0.04), (0.082, 0.0), (0.075, -0.04), (0.03, -0.02), (0.0, -0.012)]
for s in (1, -1): put('body', 'red', soft(plate([(x * s, y) for x, y in bow], 0.034, 0.008, 1, T(0, 0.606, 0.123) @ RX(-0.25) @ RY(s * 0.22))))
put('body', 'red', soft(box(0.034, 0.038, 0.044, 0.008, 1, T(0, 0.606, 0.127) @ RX(-0.25)))); shoulders(0.1, 'cloth', None, r0=0.108)
# --- the briefcase on two straps: leather, steel corners, two combination locks, a handle, a red light
put('body', 'leather', [box(0.42, 0.3, 0.052, 0.02, 3, T(0, 0.3, -0.262)), box(0.42, 0.3, 0.052, 0.02, 3, T(0, 0.3, -0.318)), box(0.24, 0.16, 0.08, 0.01, 1, T(0, 0.32, -0.21))]); put('body', 'joint', box(0.41, 0.29, 0.02, 0.01, 1, T(0, 0.3, -0.29)))
put('body', 'frame', [box(0.05, 0.05, 0.118, 0.012, 2, T(x * 0.192, 0.3 + y * 0.132, -0.29)) for x in (1, -1) for y in (1, -1)] + [box(0.05, 0.02, 0.07, 0.004, 1, T(x * 0.12, 0.452, -0.29)) for x in (1, -1)]); put('body', 'leather', tube([(-0.055, 0.445, -0.29), (-0.05, 0.488, -0.29), (0.05, 0.488, -0.29), (0.055, 0.445, -0.29)], 0.012, 8, 4))
put('body', 'frame', [box(0.13, 0.05, 0.012, 0.005, 1, T(0, 0.38, -0.345))]); put('body', 'white', [cyl(0.014, 0.014, 0.016, 10, 0.002, T(-0.036 + i * 0.024, 0.38, -0.348) @ RZ(PI / 2)) for i in range(4)]); put('body', 'led', ball(0.009, 10, 6, M=T(0.055, 0.395, -0.352))); put('body', 'stamp', xf(mesh([(0.13, -0.04, 0), (-0.13, -0.04, 0), (-0.13, 0.04, 0), (0.13, 0.04, 0)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)]), T(0, 0.26, -0.3443) @ RZ(0.16)), 'keep')
for s in (1, -1): put('body', 'leather', strap(J, SX, SZ, [(0.12, s * 2.6), (0.08, s * 2.0), (0.14, s * 1.5), (0.3, s * 1.3), (0.46, s * 1.3), (0.55, s * 1.5), (0.6, s * 2.1), (0.5, s * 2.65)], 0.034, 0.012, 0.018, 6))
# --- his head: black enamel, a carbon cap, the goggles on a mount with a head strap and a battery, the earpiece on its coiled wire
put('head', 'shell', lathe(H, 38, HX, HZ)); put('head', 'glass', patch(H, HX, HZ, 0.27, 0.17, 1.05, lift=0.005, narrow=0.2)); put('head', 'seam', hoop(H, HX, HZ, 0.05, 0.004, 0.0, 34, 4))
put('head', 'carbon', shell(H, 0.435, 0.612, HX, HZ, 0.012, 0, 1, None, rows=8, seg=34, tuck=0.014)); put('head', 'carbon', lathe([(0.14, 0.59), (0.08, 0.622), (0, 0.63)], 24, HX, HZ, 1)); put('head', 'joint', [belt(H, HX, HZ, 0.435, 0.03, 0.016, 0.004, 34), band([Vector((0, y, -r_at(H, y) * HZ)) for y in (0.3, 0.38, 0.46, 0.53, 0.58)] + [Vector((0, 0.625, 0))] + [Vector((0, y, r_at(H, y) * HZ)) for y in (0.58, 0.53, 0.47)], [(0, y - 0.3, z) for y, z in ((0.3, -1), (0.38, -1), (0.46, -1), (0.53, -0.8), (0.58, -0.5), (0.9, 0), (0.58, 0.5), (0.53, 0.8), (0.47, 1))], 0.04, 0.02)])
put('head', 'cover', [soft(box(0.11, 0.075, 0.06, 0.012, 1, facing(*on(H, HX, HZ, 0.43, PI, 0.02)))), box(0.09, 0.07, 0.04, 0.01, 2, facing(*on(H, HX, HZ, 0.445, 0, 0.018))), box(0.045, 0.08, 0.05, 0.01, 2, facing(*on(H, HX, HZ, 0.4, 0, 0.045))), soft(box(0.2, 0.05, 0.06, 0.012, 1, T(0, 0.335, 0.335)))]); put('head', 'led', ball(0.008, 10, 6, M=facing(*on(H, HX, HZ, 0.45, PI + 0.12, 0.05))))
def eye(phi, y, r, l, lens):
    M = facing(*on(H, HX, HZ, y, phi, 0.0)) @ RX(PI / 2)
    put('head', 'cover', lathe([(0, -0.03), (r * 0.92, -0.03), (r * 0.95, l * 0.4), (r * 1.08, l * 0.45), (r * 1.1, l * 0.95), (r * 1.0, l), (r * 0.88, l * 0.99), (r * 0.84, l * 0.8), (0, l * 0.78)], 24, sub=1, M=M)); put('head', 'joint', [torus(r * 0.98, 0.005, 24, 5, M=M @ T(0, q * l, 0)) for q in (0.12, 0.26)])
    if lens: put('head', 'lens', xf(disc(r * 0.85, 22, RX(-PI / 2)), M @ T(0, l * 0.82, 0))); put('head', 'frame', torus(r * 0.93, 0.004, 24, 5, M=M @ T(0, l, 0)))
for s in (1, -1): eye(s * 0.37, 0.29, 0.07, 0.095, False); eye(s * 0.92, 0.29, 0.054, 0.08, True); put('head', 'cover', soft(box(0.07, 0.036, 0.05, 0.01, 1, facing(*on(H, HX, HZ, 0.325, s * 0.65, 0.045)))))
P = [(0.312, 0.29, -0.02), (0.33, 0.25, -0.05), (0.3, 0.17, -0.1), (0.21, 0.07, -0.12), (0.12, 0.0, -0.1), (0.07, -0.03, -0.06)]; q = spline(P, 14); coil = [q[i] + Vector((0.011 * cos(i * 1.5), 0.011 * sin(i * 1.5), 0.0)) for i in range(len(q))]; put('head', 'white', tube(coil, 0.0048, 5, 1)); put('head', 'white', ball(0.022, 12, 8, 0.8, 1, 1, T(0.303, 0.285, -0.02))); put('head', 'cover', lathe([(0, -0.03), (0.045, -0.03), (0.05, -0.006), (0.04, 0.006), (0, 0.008)], 18, sub=1, M=T(-0.305, 0.28, -0.01) @ RZ(PI / 2)))
# --- sleeves with cuffs and links, trousers with a satin stripe, polished shoes; a watch that glows
both('Arm', 'cloth', [cap(0.093, 0.68, 24), sleeve(0.082, 0.075, -0.01, -0.35, 0.004, 42, ((-0.33, 0.016, 0.008), (-0.28, 0.016, 0.005)))]); both('Elbow', 'cloth', [cap(0.07), sleeve(0.074, 0.069, 0.0, -0.25, 0.004, 43, ((-0.03, 0.014, 0.008), (-0.08, 0.014, 0.005)))]); both('Elbow', 'white', lathe([(0.03, -0.24), (0.061, -0.24), (0.063, -0.278), (0.058, -0.282), (0.03, -0.28)], 22, sub=1))
both('Elbow', 'joint', [cyl(0.042, 0.042, 0.05, 16, M=T(0, -0.295, 0))]); both('Elbow', 'frame', [ball(0.009, 8, 6, M=T(0.063, -0.262, 0.0))] + [cyl(0.006, 0.006, 0.006, 8, 0.001, T(0.0685, y, -0.018) @ RZ(PI / 2)) for y in (-0.19, -0.21, -0.23)]); both('Elbow', 'led', box(0.036, 0.022, 0.008, 0.003, 1, T(0, -0.262, 0.064))); both('Hand', 'joint', [ball(0.038, 16, 10), cyl(0.031, 0.036, 0.05, 16, M=T(0, -0.01, 0))])
both('Leg', 'cloth', [cap(0.1, 0.68, 24), sleeve(0.104, 0.088, -0.01, -0.43, 0.004, 44, ((-0.41, 0.016, 0.007), (-0.36, 0.016, 0.004)), seg=26)]); both('Knee', 'cloth', [cap(0.083), sleeve(0.088, 0.086, 0.0, -0.4, 0.004, 45, ((-0.035, 0.014, 0.007), (-0.37, 0.018, 0.009), (-0.33, 0.016, 0.005)), seg=26, rows=14)])
both('Leg', 'satin', band([(0.098, -0.02, 0), (0.1, -0.15, 0), (0.096, -0.3, 0), (0.092, -0.42, 0)], [(1, 0, 0)] * 4, 0.024, 0.009)); both('Knee', 'satin', band([(0.088, -0.02, 0), (0.086, -0.15, 0), (0.0855, -0.3, 0), (0.087, -0.39, 0)], [(1, 0, 0)] * 4, 0.024, 0.009))
both('Foot', 'joint', ball(0.06, 18, 10)); boots(0.096, 0.098, 0.195, 0.06, 0.13, 0.07, 'polish', trim='joint'); both('Foot', 'joint', [tube([(-0.034, y - 0.012, z), (0, y + 0.004, z + 0.002), (0.034, y - 0.012, z)], 0.005, 5, 3, M=T(0, -ANKLE, 0)) for y, z in ((0.096, 0.062), (0.095, 0.082), (0.085, 0.1))])
save('carbon_stealth', real=('cloth', 'carbon'))
