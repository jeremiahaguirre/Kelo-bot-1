# Kelo-1 building kit for headless Blender (blender -b --python <building>.py).
# Original work, CC0. Every helper takes the game's own coordinates for the building (x east,
# y up, z toward the front door, in the building's model units as the game code writes them) and
# multiplies by U (metres per model unit) so the exported GLB is in real metres. Blender is Z-up, so
# a game point (x, y, z) is placed at Blender (x, -z, y); the glTF exporter turns that back into
# three.js Y-up with +z at the front.
#
# Parts: every object belongs to one part ('body', 'front', 'roof', ...). The exporter writes one
# empty per part with the joined meshes under it, one mesh per material, so the game can put each
# part where the procedural one was (the front and roof come off while Kelo is inside).
#
# Materials are named for the game's own materials, which the loader swaps in (js/buildingmodels.js):
#   'bld:<name>'  one of bldKit()'s shared materials (litGlass glows at dusk, bulb lights up ...)
#   'fin:<key>'   a new material of this colour given finishMaterial(<key>) (textures, normal detail)
#   anything else a plain PBR material as exported.
import bpy, bmesh, math, os, sys, json, mathutils

U = 1.0
_mats = {}
_parts = {}
_lights = []   # (part, name, game x, y, z): one named empty per light fixture, light_<name>

def reset(units):
    global U, _mats, _parts
    U = units
    _walk.clear()
    _lights.clear()
    _mats = {}
    _parts = {}
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, rough=0.6, metal=0.0, emit=None, emit_k=0.0, alpha=None):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    r, g, b = [((rgb >> s) & 255) / 255.0 for s in (16, 8, 0)]
    # sRGB hex to linear, the way three.js reads a glTF base colour
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    p.inputs['Base Color'].default_value = (lin(r), lin(g), lin(b), 1.0)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if emit is not None:
        er, eg, eb = [lin(((emit >> s) & 255) / 255.0) for s in (16, 8, 0)]
        p.inputs['Emission Color'].default_value = (er, eg, eb, 1.0)
        p.inputs['Emission Strength'].default_value = emit_k
    if alpha is not None:
        p.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    m.diffuse_color = (lin(r), lin(g), lin(b), 1.0)
    _mats[name] = m
    return m

_walk = []

def walk_through(*objs):
    """Pieces he passes through (a door leaf, which opens): left out of the footprint."""
    _walk.extend(o for o in objs if o is not None)
    return objs[0] if len(objs) == 1 else objs

def _link(obj, part):
    bpy.context.scene.collection.objects.link(obj)
    _parts.setdefault(part, []).append(obj)
    return obj

def _g2b(x, y, z):
    return (x * U, -z * U, y * U)

class Frame:
    """A local frame like bldFace(): origin (x, z) on the ground, turned ry about the vertical."""
    def __init__(self, x=0.0, z=0.0, ry=0.0, y=0.0):
        self.x, self.y, self.z, self.ry = x, y, z, ry
    def to(self, lx, ly, lz):
        c, s = math.cos(self.ry), math.sin(self.ry)
        # three.js rotation.y: x' = x cos + z sin, z' = -x sin + z cos
        return (self.x + lx * c + lz * s, self.y + ly, self.z - lx * s + lz * c)

ROOT = Frame()

def face(side, w, d):
    return {'front': Frame(0, d / 2, 0), 'back': Frame(0, -d / 2, math.pi),
            'right': Frame(w / 2, 0, math.pi / 2), 'left': Frame(-w / 2, 0, -math.pi / 2)}[side]

def box(part, w, h, d, x, y, z, m, fr=ROOT, ry=0.0, rx=0.0, rz=0.0):
    """A w x h x d box centred at (x, y, z) in frame fr (game axes, model units)."""
    if w <= 1e-4 or h <= 1e-4 or d <= 1e-4:
        return None
    me = bpy.data.meshes.new('b')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    bmesh.ops.create_cube(bm, size=1.0, calc_uvs=True)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('b', me)
    o.data.materials.append(m)
    o.scale = (w * U, d * U, h * U)
    gx, gy, gz = fr.to(x, y, z)
    o.location = _g2b(gx, gy, gz)
    o.rotation_mode = 'XYZ'
    # game rotation about y (up) is Blender rotation about z
    o.rotation_euler = (rx, -rz, fr.ry + ry)
    return _link(o, part)

def cyl(part, r, h, x, y, z, m, fr=ROOT, verts=12, r2=None, axis='y', ry=0.0, cap=True):
    """A cylinder (or cone with r2) of height h centred at (x, y, z); axis y = upright, x/z = lying."""
    me = bpy.data.meshes.new('c')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=verts,
                          radius1=r * U, radius2=(r if r2 is None else r2) * U, depth=h * U, calc_uvs=True)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('c', me)
    o.data.materials.append(m)
    gx, gy, gz = fr.to(x, y, z)
    o.location = _g2b(gx, gy, gz)
    if axis == 'x':
        o.rotation_euler = (0, math.pi / 2, fr.ry + ry)
    elif axis == 'z':
        o.rotation_euler = (math.pi / 2, 0, fr.ry + ry)
    else:
        o.rotation_euler = (0, 0, fr.ry + ry)
    return _link(o, part)

def prism(part, pts, depth, m, fr=ROOT, z0=0.0):
    """An extruded outline: pts are (x, y) in the frame's wall plane, extruded from z0 to z0+depth."""
    me = bpy.data.meshes.new('p')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    a = [bm.verts.new(_g2b(*fr.to(px, py, z0))) for px, py in pts]
    b = [bm.verts.new(_g2b(*fr.to(px, py, z0 + depth))) for px, py in pts]
    n = len(pts)
    bm.faces.new(list(reversed(a)))
    bm.faces.new(b)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([a[i], a[j], b[j], b[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('p', me)
    o.data.materials.append(m)
    return _link(o, part)

def wall(part, length, h, t, openings, m, fr=ROOT, zc=0.0, y0=0.0):
    """A straight wall along the frame's x, centred at x=0, its middle plane at z=zc, with openings
    [{x, w, y0, y1}] cut right through (the same pieces as houseWallWithOpenings in js/house.js)."""
    cur = -length / 2
    for o in sorted(openings, key=lambda o: o['x']):
        a, b = o['x'] - o['w'] / 2, o['x'] + o['w'] / 2
        if a - cur > 1e-4:
            box(part, a - cur, h, t, (cur + a) / 2, y0 + h / 2, zc, m, fr)
        if o['y0'] > 1e-4:
            box(part, b - a, o['y0'], t, (a + b) / 2, y0 + o['y0'] / 2, zc, m, fr)
        if h - o['y1'] > 1e-4:
            box(part, b - a, h - o['y1'], t, (a + b) / 2, y0 + (o['y1'] + h) / 2, zc, m, fr)
        cur = b
    if length / 2 - cur > 1e-4:
        box(part, length / 2 - cur, h, t, (cur + length / 2) / 2, y0 + h / 2, zc, m, fr)

def window(part, fr, x, y, w, h, frame_m, glass_m, wall_t, sill_m=None, mullions=True, sill=True, bar=0.08, out=0.05):
    """A window in a wall opening already cut: casing proud of the outer face (like bldWindow), a
    lining through the reveal, glass at mid-depth, a cross bar and a sill."""
    b = bar
    # outer casing
    for dx, dy, bw, bh in ((0, h / 2 + b / 2, w + 2 * b, b), (0, -h / 2 - b / 2, w + 2 * b, b),
                           (-w / 2 - b / 2, 0, b, h), (w / 2 + b / 2, 0, b, h)):
        box(part, bw, bh, 0.07, x + dx, y + dy, out, frame_m, fr)
    # reveal lining (the wall's depth, inside the opening)
    lt = 0.025
    box(part, w, lt, wall_t, x, y + h / 2 - lt / 2, -wall_t / 2, frame_m, fr)
    box(part, w, lt, wall_t, x, y - h / 2 + lt / 2, -wall_t / 2, frame_m, fr)
    box(part, lt, h, wall_t, x - w / 2 + lt / 2, y, -wall_t / 2, frame_m, fr)
    box(part, lt, h, wall_t, x + w / 2 - lt / 2, y, -wall_t / 2, frame_m, fr)
    if glass_m is not None:
        box(part, w - 2 * lt, h - 2 * lt, 0.02, x, y, -wall_t * 0.4, glass_m, fr)
    if mullions:
        box(part, 0.04, h - 2 * lt, 0.04, x, y, -wall_t * 0.4 + 0.02, frame_m, fr)
        if h > 0.5:
            box(part, w - 2 * lt, 0.04, 0.04, x, y, -wall_t * 0.4 + 0.02, frame_m, fr)
    if sill:
        box(part, w + 0.26, 0.06, 0.16 + wall_t * 0.3, x, y - h / 2 - b - 0.03, 0.08 - wall_t * 0.15, sill_m or frame_m, fr)

def light(part, name, x, y, z, fr=ROOT):
    """A named node where a fixture gives its light (the bulb's or the lit strip's middle): an empty
    light_<name> under the part's node in the GLB, so the game can find each light by name. It is no
    light itself: what glows, how bright and when stays with the game's own materials and lights."""
    assert all(n != name for _, n, *_ in _lights), 'light names are unique: ' + name
    _lights.append((part, name) + fr.to(x, y, z))

def lamp(part, fr, x, y, metal, bulb, name=None):
    """A wall lamp (bldLamp): bracket, arm, shade and bulb; name: its light node (light_<name>)."""
    if name:
        light(part, name, x, y - 0.04, 0.24, fr)
    box(part, 0.08, 0.16, 0.06, x, y, 0.03, metal, fr)
    box(part, 0.04, 0.04, 0.2, x, y + 0.04, 0.12, metal, fr)
    cyl(part, 0.12, 0.12, x, y + 0.02, 0.24, metal, fr, verts=10, r2=0.02, cap=False)
    cyl(part, 0.05, 0.08, x, y - 0.04, 0.24, bulb, fr, verts=8)

def planter(part, fr, x, w, wood, soil, leaf):
    box(part, w, 0.32, 0.34, x, 0.16, 0.2, wood, fr)
    box(part, w - 0.08, 0.04, 0.26, x, 0.31, 0.2, soil, fr)
    n = max(1, round(w / 0.35))
    for i in range(n):
        me = bpy.data.meshes.new('s')
        bm = bmesh.new()
        bm.loops.layers.uv.new('UVMap')
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=(0.16 + (i % 2) * 0.03) * U, calc_uvs=True)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new('s', me)
        o.data.materials.append(leaf)
        o.location = _g2b(*fr.to(x - w / 2 + (i + 0.5) * (w / n), 0.42, 0.2))
        _link(o, part)

def gutter(part, length, x, y, z, m, fr=ROOT):
    """A half-round gutter along the frame's x (open on top)."""
    me = bpy.data.meshes.new('g')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    r, seg = 0.07, 8
    rings = []
    for e in (-length / 2, length / 2):
        ring = []
        for i in range(seg + 1):
            a = math.pi * i / seg
            ring.append(bm.verts.new(_g2b(*fr.to(x + e, y - math.sin(a) * r, z + math.cos(a) * r))))
        rings.append(ring)
    for i in range(seg):
        bm.faces.new([rings[0][i], rings[0][i + 1], rings[1][i + 1], rings[1][i]])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('g', me)
    o.data.materials.append(m)
    return _link(o, part)

def eaves(part, w, d, y, fascia_m, gutter_m, overhang=0.15, fh=0.16, gutters=True, downspouts=True):
    o = overhang
    box(part, w + 2 * o, fh, 0.05, 0, y, d / 2 + o, fascia_m)
    box(part, w + 2 * o, fh, 0.05, 0, y, -d / 2 - o, fascia_m)
    box(part, 0.05, fh, d + 2 * o, w / 2 + o, y, 0, fascia_m)
    box(part, 0.05, fh, d + 2 * o, -w / 2 - o, y, 0, fascia_m)
    if not gutters:
        return
    for sz in (1, -1):
        gutter(part, w + 2 * o, 0, y - 0.02, sz * (d / 2 + o + 0.07), gutter_m)
        if downspouts:
            for sx in (-1, 1):
                cyl(part, 0.035, y - 0.05, sx * (w / 2 + o - 0.12), (y - 0.05) / 2, sz * (d / 2 + 0.07), gutter_m, verts=8)
                box(part, 0.08, 0.04, 0.2, sx * (w / 2 + o - 0.12), 0.04, sz * (d / 2 + 0.12), gutter_m)

FOOT_HEAD = 2.0    # m: anything lower than head height is in the way
FOOT_STEP = 0.35   # m: pieces no higher than this are stepped on (steps, thresholds, paving)
FOOT_FLOOR = 0.8   # m: wide, low pieces (floors, decks, plinths he walks on) up to this height
FOOT_FLOOR_AREA = 3.0

def write_footprint(out_path):
    """Before the joins: every piece of the model (each box, cylinder or prism the script made) that is
    in the way below head height, as a [minX, minZ, maxX, maxZ] box in game axes and metres from the
    model's origin, written beside the GLB as <name>.footprint.json (scripts/building-footprints.mjs
    turns them into js/buildingfootprints.js, the game's colliders). Door openings stay open because a
    wall with an opening is made of separate pieces."""
    bpy.context.view_layer.update()
    boxes = []
    for part, objs in _parts.items():
        for o in objs:
            if any(o is w for w in _walk):
                continue
            pts = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
            xs = [p.x for p in pts]
            zs = [-p.y for p in pts]
            ys = [p.z for p in pts]
            lo, hi = min(ys), max(ys)
            if lo >= FOOT_HEAD or hi <= FOOT_STEP:
                continue
            area = (max(xs) - min(xs)) * (max(zs) - min(zs))
            if hi <= FOOT_FLOOR and hi - lo <= FOOT_FLOOR and area >= FOOT_FLOOR_AREA:
                continue
            boxes.append([round(min(xs), 3), round(min(zs), 3), round(max(xs), 3), round(max(zs), 3)])
    boxes.sort()
    path = out_path[:-4] + '.footprint.json'
    with open(path, 'w') as f:
        json.dump({'head_m': FOOT_HEAD, 'step_m': FOOT_STEP, 'boxes': boxes}, f, separators=(',', ':'))
    print('KELO_FOOTPRINT %s %d boxes' % (os.path.basename(path), len(boxes)))

def finish(out_path, meta=None, render=None, smooth=None, uvs=None):
    """Join each part's meshes per material, put them under one empty per part, export the GLB and
    print its size, triangle count and bounds (metres)."""
    bpy.ops.object.select_all(action='DESELECT')
    write_footprint(out_path)
    tris_total = 0
    for part, objs in _parts.items():
        emp = bpy.data.objects.new(part, None)
        bpy.context.scene.collection.objects.link(emp)
        by_mat = {}
        for o in objs:
            by_mat.setdefault(o.data.materials[0].name, []).append(o)
        for o in objs:
            if uvs is not None and o.data.materials[0].name not in uvs:   # (only what wears a picture needs them: a quarter of the file)
                while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
            elif not o.data.uv_layers:
                o.data.uv_layers.new(name='UVMap')
        for mname, group in by_mat.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in group:
                o.select_set(True)
            bpy.context.view_layer.objects.active = group[0]
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            if len(group) > 1:
                bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            j.name = part + '__' + mname.replace(':', '_')
            j.data.name = j.name
            j.parent = emp
            # one shared normal per flat face; keep the hard edges of the boxes (smooth: as each piece was made)
            degrees = smooth is not None and not isinstance(smooth, bool)
            for poly in j.data.polygons:
                poly.use_smooth = True if degrees else bool(smooth) and poly.use_smooth
            if degrees:   # (furniture: round where the faces turn less than this many degrees, else a hard edge)
                j.data.use_auto_smooth = True; j.data.auto_smooth_angle = math.radians(smooth)
            tris_total += sum(len(p.vertices) - 2 for p in j.data.polygons)
        for lp, name, gx, gy, gz in _lights:
            if lp != part:
                continue
            le = bpy.data.objects.new('light_' + name, None)
            bpy.context.scene.collection.objects.link(le)
            le.location = _g2b(gx, gy, gz)
            le.parent = emp
    if meta:
        bpy.context.scene['kelo'] = json.dumps(meta)
    bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', export_apply=True,
                              export_yup=True, export_extras=True, export_cameras=False, export_lights=False)
    mins = [1e9] * 3
    maxs = [-1e9] * 3
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        for v in o.data.vertices:
            for i in range(3):
                mins[i] = min(mins[i], v.co[i])
                maxs[i] = max(maxs[i], v.co[i])
    size = os.path.getsize(out_path)
    info = {'file': os.path.basename(out_path), 'kb': round(size / 1024, 1), 'tris': tris_total,
            'x_m': round(maxs[0] - mins[0], 3), 'z_m': round(maxs[1] - mins[1], 3), 'h_m': round(maxs[2] - mins[2], 3),
            'parts': sorted(_parts.keys()), 'materials': sorted(_mats.keys()), 'lights': [n for _, n, *_ in _lights]}
    print('KELO_MODEL ' + json.dumps(info))
    if render:
        render_check(render, mins, maxs)
    return info

def render_check(path, mins, maxs):
    """A quick Workbench render from the front-left, above, for looking at the model."""
    sc = bpy.context.scene
    cx, cy, cz = [(a + b) / 2 for a, b in zip(mins, maxs)]
    span = max(maxs[0] - mins[0], maxs[1] - mins[1], maxs[2] - mins[2])
    cam_d = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    # Blender -y is the game's front (+z)
    cam.location = (cx - span * 1.1, cy - span * 1.6, cz + span * 0.8)
    d = (cx - cam.location[0], cy - cam.location[1], cz - cam.location[2])
    cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2)
    sc.camera = cam
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.show_shadows = True
    sc.display.shading.show_cavity = True
    sc.render.resolution_x = 900
    sc.render.resolution_y = 700
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
