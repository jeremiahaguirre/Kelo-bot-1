# A youth 14 full wetsuit (3/2 mm): 0.40 m across the chest, 1.28 m from the neck to the ankle cuffs (est., from
# youth size charts for a 1.55-1.6 m wearer), long arms and legs, a coloured chest panel, on a 14 in hanger.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
from garment_lib import *
reset()
hanger(); H = [o for o in bpy.context.scene.objects if o.type == 'MESH']; names = {o.name for o in H}
neo = mat('neoprene', (0.06, 0.06, 0.07), rough=0.7)
panel = mat('cloth', (0.85, 0.85, 0.85), rough=0.7)       # the chest panel takes the item's colour
top = -HOOK_H - 0.004
sh = top - SLOPE * 0.95
half = 0.2
hip = top - 0.62
body = [(-0.06, top), (-0.17, sh + 0.01), (-half, sh - 0.06), (-0.19, hip), (-0.2, top - 1.28), (-0.05, top - 1.28), (-0.02, hip - 0.12),
        (0.02, hip - 0.12), (0.05, top - 1.28), (0.2, top - 1.28), (0.19, hip), (half, sh - 0.06), (0.17, sh + 0.01), (0.06, top), (0.0, top - 0.03)]
flat(body, 0.03, neo)
for s in (-1, 1):
    flat([(s * 0.17, sh + 0.01), (s * 0.24, sh - 0.04), (s * 0.26, top - 0.74), (s * 0.2, top - 0.74), (s * 0.19, sh - 0.12)], 0.026, neo, y=-0.01)
flat([(-0.19, sh - 0.07), (0.19, sh - 0.07), (0.19, sh - 0.2), (-0.19, sh - 0.26)], 0.006, panel, y=-0.018)
box((0.09, 0.006, 0.035), loc=(0, -0.019, top - 0.03), m=mat('hem', (0.2, 0.2, 0.22), rough=0.8))   # neck seal
G = objs_after(names)
export_named('hanger-wetsuit', H, G)
