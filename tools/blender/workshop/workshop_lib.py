# Kelo-1 — tools/blender/workshop/workshop_lib.py
# Helpers for the Workshop's machines and hand tools (CC0, own work). Everything is written in three.js
# metres (x, y up, z toward the operator) and placed in Blender Z-up as (x, -z, y), so the glTF export
# (export_yup) gives exactly those coordinates back. Parts stay separate, named objects (moving parts are
# their own nodes); empties named mark_* / grip_* export as nodes the game reads as anchor points.
#   blender -b -P tools/blender/workshop/<name>.py -- [out_dir]   (default assets/models/workshop)
import bpy, bmesh, math, os, sys
from mathutils import Vector

def out_dir():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    d = argv[0] if argv else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'workshop')
    os.makedirs(d, exist_ok=True)
    return os.path.abspath(d)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()

def B(x, y, z):
    """three.js metres -> Blender."""
    return Vector((x, -z, y))

_mats = {}
def mat(name, color, metal=0.0, rough=0.6):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    lin = [(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in color]
    b.inputs['Base Color'].default_value = (*lin, 1.0)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    _mats[name] = m
    return m

def _obj(name, me, m, parent=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if m is not None: o.data.materials.append(m)
    if parent is not None: set_parent(o, parent)
    return o

def set_parent(o, parent):
    bpy.context.view_layer.update()   # (the parent's matrix_world must be current, or the child moves by it twice)
    w = o.matrix_world.copy()
    o.parent = parent
    o.matrix_world = w

def empty(name, x, y, z, parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.location = B(x, y, z)
    o.empty_display_size = 0.03
    if parent is not None: set_parent(o, parent)
    return o

def box(name, cx, cy, cz, sx, sy, sz, m, parent=None, bevel=0.0):
    """A box centred at (cx, cy, cz), size (sx, sy, sz), all three.js metres."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = B(cx + v.co.x * sx, cy + v.co.z * sy, cz - v.co.y * sz)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    bm.normal_update()
    bm.to_mesh(me); bm.free()
    return _obj(name, me, m, parent)

def tube(name, p0, p1, r0, r1=None, m=None, parent=None, seg=20, cap=True):
    """A cylinder (or cone) between two three.js points."""
    r1 = r0 if r1 is None else r1
    a, b = B(*p0), B(*p1)
    d = b - a
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    for v in bm.verts:
        v.co = a + d * 0.5 + q @ v.co
    bm.normal_update()
    bm.to_mesh(me); bm.free()
    o = _obj(name, me, m, parent)
    for p in o.data.polygons: p.use_smooth = True
    return o

def revolve_x(name, profiles, m=None, parent=None, steps=40, radial=None, key_names=None, centre=(0.0, 0.0)):
    """A solid of revolution about the three.js x axis. profiles[0] is the basis [(x, r), ...]; later profiles
    (same point count) become shape keys named key_names[i] (glTF morph targets). radial(angle, x, r) -> r for
    the basis only (a rough, out-of-round blank)."""
    n = len(profiles[0])
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rows = []
    for (x, r) in profiles[0]:
        row = []
        for s in range(steps):
            a = 2 * math.pi * s / steps
            rr = radial(a, x, r) if radial else r
            row.append(bm.verts.new(B(x, centre[0] + rr * math.cos(a), centre[1] + rr * math.sin(a))))
        rows.append(row)
    for i in range(n - 1):
        for s in range(steps):
            t = (s + 1) % steps
            try: bm.faces.new((rows[i][s], rows[i][t], rows[i + 1][t], rows[i + 1][s]))
            except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv = bm.loops.layers.uv.new('UVMap')
    index = {v: (i, s) for i, row in enumerate(rows) for s, v in enumerate(row)}
    for f in bm.faces:
        ss = [index[l.vert][1] for l in f.loops]
        wrap = max(ss) - min(ss) > steps / 2
        for l in f.loops:
            i, s = index[l.vert]
            if wrap and s == 0: s = steps
            l[uv].uv = (s / steps * 3.0, i / (n - 1))
    bm.to_mesh(me); bm.free()
    o = _obj(name, me, m, parent)
    for p in o.data.polygons: p.use_smooth = True
    if len(profiles) > 1:
        o.shape_key_add(name='Basis', from_mix=False)
        for k, prof in enumerate(profiles[1:]):
            sk = o.shape_key_add(name=(key_names[k] if key_names else 'k%d' % k), from_mix=False)
            for i, (x, r) in enumerate(prof):
                for s in range(steps):
                    a = 2 * math.pi * s / steps
                    sk.data[i * steps + s].co = B(x, centre[0] + r * math.cos(a), centre[1] + r * math.sin(a))
    return o

def uv_all():
    """UVs on every mesh (the game's finishes use textures: wood grain, brushed steel, paint wear)."""
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.data.uv_layers]:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')

def export(file_base):
    uv_all()
    path = os.path.join(out_dir(), file_base + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=False,
                              export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT',
                              export_cameras=False, export_lights=False, export_animations=False,
                              export_morph=True, export_morph_normal=True, export_extras=False)
    print('exported', path, os.path.getsize(path), 'bytes')
    return path
