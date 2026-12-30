# Light baked in Blender for a room of the game (Cycles, with bounces): .claude/plans/la-realism.md is the recipe.
# Everything of the room is one object while it is baked; each of its materials is named '<part>|<what>'. Layers of texture coordinates:
#   UVMap    real metres on the piece itself, v along its grain (uv0): the game divides by the surface's own size
#   UVLight  the room's one light picture (atlas), no place used twice
# Two pictures: day (sky through the glass and what sun and sky give back; NOT the sun itself, the game's own stays live) and night (its lamps).
# Light is kept as sqrt(light / range) in 8 bits. Original work, CC0.
import bpy, bmesh, math, os, random, subprocess, tempfile, time
import numpy as np
from mathutils import Vector

T0 = time.time()
def say(*a): print('[bake %5.1fs]' % (time.time() - T0), *a, flush=True)

def uv0(o, seed=None):
    """Lay a piece out in metres: the grain (v) runs along its longest side, every piece from another place of the picture."""
    me = o.data
    if 'UVMap' in me.uv_layers or not me.polygons: return
    n = len(me.vertices); co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) * np.array(o.scale)
    d = co.max(0) - co.min(0); g = int(np.argmax(d)); rn = random.Random(hash((o.name, seed, round(float(co.sum()), 3))))
    off = np.array([rn.uniform(0, 7), rn.uniform(0, 7)])
    m = len(me.polygons); no = np.empty(m * 3, 'f'); me.polygons.foreach_get('normal', no); ax = np.abs(no.reshape(-1, 3)).argmax(1)
    tot = np.empty(m, 'i'); me.polygons.foreach_get('loop_total', tot); la = np.repeat(ax, tot); vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi)
    P = co[vi]; uv = np.empty((len(vi), 2), 'f')
    for a in range(3):
        s = la == a; r = [i for i in range(3) if i != a]; v = g if g in r else r[1]; u = r[0] if r[0] != v else r[1]
        uv[s, 0] = P[s, u]; uv[s, 1] = P[s, v]
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', (uv + off).ravel().astype('f'))

def join(objs, name='BAKE'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o

def atlas(objs, size, weight=lambda o: 1.0, margin=3, angle=60):
    """UVLight for all of them in one picture; weight: how fine a piece's light is kept beside the others'. Give pieces with their own layout (a flat floor) a 'UVLight' in metres first."""
    todo = []
    for o in objs:
        if 'UVLight' not in o.data.uv_layers: o.data.uv_layers.new(name='UVLight', do_init=False); todo.append(o)
        o.data.uv_layers.active = o.data.uv_layers['UVLight']
    bpy.ops.object.select_all(action='DESELECT')
    for o in todo: o.select_set(True)
    if todo:
        bpy.context.view_layer.objects.active = todo[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0, scale_to_bounds=False, correct_aspect=False); bpy.ops.object.mode_set(mode='OBJECT')
    say('unwrapped', len(todo))
    for o in objs:   # (every island to its real size in metres, times its weight)
        me = o.data; n = len(me.loops); uv = np.empty(n * 2, 'f'); L = me.uv_layers['UVLight'].data; L.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        vi = np.empty(n, 'i'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); P = co.reshape(-1, 3)[vi]
        st = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_start', st); tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot)
        nx = np.arange(n) + 1; nx[st + tot - 1] = st; e3 = np.linalg.norm(P[nx] - P, axis=1).sum(); e2 = np.linalg.norm(uv[nx] - uv, axis=1).sum()
        L.foreach_set('uv', (uv * (e3 / max(e2, 1e-9) * weight(o))).ravel())
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=margin / size, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); say('packed')

def used(objs):
    a = 0
    for o in objs:
        me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('loops', t); uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers['UVLight'].data.foreach_get('uv', uv); q = uv.reshape(-1, 2)[t].reshape(-1, 3, 2)
        e, f = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; a += np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / 2
    return a

def cycles(samples, bounces=8):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.max_bounces = bounces; c.diffuse_bounces = bounces; c.glossy_bounces = 3; c.transparent_max_bounces = 8
    c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; c.use_denoising = False; sc.render.threads_mode = 'AUTO'; sc.render.use_persistent_data = True; return sc

def bake(o, size, samples, passes=('DIRECT', 'INDIRECT'), bounces=8):
    """The light that falls on o, as numbers (size x size x 3), denoised."""
    sc = cycles(samples, bounces); img = bpy.data.images.new('light', size, size, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
    for s in o.material_slots:
        nt = s.material.node_tree; k = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); k.name = 'BAKE'; k.image = img; nt.nodes.active = k
        for q in nt.nodes: q.select = q is k
    o.data.uv_layers.active = o.data.uv_layers['UVLight']; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    b = sc.render.bake; b.margin = 0; b.use_clear = True; b.target = 'IMAGE_TEXTURES'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=set(passes), margin=0, use_clear=True); say('baked', passes, samples)
    a = np.empty(size * size * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(size, size, 4); bpy.data.images.remove(img)
    return spread(a[..., :3], a[..., 3] > .5)

def spread(rgb, on, n=24):
    """Fill what no face uses from its neighbours, so that nothing dark runs in over an edge."""
    rgb = rgb.copy(); on = on.copy(); rgb[~on] = 0
    for _ in range(n):
        s = np.zeros_like(rgb); c = np.zeros(on.shape, 'f')
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): r = np.roll(on, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * r[..., None]; c += r
        new = ~on & (c > 0); rgb[new] = s[new] / c[new][:, None]; on |= new
    rgb[~on] = rgb[on].mean(0) if on.any() else 0; return rgb

def _clean_env(): return {k: v for k, v in os.environ.items() if not k.startswith('PYTHON')}
def denoise(rgb):
    """denoise.py beside this file: this Blender has no OpenImageDenoise built in."""
    f = tempfile.mktemp('.raw'); np.ascontiguousarray(rgb, 'f').tofile(f)
    subprocess.run(['python3', '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'denoise.py'), f, str(rgb.shape[1]), str(rgb.shape[0])], check=True, env=_clean_env())
    b = np.fromfile(f, 'f').reshape(rgb.shape); os.remove(f); say('denoised'); return b

def write(rgb, path, rng, q=94):
    """sqrt(light / rng) as a webp picture, top row first (PIL of the system's python writes it)."""
    v = np.sqrt(np.clip(rgb[::-1] / rng, 0, 1)) * 255; v += (np.random.default_rng(3).random(v.shape[:2])[..., None] - .5) * .9
    a = np.clip(np.rint(v), 0, 255).astype('u1'); f = tempfile.mktemp('.raw'); a.tofile(f); os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['python3', '-I', '-c', 'import sys;from PIL import Image;f,w,h,p,q=sys.argv[1:];Image.frombytes("RGB",(int(w),int(h)),open(f,"rb").read()).save(p,"WEBP",quality=int(q),method=5)', f, str(a.shape[1]), str(a.shape[0]), path, str(q)], check=True, env=_clean_env()); os.remove(f)
    say('wrote', os.path.basename(path), a.shape, '%.2f MB' % (os.path.getsize(path) / 1048576), 'range %.3f' % rng, 'over %.3f %%' % ((rgb > rng).mean() * 100))

def parts_out(o, path, root, meta=None):
    """Back into one mesh a part and material ('<part>|<what>' -> '<part>__ph_<what>'), out as .glb, made small by slim.mjs."""
    import json
    o.data.uv_layers.active = o.data.uv_layers['UVMap']; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); E = {}; new = {}
    for p in [q for q in bpy.context.selected_objects if q.type == 'MESH' and q.data.polygons]:
        part, what = p.data.materials[0].name.split('|'); p.name = p.data.name = part + '__ph_' + what
        if part not in E: E[part] = bpy.data.objects.new(part, None); bpy.context.scene.collection.objects.link(E[part])
        p.parent = E[part]; m = new.get(what) or bpy.data.materials.new('ph:' + what); new[what] = m; p.data.materials[0] = m
    bpy.ops.object.select_all(action='DESELECT')
    for e in E.values():
        e.select_set(True)
        for p in e.children: p.select_set(True)
    if meta: bpy.context.scene['kelo'] = json.dumps(meta)
    os.makedirs(os.path.dirname(path), exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_extras=True, export_cameras=False, export_lights=False, export_materials='EXPORT')
    n = sum(sum(len(f.vertices) - 2 for f in p.data.polygons) for e in E.values() for p in e.children); say('parts', len(E), 'meshes', sum(len(e.children) for e in E.values()), 'triangles', n); subprocess.run(['node', os.path.join(root, 'tools/blender/penthouse/slim.mjs'), path], check=True)
