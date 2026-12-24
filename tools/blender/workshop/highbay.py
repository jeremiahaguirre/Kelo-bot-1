# Kelo-1 - the garage hall's high-bay lamp (CC0, own work): a round LED high bay as sold in 200 W sizes: 0.33 m across, 0.18 m high without
# its hook (typical published size 330 x 175 mm; the shape est.), on a chain under the roof beam.
#   blender -b -P tools/blender/workshop/highbay.py  ->  assets/models/workshop/highbay.glb
# Metres, the origin where the chain hangs from the beam; it hangs down (y below 0).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

reset()
black, alu, steel, lens = mat('shop_dark', (0.141, 0.157, 0.176), .4, .5), mat('machined_iron', (0.604, 0.631, 0.659), .7, .45), mat('steel', (0.722, 0.745, 0.769), .8, .35), mat('lamp_lens', (0.945, 0.961, 1.000), 0, .5)
n = [0]
def t(p0, p1, r0, m, r1=None, seg=24, cap=True):
    n[0] += 1; return tube('s%d' % n[0], p0, p1, r0, r1, m, None, seg, cap)
def ring(y, r, th, m, seg=10, flat=True):
    """a chain link's or hook's round, in the x or the z plane"""
    pts = [(r * math.cos(a * 2 * math.pi / seg), y + r * 1.5 * math.sin(a * 2 * math.pi / seg)) for a in range(seg + 1)]
    for (a, b), (c, d) in zip(pts, pts[1:]): t((a, b, 0) if flat else (0, b, a), (c, d, 0) if flat else (0, d, c), th, m, seg=4, cap=False)
CHAIN = .30
t((0, 0, 0), (0, -.012, 0), .035, steel); t((0, -.010, 0), (0, -.03, 0), .008, steel, seg=8)
for i in range(7): ring(-.045 - i * .0375, .012, .0035, steel, 6, i % 2 == 0)
y = -CHAIN
t((0, y + .012, 0), (0, y - .035, 0), .009, steel, seg=10)                                            # the hook's shank
t((0, y - .03, 0), (0, y - .095, 0), .062, black, .075, 28); t((0, y - .095, 0), (0, y - .102, 0), .075, black, .15, 28)   # the driver, the shoulder
for i in range(24):                                                                                  # the heat sink's fins
    a = i * math.pi / 12; c, s = math.cos(a), math.sin(a); o = box('f%d' % i, 0, 0, 0, .085, .036, .004, black); o.rotation_euler = (0, 0, a); o.location = B(c * .115, y - .115, -s * .115)
t((0, y - .100, 0), (0, y - .150, 0), .158, black, .165, 28); t((0, y - .150, 0), (0, y - .172, 0), .165, alu, .165, 28)
t((0, y - .170, 0), (0, y - .178, 0), .148, lens, .140, 28)
bpy.context.view_layer.update()
G = {}
for o in bpy.context.scene.objects:
    if o.type == 'MESH': G.setdefault(o.data.materials[0].name, []).append(o)
for objs in G.values():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
export('highbay')
