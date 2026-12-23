# Clockwork: his body is a pocket watch that tells the game's time, two big gears turn behind his shoulders, a wind-up key turns in his back; limbs on springs, a moustache of clock hands, a top hat that folds flat.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
X90 = RX(PI / 2); CY = 0.3
H = [(0, -0.02), (0.2, -0.02), (0.235, 0.02), (0.245, 0.1), (0.25, 0.3), (0.245, 0.46), (0.22, 0.53), (0, 0.56)]; HX, HZ = 1.05, 1.0
def spring(r, wire, y0, y1, turns, M=None): n = turns * 8; return tube([(sin(i / 8 * 2 * PI) * r, y0 + (y1 - y0) * i / n, cos(i / 8 * 2 * PI) * r) for i in range(n + 1)], wire, 5, 1, 1, M)
# --- the watch: a round case, a rolled rim, the dial open in the middle over its wheels
W = T(0, CY, 0) @ X90; put('body', 'shell', lathe([(0, -0.165), (0.2, -0.16), (0.3, -0.12), (0.338, -0.05), (0.342, 0.03), (0.325, 0.09), (0.3, 0.115), (0.285, 0.115), (0.28, 0.085), (0, 0.08)], 38, sub=1, M=W)); node('dial', 'body'); put('dial', 'gold', torus(0.312, 0.021, 56, 8, M=W @ T(0, 0.108, 0))); put('body', 'gold', [torus(0.342, 0.012, 56, 6, M=W @ T(0, -0.005, 0))])
put('body', 'gold', [lathe([(0.012, -0.01), (0.011, 0.006), (0, 0.009)], 6, sub=1, M=W @ RY(i / 20 * 2 * PI) @ T(0.334, 0.055, 0) @ RZ(-1.2)) for i in range(20)])
def ringd(r0, r1, z, seg=44):      # the dial, its picture lying across it
    o = grid(seg, 1, lambda u, v: (sin(u * 2 * PI) * (r0 + (r1 - r0) * v), cos(u * 2 * PI) * (r0 + (r1 - r0) * v), 0)); D = o.data
    for l, lp in zip(D.uv_layers.active.data, D.loops): c = D.vertices[lp.vertex_index].co; l.uv = (0.5 + c.x / 0.58, 0.5 + c.y / 0.58)
    weld(o, 1e-5, False)
    if sum(p.normal.z for p in D.polygons) < 0: D.flip_normals()
    return xf(o, T(0, CY, z))
put('dial', 'dial', ringd(0.125, 0.287, 0.098), 'keep'); put('dial', 'gold', [torus(0.125, 0.009, 30, 5, M=T(0, CY, 0.1) @ X90)]); put('dial', 'cover', cyl(0.13, 0.13, 0.01, 36, 0, T(0, CY, 0.083) @ X90))
for i, (x, y, r, n, slot, z) in enumerate(((-0.035, 0.03, 0.072, 14, 'cream', 0.096), (0.057, -0.026, 0.05, 10, 'frame', 0.098), (-0.03, -0.068, 0.038, 8, 'shell', 0.1))): node('wheel%d' % i, 'dial', (x, CY + y, z)); put('wheel%d' % i, slot, [gear(r, n, 0.012, 4 if r > 0.045 else 0)]); put('wheel%d' % i, 'red', ball(0.009, 8, 6)); put('dial', 'frame', cyl(0.008, 0.008, 0.03, 8, 0, T(x, CY + y, z - 0.004) @ X90))
node('hourhand', 'dial', (0, CY, 0.121)); node('minutehand', 'dial', (0, CY, 0.129))
hand = lambda L, w: [plate([(-w * 0.5, -0.04), (w * 0.5, -0.04), (w * 0.45, L * 0.55), (w * 1.5, L * 0.7), (0, L), (-w * 1.5, L * 0.7), (-w * 0.45, L * 0.55)], 0.007, 0.002, 1), cyl(0.02, 0.02, 0.012, 16, 0.002, X90)]
put('hourhand', 'joint', hand(0.17, 0.02)); put('minutehand', 'joint', hand(0.245, 0.014)); put('dial', 'gold', cyl(0.011, 0.011, 0.06, 12, 0.003, T(0, CY, 0.112) @ X90))
# the crown and the bow of the watch are his neck
put('body', 'gold', [lathe([(0, 0.6), (0.085, 0.61), (0.1, 0.63), (0.1, 0.665), (0.075, 0.68), (0.062, 0.7), (0.062, 0.76), (0, 0.77)], 30, sub=1)] + [box(0.013, 0.034, 0.012, 0.003, 1, RY(i / 14 * 2 * PI) @ T(0, 0.647, 0.101)) for i in range(14)])
# hips: a drum with rivets, a chain with a fob
HP = [(0, -0.17), (0.13, -0.165), (0.17, -0.13), (0.18, -0.05), (0.165, 0.0), (0, 0.04)]; put('body', 'cream', lathe(HP, 34, 1.08, 0.9, 1)); put('body', 'shell', rivets(HP, 1.08, 0.9, -0.09, 16)); put('body', 'joint', torus(0.176, 0.012, 34, 6, 1.08, 0.9, T(0, -0.035, 0)))
shoulders(0.085, 'joint', 'gold', x0=0.17, y0=0.52, r0=0.085)
# --- the two great gears behind his shoulders, on a bar through the case
c = pair('cog', 'body', (0.345, 0.69, -0.155)); put(c, 'cream', gear(0.21, 16, 0.034, 5)); put(c, 'gold', [cyl(0.05, 0.05, 0.05, 20, 0.006, X90), torus(0.128, 0.007, 36, 5, M=T(0, 0, 0.017) @ X90)])
put('body', 'frame', [tube([(0, 0.42, -0.13), (s * 0.2, 0.56, -0.15), (s * 0.345, 0.69, -0.155)], 0.022, 10, 3) for s in (1, -1)] + [cyl(0.02, 0.02, 0.075, 12, 0.004, T(s * 0.345, 0.69, -0.155) @ X90) for s in (1, -1)])
# --- the key in his back: two great loops, always winding
put('body', 'gold', lathe([(0.06, 0), (0.07, -0.02), (0.05, -0.035), (0, -0.035)][::-1], 24, sub=1, M=T(0, CY, -0.155) @ X90)); k = node('key', 'body', (0, CY, -0.2)); put(k, 'gold', [cyl(0.024, 0.024, 0.17, 16, 0.004, T(0, 0, -0.03) @ X90), box(0.11, 0.05, 0.036, 0.012, 2, T(0, 0, -0.13))] + [torus(0.145, 0.031, 38, 10, M=T(s * 0.19, 0, -0.13) @ X90) for s in (1, -1)])
# --- the head: a brass drum, goggles, gauges for ears, a moustache made of two clock hands
put('head', 'shell', lathe(H, 44, HX, HZ, 1)); put('head', 'gold', [hoop(H, HX, HZ, 0.055, 0.011), hoop(H, HX, HZ, 0.47, 0.011)] + rivets(H, HX, HZ, 0.505, 14, 0.0105) + rivets(H, HX, HZ, 0.02, 14, 0.0105)); put('head', 'joint', cyl(0.085, 0.085, 0.06, 20, M=T(0, -0.01, 0)))
for s in (1, -1):
    E = facing(*on(H, HX, HZ, 0.33, s * 0.4, 0)); put('head', 'glass', lathe([(0, -0.03), (0.085, -0.03), (0.085, 0.018), (0, 0.02)], 30, sub=1, M=E @ X90)); put('head', 'gold', [lathe([(0.078, -0.03), (0.105, -0.02), (0.108, 0.035), (0.096, 0.05), (0.084, 0.046), (0.08, 0.015)], 32, sub=1, M=E @ X90)] + [box(0.012, 0.022, 0.02, 0.003, 1, E @ RZ(i * PI / 4) @ T(0, 0.108, 0.015)) for i in range(8)])
    G = facing(*on(H, HX, HZ, 0.29, s * PI / 2, 0)); put('head', 'gold', lathe([(0, -0.03), (0.085, -0.03), (0.088, 0.03), (0.078, 0.042), (0.074, 0.027), (0, 0.024)], 28, sub=1, M=G @ X90)); put('head', 'paper', disc(0.075, 24, G @ T(0, 0, 0.0315))); put('head', 'joint', [box(0.004, 0.014, 0.003, 0, 1, G @ RZ(a) @ T(0, 0.06, 0.032)) for a in [(i / 8 - 0.5) * 4.4 for i in range(9)]]); g = node('gauge' + 'LR'[s > 0], 'head', tuple(G @ Vector((0, 0, 0.036)))); put(g, 'red', [xf(box(0.009, 0.065, 0.004, 0.001, 1), G.to_3x3().to_4x4() @ T(0, 0.02, 0)), ball(0.01, 8, 6)])
    mq = on(H, HX, HZ, 0.175, s * 0.1, 0.012)[0]; m = [mq, on(H, HX, HZ, 0.15, s * 0.42, 0.022)[0], on(H, HX, HZ, 0.165, s * 0.8, 0.035)[0], on(H, HX, HZ, 0.235, s * 1.02, 0.055)[0]]; put('head', 'joint', tube(m, lambda t: 0.012 + 0.03 * sin(min(1, t * 1.25 + 0.1) * PI) ** 0.8 * (1 - t * 0.5), 10, 6, 0.7))
put('head', 'gold', [box(0.05, 0.022, 0.02, 0.005, 1, facing(*on(H, HX, HZ, 0.33, 0, 0.012))), ball(0.022, 12, 8, M=T(*on(H, HX, HZ, 0.18, 0, 0.012)[0]))])
# --- the top hat: brim and crown (it folds flat), a band with a gear, a ticket, a small key
h = node('hat', 'head', (0, 0.565, 0)); put(h, 'cover', [lathe([(0.0, -0.035), (0.24, -0.03), (0.335, -0.015), (0.375, 0.02), (0.368, 0.029), (0.32, 0.007), (0.2, 0.005), (0, 0.007)], 44, 1.05, 0.96, 1)]); LEAN = RZ(-0.07) @ RX(-0.05)
put(h, 'cover', lathe([(0, 0), (0.215, 0.0), (0.205, 0.1), (0.21, 0.28), (0.24, 0.41), (0.236, 0.424), (0.2, 0.432), (0, 0.43)], 38, 1.03, 0.96, 1, LEAN)); put(h, 'red', torus(0.209, 0.012, 38, 6, 1.03, 0.96, LEAN @ T(0, 0.015, 0))); put(h, 'red', lathe([(0.2, 0.012), (0.218, 0.014), (0.212, 0.085), (0.2, 0.087)], 38, 1.03, 0.96, 1, LEAN)); put(h, 'gold', [gear(0.078, 11, 0.018, 5, M=LEAN @ T(0.115, 0.07, 0.178) @ RY(0.58)), gear(0.044, 8, 0.016, 0, M=LEAN @ T(0.02, 0.055, 0.21))])
# --- arms on springs, geared elbows, brass gauntlets
both('Arm', 'shell', [ball(0.086, 22, 13), dome(0.108, 1.3, 0.008, 26, 7, RZ(-0.5))]); both('Arm', 'joint', cyl(0.032, 0.032, 0.3, 14, 0.002, T(0, -0.2, 0))); both('Arm', 'frame', spring(0.056, 0.0125, -0.085, -0.315, 5)); both('Arm', 'gold', [cyl(0.066, 0.066, 0.02, 24, 0.004, T(0, y, 0)) for y in (-0.085, -0.318)])
both('Elbow', 'joint', ball(0.062, 20, 12)); both('Elbow', 'cream', gear(0.095, 12, 0.022, 0, M=T(0.052, 0, 0) @ RY(PI / 2))); both('Elbow', 'gold', cyl(0.024, 0.024, 0.15, 12, 0.004, RZ(PI / 2))); both('Elbow', 'shell', lathe([(0, -0.292), (0.052, -0.29), (0.07, -0.25), (0.082, -0.13), (0.072, -0.05), (0, -0.03)], 28, sub=1)); both('Elbow', 'gold', [torus(0.079, 0.01, 28, 6, M=T(0, -0.1, 0)), torus(0.062, 0.012, 24, 6, M=T(0, -0.275, 0))])
both('Hand', 'joint', [ball(0.037, 16, 10), cyl(0.036, 0.034, 0.06, 16, M=T(0, 0.012, 0))])
# --- legs: springs again, geared knees, square shoes with spats
both('Leg', 'joint', [ball(0.088, 20, 12), cyl(0.042, 0.042, 0.38, 14, 0.002, T(0, -0.23, 0))]); both('Leg', 'frame', spring(0.075, 0.0165, -0.1, -0.375, 5)); both('Leg', 'gold', [cyl(0.09, 0.09, 0.024, 26, 0.005, T(0, y, 0)) for y in (-0.098, -0.378)]); both('Leg', 'shell', dome(0.1, 1.45, 0, 24, 6, T(0, -0.075, 0)))
both('Knee', 'joint', ball(0.076, 20, 12)); both('Knee', 'cream', gear(0.115, 14, 0.026, 0, M=T(0.066, 0, 0) @ RY(PI / 2))); both('Knee', 'gold', cyl(0.03, 0.03, 0.18, 14, 0.004, RZ(PI / 2))); both('Knee', 'shell', lathe([(0, -0.43), (0.066, -0.425), (0.076, -0.36), (0.096, -0.2), (0.084, -0.07), (0, -0.045)], 30, sub=1)); both('Knee', 'gold', [torus(0.093, 0.011, 30, 6, M=T(0, y, 0)) for y in (-0.14, -0.235)])
boots(0.115, 0.115, 0.19, 0.045, 0.14, 0.085, 'cover', 'rubber', 'gold'); both('Foot', 'joint', ball(0.06, 16, 10)); both('Foot', 'cream', lathe([(0.094, 0.085), (0.1, 0.1), (0.09, 0.15), (0.08, 0.16), (0, 0.15)], 26, sub=1, M=T(0, -ANKLE, 0)))
# --- a pendulum behind his legs
p = node('pendulum', 'body', (0, -0.09, -0.15)); put(p, 'gold', [cyl(0.02, 0.02, 0.05, 12, 0.004, X90), cyl(0.0095, 0.0095, 0.44, 8, 0, T(0, -0.21, -0.012)), lathe([(0, -0.02), (0.08, -0.016), (0.09, 0), (0.08, 0.016), (0, 0.02)], 30, sub=1, M=T(0, -0.46, -0.012) @ X90)]); put('body', 'joint', cyl(0.03, 0.03, 0.06, 14, 0.004, T(0, -0.09, -0.135) @ X90))
save('clockwork')
