# Kelo-1 — tools/blender/items/kelo_lib.py
# Small helpers for building low-poly item models in Blender (headless) and exporting them as GLB.
# Models are built in metres, Z up, standing on z = 0; the glTF exporter turns them Y up.
# Run a model script with:  blender -b --python tools/blender/items/models/<name>.py -- <out_dir>   (default assets/models/items)
import bpy, bmesh, math, os, sys
from mathutils import Vector

def out_dir():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    d = argv[0] if argv else os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'models', 'items')
    os.makedirs(d, exist_ok=True)
    return os.path.abspath(d)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.objects):
        for x in list(c): c.remove(x)

_mats = {}
def mat(name, color, metal=0.0, rough=0.6, alpha=1.0):
    """A plain PBR material; colour is sRGB 0-1 (converted to linear for glTF)."""
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    lin = [(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in color[:3]]
    b.inputs['Base Color'].default_value = (*lin, 1.0)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    m.diffuse_color = (*lin, alpha)
    _mats[name] = m
    return m

def _finish(o, m, name):
    if name: o.name = name
    if m is not None:
        o.data.materials.clear()
        o.data.materials.append(m)
    return o

def box(size, loc=(0, 0, 0), m=None, rot=(0, 0, 0), name=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    apply(o)
    if bevel > 0: bevel_obj(o, bevel)
    return _finish(o, m, name)

def cyl(r, h, loc=(0, 0, 0), m=None, rot=(0, 0, 0), verts=16, name=None, r2=None, fill=True):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot,
                                            end_fill_type='NGON' if fill else 'NOTHING')
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=loc, rotation=rot,
                                        end_fill_type='NGON' if fill else 'NOTHING')
    return _finish(bpy.context.object, m, name)

def sphere(r, loc=(0, 0, 0), m=None, seg=16, rings=8, scale=(1, 1, 1), name=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    o = bpy.context.object
    o.scale = scale
    apply(o)
    return _finish(o, m, name)

def torus(R, r, loc=(0, 0, 0), m=None, rot=(0, 0, 0), maj=24, mn=8, name=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=maj, minor_segments=mn,
                                     location=loc, rotation=rot)
    return _finish(bpy.context.object, m, name)

def lathe(profile, m=None, loc=(0, 0, 0), steps=24, name=None):
    """Spin a list of (radius, z) points around the Z axis."""
    me = bpy.data.meshes.new(name or 'lathe')
    bm = bmesh.new()
    rings = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
    for i in range(steps):
        A, B = rings[i], rings[(i + 1) % steps]
        for j in range(len(profile) - 1):
            vs = [A[j], B[j], B[j + 1], A[j + 1]]
            # collapse quads that touch the axis
            uniq = []
            for v in vs:
                if all((v.co - u.co).length > 1e-7 for u in uniq): uniq.append(v)
            if len(uniq) >= 3:
                try: bm.faces.new(uniq)
                except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name or 'lathe', me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return _finish(o, m, None)

def extrude_poly(points, depth, m=None, loc=(0, 0, 0), rot=(0, 0, 0), name=None):
    """A flat polygon (list of (x, y)) extruded `depth` along Z, centred on z = 0."""
    me = bpy.data.meshes.new(name or 'poly')
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, -depth / 2)) for x, y in points]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=top, vec=(0, 0, depth))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name or 'poly', me)
    bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    apply(o)
    return _finish(o, m, None)

def apply(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def bevel_obj(o, w, seg=1):
    md = o.modifiers.new('bev', 'BEVEL')
    md.width = w; md.segments = seg; md.limit_method = 'ANGLE'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='bev')

def shade_smooth(o, angle=40):
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle)) if hasattr(o.data, 'set_sharp_from_angle') else None

def join_all(name):
    # (a part marked o['part'] = 1 stays its own named node, for the game to move)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.get('part')]
    for o in objs: apply(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    return o

def stats():
    tris = 0
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    for o in bpy.context.scene.objects:
        if o.type != 'MESH': continue
        for p in o.data.polygons: tris += len(p.vertices) - 2
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    return tris, hi - lo

def export(file_base, render=True):
    """Join, export assets/models/<file_base>.glb and render a check picture next to it in the scratch dir."""
    o = join_all(file_base)
    shade_smooth(o)
    d = out_dir()
    path = os.path.join(d, file_base + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False,
                              export_apply=True, export_yup=True, export_texcoords=False,
                              export_normals=True, export_materials='EXPORT', export_cameras=False,
                              export_lights=False, export_animations=False)
    tris, size = stats()
    print('KELO_MODEL %s tris=%d size=%.3f,%.3f,%.3f kb=%.1f' % (file_base, tris, size.x, size.y, size.z,
                                                             os.path.getsize(path) / 1024))
    if render: render_check(file_base, size)
    return path

def render_check(file_base, size):
    shots = os.environ.get('KELO_SHOTS')
    if not shots: return
    os.makedirs(shots, exist_ok=True)
    sc = bpy.context.scene
    # Cycles on the CPU: headless containers have no OpenGL for Workbench/EEVEE
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.render.resolution_x = 640; sc.render.resolution_y = 480
    w = bpy.data.worlds.new('w'); sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.6, 0.68, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    sun_d = bpy.data.lights.new('sun', 'SUN'); sun_d.energy = 3.5
    sun = bpy.data.objects.new('sun', sun_d); sc.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(30))
    L = max(size.x, size.y, size.z)
    cz = size.z / 2
    cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 50; cam_d.clip_start = L * 0.02; cam_d.clip_end = L * 50
    cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam)
    dirv = Vector((1.0, -1.4, 0.8)).normalized()
    cam.location = Vector((0, 0, cz)) + dirv * L * 2.1
    cam.rotation_euler = (-(dirv)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = os.path.join(shots, file_base + '.png')
    bpy.ops.render.render(write_still=True)

def strut(p0, p1, r, m=None, verts=8, r2=None, name=None):
    """A round rod from point p0 to point p1."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    o = cyl(r, d.length, loc=(a + b) / 2, m=m, verts=verts, r2=r2, name=name)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    apply(o)
    return o
