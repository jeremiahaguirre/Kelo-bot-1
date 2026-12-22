# Knight: a jousting knight. A helm with a pointed snout, a long blue plume, fanned elbow and knee plates, pointed shoes with spurs; a kite shield and a greatsword on his back over a cape.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
X90 = RX(PI / 2)
B = [(0, 0), (0.17, 0.01), (0.2, 0.07), (0.225, 0.16), (0.272, 0.3), (0.285, 0.41), (0.26, 0.51), (0.19, 0.58), (0.11, 0.63), (0, 0.64)]; BX, BZ = 1.03, 0.88
H = [(0, -0.02), (0.2, -0.02), (0.25, 0.04), (0.275, 0.15), (0.29, 0.3), (0.29, 0.4), (0.265, 0.5), (0.2, 0.6), (0.1, 0.665), (0, 0.69)]; HX, HZ = 0.98, 1.06
def fan(r, n, d, M):      # a fluted plate like a scallop shell, bulging along +z
    return xf(thick(weld(grid(n * 4, 5, lambda u, v: (lambda a, k: (sin(a) * v * r * k, cos(a) * v * r * k, d * (1 - v * v) + 0.013 * v * cos(a * n)))(u * 2 * PI, 0.86 + 0.14 * cos(u * 2 * PI * n)), True)), 0.012, 0), M)
sun = lambda r, M: [lathe([(0, -0.02), (r * 0.62, -0.02), (r * 0.62, 0.006), (r * 0.42, 0.018), (0, 0.022)], 26, sub=1, M=M @ X90)] + [plate([(-r * 0.13, r * 0.55), (r * 0.13, r * 0.55), (r * (0.0 if i % 2 else 0.05), r * (1.28 if i % 2 else 1.0))], 0.016, 0.003, 1, M @ RZ(i * PI / 6)) for i in range(12)]
# --- breastplate with a raised keel, a gold sun, a gorget; belt; steel hips
put('body', 'shell', lathe(B, 44, BX, BZ)); put('body', 'shell', tube([on(B, BX, BZ, y, 0, -0.012)[0] for y in (0.1, 0.2, 0.32, 0.42, 0.52)], lambda t: 0.012 + 0.03 * sin(t * PI), 10, 3))
node('sun', 'body'); put('sun', 'gold', sun(0.082, facing(*on(B, BX, BZ, 0.39, 0, 0.022))))
put('body', 'gold', [hoop(B, BX, BZ, 0.075, 0.012), hoop(B, BX, BZ, 0.53, 0.009)] + rivets(B, BX, BZ, 0.115, 18, 0.011))
put('body', 'shell', [lathe([(0.19, 0.55), (0.2, 0.575), (0.15, 0.62), (0.13, 0.7), (0.155, 0.735), (0.14, 0.735), (0.1, 0.7), (0.1, 0.58)], 32, sub=1, sx=1.05)]); put('body', 'gold', torus(0.149, 0.009, 32, 6, 1.05, 1, T(0, 0.735, 0))); put('body', 'rubber', cyl(0.085, 0.09, 0.2, 20, 0.004, T(0, 0.67, 0)))
put('body', 'joint', lathe([(0, -0.14), (0.1, -0.135), (0.17, -0.09), (0.2, -0.02), (0.195, 0.05), (0, 0.09)], 32, 1.05, 0.86)); put('body', 'leather', torus(0.207, 0.02, 38, 7, 1.05, 0.88, T(0, 0.03, 0))); put('body', 'gold', [box(0.075, 0.06, 0.02, 0.008, 2, T(0, 0.03, 0.198)), box(0.04, 0.03, 0.03, 0.005, 1, T(0, 0.03, 0.2))])
shoulders(0.095, 'joint', 'gold', x0=0.16, y0=0.55, r0=0.1)
# --- the helm: skull with a comb, a snout that ends in a point, slits over it, breathing holes, gold rims
put('head', 'shell', lathe(H, 46, HX, HZ)); put('head', 'shell', tube([(0, 0.52, 0.27), (0, 0.67, 0.13), (0, 0.715, -0.03), (0, 0.62, -0.21), (0, 0.4, -0.31)], lambda t: 0.012 + 0.024 * sin(t * PI), 10, 4)); put('head', 'gold', [hoop(H, HX, HZ, 0.0, 0.014)] + rivets(H, HX, HZ, 0.055, 14, 0.011, 1.0, 2 * PI - 1.0))
n = node('snout', 'head', (0, 0.25, 0.1))
def beak(u, v):      # round at the root, drawn to a point that dips
    a = u * 2 * PI; k = (1 - v) ** 0.56; w = 0.262 * k + 0.004; h = (0.13 if cos(a) > 0 else 0.225) * k + 0.004; return (sin(a) * w, cos(a) * h - 0.075 * v * v + 0.012 * max(0, cos(a)) ** 5 * k, 0.02 + 0.42 * v)
sn = weld(grid(30, 16, beak, True)); put(n, 'shell', sn); K = lambda a, z: Vector(beak(a / (2 * PI), (z - 0.02) / 0.42))
for s in (1, -1):
    put(n, 'glass', [ball(0.0125, 10, 6, 1, 1, 0.5, facing(K(s * a, z) + Vector((0, 0, 0)), (s * 0.85, 0.35, 0.5))) for z in (0.15, 0.2, 0.25) for a in (0.95, 1.35, 1.75)])
put(n, 'gold', [tube([K(0, z) + Vector((0, 0.002, 0)) for z in (0.06, 0.15, 0.24, 0.33, 0.4, 0.437)], lambda t: 0.013 - 0.006 * t, 8, 3), ball(0.021, 12, 8, M=T(0, -0.072, 0.442))])
put('head', 'glass', patch(H, HX, HZ, 0.43, 0.052, 0.8, 0.016, 0.004, 0, 24, 6)); put('head', 'gold', [tube([on(H, HX, HZ, y, a, 0.007)[0] for a in [(-1 + i / 8) * 0.86 for i in range(17)]], 0.0125, 6, 1) for y in (0.372, 0.492)] + [box(0.03, 0.13, 0.03, 0.008, 1, facing(*on(H, HX, HZ, 0.432, 0, 0.012)))])
for s in (1, -1): put('head', 'gold', lathe([(0, -0.03), (0.05, -0.03), (0.055, 0.008), (0.04, 0.022), (0, 0.027)], 22, sub=1, M=facing(*on(H, HX, HZ, 0.4, s * PI / 2, 0)) @ X90)); put('head', 'cream', gear(0.034, 8, 0.014, 0, M=facing(*on(H, HX, HZ, 0.4, s * PI / 2, 0.026))))
# --- the plume: a gold holder, long feathers rising and streaming back
pl = node('plume', 'head', (0, 0.68, -0.06)); put(pl, 'gold', lathe([(0, -0.05), (0.05, -0.05), (0.045, 0.0), (0.03, 0.03), (0.052, 0.075), (0.04, 0.078), (0, 0.05)], 20, sub=1))
def plume(L, w, side, lean, drop):      # an ostrich feather: rises, arches back and falls, its edges curling down
    def f(u, v):
        a = lean + (drop - lean) * v ** 0.8; n = 24; y = z = 0
        for j in range(round(v * n)): b = lean + (drop - lean) * (j / n) ** 0.8; y += cos(b) * L / n; z -= sin(b) * L / n
        k = u * 2 - 1; q = w * (0.3 + 0.7 * smooth(0, 0.3, v)) * max(0.05, 1 - v ** 4) ** 0.6 * (1 + 0.12 * sin(v * 34)); c = -0.42 * q * k * k
        return (k * q + side * L * v, y + c * sin(a), z + c * cos(a) * 0.6)
    return grid(6, 16, f)
for L, w, side, lean, drop in ((0.62, 0.1, 0, -0.35, 2.3), (0.76, 0.115, 0.13, -0.05, 2.35), (0.76, 0.115, -0.13, -0.05, 2.35), (0.9, 0.125, 0, 0.12, 2.3), (1.0, 0.125, 0.1, 0.42, 2.4), (1.0, 0.125, -0.1, 0.42, 2.4), (1.08, 0.13, 0, 0.7, 2.45), (0.8, 0.11, 0.17, 0.85, 2.6), (0.8, 0.11, -0.17, 0.85, 2.6)): put(pl, 'feather', xf(plume(L, w, side, lean, drop), T(0, 0.045, 0)), 'keep')
# --- arms: layered pauldrons with a raised guard, fans at the elbows, flared gauntlets
both('Arm', 'joint', [ball(0.092, 22, 13), capsule(0.066, 0.058, UPPER - 0.01, -0.01, 0.006, 18)]); both('Arm', 'shell', [dome(r, 1.28, 0, 30, 7, T(0, y, 0) @ RZ(-0.42)) for r, y in ((0.166, 0.0), (0.148, -0.055), (0.128, -0.105))] + [lathe([(0.052, -0.33), (0.066, -0.31), (0.074, -0.2), (0.076, -0.12), (0.05, -0.1)], 24, sub=1)])
both('Arm', 'gold', [torus(r * sin(1.28), 0.0095, 32, 6, M=T(0, y, 0) @ RZ(-0.42) @ T(0, r * cos(1.28), 0)) for r, y in ((0.166, 0.0), (0.148, -0.055), (0.128, -0.105))]); both('Arm', 'shell', thick(grid(12, 4, lambda u, v: (lambda a: (0.03 + sin(a) * (0.115 + 0.012 * v), 0.075 + v * (0.13 - 0.07 * (u * 2 - 1) ** 2), cos(a) * (0.13 + 0.012 * v)))((u - 0.5) * 2.5 + 0.35)), 0.012, 0))
both('Elbow', 'joint', [ball(0.068, 20, 12), capsule(0.05, 0.044, FORE - 0.02, -0.01, 0, 14)] + ribs(0.062, (0.026, -0.026))); both('Elbow', 'shell', [fan(0.128, 9, 0.045, T(0.052, 0, -0.012) @ RY(PI / 2)), dome(0.082, 1.2, 0, 20, 5, T(0, 0, -0.012) @ RX(-PI / 2)), lathe([(0.046, -0.3), (0.054, -0.28), (0.075, -0.16), (0.08, -0.07), (0.05, -0.045)], 26, sub=1), lathe([(0.055, -0.2), (0.105, -0.17), (0.11, -0.172), (0.066, -0.22), (0.057, -0.29), (0.05, -0.29)], 28, sub=1)]); both('Elbow', 'gold', [lathe([(0, 0), (0.026, 0), (0.018, 0.016), (0, 0.02)], 14, sub=1, M=T(0.093, 0, -0.012) @ RZ(-PI / 2)), torus(0.108, 0.009, 30, 6, M=T(0, -0.171, 0)), torus(0.058, 0.01, 24, 6, M=T(0, -0.285, 0))])
both('Hand', 'joint', [ball(0.037, 16, 10), cyl(0.036, 0.034, 0.06, 16, M=T(0, 0.012, 0))])
# --- legs: tassets that swing with his thighs, fans at the knees, greaves, pointed shoes, spurs
both('Leg', 'joint', [ball(0.094, 20, 12), capsule(0.092, 0.078, THIGH - 0.01, -0.01, 0.006, 20)])
def tasset(u, v): a = (u - 0.5) * 2.9 + 0.75; r = 0.115 + 0.075 * v; return (sin(a) * r, 0.015 - (0.23 - 0.05 * (u * 2 - 1) ** 2) * v, cos(a) * r)
both('Leg', 'shell', [thick(grid(16, 6, tasset), 0.014, 0), lathe([(0.07, -0.4), (0.082, -0.38), (0.092, -0.25), (0.09, -0.16)], 24, sub=1)]); both('Leg', 'gold', [tube([tasset(i / 14, 1) for i in range(15)], 0.0095, 6, 1)] + [tube([Vector(tasset(i / 10, v)) * 1.0 for i in range(11)], 0.006, 5, 1) for v in (0.36, 0.68)]); both('Leg', 'joint', torus(0.1, 0.022, 24, 6, M=T(0, 0.0, 0)))
both('Knee', 'joint', [ball(0.082, 20, 12)]); both('Knee', 'shell', [fan(0.125, 9, 0.04, T(0.066, 0, 0) @ RY(PI / 2)), dome(0.1, 1.2, 0, 22, 6, T(0, 0, 0.012) @ X90), lathe([(0, -0.425), (0.058, -0.42), (0.066, -0.38), (0.092, -0.22), (0.092, -0.1), (0.072, -0.06)], 28, sub=1), tube([(0, -0.06, 0.09), (0, -0.2, 0.094), (0, -0.4, 0.066)], 0.012, 8, 3)]); both('Knee', 'gold', [lathe([(0, 0), (0.027, 0), (0.018, 0.016), (0, 0.02)], 14, sub=1, M=T(0.102, 0, 0) @ RZ(-PI / 2)), torus(0.09, 0.0095, 28, 6, M=T(0, -0.085, 0)), torus(0.066, 0.011, 24, 6, M=T(0, -0.395, 0))])
boots(0.1, 0.1, 0.17, 0.045, 0.165, 0.07, 'shell', 'leather', None); both('Foot', 'joint', ball(0.06, 16, 10)); both('Foot', 'shell', tube([(0, 0.05 - ANKLE, 0.17), (0, 0.048 - ANKLE, 0.25), (0, 0.042 - ANKLE, 0.33), (0, 0.075 - ANKLE, 0.4)], lambda t: 0.06 * (1 - t) ** 0.75 + 0.005, 12, 4, 0.7))
both('Foot', 'gold', [tube([(s * 0.066, 0.115 - ANKLE, 0.0), (s * 0.052, 0.11 - ANKLE, -0.07), (s * 0.02, 0.106 - ANKLE, -0.11), (-s * 0.006, 0.105 - ANKLE, -0.122)], 0.011, 6, 3) for s in (1, -1)] + [tube([(0, 0.105 - ANKLE, -0.105), (0, 0.11 - ANKLE, -0.175)], 0.009, 6, 1), gear(0.04, 8, 0.01, 0, 0.45, M=T(0, 0.11 - ANKLE, -0.19) @ RY(PI / 2))])
# --- behind him: the cape, over it the kite shield on a peg in his back, the greatsword crosswise
def cape(u, v): q = u * 2 - 1; a = PI + q * 1.15; w = 0.028 * cos(q * 16) * min(1, v * 1.6); r = 0.232 + 0.13 * v + w; return (sin(a) * r * 1.12, 0.57 - 0.04 * q * q - 1.12 * v, cos(a) * r * 0.95 - 0.01)
cloth('cape', 'velvet', 24, 12, cape, gap=0.03, swing=0.7); node('back', 'body'); put('back', 'gold', [ball(0.036, 14, 8, 1, 1, 0.6, T(s * 0.235, 0.535, -0.06)) for s in (1, -1)] + [tube([(s * 0.235, 0.54, -0.05), (s * 0.17, 0.53, 0.15), (0, 0.5, 0.235)], 0.0085, 6) for s in (1, -1)])
sh = node('shield', 'body', (0, 0.3, -0.2)); put(sh, 'leather', cyl(0.05, 0.05, 0.24, 16, 0.004, T(0, 0, -0.03) @ X90))
def kite(k, d): P = [(-0.27, 0.2), (-0.2, 0.275), (0, 0.31), (0.2, 0.275), (0.27, 0.2), (0.27, 0.06), (0.235, -0.12), (0.15, -0.32), (0, -0.52), (-0.15, -0.32), (-0.235, -0.12), (-0.27, 0.06)]; return [(x * k, (y + 0.04) * k - 0.04, d - 0.05 * (1 - (x / 0.27) ** 2)) for x, y in P]
def face(k0, k1, d0, d1):      # a ring or a sheet between two outlines of the shield
    A, Z = kite(k0, d0), kite(k1, d1); n = len(A); return mesh(A + Z, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
def dished(k, d, t): n = 6; v = [p for j in range(n + 1) for p in kite(k * (1 - j / n) + 1e-4, d)]; m = 12; return thick(weld(mesh(v, [(j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i) for j in range(n) for i in range(m)])), t, 0)
put(sh, 'cover', dished(0.95, -0.14, 0.022)); rim = kite(1.0, -0.138); put(sh, 'shell', tube(rim + rim[:1], 0.019, 8, 2)); put(sh, 'gold', sun(0.13, T(0, 0.03, -0.198) @ RY(PI)) + [ball(0.016, 8, 6, 1, 1, 1.3, T(x * 0.83, y * 0.83, -0.136 - 0.04 * (1 - (x / 0.27) ** 2))) for x, y, z in kite(1.0, 0)])
sw = node('sword', 'shield', (0, 0.06, -0.068)); S0 = RZ(-0.62)      # hilt over his right shoulder
put(sw, 'shell', plate([(-0.036, -0.72), (0, -0.8), (0.036, -0.72), (0.043, 0.5), (-0.043, 0.5)], 0.016, 0.006, 1, S0)); put(sw, 'gold', [tube([(-0.17, 0.54, 0), (-0.09, 0.505, 0), (0, 0.5, 0), (0.09, 0.505, 0), (0.17, 0.54, 0)], lambda t: 0.017 + 0.01 * abs(t * 2 - 1) ** 3, 10, 3, 0.8, S0), ball(0.037, 16, 10, 1, 1, 0.7, S0 @ T(0, 0.79, 0)), torus(0.024, 0.006, 14, 5, M=S0 @ T(0, 0.75, 0))]); put(sw, 'leather', [cyl(0.02, 0.022, 0.25, 14, 0.002, S0 @ T(0, 0.63, 0))] + [torus(0.0215, 0.004, 14, 4, M=S0 @ T(0, 0.54 + i * 0.03, 0)) for i in range(7)])
save('aegis')
