# Sunflower: a flower head as big as his chest, a stem for a body, growing out of a clay pot that he walks about in.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
H = [(0, -0.02), (0.14, 0.0), (0.25, 0.08), (0.315, 0.2), (0.33, 0.31), (0.31, 0.42), (0.25, 0.53), (0.14, 0.61), (0, 0.63)]; HX, HZ = 1.0, 0.72
B = [(0, 0.02), (0.11, 0.03), (0.1, 0.14), (0.105, 0.28), (0.13, 0.42), (0.17, 0.53), (0.16, 0.6), (0.08, 0.645), (0, 0.65)]; BX, BZ = 1.0, 0.92
# --- the stem: ribbed, thickening to his shoulders, grown together with them
stem = lathe(B, 36, BX, BZ); stem = sculpt([stem, ball(0.085, 16, 10, 1.6, 0.9, 1, T(0.2, 0.585, 0)), ball(0.085, 16, 10, 1.6, 0.9, 1, T(-0.2, 0.585, 0)), lathe([(0, 0.55), (0.12, 0.58), (0.08, 0.66), (0.085, 0.76), (0, 0.78)], 22)] + [tube([(sin(a) * 0.1, 0.08, cos(a) * 0.092), (sin(a) * 0.106, 0.28, cos(a) * 0.097), (sin(a) * 0.15, 0.48, cos(a) * 0.135)], 0.014, 8) for a in [i / 7 * 2 * PI for i in range(7)]], 0.013, 1000, 3); put('body', 'shell', stem)
for s in (1, -1): put('body', 'cover', torus(0.066, 0.012, 22, 6, M=T(s * 0.29, SH[1], 0) @ RZ(PI / 2)))
# the pot: thrown clay with a rolled rim and a pressed band, moss and soil in it, a daisy and a sprout
POT = [(0, -0.18), (0.14, -0.18), (0.155, -0.168), (0.205, 0.05), (0.21, 0.066), (0.244, 0.07), (0.254, 0.085), (0.255, 0.135), (0.243, 0.15), (0.222, 0.146), (0.212, 0.115), (0, 0.112)]
put('body', 'frame', lathe(POT, 40, 1.0, 0.92, 1)); put('body', 'clay', [torus(0.2555, 0.006, 40, 5, 1, 0.92, T(0, 0.11, 0))] + [ball(0.013, 8, 6, 1, 1, 0.5, facing(*on(POT, 1, 0.92, 0.0, i / 20 * 2 * PI, 0))) for i in range(20)] + [hoop(POT, 1, 0.92, y, 0.005, 0.0, 40, 5) for y in (-0.03, 0.03)])
put('body', 'soil', noisy(lathe([(0.215, 0.115), (0.15, 0.142), (0.06, 0.16), (0, 0.165)][::-1], 26, 1, 0.92, 1), 0.006, 2))
for i in range(9): a = i / 9 * 2 * PI + 0.2; put('body', 'leaf', blade(0.2 + 0.05 * (i % 2), 0.062, 'leaf', 0.3, 0.5, 4, 7, M=T(sin(a) * 0.09, 0.135, cos(a) * 0.085) @ RY(a) @ RX(0.75 if i % 2 else 1.05)), 'keep')
put('body', 'cover', tube([(-0.14, 0.1, 0.11), (-0.17, 0.2, 0.15), (-0.165, 0.25, 0.175)], 0.007, 6)); D = T(-0.165, 0.252, 0.178) @ RX(0.9) @ RZ(0.2)
put('body', 'daisy', [blade(0.045, 0.013, 'petal', 0.2, 0.1, 2, 4, M=D @ RY(i / 9 * 2 * PI) @ T(0, 0, 0.012) @ RX(PI / 2 - 0.25)) for i in range(9)]); put('body', 'amber', ball(0.018, 10, 7, 1, 0.6, 1, D))
# --- the flower head: a green cup behind, a seeded back, a brown face in a ring of seeds
face = lathe(H, 40, HX, HZ); put('head', 'cream', face); SK = cling(face)
seeds = []
for i in range(250):
    q = math.sqrt((i + 40) / 290); a = i * 2.39996; x, y = sin(a) * 0.318 * q, 0.305 + cos(a) * 0.3 * q; r = r_at(H, y); z2 = r * r - x * x
    if z2 < 0.004: continue
    front = q > 0.86 or (y > 0.05 and False); z = math.sqrt(z2) * HZ
    if front: seeds.append(xf(ball(0.0125, 6, 4, 1, 1.5, 0.7), T(x, y, z + 0.003) @ RZ(-a)))
    if i % 2 == 0 and q < 0.97: seeds.append(xf(ball(0.019, 6, 4, 1, 1.4, 0.6), T(x, y, -z - 0.001) @ RZ(-a)))
for o in seeds: o['ang'] = 100
put('head', 'rubber', seeds)
put('head', 'glass', patch(H, HX, HZ, 0.3, 0.205, 0.92, 0.012, 0.0075, 0.1, 18, 12)); put('head', 'soil', patch(H, HX, HZ, 0.3, 0.225, 1.0, 0.012, 0.004, 0.1, 18, 12))
put('head', 'cover', torus(0.076, 0.016, 20, 6, M=T(0, 0.0, 0)))
def ring(name, slot, n, L, w, z, off, cup, curl, lean, k0=1.0):
    node(name, 'head', (0, 0.305, 0))
    for i in range(n):
        a = (i + off) / n * 2 * PI; k = k0 * (0.92 + 0.13 * sin(i * 7.3)) * (1 - 0.42 * smooth(0.5, 1, -cos(a)))
        put(name, slot, blade(L * k, w, 'petal' if slot == 'petal' else 'leaf', cup, curl, 4, 7, 0.06, T(sin(a) * (0.282 if z > -0.1 else 0.25), cos(a) * (0.272 if z > -0.1 else 0.24), z) @ RZ(-a + 0.06 * sin(i * 5.1)) @ RX(lean + 0.09 * sin(i * 3.7))), 'keep')
ring('petals0', 'petal', 18, 0.31, 0.07, -0.0, 0, 0.35, 0.0, 0.12); ring('petals1', 'petal', 18, 0.38, 0.078, -0.05, 0.5, 0.35, 0.14, -0.06); ring('petals2', 'leaf', 13, 0.23, 0.062, -0.12, 0.2, 0.3, 0.5, -0.2)
# --- arms: thin stems with nodes, leaves for shoulders, vines with small leaves; hands out of a cuff of petals
both('Arm', 'shell', [ball(0.064, 20, 12), capsule(0.047, 0.042, UPPER - 0.01, -0.01, 0.004, 14)]); both('Arm', 'cover', [torus(0.046, 0.009, 16, 6, M=T(0, -0.2, 0))])
for s in (1, -1):
    for L, w, t, y in ((0.25, 0.1, 2.2, 0), (0.24, 0.08, 1.8, 0.8), (0.24, 0.08, 1.8, -0.8)): put('body', 'leaf', blade(L, w, 'leaf', 0.2, 0.4, 4, 8, 0.05, T(s * 0.27, 0.645, 0) @ RY((0 if s > 0 else PI) + y) @ RZ(-t + 0.25) @ RY(PI / 2)), 'keep')
both('Elbow', 'joint', ball(0.044, 16, 10)); both('Elbow', 'shell', capsule(0.047, 0.04, FORE - 0.035, -0.022, 0.004, 14))
def vine(on_, r, y0, L, turns):
    P = [(sin(i / 20 * turns * 2 * PI) * r, y0 - L * i / 20, cos(i / 20 * turns * 2 * PI) * r) for i in range(21)]; both(on_, 'cover', tube(P, 0.0095, 5, 1))
    for f in (0.2, 0.5, 0.8): a = f * turns * 2 * PI; both(on_, 'leaf', blade(0.095, 0.032, 'leaf', 0.2, 0.3, 2, 5, M=T(sin(a) * r, y0 - L * f, cos(a) * r) @ RY(a) @ RX(0.8)), 'keep')
vine('Elbow', 0.05, -0.05, 0.19, 1.8); both('Elbow', 'petal', [blade(0.075, 0.026, 'petal', 0.3, 0.5, 2, 4, M=T(sin(a) * 0.03, -0.262, cos(a) * 0.03) @ RY(a) @ RX(2.25)) for a in [i / 9 * 2 * PI for i in range(9)]], 'keep'); both('Hand', 'joint', [ball(0.034, 14, 9), cyl(0.028, 0.032, 0.05, 14, M=T(0, 0, 0))])
# --- legs: two stalks, boots of root and earth with grass on the toes
both('Leg', 'joint', ball(0.07, 18, 11)); both('Leg', 'shell', capsule(0.06, 0.052, THIGH - 0.01, -0.01, 0.004, 16)); both('Knee', 'joint', ball(0.056, 16, 10)); both('Knee', 'shell', capsule(0.055, 0.052, SHIN - 0.03, -0.03, 0.004, 16)); vine('Knee', 0.061, -0.06, 0.24, -1.8)
boots(0.1, 0.1, 0.15, 0.04, 0.14, 0.066, 'cream', 'rubber', 'cover'); both('Foot', 'joint', ball(0.05, 14, 9)); both('Foot', 'leaf', [blade(0.12, 0.03, 'leaf', 0.3, 0.5, 2, 5, M=T(sin(a) * 0.044, 0.0, cos(a) * 0.044) @ RY(a) @ RX(1.2)) for a in [i / 7 * 2 * PI for i in range(7)]], 'keep')
# --- the bee
node('bee', 'body', (0.7, 1.0, 0)); put('bee', 'fur', weld(grid(14, 10, lambda u, v: (sin(u * 2 * PI) * 0.04 * sin(PI * v) ** 0.7, cos(u * 2 * PI) * 0.04 * sin(PI * v) ** 0.7, (v - 0.5) * 0.115), True)), 'keep'); put('bee', 'rubber', [ball(0.026, 10, 7, M=T(0, 0.003, 0.055)), tube([(0.01, 0.02, 0.07), (0.018, 0.04, 0.085)], 0.003, 4, 1), tube([(-0.01, 0.02, 0.07), (-0.018, 0.04, 0.085)], 0.003, 4, 1)])
for s, n in ((1, 'R'), (-1, 'L')): node('beewing' + n, 'bee', (0, 0.035, 0)); put('beewing' + n, 'gauze', blade(0.09, 0.03, 'petal', 0.1, 0, 2, 5, M=RY(PI / 2 * s) @ RX(PI / 2 - 0.15)))
save('sunflower_field', real=('frame',))
