# Tow chain, 3/8 in grade 70 (links 10 mm thick, 57 mm long outside, 35 mm pitch) with a clevis hook at each end. Parts: coil (gathered in four loops, about
# 0.34 m across, as he carries it) and chain (1.875 m of it pulled straight along its own height, from its foot, js/maintenance.js maintChainDraw).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
from mathutils import Matrix, Vector
reset()
steel = mat('chain', (0.50, 0.47, 0.40), metal=0.85, rough=0.42); hook = mat('hook', (0.62, 0.50, 0.20), metal=0.7, rough=0.45)
PITCH = 0.037
def links(points, name):
    """A link between each point and the next, every other one turned a quarter."""
    vs, fs = [], []; N, M = 12, 5
    for i, (a, b) in enumerate(zip(points, points[1:])):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized(); other = d.cross(side); u = side if i % 2 else other; w = d.cross(u); c = (a + b) / 2; base = len(vs)
        for j in range(N):
            t = math.tau * j / N; ct, st = math.cos(t), math.sin(t); p = c + d * (0.0135 * ct + (0.010 if ct > 0.01 else -0.010 if ct < -0.01 else 0)) + u * (0.0135 * st); out = (d * ct + u * st)
            for k in range(M): q = math.tau * k / M; vs.append(tuple(p + out * 0.005 * math.cos(q) + w * 0.005 * math.sin(q)))
        for j in range(N):
            for k in range(M): fs.append((base + j * M + k, base + ((j + 1) % N) * M + k, base + ((j + 1) % N) * M + (k + 1) % M, base + j * M + (k + 1) % M))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(steel); return o
def hooked(at, up):
    P = [(0, 0, 0), (0, 0, -0.03), (0.018, 0, -0.055), (0.046, 0, -0.06), (0.062, 0, -0.04), (0.06, 0, -0.018)]; out = []
    for p, q in zip(P, P[1:]): f = lambda v: (at[0] + v[0], at[1], at[2] + v[2] * up); out.append(strut(f(p), f(q), 0.009, hook, verts=8)); out.append(sphere(0.009, loc=f(q), m=hook, seg=8, rings=6))
    return out
pts = []; turns = 4; n = int(turns * math.tau * 0.135 / PITCH)
for i in range(n + 1):
    a = turns * math.tau * i / n; r = 0.135 + 0.016 * math.sin(a * 1.27 + 1); pts.append((r * math.cos(a) * 0.86, 0.022 * math.sin(a * 0.73) + 0.026 * (i / n - 0.5) * 2, 0.17 + r * math.sin(a)))
join([links(pts, 'c')] + hooked((pts[0][0] + 0.02, pts[0][1], pts[0][2]), 1) + hooked((pts[-1][0] - 0.01, pts[-1][1] + 0.02, pts[-1][2] - 0.02), 1), 'coil')
k = int(round(1.875 / PITCH)); join([links([(0, 0, 1.875 * i / k) for i in range(k + 1)], 's')] , 'chain')
path = os.path.join(out_dir(), 'tow-chain.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
print('KELO_MODEL tow-chain', [(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), [round(v, 3) for v in o.dimensions]) for o in bpy.data.objects], round(os.path.getsize(path) / 1024, 1), 'kB')
