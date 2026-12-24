# Northern Lights: a slender figure of night-blue metal with one eye, antlers and a crown of ice, and the lights themselves for a cloak.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
H = [(0, 0.02), (0.05, 0.03), (0.15, 0.16), (0.27, 0.34), (0.33, 0.45), (0.31, 0.51), (0.2, 0.57), (0, 0.6)]; HX, HZ = 1.0, 0.72
B = [(0, -0.02), (0.085, 0), (0.1, 0.1), (0.11, 0.24), (0.15, 0.38), (0.215, 0.5), (0.23, 0.56), (0.15, 0.62), (0, 0.64)]; BX, BZ = 1.05, 0.76
# --- body: a wasp waist, a breastplate of three swept plates, a star of ice, light in the seams
put('body', 'shell', lathe(B, 40, BX, BZ)); put('body', 'shell', lathe([(0, -0.14), (0.06, -0.13), (0.125, -0.06), (0.135, 0.0), (0.1, 0.07), (0.085, 0.1), (0, 0.11)], 30, 1.12, 0.86)); put('body', 'amber', [torus(0.1, 0.009, 34, 6, BX, BZ, T(0, 0.075, 0)), torus(0.137, 0.007, 34, 6, 1.12, 0.86, T(0, -0.01, 0))])
node('plates', 'body')
def swept(y0, y1, w, lift): return weld(grid(20, 6, lambda u, v: on(B, BX, BZ, y0 + (y1 - y0) * v + 0.09 * abs(u * 2 - 1) ** 1.5, (u * 2 - 1) * w * (0.55 + 0.45 * v), lift + 0.012 * sin(PI * v) * (1 - abs(u * 2 - 1) ** 4))[0]))
for y0, y1, w, l in ((0.16, 0.29, 0.95, 0.004), (0.27, 0.39, 1.1, 0.008), (0.37, 0.49, 1.25, 0.012)): put('plates', 'cover', thick(swept(y0, y1, w, l), 0.012, 0)); put('plates', 'amber', tube([on(B, BX, BZ, y0 + 0.09 * abs(q) ** 1.5, q * w * 0.55, l + 0.001)[0] for q in [i / 8 - 1 for i in range(17)]], 0.0045, 5, 1))
C = facing(*on(B, BX, BZ, 0.5, 0, 0.012)); put('plates', 'crystal', [crystal(0.034 if i % 2 else 0.042, 0.07 if i % 2 else 0.14, C @ RZ(-i * PI / 4) @ S(1, 1, 0.6), 4) for i in range(8)]); put('plates', 'glow', ball(0.026, 12, 8, 1, 1, 0.6, C @ T(0, 0, 0.022)))
put('body', 'rubber', lathe([(0, 0.57), (0.07, 0.6), (0.05, 0.64), (0.046, 0.76), (0, 0.78)], 20)); put('body', 'amber', [torus(0.05, 0.008, 22, 6, M=T(0, y, 0)) for y in (0.66, 0.69, 0.72)])
shoulders(0.07, 'shell', 'amber', x0=0.17, y0=0.56, r0=0.08)
# swept shoulder blades of ice, and a skirt of long shards
for s in (1, -1): put('body', 'crystal', [crystal(0.04 - j * 0.006, 0.3 - j * 0.06, T(s * (0.31 + j * 0.016), 0.645 - j * 0.025, -0.01 - j * 0.01) @ RZ(-s * (0.62 + j * 0.42)) @ RX(-0.2) @ S(1, 1, 0.55)) for j in range(3)])
put('body', 'crystal', [crystal(0.03, 0.2 + 0.09 * (0.5 - 0.5 * cos(a)), T(sin(a) * 0.145, 0.0, cos(a) * 0.112) @ RY(a) @ RX(PI - 0.22) @ S(1, 1, 0.5)) for a in [(i + 0.5) / 10 * 2 * PI for i in range(10)]])
# --- head: a kite-shaped mask, one long eye, a brow of light, crown and antlers
put('head', 'shell', lathe(H, 40, HX, HZ)); put('head', 'cream', patch(H, HX, HZ, 0.4, 0.1, 0.98, 0.012, 0.007, 0.1, 24, 10)); put('head', 'glass', patch(H, HX, HZ, 0.4, 0.083, 0.87, 0.012, 0.0095, 0.1, 24, 10))
put('head', 'amber', [tube([on(H, HX, HZ, y, s * p, 0.003)[0] for y, p in ((0.29, 0.75), (0.22, 0.5), (0.15, 0.22), (0.1, 0.0))], 0.005, 5, 4) for s in (1, -1)])
node('crown', 'head', (0, 0.5, 0)); put('crown', 'crystal', [crystal(0.046 - abs(i) * 0.004, 0.36 - abs(i) * 0.06, T(i * 0.062, 0.055 - i * i * 0.0085, 0.0) @ RZ(-i * 0.17) @ RX(-0.1)) for i in range(-3, 4)] + [crystal(0.035, 0.2 + 0.03 * (i % 2), T(i * 0.07, 0.02 - i * i * 0.008, -0.09) @ RZ(-i * 0.16) @ RX(-0.6)) for i in (-2, -1, 0, 1, 2)])
node('antlers', 'head', (0, 0.5, -0.02))
for s in (1, -1):
    P = [(s * 0.24, -0.03, 0), (s * 0.38, 0.05, -0.04), (s * 0.47, 0.2, -0.05), (s * 0.46, 0.38, -0.02), (s * 0.4, 0.52, 0.02)]; put('antlers', 'frost', tube(P, lambda t: 0.026 * (1 - t) + 0.005, 9, 5))
    for t, L, a in ((0.28, 0.17, -0.15), (0.5, 0.2, -0.1), (0.72, 0.17, 0.0)):
        p = along(P, t, 5); put('antlers', 'frost', tube([p, p + Vector((s * 0.06, L * 0.45, 0.05)), p + Vector((s * (0.1 + a * 0.2), L, 0.075))], lambda q: 0.015 * (1 - q) + 0.003, 7, 4)); put('antlers', 'glow', ball(0.011, 8, 6, M=T(*(p + Vector((s * (0.1 + a * 0.2), L, 0.075))))))
    put('antlers', 'glow', ball(0.014, 8, 6, M=T(*P[-1]))); put('antlers', 'amber', torus(0.03, 0.008, 16, 5, M=T(s * 0.262, -0.015, -0.005) @ RZ(-s * 1.05)))
# --- slim limbs with a line of light down each
both('Arm', 'shell', [ball(0.07, 20, 12), capsule(0.045, 0.038, UPPER - 0.01, -0.01, 0.004, 18)]); both('Arm', 'glow', box(0.012, 0.24, 0.014, 0.004, 1, T(0, -0.2, 0.042)))
both('Elbow', 'joint', ball(0.044, 16, 10)); both('Elbow', 'shell', lathe([(0, -0.29), (0.034, -0.288), (0.038, -0.26), (0.058, -0.1), (0.056, -0.05), (0.04, -0.02), (0, -0.01)], 22, 1, 1)); both('Elbow', 'glow', box(0.012, 0.18, 0.014, 0.004, 1, T(0, -0.16, 0.05) @ RX(0.09))); both('Elbow', 'crystal', [crystal(0.024, 0.2, T(0.04, -0.045, -0.01) @ RZ(-0.5) @ RX(-0.3) @ S(0.6, 1, 1)), crystal(0.018, 0.13, T(0.045, -0.05, 0.01) @ RZ(-0.8) @ S(0.6, 1, 1))])
both('Elbow', 'amber', torus(0.039, 0.008, 18, 6, M=T(0, -0.265, 0))); both('Hand', 'joint', [ball(0.034, 14, 9), cyl(0.026, 0.03, 0.05, 14, M=T(0, 0, 0))])
both('Leg', 'joint', ball(0.072, 18, 11)); both('Leg', 'shell', capsule(0.066, 0.052, THIGH - 0.01, -0.01, 0.006, 20)); both('Leg', 'glow', box(0.012, 0.28, 0.014, 0.004, 1, T(0, -0.2, 0.061) @ RX(0.03)))
both('Knee', 'joint', ball(0.053, 16, 10)); both('Knee', 'shell', lathe([(0, -0.43), (0.05, -0.425), (0.066, -0.38), (0.058, -0.22), (0.052, -0.08), (0.04, -0.03), (0, -0.02)], 22, 1, 1.05)); both('Knee', 'glow', box(0.012, 0.26, 0.014, 0.004, 1, T(0, -0.2, 0.06))); both('Knee', 'crystal', [crystal(0.03, 0.17, T(0, -0.05, 0.05) @ RX(0.18) @ S(1, 1, 0.5)), crystal(0.022, 0.15, T(0.045, -0.36, -0.02) @ RZ(-0.3) @ RX(-0.3))])
boots(0.078, 0.09, 0.17, 0.05, 0.14, 0.07, 'shell', 'cover', 'amber'); both('Foot', 'joint', ball(0.05, 14, 9))
# --- the lights: three curtains; the game makes them wave
for i, (rad, half, h, y, t) in enumerate(((0.44, 1.3, 1.95, -0.86, 0.8), (0.62, 1.05, 1.8, -0.62, 0.8), (0.4, 1.5, 0.95, 0.5, 1))):
    cloth('veil%d' % i, 'veil', 36, 5, lambda u, v: (sin(PI + (u * 2 - 1) * half) * rad * (1 + 0.25 * (1 - v)), y + h * v * t, cos(PI + (u * 2 - 1) * half) * rad * 0.8 - 0.14), free=True)
save('aurora_borealis')
