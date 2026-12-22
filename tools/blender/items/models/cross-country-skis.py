# A pair of classic cross-country skis: Fischer Twin Skin, 197 cm, 41-44-44 mm (sport-conrad.com), with NNN bindings, and a
# pair of poles, 1.5 m (est., about 0.85 x his 1.75 m), laid together the way they are strapped to carry.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
blue = mat('top', (0.08, 0.28, 0.62), rough=0.25)
white = mat('deco', (0.93, 0.94, 0.95), rough=0.3)
base = mat('base', (0.07, 0.07, 0.08), rough=0.4)
black = mat('binding', (0.1, 0.1, 0.11), rough=0.5)
steel = mat('steel', (0.75, 0.75, 0.78), metal=1.0, rough=0.3)
cork = mat('cork', (0.66, 0.46, 0.28), rough=0.9)
L = 1.97
def ski(y):
    N = 40; top = []; bot = []
    for i in range(N + 1):
        u = i / N; x = -L / 2 + u * L
        w = 0.022 if u > 0.3 else 0.022 - (0.3 - u) * 0.005
        if u > 0.93: w *= max(0.12, math.sqrt(max(0, 1 - ((u - 0.93) / 0.07) ** 2)))   # the tip
        if u < 0.02: w *= 0.85 + 7.5 * u
        z = 0.012 * math.sin(math.pi * min(1, u / 0.86))                                # camber
        if u > 0.86: z = 0.085 * ((u - 0.86) / 0.14) ** 2
        t = 0.007 + 0.013 * math.sin(math.pi * min(1, u / 0.95))
        bot.append((x, w, z)); top.append((x, w * 0.92, z + t))
    for m, rows, flip in ((blue, top, False), (base, bot, True)):
        vs = []; fs = []
        for x, w, z in rows: vs += [(x, y - w, z), (x, y + w, z)]
        for i in range(N): f = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1); fs.append(f[::-1] if flip else f)
        me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    vs = []; fs = []
    for (x, w, z), (_, w2, z2) in zip(bot, top): vs += [(x, y - w, z), (x, y - w2, z2), (x, y + w, z), (x, y + w2, z2)]
    for i in range(N): a = 4 * i; fs += [(a, a + 4, a + 5, a + 1), (a + 2, a + 3, a + 7, a + 6)]
    fs += [(0, 1, 3, 2), (4 * N, 4 * N + 2, 4 * N + 3, 4 * N + 1)]
    me = bpy.data.meshes.new('e'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('e', me); bpy.context.collection.objects.link(o); o.data.materials.append(white)
    box((0.3, 0.036, 0.004), loc=(-0.05, y, 0.034), m=black); box((0.055, 0.04, 0.02), loc=(0.08, y, 0.043), m=black, bevel=0.004)
    strut((0.09, y - 0.024, 0.05), (0.09, y + 0.024, 0.05), 0.0025, steel); box((0.06, 0.038, 0.01), loc=(-0.18, y, 0.04), m=black, bevel=0.002)
ski(-0.027); ski(0.027)
def pole(y):
    strut((-0.9, y, 0.045), (0.46, y, 0.045), 0.005, white, r2=0.008); strut((-0.93, y, 0.045), (-0.9, y, 0.045), 0.002, steel, r2=0.004)
    strut((0.42, y, 0.045), (0.57, y, 0.045), 0.0135, cork, verts=10, r2=0.0155); sphere(0.0165, loc=(0.57, y, 0.045), m=black, seg=10, rings=6)
    cyl(0.026, 0.006, loc=(-0.87, y, 0.045), m=black, rot=(0, math.pi / 2, 0), verts=12)
    torus(0.05, 0.002, loc=(0.51, y, 0.045), m=black, rot=(math.pi / 2, 0, 0), maj=16, mn=4)
pole(-0.062); pole(0.062)
for x in (-0.55, 0.36): box((0.03, 0.15, 0.003), loc=(x, 0, 0.055), m=black); [box((0.03, 0.003, 0.05), loc=(x, s * 0.075, 0.032), m=black) for s in (-1, 1)]
export('cross-country-skis')
