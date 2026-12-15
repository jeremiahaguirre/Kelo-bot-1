# Kelo-1 — tools/blender/la-vehicles/vehicle_lib.py
# Original CC0 Blender helper for sculpted real-world-proportioned LA vehicle GLBs.
# All coordinates are in Three.js metres: (x_fwd, y_up, z_right).
# Internally placed in Blender Z-up as (x, -z, y) so glTF export (export_yup=True) outputs
# exact Three.js metres matching js/lamotors.js (LA_U = 1.6 units/m).
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

def out_dir():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    d = argv[0] if argv else os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'models', 'la-vehicles')
    os.makedirs(d, exist_ok=True)
    return os.path.abspath(d)

def bpt(x, y, z):
    """Three.js metres (x_fwd, y_up, z_right) -> Blender Z-up (x, -z, y)."""
    return Vector((x, -z, y))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.objects):
        for x in list(c):
            c.remove(x)
    _mats.clear()

_mats = {}
def mat(name, color, metal=0.0, rough=0.5, alpha=1.0, emissive=None):
    """Principled BSDF material. Preserves exact material name for runtime color/hvGrime swapping."""
    if name in _mats:
        return _mats[name]
    if isinstance(color, int):
        color = (((color >> 16) & 255) / 255.0, ((color >> 8) & 255) / 255.0, (color & 255) / 255.0)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    lin = [(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in color[:3]]
    bsdf.inputs['Base Color'].default_value = (*lin, 1.0)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if emissive is not None:
        if isinstance(emissive, int):
            emissive = (((emissive >> 16) & 255) / 255.0, ((emissive >> 8) & 255) / 255.0, (emissive & 255) / 255.0)
        elin = [(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in emissive[:3]]
        if 'Emission Color' in bsdf.inputs:
            bsdf.inputs['Emission Color'].default_value = (*elin, 1.0)
            bsdf.inputs['Emission Strength'].default_value = 1.0
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    m.diffuse_color = (*lin, alpha)
    _mats[name] = m
    return m

def _link(name, bm, m):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if m is not None:
        o.data.materials.append(m)
    return o

def extrude_profile_z(pts_xy, width, m, z_center=0.0, taper_top=0.0, bevel=0.0, name='prof'):
    """
    Extrude a 2D side-silhouette polygon pts_xy=[(x, y), ...] along Z (vehicle width).
    taper_top > 0 narrows upper points inward (tumblehome / realistic car body curvature!).
    """
    bm = bmesh.new()
    ys = [p[1] for p in pts_xy]
    y_min, y_max = min(ys), max(ys)
    y_span = max(1e-5, y_max - y_min)
    hw = width * 0.5
    front_ring = []
    back_ring = []
    for (x, y) in pts_xy:
        u = (y - y_min) / y_span
        # Smooth automotive tumblehome curve
        shrink = taper_top * (u * u)
        hz = max(0.01, hw - shrink)
        front_ring.append(bm.verts.new(bpt(x, y, z_center + hz)))
        back_ring.append(bm.verts.new(bpt(x, y, z_center - hz)))
    n = len(pts_xy)
    try:
        bm.faces.new(front_ring)
        bm.faces.new(list(reversed(back_ring)))
    except ValueError:
        pass
    for i in range(n):
        i2 = (i + 1) % n
        try:
            bm.faces.new([front_ring[i], back_ring[i], back_ring[i2], front_ring[i2]])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _link(name, bm, m)
    if bevel > 0.0:
        md = o.modifiers.new('bev', 'BEVEL')
        md.width = bevel
        md.segments = 2
        md.limit_method = 'ANGLE'
        md.angle_limit = math.radians(28)
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='bev')
    return o

def box(center, size, m, rot=(0, 0, 0), bevel=0.0, name='box'):
    """Box in Three.js metres: center=(x,y,z), size=(sx,sy,sz), rot=(rx,ry,rz)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    cx, cy, cz = center
    sx, sy, sz = size
    rx, ry, rz = rot
    cxr, sxr = math.cos(rx), math.sin(rx)
    cyr, syr = math.cos(ry), math.sin(ry)
    czr, szr = math.cos(rz), math.sin(rz)
    for v in bm.verts:
        x = v.co.x * sx
        y = v.co.z * sy
        z = -v.co.y * sz
        y, z = y * cxr - z * sxr, y * sxr + z * cxr
        x, z = x * cyr + z * syr, -x * syr + z * cyr
        x, y = x * czr - y * szr, x * szr + y * czr
        v.co = bpt(cx + x, cy + y, cz + z)
    o = _link(name, bm, m)
    if bevel > 0.0:
        md = o.modifiers.new('bev', 'BEVEL')
        md.width = bevel
        md.segments = 2
        md.limit_method = 'ANGLE'
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='bev')
    return o

def cyl_axis(p0, p1, r0, r1, m, seg=14, name='cyl'):
    """Cylinder/cone from Three.js point p0 to p1."""
    a, b = bpt(*p0), bpt(*p1)
    d = b - a
    if d.length < 1e-6:
        return None
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    rot_m = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    mid = (a + b) * 0.5
    xf = Matrix.Translation(mid) @ rot_m
    for v in bm.verts:
        v.co = xf @ v.co
    return _link(name, bm, m)

def wheel_mesh(cx, cy, cz, radius, width, m_tyre, m_rim, m_hub=None, seg=18, spokes=5):
    """Detailed car/bike/truck wheel aligned on Z axis (axle along Z)."""
    objs = []
    # Tyre with beveled sidewall
    t = cyl_axis((cx, cy, cz - width * 0.5), (cx, cy, cz + width * 0.5), radius, radius, m_tyre, seg=seg, name='tyre')
    objs.append(t)
    # Recessed alloy rim
    r_rim = radius * 0.64
    objs.append(cyl_axis((cx, cy, cz - width * 0.52), (cx, cy, cz + width * 0.52), r_rim, r_rim, m_rim, seg=seg, name='rim'))
    if m_hub is not None:
        objs.append(cyl_axis((cx, cy, cz - width * 0.54), (cx, cy, cz + width * 0.54), r_rim * 0.34, r_rim * 0.34, m_hub, seg=10, name='hub'))
    return objs

def arch_cutout_profile(x_min, x_max, y_bot, y_top_pts, wheel_xs, wheel_r, arch_clear=0.055):
    """
    Build a clean closed 2D side silhouette polygon [(x, y), ...] with curved semicircular wheel arches
    cut into the bottom edge around each wheel_x!
    y_top_pts: list of (x, y) from rear (x_min) to front (x_max) along the upper body contour.
    """
    pts = list(y_top_pts)
    # Walk bottom edge from front (x_max) back to rear (x_min), curving up over each wheel arch
    sorted_wx = sorted(wheel_xs, reverse=True)
    pts.append((x_max, y_bot))
    for wx in sorted_wx:
        ar = wheel_r + arch_clear
        # Bottom edge up to front of arch
        x_front = min(x_max - 0.05, wx + ar)
        x_rear = max(x_min + 0.05, wx - ar)
        pts.append((x_front, y_bot))
        # Semicircular arch curve (7 points) centered at (wx, wheel_r)
        for k in range(1, 7):
            ang = math.pi * k / 7.0
            ax = wx + math.cos(ang) * ar
            ay = max(y_bot, wheel_r + math.sin(ang) * ar)
            pts.append((ax, ay))
        pts.append((x_rear, y_bot))
    pts.append((x_min, y_bot))
    return pts

def _join_part(name, objs, pivot_three=(0, 0, 0)):
    objs = [o for o in objs if o is not None and o.type == 'MESH']
    if not objs:
        return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name + '_mesh'
    piv = bpt(*pivot_three)
    for v in obj.data.vertices:
        v.co = (obj.matrix_world @ v.co) - piv
    obj.matrix_world = Matrix.Translation(piv)
    for p in obj.data.polygons:
        p.use_smooth = True
    if hasattr(obj.data, 'set_sharp_from_angle'):
        obj.data.set_sharp_from_angle(angle=math.radians(36))
    return obj

def scene_stats():
    tris = 0
    lo = [1e9, 1e9, 1e9]
    hi = [-1e9, -1e9, -1e9]
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        for p in o.data.polygons:
            tris += len(p.vertices) - 2
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            tx, ty, tz = w.x, w.z, -w.y
            lo[0] = min(lo[0], tx); hi[0] = max(hi[0], tx)
            lo[1] = min(lo[1], ty); hi[1] = max(hi[1], ty)
            lo[2] = min(lo[2], tz); hi[2] = max(hi[2], tz)
    return tris, (hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), lo[1]

def export_vehicle(file_base, parts_dict, render=True, cam_dir=(1.35, -1.25, 0.52)):
    kept = []
    for pname, (pivot, objs) in parts_dict.items():
        o = _join_part(pname, objs, pivot)
        if o:
            kept.append(o)
    kept_set = set(kept)
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH' and o not in kept_set:
            bpy.data.objects.remove(o, do_unlink=True)
    d = out_dir()
    path = os.path.join(d, file_base + '.glb')
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_texcoords=False,
        export_normals=True,
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    tris, size, min_y = scene_stats()
    kb = os.path.getsize(path) / 1024.0
    pnames = ','.join(o.name for o in kept)
    print(f'LA_VEH_MODEL {file_base} tris={tris} size={size[0]:.3f},{size[1]:.3f},{size[2]:.3f} minY={min_y:.3f} kb={kb:.1f} parts=[{pnames}]')
    if render:
        render_preview(file_base, size, cam_dir=cam_dir)
    return path

def render_preview(file_base, size_three, cam_dir=(1.35, -1.25, 0.52)):
    shots = os.environ.get('KELO_SHOTS')
    if not shots:
        return
    os.makedirs(shots, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.render.resolution_x = 640
    sc.render.resolution_y = 480
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.72, 0.84, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    gmat = mat('_asphalt_ground', (0.28, 0.30, 0.33), rough=0.9)
    L = max(size_three[0], size_three[1], size_three[2], 0.5)
    bpy.ops.mesh.primitive_plane_add(size=L * 8.0, location=(0, 0, -0.001))
    gplane = bpy.context.object
    gplane.data.materials.append(gmat)

    sun_d = bpy.data.lights.new('sun', 'SUN')
    sun_d.energy = 3.6
    sun = bpy.data.objects.new('sun', sun_d)
    sc.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(38), math.radians(15), math.radians(35))

    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in sc.objects:
        if o.type != 'MESH' or o == gplane:
            continue
        for v in o.data.vertices:
            p = o.matrix_world @ v.co
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    ctr = (lo + hi) * 0.5
    cam_d = bpy.data.cameras.new('cam')
    cam_d.lens = 50
    cam_d.clip_start = max(0.01, L * 0.02)
    cam_d.clip_end = L * 60
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    dirv = Vector(cam_dir).normalized()
    cam.location = ctr + dirv * L * 1.95
    cam.rotation_euler = (-dirv).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = os.path.join(shots, file_base + '.png')
    bpy.ops.render.render(write_still=True)
