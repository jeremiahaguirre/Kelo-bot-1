# A youth L T-shirt (0.46 m across the chest, 0.56 m long from the neck, short sleeves) on a 14 in hanger.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
from garment_lib import *
reset()
hanger(); H = [o for o in bpy.context.scene.objects if o.type == 'MESH']; names = {o.name for o in H}
cloth = mat('cloth', (0.85, 0.85, 0.85), rough=1.0)
top = -HOOK_H - 0.004                 # the neck sits on the hanger's middle
sh = top - SLOPE * 0.95               # the shoulder ends follow the arms down
half = 0.23
pts = [(-0.075, top), (-0.17, sh + 0.01), (-0.30, sh - 0.075), (-0.255, sh - 0.165), (-half, sh - 0.12),
       (-half, top - 0.56), (half, top - 0.56), (half, sh - 0.12), (0.255, sh - 0.165), (0.30, sh - 0.075),
       (0.17, sh + 0.01), (0.075, top), (0.0, top - 0.06)]
flat(pts, 0.018, cloth)
# a ribbed collar and a hem band, a shade darker
rib = mat('rib', (0.7, 0.7, 0.7), rough=1.0)
torus(0.075, 0.006, loc=(0, 0, top - 0.02), m=rib, rot=(0, 0, 0), maj=20, mn=5).scale = (1, 0.3, 1)
box((2 * half, 0.02, 0.018), loc=(0, 0, top - 0.551), m=mat('hem', (0.7, 0.7, 0.7), rough=1.0))
G = objs_after(names)
export_named('hanger-tee', H, G)
