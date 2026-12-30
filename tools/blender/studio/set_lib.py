"""Film sets of Sound Stage 2 for Kelo-1: many small shapes, joined by the way their surface shines (matte, satin, metal, glass, glow), their
colours at the corners, so that a whole set is five meshes. Metres, y up, +z to the camera. The origin is the middle of the back wall's foot."""
import math, os, bpy, bmesh
from mathutils import Matrix, Vector

CLASSES = {'matte': (0.86, 0.0), 'satin': (0.42, 0.0), 'metal': (0.3, 0.9), 'glass': (0.08, 0.0), 'glow': (0.6, 0.0), 'baked': (1.0, 0.0), 'mirror': (0.06, 0.55), 'red': (0.5, 0.0), 'lit': (0.6, 0.0), 'soft': (0.6, 0.0), 'wall': (0.9, 0.0), 'night': (0.5, 0.0), 'wash': (1.0, 0.0), 'window': (0.12, 0.0), 'floor': (0.6, 0.0)}   # (floor: only the lamps' light on it; what it is made of is the game's own floor, js/lastudiolot.js laHallFloor)


def lin(c):
    if not isinstance(c, int): return c   # (already mixed)
    out = []
    for s in (16, 8, 0):
        v = ((c >> s) & 255) / 255
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return out


class Own(list):
    """a colour in the painted mesh that shines by itself: no lamp's light is worked out for it"""


class Set:
    """parts: name -> class -> (verts, faces, colours, smooth). A part of its own is what he takes in his hand"""
    def __init__(self):
        self.parts, self.now, self.stack = {}, 'Set', [Matrix.Identity(4)]
        # the light painted on what is far off (class 'baked'): lamps [(x, y, z, strength, reach, looks down)], what is left without them
        self.lamps, self.rest, self.at = [], 0.2, {}   # (at: where a part hangs whose origin is its own hinge)

    def shone(self, p, n):
        """how much of its colour a point shows under the lamps"""
        t = self.rest * (1 + 0.25 * n.y)
        for x, y, z, k, far, down in self.lamps:
            d = Vector((x - p.x, y - p.y, z - p.z)); L = max(d.length, 0.3); c = max(0.0, (d @ n) / L * 0.8 + 0.2)
            if down: c *= max(0.0, d.y / L) ** 0.6
            t += k * c / (1 + (L / far) ** 2)
        return min(t, 1.15)

    def part(self, name): self.now = name
    def push(self, x=0, y=0, z=0, ry=0, rx=0, rz=0): self.stack.append(self.stack[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z'))
    def pop(self): self.stack.pop()

    def both(self, vs, fs, c, k='matte', smooth=False):
        """seen from both sides (corners of its own for each: two faces on the same corners spoil the normals of the whole mesh)"""
        self.put(vs, fs, c, k, smooth); self.put(vs, [f[::-1] for f in fs], c, k, smooth)

    def put(self, vs, fs, c, k='matte', smooth=False):
        V, F, C, S = self.parts.setdefault(self.now, {}).setdefault(k, ([], [], [], []))
        n, M = len(V), self.stack[-1]
        V += [M @ Vector(v) for v in vs]; F += [[n + i for i in f] for f in fs]
        cs = c if isinstance(c, list) and not isinstance(c[0], float) else [c] * len(fs)   # (a list of three floats is one colour, already mixed)
        C += [q if callable(q) or isinstance(q, Own) else lin(q) for q in cs]; S += [smooth] * len(fs)

    def box(self, x, y, z, w, h, d, c, k='matte', ry=0, rx=0, rz=0, b=0.0):
        """middle x, z; y is its foot"""
        self.push(x, y + h / 2, z, ry, rx, rz)
        if b:
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
            bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts)
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=1, affect='EDGES')
            bm.verts.index_update(); self.put([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], c, k); bm.free()
        else:
            a, e, f = w / 2, h / 2, d / 2
            self.put([(-a, -e, -f), (a, -e, -f), (a, e, -f), (-a, e, -f), (-a, -e, f), (a, -e, f), (a, e, f), (-a, e, f)],
                     [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (3, 7, 6, 2), (0, 4, 7, 3), (1, 2, 6, 5)], c, k)
        self.pop()

    def turn(self, prof, c, k='satin', x=0, y=0, z=0, n=16, close=True):
        """a turned thing: prof [(r, y), ...] from below up; close: a lid at both ends"""
        self.push(x, y, z); vs, fs = [], []
        for r, h in prof: vs += [(r * math.cos(2 * math.pi * i / n), h, r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        for j in range(len(prof) - 1):
            for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; fs.append((a, a + n, b + n, b))
        self.put(vs, fs, c, k, True)
        if close:
            for (r, h), up in ((prof[0], False), (prof[-1], True)):
                if r > 1e-4: q = [(r * math.cos(2 * math.pi * i / n), h, r * math.sin(2 * math.pi * i / n)) for i in range(n)]; self.put(q, [list(range(n))[::-1] if up else list(range(n))], c, k)
        self.pop()

    def rod(self, p, q, r, c, k='metal', n=8, r2=None):
        a, b = Vector(p), Vector(q); d = b - a; L = d.length; R = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4()
        self.stack.append(self.stack[-1] @ Matrix.Translation(a) @ R); self.turn([(r, 0), (r if r2 is None else r2, L)], c, k, n=n); self.stack.pop()

    def rope(self, pts, r, c, k='matte', n=6):
        for p, q in zip(pts, pts[1:]): self.rod(p, q, r, c, k, n)

    def cloth(self, x0, x1, y0, y1, z, c, folds=8, deep=0.05, k='matte', gather=0.0, c2=None):
        """hung cloth in folds, seen from both sides; gather: how far it is drawn together at its foot"""
        n, vs, fs, cs, m = folds * 6, [], [], [], (x0 + x1) / 2
        for j, y in enumerate((y1, (y0 + y1) / 2, y0)):
            s = 1 - gather * j / 2
            vs += [(m + (x0 + (x1 - x0) * i / n - m) * s, y, z + deep * math.sin(2 * math.pi * folds * i / n) * (0.7 + 0.3 * j)) for i in range(n + 1)]
        for j in range(2):
            for i in range(n): a = j * (n + 1) + i; fs.append((a, a + n + 1, a + n + 2, a + 1)); cs.append(c2 if c2 and (i // 6) % 2 else c)
        self.put(vs, fs, cs, k, True); self.put([(p[0], p[1], p[2] - 0.004) for p in vs], [f[::-1] for f in fs], cs, k, True)

    def quad(self, a, b, c0, d, c, k='matte'): self.put([a, b, c0, d], [(0, 1, 2, 3)], c, k)

    # --- what every set is made of ---------------------------------------------------------------
    def flat(self, x0, x1, h, z, c, ry_at=None, holes=(), pine=0xb08a58):
        """a studio flat: painted ply 12 mm before a frame of 70 x 45 timber (rails, stiles each 1.2 m), holes: (x0, x1, y0, y1)"""
        xs = sorted({x0, x1, *[q for o in holes for q in o[:2]]}); ys = sorted({0, h, *[q for o in holes for q in o[2:]]})
        for a, b in zip(xs, xs[1:]):
            for e, f in zip(ys, ys[1:]):
                if not any(o[0] <= a and b <= o[1] and o[2] <= e and f <= o[3] for o in holes): self.box((a + b) / 2, e, z - 0.006, b - a, f - e, 0.012, [0x9c8156, c, pine, pine, pine, pine])
        for y in (0, h / 2, h - 0.07):
            run = [(x0, x1)]
            for o in holes:
                if o[2] < y + 0.07 and y < o[3]: run = [s for a, b in run for s in ((a, min(b, o[0])), (max(a, o[1]), b)) if s[1] - s[0] > 0.05]
            for a, b in run: self.box((a + b) / 2, y + 0.002, z - 0.0365, b - a, 0.066, 0.049, [pine, c] + [pine] * 4)   # (its face to the ply in the wall's colour: from afar it came through as a thin line)
        n = max(1, round((x1 - x0) / 1.2))
        for i in range(n + 1):
            x = x0 + 0.035 + (x1 - x0 - 0.07) * i / n
            if not any(o[0] - 0.03 < x < o[1] + 0.03 for o in holes): self.box(x, 0, z - 0.035, 0.07, h, 0.045, [pine, c] + [pine] * 4)

    def brace(self, x, z, h=2.4, back=1.1, pine=0xb08a58):
        """the raking brace behind a flat, with two sandbags on its foot"""
        self.rod((x, h, z - 0.05), (x, 0.05, z - back), 0.03, pine, 'matte', 6); self.box(x, 0, z - back / 2 - 0.03, 0.07, 0.045, back, pine)
        self.sandbag(x, 0.045, z - back + 0.2); self.sandbag(x + 0.02, 0.17, z - back + 0.24)

    def sandbag(self, x, y, z, ry=0.2, c=0x24262b):
        self.push(x, y, z, ry)
        for s in (-1, 1): self.box(s * 0.12, 0, 0, 0.21, 0.13, 0.26, c, b=0.05)
        self.box(0, 0.1, 0, 0.14, 0.035, 0.05, 0xc2571a, b=0.01); self.pop()

    def text(self, t, x, y, z, h, c, k='matte', deep=0.004, align='CENTER', fat=0.0, ry=0):
        """letters in relief (thinner than 3 mm: painted, only their face), h high, their foot at y, facing +z; fat: how much stouter than the font is"""
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.align_x = align; cu.size = h / 0.7; cu.extrude = deep / 2; cu.offset = fat; cu.resolution_u = 3 if h > 0.1 else 1
        o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        self.push(x, y, z + deep / 2, ry); fs = [list(f.vertices) for f in me.polygons if deep >= 0.003 or f.normal.z > 0.5]; self.put([v.co[:] for v in me.vertices], fs, c, k)
        self.pop(); bpy.data.objects.remove(o)

    def sheet(self, x0, x1, y0, y1, z, c, nx=20, ny=12, k='glow'):
        """a painted board: c(x, y, z) at every corner of a grid"""
        X = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]; Y = [y0 + (y1 - y0) * j / ny for j in range(ny + 1)]
        self.put([(x, y, z) for y in Y for x in X], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], c, k, True)

    def ridge(self, x0, x1, foot, y, z, c, n=60, k='glow'):
        """a painted outline before a sheet: y(x) its top"""
        X = [x0 + (x1 - x0) * i / n for i in range(n + 1)]; self.put([(x, foot, z) for x in X] + [(x, max(foot, y(x)), z) for x in X], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], c, k)

    def rock(self, x, y, z, w, h, d, c, seed=1, k='matte', smooth=False, rough=0.16, sub=3):
        """a boulder, its foot let into the ground a little"""
        import random; R = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=0.5)
        ks = [(Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))).normalized(), R.uniform(0.3, 1)) for _ in range(9)]; f1, f2, f3 = (R.uniform(0, 6) for _ in range(3))
        vs = []
        for v in bm.verts: n = v.co.normalized(); q = v.co * (1 - rough + rough * 1.6 * max(a * max(0, n @ m) ** 3 for m, a in ks) + 0.05 * math.sin(n.x * 9 + f1) * math.sin(n.y * 8 + f2) * math.sin(n.z * 9 + f3)); vs.append((q.x * w, max(-0.5, q.y * 1.25) * h * 0.8 + h * 0.4, q.z * d))
        bm.verts.index_update(); self.push(x, y, z); self.put(vs, [[v.index for v in f.verts] for f in bm.faces], c, k, smooth); self.pop(); bm.free()

    def pane(self, x0, x1, y0, y1, z, c=0xe6e2d8, bars=(1, 1), t=0.06, k='satin'):
        """a window's frame and bars in the hole of a flat"""
        nx, ny = bars; w, h = x1 - x0, y1 - y0
        for i in range(nx + 1): self.box(x0 + w * i / nx, y0, z, t if i in (0, nx) else t * 0.6, h, 0.07, c, k, b=0.006)
        for j in range(ny + 1): self.box((x0 + x1) / 2, y0 + h * j / ny - t / 2, z, w + t, t if j in (0, ny) else t * 0.6, 0.066, c, k, b=0.006)

    def three(self, H, wall, holes=(), x0=-5, x1=5, deep=4.4, skirt=None, side=None, braces=(-4.2, -1.6, 1.9, 4.2)):
        """back wall and two side flats with their braces; skirt: colour of a skirting board"""
        self.flat(x0, x1, H, 0, wall, holes=list(holes)); [self.brace(x, -0.06) for x in braces]
        for s, x in ((-1, x0), (1, x1)):
            self.push(x, 0, deep / 2, ry=-s * math.pi / 2); self.flat(-deep / 2, deep / 2, H, 0, side or wall); [self.brace(q, -0.06, back=0.9) for q in (-deep * 0.33, deep * 0.32)]
            if skirt is not None: self.box(0, 0, 0.008, deep - 0.03, 0.12, 0.016, skirt, 'satin')
            self.pop()

    def export(self, name, out=None):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        tris, mats = 0, {}
        for pn, cl in self.parts.items():
            for k, (V, F, C, S) in cl.items():
                me = bpy.data.meshes.new(f'{pn}_{k}'); me.from_pydata([(v[0], -v[2], v[1]) for v in V], [], F); me.update()
                a = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
                for p, c0, s in zip(me.polygons, C, S):
                    p.use_smooth = s; c = c0
                    for li in p.loop_indices:
                        if callable(c0): w = me.vertices[me.loops[li].vertex_index].co; c = c0(w.x, w.z, -w.y)   # (a colour of its own at every corner)
                        if k in ('baked', 'floor') and not isinstance(c, Own): w = me.vertices[me.loops[li].vertex_index].co; t = self.shone(Vector((w.x, w.z, -w.y)) + Vector(self.at.get(pn, (0, 0, 0))), Vector((p.normal.x, p.normal.z, -p.normal.y))); a.data[li].color = (*[min(1.0, q * t) for q in c], 1)
                        else: a.data[li].color = (*c, 1)
                if k not in mats:
                    m = bpy.data.materials.new('set_' + k); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; r, me9 = CLASSES[k]
                    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = r, me9
                    vc = n.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; m.node_tree.links.new(vc.outputs['Color'], b.inputs['Base Color'])
                    m.use_backface_culling = True; mats[k] = m
                    if k == 'pane': b.inputs['Alpha'].default_value = 0.16; m.blend_method = 'BLEND'   # (glass one sees through, set_street.py)
                me.materials.append(mats[k]); o = bpy.data.objects.new(f'{pn}_{k}', me)
                top = bpy.data.objects.get(pn)
                if not top: top = bpy.data.objects.new(pn, None); bpy.context.collection.objects.link(top)
                o.parent = top; bpy.context.collection.objects.link(o); tris += sum(len(f) - 2 for f in F)
        out = out or os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'models', 'studio'); f = os.path.join(out, name + '.glb')
        bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_yup=True, export_colors=True, export_texcoords=False, export_animations=False)
        import subprocess; subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shrink.mjs'), f], check=True)
        print(f'SET {name}: {tris} triangles, {sum(len(c) for c in self.parts.values())} meshes, {os.path.getsize(f) // 1024} KB')
