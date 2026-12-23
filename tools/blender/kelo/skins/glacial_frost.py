# Ice King: a giant broken out of a glacier: faceted ice, snow settled on his shoulders, a crown, an icicle beard, a cold heart.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
plain_put, plain_both = put, both
def ice(f):      # broken faces are ice with its own depth, turned ones the dark wet ice under them
    def g(on_, slot, o, uv=None, ang=None):
        for x in (o if isinstance(o, list) else [o]):
            if slot not in ('shell', 'crystal'): f(on_, slot, x, uv, ang)
            elif x.get('ang') == 1:
                n = len(x.data.polygons)
                if n > 40: x = mod(xf(noisy(x, 0.006, n), Matrix()), 'DECIMATE', ratio=max(26, n * 0.42) * (0.6 if n < 80 else 1) / (2 * n))      # broken, not cut: few, big, uneven faces
                f(on_, 'ice', iced(x), 'keep', 12)
            else: f(on_, 'deep', x, None, ang)
    return g
put, both = ice(plain_put), ice(plain_both); import skinlib; skinlib.put, skinlib.both = put, both
H = [(0, 0), (0.12, 0.0), (0.19, 0.06), (0.215, 0.16), (0.205, 0.27), (0.15, 0.36), (0, 0.39)]; HX, HZ = 1.05, 1.0
B = [(0, -0.03), (0.15, -0.02), (0.18, 0.08), (0.24, 0.24), (0.3, 0.4), (0.315, 0.5), (0.28, 0.6), (0.18, 0.68), (0, 0.71)]; BX, BZ = 0.95, 0.95
snow = lambda L, vox=0.017, n=300: noisy(sculpt(L, vox, n, 4), 0.004, 3)
# --- chest: a block of ice, wider at the top; belt of rock ice, a loincloth of icicles
trunk = facet(lathe(B, 15, BX, BZ, 1), 0.012, 1); put('body', 'shell', trunk); TR = cling(trunk)
put('body', 'joint', [lathe([(0, -0.17), (0.1, -0.16), (0.17, -0.1), (0.19, -0.03), (0.17, 0.03), (0, 0.05)], 20, 1.02, 0.86)]); put('body', 'crystal', [rock(0.062, i, T(sin(a) * 0.185, -0.005, cos(a) * 0.17) @ RY(a), 0.16, 7, 5) for i, a in enumerate([i / 9 * 2 * PI for i in range(9)])])
put('body', 'crystal', [crystal(0.034 - abs(i) * 0.003, 0.27 - abs(i) * 0.035 + (i % 2) * 0.05, T(i * 0.047, -0.03, 0.165 - abs(i) * 0.012) @ RX(PI - 0.1)) for i in range(-3, 4)])
shoulders(0.125, 'shell', None, x0=0.16, y0=0.55, r0=0.13)
# the heart, sunk in a ring of crystal
C = facing(*TR(0.4, 0, 0.0)); node('heart', 'body', tuple(C @ Vector((0, 0, 0.0)))); put('heart', 'cold', facet(ball(0.08, 9, 7))); node('halo', 'body', tuple(C @ Vector((0, 0, 0.07)))); put('halo', 'halo', disc(0.2, 24, C.to_3x3().to_4x4()), 'keep')
node('ring', 'body'); put('ring', 'crystal', [crystal(0.032, 0.13 + (i % 3) * 0.035, C @ RZ(-i / 9 * 2 * PI) @ T(0, 0.075, -0.01) @ RX(0.5)) for i in range(9)] + [torus(0.082, 0.02, 9, 5, M=C @ RX(PI / 2))])
# a ridge of spires down his back
put('body', 'crystal', [crystal(0.055, h, T(x, y, TR(y, PI, -0.05)[0].z) @ RZ(-x * 4) @ RX(-1.0)) for y, h, x in ((0.62, 0.3, 0), (0.54, 0.38, 0.1), (0.54, 0.34, -0.1), (0.42, 0.34, 0), (0.33, 0.24, 0.08), (0.28, 0.2, -0.07), (0.18, 0.2, 0))])
# shoulders: boulders with spires and a drift of snow; they stay with his chest, his arms turn in them
for s in (1, -1):
    A = T(s * 0.365, 0.625, 0); put('body', 'crystal', [rock(0.145, 3 + s, A, 0.14, 10, 7)])
    node('spikes' + 'LR'[s > 0], 'body', (s * 0.365, 0.625, 0)); put('spikes' + 'LR'[s > 0], 'crystal', [crystal(r, h, T(s * x, y, z) @ RZ(-s * t) @ RX(l)) for r, h, x, y, z, t, l in ((0.055, 0.36, 0.04, 0.05, 0, 0.5, 0), (0.042, 0.27, 0.09, 0.02, 0.05, 0.95, 0.35), (0.042, 0.26, 0.06, 0.03, -0.07, 0.7, -0.5), (0.032, 0.2, 0.11, -0.03, -0.02, 1.4, 0))])
    put('body', 'snow', snow([ball(0.115, 14, 8, 1, 0.5, 1, A @ T(-s * 0.02, 0.1, 0)), ball(0.07, 12, 8, 1, 0.55, 1, A @ T(s * 0.06, 0.1, 0.05)), ball(0.075, 12, 8, 1, 0.5, 1, A @ T(-s * 0.03, 0.09, -0.08)), ball(0.05, 10, 6, 1, 0.6, 1, A @ T(-s * 0.03, 0.09, 0.1))]))
put('body', 'snow', snow([lathe([(0, 0.62), (0.17, 0.64), (0.185, 0.675), (0.13, 0.7), (0, 0.71)], 18, 1.1, 1.0), ball(0.06, 10, 6, 1.3, 0.6, 1, T(0.1, 0.66, 0.13)), ball(0.05, 10, 6, 1.2, 0.6, 1, T(-0.12, 0.65, 0.12))], 0.02, 260))
# --- head: brow over sunken eyes, a nose of ice, the beard, the crown
put('head', 'shell', facet(lathe(H, 15, HX, HZ, 1), 0.006, 4)); put('head', 'joint', lathe([(0, -0.06), (0.12, -0.05), (0.12, 0.03), (0, 0.04)], 16))
put('head', 'crystal', [rock(0.07, 1 + s, T(s * 0.085, 0.262, 0.168) @ RZ(s * 0.3) @ S(1.4, 0.55, 0.8), 0.14) for s in (1, -1)] + [crystal(0.026, 0.09, T(0, 0.215, 0.205) @ RX(PI - 0.35), 5)])
put('head', 'glass', [ball(0.052, 14, 8, 1.35, 0.85, 0.4, facing(*on(H, HX, HZ, 0.18, s * 0.36, -0.014))) for s in (1, -1)])
put('head', 'crystal', [crystal(0.03 - abs(i) * 0.0015, 0.24 - abs(i) * 0.024 + (i % 2) * 0.05, T(sin(i * 0.24) * 0.2, 0.115 + abs(i) * 0.006, cos(i * 0.24) * 0.2) @ RY(i * 0.24) @ RX(PI - 0.32)) for i in range(-5, 6)])
node('crown', 'head', (0, 0.27, 0)); put('crown', 'crystal', [crystal(0.036 if i % 2 else 0.052, (0.2 if i % 2 else 0.4) * (1 - 0.4 * (1 - cos(a)) / 2 * 0.6), T(sin(a) * 0.17, 0, cos(a) * 0.16) @ RY(a) @ RX(0.24)) for i, a in enumerate([i / 14 * 2 * PI for i in range(14)])] + [facet(torus(0.178, 0.022, 14, 5, 1.04, 0.98, T(0, 0.012, 0)))])
# --- arms: rough upper arms, fists like clubs, frost round the wrists
both('Arm', 'shell', [facet(ball(0.128, 11, 8), 0.004, 2), facet(capsule(0.092, 0.08, UPPER - 0.01, -0.01, 0.008, 10), 0.006, 5)]); both('Elbow', 'joint', [ball(0.076, 16, 10)] + ribs(0.072, (0.028, 0, -0.028)))
both('Elbow', 'shell', facet(lathe([(0, -0.292), (0.09, -0.29), (0.128, -0.255), (0.132, -0.2), (0.116, -0.11), (0.1, -0.05), (0.06, -0.02), (0, -0.015)], 11, sub=1), 0.007, 7))
W_ = pair('cuff', 'Elbow', (0, 0, 0)); put(W_, 'crystal', [crystal(r, h, T(x, y, z) @ RZ(-t) @ RX(l)) for r, h, x, y, z, t, l in ((0.036, 0.2, 0.09, -0.2, 0, 0.4, 0), (0.03, 0.15, 0.1, -0.13, 0.04, 0.55, 0.3), (0.03, 0.16, 0.085, -0.15, -0.05, 0.4, -0.35), (0.026, 0.12, 0.03, -0.16, 0.1, 0.1, 0.45))])
put(W_, 'snow', noisy(torus(0.112, 0.026, 18, 6, M=T(0, -0.262, 0)), 0.008, 2)); both('Hand', 'joint', [ball(0.036, 14, 9), cyl(0.036, 0.03, 0.07, 14, M=T(0, 0.02, 0))])
# --- legs: pillars of ice, snow over the boots
both('Leg', 'joint', ball(0.098, 18, 11)); both('Leg', 'shell', facet(capsule(0.104, 0.094, THIGH - 0.01, -0.01, 0.01, 10), 0.007, 8)); both('Knee', 'joint', [ball(0.09, 18, 11)])
both('Knee', 'shell', facet(lathe([(0, -0.42), (0.1, -0.415), (0.122, -0.36), (0.112, -0.2), (0.1, -0.08), (0.06, -0.03), (0, -0.025)], 11, sub=1), 0.007, 9)); both('Knee', 'crystal', [rock(0.07, 7, T(0, -0.01, 0.07) @ S(1, 1.2, 0.7)), crystal(0.034, 0.17, T(0.05, -0.33, 0.085) @ RZ(-0.25) @ RX(0.2)), crystal(0.028, 0.13, T(0.1, -0.33, 0.02) @ RZ(-0.4))])
boots(0.126, 0.13, 0.19, 0.045, 0.14, 0.1, 'shell', 'joint', None); both('Foot', 'joint', ball(0.07, 14, 9)); both('Foot', 'snow', noisy(torus(0.105, 0.034, 20, 7, M=T(0.01, 0.045, 0)), 0.01, 4)); both('Foot', 'crystal', [crystal(0.026, 0.09, T(0.02 + x, -ANKLE + 0.04, 0.2) @ RX(1.35), 5) for x in (-0.055, 0, 0.055)])
# --- snowflakes: rings of them that turn round him
def flake(M, k):
    P = []
    for i in range(6):
        A = M @ S(k) @ RZ(i * PI / 3); P.append(box(0.009, 0.075, 0.006, 0, 1, A @ T(0, 0.037, 0)))
        for d in (0.028, 0.05): P += [box(0.007, 0.026, 0.006, 0, 1, A @ T(0, d, 0) @ RZ(t) @ T(0, 0.013, 0)) for t in (0.95, -0.95)]
    return P
for j in range(3):
    node('flakes%d' % j, 'body', (0, 0.3, 0))
    for i in range(3): a = i / 3 * 2 * PI + j; put('flakes%d' % j, 'flake', flake(T(sin(a) * (0.66 + 0.05 * j), (i * 0.29 + j * 0.13) % 0.9 - 0.4, cos(a) * (0.66 + 0.05 * j)) @ RY(a + 0.5 * i) @ RX(0.4 * i), 0.8 + 0.3 * ((i + j) % 3)))
skinlib.put, skinlib.both = plain_put, plain_both; save('glacial_frost')
