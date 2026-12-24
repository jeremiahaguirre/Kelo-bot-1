# Mirrored sunglasses, open as they stand on a shop's tray: 145 mm across, lenses 58 x 46 mm, temples 140 mm (an
# ordinary adult 58-16-140 frame).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
fr = mat('shell', (0.9, 0.9, 0.92), metal=0.35, rough=0.35)
lens = mat('lens', (0.25, 0.55, 0.9), metal=0.95, rough=0.08)
pad = mat('pad', (0.92, 0.92, 0.9), rough=0.4)
W, H = 0.029, 0.023
def ring(f, n=28):       # the lens outline: a rounded wayfarer shape, wider at the top
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a)
        px = math.copysign(abs(c) ** 0.72, c) * W * (1 + 0.07 * s); pz = math.copysign(abs(s) ** 0.8, s) * H
        out.append((px * f, pz * f))
    return out
wrap = lambda px: 0.9 * px * px * 1.0        # the front curves back towards the ears
for sd in (-1, 1):
    cx = sd * 0.037
    o1, o2, l = ring(1.13), ring(0.98), ring(1.0)
    vs = []; n = len(o1)
    for d in (-0.0018, 0.0022):
        for R in (o1, o2):
            for px, pz in R: vs.append((cx + px, d + wrap(cx + px), pz + 0.026))
    fs = []
    for i in range(n):
        j = (i + 1) % n
        fs += [(i, j, n + j, n + i), (2 * n + j, 2 * n + i, 3 * n + i, 3 * n + j), (j, i, 2 * n + i, 2 * n + j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    me = bpy.data.meshes.new('rim'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('rim', me); bpy.context.collection.objects.link(o); o.data.materials.append(fr)
    vs = [(cx + px, d + wrap(cx + px) - (0.0016 if k == 'c' else 0), pz + 0.026) for d in (-0.0004, 0.0012) for k, R in (('r', l), ('c', [(0, 0)])) for px, pz in R]
    m = n + 1; fs = []
    for i in range(n):
        j = (i + 1) % n; fs += [(n, i, j), (m + n, m + j, m + i)]
    me = bpy.data.meshes.new('lens'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('lens', me); bpy.context.collection.objects.link(o); o.data.materials.append(lens)
    # hinge block, temple, the bend behind the ear
    y0 = wrap(0.070)
    box((0.006, 0.008, 0.010), loc=(sd * 0.0695, y0 + 0.003, 0.040), m=fr, bevel=0.001)
    pts = [(0.0705, y0 + 0.004, 0.040), (0.0715, 0.055, 0.039), (0.070, 0.098, 0.036), (0.067, 0.118, 0.026), (0.064, 0.142, 0.004)]
    for a, b in zip(pts, pts[1:]): strut((sd * a[0], a[1], a[2]), (sd * b[0], b[1], b[2]), 0.0024, fr, verts=8)
    for p in pts[1:]: sphere(0.0024, loc=(sd * p[0], p[1], p[2]), m=fr, seg=8, rings=4)
    sphere(0.0045, loc=(sd * 0.0085, 0.006, 0.020), m=pad, seg=8, rings=5, scale=(0.5, 0.8, 1.3))
strut((-0.0085, 0.0005, 0.034), (0.0085, 0.0005, 0.034), 0.0026, fr, verts=10)
export('mirror-sunglasses')
