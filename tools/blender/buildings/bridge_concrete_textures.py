# The rail bridge's concrete, baked in Blender (Cycles) to tiling 1k textures for the game (js/railbridge.js).
# Original work, CC0, built on Poly Haven's concrete_wall_003 (CC0, assets/textures/cc0/, see CREDITS.md).
# Run: blender -b --python tools/blender/buildings/bridge_concrete_textures.py
#
# Two sets, each one tile = 3.0 x 3.0 m of wall (the game maps 1 m of wall to 1/3 of the texture):
#   precast_panel  the ramps' retaining walls: precast facing panels 1.5 m wide x 1.5 m high (est.: a common
#                  panel size for precast retaining-wall facing), laid in courses with each course offset by
#                  half a panel, 20 mm joints recessed 12 mm, each panel a slightly different shade, light
#                  mottling and faint rain streaks.
#   cast_concrete  the deck fascia, piers and abutments: the same concrete cast in place, without the panel
#                  joints, with faint form-tie lines every 1.5 m and the same mottling and streaks.
# Every pattern repeats exactly at the tile's edges (the noise is taken on a 4D torus), so the tiles join
# without a seam. Out: assets/textures/blender/<set>_diff_1k.webp (sRGB colour), _nor_gl_1k.webp (OpenGL
# tangent-space normal, as three.js reads it) and _rough_1k.webp (roughness, linear).
import bpy, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
SRC = os.path.join(REPO, 'assets', 'textures', 'cc0')
OUT = os.path.join(REPO, 'assets', 'textures', 'blender')
RES = 1024
TILE_M = 3.0
PANEL_M = 1.5
JOINT_M = 0.020
JOINT_DEPTH_M = 0.012

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False   # (this Blender build has no denoiser, and a bake that asks for one writes nothing)
    sc.render.bake.margin = 0
    # a 1 x 1 plane with UVs 0..1: the whole tile
    bpy.ops.mesh.primitive_plane_add(size=1.0)
    return bpy.context.active_object

def node(nt, kind, x=0, y=0, **inputs):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n

def math_node(nt, op, a, b=None, x=0, y=0):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    n.location = (x, y)
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]

def torus_noise(nt, uv, ru, rv, scale, detail, rough, seed):
    """Seamless noise over the tile: u and v each go once round a circle (radius ru, rv; bigger = finer
    along that direction), which puts the tile on a torus in 4D."""
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv, sep.inputs[0])
    tau = 2 * math.pi
    au = math_node(nt, 'MULTIPLY', sep.outputs[0], tau)
    av = math_node(nt, 'MULTIPLY', sep.outputs[1], tau)
    cu = math_node(nt, 'MULTIPLY', math_node(nt, 'COSINE', au), ru)
    su = math_node(nt, 'MULTIPLY', math_node(nt, 'SINE', au), ru)
    cv = math_node(nt, 'MULTIPLY', math_node(nt, 'COSINE', av), rv)
    sv = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', math_node(nt, 'SINE', av), rv), seed)
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(cu, comb.inputs[0]); nt.links.new(su, comb.inputs[1]); nt.links.new(cv, comb.inputs[2])
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.noise_dimensions = '4D'
    nt.links.new(comb.outputs[0], nz.inputs['Vector'])
    nt.links.new(sv, nz.inputs['W'])
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = detail
    nz.inputs['Roughness'].default_value = rough
    return nz.outputs['Fac']

def mix(nt, fac, a, b, blend='MIX'):
    n = nt.nodes.new('ShaderNodeMix')
    n.data_type = 'RGBA'
    n.blend_type = blend
    for slot, v in ((0, fac), (6, a), (7, b)):
        if isinstance(v, (int, float)):
            n.inputs[slot].default_value = v
        elif isinstance(v, tuple):
            n.inputs[slot].default_value = v
        else:
            nt.links.new(v, n.inputs[slot])
    return n.outputs[2]

def ramp(nt, fac, stops):
    n = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(fac, n.inputs[0])
    cr = n.color_ramp
    while len(cr.elements) > len(stops):
        cr.elements.remove(cr.elements[-1])
    while len(cr.elements) < len(stops):
        cr.elements.new(0.5)
    for el, (p, c) in zip(cr.elements, stops):
        el.position = p
        el.color = c if len(c) == 4 else (*c, 1.0)
    return n.outputs[0]

def build(set_name, joints):
    obj = setup()
    m = bpy.data.materials.new(set_name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = node(nt, 'ShaderNodeOutputMaterial', 1400, 0)
    bsdf = node(nt, 'ShaderNodeBsdfPrincipled', 1100, 0)
    emit = node(nt, 'ShaderNodeEmission', 1100, -400)
    uvn = node(nt, 'ShaderNodeTexCoord', -1200, 0)
    uv = uvn.outputs['UV']
    reps = 1.0            # one scan over the whole tile, so each panel shows a different part of it

    # the photo-scanned concrete, tiled
    mp = node(nt, 'ShaderNodeMapping', -1000, 200)
    mp.inputs['Scale'].default_value = (reps, reps, 1)
    nt.links.new(uv, mp.inputs['Vector'])
    def img(name, colour):
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.join(SRC, name))
        t.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        t.interpolation = 'Cubic'
        nt.links.new(mp.outputs[0], t.inputs['Vector'])
        return t
    scan = img('concrete_wall_003_diff_1k.webp', True)
    scan_n = img('concrete_wall_003_nor_gl_1k.webp', False)
    scan_r = img('concrete_wall_003_rough_1k.webp', False)

    # the panels: a brick pattern with one panel per brick and the mortar as the joint
    if joints:
        br = nt.nodes.new('ShaderNodeTexBrick')
        br.offset = 0.5
        br.offset_frequency = 2
        br.squash = 1.0
        br.squash_frequency = 1
        nt.links.new(uv, br.inputs['Vector'])
        br.inputs['Scale'].default_value = 1.0
        br.inputs['Brick Width'].default_value = PANEL_M / TILE_M
        br.inputs['Row Height'].default_value = PANEL_M / TILE_M
        br.inputs['Mortar Size'].default_value = JOINT_M / 2 / TILE_M   # (the node's mortar is this on each side of a joint)
        br.inputs['Mortar Smooth'].default_value = 0.15
        br.inputs['Bias'].default_value = 0.0
        br.inputs['Color1'].default_value = (0.94, 0.93, 0.91, 1)
        br.inputs['Color2'].default_value = (1.04, 1.03, 1.0, 1)
        br.inputs['Mortar'].default_value = (1, 1, 1, 1)
        joint = br.outputs['Fac']       # 1 in a joint
        shade = br.outputs['Color']     # each panel's own shade (and 1 in the joint)
    else:
        # cast in place: faint form-tie lines every 1.5 m across, nothing up and down
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(uv, sep.inputs[0])
        f = math_node(nt, 'FRACT', math_node(nt, 'MULTIPLY', sep.outputs[1], TILE_M / PANEL_M))
        d = math_node(nt, 'MINIMUM', f, math_node(nt, 'SUBTRACT', 1.0, f))
        joint = math_node(nt, 'MULTIPLY', math_node(nt, 'LESS_THAN', d, 0.004 / PANEL_M * 1.5), 0.35)
        shade = None

    # weathering: broad mottling, fine speckle and faint streaks running down the face
    mottle = torus_noise(nt, uv, 1.2, 1.2, 2.2, 6.0, 0.55, 3.0)
    streak = torus_noise(nt, uv, 9.0, 0.7, 2.0, 3.0, 0.5, 11.0)
    speck = torus_noise(nt, uv, 14.0, 14.0, 4.0, 2.0, 0.6, 23.0)
    mot = ramp(nt, mottle, [(0.35, (0.86, 0.85, 0.83)), (0.65, (1.06, 1.05, 1.03))])
    stk = ramp(nt, streak, [(0.45, (1.0, 1.0, 1.0)), (0.72, (0.84, 0.83, 0.81))])
    spk = ramp(nt, speck, [(0.62, (1.0, 1.0, 1.0)), (0.75, (0.80, 0.79, 0.78))])

    # the scan as fine surface detail only: its stains toned down (less colour, less contrast) for a clean
    # grey precast face; the weathering below is ours
    hsv = nt.nodes.new('ShaderNodeHueSaturation')
    hsv.inputs['Saturation'].default_value = 0.2
    nt.links.new(scan.outputs['Color'], hsv.inputs['Color'])
    col = mix(nt, 0.82, hsv.outputs['Color'], (0.40, 0.39, 0.37, 1.0))
    col = mix(nt, 1.0, col, mot, 'MULTIPLY')
    col = mix(nt, 1.0, col, stk, 'MULTIPLY')
    col = mix(nt, 1.0, col, spk, 'MULTIPLY')
    if shade is not None:
        col = mix(nt, 1.0, col, shade, 'MULTIPLY')
    col = mix(nt, joint, col, (0.05, 0.048, 0.046, 1.0))   # the joint's shadowed gap

    # relief: the scan's own normal map, with the joints pressed in
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value = 1.0
    nt.links.new(scan_n.outputs['Color'], nm.inputs['Color'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 1.0
    bump.inputs['Distance'].default_value = JOINT_DEPTH_M
    nt.links.new(math_node(nt, 'SUBTRACT', 1.0, joint), bump.inputs['Height'])
    nt.links.new(nm.outputs['Normal'], bump.inputs['Normal'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    # roughness: the scan's, a little rougher in the joints
    sepc = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(scan_r.outputs['Color'], sepc.inputs[0])
    rgh = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', sepc.outputs[0], 0.8), 0.18)
    rgh = math_node(nt, 'ADD', rgh, math_node(nt, 'MULTIPLY', joint, 0.08))
    rgh = math_node(nt, 'MINIMUM', rgh, 1.0)

    nt.links.new(col, bsdf.inputs['Base Color'])
    nt.links.new(rgh, bsdf.inputs['Roughness'])
    obj.data.materials.append(m)

    tgt = nt.nodes.new('ShaderNodeTexImage')
    nt.nodes.active = tgt
    os.makedirs(OUT, exist_ok=True)

    def bake(kind, colour, wire):
        im = bpy.data.images.new(f'{set_name}_{kind}', RES, RES, alpha=False, float_buffer=False)
        im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        tgt.image = im
        nt.nodes.active = tgt   # (the bake writes into the active image node; a new node becomes active)
        for l in list(out.inputs['Surface'].links):
            nt.links.remove(l)
        if wire is None:
            nt.links.new(bsdf.outputs[0], out.inputs['Surface'])
            bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
        else:
            nt.links.new(wire, emit.inputs['Color'])
            nt.links.new(emit.outputs[0], out.inputs['Surface'])
            bpy.ops.object.bake(type='EMIT')
        sc = bpy.context.scene
        sc.render.image_settings.file_format = 'WEBP'
        sc.render.image_settings.quality = 88
        sc.render.image_settings.color_mode = 'RGB'
        path = os.path.join(OUT, f'{set_name}_{kind}_1k.webp')
        im.save_render(path, scene=sc)
        print('baked', path)

    # the emission bake writes the colour as is; the roughness goes through a grey colour
    rcol = nt.nodes.new('ShaderNodeCombineColor')
    nt.links.new(rgh, rcol.inputs[0]); nt.links.new(rgh, rcol.inputs[1]); nt.links.new(rgh, rcol.inputs[2])
    bake('diff', True, col)
    bake('rough', False, rcol.outputs[0])
    bake('nor_gl', False, None)

build('precast_panel', True)
build('cast_concrete', False)
