# Cut-resistant gloves, lying flat as a pair, palms down: a seamless grey HPPE knit, the palm and the fingers' inner side
# dipped in black polyurethane, a ribbed knit wrist with a coloured edge. A person's pair is about 250 mm long (est., the
# usual size 9 knit glove; no one maker's sheet read), scaled to his hand as his nitrile gloves (240 mm) are.
# js/weldgloves.js puts them on: CUT_GLOVE there has the same numbers, change both together.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from glove_lib import *
reset()
knit = mat('knit', (0.42, 0.45, 0.48), rough=1.0); coat = mat('coat', (0.035, 0.037, 0.04), rough=0.6); rib = mat('rib', (0.36, 0.39, 0.42), rough=1.0); edge = mat('edge', (0.75, 0.24, 0.05), rough=0.9)
H, APART, FLAT, T = 0.0072, 0.094, 0.4, 0.0155
HAND = [(0.075, 0.054, T), (0.05, 0.054, T), (0.03, 0.053, T), (0.0, 0.050, T), (-0.03, 0.052, T), (-0.06, 0.054, T), (-0.083, 0.052, T), (-0.094, 0.045, T)]
def pair(side):
    o = skin(HAND, knit, 0.0058, 0.012, 0.0172, T, 0.0172, 0.078, 0.0665)
    o.data.materials.append(coat)
    bm = bmesh.new(); bm.from_mesh(o.data)             # dipped: the palm side, a clean edge along the fingers and under the wrist
    for co, no in (((0, 0, -0.001), (0, 0, 1)), ((0, -0.004, 0), (0, 1, 0))):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=0.0004, plane_co=co, plane_no=no)
    for f in bm.faces: c = f.calc_center_median(); f.material_index = 1 if c.z < -0.001 and c.y < -0.004 else 0
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free()
    rows = []
    for i in range(15): y = 0.011 + 0.056 * i / 14; k = 0.0016 * (1 if i % 2 else 0); rows.append((y, 0.0515 + 0.003 * i / 14 + k * 0.6, T + k))
    wrist = tube(rows, rib, 32); hem = tube([(0.066, 0.053, T - 0.002), (0.066, 0.0562, T + 0.002), (0.071, 0.0566, T + 0.0025), (0.075, 0.0560, T + 0.001), (0.074, 0.053, T - 0.002)], edge, 32)
    lay([o, wrist, hem], side, H, APART, FLAT)
pair(1); pair(-1)
export('cut-gloves')
