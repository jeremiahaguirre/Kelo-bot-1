# Shapes shared by LA Station's models (hall.py, line.py): faces from points, and straight bars. Game units, js/kb axes.
import bpy, bmesh, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'buildings'))
import kb

def raw(part, verts, faces, m, recalc=False):
    me = bpy.data.meshes.new('r')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new(kb._g2b(*v)) for v in verts]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('r', me)
    o.data.materials.append(m)
    return kb._link(o, part)

def bar(part, a, b, w, h, m, up=(0, 1, 0)):
    """A straight bar from a to b (game points), w wide across, h deep along `up`'s side."""
    ax = [b[i] - a[i] for i in range(3)]; l = math.sqrt(sum(c * c for c in ax)); ax = [c / l for c in ax]
    if abs(sum(ax[i] * up[i] for i in range(3))) > 0.95:
        up = (0, 0, 1)
    s = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]]
    k = math.sqrt(sum(c * c for c in s)); s = [c / k for c in s]
    u = [s[1] * ax[2] - s[2] * ax[1], s[2] * ax[0] - s[0] * ax[2], s[0] * ax[1] - s[1] * ax[0]]
    v = []
    for p in (a, b):
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            v.append([p[c] + s[c] * i * w / 2 + u[c] * j * h / 2 for c in range(3)])
    return raw(part, v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, True)
