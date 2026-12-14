# Kelo-1 — shared helpers for the nature models (run inside Blender: blender -b --python <script>.py)
# Everything is built in metres (Blender units = metres). The game scales to 1.6 units a metre.
import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT_DIR = os.path.join(ROOT, 'assets', 'models', 'nature')
import tempfile
CHECK_DIR = os.environ.get('KELO_CHECK_DIR', os.path.join(tempfile.gettempdir(), 'kelo-nature-checks'))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, rgb, rough=0.85, metal=0.0, alpha_clip=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (rgb[0], rgb[1], rgb[2], 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if alpha_clip:
        m.blend_method = 'CLIP'
    m.use_backface_culling = False
    return m


def new_object(name, bm, mat=None, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def tube(bm, pts, radii, sides=7, cap_bottom=False):
    """A tapered tube along a polyline (list of Vectors) with a radius per point."""
    rings = []
    for i, p in enumerate(pts):
        if i < len(pts) - 1:
            d = (pts[i + 1] - p).normalized()
        else:
            d = (p - pts[i - 1]).normalized()
        if i > 0 and i < len(pts) - 1:
            d = ((pts[i + 1] - p).normalized() + (p - pts[i - 1]).normalized()).normalized()
        a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
        u = d.cross(a).normalized()
        v = d.cross(u).normalized()
        ring = []
        for k in range(sides):
            t = 2 * math.pi * k / sides
            ring.append(bm.verts.new(p + (u * math.cos(t) + v * math.sin(t)) * radii[i]))
        rings.append(ring)
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(sides):
            bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
    if cap_bottom:
        bm.faces.new(list(reversed(rings[0])))
    tip = bm.verts.new(pts[-1] + (pts[-1] - pts[-2]).normalized() * radii[-1] * 1.5)
    last = rings[-1]
    for k in range(sides):
        bm.faces.new((last[k], last[(k + 1) % sides], tip))
    return rings


def card(bm, uvl, centre, a, b, half_w, half_h, normal_from=None, uv_rect=(0, 0, 1, 1)):
    """A quad card: centre, two in-plane axes. UVs 0..1 (Blender convention, v up)."""
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    vs = [bm.verts.new(centre + a * (i * half_w) + b * (j * half_h)) for i, j in corners]
    f = bm.faces.new(vs)
    u0, v0, u1, v1 = uv_rect
    for loop, (i, j) in zip(f.loops, corners):
        loop[uvl].uv = (u0 + (u1 - u0) * (i + 1) / 2, v0 + (v1 - v0) * (j + 1) / 2)
    return f


def set_custom_normals(ob, fn):
    """Per-vertex custom normals fn(co) -> Vector (for soft foliage shading)."""
    me = ob.data
    if hasattr(me, 'use_auto_smooth'):
        me.use_auto_smooth = True
    for p in me.polygons:
        p.use_smooth = True
    normals = [fn(v.co).normalized() for v in me.vertices]
    me.normals_split_custom_set_from_vertices(normals)


def tri_count(objs):
    n = 0
    for ob in objs:
        for p in ob.data.polygons:
            n += len(p.vertices) - 2
    return n


def bounds(objs):
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    for ob in objs:
        for v in ob.data.vertices:
            w = ob.matrix_world @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    return lo, hi


def export(objs, filename):
    os.makedirs(OUT_DIR, exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT',
                              export_colors=True, export_extras=False, export_cameras=False, export_lights=False)
    lo, hi = bounds(objs)
    size = hi - lo
    print('EXPORTED %s  %.1f KB  tris=%d  size(m) x=%.2f y(depth)=%.2f z(up)=%.2f' % (
        filename, os.path.getsize(path) / 1024, tri_count(objs), size.x, size.y, size.z))
    return path


def render_check(objs, filename, res=640):
    """A quick Cycles render (CPU, works headless) to look at before the model is used."""
    os.makedirs(CHECK_DIR, exist_ok=True)
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    lo, hi = bounds(objs)
    c = (lo + hi) / 2
    size = max((hi - lo).x, (hi - lo).y, (hi - lo).z)
    cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    cam.location = c + Vector((size * 1.4, -size * 1.9, size * 0.55))
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam_d.lens = 40
    sc.camera = cam
    sun_d = bpy.data.lights.new('sun', 'SUN'); sun_d.energy = 4
    sun = bpy.data.objects.new('sun', sun_d); sun.rotation_euler = (0.7, 0.2, 0.8)
    sc.collection.objects.link(sun)
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.65, 0.8, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
    sc.world = w
    # ground plane
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size * 1.5)
    g = new_object('ground', bm, material('ground', (0.25, 0.3, 0.18)))
    g.location.z = lo.z
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 16
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = False
    sc.render.resolution_x = res; sc.render.resolution_y = res
    sc.render.filepath = os.path.join(CHECK_DIR, filename)
    bpy.ops.render.render(write_still=True)
    for o in (cam, sun, g):
        bpy.data.objects.remove(o, do_unlink=True)
    print('RENDERED', sc.render.filepath)
