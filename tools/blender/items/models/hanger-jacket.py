# A youth L denim-cut jacket (0.48 m across the chest, 0.55 m long, long sleeves hanging at its sides, a collar,
# five buttons down the front and two chest pockets) on a 14 in hanger.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
from garment_lib import *
reset()
hanger(); H = [o for o in bpy.context.scene.objects if o.type == 'MESH']; names = {o.name for o in H}
cloth = mat('cloth', (0.85, 0.85, 0.85), rough=0.95)
seam = mat('rib', (0.7, 0.7, 0.7), rough=1.0)
btn = mat('button', (0.78, 0.62, 0.3), metal=0.9, rough=0.35)
top = -HOOK_H - 0.004
sh = top - SLOPE * 0.95
half = 0.24
body = [(-0.08, top), (-0.2, sh + 0.005), (-half, sh - 0.05), (-half, top - 0.55), (half, top - 0.55), (half, sh - 0.05), (0.2, sh + 0.005), (0.08, top), (0.0, top - 0.09)]
flat(body, 0.03, cloth)
# sleeves: from the shoulders down the sides to the cuffs, in front of the body a little
for s in (-1, 1):
    sl = [(s * 0.2, sh + 0.005), (s * 0.275, sh - 0.03), (s * 0.29, top - 0.66), (s * 0.215, top - 0.66), (s * 0.205, sh - 0.12)]
    flat(sl, 0.028, cloth, y=-0.012)
    box((0.078, 0.03, 0.04), loc=(s * 0.2525, -0.012, top - 0.64), m=seam)            # cuff
    box((0.085, 0.006, 0.075), loc=(s * 0.11, -0.017, top - 0.2), m=seam)            # chest pocket
    cyl(0.007, 0.004, loc=(s * 0.11, -0.021, top - 0.175), m=btn, rot=(math.pi / 2, 0, 0), verts=10)
    # the collar, turned down either side of the neck
    flat([(s * 0.07, top + 0.004), (s * 0.16, sh + 0.0), (s * 0.12, top - 0.07), (s * 0.02, top - 0.085)], 0.012, seam, y=-0.018)
box((0.02, 0.006, 0.45), loc=(0, -0.017, top - 0.32), m=seam)                         # the placket
for k in range(5): cyl(0.008, 0.004, loc=(0, -0.021, top - 0.13 - k * 0.095), m=btn, rot=(math.pi / 2, 0, 0), verts=10)
box((2 * half, 0.032, 0.05), loc=(0, 0, top - 0.525), m=mat('hem', (0.7, 0.7, 0.7), rough=1.0))                       # waistband
G = objs_after(names)
export_named('hanger-jacket', H, G)
