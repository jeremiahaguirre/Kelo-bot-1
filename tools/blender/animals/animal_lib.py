# Kelo-1 — tools/blender/animals/animal_lib.py
# Original CC0 Blender helper for articulated real-world-proportioned animal GLBs.
# All helper functions accept coordinates in Three.js metres: (x, y_up, z_fwd).
# Internally they are placed in Blender Z-up as (x, -z_fwd, y_up), so glTF export
# with export_yup=True outputs exact Three.js metres (x, y_up, z_fwd) with named
# part nodes whose origins sit at their real anatomical joint pivots.
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

def out_dir():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    d = argv[0] if argv else os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'models', 'animals')
    os.makedirs(d, exist_ok=True)
    return os.path.abspath(d)

def bpt(x, y, z):
    """Three.js metres (x, y_up, z_fwd) -> Blender Z-up (x, -z_fwd, y_up)."""
    return Vector((x, -z, y))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.objects):
        for x in list(c):
            c.remove(x)
    _mats.clear()

_mats = {}
def mat(name, color, metal=0.0, rough=0.82, alpha=1.0):
    """Create/reuse a Principled BSDF material. color is sRGB 0..1 or 0xRRGGBB int."""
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

def loft_tube(sections, m, seg=12, cap_start=True, cap_end=True, name='tube', ref_dir=None):
    """
    Build a smooth organic lofted tube from Three.js-space cross-sections.
    Each section is (cx, cy, cz, rx, ry) or (cx, cy, cz, rx, ry, flat_bottom)
    where (cx, cy, cz) is centre in Three.js metres, rx is half-width perpendicular
    to spine, ry is half-height in the vertical/normal plane.
    """
    pts = [bpt(s[0], s[1], s[2]) for s in sections]
    n = len(pts)
    bm = bmesh.new()
    rings = []
    world_up = Vector((0, 0, 1))
    prev_up = None
    for i, s in enumerate(sections):
        rx = s[3]
        ry = s[4]
        flat = s[5] if len(s) > 5 else 0.0
        if i == 0:
            tang = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tang = (pts[-1] - pts[-2]).normalized()
        else:
            tang = (pts[i + 1] - pts[i - 1]).normalized()
        if tang.length < 1e-6:
            tang = Vector((1, 0, 0))
        # Choose a consistent frame along the curve
        if ref_dir is not None:
            ref = ref_dir
        else:
            ref = world_up if abs(tang.dot(world_up)) < 0.92 else Vector((0, -1, 0))
            if prev_up is not None and abs(tang.dot(prev_up)) < 0.95:
                ref = prev_up
        side = tang.cross(ref)
        if side.length < 1e-6:
            side = tang.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(tang).normalized()
        prev_up = up
        ring = []
        for k in range(seg):
            a = 2.0 * math.pi * k / seg
            ca = math.cos(a)
            sa = math.sin(a)
            if flat > 0.0 and sa < 0.0:
                sa = sa * (1.0 - flat)
            p = pts[i] + side * (ca * rx) + up * (sa * ry)
            ring.append(bm.verts.new(p))
        rings.append(ring)

    for i in range(n - 1):
        A, B = rings[i], rings[i + 1]
        for k in range(seg):
            k2 = (k + 1) % seg
            try:
                bm.faces.new([A[k], A[k2], B[k2], B[k]])
            except ValueError:
                pass

    if cap_start:
        c0 = bm.verts.new(pts[0] - (pts[1] - pts[0]).normalized() * min(sections[0][3], sections[0][4]) * 0.45)
        for k in range(seg):
            k2 = (k + 1) % seg
            try:
                bm.faces.new([c0, rings[0][k2], rings[0][k]])
            except ValueError:
                pass
    if cap_end:
        c1 = bm.verts.new(pts[-1] + (pts[-1] - pts[-2]).normalized() * min(sections[-1][3], sections[-1][4]) * 0.45)
        for k in range(seg):
            k2 = (k + 1) % seg
            try:
                bm.faces.new([c1, rings[-1][k], rings[-1][k2]])
            except ValueError:
                pass

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return _link(name, bm, m)

def ellipsoid(center, radii, m, rot=(0, 0, 0), seg=12, rings=8, name='ellip'):
    """Sculpted ellipsoid in Three.js metres: center=(x,y,z), radii=(rx,ry,rz), rot=(rx,ry,rz) Euler XYZ in Three.js space."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    # Build Three.js transform then map each vertex via bpt
    rx, ry, rz = rot
    cx, cy, cz = center
    sx, sy, sz = radii
    # Rotation matrices in Three.js (X, Y, Z)
    cxr, sxr = math.cos(rx), math.sin(rx)
    cyr, syr = math.cos(ry), math.sin(ry)
    czr, szr = math.cos(rz), math.sin(rz)
    for v in bm.verts:
        # Scale in Three.js space (map sphere X,Z,Y -> x,y,z)
        x = v.co.x * sx
        y = v.co.z * sy
        z = -v.co.y * sz
        # Rotate X
        y, z = y * cxr - z * sxr, y * sxr + z * cxr
        # Rotate Y
        x, z = x * cyr + z * syr, -x * syr + z * cyr
        # Rotate Z
        x, y = x * czr - y * szr, x * szr + y * czr
        v.co = bpt(cx + x, cy + y, cz + z)
    return _link(name, bm, m)

def cone_pt(p0, p1, r0, r1, m, seg=8, name='cone'):
    """Tapered frustum from Three.js point p0 (radius r0) to p1 (radius r1)."""
    return loft_tube([
        (p0[0], p0[1], p0[2], r0, r0),
        (p1[0], p1[1], p1[2], max(r1, 1e-4), max(r1, 1e-4)),
    ], m, seg=seg, cap_start=True, cap_end=True, name=name)

def box_pt(center, size, m, rot=(0, 0, 0), name='box'):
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
    return _link(name, bm, m)

def wing_airfoil(ribs, m, name='wing'):
    """
    Build a cambered avian wing from spanwise airfoil ribs in Three.js metres.
    Each rib is (x, y, z_lead, z_trail, thick, camber).
    """
    bm = bmesh.new()
    profile_u = [0.0, 0.15, 0.4, 0.7, 1.0, 0.7, 0.35, 0.12]
    profile_v = [0.0, 0.75, 1.0, 0.65, 0.0, -0.22, -0.32, -0.25]
    rings = []
    for (x, y, zl, zt, thick, camber) in ribs:
        ring = []
        for u, pv in zip(profile_u, profile_v):
            z = zl + (zt - zl) * u
            arch = math.sin(u * math.pi) * camber
            yy = y + arch + pv * thick
            ring.append(bm.verts.new(bpt(x, yy, z)))
        rings.append(ring)
    m_pts = len(profile_u)
    for i in range(len(rings) - 1):
        A, B = rings[i], rings[i + 1]
        for k in range(m_pts):
            k2 = (k + 1) % m_pts
            try:
                bm.faces.new([A[k], A[k2], B[k2], B[k]])
            except ValueError:
                pass
    # Cap root and tip
    try:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    except ValueError:
        pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return _link(name, bm, m)

def ear_cup(pivot_three, side, length, width, thickness, tilt_z, m_outer, m_inner=None, name='ear'):
    """Sculpted cupped animal ear (side=+1 left/+X, -1 right/-X) facing forward (+Z Three.js)."""
    px, py, pz = pivot_three
    objs = []
    s = side
    # Explicit Three.js +Z forward ref_dir guarantees side = tang x (+Z) is always ear width in X-Y
    # and up = side x tang is always front-to-back thickness along Z, for any ear tilt (upright cat or splayed deer).
    fwd_ref = bpt(0, 0, 1)
    secs = []
    for i in range(6):
        t = i / 5.0
        w = width * math.sin(max(0.08, t) * math.pi * 0.92) * (1.0 - 0.18 * t)
        th = thickness * (1.0 - 0.55 * t)
        dx = s * math.sin(tilt_z) * length * t
        dy = math.cos(tilt_z) * length * t
        dz = -0.08 * length * t * t
        secs.append((px + dx, py + dy, pz + dz, max(w, 0.003), max(th, 0.002)))
    objs.append(loft_tube(secs, m_outer, seg=8, name=name + '_out', ref_dir=fwd_ref))
    if m_inner is not None:
        inner_secs = []
        for i in range(1, 5):
            t = i / 5.0
            w = width * 0.65 * math.sin(t * math.pi * 0.92)
            th = thickness * 0.45
            dx = s * math.sin(tilt_z) * length * t
            dy = math.cos(tilt_z) * length * t
            dz = 0.003 + thickness * 0.55 - 0.08 * length * t * t
            inner_secs.append((px + dx, py + dy, pz + dz, max(w, 0.002), max(th, 0.0015)))
        objs.append(loft_tube(inner_secs, m_inner, seg=6, name=name + '_in', ref_dir=fwd_ref))
    return objs

def _join_group(name, objs, pivot_three):
    """Join list of mesh objects into one object named `name` with origin at bpt(*pivot_three)."""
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
    # Shift mesh vertices so origin sits at pivot in Blender space while world pose stays intact
    piv = bpt(*pivot_three)
    for v in obj.data.vertices:
        v.co = (obj.matrix_world @ v.co) - piv
    obj.matrix_world = Matrix.Translation(piv)
    for p in obj.data.polygons:
        p.use_smooth = True
    if hasattr(obj.data, 'set_sharp_from_angle'):
        obj.data.set_sharp_from_angle(angle=math.radians(44))
    return obj

def scene_stats():
    """Return (tris, size_three_m, min_y_three_m) across all scene meshes."""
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
            # Convert Blender (x, y, z) -> Three.js (x, z, -y)
            tx, ty, tz = w.x, w.z, -w.y
            lo[0] = min(lo[0], tx); hi[0] = max(hi[0], tx)
            lo[1] = min(lo[1], ty); hi[1] = max(hi[1], ty)
            lo[2] = min(lo[2], tz); hi[2] = max(hi[2], tz)
    return tris, (hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), lo[1]

def export_parts(file_base, parts_dict, render=True, cam_dir=(1.2, -1.25, 0.55)):
    """
    Join each entry in parts_dict: { part_name: (pivot_three_m, [mesh_objs]) },
    export assets/models/animals/<file_base>.glb, print stats, and optionally render preview.
    """
    kept = []
    for pname, (pivot, objs) in parts_dict.items():
        o = _join_group(pname, objs, pivot)
        if o:
            kept.append(o)
    # Remove any stray meshes not in kept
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
    print(f'ANIMAL_MODEL {file_base} tris={tris} size={size[0]:.3f},{size[1]:.3f},{size[2]:.3f} minY={min_y:.3f} kb={kb:.1f} parts=[{pnames}]')
    if render:
        render_preview(file_base, size, cam_dir=cam_dir)
    return path

def render_preview(file_base, size_three, cam_dir=(1.2, -1.25, 0.55)):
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
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.58, 0.66, 0.74, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.85
    # Ground plane at z = 0 for visual grounding check
    gmat = mat('_preview_ground', (0.42, 0.52, 0.36), rough=0.95)
    L = max(size_three[0], size_three[1], size_three[2], 0.2)
    bpy.ops.mesh.primitive_plane_add(size=L * 8.0, location=(0, 0, -0.001))
    gplane = bpy.context.object
    gplane.data.materials.append(gmat)

    sun_d = bpy.data.lights.new('sun', 'SUN')
    sun_d.energy = 3.2
    sun = bpy.data.objects.new('sun', sun_d)
    sc.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(42), math.radians(15), math.radians(35))

    # Compute center of all animal meshes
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
    cam_d.clip_start = max(0.005, L * 0.02)
    cam_d.clip_end = L * 60
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    dirv = Vector(cam_dir).normalized()
    cam.location = ctr + dirv * L * 2.05
    cam.rotation_euler = (-dirv).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = os.path.join(shots, file_base + '.png')
    bpy.ops.render.render(write_still=True)
