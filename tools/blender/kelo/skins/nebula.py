# Galaxy: his head is a ringed planet, planets for shoulders, moons for knees; his body is dark glass full of stars with constellations on it; a spiral galaxy turns round his waist.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skinlib import *
X90 = RX(PI / 2)
B = [(0, 0.0), (0.075, 0.005), (0.09, 0.06), (0.1, 0.14), (0.15, 0.26), (0.225, 0.38), (0.25, 0.47), (0.235, 0.55), (0.15, 0.61), (0.07, 0.645), (0, 0.65)]; BX, BZ = 1.04, 0.78
P = [(0, -0.17), (0.08, -0.165), (0.16, -0.12), (0.195, -0.06), (0.17, 0.0), (0.1, 0.05), (0, 0.06)]
def world(r, row, M=None, seg=28, rings=16):      # one of the four worlds of the picture (row 0 the big one), lying round a ball
    o = ball(r, seg, rings, M=M); y0, y1 = ((0, 0.5), (0.5, 0.75), (0.75, 1))[row]
    for l in o.data.uv_layers.active.data: l.uv = (l.uv[0], y0 + 0.004 + (y1 - y0 - 0.008) * l.uv[1])
    return o
def line(pts, at, r=0.0032, dot=0.0088):      # stars joined by a fine line, on a surface
    Q = [at(*p) for p in pts]; return [tube([a, b], r, 5, 1) for a, b in zip(Q, Q[1:])] + [ball(dot * (1.5 if i % 3 == 1 else 1), 8, 6, M=T(*q)) for i, q in enumerate(Q)]
# --- the body: a slim waist, broad at the top
put('body', 'space', lathe(B, 40, BX, BZ)); put('body', 'space', lathe(P, 34, 1.08, 0.88)); put('body', 'gold', [torus(0.098, 0.014, 30, 6, BX, 0.85, T(0, 0.055, 0)), torus(0.125, 0.008, 30, 6, 1, 1, T(0, 0.612, 0))])
onb = lambda y, a: on(B, BX, BZ, y, a, 0.004)[0]
put('body', 'led', line([(0.5, -0.95), (0.42, -0.62), (0.47, -0.3), (0.36, -0.28), (0.25, -0.5)], onb) + line([(0.52, 0.42), (0.44, 0.62), (0.34, 0.5), (0.24, 0.72)], onb) + line([(0.5, 2.3), (0.4, 2.6), (0.46, 3.0), (0.34, 3.2), (0.42, 3.7), (0.24, 3.3)], onb))
gem = facing(*on(B, BX, BZ, 0.43, 0, 0.006)); node('gem', 'body', tuple(gem @ Vector((0, 0, 0)))); G0 = gem.to_3x3().to_4x4(); put('gem', 'pink', facet(xf(lathe([(0, -0.075), (0.05, 0), (0, 0.075)], 6, sub=1), G0))); put('gem', 'gold', torus(0.064, 0.011, 26, 6, M=G0 @ X90))
shoulders(0.075, 'space', None, x0=0.17, y0=0.55, r0=0.085); put('body', 'space', lathe([(0, 0.58), (0.075, 0.6), (0.055, 0.66), (0.06, 0.76), (0, 0.78)], 22, sub=1)); put('body', 'gold', [torus(0.061, 0.009, 22, 6, M=T(0, y, 0)) for y in (0.66, 0.69)])
# --- the head: the planet, a dark face on it in a glowing rim, a pole star on top
R0 = 0.375; C = T(0, 0.33, 0); H = [(R0 * sin(PI * i / 24), 0.33 - R0 * cos(PI * i / 24)) for i in range(25)]
put('head', 'world', world(R0, 0, C @ RX(0.12), 44, 26), 'keep'); put('head', 'glass', patch(H, 1, 1, 0.35, 0.2, 0.8, 0.02, 0.006, 0.12, 24, 16))
def rimf(t): a = t * 2 * PI; x, y = cos(a), sin(a); k = (abs(x) ** 4 + abs(y) ** 4) ** -0.25; X, Y = x * k, y * k; X, Y = X * math.sqrt(1 - min(1, abs(Y)) ** 2 / 2), Y * math.sqrt(1 - min(1, abs(X)) ** 2 / 2); return on(H, 1, 1, 0.35 + Y * 0.205, X * 0.82 * (0.88 + 0.12 * Y), 0.007)[0]
put('head', 'amber', loop([rimf(i / 40) for i in range(40)], 0.0125, 6))
put('head', 'gold', lathe([(0, 0.68), (0.05, 0.69), (0.035, 0.715), (0.012, 0.73), (0.01, 0.8), (0, 0.8)], 18, sub=1)); node('pole', 'head', (0, 0.83, 0)); put('pole', 'led', [facet(xf(lathe([(0, -0.085 * k), (0.017, 0), (0, 0.085 * k)], 4, sub=1), M)) for k, M in ((1, Matrix()), (1, RZ(PI / 2)), (1, X90), (0.6, RZ(PI / 4)), (0.6, RZ(-PI / 4)))])
# the ring: a wide flat band of dust and ice
def ringband(r0, r1, seg=72): return grid(seg, 1, lambda u, v: (sin(u * 2 * PI) * (r0 + (r1 - r0) * v), 0, cos(u * 2 * PI) * (r0 + (r1 - r0) * v)))
node('ring', 'head', (0, 0.33, 0)); put('ring', 'dust', ringband(0.47, 0.87), 'keep')
# the galaxy round his waist, a little dished
node('spiral', 'body', (0, -0.02, 0)); o = grid(40, 5, lambda u, v: (sin(u * 2 * PI) * (0.13 + 0.61 * v), 0.02 * cos(v * 3), cos(u * 2 * PI) * (0.13 + 0.61 * v)))
for l, c in zip(o.data.uv_layers.active.data, [o.data.vertices[lp.vertex_index].co for lp in o.data.loops]): l.uv = (0.5 + c.x / 1.5, 0.5 + c.z / 1.5)
put('spiral', 'swirl', o, 'keep')
for i, (r, s, row) in enumerate(((0.66, 0.052, 1), (0.6, 0.036, 2), (0.74, 0.03, 1))): node('moon%d' % i, 'body', (0, (0.52, 0.2, 0.86)[i], 0)); put('moon%d' % i, 'world', world(s, row, T(r, 0, 0), 16, 10), 'keep')
# --- arms: a blue world on the right shoulder, a red one with a ring of its own on the left
both('Arm', 'space', [ball(0.078, 20, 12), capsule(0.062, 0.05, UPPER - 0.01, -0.01, 0.006, 20)]); put(node('earth', 'rArm'), 'world', world(0.142, 1, T(0.045, 0.045, 0) @ RZ(-0.4), 30, 18), 'keep'); put(node('mars', 'lArm'), 'world', world(0.142, 2, T(-0.045, 0.045, 0) @ RZ(0.4), 30, 18), 'keep')      # (parts of their own: what is put on the right arm is mirrored onto the left one, and the blue world stood inside the red one)
both('Arm', 'gold', [torus(0.163, 0.0075, 40, 6, M=T(0.045, 0.045, 0) @ RZ(-0.75)), torus(0.054, 0.009, 22, 6, M=T(0, -0.325, 0))]); both('Arm', 'gold', [tube([T(0.045, 0.045, 0) @ RZ(-0.75) @ Vector((0, 0, s * 0.13)), T(0.045, 0.045, 0) @ RZ(-0.75) @ Vector((0, 0, s * 0.165))], 0.008, 6, 1) for s in (1, -1)])
both('Elbow', 'gold', ball(0.054, 20, 12)); FA = [(0.047, -0.3), (0.053, -0.2), (0.063, -0.09), (0.05, -0.02)]; both('Elbow', 'space', lathe([(0, -0.302)] + FA + [(0, -0.005)], 24)); ona = lambda y, a: Vector((sin(a) * (r_at(FA, y) + 0.005), y, cos(a) * (r_at(FA, y) + 0.005)))
both('Elbow', 'led', line([(-0.09, 0.6), (-0.14, 0.1), (-0.2, 0.7), (-0.25, 0.2)], ona)); both('Elbow', 'gold', torus(0.049, 0.01, 22, 6, M=T(0, -0.288, 0))); both('Hand', 'gold', ball(0.036, 16, 10))
# --- legs of the same dark glass, a cratered moon at each knee, a comet at each heel
both('Leg', 'space', [ball(0.088, 20, 12), capsule(0.092, 0.066, THIGH - 0.01, -0.01, 0.006, 22)]); LG = [(0.066, -0.42), (0.086, -0.2), (0.092, -0.08)]; onl = lambda y, a: Vector((sin(a) * (r_at(LG, y) + 0.006), y, cos(a) * (r_at(LG, y) + 0.006))); both('Leg', 'led', line([(-0.1, 0.2), (-0.17, 0.7), (-0.23, 0.15), (-0.31, 0.5)], onl))
moon = ball(0.092, 26, 16)
for a, b, q in ((0.3, 0.4, 0.034), (1.0, -0.3, 0.03), (-0.5, -0.2, 0.038), (0.1, -0.9, 0.028), (-1.0, 0.6, 0.03), (2.4, 0.2, 0.04), (-2.2, -0.4, 0.03)):
    c = Vector((sin(a) * cos(b), sin(b), cos(a) * cos(b))) * 0.092
    for v in moon.data.vertices: d = (v.co - c).length / q; v.co *= 1 - (0.075 * max(0, 1 - d * d) - 0.035 * max(0, 1 - abs(d - 1.1) * 3))
both('Knee', 'moon', moon); SN = [(0.045, -0.42), (0.07, -0.25), (0.074, -0.12), (0.055, -0.03)]; both('Knee', 'space', lathe([(0, -0.425)] + SN + [(0, -0.01)], 26)); ons = lambda y, a: Vector((sin(a) * (r_at(SN, y) + 0.004), y, cos(a) * (r_at(SN, y) + 0.004))); both('Knee', 'led', line([(-0.14, 0.9), (-0.2, 0.3), (-0.3, 0.8), (-0.36, 0.25)], ons))
boots(0.09, 0.09, 0.17, 0.05, 0.14, 0.06, 'space', 'gold', 'gold'); both('Foot', 'gold', ball(0.052, 18, 10)); c = pair('comet', 'Foot', (0.0, 0.055 - ANKLE, -0.1)); put(c, 'led', ball(0.03, 12, 8)); put(c, 'tailfire', flame(0.36, 0.05, 0.0, 0.0, 1, 8, RX(-PI / 2 - 0.12)), 'keep')
save('nebula', real=('space',))
