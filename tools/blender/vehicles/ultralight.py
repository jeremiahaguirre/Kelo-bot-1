# Kelo-1's home-built ultralight airplane (js/buildmodels.js ultralightModel), every build stage.
# blender -b --python tools/blender/vehicles/ultralight.py  ->  assets/models/vehicles/ultralight.glb
#
# The airplane grows on the build site part by part: each sub-assembly (fuselage, gear, tail, wings, controls,
# covering, engine, fuel, instruments, electrical) shows its pieces in order as the steps are done
# (applyBuildProgress). So this file has one node per drawn piece, named <sub>_<n> in the same order, modelled
# in the airplane's own frame (metres, +x forward). js/vehicleglb.js hangs each one on its drawn piece, so a piece
# appears exactly when its stage does. Pieces the build repaints (the steel tubes bare -> primer, the fabric
# white -> silver -> yellow with a red rudder, the glass) use a material named 'drawn': they keep the drawn
# piece's own material, so the paint stages still show.
#
# Input: ultralight_parts.json, the drawn pieces (transform and geometry) read from the game in a browser
# (tools/blender/vehicles/README.md says how). Sizes are the drawn model's, already real: a Kitfox-like high
# wing, a Kitfox Series 7: 9.75 m span, 1.35 m chord, 5.99 m long, 1.73 m high. Improved here: round tubes with smooth shading,
# bevelled boxes, tyres with a tread, a carved two-blade propeller, smooth fabric.
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
from vkit import _link
import math

reset()
data = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ultralight_parts.json')))
mats = {}
def pbr(p):
    key = (p['color'], round(p['metal'], 2), round(p['rough'], 2), p['emissive'])
    if key not in mats:
        mats[key] = mat('m%06x_%d_%d' % (p['color'], int(p['metal'] * 100), int(p['rough'] * 100)), p['color'], metal=min(1, p['metal']), rough=p['rough'],
                        emit=p['emissive'] if p['emissive'] else None, emit_strength=0.6)
    return mats[key]
drawn = mat('drawn', 0xcccccc, rough=0.6)

def mat4(e):
    # three.js matrices are column-major
    return Matrix(((e[0], e[4], e[8], e[12]), (e[1], e[5], e[9], e[13]), (e[2], e[6], e[10], e[14]), (e[3], e[7], e[11], e[15])))

def local_geometry(p):
    """Vertices (game frame, the piece's own) and faces for a drawn piece, improved for tubes and boxes."""
    g, q = p['geo'], p['params']
    if g == 'CylinderGeometry':
        rt, rb, h = q['radiusTop'], q['radiusBottom'], q['height']
        n = max(12, min(20, int(q.get('radialSegments', 12)) + 4))
        open_ended = q.get('openEnded', False)
        if open_ended or q.get('thetaLength', 6.3) < 6.2:
            return raw(p)
        vs, fs = [], []
        for k in range(n):
            a = 2 * math.pi * k / n
            vs.append((rb * math.cos(a), -h / 2, rb * math.sin(a)))
            vs.append((rt * math.cos(a), h / 2, rt * math.sin(a)))
        for k in range(n):
            a0, a1 = 2 * k, 2 * ((k + 1) % n)
            fs.append((a0, a1, a1 + 1, a0 + 1))
        fs.append(tuple(2 * k for k in range(n))[::-1])
        fs.append(tuple(2 * k + 1 for k in range(n)))
        return vs, fs, True
    if g == 'BoxGeometry':
        w, h, d = q['width'], q['height'], q['depth']
        vs = [(sx * w / 2, sy * h / 2, sz * d / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        return vs, fs, 'bevel'
    return raw(p)

def raw(p):
    pos = p['pos']
    vs = [(pos[i], pos[i + 1], pos[i + 2]) for i in range(0, len(pos), 3)]
    idx = p['index'] or list(range(len(vs)))
    fs = [tuple(idx[i:i + 3]) for i in range(0, len(idx), 3)]
    smooth = p['geo'] in ('SphereGeometry', 'TorusGeometry', 'ConeGeometry', 'BufferGeometry', 'TubeGeometry', 'LatheGeometry')
    return vs, fs, smooth

def build(p, parent_m, empty_obj, name, top, off=(0, 0, 0)):
    m = parent_m @ mat4(p['matrix'])
    if p['kind'] == 'mesh':
        vs, fs, smooth = local_geometry(p)
        bm = bmesh.new()
        bv = []
        for v in vs:
            w = m @ Vector((v[0], v[1], v[2], 1.0))
            bv.append(bm.verts.new(g2b(w.x - off[0], w.y - off[1], w.z - off[2])))
        for f in fs:
            try:
                bm.faces.new([bv[i] for i in f])
            except ValueError:
                pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        if smooth == 'bevel':
            mn = min(p['params']['width'], p['params']['height'], p['params']['depth'])
            if mn > 0.02:
                bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(0.01, mn * 0.2), segments=1, affect='EDGES', clamp_overlap=True)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me); bm.free()
        # repainted by the build (and glass): the drawn piece's own material
        repaint = top and (p['fabric'] or p['transparent'] or (p['geo'] == 'CylinderGeometry' and name.startswith('fuselage')))
        me.materials.append(drawn if repaint else pbr(p))
        for poly in me.polygons:
            poly.use_smooth = bool(smooth) and smooth != 'bevel'
        o = bpy.data.objects.new(name, me)
        _link(o)
        o.parent = empty_obj
    for i, c in enumerate(p['children']):
        build(c, m, empty_obj, '%s_c%d' % (name, i), False, off)

# --- The cockpit's controls (Kitfox layout, est. from pictures): the centre stick, two rudder pedals and the throttle
# lever left of the seat are ctl_* nodes inside their build pieces' nodes (js/vehicleglb.js vglbApplyStaged turns
# them on their own pivots and shows them with their piece), each pivot at the piece's base: read from the dumped
# piece (a tube's start, a pedal pad's bottom), so they follow the drawn airplane
CTL = {'controls_2': 'stick', 'controls_3': 'pedal_L', 'controls_4': 'pedal_R', 'controls_9': 'throttle'}
def piece_point(p, ly):
    """A point on a piece's own y axis (its base at -h/2, its top at +h/2), in the airplane's frame."""
    w = mat4(p['matrix']) @ Vector((0, ly, 0, 1.0))
    return (w.x, w.y, w.z)
def half_h(p):
    return p['params']['height'] / 2
black = mat('black', 0x15171a, rough=0.7)
I4 = Matrix.Identity(4)
for sub, lst in data['parts'].items():
    for i, p in enumerate(lst):
        nm = '%s_%d' % (sub, i)
        e = empty(nm)
        if nm in CTL:
            cn = CTL[nm]
            pv = piece_point(p, -half_h(p))
            c = empty('ctl_' + cn, pv, parent=e)
            build(p, I4, c, nm + '_piece', True, pv)
            if cn in ('stick', 'throttle'):   # a grip or knob just past the lever's top
                top = piece_point(p, half_h(p))
                g = tuple((top[k] - pv[k]) * (1.06 if cn == 'stick' else 1.07) for k in range(3))
                if cn == 'stick':
                    box('stick_grip', (0.04, 0.11, 0.04), g, black, c, rot=(0, 0, 0.14))
                else:
                    box('throttle_knob', (0.035, 0.035, 0.035), g, black, c)
                empty('mark_%s_grip' % cn, g, parent=c)
            else:
                empty('mark_' + cn, (-0.03, half_h(p), 0), parent=c)   # the pad's rear face
        else:
            build(p, I4, e, nm + '_piece', True)
empty('seat', (data['seat']['x'], data['seat']['y'], data['seat']['z']))
# anchors for his body: H-point (0.1 m over the cushion, the seat's top), eyes, heels on the floor tubes (the bottom
# longerons under the seat), the cabin door on the left (its middle, half way up the cabin window)
SX, CUSH = data['seat']['x'], data['seat']['y']
seat_box = data['parts']['controls'][0]
FLOOR = CUSH - 0.15
win = data['parts']['covering'][2]
empty('mark_hpoint', (SX - 0.1, CUSH + 0.1, 0))
empty('mark_eye', (SX - 0.03, CUSH + 0.82, 0))
empty('mark_floor_heel', (SX + 0.45, FLOOR, 0))
empty('mark_door', (0.1, win['matrix'][13] - 0.17, -0.37))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/ultralight.glb')))
render(os.environ.get('RENDER_DIR', '/tmp') + '/ultralight.png', views=('front3q', 'side'))
