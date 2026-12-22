# Race Car: a formula nose for a chest, slicks on axles through his shoulders, a jet fan, a rear wing on swan necks.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
H = [(0, 0.0), (0.17, 0.0), (0.22, 0.06), (0.25, 0.16), (0.255, 0.27), (0.23, 0.38), (0.16, 0.46), (0.07, 0.49), (0, 0.495)]; HX, HZ = 0.98, 1.32
C = [(0, 0.02), (0.13, 0.03), (0.17, 0.12), (0.22, 0.28), (0.25, 0.42), (0.23, 0.53), (0.14, 0.62), (0, 0.65)]
e = lambda x, k=0.75: math.copysign(abs(x) ** k, x)
trunk(C, 1.02, 0.86, slot='shell', hips='cover', belt='amber', seams=(0.13,)); shoulders(0.07, 'cover', 'amber', y0=0.55, r0=0.085)
arms(0.07, (0.05, 0.046), 0.052, (0.074, 0.056), ('joint', 'joint', 'shell')); legs(0.075, (0.074, 0.064), 0.066, (0.072, 0.09), ('joint', 'shell'), 'cream')
boots(0.1, 0.09, 0.2, 0.06, 0.15, 0.092, 'cream', trim='amber')
def foil(span, chord, th, camber, M): return grid(20, 1, lambda u, v: ((v - 0.5) * span, sin(u * 2 * PI) * th * (0.55 + 0.45 * cos(u * 2 * PI)) + camber * cos(u * 2 * PI) ** 2, cos(u * 2 * PI) * chord / 2), True, M)
def wing(slot, span, chord, th, camber, M, on='body'): o = foil(span, chord, th, camber, M); mod(o, 'SOLIDIFY', thickness=0.003, offset=0); put(on, slot, o)
# the nose, white-tipped, with a two-piece front wing, end plates and a number disc
def nose(z0, z1, end):
    def f(u, v):
        a, q = u * 2 * PI, z0 + (z1 - z0) * v; k = (1 - q) ** 0.62; r = 0 if end and v > 0.999 else 1
        return (e(sin(a)) * 0.17 * (0.3 + 0.7 * k) * r, 0.36 - 0.13 * q + e(cos(a)) * 0.13 * (0.22 + 0.78 * k) * r, 0.08 + 0.36 * q)
    return grid(26, 9, f, True)
node('nose', 'body')
put('nose', 'shell', nose(0, 0.72, False)); put('nose', 'cream', nose(0.715, 1, True)); put('nose', 'seam', tube([(e(sin(a)) * 0.0985, 0.265 + e(cos(a)) * 0.0745, 0.339) for a in [i / 20 * 2 * PI for i in range(21)]], 0.0035, 5, 1))
wing('cover', 0.38, 0.09, 0.009, 0.01, T(0, 0.2, 0.41), 'nose'); wing('amber', 0.37, 0.05, 0.006, 0.008, T(0, 0.226, 0.375) @ RX(0.4), 'nose')
put('nose', 'amber', [plate([(-0.055, -0.03), (0.06, -0.03), (0.06, 0.005), (0.02, 0.035), (-0.05, 0.03)], 0.01, 0.003, 1, T(s * 0.188, 0.215, 0.4) @ RY(-PI / 2)) for s in (1, -1)]); put('nose', 'cover', [box(0.014, 0.05, 0.04, 0.004, 1, T(s * 0.045, 0.215, 0.39)) for s in (1, -1)])
D = T(0, 0.485, 0.24) @ RX(-0.5 + PI / 2)      # the jet fan in its duct, behind it the dark throat
put('nose', 'chrome', torus(0.085, 0.018, 32, 10, M=D)); put('nose', 'joint', lathe([(0, -0.09), (0.082, -0.09), (0.09, 0), (0.078, 0.004), (0.074, -0.03), (0, -0.034)], 28, sub=1, M=D))
node('fan', 'body', tuple(D @ Vector((0, 0, 0)))); FR = RX(-0.5 + PI / 2); put('fan', 'chrome', [lathe([(0, -0.04), (0.02, -0.036), (0.022, 0), (0.012, 0.02), (0, 0.028)], 16, M=FR)])
for i in range(11): put('fan', 'amber', thick(grid(2, 3, lambda u, v: ((0.012 + 0.064 * v) * sin((u - 0.5) * (0.9 - 0.4 * v)), (u - 0.5) * 0.026, (0.012 + 0.064 * v) * cos((u - 0.5) * (0.9 - 0.4 * v))), False, FR @ RY(i * 2 * PI / 11)), 0.002))
node('spoiler', 'body')      # his rear wing: it draws in
# side pods with intakes and exhausts, louvres on the engine cover, a driver's belt and a jack point
for s in (1, -1):
    put('nose', 'shell', soft(box(0.09, 0.15, 0.2, 0.02, 1, T(s * 0.2, 0.28, 0.0) @ RY(-s * 0.12)))); put('nose', 'joint', box(0.055, 0.1, 0.02, 0.012, 2, T(s * 0.212, 0.285, 0.092) @ RY(-s * 0.12)))
    put('nose', 'chrome', tube([(s * 0.17, 0.2, 0.06), (s * 0.235, 0.15, 0.0), (s * 0.215, 0.15, -0.14), (s * 0.165, 0.2, -0.29)], lambda t: 0.024 + 0.006 * smooth(0.85, 1, t), 14)); put('nose', 'joint', ball(0.024, 14, 8, 1, 0.3, 1, T(s * 0.165, 0.2, -0.29) @ RX(-1.2)))
    node('jet' + 'LR'[s > 0], 'nose', (s * 0.163, 0.202, -0.292)); put('jet' + 'LR'[s > 0], 'jet', weld(grid(12, 7, lambda u, v: (sin(u * 2 * PI) * 0.022 * math.sqrt(1 - v) * (1 + v), v * 0.17, cos(u * 2 * PI) * 0.022 * math.sqrt(1 - v) * (1 + v)), True, RZ(s * 0.3) @ RX(-1.2))), 'keep')
    put('spoiler', 'cover', tube([(s * 0.09, 0.36, -0.15), (s * 0.1, 0.5, -0.36), (s * 0.11, 0.8, -0.44), (s * 0.11, 0.785, -0.5)], lambda t: 0.019 - 0.004 * t, 10, 5, 0.7))      # swan necks
    put('spoiler', 'amber', plate([(-0.17, -0.11), (0.1, -0.11), (0.15, -0.02), (0.15, 0.09), (-0.15, 0.09), (-0.17, 0.05)], 0.014, 0.004, 2, T(s * 0.435, 0.8, -0.53) @ RY(-PI / 2 if s < 0 else -PI / 2)))
    for k in range(3): put('spoiler', 'cover', box(0.004, 0.012, 0.12, 0.0015, 1, T(s * 0.443, 0.75 + k * 0.03, -0.55)))
wing('cover', 0.87, 0.2, 0.018, 0.025, T(0, 0.78, -0.5) @ RX(0.16), 'spoiler'); wing('shell', 0.87, 0.09, 0.01, 0.016, T(0, 0.85, -0.6) @ RX(0.55), 'spoiler')
for k in range(4): put('body', 'seam', box(0.13, 0.008, 0.02, 0.002, 1, T(0, 0.3 + k * 0.04, -0.178 - 0.012 * k)))
put('body', 'cover', box(0.075, 0.12, 0.05, 0.01, 2, T(0, 0.2, -0.165))); node('rain', 'body', (0, 0.2, -0.187)); put('rain', 'rain', box(0.05, 0.09, 0.02, 0.006, 1))
# slicks: tread shoulders, a yellow band, a five-spoke rim with a wheel nut, a disc behind it
def wheel(n, r, w):
    Q = RZ(-PI / 2); P = lambda slot, o: put(n, slot, o)
    P('tyre', lathe([(r * 0.62, -w), (r * 0.86, -w * 1.04), (r * 0.95, -w), (r, -w * 0.72), (r, w * 0.72), (r * 0.95, w), (r * 0.86, w * 1.04), (r * 0.62, w), (r * 0.62, -w)], 32, sub=1, M=Q)); P('amber', [torus(r * 0.8, r * 0.03, 30, 5, M=Q @ T(0, s * w * 1.0, 0)) for s in (1, -1)])
    P('joint', lathe([(0, -w * 0.45), (r * 0.64, -w * 0.45), (r * 0.64, w * 0.45), (0, w * 0.45)], 24, sub=1, M=Q)); P('chrome', [torus(r * 0.6, r * 0.04, 26, 5, M=Q @ T(0, s * w * 0.8, 0)) for s in (1, -1)] + [lathe([(0, -w * 1.1), (r * 0.12, -w * 1.1), (r * 0.17, -w * 0.7), (r * 0.17, w * 0.7), (r * 0.12, w * 1.1), (0, w * 1.1)], 6, sub=1, M=Q)])
    for s in (1, -1):
        for i in range(5): P('chrome', box(r * 0.13, w * 0.3, r * 0.52, r * 0.02, 1, Q @ T(0, s * w * 0.66, 0) @ RY(i * PI * 0.4) @ T(0, 0, r * 0.36)))
wheel(pair('tyre', 'body', (0.435, SH[1], 0)), 0.145, 0.05); wheel(pair('roll', 'Foot', (0.115, -ANKLE + 0.066, -0.09)), 0.062, 0.022); both('Foot', 'chrome', cyl(0.011, 0.011, 0.14, 10, 0.002, T(0.06, -ANKLE + 0.066, -0.09) @ RZ(PI / 2)))
for s in (1, -1): put('body', 'chrome', cyl(0.018, 0.018, 0.2, 12, 0.003, T(s * 0.37, SH[1], 0) @ RZ(PI / 2)))
# the helmet: visor opening, stripe, vents, chin bar, a spoiler
put('head', 'shell', lathe(H, 40, HX, HZ)); put('head', 'cream', patch(H, HX, HZ, 0.225, 0.122, 1.26, lift=0.007, n=22, m=10)); put('head', 'glass', patch(H, HX, HZ, 0.225, 0.1, 1.12, lift=0.0105, n=22, m=10))
L = [lathe([(max(0, r + 0.0022) if 0 < i < len(H) - 1 else 0, y) for i, (r, y) in enumerate(H)], 40, HX, HZ)]; b = bmesh.new(); b.from_mesh(L[0].data)      # the white stripe is the shell itself, a hair proud, cut to a band
for x, n in ((0.055, 1), (-0.055, -1)): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(x, 0, 0), plane_no=(n, 0, 0), clear_outer=True)
bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0.36, 0), plane_no=(0, -1, 0), clear_outer=True); b.to_mesh(L[0].data); b.free(); put('head', 'cream', thick(L[0], 0.006, 0))
put('head', 'cover', [thick(foil(0.3, 0.12, 0.012, 0.015, T(0, 0.41, -0.29) @ RX(0.35)), 0.003), box(0.02, 0.06, 0.07, 0.004, 1, T(0.08, 0.38, -0.27)), box(0.02, 0.06, 0.07, 0.004, 1, T(-0.08, 0.38, -0.27))])
p, n = on(H, HX, HZ, 0.06, 0); put('head', 'cover', box(0.15, 0.045, 0.04, 0.012, 2, facing(p, n))); put('head', 'joint', [box(0.028, 0.02, 0.012, 0.003, 1, facing(p, n) @ T(x, 0, 0.02)) for x in (-0.045, 0, 0.045)])
for s in (1, -1): p, n = on(H, HX, HZ, 0.235, s * PI / 2 * 0.98); put('head', 'chrome', lathe([(0, -0.03), (0.03, -0.02), (0.032, 0.006), (0.024, 0.012), (0, 0.012)], 18, sub=1, M=facing(p, n) @ RX(PI / 2)))
save('cobalt_racer', real=('cover', 'tyre'))
