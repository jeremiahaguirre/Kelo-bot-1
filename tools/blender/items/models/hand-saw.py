# Hand saw: 0.65 m overall, 0.5 m tapered steel blade with teeth, closed wooden handle.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('blade', (0.75, 0.77, 0.8), metal=1.0, rough=0.3)
wood = mat('handle', (0.6, 0.33, 0.16), rough=0.6)
# blade outline in X (length) / Z (height); toothed lower edge
pts = [(0.0, 0.135)]
N = 40
for k in range(N + 1):
    x = 0.5 * k / N
    pts.append((x, 0.0 if k % 2 == 0 else 0.006))
pts = [(0.0, 0.006)] + [(0.5 * k / N, 0.0 if k % 2 else 0.006) for k in range(N + 1)]
pts += [(0.5, 0.075), (0.0, 0.135)]
extrude_poly(pts, 0.0012, steel, rot=(math.pi / 2, 0, 0))
# handle: a closed grip with a hole, as an outline with the hole cut as a separate frame
outer = [(-0.02, 0.0), (0.03, 0.0), (0.035, 0.15), (-0.03, 0.175), (-0.15, 0.17), (-0.16, 0.12), (-0.13, 0.02), (-0.07, -0.005)]
o = extrude_poly(outer, 0.026, wood, rot=(math.pi / 2, 0, 0))
hole = extrude_poly([(-0.03, 0.04), (0.0, 0.04), (0.0, 0.13), (-0.04, 0.14), (-0.12, 0.13), (-0.11, 0.06)], 0.05, None, rot=(math.pi / 2, 0, 0))
md = o.modifiers.new('cut', 'BOOLEAN'); md.object = hole; md.operation = 'DIFFERENCE'
bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='cut')
bpy.data.objects.remove(hole)
bevel_obj(o, 0.004)
for x in (-0.005, 0.018):
    cyl(0.006, 0.03, loc=(x, 0, 0.1), m=mat('brass', (0.8, 0.65, 0.3), metal=1, rough=0.35), rot=(math.pi / 2, 0, 0), verts=10)
export('hand-saw')
