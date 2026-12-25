# The full-length wall mirror by Kelo's front door (js/house.js). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/wall_mirror.py
#
# Real size (est., after the common full-length wall mirror): glass 0.50 x 1.50 m, an oak frame 45 mm wide and 28 mm deep, its joints
# mitred, a 10 mm bevelled inner lip, a back board, two hangers. In metres. Origin: the middle of the back, on the wall; front +z.
# The glass itself (material mirror_glass) is where js/house.js draws the reflection.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kb

kb.reset(1.0)
oak = kb.mat('mirror_oak', 0x9a6b3f, 0.55)
lip = kb.mat('mirror_lip', 0x7a5230, 0.6)
back = kb.mat('mirror_back', 0x5b4a3a, 0.9)
glass = kb.mat('mirror_glass', 0xb9c4c9, 0.08, 0.9)
W, H, F, D = 0.50, 1.50, 0.045, 0.028

def side(a, b, prof, m):
    """A mitred length of frame from corner a to b (glass corners, going round); prof: (out from the glass, depth) points."""
    n = len(prof); v = []
    for cx, cy in (a, b):
        sx, sy = math.copysign(1, cx), math.copysign(1, cy)
        v += [kb._g2b(cx + sx * o, cy + sy * o, z) for o, z in prof]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('f'); me.from_pydata(v, [], f); me.materials.append(m)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.holes_fill(bm, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    kb._link(bpy.data.objects.new('f', me), 'mirror')
x, y = W / 2, H / 2
C = [(-x, -y), (x, -y), (x, y), (-x, y)]
for i in range(4):
    a, b = C[i], C[(i + 1) % 4]
    side(a, b, [(0.010, 0.004), (0.010, D - 0.004), (0.016, D), (F - 0.005, D), (F, D - 0.005), (F, 0.0), (0.010, 0.0)], oak)
    side(a, b, [(0.0, 0.0125), (0.010, D - 0.006), (0.010, 0.004), (0.0, 0.004)], lip)
kb.box('mirror', W + 0.03, H + 0.03, 0.004, 0, 0, 0.002, back)
kb.box('mirror', W, H, 0.006, 0, 0, 0.009, glass)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'wall-mirror.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'wall_mirror', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
