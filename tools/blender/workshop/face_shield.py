# Kelo-1 — tools/blender/workshop/face_shield.py  (CC0, own work)
# His face shield for the wood lathe, face-shield.glb, at real size for his own head, three.js metres.
# Made from his welding hood's own script (weld_hood.py: head, shell surface, knobs and headgear) with the same node names, so it goes on by the same
# movement and by each skin's numbers. Shape est. from catalogue photos of common ratchet face shields: a clear 2 mm polycarbonate visor
# from the brow to under the chin with a bound edge, a grey crown guard over it, a clamp knob each side.
import os
here = os.path.dirname(os.path.abspath(__file__)); __file__ = os.path.join(here, 'weld_hood.py')
src = open(__file__).read()
def part(a, b): i = src.index(a) if a else 0; return src[i:src.index(b, i)]
exec(part(None, '# --- The shell:')); exec(part('# --- The shell:', 'V, F = [], []'))
root.name = 'face_shield'
clear = mat('shield_clear', (0.86, 0.93, 0.96), rough=0.06); clear.blend_method = 'BLEND'; clear.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.16

def skin(name, lo_, hi_, grow, wall, m):
    """The hood's surface between two edges (degrees up from straight ahead), so much further out, so thick."""
    global UP, LOW
    keep = UP, LOW; UP, LOW = hi_, lo_; V, F = [], []
    for x, c in cols:
        lo, hi = edges(c * 0.27); V += [tuple(q * grow for q in at(c, x, lo + (hi - lo) * j / NP)) for j in range(NP + 1)]
    UP, LOW = keep
    for i in range(len(cols) - 1):
        for j in range(NP): a = i * (NP + 1) + j; F.append((a, a + 1, a + NP + 2, a + NP + 1))
    s = mesh(name, V, F, m, sh); bm = bmesh.new(); bm.from_mesh(s.data); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.normal.dot(f.calc_center_median()) * f.calc_area()) for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(s.data); bm.free(); bpy.context.view_layer.objects.active = s
    md = s.modifiers.new('wall', 'SOLIDIFY'); md.thickness = wall; md.offset = -1; md.use_even_offset = True; bpy.ops.object.modifier_apply(modifier='wall')
    return s
lens = skin('hood_lens', LOW, UP, 1.0, 0.002, clear)
guard = mat('shield_guard', (0.33, 0.35, 0.38), rough=0.5)
skin('crown_guard', 45, UP + 1, 1.012, 0.0025, guard)
exec(part('# the rolled edge all round', '# a stripe of his amber'))
exec(part('# the knobs, clamped on the shell', '# --- The hook on the column'))
export('face-shield')
