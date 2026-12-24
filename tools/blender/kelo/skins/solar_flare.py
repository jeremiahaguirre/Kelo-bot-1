# Phoenix: a fire bird. Breast, neck and shoulders are one sculpted body; feathers lie on it in rows, each its own.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
HEAD = [(0, -0.02), (0.13, 0), (0.22, 0.08), (0.27, 0.2), (0.28, 0.3), (0.24, 0.42), (0.16, 0.52), (0.07, 0.6), (0, 0.63)]; HX, HZ = 1.0, 1.1
BODY = [(0, 0), (0.12, 0.01), (0.17, 0.08), (0.21, 0.2), (0.26, 0.34), (0.27, 0.44), (0.23, 0.54), (0.14, 0.62), (0, 0.65)]; BX, BZ = 0.98, 1.0
def lay(at, y, phi, o, lean=0.12, deep=0.006):      # a feather lying down a surface, its root sunk in
    p, n = at(y, phi); return xf(o, facing(p - n * deep, n) @ RZ(PI) @ RX(lean))
# --- body: chest, shoulders that reach his arm joints, neck and rump, grown together
trunk = sculpt([lathe(BODY, 32, BX, BZ), ball(0.105, 20, 12, 1.5, 0.95, 1.0, M=T(0.22, 0.585, -0.005)), ball(0.105, 20, 12, 1.5, 0.95, 1.0, M=T(-0.22, 0.585, -0.005)),
    ball(0.13, 20, 12, 1.0, 1.1, 0.8, M=T(0, 0.38, 0.17)), lathe([(0, 0.5), (0.15, 0.54), (0.115, 0.64), (0.105, 0.74), (0, 0.76)], 24), ball(0.12, 16, 10, 1, 1, 1.2, M=T(0, 0.12, -0.1))], 0.013, 1150); put('body', 'shell', trunk); TR = cling(trunk)
for s in (1, -1): put('body', 'gold', torus(0.092, 0.013, 28, 6, M=T(s * 0.3, SH[1], 0) @ RZ(PI / 2)))      # a gold ring where each arm goes in
put('body', 'gold', torus(0.125, 0.012, 32, 6, M=T(0, 0.665, 0)))
# hips: a dark rubber waist, a gold belt with a sun, short feathers under it
put('body', 'shell', lathe([(0, -0.15), (0.1, -0.14), (0.17, -0.1), (0.205, -0.04), (0.212, 0.03), (0.19, 0.1), (0, 0.12)], 28, 1.05, 0.82))
put('body', 'gold', [torus(0.2, 0.016, 36, 6, 1.05, 0.86, T(0, 0.055, 0)), lathe([(0, 0.008), (0.03, 0.006), (0.036, 0), (0.036, -0.012), (0, -0.012)], 24, sub=1, M=T(0, 0.055, 0.182) @ RX(PI / 2))])
for k, (y, n, L) in enumerate([(0.03, 15, 0.13), (0.05, 14, 0.1)]):
    for i in range(n):
        a = (i + k * 0.5) / n * 2 * PI
        if abs(sin(a)) < 0.86 or cos(a) > 0: put('body', 'plume', xf(feather(L, 0.043, -0.3, -0.05, 2, 4, tip=3), T(sin(a) * 0.2, y, cos(a) * 0.158) @ RY(a) @ RX(PI - 0.35 - 0.1 * k)), 'keep')
# breast feathers, overlapping rows from the belly up; the star of fire keeps its place
for k in range(6):
    y = 0.18 + k * 0.068; n = 14
    for i in range(n):
        a = (i + (k & 1) * 0.5) / n * 2 * PI
        back = cos(a) < -0.3
        if (y > 0.47 and abs(sin(a)) > 0.8) or (back and 0.42 < y < 0.5 and abs(sin(a)) < 0.6): continue      # (his arms and wings grow there)
        put('body', 'plume', lay(TR, y, a, feather(0.15, 0.062, -0.35, -0.08, 2, 5, tip=3), 0.2), 'keep')
node('sun', 'body')
sun = facing(TR(0.42, 0, 0.034)[0], (0, 0.08, 1))
put('sun', 'gold', [xf(flame(0.075 if i % 2 else 0.115, 0.022, 0.012, 0, 0.5, 5), sun @ RZ(-i * PI / 6) @ T(0, 0.055, 0)) for i in range(12)] + [torus(0.064, 0.012, 32, 6, M=sun @ RX(PI / 2))])
put('sun', 'star', ball(0.06, 20, 10, 1, 1, 0.5, sun)); put('sun', 'gold', lathe([(0, -0.09), (0.06, -0.09), (0.066, 0), (0, 0.008)], 24, sub=1, M=sun @ RX(PI / 2)))
# --- head: brow ridges over the eyes, a hooked beak with nostrils, a feathered crown and nape
skull = sculpt([lathe(HEAD, 36, HX, HZ), *[tube([(s * 0.055, 0.425, 0.27), (s * 0.15, 0.465, 0.21), (s * 0.24, 0.42, 0.11)], lambda t: 0.02 + 0.012 * sin(t * PI), 8) for s in (1, -1)], ball(0.1, 16, 10, 1, 0.9, 0.9, T(0, 0.2, 0.25))], 0.012, 1150, 3)
put('head', 'shell', skull); SK = cling(skull)
def beak(u, v):
    a = u * 2 * PI; r = (1 - v) ** 0.72; ridge = 0.012 * max(0, cos(a)) ** 6 * r
    return (sin(a) * 0.088 * r * (1 - 0.15 * max(0, -cos(a))), 0.215 + (cos(a) * 0.07 + ridge) * r - 0.13 * v ** 3 - 0.015 * v, 0.27 + 0.27 * v)
up = weld(grid(24, 14, beak, True)); put('head', 'gold', up)
put('head', 'gold', weld(grid(16, 7, lambda u, v: (sin(u * 2 * PI) * 0.066 * (1 - v * 0.97) ** 0.5, 0.135 + cos(u * 2 * PI) * 0.03 * (1 - v * 0.97) ** 0.5 - 0.012 * sin(v * PI), 0.23 + 0.17 * v), True)))
put('head', 'glass', [ball(0.011, 10, 6, 0.5, 0.8, 1.5, T(s * 0.066, 0.225, 0.345) @ RY(-s * 0.35)) for s in (1, -1)] + [weld(grid(12, 6, lambda u, v: (sin(u * 2 * PI) * 0.07 * (1 - v * 0.95) ** 0.6, 0.16 + cos(u * 2 * PI) * 0.012, 0.24 + 0.16 * v), True))])
for s in (1, -1):      # the eyes' dark glass in a gold rim, and fire running back from each
    p, n = on(HEAD, HX, HZ, 0.33, s * 0.52, 0); E = facing(p, n)
    put('head', 'glass', xf(lathe([(0, 0.012), (0.09, 0.008), (0.1, 0), (0.1, -0.03), (0, -0.03)], 32, sub=1), E @ RX(PI / 2))); put('head', 'gold', torus(0.102, 0.011, 28, 6, M=E @ RX(PI / 2)))
    for j in range(4): q, m = SK(0.40 - j * 0.05, s * (1.0 + 0.05 * j)); put('head', 'fire', flame(0.17 - j * 0.02, 0.026, 0.02 * s, 0.1, 0.4, 6, facing(q - m * 0.02, m) @ RZ(-s * (1.15 + j * 0.16)) @ RX(0.1)), 'keep')
for k in range(7):
    y = 0.1 + k * 0.066; r = r_at(HEAD, y); n = max(8, round(r * 52))
    for i in range(n):
        a = (i + (k & 1) * 0.5) / n * 2 * PI; c = abs(((a + PI) % (2 * PI)) - PI)
        if c < 1.2: continue
        put('head', 'plume', lay(SK, y, a, feather(0.12, 0.052, -0.35, -0.1, 2, 4, tip=3), 0.24), 'keep')
for k, (n, L, y, z, lean) in enumerate([(5, 0.42, 0.57, 0.02, -0.3), (7, 0.4, 0.5, -0.11, -0.72), (7, 0.32, 0.36, -0.22, -1.15)]):
    node('crest%d' % k, 'head', (0, y, z))
    for i in range(n): q = i / (n - 1) * 2 - 1; put('crest%d' % k, 'fire', flame(L * (1 - 0.4 * q * q), 0.05, q * 0.045, 0.32, 0.42, 9, T(q * 0.13, -0.03 - q * q * (0.04 if k else 0.045), 0) @ RZ(-q * 0.8) @ RX(lean)), 'keep')
# --- arms: a ball that turns inside the shoulder, three rows of feathers, a fluted gold bracer
both('Arm', 'shell', [ball(0.088, 24, 14), lathe([(0, -0.36), (0.045, -0.355), (0.052, -0.3), (0.06, -0.2), (0.066, -0.08), (0.05, -0.02), (0, 0)], 20)])
for k, (y, n, L) in enumerate([(-0.13, 9, 0.15), (-0.06, 9, 0.15), (0.015, 8, 0.14)]):
    for i in range(n):
        a = (i + k * 0.5) / n * 2 * PI
        if k == 2 and sin(a) < -0.3: continue      # (none between his arm and his side)
        r = (0.058, 0.066, 0.08)[k]; both('Arm', 'plume', xf(feather(L, 0.036, -0.35, -0.04, 2, 4, tip=3), T(sin(a) * (r - 0.012), y, cos(a) * (r - 0.012)) @ RY(a) @ RX(PI - 0.13 - 0.05 * k)), 'keep')
both('Elbow', 'joint', [ball(0.054, 20, 12)] + [torus(0.05, 0.008, 20, 6, M=T(0, y, 0)) for y in (0.02, 0, -0.02)])
both('Elbow', 'gold', lathe([(0, -0.3), (0.044, -0.3), (0.054, -0.295), (0.054, -0.28), (0.047, -0.272), (0.052, -0.2), (0.06, -0.09), (0.056, -0.076), (0.066, -0.066), (0.066, -0.05), (0.056, -0.042), (0, -0.03)], 28, sub=1))
both('Elbow', 'gold', [xf(flame(0.17 - abs(i) * 0.035, 0.022, 0, -0.06, 0.4, 6), RY(PI / 2 + i * 0.5) @ T(0, -0.255, 0.05) @ RX(0.06)) for i in (-1, 0, 1)])      # raised flames up the bracer
both('Elbow', 'plume', [xf(feather(0.13 - j * 0.012, 0.028, 0.25, 0.1, 2, 4), RY(PI + (j - 1) * 0.35) @ T(0, -0.07 - 0.03 * (j == 1), 0.052) @ RX(0.5)) for j in range(3)], 'keep')
both('Hand', 'joint', ball(0.036, 16, 10))
# --- legs: feathered thighs, scaled golden shins, four talons
both('Leg', 'joint', ball(0.098, 20, 12)); both('Leg', 'shell', lathe([(0, -0.43), (0.055, -0.42), (0.07, -0.34), (0.1, -0.2), (0.114, -0.1), (0.1, -0.02), (0, 0.01)], 24))
for k in range(4):
    y = -0.27 + k * 0.066; r = (0.084, 0.1, 0.11, 0.108)[k]
    for i in range(10): a = (i + (k & 1) * 0.5) / 10 * 2 * PI; both('Leg', 'plume', xf(feather(0.13, 0.044, -0.35, -0.05, 2, 4, tip=3), T(sin(a) * (r - 0.012), y, cos(a) * (r - 0.012)) @ RY(a) @ RX(PI - 0.1 + 0.06 * (3 - k))), 'keep')
both('Knee', 'joint', ball(0.062, 20, 12))
def shin(u, v):      # broad overlapping plates down the front, fine ones behind
    a = u * 2 * PI; f = 0.5 + 0.5 * cos(a); k = v * 11; r = 0.053 - 0.014 * v + 0.012 * smooth(0.85, 1, v); lip = (k % 1) ** 1.5 * (0.003 + 0.005 * f)
    return (sin(a) * (r + lip), -0.02 - 0.435 * v, cos(a) * (r + lip) - 0.004)
both('Knee', 'gold', [grid(18, 33, shin, True), lathe([(0, 0.04), (0.03, 0.036), (0.045, 0.012), (0.045, -0.012), (0, -0.02)], 20, sub=2, M=T(0, 0, 0.03) @ RX(PI / 2))])
both('Foot', 'gold', ball(0.055, 20, 12))
toe = lambda L, r: tube([(0, 0.0, 0), (0, 0.012, L * 0.35), (0, 0.004, L * 0.7), (0, -0.002, L)], lambda t: r * (1 - 0.42 * t) * (1 + 0.12 * abs(sin(t * PI * 3.5))), 8, 3)
claw = lambda L, r: tube([(0, 0, 0), (0, 0.012, L * 0.45), (0, -0.018, L)], lambda t: r * (1 - t) ** 0.8 + 0.0015, 7, 3)
for a, L in ((0, 0.15), (0.48, 0.125), (-0.48, 0.125), (PI, 0.075)):
    M = T(0, -ANKLE + 0.034, 0.012) @ RY(a); both('Foot', 'gold', xf(toe(L, 0.034), M)); both('Foot', 'cover', xf(claw(0.06, 0.017), M @ T(0, 0, L - 0.012)))
both('Foot', 'gold', tube([(0, 0, 0), (0, -0.06, 0.006), (0, -ANKLE + 0.045, 0.014)], lambda t: 0.045 - 0.006 * sin(t * PI), 14))
# --- wings: two bones each, so they fold; three rows of flight feathers with golden shafts
def wing():
    P = put; a = pair('wing', 'body', (0.09, 0.47, -0.17)); b = pair('tip', 'wing', (0.31, 0.27, -0.045))
    arm, hand = [(-0.03, -0.02, 0.05), (0.06, 0.09, 0), (0.18, 0.21, -0.03), (0.31, 0.27, -0.045)], [(0, 0, 0), (0.1, 0.03, -0.02), (0.22, -0.02, -0.045)]
    P(a, 'gold', tube(arm, lambda t: 0.046 - 0.014 * t, 12)); P(a, 'gold', ball(0.055, 18, 12, M=T(-0.01, 0, 0.03))); P(b, 'gold', ball(0.036, 18, 12)); P(b, 'gold', tube(hand, lambda t: 0.032 * (1 - t) + 0.008, 12))
    def quill(on_, p, L, w, ang):      # a flight feather, its golden shaft rooted in the bone
        Q = T(*p) @ RZ(-ang); P(on_, 'plume', feather(L, w, 0.25, 0.1, 4, 10, (0.5, 0.72, 0.9), M=Q), 'keep'); P(on_, 'gold', tube([(0, -0.01, 0.002), (0, L * 0.4, 0.004 - L * 0.016), (0, L * 0.82, -L * 0.066)], lambda t: 0.0065 * (1 - t) + 0.0012, 4, 2, M=Q))
    for i in range(5): t = i / 4; quill(a, along(arm, 0.3 + 0.68 * t), 0.46 + 0.1 * t, 0.07, 3.05 - 0.42 * t)
    for i in range(7): t = i / 6; quill(b, along(hand, 0.06 + 0.9 * t), 0.6 + 0.26 * sin(t * 2.2), 0.066, 2.55 - 1.15 * t)
    for on_, C, r0, r1, L, g0, g1 in ((a, arm, 0.04, 0.03, 0.27, 3.0, 2.55), (b, hand, 0.028, 0.01, 0.31, 2.5, 1.45)):      # two rows of coverts on the front of the bone
        for row, k in ((0, 1), (1, 0.55)):
            for i in range(6): t = (i + 0.5 * row) / 6; q = along(C, 0.25 * (on_ == a) + (0.75 if on_ == a else 1) * t); P(on_, 'plume', feather(L * k, 0.052 - 0.012 * row, -0.25, 0.04, 2, 5, tip=4, M=T(q.x, q.y, q.z + (r0 + (r1 - r0) * t) * (0.55 + 0.3 * row)) @ RZ(-(g0 + (g1 - g0) * t))), 'keep')
wing()
# --- tail: five long plumes, each ending in an eye of light
node('tail', 'body', (0, 0.1, -0.17)); put('tail', 'gold', ball(0.05, 18, 12, 1.5, 0.9, 1))
for i in (-2, -1, 0, 1, 2):
    L = 0.8 - abs(i) * 0.09; Q = T(i * 0.022, 0, 0) @ RZ(i * 0.2) @ RX(-2.4) @ RY(PI * 0)
    put('tail', 'plume', feather(L, 0.06, 0.2, 0.16, 4, 14, (0.3, 0.45, 0.6, 0.72), M=Q), 'keep'); put('tail', 'gold', tube([(0, 0, 0.004), (0, L * 0.4, 0.002 - L * 0.026), (0, L * 0.8, -L * 0.1)], lambda t: 0.008 * (1 - t) + 0.002, 5, 2, M=Q))
    e = Q @ T(0, L * 0.83, -L * 0.108) @ RX(-0.25); put('tail', 'gold', torus(0.034, 0.006, 16, 5, M=e @ RX(PI / 2))); put('tail', 'star', ball(0.027, 12, 6, 1, 1, 0.4, e))
save('solar_flare')
