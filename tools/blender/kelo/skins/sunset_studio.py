# Movie Camera: a gold film camera for a head: a lens with barn doors, two reels that turn, a crank; a film sash, a bow tie, a velvet cape.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
B = [(0, -0.02), (0.12, 0), (0.14, 0.08), (0.17, 0.22), (0.225, 0.38), (0.235, 0.47), (0.2, 0.56), (0.12, 0.63), (0, 0.65)]; BX, BZ = 1.08, 0.8
X90 = RX(PI / 2)
# --- a gold body in a black waistcoat, like a trophy in evening dress
put('body', 'shell', lathe(B, 40, BX, BZ)); put('body', 'shell', lathe([(0, -0.15), (0.09, -0.14), (0.15, -0.1), (0.17, -0.03), (0.15, 0.03), (0.13, 0.07), (0, 0.08)], 32, 1.1, 0.86)); put('body', 'cover', [torus(0.152, 0.022, 36, 7, 1.1, 0.86, T(0, 0.03, 0)), box(0.07, 0.05, 0.02, 0.008, 2, T(0, 0.03, 0.143))]); put('body', 'cream', box(0.045, 0.03, 0.012, 0.004, 1, T(0, 0.03, 0.155)))
def vest(s): return weld(grid(16, 14, lambda u, v: on(B, BX, BZ, 0.05 + 0.49 * v, s * (0.03 + 0.46 * smooth(0.35, 1, v) + (1.95 - 0.46 * smooth(0.35, 1, v)) * u), 0.007)[0]))
node('dress', 'body')
for s in (1, -1): put('dress', 'cover', thick(vest(s), 0.008, 0)); put('dress', 'joint', tube([on(B, BX, BZ, 0.05 + 0.49 * t, s * (0.03 + 0.46 * smooth(0.35, 1, t)), 0.012)[0] for t in [i / 12 for i in range(13)]], lambda t: 0.007 + 0.02 * sin(PI * smooth(0.35, 1, t)) ** 1, 6, 1, 0.5))
put('dress', 'cream', [ball(0.011, 10, 6, 1, 1, 0.6, facing(*on(B, BX, BZ, y, 0.045, 0.014))) for y in (0.1, 0.16, 0.22)])
shoulders(0.088, 'shell', 'cream', x0=0.17, y0=0.565)
put('body', 'rubber', lathe([(0, 0.58), (0.09, 0.6), (0.075, 0.65), (0.075, 0.76), (0, 0.77)], 22, sub=1)); put('body', 'cream', [torus(0.079, 0.01, 24, 6, M=T(0, y, 0)) for y in (0.665, 0.7)])
# the sash of film, shoulder to hip and round his back; a gold star pinned on it; a bow tie
def sash(u, v): a = u * 2 * PI; y = 0.33 + 0.2 * sin(a) + (v - 0.5) * 0.09; r = r_at(B, y) + 0.0145 / 0.9; return (sin(a) * r * BX, y, cos(a) * r * BZ)
o = grid(56, 3, sash); [setattr(l, 'uv', (l.uv[0] * 3, l.uv[1])) for l in o.data.uv_layers.active.data]; put('dress', 'film', o, 'keep')
star = [((0.062 if i % 2 == 0 else 0.026) * sin(i * PI / 5), (0.062 if i % 2 == 0 else 0.026) * cos(i * PI / 5)) for i in range(10)]; put('dress', 'gem', plate(star[::-1], 0.022, 0.006, 1, facing(*on(B, BX, BZ, 0.46, -0.5, 0.02))))
put('dress', 'silk', [thick(grid(6, 6, lambda u, v: (s * (0.008 + 0.095 * v), 0.62 + (u - 0.5) * (0.03 + 0.07 * v), 0.15 + 0.014 * cos((u - 0.5) * 9) * (1 - v * 0.4) - 0.03 * v * v)), 0.012, 0) for s in (1, -1)]); put('dress', 'silk', box(0.034, 0.042, 0.036, 0.01, 2, T(0, 0.62, 0.152))); put('dress', 'shell', box(0.05, 0.04, 0.08, 0.012, 1, T(0, 0.61, 0.11)))
# --- the camera: a leather-dark body in a gold frame
put('head', 'shell', box(0.3, 0.36, 0.5, 0.045, 4, T(0, 0.18, 0))); put('head', 'cream', [box(0.012, 0.27, 0.38, 0.004, 1, T(s * 0.15, 0.18, -0.02)) for s in (1, -1)]); put('head', 'cover', [box(0.012, 0.23, 0.34, 0.004, 1, T(s * 0.153, 0.18, -0.02)) for s in (1, -1)] + [box(0.22, 0.26, 0.012, 0.004, 1, T(0, 0.18, -0.25))])
put('head', 'cream', [box(0.006, 0.01, 0.12, 0.002, 1, T(s * 0.16, 0.1 + i * 0.028, -0.11)) for s in (1, -1) for i in range(4)] + [lathe([(0.009, -0.003), (0.009, 0.003), (0.005, 0.006), (0, 0.006)], 8, sub=1, M=T(s * 0.156, 0.18 + a * 0.12, -0.02 + b * 0.175) @ RZ(-s * PI / 2)) for s in (1, -1) for a in (-1, 1) for b in (-1, 1)])
L = T(0, 0.18, 0) @ X90      # +y runs forward out of the lens
put('head', 'cover', [lathe([(0, 0.2), (0.155, 0.2), (0.155, 0.3), (0.135, 0.305), (0.135, 0.36), (0.15, 0.365), (0.156, 0.43), (0.144, 0.43), (0.122, 0.39), (0, 0.385)], 36, sub=1, M=L)] + [box(0.012, 0.06, 0.02, 0.002, 1, L @ RY(i / 24 * 2 * PI) @ T(0, 0.332, 0.133) @ RZ(0)) for i in range(24)]); put('head', 'shell', [torus(r, 0.008, 36, 6, M=L @ T(0, y, 0)) for r, y in ((0.157, 0.275), (0.136, 0.309), (0.153, 0.395))]); put('head', 'glass', lathe([(0.0, 0.392), (0.11, 0.39), (0.124, 0.386), (0, 0.38)][::-1], 30, sub=1, M=L))
for y, a, w in ((0.345, -0.5, 0.3), (0.015, 0.5, 0.3)): put('head', 'cover', box(w, 0.008, 0.11, 0.003, 1, T(0, y, 0.455) @ RX(a))); put('head', 'cream', cyl(0.006, 0.006, w, 8, 0, T(0, y - 0.024 * (1 if a < 0 else -1), 0.41) @ RZ(PI / 2)))
for s in (1, -1): put('head', 'cover', box(0.008, 0.2, 0.09, 0.003, 1, T(s * 0.172, 0.18, 0.452) @ RY(s * 0.5)))
put('head', 'cover', [box(0.075, 0.075, 0.3, 0.012, 2, T(-0.187, 0.29, -0.02)), box(0.06, 0.07, 0.3, 0.012, 2, T(0, 0.38, -0.05)), box(0.05, 0.05, 0.08, 0.01, 1, T(0, 0.02, -0.02))]); put('head', 'rubber', [lathe([(0.03, 0), (0.036, 0.02), (0.05, 0.07), (0.044, 0.07), (0, 0.03)], 20, sub=1, M=T(-0.187, 0.29, -0.16) @ RX(-PI / 2))]); put('head', 'cream', torus(0.032, 0.006, 20, 5, M=T(-0.187, 0.29, 0.13) @ X90)); put('head', 'glass', ball(0.03, 14, 8, 1, 1, 0.4, T(-0.187, 0.29, 0.13)))
node('rec', 'head', (0.105, 0.325, 0.25)); put('rec', 'rec', ball(0.02, 12, 8))
node('crank', 'head', (0.165, 0.2, 0.06)); put('crank', 'shell', [cyl(0.032, 0.032, 0.03, 18, 0.004, RZ(PI / 2)), box(0.012, 0.11, 0.02, 0.004, 1, T(0.014, 0.05, 0))]); put('crank', 'cover', cyl(0.014, 0.012, 0.055, 12, 0.003, T(0.042, 0.1, 0) @ RZ(PI / 2)))
# the reels, five holes in each side, wound with film
def side(r, x):
    V, F, n, rr = [], [], 60, lambda a: (r * 0.6, r * 0.24)
    o = plate([(r * cos(i / 40 * 2 * PI), r * sin(i / 40 * 2 * PI)) for i in range(40)], 0.012, 0.003, 1)
    for i in range(5): a = i / 5 * 2 * PI; cut(o, cyl(r * 0.23, r * 0.23, 0.1, 18, 0, T(sin(a) * r * 0.58, cos(a) * r * 0.58, 0) @ X90))
    return xf(o, T(x, 0, 0) @ RY(PI / 2))
node('reels', 'head', (0, 0.38, -0.05)); put('reels', 'cover', [box(0.03, 0.24, 0.04, 0.008, 1, T(0, 0.08, 0.165)), box(0.03, 0.3, 0.04, 0.008, 1, T(0, 0.11, -0.175))])
for k, r, y, z in ((0, 0.18, 0.15, 0.165), (1, 0.215, 0.23, -0.175)): n = 'reel%d' % k; node(n, 'reels', (0, y, z)); put(n, 'shell', [side(r, 0.048), side(r, -0.048)]); put(n, 'rubber', cyl(r * 0.8, r * 0.8, 0.088, 32, 0, RZ(PI / 2))); put(n, 'cream', [cyl(0.026, 0.026, 0.14, 14, 0.004, RZ(PI / 2)), torus(r, 0.007, 36, 5, M=T(0.048, 0, 0) @ RZ(PI / 2)), torus(r, 0.007, 36, 5, M=T(-0.048, 0, 0) @ RZ(PI / 2))])
# --- limbs of a statuette, black gloves' cuffs, spats
arms(0.088, (0.064, 0.052), 0.052, (0.062, 0.044), ('shell', 'shell', 'cover'), 'cream'); both('Elbow', 'cream', [ball(0.01, 8, 6, 1, 1, 0.6, T(0.0, y, 0.056) ) for y in (-0.2, -0.17)])
legs(0.082, (0.092, 0.068), 0.064, (0.074, 0.05), ('shell', 'shell'), None); both('Knee', 'cream', dome(0.05, 1.2, 0, 18, 5, T(0, 0, 0.035) @ X90))
boots(0.088, 0.085, 0.17, 0.05, 0.15, 0.062, 'cover', 'rubber', 'cream'); both('Foot', 'cream', [lathe([(0.066, 0.075), (0.072, 0.1), (0.066, 0.158), (0.06, 0.16), (0, 0.15)][::-1], 22, sub=1, M=T(0, -ANKLE, 0))])
# --- the cape: a stand-up collar and velvet to his calves
def cape(u, v): q = u * 2 - 1; a = PI + q * 1.2; w = 0.03 * cos(q * 17) * min(1, v * 1.6); r = 0.215 + 0.17 * v + w; return (sin(a) * r * 1.12, 0.6 - 0.05 * q * q - 1.02 * v, cos(a) * r * 0.95 - 0.02)
cloth('cape', 'velvet', 26, 12, cape, gap=0.03, swing=0.7)
put('body', 'silk', thick(grid(26, 5, lambda u, v: (sin(PI + (u * 2 - 1) * 1.7) * (0.215 + 0.04 * v) * 1.12, 0.585 - 0.05 * (u * 2 - 1) ** 2 + 0.17 * v * (1 - 0.35 * abs(u * 2 - 1) ** 3), cos(PI + (u * 2 - 1) * 1.7) * (0.215 + 0.04 * v) * 0.95 - 0.02)), 0.014, 0)); put('dress', 'cream', [tube([(s * 0.235, 0.555, 0.0), (s * 0.18, 0.55, 0.15), (s * 0.06, 0.53, 0.2)], 0.008, 6) for s in (1, -1)])
save('sunset_studio')
