# The old mine portal in the quarry's back wall (js/nextgen-world.js placeCavern sets it into the rock). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/mine_portal.py
#
# An adit closed off long ago, as they stand in British Columbia's hills. Real size (est., after the common timber set of
# hand-driven adits: 5 x 7 ft clear, posts and cap of 10 to 12 in timber): clear opening 1.8 m wide and 2.1 m high between
# round-worn 0.28 m posts that lean in a little, a 0.32 m cap on them, three such sets 1.3 m apart running back into the
# hill, planks (lagging) behind and over them, rubble on the roof, a dry stone wall at each side, the mouth shut with
# old planks nailed across. In metres. Origin: in the mouth's middle, on the ground before it; it looks to +z, the rock is at -z.
# Posts, walls and planks go DEEP below the ground, so nothing of it hangs over ground that falls away.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
import kb

kb.reset(1.0)
timber = kb.mat('fin:wood', 0xa08a70, 0.95)
plank = kb.mat('fin:paintedwood', 0xb8a488, 0.95)   # (bare, gone grey)
dark = kb.mat('mine_dark', 0x0b0a09, 1.0)
stone = kb.mat('fin:stone', 0xc2c0bf, 0.95)
iron = kb.mat('mine_iron', 0x4a3a30, 0.9, 0.2)
R = random.Random(5)
W, H, T, CAP = 1.8, 2.1, 0.28, 0.32          # clear width and height, post, cap
DEEP, SETS, STEP = 1.2, 4, 1.3               # below ground, timber sets, metres between them
BACK = -(SETS - 1) * STEP - 0.5

def hidden(o):
    """Inside the hill or lying on the roof: nothing to bump into, left out of the footprint."""
    if o:
        kb.walk_through(o)

def rock(x, y, z, sx, sy, sz):
    """A rough block of stone: a sphere of 20 faces pushed out of shape, flat-faced."""
    me = bpy.data.meshes.new('r')
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.5)
    for v in bm.verts:
        k = R.uniform(0.86, 1.14)
        # (squared off, as broken rock is, not round as a pebble)
        c = [math.copysign(abs(q * 2) ** 0.55 / 2, q) * k for q in v.co]
        v.co = (c[0] * sx, c[1] * sz, c[2] * sy)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('r', me)
    o.data.materials.append(stone)
    o.location = kb._g2b(x, y, z)
    o.rotation_euler = (R.uniform(-.12, .12), R.uniform(-.12, .12), R.uniform(-.3, .3))
    return kb._link(o, 'mine_portal')

P = 'mine_portal'
lean = 0.05
for i in range(SETS):
    z = -i * STEP
    for s in (-1, 1):                                                             # the posts, wider apart at the foot
        post = kb.box(P, T, H + DEEP, T, s * (W / 2 + T / 2 + 0.03), (H - DEEP) / 2, z, timber, rz=s * lean)
        if i:
            hidden(post)
    kb.box(P, W + 2 * T + (0.7 if i == 0 else 0.2), CAP, CAP, R.uniform(-.03, .03), H + CAP / 2, z, timber, rz=R.uniform(-.012, .012))
for s in (-1, 1):                                                                 # wedges under the front cap, two iron dogs
    kb.box(P, 0.05, 0.42, 0.03, s * (W / 2 + 0.16), H - 0.02, T / 2 + 0.015, iron)
# Planks behind the posts and over the caps, each a little different
n = 11
for s in (-1, 1):
    for k in range(n):
        y = -DEEP + (k + 0.5) * (H + DEEP + 0.1) / n
        hidden(kb.box(P, 0.05, (H + DEEP) / n - R.uniform(0.0, 0.03), -BACK + R.uniform(0.0, 0.12), s * (W / 2 + T + 0.07 + R.uniform(0, 0.015)), y, BACK / 2 + 0.06, plank))
m = 10
for k in range(m):
    w = W + 2 * T + 0.3
    kb.box(P, w / m - R.uniform(0.0, 0.025), 0.06, -BACK + R.uniform(0.0, 0.22), -w / 2 + (k + 0.5) * w / m, H + CAP + 0.03, BACK / 2 + 0.1, plank)
# The mouth shut: the dark behind, upright planks with gaps, two rails nailed across them, one plank broken off short
kb.box(P, W + 0.3, H + DEEP, 0.03, 0, (H - DEEP) / 2, -0.17, dark)
x = -W / 2
k = 0
while x < W / 2 - 0.08:
    w = min(R.uniform(0.17, 0.25), W / 2 - x)
    top = H - R.uniform(0.0, 0.05) if k != 5 else 1.28
    kb.box(P, w - 0.025, top + DEEP, 0.04, x + w / 2, (top - DEEP) / 2, -0.11 + R.uniform(-.008, .008), plank, rz=R.uniform(-.012, .012))
    x += w; k += 1
for y, a in ((0.5, 0.02), (1.62, -0.03)):
    kb.box(P, W + 0.06, 0.2, 0.05, 0, y, -0.06, timber, rz=a)
    for q in range(7):
        kb.cyl(P, 0.014, 0.02, -0.78 + q * 0.26, y, -0.03, iron, verts=6, axis='z')
# Dry stone at each side, stepped down away from the mouth, its lowest course deep in the ground
for s in (-1, 1):
    x0 = W / 2 + T + 0.14
    for r in range(8):
        y, h = -DEEP + r * 0.42, 0.44
        wide = 2.3 - max(0, r - 2) * 0.33
        xx = 0.0
        while xx < wide:
            w = R.uniform(0.38, 0.68)
            rock(s * (x0 + xx + w / 2), y + h / 2, -0.32 - r * 0.05 + R.uniform(-.05, .05), w * 1.32, h * 1.36, 0.85)
            xx += w
        # (the small stuff between and behind them: no gap to look through)
        kb.box(P, wide + 0.1, 0.44, 0.5, s * (x0 + wide / 2 - 0.05), y + h / 2, -0.42 - r * 0.05, stone)
# Rubble come down on the roof, thicker to the hill
for k in range(26):
    z = -0.35 + (BACK + 0.35) * (k + 0.5) / 26
    rock(R.uniform(-1.05, 1.05), H + CAP + 0.14 + 0.32 * (z / BACK), z, R.uniform(.4, .75), R.uniform(.28, .5), R.uniform(.4, .7))
for k in range(5):                                                                # and a few before the wall's foot
    rock((-1) ** k * R.uniform(1.5, 2.9), 0.06, 0.35 + R.uniform(0, .5), *(R.uniform(.22, .42) for _ in range(3)))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'mine-portal.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'mine_portal', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
