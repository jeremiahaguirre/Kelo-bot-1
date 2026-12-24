# Kelo-1 plant modelling kit (headless Blender 4.x; original work, CC0). Builds on ../vehicles/vkit.py.
#
# Frame: metres, x east (the way the trucks drive along the load lane), y up, z south (toward the lane);
# the origin is the plant's load point on the ground (the middle of the load lane under the chute or the
# silo gate). The game puts it at the plant's origin and scales it 1.6 units a metre (js/plantsite.js).
#
# Nodes in the file:
#   <piece>[_solid|_round]  a top-level Empty for each piece; custom property plantLabel is what the
#                           game's hover label says. "_solid" (a box) and "_round" (a circle) block walking
#                           and driving: the collider is that piece's real bounds (written to <name>.solids.json
#                           with the marks, joined into js/plantmodeldata.js by scripts/plant-models.mjs).
#   moving parts            Empties the game animates, named in the model scripts (belt_*, screw_*_spin,
#                           drum_spin, gate_*, screen, beacon_*, flame, glow, fill_*).
#   mark_<name>             where Kelo-1 stands, climbs or works (custom property mark = what he does there).
# Materials: "tex:<set>" gets the CC0 texture set assets/textures/cc0/<set>_*_1k.webp in the game (the UVs
# here are in metres / TILE); "belt" gets the scrolling belt texture; "beacon_*", "glow" and "flame" are
# emissive and driven by the game. Anything tagged detail (rails, rungs, idlers, bolts) is left out of the
# far version <name>-far.glb, which is the same model with every remaining piece joined per material.
import os, sys, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
import bpy, bmesh
from mathutils import Vector, Matrix
import vkit
from vkit import reset, mat, empty, box, cyl, rod, g2b, join_parts, bbox, stats, render  # noqa: F401

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'plant'))
TILE = 2.0          # metres of surface per texture tile
RAIL_H = 1.1        # handrails 1.1 m (OSHA 1910.29: 42 in +/- 3 in)
RUNG = 0.30         # ladder rungs every 0.30 m (OSHA 1910.23: 16 in max, 10 in min)

def piece(name, label, solid=None, loc=(0, 0, 0)):
    e = empty(name + ('_' + solid if solid else ''), loc)
    e['plantLabel'] = label
    return e

def node(name, loc, parent, label=None, rx=0.0, ry=0.0, rz=0.0):
    e = empty(name, loc, parent, rz=rz, ry=ry, rx=rx)
    if label:
        e['plantLabel'] = label
    return e

def mark(name, x, y, z, what):
    e = empty('mark_' + name, (x, y, z))
    e['mark'] = what
    return e

def detail(*objs):
    for o in objs:
        if o is not None:
            o['detail'] = 1
    return objs[0] if len(objs) == 1 else objs

def control_panel(name, label, x, z, ry, mats):
    """A free-standing operator's panel on a post (an HMI enclosure of 0.60 x 0.44 x 0.18 m, est.): its sloped face
    looks to local +z, turned by ry. mats: body, dark, galv, glass, green, amber, red, yellow. Its middle is 1.12 m up,
    where a standing man's hands are. Marks: where he stands before it and the middle of its face."""
    p = piece(name, label, 'solid')
    n = node(name + '_post', (x, 0, z), p, ry=ry)
    tilt = math.radians(-22)
    box(name + '_foot', (0.36, 0.02, 0.36), (0, 0.01, 0), mats['galv'], n)
    box(name + '_stem', (0.10, 0.96, 0.08), (0, 0.49, -0.03), mats['dark'], n)
    h = node(name + '_head', (0, 1.12, 0), n, rx=tilt)
    box(name + '_case', (0.60, 0.44, 0.18), (0, 0, 0), mats['body'], h, bevel=0.012)
    box(name + '_hood', (0.62, 0.02, 0.26), (0, 0.23, 0.03), mats['dark'], h)
    f = 0.09
    detail(box(name + '_plate', (0.54, 0.38, 0.006), (0, 0, f), mats['galv'], h),
           box(name + '_screen', (0.24, 0.15, 0.012), (0, 0.08, f), mats['glass'], h))
    for i, m in enumerate(('green', 'red', 'amber', 'dark')):
        for j in range(2):
            detail(cyl(name + '_button', 0.017, 0.028, ((-0.22, -0.15, 0.15, 0.22)[i], -0.06 - 0.075 * j, f + 0.008), mats[m], 'z', h, 14))
    detail(cyl(name + '_stop_ring', 0.042, 0.008, (0, -0.10, f + 0.003), mats['yellow'], 'z', h, 18),
           cyl(name + '_stop', 0.028, 0.045, (0, -0.10, f + 0.018), mats['red'], 'z', h, 18))
    s, c = math.sin(ry), math.cos(ry)
    out = lambda d: (x + s * d, z + c * d)
    a, b = out(0.62), out(0.135)
    mark('control', a[0], 0.0, a[1], 'work: at the operator\'s panel, facing it')
    mark('panel', b[0], 1.10, b[1], 'hands: the buttons of the operator\'s panel')
    return p

# --- UVs ---------------------------------------------------------------------------------------------
def _uv_layer(me):
    return me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')

def uv_box(o, tile=TILE):
    """Box-project UVs in metres / tile, by each face's main axis (local coordinates)."""
    me = o.data
    uv = _uv_layer(me)
    for p in me.polygons:
        n = p.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (v[a] / tile, v[b] / tile)
    return o

def uv_cyl(o, axis, tile=TILE):
    """Cylindrical UVs round a game axis: u round the circumference (metres / tile), v along the axis."""
    me = o.data
    uv = _uv_layer(me)
    # Blender local frame: game x -> x, game y -> z, game z -> -y
    ia = {'x': 0, 'y': 2, 'z': 1}[axis]
    others = [i for i in range(3) if i != ia]
    for p in me.polygons:
        cap = abs(p.normal[ia]) > 0.9
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            if cap:
                uv.data[li].uv = (v[others[0]] / tile, v[others[1]] / tile)
            else:
                r = math.hypot(v[others[0]], v[others[1]])
                ang = math.atan2(v[others[1]], v[others[0]])
                uv.data[li].uv = (ang * max(r, 0.01) / tile, v[ia] / tile)
    return o

def tbox(name, size, loc, material, parent=None, tile=TILE, **kw):
    return uv_box(box(name, size, loc, material, parent, **kw), tile)

def tcyl(name, r, depth, loc, material, axis='y', parent=None, tile=TILE, **kw):
    return uv_cyl(cyl(name, r, depth, loc, material, axis, parent, **kw), axis, tile)

def frustum(name, top, bot, h, loc, material, parent=None, open_top=False, open_bottom=False):
    """A rectangular frustum: top (w x d) at loc.y + h/2, bottom (w x d) at loc.y - h/2 (a hopper or a heap)."""
    bm = bmesh.new()
    vs = []
    for (w, d, y) in ((bot[0], bot[1], -h / 2), (top[0], top[1], h / 2)):
        for (sx, sz) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            vs.append(bm.verts.new(g2b(sx * w / 2, y, sz * d / 2)))
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vs[i], vs[j], vs[4 + j], vs[4 + i]))
    if not open_bottom:
        bm.faces.new(vs[0:4])
    if not open_top:
        bm.faces.new(vs[4:8])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if open_top or open_bottom:
        # an open hopper is seen from inside too: give its sides a thickness of 6 mm
        bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.006)
    return vkit._obj(name, bm, material, parent, loc, None)

# --- A box from a to b (a beam, a belt, a chute), its local x along a->b -----------------------------
def beam(name, a, b, w, h, material, parent=None, up=(0, 1, 0), uv_along=None):
    va, vb = Vector(a), Vector(b)
    d = vb - va
    L = d.length
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * L, v.co.y * w, v.co.z * h))   # x along, y across, z up (a temporary frame)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    vkit._link(o)
    if parent is not None:
        o.parent = parent
    if uv_along:
        uv = _uv_layer(me)
        for p in me.polygons:
            for li in p.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co
                uv.data[li].uv = ((v.x + L / 2) / uv_along, v.y / w + 0.5)
    # orient: x along d, z (up) as close to `up` as it can be, in Blender's frame
    xb = g2b(*d).normalized()
    upb = g2b(*up).normalized()
    if abs(xb.dot(upb)) > 0.999:
        upb = g2b(0, 0, 1)
    yb = upb.cross(xb).normalized()
    zb = xb.cross(yb).normalized()
    M = Matrix((xb, yb, zb)).transposed().to_4x4()
    mid = (va + vb) / 2
    o.matrix_basis = Matrix.Translation(g2b(*mid)) @ M
    for p in me.polygons:
        p.use_smooth = False
    return o

# --- Steel kit ----------------------------------------------------------------------------------------
def legs(name, x0, x1, z0, z1, y0, y1, size, material, parent, brace=True):
    """Four columns at the corners of x0..x1, z0..z1, with X bracing on each side."""
    out = []
    for x in (x0, x1):
        for z in (z0, z1):
            out.append(box(name, (size, y1 - y0, size), (x, (y0 + y1) / 2, z), material, parent))
    if brace and y1 - y0 > 1.5:
        mid = (y0 + y1) / 2
        for (ax, az, bx, bz) in ((x0, z0, x1, z0), (x0, z1, x1, z1), (x0, z0, x0, z1), (x1, z0, x1, z1)):
            if math.hypot(bx - ax, bz - az) < 0.5:
                continue
            detail(rod(name + '_brace', (ax, y0 + 0.4, az), (bx, mid, bz), size * 0.22, material, parent, 6),
                   rod(name + '_brace', (bx, y0 + 0.4, bz), (ax, mid, az), size * 0.22, material, parent, 6))
    return out

def rail(parent, a, b, y, material, posts=1.8):
    """A handrail from a (x, z) to b (x, z) on a floor at height y: top rail, mid rail, posts, toe board."""
    ax, az = a; bx, bz = b
    L = math.hypot(bx - ax, bz - az)
    if L < 0.05:
        return
    detail(rod('rail_top', (ax, y + RAIL_H, az), (bx, y + RAIL_H, bz), 0.025, material, parent, 6),
           rod('rail_mid', (ax, y + RAIL_H / 2, az), (bx, y + RAIL_H / 2, bz), 0.02, material, parent, 6),
           beam('toe_board', (ax, y + 0.05, az), (bx, y + 0.05, bz), 0.01, 0.1, material, parent))
    n = max(1, int(math.ceil(L / posts)))
    for i in range(n + 1):
        t = i / n
        x, z = ax + (bx - ax) * t, az + (bz - az) * t
        detail(box('rail_post', (0.04, RAIL_H, 0.04), (x, y + RAIL_H / 2, z), material, parent))

def platform(parent, x0, x1, z0, z1, y, deck, railmat, sides=('n', 's', 'e', 'w'), gap=None):
    """A grating floor (0.05 m) at height y with handrails on the given sides. gap = (side, c0, c1): an opening
    for a ladder or stair in that side's rail."""
    box('grating', (x1 - x0, 0.05, z1 - z0), ((x0 + x1) / 2, y - 0.025, (z0 + z1) / 2), deck, parent)
    seg = {'n': ((x0, z0), (x1, z0)), 's': ((x0, z1), (x1, z1)), 'w': ((x0, z0), (x0, z1)), 'e': ((x1, z0), (x1, z1))}
    for s in sides:
        a, b = seg[s]
        if gap and gap[0] == s:
            c0, c1 = gap[1], gap[2]
            if s in 'ns':
                rail(parent, a, (c0, a[1]), y, railmat); rail(parent, (c1, a[1]), b, y, railmat)
            else:
                rail(parent, a, (a[0], c0), y, railmat); rail(parent, (a[0], c1), b, y, railmat)
        else:
            rail(parent, a, b, y, railmat)

def ladder(name, x, z, y0, y1, out, material, parent, cage=True):
    """A fixed ladder 0.45 m wide (rails 0.45 m apart, OSHA 1910.23: 16 in clear), rungs every 0.30 m, a cage
    from 2.2 m up (OSHA 1910.28 for older ladders over 24 ft). `out` is the side he climbs on: 'n', 's', 'e', 'w'.
    Returns the foot and top points (where he stands)."""
    ox, oz = {'n': (0, -1), 's': (0, 1), 'e': (1, 0), 'w': (-1, 0)}[out]
    sx, sz = abs(oz) * 0.225, abs(ox) * 0.225
    for s in (-1, 1):
        detail(box(name + '_rail', (0.05, y1 - y0 + 1.0, 0.05), (x + s * sx, (y0 + y1 + 1.0) / 2, z + s * sz), material, parent))
    y = y0 + RUNG
    while y < y1 + 0.01:
        detail(rod(name + '_rung', (x - sx, y, z - sz), (x + sx, y, z + sz), 0.016, material, parent, 6))
        y += RUNG
    if cage and y1 - y0 > 3.0:
        yc = y0 + 2.2
        while yc < y1 + 1.0:
            # a hoop 0.7 m out from the rungs
            for s in (-1, 1):   # (each hoop bolted to the ladder's rails)
                detail(rod(name + '_hoop', (x + s * sx, yc, z + s * sz), (x + s * sx * 1.6, yc, z + s * sz * 1.6), 0.02, material, parent, 6))
                detail(rod(name + '_hoop', (x + s * sx * 1.6, yc, z + s * sz * 1.6), (x + s * sx * 1.6 + ox * 0.7, yc, z + s * sz * 1.6 + oz * 0.7), 0.02, material, parent, 6))
            detail(rod(name + '_hoop', (x - sx * 1.6 + ox * 0.7, yc, z - sz * 1.6 + oz * 0.7), (x + sx * 1.6 + ox * 0.7, yc, z + sz * 1.6 + oz * 0.7), 0.02, material, parent, 6))
            yc += 1.2
        for s in (-1, 0, 1):
            detail(rod(name + '_cagebar', (x + s * sx * 1.6 + ox * 0.7, y0 + 2.2, z + s * sz * 1.6 + oz * 0.7), (x + s * sx * 1.6 + ox * 0.7, y1 + 1.0, z + s * sz * 1.6 + oz * 0.7), 0.015, material, parent, 6))
    return (x + ox * 0.6, y0, z + oz * 0.6), (x - ox * 0.6, y1, z - oz * 0.6)

def stair(name, x, z0, z1, y0, y1, w, material, parent):
    """A straight steel stair along z (from z0 at y0 to z1 at y1), w wide, risers about 0.19 m, with handrails."""
    n = max(2, int(round((y1 - y0) / 0.19)))
    for i in range(n):
        t = (i + 0.5) / n
        box(name + '_tread', (w, 0.04, abs(z1 - z0) / n + 0.05), (x, y0 + (i + 1) * (y1 - y0) / n - 0.02, z0 + (z1 - z0) * t), material, parent)
    for s in (-1, 1):
        beam(name + '_stringer', (x + s * w / 2, y0 + 0.14, z0), (x + s * w / 2, y1 + 0.14, z1), 0.06, 0.25, material, parent)
        detail(rod(name + '_handrail', (x + s * w / 2, y0 + RAIL_H, z0), (x + s * w / 2, y1 + RAIL_H, z1), 0.025, material, parent, 6))
        for t in (0.04, 0.5, 0.96)[::1 if abs(z1 - z0) > 1.5 else 2]:   # (its posts, on the stringer)
            yp, zp = y0 + (y1 - y0) * t, z0 + (z1 - z0) * t
            detail(rod(name + '_post', (x + s * w / 2, yp + 0.14, zp), (x + s * w / 2, yp + RAIL_H, zp), 0.02, material, parent, 6))

def conveyor(name, label, a, b, width, frame, beltmat, parent=None, cover=None, idlers=True):
    """A troughed belt conveyor from a to b (points on the belt's top): an Empty belt_<name> holding the
    belt (material 'belt', UVs along it for the scrolling texture), the stringers each side, idlers and the
    head and tail pulleys. Returns the Empty."""
    e = node('belt_' + name, (0, 0, 0), parent, label)
    va, vb = Vector(a), Vector(b)
    d = (vb - va); L = d.length; t = d / L
    beam(name + '_belt', a, b, width, 0.03, beltmat, e, uv_along=1.0)
    lo = lambda p: tuple(Vector(p) - Vector((0, 0.35, 0)))
    side = Vector((-t.z, 0, t.x)).normalized() if abs(t.y) < 0.999 else Vector((0, 0, 1))
    for s in (-1, 1):
        off = side * s * (width / 2 + 0.12)   # (one each side: both stood on the same one)
        beam(name + '_stringer', tuple(va + off - Vector((0, 0.2, 0))), tuple(vb + off - Vector((0, 0.2, 0))), 0.1, 0.3, frame, e)
    beam(name + '_return', lo(a), lo(b), width, 0.015, beltmat, e)
    for p in (va, vb):
        cyl(name + '_pulley', 0.25, width + 0.16, tuple(p - Vector((0, 0.2, 0))), frame, 'x' if abs(t.z) > abs(t.x) else 'z', e, 14)
    if idlers:
        n = max(1, int(L / 1.2))
        for i in range(1, n):
            p = va + d * (i / n) - Vector((0, 0.072, 0))
            detail(rod(name + '_idler', tuple(p - side * width / 2), tuple(p + side * width / 2), 0.06, frame, e, 8))
    if cover is not None:
        # a hooped weather cover over the belt
        beam(name + '_cover', tuple(va + Vector((0, 0.45, 0))), tuple(vb + Vector((0, 0.45, 0))), width + 0.2, 0.04, cover, e)
        n = max(2, int(L / 2.5))
        for i in range(n + 1):   # (its hoops, on the stringers)
            p = va + d * ((i + 0.1) / (n + 0.2))
            for s in (-1, 1):
                detail(rod(name + '_hoop', tuple(p + side * s * (width / 2 + 0.09) - Vector((0, 0.1, 0))), tuple(p + side * s * (width / 2 + 0.09) + Vector((0, 0.45, 0))), 0.02, cover, e, 6))
    return e

# --- Finishing: join, colliders, marks, near and far files --------------------------------------------
def _game(v):
    return (v.x, v.z, -v.y)

def _bounds(objs):
    lo = [1e9] * 3; hi = [-1e9] * 3
    for o in objs:
        if o.type != 'MESH':
            continue
        for v in o.data.vertices:
            g = _game(o.matrix_world @ v.co)
            for i in range(3):
                lo[i] = min(lo[i], g[i]); hi[i] = max(hi[i], g[i])
    return lo, hi

def _desc(o):
    out = []
    for c in o.children:
        out.append(c); out.extend(_desc(c))
    return out

def _desc_solid(o):
    """A piece's meshes without its details (rails, rungs, braces): the collider is the piece's body."""
    out = []
    for c in o.children:
        if c.type == 'EMPTY' and c.name.endswith('_detail'):
            continue
        out.append(c); out.extend(_desc_solid(c))
    return out

def finish(name, spec):
    """Join, write <name>.glb (near), <name>-far.glb (far) and <name>.solids.json; print the measures."""
    os.makedirs(OUT, exist_ok=True)
    # details go on their own Empty under their part (so joining keeps them apart and the far file drops them)
    bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.get('detail')]:
        p = o.parent
        key = (p.name if p else 'root') + '_detail'
        d = bpy.data.objects.get(key)
        if d is None:
            d = bpy.data.objects.new(key, None)
            vkit._link(d)
            d['detail'] = 1
            if p is not None:
                d.parent = p
                d.matrix_parent_inverse = Matrix.Identity(4)
            bpy.context.view_layer.update()
        w = o.matrix_world.copy()
        o.parent = d
        o.matrix_parent_inverse = Matrix.Identity(4)
        o.matrix_basis = d.matrix_world.inverted() @ w
        del o['detail']
    bpy.context.view_layer.update()
    join_parts()
    bpy.context.view_layer.update()
    tops = [o for o in bpy.data.objects if o.parent is None and o.type == 'EMPTY']
    solids, labels, marks = [], {}, {}
    for e in tops:
        if e.name.startswith('mark_'):
            g = _game(e.matrix_world.translation)
            marks[e.name[5:]] = {'x': round(g[0], 3), 'y': round(g[1], 3), 'z': round(g[2], 3), 'what': e.get('mark', '')}
            continue
        if 'plantLabel' in e:
            labels[e.name] = e['plantLabel']
        kind = 'round' if e.name.endswith('_round') else 'solid' if e.name.endswith('_solid') else None
        if not kind:
            continue
        lo, hi = _bounds(_desc_solid(e))
        solids.append({'piece': e.name, 'label': e.get('plantLabel', e.name), 'round': kind == 'round',
                       'x': round((lo[0] + hi[0]) / 2, 3), 'z': round((lo[2] + hi[2]) / 2, 3),
                       'w': round(hi[0] - lo[0], 3), 'd': round(hi[2] - lo[2], 3), 'y0': round(lo[1], 3), 'y1': round(hi[1], 3)})
    lo, hi = bbox()
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True,
                              export_extras=True, export_cameras=False, export_lights=False, export_materials='EXPORT')
    tris, drawn = stats()
    print('PKIT %s: %.0f KB, %d tris, size x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (name, os.path.getsize(path) / 1024, drawn, lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
    with open(os.path.join(OUT, name + '.solids.json'), 'w') as f:
        json.dump({'model': name + '.glb', 'far': name + '-far.glb', 'spec': spec, 'bounds': [lo, hi],
                   'solids': solids, 'marks': marks, 'labels': labels}, f, indent=1, sort_keys=True)
    # far: the same model without its details and without the game's effects, every mesh joined per material
    gone = set()
    for o in bpy.data.objects:
        if o.get('detail') or o.name.startswith('mark_') or o.get('nofar'):
            gone.add(o.name)
            gone.update(c.name for c in _desc(o))
    for n in gone:
        bpy.data.objects.remove(bpy.data.objects[n])
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in meshes:
        w = o.matrix_world.copy()
        o.parent = None
        o.matrix_basis = w
        if o.data.users > 1:
            o.data = o.data.copy()
        o.data.transform(o.matrix_basis)
        o.matrix_basis = Matrix.Identity(4)
    for o in [o for o in bpy.data.objects if o.type == 'EMPTY']:
        bpy.data.objects.remove(o)
    by = {}
    for o in meshes:
        by.setdefault(o.data.materials[0].name, []).append(o)
    for mname, objs in by.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1:
            bpy.ops.object.join()
        objs[0].name = 'far_' + mname
    far = os.path.join(OUT, name + '-far.glb')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath=far, export_format='GLB', export_apply=True, export_yup=True,
                              export_extras=False, export_cameras=False, export_lights=False, export_materials='EXPORT')
    tf, df = stats()
    print('PKIT %s-far: %.0f KB, %d tris, %d meshes' % (name, os.path.getsize(far) / 1024, df, len([o for o in bpy.data.objects if o.type == 'MESH'])))
