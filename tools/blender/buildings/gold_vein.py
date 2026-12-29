# The gold vein in the north-west foothills (js/readydeeds.js: he crouches before it and looks). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/gold_vein.py
#
# A low outcrop of dark slate, a quartz vein through it with threads and grains of native gold, as lode gold stands in British Columbia's
# hills (est., after pictures of orogenic veins in outcrop: the vein a hand to a foot wide, white and rust-stained at its edges, gold in thin
# threads and grains of 3 to 10 mm, rich ones, so that they can be seen). The outcrop 2.3 m wide, 1.0 m deep, 0.85 m high; the vein 0.22 to 0.30 m wide, leaning.
# In metres. Origin: the foot of its face, on the ground; it looks to +z. It goes 0.7 m below the ground, so nothing hangs over a slope.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
from mathutils import Vector, noise
import kb

kb.reset(1.0)
slate = kb.mat('vein_slate', 0xa3a5a4, 0.9); slate2 = kb.mat('vein_slate_dark', 0x858887, 0.92); rust = kb.mat('vein_rust', 0xb07a48, 0.95)
quartz = kb.mat('vein_quartz', 0xe9e4da, 0.45); gold = kb.mat('vein_gold', 0xffc23a, 0.35, 0.25)
R = random.Random(8)

def mesh(bm, name, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); me.materials.append(m); kb._link(o, 'body'); return o

def slab(x, z, w, d, h, lean, m, seed):
    """One leaning bed of slate: a box cut fine and broken along its edges; its foot 0.7 m under the ground."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    for v in bm.verts:
        q = Vector((v.co.x * w, v.co.y * d, (v.co.z + 0.5) * (h + 0.7)))
        n = noise.noise_vector(q * 3.1 + Vector((seed, seed * 2, 0))); top = max(0.0, v.co.z)
        q += Vector((n.x * 0.045, n.y * 0.05, n.z * 0.07 * (1 + 2 * top)))
        q.x += (q.z - 0.7) * lean; q.y *= 1 - 0.35 * top
        v.co = (q.x + x, -(z) + q.y, q.z - 0.7)
    return mesh(bm, 'slate', m)

# the beds, side by side, stepping down to both ends; a gap left for the vein
LEAN = 0.28
for i, (x, w, d, h, z) in enumerate(((-1.02, .34, .62, .30, -.42), (-.74, .32, .80, .52, -.46), (-.45, .34, .92, .74, -.50), (.17, .36, .95, .85, -.50), (.48, .34, .86, .66, -.47), (.78, .34, .70, .44, -.45), (1.05, .28, .52, .24, -.40))):
    slab(x, z, w, d, h, LEAN, slate if i % 2 else slate2, 3.0 + i * 1.7)

def face(u, s):
    """A point of the vein's front: u 0..1 up it, s -1..1 across. In Blender's axes (y to the back)."""
    h = -0.05 + 0.86 * u; wide = 0.115 + 0.03 * math.sin(u * 7 + 1); x = -0.14 + h * LEAN + s * wide + 0.02 * math.sin(u * 11)
    y = 0.02 + 0.10 * u + 0.022 * noise.noise(Vector((x * 9, h * 9, 1.0))) + 0.03 * s * s
    return Vector((x, y, h))
bm = bmesh.new(); N, M = 22, 8; g = [[bm.verts.new(face(i / N, -1 + 2 * j / M)) for j in range(M + 1)] for i in range(N + 1)]
back = [[bm.verts.new(face(i / N, -1 + 2 * j) + Vector((0, 0.7, 0))) for j in (0, 1)] for i in (0, N)]
for i in range(N):
    for j in range(M): bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
bm.faces.new([*g[N], back[1][1], back[1][0]])
bm.faces.new([*(g[i][0] for i in range(N, -1, -1)), back[0][0], back[1][0]]); bm.faces.new([*(g[i][M] for i in range(N + 1)), back[1][1], back[0][1]])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); q = mesh(bm, 'quartz', quartz)
q.data.materials.append(rust)
for p in q.data.polygons:
    c = p.center; s = abs((c.x + 0.14 - c.z * LEAN) / 0.13)
    if c.y < 0.3 and s > 0.62 and noise.noise(c * 14) > -0.1: p.material_index = 1

def grain(p, r, flat=0.5):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    a = [R.uniform(0.7, 1.4) for _ in range(3)]
    for v in bm.verts: k = R.uniform(0.75, 1.2); v.co = (p.x + v.co.x * r * a[0] * k, p.y + v.co.y * r * flat * k, p.z + v.co.z * r * a[2] * k)
    kb.walk_through(mesh(bm, 'gold', gold))
# threads: strings of flat grains wandering up the vein, and single grains between them
for t in range(6):
    u, s = R.uniform(0.12, 0.7), R.uniform(-0.45, 0.45); du, ds = R.uniform(0.012, 0.022), R.uniform(-0.05, 0.05)
    for k in range(R.randint(9, 16)):
        grain(face(u, s) - Vector((0, 0.001, 0)), R.uniform(0.0045, 0.0105)); u += du; s += ds + R.uniform(-0.06, 0.06)
        if u > 0.93 or abs(s) > 0.75: break
for k in range(26): grain(face(R.uniform(0.1, 0.92), R.uniform(-0.6, 0.6)), R.uniform(0.003, 0.007))
# broken stone at its foot, two of them quartz
for k in range(13):
    x, z, r = R.uniform(-1.15, 1.2), R.uniform(0.02, 0.30), R.uniform(0.04, 0.10); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in bm.verts: v.co = (x + v.co.x * R.uniform(0.8, 1.4), -z + v.co.y * R.uniform(0.8, 1.2), r * 0.3 + v.co.z * R.uniform(0.6, 0.9))
    kb.walk_through(mesh(bm, 'chip', quartz if k in (3, 8) else slate if k % 2 else slate2))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'gold-vein.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'gold_vein', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
