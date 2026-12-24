# Dragon: a scaled green dragon: long jaws with teeth, gold horns, belly plates, wings of skin on long fingers, a spiked tail.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
X90 = RX(PI / 2); H = ballhead(0.42, 0.06, 0.9); HX, HZ = 1.08, 1.05
B = [(0, 0), (0.18, 0.02), (0.24, 0.1), (0.27, 0.22), (0.27, 0.36), (0.25, 0.47), (0.2, 0.55), (0.12, 0.61), (0, 0.63)]; BX, BZ = 1.05, 0.9
def scale(k, M): return [xf(weld(grid(4, 3, lambda u, v: ((u * 2 - 1) * 0.5 * k * max(0.0, 1 - v ** 2.4) ** 0.5, k * (0.75 * v - 0.1), 0.16 * k * (1 - (u * 2 - 1) ** 2) * (0.35 + 0.65 * v) - 0.055 * k))), M)]      # one scale, its point up +y
def spike(r, h, M, bend=0.25): return tube([M @ Vector(p) for p in ((0, -0.02, 0), (0, h * 0.5, 0), (0, h, -h * bend))], lambda t: r * (1 - t) ** 0.8 + 0.001, 7, 2, 0.62)
# --- body: chest, belly and shoulders in one skin; gold plates down his front, scales down his back
trunk = sculpt([lathe(B, 32, BX, BZ), ball(0.11, 20, 12, 1.5, 0.95, 1.05, M=T(0.215, 0.57, 0)), ball(0.11, 20, 12, 1.5, 0.95, 1.05, M=T(-0.215, 0.57, 0)), lathe([(0, 0.48), (0.17, 0.53), (0.13, 0.62), (0.125, 0.74), (0, 0.76)], 24, 1, 1.05), lathe([(0, -0.15), (0.1, -0.145), (0.18, -0.09), (0.21, -0.02), (0.2, 0.08), (0, 0.12)], 28, 1.05, 0.9), ball(0.13, 18, 12, 1, 1, 1.2, T(0, 0.0, -0.12))], 0.013, 1150); put('body', 'shell', trunk); K = cling(trunk)
for k in range(9):
    y = -0.06 + k * 0.068; w = 0.62 * (1 - 0.35 * abs(k - 4) / 4.5); put('body', 'cream', thick(weld(grid(9, 2, lambda u, v: K(y + 0.082 * v - 0.012 * (1 - (u * 2 - 1) ** 2) * (1 - v), (u * 2 - 1) * w, 0.019 * (1 - v) + 0.003)[0])), 0.012, 0))
for k in range(7):
    y = 0.04 + k * 0.078
    for i in range(9):
        a = PI + (i - 4 + 0.5 * (k & 1)) * 0.3
        if abs(a - PI) > 1.45 or (0.3 < y < 0.5 and 0.25 < abs(a - PI) < 0.75) : continue
        p, n = K(y, a); put('body', 'scale', scale(0.105, facing(p, n) @ RZ(PI) @ RX(0.14)))
put('body', 'cream', [spike(0.036, 0.15 - abs(i - 2) * 0.012, T(0, 0, 0) @ facing(K(0.12 + i * 0.105, PI)[0] + Vector((0, 0, 0.01)), (0, 0.25, -1)) @ X90, 0.3) for i in range(5)])
C = facing(*K(0.455, 0, 0.012)); put('body', 'cream', [torus(0.062, 0.014, 26, 7, M=C @ X90)] + [spike(0.016, 0.06, C @ RZ(i * PI / 4) @ T(0, 0.062, 0), 0) for i in range(8)]); node('heart', 'body', tuple(C @ Vector((0, 0, 0)))); put('heart', 'fire', ball(0.056, 18, 10, 1, 1, 0.55, C.to_3x3().to_4x4()))
# --- head: long upper jaw, brows, cheeks; a lower jaw that opens; teeth, nostrils, horns (one part: it is not there under his welding hood), frill
node('horns', 'head', (0, 0.6, -0.02))
skull = sculpt([lathe(H, 34, HX, HZ, 1), tube([(0, 0.27, 0.2), (0, 0.27, 0.42), (0, 0.235, 0.62)], lambda t: 0.185 - 0.075 * t, 18, 5, 0.78), ball(0.075, 16, 10, 1.5, 0.75, 0.9, T(0, 0.275, 0.6)), *[tube([(s * 0.07, 0.505, 0.4), (s * 0.19, 0.56, 0.34), (s * 0.33, 0.52, 0.2)], lambda t: 0.028 + 0.02 * sin(t * PI), 8) for s in (1, -1)], *[ball(0.1, 14, 9, 0.7, 0.8, 1.3, T(s * 0.33, 0.2, 0.16)) for s in (1, -1)]], 0.0165, 1350, 3); put('head', 'shell', skull); S = cling(skull)
node('jaw', 'head', (0, 0.12, 0.16)); jaw = sculpt([tube([(0, 0.0, -0.02), (0, -0.015, 0.24), (0, 0.0, 0.415)], lambda t: 0.15 - 0.075 * t, 16, 5, 0.42)], 0.014, 420, 3); put('jaw', 'shell', jaw); put('jaw', 'mouth', tube([(0, 0.038, 0.06), (0, 0.045, 0.22), (0, 0.045, 0.37)], lambda t: 0.105 - 0.05 * t, 12, 4, 0.3)); put('head', 'mouth', tube([(0, 0.165, 0.2), (0, 0.165, 0.4), (0, 0.17, 0.57)], lambda t: 0.13 - 0.055 * t, 12, 4, 0.25))
for s in (1, -1):
    put('head', 'ivory', [spike(r, h, T(s * x * 0.94, 0.2, z - 0.02) @ RZ(PI + s * 0.1), 0.1) for x, z, r, h in ((0.055, 0.645, 0.017, 0.075), (0.09, 0.6, 0.012, 0.05), (0.105, 0.54, 0.012, 0.05), (0.12, 0.48, 0.013, 0.055), (0.13, 0.42, 0.012, 0.045))]); put('jaw', 'ivory', [spike(r, h, T(s * x, 0.02, z) @ RZ(-s * 0.1), 0.1) for x, z, r, h in ((0.05, 0.4, 0.014, 0.06), (0.075, 0.35, 0.011, 0.045), (0.095, 0.29, 0.011, 0.045))])
    put('head', 'glass', ball(0.02, 12, 8, 1.2, 0.7, 0.8, T(s * 0.05, 0.31, 0.655))); put('head', 'glass', ball(0.086, 18, 10, 1.05, 0.85, 0.4, facing(*S(0.42, s * 0.42, -0.012))))
    horn = [(s * 0.2, 0.62, -0.02), (s * 0.29, 0.76, -0.1), (s * 0.34, 0.88, -0.27), (s * 0.31, 0.98, -0.46), (s * 0.25, 1.09, -0.56)]; put('horns', 'cream', tube([(x, y - 0.6, z + 0.02) for x, y, z in horn], lambda t: (0.066 * (1 - t) + 0.005) * (1 + 0.09 * abs(sin(t * 24))), 10, 8)); put('head', 'cream', spike(0.036, 0.24, T(s * 0.3, 0.42, -0.08) @ RZ(-s * 1.15) @ RX(-0.7), 0.3)); put('head', 'cream', spike(0.028, 0.14, T(s * 0.37, 0.27, -0.03) @ RZ(-s * 1.45) @ RX(-0.6), 0.3))
    n = 'frill' + 'LR'[s > 0]; node(n, 'head', (s * 0.36, 0.33, -0.12)); F = [Vector((s * 0.2, 0.17, -0.13)), Vector((s * 0.23, 0.02, -0.16)), Vector((s * 0.17, -0.13, -0.13))]; R0 = Vector((-s * 0.03, 0, 0.03))
    for a, b in zip(F, F[1:]): put(n, 'web', web(R0, a, R0, b, 4, 5, 0.22, -0.015), 'keep')
    put(n, 'cream', [tube([R0, R0.lerp(f, 0.5) + Vector((0, 0.01, 0)), f], lambda t: 0.013 * (1 - t) + 0.003, 6, 3) for f in F])
    node('pupil' + 'LR'[s > 0], 'head', (0, 0, 0)); put('pupil' + 'LR'[s > 0], 'glass', ball(0.05, 10, 8, 0.2, 1.0, 0.06))
for k in range(5):
    for i in range(7):
        a = PI + (i - 3 + 0.5 * (k & 1)) * 0.36
        if abs(a - PI) < 1.3: p, n = S(0.2 + k * 0.105, a); put('head', 'scale', scale(0.12, facing(p, n) @ RZ(PI) @ RX(0.14)))
crest = [spike(0.04, 0.17 - 0.012 * i, facing(S(y, PI, -0.01)[0] if y < 0.6 else Vector((0, y, z)), (0, 0.7 if y > 0.6 else 0.2, -1)) @ X90, 0.3) for i, (y, z) in enumerate(((0.685, -0.02), (0.655, -0.17), (0.53, 0), (0.38, 0), (0.22, 0)))]
put('horns', 'cream', [xf(c, T(0, -0.6, 0.02)) for c in crest[:2]]); put('head', 'cream', crest[2:] + [spike(0.024, 0.07, T(0, 0.365, 0.52) @ RX(-0.5), 0.3), spike(0.02, 0.055, T(0, 0.345, 0.6) @ RX(-0.5), 0.3)])
node('breath', 'head', (0, 0.2, 0.66)); put('breath', 'flame', [flame(0.42, 0.1, 0.03, 0, 0.9, 9, X90), flame(0.27, 0.06, -0.03, 0, 0.8, 7, RY(0.45) @ X90), flame(0.27, 0.06, 0.03, 0, 0.8, 7, RY(-0.45) @ X90)], 'keep')
# --- arms and legs: muscle under scales, gold spikes, long claws
both('Arm', 'shell', sculpt([ball(0.096, 20, 12), capsule(0.08, 0.066, UPPER - 0.005, -0.005, 0.012, 18), ball(0.07, 14, 9, 1, 1.4, 1, T(0.0, -0.17, 0.018))], 0.012, 420, 3)); both('Arm', 'scale', [x for k in range(3) for i in range(4) for x in scale(0.085, T(0, 0.03 - k * 0.065, 0) @ RY(PI / 2 + (i - 1.5 + 0.5 * (k & 1)) * 0.6) @ T(0, 0, 0.088 - 0.006 * k) @ RZ(PI) @ RX(0.16))]); both('Arm', 'cream', spike(0.034, 0.13, T(0.06, 0.055, 0) @ RZ(-0.75), 0.2))
both('Elbow', 'joint', ball(0.066, 18, 11)); both('Elbow', 'shell', sculpt([lathe([(0, -0.3), (0.046, -0.298), (0.062, -0.26), (0.082, -0.14), (0.078, -0.06), (0.05, -0.015), (0, 0)], 20)], 0.012, 360, 2)); both('Elbow', 'cream', [spike(0.028, 0.16, T(0.02, -0.03, -0.055) @ RX(-1.0), 0.2)] + [torus(0.058, 0.013, 22, 6, M=T(0, -0.268, 0))]); both('Elbow', 'scale', [x for k in range(3) for i in range(3) for x in scale(0.07, T(0, -0.06 - k * 0.055, 0) @ RY(PI / 2 + (i - 1 + 0.5 * (k & 1)) * 0.62) @ T(0, 0, 0.075 - 0.003 * k) @ RZ(PI) @ RX(0.12))]); both('Hand', 'joint', ball(0.038, 14, 9))
both('Leg', 'joint', ball(0.1, 20, 12)); both('Leg', 'shell', sculpt([capsule(0.112, 0.092, THIGH - 0.005, -0.005, 0.014, 20), ball(0.1, 14, 9, 1, 1.5, 1, T(0.01, -0.16, 0.02))], 0.013, 460, 3)); both('Leg', 'scale', [x for k in range(3) for i in range(4) for x in scale(0.1, T(0.01, -0.06 - k * 0.08, 0.01) @ RY(PI / 2 + (i - 1.5 + 0.5 * (k & 1)) * 0.55) @ T(0, 0, 0.104 - 0.004 * k) @ RZ(PI) @ RX(0.12))])
both('Knee', 'joint', ball(0.088, 18, 11)); both('Knee', 'shell', sculpt([lathe([(0, -0.45), (0.06, -0.44), (0.074, -0.34), (0.1, -0.18), (0.096, -0.08), (0.06, -0.01), (0, 0.0)], 22), ball(0.07, 14, 9, 0.8, 1.6, 1, T(0, -0.16, -0.045))], 0.013, 460, 3)); both('Knee', 'cream', [spike(0.034, 0.12, T(0, -0.03, 0.07) @ RX(0.75), 0.1)] + [thick(weld(grid(8, 3, lambda u, v: ((sin((u * 2 - 1) * 0.85) * (0.1 - 0.018 * k - 0.002), -0.09 - 0.085 * k - 0.095 * v, cos((u * 2 - 1) * 0.85) * (0.1 - 0.018 * k - 0.004 + 0.015 * v))))), 0.01, 0) for k in range(4)])
both('Foot', 'joint', ball(0.06, 16, 10)); foot = sculpt([ball(0.085, 16, 10, 1, 0.75, 1.1, T(0, -ANKLE + 0.06, 0)), *[tube([(x * 0.4, -ANKLE + 0.055, 0.02), (x * 0.85, -ANKLE + 0.06, 0.12), (x, -ANKLE + 0.034, 0.205)], lambda t: 0.052 - 0.014 * t, 10) for x in (-0.085, 0, 0.085)], tube([(0, 0.0, 0), (0, -ANKLE + 0.06, 0.01)], 0.062, 12), tube([(0, -ANKLE + 0.05, -0.03), (0, -ANKLE + 0.035, -0.11)], 0.036, 10)], 0.013, 620, 3)
for v in foot.data.vertices: v.co.y = max(v.co.y, -ANKLE + 0.0005)
both('Foot', 'shell', foot); both('Foot', 'cream', [tube([(x, -ANKLE + 0.04, 0.2), (x * 1.04, -ANKLE + 0.045, 0.25), (x * 1.06, -ANKLE + 0.006, 0.292)], lambda t: 0.024 * (1 - t) ** 0.8 + 0.001, 8) for x in (-0.085, 0, 0.085)] + [tube([(0, -ANKLE + 0.036, -0.085), (0, -ANKLE + 0.036, -0.14), (0, -ANKLE + 0.008, -0.175)], lambda t: 0.018 * (1 - t) + 0.001, 7)])
# --- wings: an arm that folds at the wrist, three fingers, skin between them
a = pair('wing', 'body', (0.1, 0.46, -0.16)); W = Vector((0.33, 0.33, -0.04)); b = pair('tip', 'wing', tuple(W)); f = [Vector(p) for p in ((0.5, 0.12, -0.05), (0.46, -0.25, -0.05), (0.2, -0.5, -0.03))]
arm = [(-0.03, -0.03, 0.04), (0.07, 0.13, 0), (0.2, 0.25, -0.02), tuple(W)]; put(a, 'shell', tube(arm, lambda t: 0.046 - 0.018 * t, 12)); put(b, 'shell', ball(0.033, 16, 10)); put(b, 'cream', [spike(0.024, 0.15, T(0, 0.01, 0) @ RZ(0.1), 0.35)])
finger = lambda q: tube([(0, 0, 0), q * 0.5 + Vector((0.03, 0.035, 0)), q], lambda t: 0.019 * (1 - t) + 0.004, 8, 4); put(b, 'shell', [finger(q) for q in f]); put(b, 'cream', [ball(0.012, 8, 6, M=T(*q)) for q in f])
for p, q in zip(f, f[1:]): put(b, 'web', web((0, 0, 0), p, (0, 0, 0), q, 7, 8, 0.2, -0.045), 'keep')
low = Vector((0.02, -0.3, -0.01)); put(a, 'web', grid(8, 8, lambda u, v: (lambda t, e: t.lerp(e, v * (1 - 0.16 * sin(PI * u) * v)) + Vector((0, 0, -0.05 * sin(PI * u) * v)))(along(arm, 0.08 + 0.92 * u), Vector((0.02, -0.05, 0)).lerp(low, 1).lerp(W + f[2], u))), 'keep'); put(a, 'shell', tube([W, W + f[2] * 0.5 + Vector((0.02, 0, 0)), W + f[2]], lambda t: 0.012 * (1 - t) + 0.003, 6, 3))
# --- tail: five joints, scaled and spiked, a gold blade at its end
par, at, L = 'body', (0, -0.02, -0.2), 0.165
for i in range(5):
    n = 'tail%d' % i; node(n, par, at); r0, r1 = 0.105 - 0.017 * i, 0.105 - 0.017 * (i + 1); put(n, 'shell', [ball(r0, 16, 10), tube([(0, 0, 0), (0, 0, -L * 0.5), (0, 0, -L)], lambda t: r0 + (r1 - r0) * t, 16, 3)]); put(n, 'cream', [spike(0.026 - 0.003 * i, 0.1 - 0.011 * i, T(0, r0 * 0.88, -L * q) @ RX(-0.35), 0.4) for q in (0.15, 0.65)] + [box(r0 * 1.0, 0.012, L * 0.4, 0.004, 1, T(0, -(r0 - 0.017 * q) * 0.95, -L * q)) for q in (0.25, 0.72)]); par, at = n, (0, 0, -L)
put('tail4', 'cream', [ball(0.026, 12, 8, M=T(0, 0, -L)), plate([(0.0, 0.05), (-0.09, -0.02), (-0.105, -0.075), (-0.04, -0.07), (0, -0.21), (0.04, -0.07), (0.105, -0.075), (0.09, -0.02)][::-1], 0.022, 0.008, 1, T(0, 0, -L - 0.02) @ X90)])
node('dress', 'body'); puts[:] = [('dress', *p[1:]) if p[0] == 'body' and p[1] in ('cream', 'scale') else p for p in puts]      # his belly plates and big scales: not there under a jacket (js/skins.js `under`)
save('ember', real=('shell',))
