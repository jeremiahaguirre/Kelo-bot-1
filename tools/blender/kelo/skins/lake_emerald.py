# Diver: a copper diving helmet with round windows behind bars, a bolted breastplate, a canvas suit, a lead belt, two tanks, lead boots.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import random; from clothes import *
C, SX, SZ = CHEST, 1.0, 0.86; H = [(0, -0.03), (0.2, -0.03), (0.215, -0.01), (0.215, 0.05), (0.26, 0.09), (0.315, 0.18), (0.335, 0.28), (0.325, 0.38), (0.285, 0.47), (0.21, 0.545), (0.11, 0.59), (0, 0.6)]; HX, HZ = 1.02, 1.0
bolt = lambda M, r=0.013, h=0.012: lathe([(r, -0.012), (r, h * 0.8), (r * 0.8, h), (0, h)], 6, sub=1, M=M)
# --- the suit: heavy canvas, baggy, creased at every joint
put('body', 'suit', [shell(C, 0.0, 0.6, SX, SZ, 0.01, 0.009, 21, rows=13, rings=((0.04, 0.03, 0.016), (0.12, 0.02, 0.008))), lathe(PELVIS, 30, 1.12, 0.92)]); shoulders(0.105, 'suit', None, r0=0.11)
put('body', 'joint', [cyl(0.12, 0.13, 0.14, 24, M=T(0, 0.67, 0))])
# --- the breastplate: a copper collar with lobes over chest and back, a brass rim with bolts, the neck ring
B = [(0.262, 0.44), (0.268, 0.45), (0.262, 0.5), (0.235, 0.56), (0.21, 0.605), (0.205, 0.66), (0.21, 0.67), (0.19, 0.672)]
lobe = lambda a: 0.075 * cos(a) ** 2
def plate_(u, v):
    a = u * 2 * PI; i = v * (len(B) - 1); k = min(len(B) - 2, int(i)); r = B[k][0] + (B[k + 1][0] - B[k][0]) * (i - k); y = B[k][1] + (B[k + 1][1] - B[k][1]) * (i - k); return (sin(a) * r * 0.98, y - lobe(a) * max(0, 1 - (y - 0.44) / 0.14), cos(a) * r * 0.9)
put('body', 'copper', outward(grid(44, len(B) - 1, plate_, True))); rim = [(sin(a) * 0.266 * 0.98, 0.445 - lobe(a), cos(a) * 0.266 * 0.9) for a in [i / 44 * 2 * PI for i in range(44)]]; put('body', 'brass', loop(rim, 0.0135, 7))
for i in range(14): a = (i + 0.5) / 14 * 2 * PI; q = Vector((sin(a) * 0.98, 0.25, cos(a) * 0.9)).normalized(); put('body', 'brass', bolt(facing((sin(a) * 0.264 * 0.98, 0.475 - lobe(a) * 0.8, cos(a) * 0.264 * 0.9), q) @ RX(PI / 2)))
put('body', 'brass', [torus(0.208, 0.016, 36, 7, 0.98, 0.92, T(0, 0.655, 0))])
# --- the helmet: copper, a brass neck ring, a big front window, a barred window at each side and above, valve and hose
put('head', 'copper', lathe(H, 34, HX, HZ)); put('head', 'brass', [hoop(H, HX, HZ, 0.012, 0.018, 0.0, 36), hoop(H, HX, HZ, 0.062, 0.008, 0.0, 36)] + [box(0.03, 0.045, 0.03, 0.006, 1, facing(*on(H, HX, HZ, 0.012, a, 0.012))) for a in [i * PI / 4 + PI / 8 for i in range(8)]])
def window(y, phi, r, glass=True, bars=0, lift=0.012, n=24, bolts=8):
    s = r / (r_at(H, y) * (HX + HZ) / 2); P = lambda k, q: on(H, HX, HZ, y + k * r * sin(q), phi + k * s * cos(q), lift)[0]; ring = [P(1, i / n * 2 * PI) for i in range(n)]; p, q = on(H, HX, HZ, y, phi, 0)
    put('head', 'brass', [loop(ring, 0.021 if r > 0.1 else 0.016, 8, 2 if r > 0.1 else 1)]); put('head', 'brass', [bolt(facing(P(1, i / bolts * 2 * PI + 0.2), q) @ T(0, 0, 0.012) @ RX(PI / 2), 0.0095, 0.012) for i in range(bolts)])
    put('head', 'glass', outward(weld(grid(n, 4, lambda u, v: on(H, HX, HZ, y + v * r * sin(u * 2 * PI), phi + v * s * cos(u * 2 * PI), 0.0065)[0], False)))) if glass else None
    for k in range(bars): x = ((k + 0.5) / bars - 0.5) * 2 * r * 0.86; h = math.sqrt(max(0, r * r - x * x)); put('head', 'brass', [tube([on(H, HX, HZ, y + t * h, phi + x / r * s, 0.012 + 0.02 * (1 - t * t))[0] for t in (-1, -0.5, 0, 0.5, 1)], 0.0075, 6, 2), tube([on(H, HX, HZ, y + x, phi + t * h / r * s, 0.012 + 0.02 * (1 - t * t))[0] for t in (-1, -0.5, 0, 0.5, 1)], 0.0075, 6, 2)])
window(0.265, 0, 0.17, bolts=10); window(0.27, 1.32, 0.1, bars=3); window(0.27, -1.32, 0.1, bars=3); window(0.478, 0, 0.058, bars=2, bolts=0)
put('head', 'brass', [box(0.05, 0.03, 0.035, 0.008, 1, facing(*on(H, HX, HZ, 0.265, s * 0.62, 0.012))) for s in (1, -1)] + [torus(0.03, 0.008, 18, 6, M=T(-0.215, 0.115, 0.2) @ RY(-0.8) @ RX(PI / 2)), cyl(0.014, 0.02, 0.06, 12, 0.003, T(-0.197, 0.115, 0.178) @ RY(-0.8) @ RX(PI / 2))] + [box(0.055, 0.007, 0.008, 0.002, 1, T(-0.215, 0.115, 0.2) @ RY(-0.8) @ RZ(a)) for a in (0.4, 0.4 + PI / 2)])
put('head', 'brass', [cyl(0.034, 0.045, 0.05, 16, 0.004, T(0, 0.615, 0)), torus(0.03, 0.008, 20, 6, M=T(0, 0.655, 0) @ RX(PI / 2)), cyl(0.034, 0.05, 0.07, 6, 0.004, T(0.12, 0.17, -0.29) @ RX(-1.2)), cyl(0.034, 0.05, 0.07, 6, 0.004, T(-0.12, 0.17, -0.29) @ RX(-1.2))])
def ribbed(P, r, n, seg=11): return tube(P, lambda t: r * (1 + 0.1 * cos(t * n * PI)), seg, 5)
put('head', 'rubber', [ribbed([(s * 0.12, 0.18, -0.31), (s * 0.115, 0.15, -0.37), (s * 0.09, 0.04, -0.37), (s * 0.05, -0.02, -0.24), (s * 0.02, 0.0, -0.05)], 0.031, 21) for s in (1, -1)])
# --- two tanks on a leather harness, a valve with a wheel, a pressure gauge on his chest, a lamp, the lead belt, a knife
for s in (1, -1):
    X = T(s * 0.105, 0.29, -0.31); put('body', 'tank', lathe([(0, -0.24), (0.05, -0.238), (0.084, -0.215), (0.09, -0.19), (0.09, 0.14), (0.082, 0.185), (0.055, 0.215), (0.028, 0.228), (0.028, 0.25), (0, 0.252)], 26, sub=1, M=X)); put('body', 'brass', [torus(0.091, 0.008, 28, 5, M=X @ T(0, y, 0)) for y in (-0.14, 0.1)] + [cyl(0.018, 0.022, 0.05, 12, 0.003, X @ T(0, 0.262, 0)), ball(0.02, 10, 8, M=X @ T(0, 0.292, 0))])
    put('body', 'leather', strap(C, SX, SZ, [(0.12, s * 2.6), (0.1, s * 2.1), (0.14, s * 1.5), (0.28, s * 0.92), (0.4, s * 0.72)], 0.045, 0.01, 0.016, 5)); put('body', 'brass', buckle(0.058, 0.038, facing(*on(C, SX, SZ, 0.25, s * 1.0, 0.026), s * 0.35)))
put('body', 'brass', [cyl(0.012, 0.012, 0.21, 10, 0.002, T(0, 0.582, -0.31) @ RZ(PI / 2)), torus(0.028, 0.007, 18, 6, M=T(0, 0.585, -0.345) @ RX(PI / 2)), cyl(0.009, 0.009, 0.06, 8, 0.001, T(0, 0.585, -0.325) @ RX(PI / 2)), box(0.052, 0.007, 0.007, 0.002, 1, T(0, 0.585, -0.347))]); put('body', 'leather', soft(box(0.2, 0.26, 0.12, 0.02, 1, T(0, 0.29, -0.23))))
G = facing(*on(C, SX, SZ, 0.27, 0.0, 0.012)); put('body', 'brass', lathe([(0, -0.03), (0.05, -0.03), (0.053, 0.008), (0.047, 0.014), (0.043, 0.006), (0, 0.006)], 26, sub=1, M=G @ RX(PI / 2))); put('body', 'cream', disc(0.0445, 24, G @ T(0, 0, 0.0072))); put('body', 'seam', [box(0.003, 0.009, 0.002, 0, 1, G @ RZ(a) @ T(0, 0.035, 0.0078)) for a in [(i / 8 - 0.5) * 4.4 for i in range(9)]] + [box(0.005, 0.036, 0.003, 0.001, 1, G @ RZ(-0.7) @ T(0, 0.012, 0.0085)), cyl(0.006, 0.006, 0.006, 8, 0.001, G @ T(0, 0, 0.0085) @ RX(PI / 2))])
put('body', 'leather', belt(PELVIS, 1.14, 0.98, 0.03, 0.055, 0.012, 0.006, 40)); put('body', 'lead', [soft(box(0.075, 0.085, 0.05, 0.014, 1, facing(*on(PELVIS, 1.14, 0.98, 0.03, a, 0.02)))) for a in (0.75, 1.35, 1.95, -0.75, -1.35, -1.95)]); put('body', 'brass', buckle(0.07, 0.07, facing(*on(PELVIS, 1.14, 0.98, 0.03, 0, 0.02)), 0.012, 0.014))
# --- arms and legs: canvas sleeves with folds, rubber cuffs, brass clamps, orange gloves
both('Arm', 'suit', [cap(0.1, 0.68, 24), sleeve(0.09, 0.084, -0.01, -0.35, 0.008, 31, ((-0.32, 0.018, 0.013), (-0.26, 0.018, 0.008), (-0.12, 0.02, 0.006)), rows=11)]); both('Elbow', 'suit', [cap(0.08), sleeve(0.084, 0.078, 0.0, -0.255, 0.007, 32, ((-0.035, 0.016, 0.012), (-0.09, 0.015, 0.008), (-0.225, 0.02, 0.012)), rows=12)])
both('Elbow', 'orange', lathe([(0.03, -0.24), (0.074, -0.242), (0.08, -0.25), (0.066, -0.275), (0.058, -0.3), (0.05, -0.312), (0.02, -0.312)], 24, sub=1)); both('Elbow', 'brass', torus(0.078, 0.009, 26, 6, M=T(0, -0.248, 0)))
both('Hand', 'orange', [ball(0.042, 16, 10), cyl(0.036, 0.046, 0.05, 16, M=T(0, 0.0, 0))])
both('Leg', 'suit', [cap(0.108, 0.68, 24), sleeve(0.116, 0.104, -0.01, -0.43, 0.01, 33, ((-0.39, 0.02, 0.013), (-0.32, 0.02, 0.009)), seg=22, rows=11)]); both('Knee', 'suit', [cap(0.094), sleeve(0.1, 0.096, 0.0, -0.3, 0.009, 34, ((-0.04, 0.018, 0.012), (-0.265, 0.02, 0.016), (-0.21, 0.02, 0.01)), seg=22, rows=11)])
both('Knee', 'leather', soft(box(0.13, 0.14, 0.05, 0.02, 1, T(0, -0.01, 0.092)))); both('Knee', 'brass', [ball(0.009, 8, 5, 1, 1, 0.6, T(x, y, 0.114)) for x, y in ((0.035, 0.03), (-0.035, 0.03), (0.035, -0.05), (-0.035, -0.05))])
both('Leg', 'leather', [box(0.02, 0.17, 0.05, 0.008, 2, T(0.118, -0.17, 0.0)), lathe([(0.09, -0.135), (0.121, -0.135), (0.121, -0.11), (0.09, -0.11)], 24, sub=1)]); both('Leg', 'brass', [box(0.03, 0.012, 0.06, 0.004, 1, T(0.12, -0.075, 0))]); both('Leg', 'orange', cyl(0.014, 0.012, 0.08, 10, 0.004, T(0.12, -0.04, 0)))
# --- lead boots: leather, a thick lead sole, a brass toe, straps
both('Knee', 'leather', lathe([(0.04, -0.28), (0.1, -0.28), (0.102, -0.292), (0.09, -0.41), (0.03, -0.42)], 26, sub=1)); both('Knee', 'brass', [torus(0.099, 0.007, 26, 5, M=T(0, -0.29, 0)), box(0.04, 0.03, 0.014, 0.004, 1, T(0.0, -0.35, 0.097))]); both('Knee', 'cover', lathe([(0.06, -0.366), (0.1, -0.364), (0.101, -0.35), (0.1, -0.336), (0.06, -0.334)], 26, sub=1))
boots(0.112, 0.125, 0.19, 0.05, 0.17, 0.085, 'leather', sole='lead', trim=None); both('Foot', 'joint', ball(0.062, 18, 10)); W = lambda t: 0.112 * max(0, 1 - abs(2 * t - 1) ** 5) ** (1 / 2.6) * (0.74 + 0.26 * smooth(0.36, 0.7, t))
both('Foot', 'brass', [weld(grid(16, 7, lambda u, v: (math.copysign(abs(cos(PI * u)) ** 0.62, cos(PI * u)) * (W(0.72 + 0.28 * v) + 0.007), 0.026 + abs(sin(PI * u)) ** 0.7 * (0.074 * max(0, 1 - (0.44 + 0.56 * v) ** 9) ** (1 / 3) + 0.006), -0.14 + 0.38 * (0.72 + 0.28 * v) + 0.006), False, T(0.004, -ANKLE, 0)))] + [cyl(0.011, 0.011, 0.02, 8, 0.002, T(0.004 + x, -ANKLE + 0.09, 0.13)) for x in ()])
both('Foot', 'cover', tube([(0.1, 0.03, 0.03), (0.09, 0.085, 0.045), (0.0, 0.13, 0.055), (-0.085, 0.085, 0.045), (-0.092, 0.03, 0.03)], 0.013, 6, 4, 1.4, M=T(0.004, -ANKLE, 0)))
for i in range(3): node('bub%d' % i, 'head', (-0.24, 0.13, 0.24)); put('bub%d' % i, 'bubble', ball((0.017, 0.012, 0.0145)[i], 16, 10))
dress(keep=('suit',), sz=0.86)
save('lake_emerald', real=('suit', 'copper'), clear=('bubble',))
