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
# --- Where a wing comes off (js/buildmodels.js ultralightWing; est. after the Kitfox's folding wing): each spar ends in a tongue held in a fork
# on the cabin's cross tube by one pin; each lift strut ends in a fork on a lug at the bottom longeron; the fuel hose has a quick coupling,
# the flaperon a push rod's eye, the lights a plug. Everything hangs in the node of a piece that is there anyway: the body's half stays on the body.
STRUTS, STRUT_CUT, STRUT_PIN = ('wings_56', 'wings_57', 'wings_58', 'wings_59'), .085, .055
def wing_roots():
    N = lambda n: bpy.data.objects[n]
    alu, steel, red = mat('alu', 0xb9bdc2, metal=.8, rough=.35), mat('steel', 0x7b828b, metal=.7, rough=.4), mat('knob_red', 0xc62121, rough=.45)
    rubber, brass, hose, yellow = mat('rubber', 0x17181a, rough=.9), mat('brass', 0xb08d3c, metal=.8, rough=.35), mat('hose_blue', 0x3f86c9, rough=.6), mat('lever_yellow', 0xf2c200, rough=.4)
    def pin(name, at, half, piece, s=1):
        """A clevis pin along x with its head, a safety clip and a red streamer, on its own node (pulled out along x)."""
        c = empty('ctl_' + name, at, parent=N(piece)); cyl('p', .0065, 2 * half + .02, (0, 0, 0), steel, 'x', c, 10); cyl('h', .012, .006, (half + .012, 0, 0), steel, 'x', c, 12)
        torus('r', .012, .0018, (half + .016, -.010, 0), steel, 'x', c, 8, 3); torus('c', .010, .0016, (-half - .006, -.006, 0), steel, 'x', c, 8, 3)
        box('f', (.003, .070, .018), (half + .016, -.054, 0), red, c)
    # the airfoil, read from the wing's own skin
    skin = data['parts']['covering'][10]; pos = skin['pos']; AF = sorted({(round(pos[i], 4), round(pos[i+1], 4)) for i in range(0, len(pos), 3)})
    lo, hi = min(x for x, y in AF), max(x for x, y in AF); chordY = lambda x: 1.576 + (x - lo) / (hi - lo) * .02
    top, bot = [q for q in AF if q[1] > 1.612 or q[0] == hi and q[1] > 1.6], [q for q in AF if q[1] <= 1.612]
    def height(line, x):
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            if x0 <= x <= x1: return y0 + (y1 - y0) * (x - x0) / max(1e-6, x1 - x0)
        return line[0][1] if x < line[0][0] else line[-1][1]
    # what used to hang in the air is held: the bungees between the legs, the flaperons' hinges, the fin's post, the panel, the pitot tube
    at_ = lambda q, t: Vector(piece_point(q, half_h(q) * (2 * t - 1)))
    for k, s in ((0, -1), (1, 1)):
        for leg in (2 * k, 2 * k + 1): q = data['parts']['gear'][leg]; a = at_(q, 0); b = at_(q, 1); rod('hold', tuple(a.lerp(b, (.5 - abs(a.z)) / (abs(b.z) - abs(a.z)))), tuple(Vector(piece_point(data['parts']['gear'][6 + k], 0))), .012, steel, N('gear_%d' % (6 + k)), 8)
        for z in (1.40, 2.95, 4.45): profile('hinge', [(-.50, 1.622), (-.50, 1.604), (-.60, 1.592), (-.62, 1.600), (-.60, 1.612)], .008, alu, N('wings_%d' % (54 + k)), zc=s * z)
        rod('arm', (.875, 1.12, s * .27), (.80, 1.12, s * .357), .010, alu, N('instruments_0'), 8)
    rod('post', (-3.462, .84, 0), (-3.462, 1.00, 0), .012, steel, N('tail_20'), 8); box('postfoot', (.030, .022, .070), (-3.462, .868, 0), steel, N('tail_20'))
    rod('pitot', (.795, 1.600, -3.4), (.87, 1.587, -3.4), .008, alu, N('instruments_5'), 8)
    XS = (.62, -.20); CY, SY_ = 1.566, 1.635
    # over the cabin: a clear skylight between the wings, on two bows, closed down to the windscreen and the roof's tube behind
    L = [(hi, 1.549)] + top[::-1] + [(lo, 1.549)]; Z = .332; bm = bmesh.new()
    rows = [[bm.verts.new(g2b(x, y - .002, z)) for x, y in L] for z in (-Z, 0, Z)]
    for a, b in zip(rows, rows[1:]):
        for i in range(len(L) - 1): bm.faces.new((a[i], a[i+1], b[i+1], b[i])).smooth = True
    me = bpy.data.meshes.new('skylight'); bm.to_mesh(me); bm.free(); me.materials.append(drawn); o = bpy.data.objects.new('skylight', me); _link(o); o.parent = N('covering_2')
    for z in (-Z, Z):
        for a, b in zip(L, L[1:]): rod('bow', (a[0], a[1] - .004, z), (b[0], b[1] - .004, z), .007, alu, N('covering_2'), 6)
    for x, y in ((hi, 1.553), (lo, 1.553)): rod('sill', (x, y, -Z), (x, y, Z), .007, alu, N('covering_2'), 6)
    for k, s in ((0, -1), (1, 1)):
        root = N('covering_%d' % (10 + k)); zr = .3785
        # (the ribs, the leading edge's sheet and the tank keep a few millimetres under the fabric)
        for n in ['wings_%d' % (50 + k), 'fuel_%d' % k] + ['wings_%d' % (4 + k + 2 * i) for i in range(17)]:
            for o in N(n).children:
                if o.type == 'MESH':
                    for v in o.data.vertices: v.co.z = 1.650 + (v.co.z - 1.650) * (.95 if n[-2:] not in ('50', '51') and n[0] == 'w' else .90)
        # the skin: fabric drawn tight over the ribs, 2 mm outside them (it lay in the same place as they and the leading edge, and flickered), a little hollow between them behind the leading edge's sheet
        [bpy.data.objects.remove(o) for o in list(root.children) if o.name.startswith('covering_%d_piece' % (10 + k))]
        ribs = [.46 + i * (4.875 - .38 - .12) / 16 for i in range(17)]; zs = [.38] + sorted(ribs + [(a + b) / 2 for a, b in zip(ribs, ribs[1:])]) + [4.875]
        bm = bmesh.new(); TT = [(x + (.002 if i == 0 else 0), y + .002) for i, (x, y) in enumerate(top[::-1])]; BB = [(x, y - .002) for x, y in bot if lo < x < hi]
        tops = [[bm.verts.new(g2b(x, y - (.005 if j % 2 == 0 and 0 < j < len(zs) - 1 and x < .5 and i < len(TT) - 1 else 0), s * z)) for i, (x, y) in enumerate(TT)] for j, z in enumerate(zs)]
        ends = [[bm.verts.new(g2b(x, y, s * z)) for x, y in BB] for z in (zs[0], zs[-1])]
        for a, b in zip(tops, tops[1:]):
            for i in range(len(TT) - 1): bm.faces.new((a[i], a[i+1], b[i+1], b[i]))
        for i in range(len(BB) - 1): bm.faces.new((ends[0][i], ends[0][i+1], ends[1][i+1], ends[1][i]))
        for i, e_ in ((len(TT) - 1, 0), (0, len(BB) - 1)): bm.faces.new([t[i] for t in tops] + [ends[1][e_], ends[0][e_]])
        for t, e_ in ((tops[0], ends[0]), (tops[-1], ends[1])): bm.faces.new(t[::-1] + e_[::-1] if t is tops[0] else t + e_)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.smooth = abs(f.normal.y) < .5
        me = bpy.data.meshes.new('skin'); bm.to_mesh(me); bm.free(); me.materials.append(drawn); o = bpy.data.objects.new('skin', me); _link(o); o.parent = root
        # the wing's end: a closed aluminium rib with pressed holes, and the fairing strip that covers the gap over the cabin's edge
        inset = [(x, y - .004) for x, y in top[::-1]] + [(x, y + .004) for x, y in bot]
        profile('rib', inset, .004, alu, root, zc=s * zr)
        for x, q in ((.42, .036), (.21, .040), (0, .038), (-.33, .020)):
            y = (height(top, x) + height(bot, x)) / 2; cyl('hole', q, .003, (x, y, s * (zr - .0025)), rubber, 'z', root, 16); torus('lip', q, .004, (x, y, s * (zr - .003)), alu, 'z', root, 14, 3)
        for x in [lo + .08 + i * (hi - lo - .16) / 8 for i in range(9)]:
            for line, d in ((top, -.013), (bot, .013)): cyl('rivet', .0038, .003, (x, height(line, x) + d, s * (zr - .003)), steel, 'z', root, 5)
        bm = bmesh.new(); T_ = top[::-1]; a = [bm.verts.new(g2b(x, y + .0035, s * .383)) for x, y in T_]; b = [bm.verts.new(g2b(x, y + .0035, s * .330)) for x, y in T_]
        a2 = [bm.verts.new(g2b(x, y - .0005, s * .383)) for x, y in T_]; b2 = [bm.verts.new(g2b(x, y - .0005, s * .330)) for x, y in T_]
        for i in range(len(T_) - 1):
            for f in ((a[i], a[i+1], b[i+1], b[i]), (a2[i], b2[i], b2[i+1], a2[i+1]), (b[i], b[i+1], b2[i+1], b2[i])): bm.faces.new(f)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('strip'); bm.to_mesh(me); bm.free(); me.materials.append(drawn); o = bpy.data.objects.new('strip', me); _link(o); o.parent = root
        # fuel: a brass coupling and its short hose in the wing, the other half on the body's line; a plug for the lights
        fy = height(bot, .25) + .030; cyl('nip', .010, .030, (.25, fy, s * (zr - .012)), brass, 'z', root, 12); cyl('nut', .016, .012, (.25, fy, s * (zr - .006)), brass, 'z', root, 6)
        fl = N('fuel_%d' % (2 + k)); cyl('q', .013, .030, (.25, fy, s * .342), brass, 'z', fl, 12); torus('g', .0135, .003, (.25, fy, s * .336), steel, 'z', fl, 14, 5); rod('u', (.25, fy, s * .330), (.262, fy - .045, s * .335), .007, hose, fl, 7)
        cyl('plug', .009, .022, (.10, fy + .006, s * (zr - .010)), rubber, 'z', root, 10); torus('pl', .010, .002, (.10, fy + .006, s * (zr - .012)), alu, 'z', root, 12, 4)
        # the flaperon's horn with the eye of its push rod
        fp = N('covering_%d' % (12 + k)); profile('horn', [(-.64, 1.600), (-.58, 1.600), (-.60, 1.548), (-.62, 1.548)], .005, alu, fp, zc=s * 1.262); torus('eye', .009, .003, (-.61, 1.556, s * 1.262), steel, 'z', fp, 12, 5)
        for i, x in enumerate(XS):
            n = 2 * i + k      # wings_0, 1: the front spar left and right, 2, 3: the rear one
            # the body: a fork of two plates welded on the cross tube's end, and the carry-through tube between left and right
            ct = N('fuselage_%d' % (64 + i))
            for d in (-.024, .024): box('fork', (.006, .115, .032), (x + d, 1.6075, s * .352), steel, ct, bevel=.0015, segs=1); cyl('boss', .013, .010, (x + d * 1.14, SY_, s * .352), steel, 'x', ct, 12)
            box('foot', (.054, .008, .040), (x, 1.587, s * .350), steel, ct, bevel=.0015, segs=1)
            # the wing: the spar's root sleeve, its collar and the tongue in the fork
            sp = N('wings_%d' % n); cyl('sleeve', .030, .060, (x, SY_, s * .405), alu, 'z', sp, 18); cyl('collar', .036, .006, (x, SY_, s * .3745), steel, 'z', sp, 18)
            box('tongue', (.040, .034, .040), (x, SY_, s * .357), steel, sp, bevel=.003, segs=1)
            pin('pin_%s%d' % ('LR'[k], i + 1), (x, SY_, s * .352), .030, 'wings_%d' % n)
            if i:      # (the rear one sits under the wing's middle: a pull handle down the cabin's side to where a hand gets at it, 1.36 m up)
                pn = bpy.data.objects['ctl_pin_%s2' % 'LR'[k]]
                for p0, p1 in (((.044, 0, 0), (.044, -.085, s * .006)), ((.044, -.085, s * .006), (.044, -.268, s * .045))): rod('pull', p0, p1, .0045, steel, pn, 4)
                cyl('grip', .010, .078, (.044, -.272, s * .046), red, 'x', pn, 6)
            # the lift strut's foot
            st = 56 + 2 * i + k; q = data['parts']['wings'][st]; A, B = Vector(piece_point(q, -half_h(q))), Vector(piece_point(q, half_h(q)))
            if A.y > B.y: raise SystemExit('VKIT strut %d is upside down' % st)
            d = (B - A).normalized(); P = A + d * STRUT_PIN; lon = N('fuselage_%d' % (1 + 6 * k)); sn = N('wings_%d' % st)
            box('lug', (.014, .050, abs(P.z) - .345 + .012), (P.x, P.y - .008, s * ((.345 + abs(P.z) + .012) / 2)), steel, lon, bevel=.003, segs=1)
            for e_ in (-.0125, .0125): rod('fork', (P.x + e_, P.y, P.z), tuple(A + d * (STRUT_CUT + .03) + Vector((e_, 0, 0))), .0075, steel, sn, 8)
            rod('cap', tuple(A + d * (STRUT_CUT - .004)), tuple(A + d * (STRUT_CUT + .05)), .025, alu, sn, 14)
            pin('pin_%s%d' % ('LR'[k], i + 3), tuple(P), .020, 'wings_%d' % st)
            # its head under the spar
            box('head', (.050, .020, .060), (B.x, B.y - .002, B.z), alu, sn, bevel=.004, segs=1)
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
            if nm in STRUTS:      # its foot is a fork on a pin: the tube starts past it
                m = mat4(p['matrix']); m = m @ Matrix.Translation((0, STRUT_CUT / 2, 0)); p = {**p, 'matrix': [m[r][c] for c in range(4) for r in range(4)], 'params': {**p['params'], 'height': p['params']['height'] - STRUT_CUT}}
            build(p, I4, e, nm + '_piece', True)
wing_roots()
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
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/vehicles/ultralight.glb'))
export(OUT)
import look
look.pack(OUT)
from once import once
once(OUT, 520)
render(os.environ.get('RENDER_DIR', '/tmp') + '/ultralight.png', views=('front3q', 'side'))
