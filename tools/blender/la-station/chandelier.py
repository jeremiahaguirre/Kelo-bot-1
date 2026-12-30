# The hall's chandelier: old Hollywood, a stepped crown of three tiers in bronze and brass with milk and amber glass. A design of its own, CC0.
# Size after the waiting-room chandeliers of the real station in Los Angeles (3 m across, 3 m drop: unionstationla.com fact sheet); this hall is
# 19 m wide and up to 13 m high, so 3.6 to 4.6 m across (plan.json "chandeliers": k). Used by hall.py: one model there, laid
# three times by the game (js/lastation.js laStationChandeliers).
# Drawn from the hanging point down: y 0 = the underside of the beam. Game units.
import bpy, bmesh, math
import kb
from stkit import bar
N = 16                                                      # panes round each tier
# The glass has one picture (js laStationShadePicture): its strips by v, from the top: a pane, the tray under a tier, the bowl, a tube
STRIP = {'pane': (0.0, 0.25), 'tray': (0.25, 0.5), 'bowl': (0.5, 0.75), 'tube': (0.75, 1.0)}

def skin(part, verts, faces, uvs, m):
    me = bpy.data.meshes.new('r'); bm = bmesh.new(); L = bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new(kb._g2b(*v)) for v in verts]
    for f, q in zip(faces, uvs):
        for l, t in zip(bm.faces.new([vs[i] for i in f]).loops, q):
            l[L].uv = (t[0], 1 - t[1])                       # (glTF turns v over)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('r', me); o.data.materials.append(m)
    return kb._link(o, part)

def build(part, o, k, bronze, brass, shade):
    """The chandelier hung at o (game point on the beam's underside), k times its size."""
    at = lambda r, y, a: (o[0] + k * r * math.cos(a), o[1] + k * y, o[2] + k * r * math.sin(a))
    def turn(prof, m, n=48, cx=0.0, cz=0.0, strip=None):
        """A profile [(r, y), ...] from the top down, turned round; each length of it by itself, so its edges stay sharp."""
        for (r0, y0), (r1, y1), v0, v1 in [(a, b, i / (len(prof) - 1), (i + 1) / (len(prof) - 1)) for i, (a, b) in enumerate(zip(prof, prof[1:]))]:
            v, f, t = [], [], []
            p = lambda r, y, a: (o[0] + k * (cx + r * math.cos(a)), o[1] + k * y, o[2] + k * (cz + r * math.sin(a)))
            for i in range(n):
                a = 2 * math.pi * i / n; v += [p(r0, y0, a), p(r1, y1, a)]
            for i in range(n):
                q = [i * 2, (i + 1) % n * 2, (i + 1) % n * 2 + 1, i * 2 + 1]; u0, u1 = (i * N / n) % 1, (i * N / n) % 1 + N / n
                if strip:
                    s0, s1 = STRIP[strip]; h = s1 - s0; e = 0.02; w = lambda x: s0 + e + (h - 2 * e) * x
                    uv = [(u0, w(v0)), (u1, w(v0)), (u1, w(v1)), (u0, w(v1))]
                else:
                    uv = [(0, 0)] * 4
                if r0 < 1e-6: q, uv = q[1:], uv[1:]
                elif r1 < 1e-6: q, uv = q[:3], uv[:3]
                f.append(q); t.append(uv)
            skin(part, v, f, t, m)
    def ring(r, y0, y1, d, m):
        """A flat hoop: outside r, from y0 down to y1, d thick."""
        turn([(r - d, y0), (r, y0), (r, y1), (r - d, y1), (r - d, y0)], m)
    def spoke(r0, y0, r1, y1, a, w, h, m):
        bar(part, at(r0, y0, a), at(r1, y1, a), w * k, h * k, m)
    # on the beam: a bronze shoe round its foot, two brass plates, the rod with its knuckles
    kb.box(part, 0.6 * k, 0.5 * k, 0.6 * k, o[0], o[1] + 0.13 * k, o[2], bronze)
    kb.box(part, 0.76 * k, 0.07 * k, 0.76 * k, o[0], o[1] - 0.15 * k, o[2], brass)
    turn([(0, -0.18), (0.32, -0.18), (0.32, -0.26), (0.22, -0.26), (0.22, -0.36), (0.13, -0.36), (0.13, -0.5), (0, -0.5)], bronze, 16)
    turn([(0.075, -0.45), (0.075, -5.9)], bronze, 10)
    for y in (-0.75, -1.35):
        turn([(0.07, y), (0.14, y - 0.03), (0.14, y - 0.1), (0.07, y - 0.13)], brass, 16)
    # the crown the ties hang from
    turn([(0, -1.62), (0.2, -1.62), (0.2, -1.74), (0.32, -1.74), (0.32, -1.86), (0.44, -1.86), (0.44, -1.98), (0.26, -1.98), (0.26, -2.5), (0, -2.5)], brass, 24)
    A = [2 * math.pi * i / N for i in range(N)]
    for a in A[::2]:
        spoke(0.38, -1.92, 2.78, -2.92, a, 0.06, 0.09, bronze)
    # three tiers: (outside of the hoop, its top, its foot, the panes' foot: radius and height)
    T = [(2.9, -2.85, -3.13, 2.66, -3.88), (1.98, -4.02, -4.24, 1.76, -4.84), (1.08, -4.98, -5.16, 0.9, -5.6)]
    # (a lit dish closes the top: seen from the gallery and through the roof)
    turn([(0.07, -2.86), (2.8, -2.99)], shade, 48, strip='tray')
    for i, (r, y0, y1, rb, yb) in enumerate(T):
        ring(r, y0, y1, 0.12, bronze)
        ring(r + 0.05, y0 + 0.02, y0 - 0.05, 0.16, brass); ring(r + 0.05, y1 + 0.05, y1 - 0.02, 0.16, brass)
        turn([(r - 0.05, y1), (rb, yb)], shade, 48, strip='pane')
        ring(rb + 0.05, yb + 0.03, yb - 0.06, 0.14, brass)
        nr, ny = (T[i + 1][0] - 0.05, T[i + 1][1] - 0.04) if i < 2 else (0.72, yb - 0.1)
        turn([(rb - 0.05, yb), (nr, ny)], shade, 48, strip='tray')
        for a in A if i < 2 else A[::2]:
            spoke(r + 0.0, y1 + 0.04, rb + 0.03, yb, a, 0.05, 0.09, brass)
            spoke(rb, yb - 0.03, nr - 0.04, ny - 0.02, a, 0.04, 0.06, brass)
    # stepped fins on the outside hoop, and between them milk-glass tubes in brass cups
    for j, a in enumerate(A):
        if j % 2 == 0:
            for r, h, w in ((2.86, 0.62, 0.07), (2.95, 0.42, 0.12), (3.03, 0.2, 0.18)):
                p = at(r, 0, a); kb.box(part, 0.09 * k, (h + 0.3) * k, w * k, p[0], o[1] + k * (-2.85 + (h - 0.3) / 2), p[2], brass, ry=-a)
        else:
            cx, cz = 3.02 * math.cos(a), 3.02 * math.sin(a)
            turn([(0, -3.26), (0.07, -3.2), (0.15, -2.86), (0.15, -2.78), (0, -2.78)], brass, 12, cx, cz)
            turn([(0.095, -2.8), (0.095, -2.06)], shade, 12, cx, cz, 'tube')
            turn([(0, -1.98), (0.05, -2.0), (0.12, -2.05), (0.12, -2.1), (0, -2.1)], brass, 12, cx, cz)
    # the bowl in steps, and the point under it
    ring(0.78, -5.63, -5.74, 0.12, brass)
    turn([(0.7, -5.72), (0.62, -5.9), (0.44, -6.04), (0.2, -6.1)], shade, 24, strip='bowl')
    turn([(0, -6.0), (0.24, -6.04), (0.24, -6.12), (0.15, -6.14), (0.15, -6.22), (0.08, -6.24), (0, -6.5)], brass, 16)
