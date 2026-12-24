# Classic: the round teal robot, made properly: panels with rims, vents, grilles, screws, treaded boots.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
trunk(); shoulders(); arms(); legs(); boots(0.108, 0.125, 0.185, r=0.08)
# belly: a cream door with a raised rim, hinge and heart light, vents low on his sides
put('body', 'seam', patch(CHEST, 1, 0.82, 0.26, 0.197, 0.81, lift=0.002)); put('body', 'cream', patch(CHEST, 1, 0.82, 0.26, 0.185, 0.76, lift=0.009))
p, n = on(CHEST, 1, 0.82, 0.3, 0, 0.004); put('body', 'frame', torus(0.03, 0.006, 26, 6, M=facing(p + n * 0.006, n) @ RX(PI / 2))); put('body', 'amber', ball(0.026, 18, 10, 1, 1, 0.55, facing(p, n)))
for s in (1, -1):
    for k in range(4): p, n = on(CHEST, 1, 0.82, 0.16 + k * 0.03, s * 1.32, 0.001); put('body', 'seam', box(0.07, 0.011, 0.01, 0.003, 1, facing(p, n)))
    for y in (0.13, 0.4): p, n = on(CHEST, 1, 0.82, y, s * 0.86, 0.001); put('body', 'frame', lathe([(0.009, -0.004), (0.009, 0.002), (0.006, 0.0045), (0, 0.0045)], 10, sub=1, M=facing(p, n) @ RX(PI / 2)))
# backpack: a soft-cornered case with a flap, latches, a carry handle and a status light
Z = -0.2; put('body', 'cover', soft(box(0.28, 0.3, 0.13, 0.03, 1, T(0, 0.34, Z - 0.03)))); put('body', 'joint', [soft(box(0.23, 0.12, 0.03, 0.01, 1, T(0, 0.405, Z - 0.09))), box(0.05, 0.28, 0.02, 0.006, 1, T(0.1, 0.34, Z + 0.02)), box(0.05, 0.28, 0.02, 0.006, 1, T(-0.1, 0.34, Z + 0.02))])
put('body', 'amber', tube([(-0.055, 0.45, Z - 0.03), (-0.05, 0.515, Z - 0.03), (0.05, 0.515, Z - 0.03), (0.055, 0.45, Z - 0.03)], 0.011, 8, 4)); put('body', 'frame', [box(0.024, 0.04, 0.014, 0.004, 1, T(s * 0.07, 0.35, Z - 0.097)) for s in (1, -1)])
put('body', 'led', ball(0.013, 12, 8, 1, 1, 0.6, T(0.075, 0.27, Z - 0.094))); put('body', 'seam', [box(0.1, 0.009, 0.012, 0.003, 1, T(-0.035, 0.245 + k * 0.022, Z - 0.093)) for k in range(3)])
# head: a shell with panel seams, the face frame and dark glass sunk into it, headphones with ribbed pads
H, HX, HZ = SKULL, 1.1, 0.98; put('head', 'shell', lathe(H, 40, HX, HZ)); put('head', 'seam', [torus(r_at(H, y) + 0.001, 0.0045, 40, 4, HX, HZ, T(0, y, 0)) for y in (0.53, 0.045)])
put('head', 'cream', patch(H, HX, HZ, 0.275, 0.215, 1.12, lift=0.006, narrow=0.25, n=18, m=14)); put('head', 'glass', patch(H, HX, HZ, 0.275, 0.185, 0.99, lift=0.0095, narrow=0.25, n=18, m=14))
for s in (1, -1):
    E = T(s * 0.342, 0.3, -0.01) @ RZ(-s * PI / 2); put('head', 'cover', lathe([(0, -0.05), (0.082, -0.05), (0.1, -0.035), (0.106, 0), (0.1, 0.03), (0.082, 0.045), (0, 0.045)], 30, sub=1, M=E)); put('head', 'joint', torus(0.094, 0.016, 28, 6, M=E @ T(0, -0.035, 0)))
    put('head', 'amber', torus(0.074, 0.011, 28, 6, M=E @ T(0, 0.043, 0))); put('head', 'shell', lathe([(0, 0.055), (0.03, 0.054), (0.046, 0.048), (0.05, 0.036), (0, 0.03)], 22, sub=1, M=E)); put('head', 'seam', [cyl(0.005, 0.005, 0.01, 6, 0.001, E @ T(0.03 * cos(a), 0.05, 0.03 * sin(a))) for a in [i * PI / 3 for i in range(6)]])
k = 0.345; put('head', 'cover', tube([(k * cos(a), 0.3 + 0.338 * sin(a), -0.02) for a in [i / 14 * PI for i in range(15)]], 0.024, 8, 1)); put('head', 'joint', tube([(k * 0.985 * cos(a), 0.3 + 0.325 * sin(a), -0.02) for a in [PI * (0.3 + 0.4 * i / 8) for i in range(9)]], 0.026, 8, 1))
put('head', 'frame', cyl(0.02, 0.026, 0.03, 14, 0.004, T(0.05, 0.61, -0.02))); node('antenna', 'head', (0.05, 0.6, -0.02))
put('antenna', 'frame', [cyl(0.0085, 0.012, 0.19, 10, 0.002, T(0, 0.085, 0))] + [torus(0.013, 0.004, 14, 5, M=T(0, 0.03 + k * 0.012, 0)) for k in range(5)]); put('antenna', 'led', ball(0.038, 18, 12, M=T(0, 0.19, 0)))
save('classic')
