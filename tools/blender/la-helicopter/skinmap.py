# The picture of the outside's joints and shade (js/laheli.js LA_HELI_PAINT): seen from the side, both sides alike, 4 mm to a dot; half grey: as it is. CC0, own work.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/la-helicopter/skinmap.py -- <dir>      the soft shade (how much sky each place sees), about a minute
#   python3 tools/blender/la-helicopter/skinmap.py <dir>                                        joints, rivets, hatches, stencils, soot drawn over it: assets/models/la-helicopter/skin.webp
# Again after a change of the outside's shape. The place on the machine: X metres back from the nose, y up from the ground (as in lines.py).
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../../assets/models/la-helicopter')
W, H, X0, Y0, XW, YH, MAST = 4096, 1024, 10.2, .3, 16.384, 4.096, 6.0
def shade(d):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'outside.glb'))
    gone = ('rotor', 'blade', 'gear', 'wheel', 'tie_', 'rings', 'shade', 'lid_', 'step', 'strut', 'rod_')
    def out(o):
        while o:
            if o.name.startswith(gone): return True
            o = o.parent
        return False
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and out(o): o.hide_render = True
    m = bpy.data.materials.new('ao'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    a, e, q = N.new('ShaderNodeAmbientOcclusion'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); a.samples = 16; a.inputs['Distance'].default_value = .45
    L.new(a.outputs['AO'], e.inputs['Color']); L.new(e.outputs[0], q.inputs[0])
    for o in bpy.data.objects:
        if o.type == 'MESH':
            for s in o.material_slots: s.material = m
    S = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o
    c.type = 'ORTHO'; c.ortho_scale = XW; c.clip_end = 60; o.location = (-X0+XW/2, -30, Y0+YH/2); o.rotation_euler = (1.5707963, 0, 0)      # (from its right side)
    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 16; S.cycles.use_denoising = False; S.render.resolution_x, S.render.resolution_y = W//4, H//4
    S.view_settings.view_transform = 'Raw'; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = os.path.join(d, 'shade.png'); bpy.ops.render.render(write_still=True)
def draw(d):
    import math
    from PIL import Image, ImageDraw, ImageFilter, ImageChops
    K = 2; S = Image.open(os.path.join(d, 'shade.png')).convert('RGBA'); sh, al = S.getchannel('R'), S.getchannel('A')
    # (what lies outside its outline takes the shade next to it, or a dark seam runs round it)
    base = Image.composite(sh, Image.new('L', sh.size, 0), al); w = al
    for r in (2, 4, 8, 16): b, k = base.filter(ImageFilter.BoxBlur(r)), w.filter(ImageFilter.BoxBlur(r)); f = Image.new('L', sh.size); f.putdata([min(255, int(p*255/q)) if q else 255 for p, q in zip(b.getdata(), k.getdata())]); base = Image.composite(sh, f, al) if r == 2 else Image.composite(base, f, w.point(lambda v: 255 if v > 200 else 0)); w = k.point(lambda v: 255 if v else 0)
    base = base.filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: int(127.5*(.40+.60*min(1, v/255*1.18)))).resize((W*K, H*K), Image.BICUBIC)
    at = lambda X, y: ((MAST-X+X0)/XW*W*K, (1-(y-Y0)/YH)*H*K); mm = W*K/XW/1000
    dark, lite, soot = [Image.new('L', (W*K, H*K), 0) for _ in range(3)]; D, G, Z = map(ImageDraw.Draw, (dark, lite, soot))
    def line(P, w=4.5, k=165, lip=True):
        q = [at(*p) for p in P]; D.line(q, fill=k, width=max(2, round(w*mm)), joint='curve')
        if lip: G.line([(x, y+w*mm*.9) for x, y in q], fill=80, width=max(1, round(2.5*mm)), joint='curve')
    def rivets(P, step=.045, r=3.2):
        for (X, y), (U, v) in zip(P, P[1:]):
            l = math.hypot(U-X, v-y); n = max(1, round(l/step))
            for i in range(n): cx, cy = at(X+(U-X)*(i+.5)/n, y+(v-y)*(i+.5)/n); R = r*mm; D.ellipse((cx-R, cy-R, cx+R, cy+R), fill=85); G.arc((cx-R, cy-R, cx+R, cy+R), 20, 160, fill=70, width=1)
    def joint(P, off=.022, both=True):
        line(P)
        for s in (1, -1)[:2 if both else 1]:
            Q = []
            for i, p in enumerate(P): a, b = P[max(0, i-1)], P[min(len(P)-1, i+1)]; l = math.hypot(b[0]-a[0], b[1]-a[1]); Q.append((p[0]-(b[1]-a[1])/l*off*s, p[1]+(b[0]-a[0])/l*off*s))
            rivets(Q)
    def hatch(x0, x1, y0, y1, r=.03, latches=2, screws=True):
        P = [(cx+r*math.cos(math.radians(a+k*15)), cy+r*math.sin(math.radians(a+k*15))) for cx, cy, a in ((x1-r, y1-r, 0), (x0+r, y1-r, 90), (x0+r, y0+r, 180), (x1-r, y0+r, 270)) for k in range(7)]; line(P+P[:1], 4.5)
        for i in range(latches): X = x0+(x1-x0)*(i+1)/(latches+1); a, b = at(X+.022, y0+.040), at(X-.022, y0+.018); D.rounded_rectangle((*a, *b), 3*mm, outline=170, width=2, fill=45); c = at(X-.012, y0+.029); D.ellipse((c[0]-3*mm, c[1]-3*mm, c[0]+3*mm, c[1]+3*mm), fill=200)
        if screws: e = .016; rivets([(x0+e, y1-e), (x1-e, y1-e)], .06); rivets([(x0+e, y0+.05), (x0+e, y1-.03)], .06); rivets([(x1-e, y0+.05), (x1-e, y1-.03)], .06)
    # hood and nose
    line([(.62, 1.02), (.62, 1.44), (.66, 1.60)]); hatch(.72, 1.02, 1.10, 1.30, latches=2)
    # behind the door and along the boom: a joint at each frame, a long one low down
    for P in ([(6.18, .95), (6.18, 2.22)], [(7.18, 1.62), (7.18, 2.30)], [(7.18, 2.42), (7.18, 2.96)], [(8.32, 1.1), (8.32, 2.31)], [(8.32, 2.42), (8.32, 3.0)], [(9.72, 1.55), (9.72, 2.28)], [(9.72, 2.38), (9.72, 2.92)], [(11.35, 1.95), (11.35, 2.82)], [(12.62, 2.10), (12.62, 2.80)]): joint(P)
    joint([(7.18, 2.72), (8.32, 2.72), (9.72, 2.70), (11.35, 2.66), (12.62, 2.62)]); rivets([(8.36, 1.52), (9.70, 1.98), (11.33, 2.24), (12.6, 2.36)], .06)
    hatch(7.36, 7.92, 2.46, 2.68, latches=3); hatch(8.62, 9.06, 2.44, 2.64); hatch(10.0, 10.24, 2.40, 2.56, .02, 1)
    c = at(7.56, 2.18); [D.ellipse((c[0]-r*mm, c[1]-r*mm, c[0]+r*mm, c[1]+r*mm), outline=k, width=w) for r, k, w in ((62, 165, 9), (40, 120, 5))]; D.line((c[0]-26*mm, c[1], c[0]+26*mm, c[1]), fill=190, width=round(9*mm))      # (the fuel's cap)
    # the fairing over the engines: its cowl's joints with quick latches
    joint([(5.55, 3.05), (5.55, 3.40)], both=False); line([(6.93, 2.98), (6.93, 3.66)]); line([(7.62, 3.0), (7.62, 3.70)])
    for X in (6.93, 7.62):
        for y in (3.10, 3.24): a, b = at(X+.030, y+.012), at(X-.030, y-.012); D.rounded_rectangle((*a, *b), 3*mm, outline=175, width=2, fill=60)
    line([(4.75, 3.62), (4.75, 3.78)]); line([(6.0, 3.70), (6.0, 3.84)])
    # fin and shroud
    for P in ([(13.95, 3.42), (14.70, 3.42)], [(14.22, 4.10), (14.95, 4.10)], [(14.52, 3.42), (14.86, 4.10)]): joint(P, .018)
    # soot, thin, blown back from the exhausts over the boom's shoulder
    for i in range(26): t = i/25; X = 8.72+t*2.5; c = at(X, 3.05-.16*t); r = (70+150*t)*mm; Z.ellipse((c[0]-r*2, c[1]-r*.8, c[0]+r*2, c[1]+r*.8), fill=int(95*(1-t)**1.3))
    soot = soot.filter(ImageFilter.GaussianBlur(45*mm))
    img = ImageChops.multiply(base, dark.point(lambda v: 255-v)); img = ImageChops.add(img, lite.point(lambda v: v//2)); img = ImageChops.multiply(img, soot.point(lambda v: 255-v))
    img = img.resize((W, H), Image.LANCZOS); ImageDraw.Draw(img).rectangle((0, H-32, 32, H), fill=128)      # (LA_HELI_SKIN.none)
    img.save(os.path.join(OUT, 'skin.webp'), quality=88, method=6); print('skin.webp', os.path.getsize(os.path.join(OUT, 'skin.webp'))); img.save(os.path.join(d, 'skin.png'))
if '--' in sys.argv: shade(sys.argv[sys.argv.index('--')+1])
elif __name__ == '__main__': draw(sys.argv[1])
