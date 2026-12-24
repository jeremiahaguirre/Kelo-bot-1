# Black Hole: splinters of black glass round a core of golden light, a ring of dust turning behind his head, a black hole in his chest.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
H = [(0, 0.03), (0.06, 0.08), (0.17, 0.27), (0.19, 0.36), (0.13, 0.55), (0, 0.78)]; HX, HZ = 1.0, 0.85
B = [(0, 0.24), (0.06, 0.26), (0.17, 0.38), (0.24, 0.49), (0.23, 0.55), (0.11, 0.6), (0, 0.61)]; BX, BZ = 1.05, 0.78
chips = [0]      # (each splinter chipped its own way: black glass breaks in many small faces, and a large flat one mirrors the sun as a white plate)
def shard(L, w, M=None, n=7, flat=0.55):
    chips[0] += 1; o = noisy(lathe([(0, -L / 2), (0.55 * w, -0.35 * L), (w, -0.18 * L), (0.96 * w, -0.05 * L), (0.88 * w, 0.06 * L), (0.8 * w, 0.16 * L), (0.42 * w, 0.33 * L), (0, L / 2)], n, 1, flat, 1), w * 0.13, chips[0], 3)
    return facet(xf(o, M) if M is not None else o)
G = lambda P, r=0.0055: tube(P, r, 5, 3)
# --- chest: a cut stone, cracked with light; a black hole in it: a dark ball in a bright ring
chest = facet(lathe([(0, 0.2), (0.07, 0.25), (0.18, 0.37), (0.25, 0.49), (0.235, 0.56), (0.12, 0.615), (0, 0.625)], 11, BX, BZ, 1), 0.006, 2); put('body', 'shell', chest); CB = cling(chest)
for P in (((0.56, 0.5), (0.5, 0.62), (0.44, 0.45), (0.35, 0.6)), ((0.5, 0.62), (0.47, 1.0), (0.4, 1.3)), ((0.56, -0.45), (0.49, -0.7), (0.42, -0.5), (0.33, -0.6)), ((0.49, -0.7), (0.5, -1.1), (0.42, -1.4)), ((0.57, 3.0), (0.47, 3.4), (0.4, 3.0), (0.3, 3.2)), ((0.47, 3.4), (0.45, 3.9), (0.38, 4.2)), ((0.4, 3.0), (0.42, 2.5), (0.36, 2.2))): put('body', 'frame', G([CB(y, a, 0.001)[0] for y, a in P]))
C = facing(CB(0.47, 0, 0.0)[0], (0, 0.05, 1)); put('body', 'rubber', ball(0.052, 20, 12, 1, 1, 0.7, C)); put('body', 'frame', [torus(0.062, 0.008, 32, 6, M=C @ RX(PI / 2))]); node('whirl', 'body', tuple(C @ Vector((0, 0, 0.03)))); put('whirl', 'dust', grid(40, 1, lambda u, v: (sin(u * 2 * PI) * (0.058 + 0.06 * v), cos(u * 2 * PI) * (0.058 + 0.06 * v), 0.01 * v)), 'keep')
# the light that holds him together: a column from his hips to his chest and up into his head
put('body', 'frame', [lathe([(0, 0.02), (0.05, 0.03), (0.03, 0.12), (0.028, 0.2), (0.06, 0.32), (0, 0.33)], 16), cyl(0.022, 0.03, 0.24, 12, 0, T(0, 0.7, 0))]); put('body', 'shell', facet(lathe([(0, -0.17), (0.05, -0.11), (0.135, -0.01), (0.145, 0.05), (0.075, 0.09), (0, 0.1)], 9, 1.08, 0.82, 1), 0.004, 5)); PB = cling(facet(lathe([(0, -0.17), (0.05, -0.11), (0.135, -0.01), (0.145, 0.05), (0.075, 0.09), (0, 0.1)], 9, 1.08, 0.82, 1), 0.004, 5))
put('body', 'frame', [G([PB(y, a, 0.001)[0] for y, a in ((0.04, -0.6), (-0.02, -0.2), (0.03, 0.2), (-0.05, 0.5))]), tube([(-0.12, 0.0, 0), (0, 0.0, 0), (0.12, -0.0, 0)], 0.024, 8, 1)])
put('body', 'shell', [shard(0.26 - 0.03 * (i % 2), 0.05, T(sin(a) * 0.125, -0.1, cos(a) * 0.1) @ RY(a) @ RX(-0.22)) for i, a in enumerate([(i + 0.5) / 9 * 2 * PI for i in range(9)])])      # a skirt of splinters
for s in (1, -1):      # light runs out to each arm, under blades of glass
    put('body', 'frame', tube([(s * 0.16, 0.54, 0), (s * 0.26, 0.595, 0), (s * 0.325, 0.6, 0)], lambda t: 0.034 - 0.006 * t, 12)); A = T(s * 0.33, 0.6, 0)
    put('body', 'shell', [shard(L, w, A @ T(s * x, y, z) @ RZ(-s * t) @ RX(q)) for L, w, x, y, z, t, q in ((0.46, 0.085, 0.045, 0.1, 0, 0.62, 0), (0.33, 0.065, 0.075, 0.05, 0.035, 1.05, 0.25), (0.33, 0.065, 0.075, 0.05, -0.045, 0.95, -0.3), (0.24, 0.05, 0.0, 0.1, -0.02, 0.2, -0.2), (0.22, 0.045, 0.08, 0.02, 0.0, 1.5, 0))])
# shards of glass round his waist, in two rings that turn against each other
for j, (r, y, n, L) in enumerate(((0.17, 0.17, 7, 0.2), (0.205, 0.13, 6, 0.14))): node('ribs%d' % j, 'body', (0, y, 0)); put('ribs%d' % j, 'splinter', [shard(L * (1 + 0.25 * (i % 2)), 0.036, RY(i / n * 2 * PI) @ T(0, 0, r) @ RX(0.15)) for i in range(n)])
# --- head: one long cut stone with a single eye, cracked; its blades swept back
skull = facet(lathe([(0, 0.02), (0.065, 0.08), (0.175, 0.26), (0.196, 0.36), (0.135, 0.56), (0, 0.79)], 10, HX, HZ, 1), 0.004, 3); put('head', 'shell', skull); K = cling(skull)
put('head', 'glass', xf(lathe([(0, 0.014), (0.09, 0.01), (0.1, 0), (0.1, -0.05), (0, -0.05)], 28, sub=1), facing(*on(H, HX, HZ, 0.35, 0, 0.004)) @ S(1.3, 0.72, 1) @ RX(PI / 2))); put('head', 'frame', xf(torus(0.1, 0.007, 32, 5), facing(*on(H, HX, HZ, 0.35, 0, 0.006)) @ S(1.3, 0.72, 1) @ RX(PI / 2)))
for P in (((0.7, 0.2), (0.6, -0.25), (0.52, 0.15), (0.45, -0.1)), ((0.26, 0.1), (0.18, -0.4), (0.11, 0.1)), ((0.5, 1.0), (0.4, 1.4), (0.28, 1.0)), ((0.5, -1.0), (0.38, -1.5), (0.26, -1.1)), ((0.64, 2.6), (0.46, 3.3), (0.3, 2.8), (0.2, 3.2))): put('head', 'frame', G([K(y, a, 0.001)[0] for y, a in P]))
put('head', 'shell', [shard(L, 0.05, T(s * 0.14, y, -0.08) @ RZ(-s * t) @ RX(-0.75)) for s in (1, -1) for L, y, t in ((0.42, 0.5, 0.5), (0.36, 0.38, 0.85), (0.26, 0.26, 1.15))])
node('crown', 'head', (0, 0.66, 0)); put('crown', 'splinter', [shard(0.2 + (i % 3) * 0.06, 0.034, RY(a) @ T(0, 0, 0.25) @ RX(0.35)) for i, a in enumerate([i / 9 * 2 * PI for i in range(9)])])
node('disc', 'head', (0, 0.36, -0.29)); put('disc', 'dust', grid(72, 1, lambda u, v: (sin(u * 2 * PI) * (0.36 + 0.28 * v), cos(u * 2 * PI) * (0.36 + 0.28 * v), 0)), 'keep'); node('halo', 'disc', (0, 0, 0)); put('halo', 'frame', torus(0.36, 0.006, 64, 5, M=RX(PI / 2)))
# --- limbs: a bone of light held between plates of glass; every plate is bedded in the light
def limb(on_, r0, L, plates, w, R):
    both(on_, 'frame', lathe([(0, 0.01), (r0, -0.01), (r0 * 0.8, -L * 0.5), (r0 * 0.9, -L + 0.01), (0, -L - 0.005)][::-1], 12, sub=1)); both(on_, 'frame', [xf(torus(R * 0.62, 0.008, 14, 5), T(0, -L * q, 0)) for q in (0.3, 0.68)] + [box(R * 1.24, 0.012, 0.012, 0, 1, T(0, -L * q, 0) @ RY(a)) for q in (0.3, 0.68) for a in (0.3, 0.3 + PI / 2)])
    both(on_, 'shell', [shard(L * (0.86 + 0.16 * (i % 2)), w, RY(i / plates * 2 * PI + 0.5) @ T(0, -L * 0.5, R * 0.86)) for i in range(plates)])
both('Arm', 'frame', ball(0.05, 16, 10)); limb('Arm', 0.028, UPPER, 5, 0.04, 0.052); both('Elbow', 'frame', ball(0.036, 14, 9)); limb('Elbow', 0.028, FORE, 5, 0.04, 0.05); both('Elbow', 'shell', shard(0.24, 0.032, T(0.066, -0.03, -0.02) @ RZ(-0.35) @ RX(-0.4)))
both('Hand', 'frame', ball(0.036, 14, 9)); both('Hand', 'shell', facet(lathe([(0, -0.03), (0.03, -0.02), (0.036, 0.015), (0, 0.03)], 7, sub=1)))
both('Leg', 'frame', ball(0.05, 16, 10)); limb('Leg', 0.034, THIGH, 6, 0.05, 0.068); both('Knee', 'frame', ball(0.042, 14, 9)); limb('Knee', 0.032, SHIN, 6, 0.05, 0.064); both('Knee', 'shell', shard(0.22, 0.05, T(0, 0.02, 0.075) @ RX(0.12)))
both('Foot', 'frame', ball(0.045, 14, 9)); heel = lambda v: min(1, 0.02 + 1.75 * v ** 0.62, 0.02 + 2.1 * (1 - v) ** 0.55)      # (closed and round at heel and toe, not cut off)
foot = facet(noisy(weld(grid(13, 12, lambda u, v: (math.copysign(abs(cos(PI * u)) ** 0.8, cos(PI * u)) * 0.076 * heel(v) * (0.75 + 0.5 * v - 0.75 * v ** 4), sin(PI * u) * (0.165 - 0.135 * v) * heel(v), -0.135 + 0.335 * v))), 0.0065, 3, 2)); both('Foot', 'shell', [xf(foot, T(0, -ANKLE + 0.001, 0)), shard(0.17, 0.035, T(0, -0.02, -0.09) @ RX(-0.6)), facet(lathe([(0, 0), (0.056, 0), (0.066, 0.009), (0.05, 0.02), (0, 0.024)], 13, 1, 2.05, 1, T(0, -ANKLE + 0.0005, 0.03)))])
save('obsidian_star')
