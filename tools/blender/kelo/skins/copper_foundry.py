# Furnace: a pot-bellied copper stove on legs: a fire door with coals behind bars, two crooked chimneys, a bellows that pumps, valve wheels for ears.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
H = [(0, 0.0), (0.17, 0), (0.205, 0.02), (0.21, 0.13), (0.205, 0.26), (0.192, 0.285), (0, 0.29)]; HX, HZ = 1.05, 1.0
B = [(0, -0.16), (0.17, -0.155), (0.26, -0.09), (0.315, 0.04), (0.33, 0.18), (0.31, 0.32), (0.25, 0.46), (0.19, 0.54), (0.17, 0.6), (0.17, 0.64), (0, 0.65)]; BX, BZ = 0.9, 1.08
# --- the stove
put('body', 'shell', lathe(B, 34, BX, BZ)); put('body', 'cream', [hoop(B, BX, BZ, y, 0.016, seg=40) for y in (-0.03, 0.42)] + [hoop(B, BX, BZ, 0.6, 0.02, 0.0, 32)] + rivets(B, BX, BZ, 0.0, 22, k=7) + rivets(B, BX, BZ, 0.452, 18, k=7))
put('body', 'cover', lathe([(0, -0.2), (0.12, -0.195), (0.19, -0.16), (0.21, -0.11), (0, -0.09)], 30, 1.05, 0.95)); put('body', 'joint', [torus(0.115, 0.018, 26, 6, M=T(0, y, 0)) for y in (0.655, 0.69)] + [cyl(0.1, 0.1, 0.12, 24, M=T(0, 0.68, 0))])
shoulders(0.1, 'cover', 'cream', x0=0.14, y0=0.52, r0=0.12)
D = facing(*on(B, BX, BZ, 0.245, 0, 0.0))      # the fire door: a frame, coals, thick bars, hinges and a latch
node('door', 'body'); put('door', 'iron', [cyl(0.132, 0.14, 0.11, 28, 0, D @ T(0, 0, -0.05) @ RX(PI / 2)), torus(0.138, 0.03, 32, 7, M=D @ T(0, 0, 0.012) @ RX(PI / 2))] + [cyl(0.012, 0.012, 2 * math.sqrt(0.0187 - x * x), 8, 0, D @ T(x, 0, 0.034)) for x in (-0.08, -0.027, 0.027, 0.08)] + [cyl(0.013, 0.013, 0.27, 8, 0, D @ T(0, 0, 0.042) @ RZ(PI / 2))])
node('fire', 'door', tuple(D @ Vector((0, 0, 0.014)))); put('fire', 'coals', disc(0.137, 30, D.to_3x3().to_4x4()), 'keep')
put('door', 'cream', [box(0.075, 0.036, 0.036, 0.01, 2, D @ T(-0.165, y, 0.0) @ RY(-0.5)) for y in (-0.07, 0.07)] + [torus(0.032, 0.01, 18, 6, M=D @ T(0.176, -0.01, 0.0) @ RY(0.9)), box(0.03, 0.03, 0.05, 0.008, 1, D @ T(0.16, 0.02, 0.0))])
G = facing(*on(B, BX, BZ, 0.47, 0.62, 0.012)); put('door', 'cream', lathe([(0, -0.04), (0.05, -0.04), (0.054, 0.012), (0.048, 0.018), (0.044, 0.008), (0, 0.008)], 26, sub=1, M=G @ RX(PI / 2)))      # a pressure gauge
put('door', 'paper', disc(0.046, 24, G @ T(0, 0, 0.009))); put('door', 'seam', [box(0.003, 0.009, 0.002, 0, 1, G @ RZ(a) @ T(0, 0.036, 0.0095)) for a in [(i / 8 - 0.5) * 4.4 for i in range(9)]]); node('needle', 'door', tuple(G @ Vector((0, 0, 0.013)))); put('needle', 'red', [xf(box(0.007, 0.04, 0.003, 0.001, 1), G.to_3x3().to_4x4() @ T(0, 0.012, 0)), ball(0.007, 10, 6, M=Matrix())])
put('door', 'cream', tube([(-0.2, 0.44, 0.17), (-0.27, 0.36, 0.17), (-0.31, 0.2, 0.09), (-0.285, 0.0, 0.05)], 0.016, 10)); put('door', 'red', [torus(0.034, 0.008, 18, 6, M=T(-0.325, 0.22, 0.11) @ RY(-1.2) @ RX(PI / 2))] + [box(0.06, 0.009, 0.009, 0.002, 1, T(-0.325, 0.22, 0.11) @ RY(-1.2) @ RZ(a)) for a in (0, PI / 2)])      # a side pipe with a tap
put('door', 'cream', cyl(0.01, 0.01, 0.05, 10, 0.002, T(-0.314, 0.22, 0.105) @ RY(-1.2) @ RX(PI / 2)))
# the chimneys, crooked, each with a cowl; one is taller
for s, y1 in ((-1, 0.86), (1, 1.02)):
    P = [(s * 0.13, 0.12, -0.26), (s * 0.18, 0.2, -0.41), (s * 0.2, 0.42, -0.43), (s * 0.27, 0.58, -0.43), (s * 0.27, 0.72, -0.43), (s * (0.24 if s > 0 else 0.29), y1, -0.43)]; x, y, z = P[-1]
    put('body', 'shell', tube(P, 0.064, 18, 5)); put('body', 'cover', [torus(0.066, 0.013, 24, 6, M=T(s * 0.201, 0.43, -0.43) @ RZ(-s * 0.15)), torus(0.066, 0.013, 24, 6, M=T(s * 0.27, 0.65, -0.43)), torus(0.07, 0.02, 24, 6, M=T(s * 0.14, 0.13, -0.29) @ RX(-0.9))])
    put('body', 'cream', lathe([(0.05, -0.05), (0.068, -0.05), (0.09, 0.0), (0.094, 0.045), (0.08, 0.055), (0.062, 0.05), (0.05, 0.0)], 24, sub=1, M=T(x, y, z))); put('body', 'glow', disc(0.066, 20, T(x, y + 0.03, z) @ RX(-PI / 2)))
    for i in range(2): n = 'puff' + 'LR'[s > 0] + str(i); node(n, 'body', (x, y + 0.05, z)); put(n, 'smoke', sculpt([ball(q, 12, 8, M=T(a, b, c)) for q, a, b, c in ((0.06, 0, 0, 0), (0.045, 0.055, 0.02, 0.01), (0.04, -0.05, 0.03, 0.02), (0.045, -0.01, 0.055, -0.03), (0.036, 0.02, -0.03, 0.05), (0.036, -0.03, -0.02, -0.045))], 0.014, 110, 2))
# the bellows on his back: two boards, leather folds, a brass nozzle into the stove
node('bellows', 'body', (0, 0.24, -0.3)); board = [(-0.075, -0.13), (0.075, -0.13), (0.115, -0.02), (0.11, 0.08), (0.05, 0.14), (-0.05, 0.14), (-0.11, 0.08), (-0.115, -0.02)]
put('body', 'wood', plate(board, 0.024, 0.006, 2, T(0, 0.24, -0.325))); put('body', 'cream', cyl(0.03, 0.04, 0.1, 16, 0.004, T(0, 0.1, -0.31) @ RX(0.5)))
def fold(u, v): a = u * 2 * PI; k = 0.94 - 0.12 * abs(sin(v * 3 * PI)); return (sin(a) * 0.104 * k, cos(a) * 0.126 * k + 0.004, -0.02 - v * 0.1)
put('bellows', 'strap', grid(24, 12, fold, True)); put('bellows', 'wood', [plate(board, 0.024, 0.006, 2, T(0, 0, -0.125)), tube([(0, 0.1, -0.13), (0, 0.17, -0.14), (0, 0.21, -0.12)], 0.016, 8)]); put('bellows', 'cream', [ball(0.011, 10, 6, 1, 1, 0.6, T(x, y, -0.139)) for x, y in ((-0.085, 0.05), (0.085, 0.05), (-0.055, -0.1), (0.055, -0.1))])
# --- head: a stove top: drum, a visor behind a brass frame, a grille that glows, a lid that rattles, valve wheels at the sides
put('head', 'shell', lathe(H, 38, HX, HZ)); put('head', 'cream', [hoop(H, HX, HZ, 0.262, 0.013, seg=38), hoop(H, HX, HZ, 0.02, 0.013, seg=38)] + rivets(H, HX, HZ, 0.048, 14, 0.011, 0.75, 2 * PI - 0.75, k=7)); put('head', 'joint', cyl(0.09, 0.09, 0.06, 20, M=T(0, -0.01, 0)))
put('head', 'cream', patch(H, HX, HZ, 0.17, 0.075, 1.1, 0.02, 0.006, 0, 18, 6)); put('head', 'glass', patch(H, HX, HZ, 0.17, 0.057, 1.0, 0.02, 0.0095, 0, 18, 6))
put('head', 'glow', patch(H, HX, HZ, 0.066, 0.02, 0.42, 0.01, 0.004, 0, 10, 4)); put('head', 'cover', [torus(0.026, 0.006, 16, 6, 3.35, 1, facing(*on(H, HX, HZ, 0.066, 0, 0.003)) @ RX(PI / 2))] + [box(0.01, 0.046, 0.014, 0.002, 1, facing(*on(H, HX, HZ, 0.066, a, 0.008))) for a in (-0.27, -0.135, 0, 0.135, 0.27)])
node('lid', 'head', (0, 0.28, 0)); put('lid', 'shell', lathe([(0, -0.01), (0.19, -0.008), (0.212, 0.0), (0.205, 0.018), (0.15, 0.06), (0.07, 0.09), (0, 0.095)], 34, 1.05, 1)); put('lid', 'cream', [torus(0.075, 0.009, 24, 6, M=T(0, 0.09, 0)), lathe([(0, 0.09), (0.018, 0.095), (0.014, 0.115), (0.036, 0.13), (0.04, 0.148), (0.026, 0.166), (0, 0.17)], 18, sub=1)] + rivets([(0.212, 0), (0.205, 0.018), (0.15, 0.06)], 1.05, 1, 0.036, 12, 0.009))
for s in (1, -1):
    W = T(s * 0.262, 0.15, -0.01) @ RZ(-s * PI / 2); put('head', 'cover', cyl(0.022, 0.03, 0.09, 14, 0.004, T(s * 0.235, 0.15, -0.01) @ RZ(-s * PI / 2)))
    put('head', 'red', [torus(0.074, 0.012, 26, 6, M=W)] + [box(0.128, 0.01, 0.014, 0.003, 1, W @ RY(i * PI / 3)) for i in range(3)]); put('head', 'cream', lathe([(0, -0.02), (0.022, -0.02), (0.024, 0.012), (0.012, 0.02), (0, 0.022)], 14, sub=1, M=W))
# --- arms: hoses, copper shoulder caps, big banded gauntlets
both('Arm', 'cover', ball(0.1, 22, 14)); both('Arm', 'joint', [cyl(0.05, 0.05, 0.3, 16, M=T(0, -0.19, 0))] + [torus(0.052, 0.012, 16, 5, M=T(0, y, 0)) for y in [-0.09 - k * 0.028 for k in range(9)]])
both('Arm', 'shell', dome(0.124, 1.3, 0, M=RZ(-0.55))); both('Arm', 'cream', [torus(0.1205, 0.011, 28, 6, M=RZ(-0.55) @ T(0, 0.034, 0)), ball(0.02, 12, 8, 1, 0.7, 1, RZ(-0.55) @ T(0, 0.124, 0))])
F = [(0, -0.3), (0.06, -0.3), (0.092, -0.29), (0.094, -0.26), (0.088, -0.2), (0.098, -0.09), (0.104, -0.045), (0.09, -0.03), (0, -0.026)]
both('Elbow', 'joint', [ball(0.066, 18, 10)] + ribs(0.062, (0.026, 0, -0.026))); both('Elbow', 'shell', lathe(F, 28, sub=1)); both('Elbow', 'cover', [torus(0.1, 0.014, 28, 6, M=T(0, -0.06, 0)), torus(0.092, 0.017, 28, 6, M=T(0, -0.272, 0))]); both('Elbow', 'cream', rivets(F, 1, 1, -0.235, 9, 0.011) + [box(0.02, 0.15, 0.012, 0.004, 1, T(0.0, -0.165, 0.091))])
both('Hand', 'joint', [ball(0.036, 14, 8), cyl(0.034, 0.03, 0.06, 16, M=T(0, 0.012, 0))])
# --- legs: iron thighs, copper shins like stove pipes, iron boots with brass toes; a leather apron over them
legs(0.09, (0.084, 0.078), 0.08, (0.095, 0.1), ('cover', 'shell'), None); both('Knee', 'cream', [torus(0.103, 0.013, 28, 6, M=T(0, y, 0)) for y in (-0.12, -0.35)] + [dome(0.062, 1.2, 0, 18, 5, T(0, 0, 0.04) @ RX(PI / 2))])
boots(0.118, 0.115, 0.2, 0.045, 0.15, 0.1, 'cover', trim='cream'); both('Foot', 'cream', rivets([(0.1, -1), (0.1, 1)], 1, 1, 0.0, 8, 0.01))
R0 = r_at(B, 0.045); put('body', 'strap', [torus(R0 + 0.012, 0.02, 44, 6, BX, BZ, T(0, 0.045, 0))]); put('body', 'cream', box(0.07, 0.05, 0.016, 0.006, 1, T(0.13, 0.045, 0.332) @ RY(0.38)))
cloth('apron', 'leather', 18, 10, lambda u, v: ((a := (u * 2 - 1) * 0.66) and 0 or sin(a) * (R0 * BX + 0.014), 0.045 - 0.5 * v, cos(a) * (R0 * BZ + 0.014 + 0.01 * v)), gap=0.02)
save('copper_foundry', real=('shell', 'cover', 'wood'))
