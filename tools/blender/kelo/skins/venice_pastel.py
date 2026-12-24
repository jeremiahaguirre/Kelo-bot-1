# Roller Disco: a mirror ball in headphones on a walking boombox, satin flares, roller skates with glowing wheels.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from clothes import *
X90 = RX(PI / 2); R0 = 0.31; H = [(R0 * sin(PI * i / 14), R0 - R0 * cos(PI * i / 14)) for i in range(15)]
F = 0.135      # the front of the box
# --- the boombox he is: two big speakers, two tweeters, a tape deck, level lights, a tuner, knobs, corner guards, a handle
put('body', 'shell', box(0.5, 0.44, 0.27, 0.05, 4, T(0, 0.24, 0))); put('body', 'cream', [box(0.505, 0.022, 0.275, 0.006, 1, T(0, y, 0)) for y in (0.075, 0.405)]); put('body', 'chrome', [ball(0.052, 14, 9, M=T(sx * 0.215, 0.24 + sy * 0.185, sz * 0.1)) for sx in (1, -1) for sy in (1, -1) for sz in (1, -1)])
put('body', 'cover', lathe([(0, -0.14), (0.09, -0.135), (0.16, -0.1), (0.195, -0.03), (0.19, 0.03), (0, 0.06)], 32, 1.05, 0.8)); put('body', 'amber', [torus(0.196, 0.014, 36, 6, 1.05, 0.8, T(0, -0.005, 0))] + [plate([((0.03 if i % 2 == 0 else 0.013) * sin(-i * PI / 5), (0.03 if i % 2 == 0 else 0.013) * cos(i * PI / 5)) for i in range(10)], 0.02, 0.003, 1, facing((sin(a) * 0.211, -0.005, cos(a) * 0.162), (sin(a), 0, cos(a)))) for a in (-0.9, -0.45, 0, 0.45, 0.9)])
shoulders(0.082, 'shell', 'cream', x0=0.2, y0=0.4, r0=0.08); put('body', 'joint', lathe([(0, 0.42), (0.1, 0.45), (0.085, 0.5), (0.085, 0.72), (0, 0.74)], 22, sub=1)); put('body', 'cream', [torus(0.088, 0.012, 24, 6, M=T(0, y, 0)) for y in (0.53, 0.58, 0.63, 0.68)])
for s in (1, -1):
    x = s * 0.146; put('body', 'chrome', [torus(0.092, 0.013, 32, 6, M=T(x, 0.17, F) @ X90), torus(0.036, 0.008, 22, 5, M=T(x, 0.335, F) @ X90)]); put('body', 'rubber', lathe([(0.092, 0), (0.086, 0.004), (0.06, -0.012), (0, -0.012)], 30, sub=1, M=T(x, 0.17, F + 0.004) @ X90)); put('body', 'amber', ball(0.028, 14, 8, 1, 1, 0.5, T(x, 0.335, F)))
    put('body', 'chrome', [cyl(0.008, 0.008, 0.014, 8, 0.002, T(x + 0.092 * cos(a), 0.17 + 0.092 * sin(a), F + 0.008) @ X90) for a in [PI / 4 + i * PI / 2 for i in range(4)]])
    node('cone' + 'LR'[s > 0], 'dress', (x, 0.17, F)); put('cone' + 'LR'[s > 0], 'cover', lathe([(0, 0.02), (0.018, 0.018), (0.034, 0.004), (0.04, 0.0), (0.07, 0.014), (0.08, 0.014), (0.088, -0.004), (0, -0.02)][::-1], 30, sub=1, M=X90)); put('cone' + 'LR'[s > 0], 'cream', torus(0.036, 0.004, 22, 4, M=T(0, 0, 0.004) @ X90))
put('body', 'chrome', box(0.11, 0.085, 0.026, 0.01, 2, T(0, 0.145, F))); put('body', 'glass', [box(0.09, 0.058, 0.012, 0.006, 1, T(0, 0.147, F + 0.012)), box(0.18, 0.105, 0.016, 0.01, 2, T(0, 0.335, F))]); put('body', 'cream', [box(0.016, 0.016, 0.03, 0.003, 1, T(i * 0.021, 0.09, F)) for i in range(-2, 3)])
put('body', 'chrome', [cyl(0.016, 0.018, 0.03, 16, 0.003, T(0.085 * s, 0.258, F + 0.004) @ X90) for s in (1, -1)] + [box(0.1, 0.008, 0.012, 0.002, 1, T(0, 0.258, F))]); put('body', 'amber', box(0.006, 0.02, 0.016, 0.001, 1, T(0.02, 0.258, F + 0.002)))
for s in (1, -1): node('spool' + 'LR'[s > 0], 'dress', (s * 0.022, 0.147, F + 0.016)); put('spool' + 'LR'[s > 0], 'amber', [torus(0.011, 0.004, 12, 4, M=X90)] + [box(0.005, 0.024, 0.006, 0, 1, RZ(i * PI / 3)) for i in range(3)])
for i, c in enumerate(('bar0', 'bar1', 'bar2')):      # three lots of level lights, each lot in its own colour
    node(c, 'dress', (0, 0.292, F + 0.007)); put(c, c, [box(0.015, 0.082, 0.006, 0, 1, T((k - 3) * 0.0225, 0.041, 0)) for k in range(7) if k % 3 == i])
put('body', 'chrome', [tube([(s * 0.17, 0.44, -0.08), (s * 0.175, 0.54, -0.13), (s * 0.13, 0.575, -0.14), (0, 0.58, -0.145)], 0.016, 10) for s in (1, -1)]); put('body', 'rubber', tube([(-0.09, 0.577, -0.143), (0, 0.58, -0.145), (0.09, 0.577, -0.143)], 0.023, 12))
put('body', 'cover', [box(0.36, 0.3, 0.03, 0.012, 2, T(0, 0.24, -0.135))]); put('body', 'seam', [box(0.24, 0.01, 0.01, 0.002, 1, T(0, 0.2 + k * 0.028, -0.15)) for k in range(6)]); put('body', 'chrome', [tube([(0.2, 0.4, -0.12), (0.29, 0.86, -0.2)], 0.007, 6, 1), ball(0.016, 10, 6, M=T(0.29, 0.86, -0.2))])
# --- the mirror ball, its mirrors each a little askew; it turns round his head
put('head', 'joint', cyl(0.07, 0.07, 0.1, 18, M=T(0, 0.0, 0))); node('ball', 'head', (0, R0, 0)); put('ball', 'joint', ball(0.302, 28, 18)); rows = 15
import random; random.seed(4)
for j in range(rows):
    b0 = -PI / 2 + PI * j / rows; b1 = b0 + PI / rows * 0.92; m = (b0 + b1) / 2; n = max(4, round(cos(m) * 33))
    for i in range(n):
        a = (i + 0.5) / n * 2 * PI; d = Vector((sin(a) * cos(m), sin(m), cos(a) * cos(m))); w = 2 * PI * cos(m) * 0.315 / n * 0.92; h = PI / rows * 0.315 * 0.92
        q = mesh([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0), (0, 0, -0.03)], [(0, 1, 2, 3), (1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)], None, facing(d * 0.3165, d) @ RX(random.uniform(-0.09, 0.09)) @ RY(random.uniform(-0.09, 0.09))); put('ball', 'mirror' + str((i * 7 + j * 3) % 3), q)
put('ball', 'chrome', [cyl(0.05, 0.06, 0.03, 18, 0.004, T(0, 0.31, 0)), torus(0.024, 0.007, 16, 5, M=T(0, 0.337, 0) @ X90)])
# his face plate on two arms from the headphones, eyes behind it; big headphones
put('head', 'cream', patch(H, 1, 1, 0.31, 0.155, 1.2, 0.03, 0.024, 0.15, 24, 14)); put('head', 'glass', patch(H, 1, 1, 0.31, 0.128, 1.06, 0.02, 0.029, 0.15, 24, 14))
for s in (1, -1):
    E = T(s * 0.33, R0, 0) @ RZ(-s * PI / 2); put('head', 'shell', lathe([(0, -0.04), (0.12, -0.04), (0.132, -0.02), (0.128, 0.03), (0.108, 0.052), (0, 0.052)], 30, sub=1, M=E)); put('head', 'cover', torus(0.112, 0.026, 28, 7, M=E @ T(0, -0.035, 0))); put('head', 'cream', torus(0.084, 0.012, 28, 6, M=E @ T(0, 0.052, 0))); put('head', 'glow', torus(0.055, 0.008, 24, 5, M=E @ T(0, 0.053, 0))); put('head', 'chrome', ball(0.026, 14, 8, 1, 0.6, 1, E @ T(0, 0.05, 0)))
put('head', 'shell', tube([(0.368 * cos(a), R0 + 0.375 * sin(a), 0) for a in [i / 20 * PI for i in range(21)]], 0.028, 10, 1)); put('head', 'cream', tube([(0.353 * cos(a), R0 + 0.36 * sin(a), 0) for a in [PI * (0.28 + 0.44 * i / 10) for i in range(11)]], 0.03, 8, 1))
# --- arms: sweat bands and bangles; satin flares over the skates
arms(0.082, (0.062, 0.056), 0.054, (0.058, 0.05), ('shell', 'shell', 'cream'), None); both('Arm', 'cover', [torus(0.07, 0.013, 26, 6, M=T(0, y, 0)) for y in (-0.05, -0.075)]); both('Elbow', 'amber', torus(0.054, 0.012, 24, 6, M=T(0, -0.262, 0))); both('Elbow', 'shell', torus(0.056, 0.01, 24, 6, M=T(0, -0.238, 0)))
legs(0.09, (0.092, 0.072), 0.07, (0.068, 0.07), ('cover', 'cover'), None); both('Leg', 'amber', [ball(0.012, 6, 4, 1, 1, 0.6, facing((cos(0.0) * r, y, 0), (1, 0, 0))) for y, r in ((-0.08, 0.092), (-0.16, 0.092), (-0.24, 0.086), (-0.32, 0.08))])
def flare(u, v): a = u * 2 * PI; r = 0.074 + 0.066 * v * v + 0.007 * sin(a * 6) * v; return (sin(a) * r, -0.05 - 0.335 * v, cos(a) * r * 1.05)
both('Knee', 'satin', grid(36, 8, flare, True)); both('Knee', 'amber', [torus(0.14, 0.008, 34, 5, 1, 1.05, T(0, -0.386, 0))] + [facet(ball(0.017, 4, 2, M=T(0.08 + (y - 0.05) ** 2 * 0.6, -y, 0))) for y in (0.11, 0.19, 0.27, 0.34)])
# --- skates
L = 0.052; both('Foot', 'joint', ball(0.055, 16, 10))
w, h, l, toe = 0.082, 0.1, 0.16, 0.04; s0 = L
W = lambda t: w * max(0, 1 - abs(2 * t - 1) ** 5) ** (1 / 2.6) * (0.86 + 0.14 * smooth(0.36, 0.7, t)); Hh = lambda t: h * (1 - 0.42 * smooth(0.4, 0.74, t)) * max(0, 1 - abs(2 * t - 1) ** 9) ** (1 / 3); pw = lambda c, e: math.copysign(abs(c) ** e, c); z = lambda t: toe - l + 2 * l * t
both('Foot', 'cream', [weld(grid(18, 16, lambda u, v: (pw(cos(PI * u), 0.62) * W(v), s0 + pw(sin(PI * u), 0.7) * Hh(v), z(v)), False, T(0, -ANKLE, 0))), lathe([(0.07, 0.09), (0.075, 0.15), (0.084, 0.17), (0.03, 0.165)], 22, sub=1, M=T(0, -ANKLE, 0))])
both('Foot', 'shell', [weld(plate([(math.copysign(1, 0.5 - i / 30) * (W(t) + 0.006), z(t)) for i in range(30) for t in ((1 - cos(2 * PI * i / 30)) / 2,)], 0.016, 0.004, 1, T(0, s0 - ANKLE, 0) @ X90 @ S(1, 1, -1)))]); both('Foot', 'cover', [tube([(-0.03, 0.145 - i * 0.022, 0.035 + i * 0.024), (0, 0.152 - i * 0.022, 0.05 + i * 0.024), (0.03, 0.145 - i * 0.022, 0.035 + i * 0.024)], 0.007, 5, 3, M=T(0, -ANKLE, 0)) for i in range(3)] + [cyl(0.026, 0.02, 0.045, 14, 0.004, T(0, 0.034 - ANKLE, 0.185) @ RX(0.7))])
for k, zz in ((0, -0.075), (1, 0.125)):
    both('Foot', 'chrome', [cyl(0.009, 0.009, 0.15, 8, 0, T(0, 0.031 - ANKLE, zz) @ RZ(PI / 2)), box(0.05, 0.035, 0.045, 0.006, 1, T(0, 0.045 - ANKLE, zz))]); n = pair('wheels%d' % k, 'Foot', (0, 0.031 - ANKLE, zz))
    put(n, 'wheel%d' % k, [lathe([(0.008, -0.019), (0.025, -0.019), (0.031, -0.01), (0.031, 0.01), (0.025, 0.019), (0.008, 0.019)], 18, sub=1, M=T(s * 0.062, 0, 0) @ RZ(PI / 2)) for s in (1, -1)])
dress(lift=9, also=lambda slot, c: c.z > 0.115 and -0.03 < c.y < 0.45 and slot != 'shell' or slot in ('chrome', 'cream') and abs(c.x) > 0.19); save('venice_pastel')
