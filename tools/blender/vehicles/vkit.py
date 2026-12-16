# Kelo-1 vehicle modelling kit for headless Blender 4.0 (blender -b --python <model>.py).
# Original work, CC0. Everything is modelled in metres in the GAME frame: x forward (the nose),
# y up, z to the vehicle's right. g2b() turns that into Blender's frame (x, -z, y); the glTF
# exporter turns Blender's Z-up back into Y-up, so the GLB comes out in the game frame, in metres.
# js/vehicleglb.js scales it by 1.6 units a metre.
#
# Each moving part the game animates is an Empty named after it (wheel_FL, house, boom, ...),
# placed on the part's pivot with the part's rest rotation; its meshes are children, modelled
# round that pivot. Static parts go under the Empty "body" at the origin. A "seat" Empty marks
# userData.seat (where Kelo-1's origin sits when he is seated).
import bpy, bmesh, math, os, sys
from mathutils import Vector, Euler, Matrix

def g2b(x, y, z):
    return Vector((x, -z, y))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)

_mats = {}
def mat(name, rgb, metal=0.0, rough=0.5, alpha=1.0, emit=None, emit_strength=1.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    r, g, b = ((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    col = (lin(r), lin(g), lin(b), 1)
    bsdf.inputs['Base Color'].default_value = col
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    m.diffuse_color = col
    if alpha < 1:
        bsdf.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
        m.diffuse_color = (col[0], col[1], col[2], alpha)
    if emit is not None:
        er, eg, eb = ((emit >> 16) & 255) / 255, ((emit >> 8) & 255) / 255, (emit & 255) / 255
        bsdf.inputs['Emission Color'].default_value = (lin(er), lin(eg), lin(eb), 1)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    _mats[name] = m
    return m

def _link(o):
    bpy.context.scene.collection.objects.link(o)
    return o

def _game_rot(rot):
    rx, ry, rz = rot  # a game-frame Euler (three.js order XYZ: matrix = Rx * Ry * Rz)
    mx = Matrix.Rotation(rx, 3, 'X'); my = Matrix.Rotation(ry, 3, 'Z'); mz = Matrix.Rotation(-rz, 3, 'Y')
    return (mx @ my @ mz).to_euler()

def empty(name, loc=(0, 0, 0), parent=None, rz=0.0, ry=0.0, rx=0.0):
    """An Empty at a game-frame position (metres) with a game-frame rotation (rx, ry, rz)."""
    o = bpy.data.objects.new(name, None)
    o.empty_display_size = 0.2
    _link(o)
    if parent is not None:
        o.parent = parent
    o.location = g2b(*loc)
    o.rotation_euler = _game_rot((rx, ry, rz))
    return o

def _obj(name, bm, material, parent, loc, rot):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    _link(o)
    if parent is not None:
        o.parent = parent
    o.location = g2b(*loc)
    if rot is not None:
        o.rotation_euler = _game_rot(rot)
    for p in me.polygons:
        p.use_smooth = False
    return o

def box(name, size, loc, material, parent=None, bevel=0.0, rot=None, segs=2):
    """size = (length x, height y, width z) in the game frame."""
    sx, sy, sz = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, -v.co.z * 0 + v.co.y * sz, v.co.z * sy))
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=min(bevel, min(size) * 0.49), segments=segs, affect='EDGES', profile=0.5)
    return _obj(name, bm, material, parent, loc, rot)

def cyl(name, r, depth, loc, material, axis='z', parent=None, verts=24, r2=None, rot=None, cap=True):
    """A cylinder along a game axis ('x', 'y' or 'z'); r2 makes it a cone frustum."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    # created along Blender Z (= game y)
    if axis == 'x':
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif axis == 'z':
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    o = _obj(name, bm, material, parent, loc, rot)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o

def profile(name, pts, depth, material, parent=None, zc=0.0, loc=(0, 0, 0), bevel=0.0, rot=None):
    """A flat outline [(x, y), ...] in the game x-y plane, extruded `depth` along game z, centred on zc."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, -zc + depth / 2, y)) for x, y in pts]
    f = bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=[f])
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    moved = [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=moved, vec=(0, -depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect='EDGES', profile=0.5, clamp_overlap=True)
    return _obj(name, bm, material, parent, loc, rot)

def torus(name, R, r, loc, material, axis='z', parent=None, major=32, minor=10):
    bm = bmesh.new()
    for i in range(major):
        a = 2 * math.pi * i / major
        for j in range(minor):
            b = 2 * math.pi * j / minor
            x = (R + r * math.cos(b)) * math.cos(a); y = (R + r * math.cos(b)) * math.sin(a); z = r * math.sin(b)
            bm.verts.new((x, y, z))
    bm.verts.ensure_lookup_table()
    for i in range(major):
        for j in range(minor):
            a = i * minor + j; b = ((i + 1) % major) * minor + j
            c = ((i + 1) % major) * minor + (j + 1) % minor; d = i * minor + (j + 1) % minor
            bm.faces.new((bm.verts[a], bm.verts[b], bm.verts[c], bm.verts[d]))
    if axis == 'z':
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    elif axis == 'x':
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    o = _obj(name, bm, material, parent, loc, None)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def tyre(name, r, width, parent, rubber, rim, hub, side=1, verts=28, rim_frac=0.6, lugs=True):
    """A tyre with a dished rim and a hub, axle along game z, round its parent's origin.
    side=+1 puts the rim face on +z (the right side), -1 on -z."""
    t = cyl(name + '_tyre', r, width, (0, 0, 0), rubber, 'z', parent, verts)
    # rounded shoulders: a slightly smaller ring each side
    for s in (-1, 1):
        torus(name + '_shoulder%d' % s, r * 0.86, r * 0.10, (0, 0, s * (width / 2 - r * 0.04)), rubber, 'z', parent, major=verts, minor=6)
    if lugs:
        n = verts // 2
        for i in range(n):
            a = 2 * math.pi * i / n
            box(name + '_lug%d' % i, (0.035, 0.018, width * 0.86), (math.cos(a) * r, math.sin(a) * r, 0), rubber, parent, rot=(0, 0, a + math.pi / 2))
    rr = r * rim_frac
    cyl(name + '_rim', rr, width * 0.6, (0, 0, side * (width * 0.22)), rim, 'z', parent, 20)
    cyl(name + '_rimlip', rr * 1.04, 0.02, (0, 0, side * (width * 0.5 + 0.004)), rim, 'z', parent, 20)
    cyl(name + '_hub', rr * 0.38, 0.05, (0, 0, side * (width * 0.5 + 0.01)), hub, 'z', parent, 12)
    for i in range(5):
        a = 2 * math.pi * i / 5
        cyl(name + '_nut%d' % i, 0.012, 0.03, (math.cos(a) * rr * 0.55, math.sin(a) * rr * 0.55, side * (width * 0.5 + 0.03)), hub, 'z', parent, 6)

def join_parts():
    """Join each Empty's direct mesh children per material (one draw call per material per part)."""
    for e in [o for o in bpy.data.objects if o.type == 'EMPTY']:
        kids = [c for c in e.children if c.type == 'MESH']
        by = {}
        for k in kids:
            by.setdefault(k.data.materials[0].name, []).append(k)
        for mname, objs in by.items():
            if len(objs) < 2:
                objs[0].name = e.name + '_' + mname
                continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.join()
            objs[0].name = e.name + '_' + mname
    # bake each mesh's own rotation and scale into its vertices, so it sits unrotated on its part: the
    # game measures vehicles with axis-aligned boxes of each mesh, which a rotated mesh would inflate
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.users == 1:
            rs = o.matrix_basis.to_3x3().to_4x4()
            o.data.transform(rs)
            loc = o.location.copy()
            o.matrix_basis = Matrix.Translation(loc)
    # merge doubles lightly so shading is clean
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.users == 1:
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
            bm.to_mesh(o.data); bm.free()

def stats():
    tris = 0
    seen = set()
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.data.name in seen:
            continue
        seen.add(o.data.name)
        tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    # instanced (linked) meshes are drawn more than once
    drawn = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    return tris, drawn

def bbox():
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    for o in bpy.data.objects:
        if o.type != 'MESH':
            continue
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    # back to the game frame: x, y=blender z, z=-blender y
    return (lo.x, lo.z, -hi.y), (hi.x, hi.z, -lo.y)

def export(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True,
                              export_extras=False, export_cameras=False, export_lights=False, export_materials='EXPORT')
    lo, hi = bbox()
    tris, drawn = stats()
    print('VKIT %s: %.0f KB, %d tris stored, %d drawn, size L %.3f H %.3f W %.3f m (x %.3f..%.3f, y %.3f..%.3f, z %.3f..%.3f)' % (
        os.path.basename(path), os.path.getsize(path) / 1024, tris, drawn, hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))

def render(path, views=('front3q', 'side', 'rear3q'), dist=None):
    """Check images (Workbench, material colours) from a few angles, side by side in one PNG each."""
    scn = bpy.context.scene
    scn.render.engine = 'BLENDER_WORKBENCH'
    scn.display.shading.light = 'STUDIO'
    scn.display.shading.color_type = 'MATERIAL'
    scn.display.shading.show_shadows = True
    scn.display.shading.show_cavity = True
    scn.render.resolution_x = 900; scn.render.resolution_y = 600
    scn.render.film_transparent = False
    world = bpy.data.worlds.new('w'); scn.world = world
    world.color = (0.75, 0.8, 0.85)
    lo, hi = bbox()
    c = g2b((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)
    size = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
    d = dist or size * 1.9
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); _link(cam)
    cam.data.lens = 50
    scn.camera = cam
    dirs = {'front3q': (1, 0.45, 0.8), 'side': (0, 0.15, -1), 'rear3q': (-1, 0.5, -0.8), 'top': (0.01, 1, 0.01), 'front': (1, 0.1, 0), 'left3q': (0.8, 0.45, -1)}
    outs = []
    for v in views:
        gx, gy, gz = dirs[v]
        dv = g2b(gx, gy, gz).normalized()
        cam.location = c + dv * d
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
        p = path.replace('.png', '_%s.png' % v)
        scn.render.filepath = p
        bpy.ops.render.render(write_still=True)
        outs.append(p)
    bpy.data.objects.remove(cam)
    print('VKIT renders', outs)

def rod(name, a, b, r, material, parent=None, verts=8):
    """A cylinder from game-frame point a to point b (metres), in the parent's frame."""
    va, vb = g2b(*a), g2b(*b)
    d = vb - va
    L = d.length
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r, radius2=r, depth=L)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=q.to_matrix())
    mid = (va + vb) / 2
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    _link(o)
    if parent is not None:
        o.parent = parent
    o.location = mid
    for p in me.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o

def flatten(helper, into):
    """Move a helper Empty's meshes (and its sub-helpers') onto `into`, keeping where they are, and delete it:
    only the game's moving parts may be Empties in the exported file."""
    bpy.context.view_layer.update()
    for c in list(helper.children):
        if c.type == 'EMPTY':
            flatten(c, into)
            continue
        w = c.matrix_world.copy()
        c.parent = into
        c.matrix_parent_inverse = Matrix.Identity(4)
        c.matrix_basis = into.matrix_world.inverted() @ w
    bpy.data.objects.remove(helper)

def meshes_of(x):
    """The mesh objects under x: an object (itself and all its descendants), a name, or a list of those."""
    if isinstance(x, (list, tuple)):
        return [m for y in x for m in meshes_of(y)]
    o = bpy.data.objects[x] if isinstance(x, str) else x
    out = [o] if o.type == 'MESH' else []
    return out + [c for c in o.children_recursive if c.type == 'MESH']

def _bvh(objs):
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new()
    for o in objs:
        t = bmesh.new(); t.from_mesh(o.data); t.transform(o.matrix_world)
        me = bpy.data.meshes.new('_tmp'); t.to_mesh(me); t.free()
        bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    pts = [v.co.copy() for v in bm.verts]
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    return tree, pts

def _inside(tree, p):
    """p is inside the closed mesh: an odd number of crossings along two different rays (no face normals needed)"""
    def odd(d):
        n, o = 0, p.copy()
        for _ in range(64):
            hit = tree.ray_cast(o, d)
            if hit[0] is None:
                break
            n += 1
            o = hit[0] + d * 1e-5
        return n % 2 == 1
    return odd(Vector((0.267, 0.534, 0.802))) and odd(Vector((-0.71, 0.11, -0.695)).normalized())

def assert_apart(label, a, b):
    """Fail the build if any mesh of a touches, cuts or sits inside any mesh of b (triangle-level, world space).
    Prints 'VKIT apart <label>' when they are clear."""
    bpy.context.view_layer.update()
    ta, pa = _bvh(meshes_of(a)); tb, pb = _bvh(meshes_of(b))
    cut = ta.overlap(tb)
    inside = [p for p in pa if _inside(tb, p)][:1] + [p for p in pb if _inside(ta, p)][:1]
    if cut or inside:
        names = []
        for o in meshes_of(b):
            t, pts = _bvh([o])
            if t.overlap(ta) or any(_inside(ta, p) for p in pts) or any(_inside(t, p) for p in pa):
                names.append(o.name)
        print('VKIT offenders %s: %s' % (label, ', '.join(names[:12])))
        raise SystemExit('VKIT INTERSECT %s: %d triangle pairs cross, %d points inside' % (label, len(cut), len(inside)))
    print('VKIT apart %s' % label)

def share_meshes():
    """Instancing: mesh objects whose geometry (in their own frame) and material are the same use one mesh, so the
    GLB stores it once (the eight tyres of a 4WD tractor). Call after join_parts()."""
    seen, shared = {}, 0
    for o in sorted((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: o.name):
        me = o.data
        key = (me.materials[0].name if me.materials else '', len(me.vertices), len(me.polygons),
               tuple(round(c, 4) for v in me.vertices for c in v.co))
        if key in seen:
            old = o.data
            o.data = seen[key]
            if old.users == 0:
                bpy.data.meshes.remove(old)
            shared += 1
        else:
            seen[key] = me
    print('VKIT shared %d meshes' % shared)
