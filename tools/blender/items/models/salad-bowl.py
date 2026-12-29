# A salad to go in a round paper bowl: bowl 0.185 m across, 0.065 m high (est., a 32 oz bowl), 0.092 m with what is in it: leaves, cherry tomatoes, cucumber, carrot, croutons.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset(); random.seed(11)
kraft = mat('kraft', (0.55, 0.37, 0.2), rough=0.85); leafA = mat('leaf', (0.13, 0.36, 0.06), rough=0.55); leafB = mat('leaf_light', (0.36, 0.58, 0.13), rough=0.55); red = mat('tomato', (0.75, 0.05, 0.025), rough=0.25)
cuke = mat('cucumber', (0.62, 0.78, 0.42), rough=0.4); skin = mat('cucumber_skin', (0.07, 0.24, 0.05), rough=0.4); orange = mat('carrot', (0.92, 0.33, 0.04), rough=0.5); bread = mat('crouton', (0.74, 0.47, 0.18), rough=0.8)
lathe([(0.0, 0.0), (0.062, 0.0), (0.0905, 0.063), (0.0925, 0.0635), (0.0925, 0.0655), (0.089, 0.065), (0.0605, 0.0025), (0.0, 0.0025)], kraft, steps=40)
lathe([(0.0, 0.066), (0.04, 0.064), (0.066, 0.058), (0.079, 0.052)], leafA, steps=20)
def leaf(x, y, z, L, w, a, tilt, m):
    vs, fs, nu, nv = [], [], 7, 4
    for i in range(nu):
        u = i / (nu - 1); hw = w * math.sin(math.pi * (0.12 + 0.8 * u)) * (1 + 0.14 * math.sin(u * 19 + a))
        for j in range(nv):
            v = j / (nv - 1) * 2 - 1; vs.append(((u - 0.5) * L, v * hw, 0.010 * math.sin(u * 7 + v * 2 + a) + 0.012 * v * v - 0.03 * (u - 0.5) ** 2 * 4 * L / 0.06))
    for i in range(nu - 1):
        for j in range(nv - 1): k = i * nv + j; fs.append((k, k + nv, k + nv + 1, k + 1))
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    o.location = (x, y, z); o.rotation_euler = (tilt * math.sin(a * 3), tilt * math.cos(a * 2), a); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 0.0012; bpy.ops.object.modifier_apply(modifier='s'); apply(o)
for i in range(30):
    a = i * 2.399; r = 0.054 * math.sqrt((i + 0.5) / 30); leaf(r * math.cos(a), r * math.sin(a), 0.068 + 0.010 * (1 - r / 0.075) + random.uniform(-0.003, 0.003), random.uniform(0.042, 0.056), random.uniform(0.013, 0.018), a + 1.2 + random.random(), 0.28, leafA if i % 3 else leafB)
for i in range(6):
    a = i * 1.05 + 0.3; r = 0.03 + 0.026 * (i % 2); sphere(0.0115, loc=(r * math.cos(a), r * math.sin(a), 0.081 - r * 0.09), m=red, seg=14, rings=8)
for i in range(5):
    a = i * 1.257 + 0.9; r = 0.05; t = (0.35 * math.sin(a), -0.35 * math.cos(a), a); p = (r * math.cos(a), r * math.sin(a), 0.0795); cyl(0.0165, 0.0035, loc=p, m=skin, rot=t, verts=18); cyl(0.0152, 0.0041, loc=p, m=cuke, rot=t, verts=18)
for i in range(16): a = random.random() * 6.28; r = random.uniform(0.005, 0.062); box((0.03, 0.0026, 0.0026), loc=(r * math.cos(a), r * math.sin(a), 0.084 - r * 0.1), m=orange, rot=(random.uniform(-.2, .2), random.uniform(-.25, .25), random.random() * 3.1))
for i in range(6): a = i * 1.05 + 0.8; r = 0.018 + 0.03 * (i % 2); box((0.012, 0.012, 0.011), loc=(r * math.cos(a), r * math.sin(a), 0.0865 - r * 0.1), m=bread, rot=(random.random(), random.random(), a), bevel=0.0015)
export('salad-bowl')
