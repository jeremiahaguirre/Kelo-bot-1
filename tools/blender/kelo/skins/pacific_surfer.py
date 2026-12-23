# Surfer: a shock of sun-bleached hair, sunglasses pushed up, a rash vest, flowered board shorts, sandals and a real surfboard on his back.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import random; from clothes import *
C, SX, SZ = CHEST, 1.0, 0.82; H, HX, HZ = SKULL, 1.08, 0.98
# --- the rash vest: a blue body, a sand yoke and sides, flat seams, a shell necklace
put('body', 'cover', lathe([(0, -0.14), (0.12, -0.13), (0.2, -0.07), (0.237, 0.05), (0.2, 0.09), (0, 0.13)], 30, 1.03, 0.86)); put('body', 'vest', shell(C, 0.05, 0.62, SX, SZ, 0.006, 0.003, 4, rows=13, rings=((0.1, 0.02, 0.005),)))
for s in (1, -1): put('body', 'cream', laid(C, SX, SZ, [(0.09, s * 1.15), (0.25, s * 1.25), (0.4, s * 1.25), (0.5, s * 1.1)], [(0.09, s * 2.0), (0.25, s * 1.9), (0.4, s * 1.9), (0.5, s * 2.05)], 0.0095)); put('body', 'coral', [strap(C, SX, SZ, [(0.07, s * p), (0.25, s * q), (0.4, s * q), (0.52, s * r)], 0.009, 0.004, 0.0085, 4) for p, q, r in ((1.13, 1.23, 1.05), (2.02, 1.92, 2.1))])
put('body', 'coral', flatlay(plate(star(0.055, 0.03, 8), 0.02, 0.002), C, SX, SZ, 0.33, 0, 0.004)); put('body', 'sun', flatlay(coin(0.034), C, SX, SZ, 0.33, 0, 0.018)); put('body', 'cream', [strap(C, SX, SZ, [(0.235 - k * 0.028, -0.32), (0.25 - k * 0.028, -0.16), (0.235 - k * 0.028, 0), (0.25 - k * 0.028, 0.16), (0.235 - k * 0.028, 0.32)], 0.011, 0.004, 0.006, 4) for k in range(3)])
put('body', 'rubber', lathe([(0, 0.555), (0.132, 0.596), (0.114, 0.622), (0.09, 0.645), (0.078, 0.662), (0.076, 0.75), (0, 0.76)], 26, 1, 0.86, 1)); put('body', 'joint', [torus(0.079, 0.013, 24, 6, 1, 0.9, T(0, y, 0)) for y in (0.67, 0.7)])
put('body', 'string', torus(0.15, 0.006, 34, 5, 1, 0.86, T(0, 0.617, 0) @ RX(0.1))); put('body', 'shellwhite', [cyl(0.0125, 0.0125, 0.017, 8, 0.004, T(0, 0.617, 0) @ RX(0.1) @ T(0.15 * sin(a), 0, 0.129 * cos(a)) @ RY(a) @ RZ(PI / 2)) for a in [(i - 6) * 0.15 for i in range(13)]] + [lathe([(0, -0.03), (0.011, -0.022), (0.016, -0.004), (0.008, 0.014), (0, 0.016)], 10, 1, 0.6, 1, T(0, 0.587, 0.134))])
shoulders(0.092, 'vest', None, r0=0.1)
# --- the shorts: loose to his knees, a flowered cloth, a white drawstring, a pocket at the side
P = [(0.2, -0.16), (0.225, -0.1), (0.24, -0.02), (0.238, 0.05), (0.232, 0.1)]; put('body', 'shorts', shell(P, -0.13, 0.085, 1.03, 0.86, 0.004, 0.005, 9, rows=8)); put('body', 'cream', belt(P, 1.03, 0.86, 0.075, 0.034, 0.011, 0.002))
put('body', 'string', [tube([(0, 0.075, 0.214), (s * 0.03, 0.06, 0.22), (s * 0.022, 0.02, 0.22), (s * 0.03, -0.03, 0.216)], 0.0055, 6, 3) for s in (1, -1)] + [torus(0.014, 0.005, 14, 5, 1.4, 1, T(s * 0.022, 0.078, 0.217) @ RX(PI / 2)) for s in (1, -1)])
both('Leg', 'shorts', [cap(0.112, 0.6, 24), shell([(0.15, -0.4), (0.142, -0.3), (0.128, -0.12), (0.118, -0.01)], -0.385, -0.01, 1, 1, 0, 0.009, 12, seg=26, rows=10, m=(2, 4), f=(3, 9))]); both('Leg', 'shell', capsule(0.09, 0.08, THIGH - 0.02, -0.02)); both('Leg', 'coral', torus(0.151, 0.005, 30, 5, M=T(0, -0.37, 0)))
both('Leg', 'shorts', pocket(0.08, 0.09, 0.01, T(0.137, -0.26, 0) @ RY(PI / 2) @ RX(-0.08)))
# --- his own legs and arms: blue enamel, bare below the shorts and the short sleeves, a woven band at wrist and ankle
both('Knee', 'joint', [ball(0.076, 16, 10)] + ribs(0.072, (0.034, 0, -0.034))); both('Knee', 'shell', capsule(0.084, 0.066, SHIN - 0.03, -0.03)); both('Knee', 'cover', ball(0.05, 20, 10, 1, 1.15, 0.5, T(0, 0.002, 0.069))); both('Knee', 'seam', torus(0.083, 0.0036, 28, 4, M=T(0, -0.2, 0)))
both('Arm', 'vest', [sleeve(0.082, 0.082, -0.01, -0.2, 0.004, 5, ((-0.06, 0.015, 0.005),), rows=9, top=0.09)]); both('Arm', 'coral', torus(0.0825, 0.005, 26, 5, M=T(0, -0.188, 0))); both('Arm', 'shell', capsule(0.068, 0.058, UPPER - 0.01, -0.01))
both('Elbow', 'joint', [ball(0.056, 16, 10)] + ribs(0.053, (0.026, 0, -0.026))); both('Elbow', 'shell', capsule(0.064, 0.05, FORE - 0.035, -0.022)); both('Elbow', 'seam', torus(0.064, 0.0032, 26, 4, M=T(0, -0.12, 0)))
both('Elbow', 'coral', torus(0.0515, 0.009, 24, 6, M=T(0, -0.262, 0))); both('Elbow', 'string', torus(0.0525, 0.007, 24, 6, M=T(0, -0.247, 0))); both('Elbow', 'sun', ball(0.013, 10, 7, M=T(0.02, -0.262, 0.055)))
both('Hand', 'joint', [ball(0.037, 16, 10), cyl(0.03, 0.034, 0.05, 16, M=T(0, -0.012, 0))])
# --- sandals: his bare feet with toes, a layered sole, a strap between the toes
both('Foot', 'joint', ball(0.055, 18, 10)); M = T(0, -ANKLE, 0); f = sculpt([ball(0.075, 18, 12, 0.9, 0.62, 1.1, T(0, 0.075, -0.05)), ball(0.072, 18, 12, 1.0, 0.5, 1.5, T(0, 0.062, 0.05)), cyl(0.058, 0.07, 0.1, 18, M=T(0, 0.11, -0.01))] + [ball(0.03 - 0.003 * i, 10, 8, 0.85, 0.8, 1.25, T(-0.046 + i * 0.03, 0.052, 0.16 - 0.008 * i * i)) for i in range(4)], 0.012, 620, 3); both('Foot', 'shell', xf(f, M))
o = [(math.copysign(1, 0.5 - i / 36) * (0.074 + 0.018 * smooth(0.4, 0.8, t)) * max(0, 1 - abs(2 * t - 1) ** 3.4) ** 0.5, -0.135 + 0.35 * t) for i in range(36) for t in ((1 - cos(2 * PI * i / 36)) / 2,)]; flat = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
both('Foot', 'rubber', plate(o, 0.016, 0.003, 1, M @ T(0, 0.008, 0) @ flat)); both('Foot', 'sun', plate([(x * 1.02, y) for x, y in o], 0.018, 0.004, 1, M @ T(0, 0.024, 0) @ flat))
both('Foot', 'coral', [tube([(-0.013, 0.03, 0.15), (-0.013, 0.085, 0.128), (s * 0.045 - 0.004, 0.098, 0.075), (s * 0.082, 0.06, 0.02), (s * 0.076, 0.024, -0.005)], 0.011, 8, 4, 0.6, M=M) for s in (1, -1)])
both('Knee', 'cover', torus(0.0735, 0.011, 26, 6, M=T(0, -0.385, 0))); both('Knee', 'coral', box(0.03, 0.026, 0.014, 0.004, 1, T(0.0, -0.385, 0.083)))
# --- his head: a dark face, a shaggy head of hair, sunglasses pushed up into it
put('head', 'shell', lathe(H, 40, HX, HZ)); put('head', 'cream', patch(H, HX, HZ, 0.265, 0.2, 1.1, lift=0.006, narrow=0.25)); put('head', 'glass', patch(H, HX, HZ, 0.265, 0.172, 0.98, lift=0.0095, narrow=0.25))
for s in (1, -1): put('head', 'cover', lathe([(0, -0.03), (0.05, -0.03), (0.062, -0.01), (0.058, 0.014), (0.035, 0.022), (0, 0.02)], 22, sub=1, M=T(s * 0.335, 0.25, 0.0) @ RZ(-s * PI / 2)))
R = random.Random(5); hair = []
G = lathe([(r + 0.021, y) if 0 < i < len(H) - 1 else (0, y + 0.014) for i, (r, y) in enumerate(H) if y > 0.36 or i == len(H) - 1], 30, HX, HZ); hair.append(G)      # (the hair's own skin, under the locks)
def strand(y0, a0, y1, a1, w, out=0.05, lift=0.014):
    p0, n0 = on(H, HX, HZ, y0, a0, lift); p1, n1 = on(H, HX, HZ, (y0 + y1) / 2 + 0.03, (a0 + a1) / 2, lift + out * 0.7); p2, n2 = on(H, HX, HZ, y1, a1, lift + out); return lock([p0, p1, p2, p2 + n2 * 0.012 + Vector((0, -0.03, 0))], w, 0.42, 8, 4)
for k in range(19): a = 0.98 + (2 * PI - 1.96) * k / 18; hair.append(strand(0.47, a, R.uniform(0.02, 0.12), a + R.uniform(-0.25, 0.25), R.uniform(0.052, 0.066), R.uniform(0.02, 0.05)))
for k in range(15): a = 0.65 + (2 * PI - 1.3) * k / 14; hair.append(strand(0.575, a, R.uniform(0.22, 0.32), a + R.uniform(-0.3, 0.3), R.uniform(0.056, 0.074), R.uniform(0.03, 0.06), 0.03))
for k in range(7): a = -0.95 + 1.9 * k / 6; hair.append(strand(0.585, a * 0.6 - 0.2, 0.455 + 0.02 * abs(a), a + 0.2, 0.062, 0.05, 0.026))      # the fringe, swept to one side
for k in range(7): a = k * 2.4; hair.append(lock([(0.03 * cos(a), 0.6, 0.03 * sin(a)), (0.1 * cos(a), 0.655, 0.1 * sin(a)), (0.2 * cos(a + 0.4), 0.63, 0.2 * sin(a + 0.4)), (0.26 * cos(a + 0.5), 0.57, 0.25 * sin(a + 0.5))], 0.064, 0.45, 8, 4))
put('head', 'hair', hair, ang=180)
E = T(0, 0.525, 0.318) @ RX(-0.55); lens = [(0.02, 0.03), (0.06, 0.05), (0.13, 0.045), (0.155, 0.02), (0.145, -0.03), (0.105, -0.058), (0.055, -0.05), (0.028, -0.015)]
for s in (1, -1): put('head', 'mirror', plate([(s * x, y) for x, y in lens], 0.02, 0.006, 2, E @ RY(s * 0.22) @ T(0, 0, 0.016))); put('head', 'joint', plate([(s * (x * 1.0 + (x - 0.088) * 0.18), y * 1.2) for x, y in lens], 0.018, 0.005, 2, E @ RY(s * 0.22) @ T(0, 0, 0.007))); put('head', 'joint', tube([tuple(E @ Vector((s * 0.158, 0.015, -0.03))), (s * 0.33, 0.47, 0.12), (s * 0.375, 0.39, -0.03)], 0.011, 8, 4))
put('head', 'joint', tube([tuple(E @ Vector((-0.03, 0.02, 0.012))), tuple(E @ Vector((0, 0.03, 0.02))), tuple(E @ Vector((0.03, 0.02, 0.012)))], 0.011, 8, 3))
# --- the board on its harness: rocker, a wooden stringer, three fins, a leash wound round it
node('board', 'body', (0, 0.42, -0.35)); L = 0.78; TL = RX(-0.09) @ RZ(0.1); wd = lambda t: 0.195 * max(0, 1 - abs(t) ** (2.3 if t > 0 else 3.6)) ** (0.72 if t > 0 else 0.6) * (1 - 0.05 * t); nb = 20
def deck(z0, sgn):
    V, F, UV = [], [], []; m = 8
    for j in range(nb + 1):
        t = -cos(PI * j / nb); w = max(0.004, wd(t)); 
        for i in range(m + 1): x = -cos(PI * i / m); V.append((x * w, t * L, -0.055 * t * t * (1 if t > 0 else 0.4) + sgn * 0.024 * max(0, 1 - x * x) ** 0.5 * (1 - 0.7 * abs(t) ** 3))); UV.append((0.5 + x * w / 0.4, 0.5 + t / 2))
    F = [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(nb) for i in range(m)]
    if sgn < 0: F = [q[::-1] for q in F]
    return mesh(V, F, UV, TL)
b = join([deck(0, 1), deck(0, -1)]); put('board', 'boardart', b, 'keep')
for x, y, h in ((0, -0.64, 0.12), (0.095, -0.53, 0.09), (-0.095, -0.53, 0.09)): put('board', 'cover', plate([(-h * 0.45, 0), (h * 0.45, 0), (h * 0.32, -h * 0.5), (-h * 0.1, -h), (-h * 0.42, -h * 0.98), (-h * 0.28, -h * 0.5)], 0.01, 0.003, 1, TL @ T(x, y, -0.03) @ RY(PI / 2 + (0.12 if x > 0 else -0.12 if x < 0 else 0)) @ RX(0) @ Matrix(((0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))))
for y in (0.22, 0.5): put('body', 'cover', [soft(box(0.2, 0.06, 0.16, 0.015, 1, T(0, y, -0.265)))])
for s in (1, -1): put('body', 'cover', strap(C, SX, SZ, [(0.2, s * 2.6), (0.12, s * 2.1), (0.16, s * 1.5), (0.3, s * 0.95), (0.45, s * 0.78), (0.56, s * 1.05), (0.61, s * 1.6), (0.58, s * 2.2), (0.5, s * 2.7)], 0.04, 0.009, 0.01, 4)); put('body', 'frame', box(0.05, 0.022, 0.012, 0.004, 1, facing(*on(C, SX, SZ, 0.36, s * 0.87, 0.019), s * 0.15)))
dress(keep=('vest', 'shorts'), sz=0.82)
save('pacific_surfer', real=('shorts',))
