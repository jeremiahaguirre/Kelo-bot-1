# The yard-chore machines and the shelter they are kept in (js/chores.js). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/chore_tools.py   (the shelter; the mower and the snow blower are made by chore_machines.py)
#
# Model units are metres (the game scales by 1.6). Each machine's origin is on the ground straight under
# the middle of its handle bar and it points along +z (the way he pushes it).
#
# Published sizes (retailer listings, read through a web search 2026-12-21; the maker's own pages could not
# be opened from the build machine):
#   Mower, EGO POWER+ 21 in self-propelled (LM2135SP / LM2130 family): 21 in (533 mm) deck, 7 in front and
#     9 in rear wheels, 24.0 in (610 mm) wide. Working length 1.70 m and bar height 0.98 m are est.
#   Snow blower, EGO POWER+ SNT2110: 45 in long, 22 in wide, 35 in high (1.143 x 0.559 x 0.889 m), 21 in
#     (533 mm) clearing width, 13 in (330 mm) intake, 8.5 in (216 mm) auger.
#   Charger, EGO CH5500: 8.46 x 7.01 x 11.18 in (215 x 178 x 284 mm).
#   Battery, 56 V 7.5 Ah: 230 x 130 x 160 mm, est.
#   Shelter: an open-ended yard-tool canopy, 2.0 x 1.9 m, 2.3 m to the high eave, est.
import math, os, sys
import bpy, bmesh, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'buildings'))
IN = 0.0254


def rod(part, a, b, r, m, verts=10):
    """A round bar from a to b (game axes, metres)."""
    pa, pb = mathutils.Vector(kb._g2b(*a)), mathutils.Vector(kb._g2b(*b))
    d = pb - pa
    me = bpy.data.meshes.new('r')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=d.length, calc_uvs=True)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('r', me)
    o.data.materials.append(m)
    o.location = (pa + pb) / 2
    o.rotation_mode = 'XYZ'
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return kb._link(o, part)


def shell(part, rings, m):
    """A closed skin through rings of (x, y, z) points, each ring with the same number of points."""
    me = bpy.data.meshes.new('s')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    vs = [[bm.verts.new(kb._g2b(*p)) for p in ring] for ring in rings]
    n = len(rings[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([a[i], a[j], b[j], b[i]])
    bm.faces.new(list(reversed(vs[0])))
    bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('s', me)
    o.data.materials.append(m)
    return kb._link(o, part)


def ring(w, d, y, zc, cut=0.06):
    """A rectangle with cut corners, w wide and d long, at height y, centred at z = zc."""
    x, z = w / 2, d / 2
    return [(-x + cut, y, zc - z), (x - cut, y, zc - z), (x, y, zc - z + cut), (x, y, zc + z - cut),
            (x - cut, y, zc + z), (-x + cut, y, zc + z), (-x, y, zc + z - cut), (-x, y, zc - z + cut)]


def mats():
    return dict(
        green=kb.mat('ct_green', 0x7ab51d, 0.45), black=kb.mat('ct_black', 0x1b1e22, 0.6),
        grey=kb.mat('ct_grey', 0x5b6168, 0.55), rubber=kb.mat('ct_rubber', 0x15171a, 0.92),
        alu=kb.mat('ct_alu', 0xb9bec4, 0.35, 0.8), steel=kb.mat('ct_steel', 0x8b9198, 0.35, 0.85),
        lamp=kb.mat('ct_lamp', 0xf4f7fb, 0.2, 0.0, 0xf4f7fb, 0.6))


def wheel(part, x, z, r, w, M):
    kb.cyl(part, r, w, x, r, z, M['rubber'], verts=24, axis='x')
    kb.cyl(part, r * 0.66, w + 0.008, x, r, z, M['grey'], verts=16, axis='x')
    kb.cyl(part, r * 0.2, w + 0.014, x, r, z, M['green'], verts=10, axis='x')
    for i in range(12):      # tread lugs, so its turning can be seen
        a = i * math.pi / 6
        kb.box(part, w + 0.004, 0.012, 0.012, x, r + math.sin(a) * (r - 0.004), z + math.cos(a) * (r - 0.004), M['black'], rx=0)


def battery(part, x, y, z, M):
    """The 56 V pack, standing with its handle up; (x, y, z) is the middle of its base."""
    shell(part, [ring(0.13, 0.23, y, z, 0.02), ring(0.13, 0.23, y + 0.10, z, 0.02), ring(0.11, 0.20, y + 0.13, z, 0.02)], M['black'])
    kb.box(part, 0.134, 0.03, 0.18, x, y + 0.055, z, M['green'])
    for s in (-1, 1):
        kb.box(part, 0.03, 0.03, 0.018, x, y + 0.14, z + s * 0.07, M['grey'])
    kb.box(part, 0.03, 0.018, 0.158, x, y + 0.157, z, M['grey'])


# ---------------------------------------------------------------- the shelter
def shelter():
    kb.reset(1.0)
    M = mats()
    wood = kb.mat('fin:wood', 0x9a6b43, 0.8)
    post = kb.mat('ct_post', 0x4a3426, 0.8)
    roof = kb.mat('ct_roof', 0x2b3440, 0.5, 0.4)
    W, D = 2.0, 1.9
    # open at both ends: he pushes a machine in from the south (+z) and out at the north (-z)
    for s in (-1, 1):
        for z in (-0.90, 0.90):
            h = 2.28 if z > 0 else 2.08
            kb.box('shelter', 0.09, h + 0.25, 0.09, s * 0.955, (h - 0.25) / 2, z, post)
        for i in range(12):     # 140 mm boards from 0.10 m up, a 10 mm gap between them
            kb.box('shelter', 0.022, 0.14, D - 0.10, s * 0.965, 0.17 + i * 0.15, 0, wood)
        kb.box('shelter', 0.05, 0.12, D + 0.10, s * 0.955, 2.13, 0, post, rx=-math.atan2(0.2, 1.8))
    kb.box('shelter', W + 0.60, 0.05, D + 0.34, -0.10, 2.245, 0, roof, rx=-math.atan2(0.2, 1.8))
    # the charger on the outside of the west wall, 1.0 m up, its cable down to a weatherproof socket
    # (the roof reaches 0.4 m out over it, so it stays dry)
    cx = -0.976
    # (at chest height: he stands with his feet under it, so it is left out of the footprint)
    kb.walk_through(kb.box('charger', 0.178, 0.10, 0.284, cx - 0.089, 0.93, 0, M['grey']))
    kb.walk_through(kb.box('charger', 0.14, 0.02, 0.24, cx - 0.089, 0.985, 0, M['black']))
    kb.walk_through(kb.box('charger', 0.02, 0.30, 0.28, cx - 0.010, 1.06, 0, M['grey']))
    kb.walk_through(kb.box('charger', 0.012, 0.012, 0.05, cx - 0.182, 0.945, 0.06, kb.mat('ct_led', 0x37d67a, 0.3, 0.0, 0x37d67a, 1.5)))
    kb.walk_through(rod('charger', (cx - 0.02, 0.90, 0.10), (cx - 0.02, 0.45, 0.20), 0.006, M['black'], 8))
    kb.walk_through(kb.box('charger', 0.05, 0.12, 0.09, cx - 0.025, 0.42, 0.20, M['grey']))
    kb.finish(os.path.join(OUT, 'chore-shelter.glb'), render=os.environ.get('KELO_RENDER') and os.environ['KELO_RENDER'] + '-shelter.png',
              meta={'prop': 'chore_shelter', 'units_per_model': 1.0, 'charger': [cx - 0.089, 0.995, 0], 'bays': [-0.5, 0.5]})


if __name__ == '__main__':      # (push_tools.py uses the helpers above)
    shelter()
