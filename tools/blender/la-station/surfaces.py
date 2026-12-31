# The hall's four scanned surfaces in one stack (1024 x 7168, top to bottom: terrazzo, dark terrazzo, travertine, oak, brushed metal without a colour of its own, the platforms' cast slabs, their ribbed yellow slabs), so that the whole inside is one material:
#   python3 -I tools/blender/la-station/surfaces.py <folder of unzipped ambientCG 1K-JPG sets>     -> assets/textures/scans/lastation_c.webp, _n.webp
# Colour; and leaning (red, green) with roughness (blue). ambientCG (CC0): Terrazzo005, Terrazzo003, Travertine009, Metal011, Concrete034. Oak: ours from Poly Haven's oak_veneer_01 (tools/blender/bake/scans.py)
import sys, os
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/textures/scans')
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
hexa = lambda h: lin(np.array([(h >> s & 255) / 255 for s in (16, 8, 0)]))
def get(n, to, contrast, colour, rough, lean):
    f = lambda k: np.asarray(Image.open(f'{SRC}/{n}/{n}_1K-JPG_{k}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype('f') / 255
    c, q, r = lin(f('Color')), f('NormalGL')[..., :2] * 2 - 1, f('Roughness').mean(2); m = c.mean((0, 1)); d = c / m; g = d.mean(2, keepdims=True); d = g + (d - g) * colour
    return hexa(to) * np.clip(1 + (d - 1) * contrast, .02, 6), np.dstack([np.clip(q * lean, -1, 1) * .5 + .5, np.clip(rough + (r - r.mean()) * .6, .05, 1)])
P = [get('Terrazzo005', 0xd2c8ba, .85, .8, .24, .15), get('Terrazzo003', 0x4a4440, .8, .6, .22, .15), get('Travertine009', 0xd8c9b1, 1.0, .85, .42, .5)]
P.append(tuple(np.asarray(Image.open(f'{OUT}/oak_{k}.webp').convert('RGB')).astype('f') / 255 for k in 'cn')); P[3] = (lin(P[3][0]) * .82, P[3][1])
P.append(get('Metal011', 0xe6e6e6, .55, .15, .36, .35))
# the slabs of the platforms: 2.4 m of them in the picture, two by four of 1.2 x 0.6 m, each a little lighter or darker, open joints of 6 mm
c, q = get('Concrete034', 0xb4aea3, .75, .5, .62, .6); t = np.arange(1024); X, Y = np.meshgrid(t, t); row = Y // 256; col = (X + 256 * (row % 2)) // 512 % 2; tone = np.array([[1.03, .95], [.97, 1.05], [1.0, .94], [1.06, .99]])[row, col][..., None]
near = lambda v, n: np.minimum(v % n, n - 1 - v % n); jt = np.minimum(near(X + 256 * (row % 2), 512), near(Y, 256)); c = c * tone * np.where(jt < 1.5, .28, np.where(jt < 3, .8, 1))[..., None]; P.append((c, np.dstack([q[..., :2], np.where(jt < 2, .95, q[..., 2])])))
# the ribbed ones: 0.6 m, eight flat ribs along the way he walks beside them (what the foot feels: 5 mm high)
c, q = get('Concrete034', 0xc99a2e, .7, .3, .6, .4); w = (X % 128) / 128; up = np.clip((np.abs(w - .5) - .18) / .07, 0, 1); lean = np.where((np.abs(w - .5) > .18) & (np.abs(w - .5) < .25), np.sign(w - .5) * .6, 0); edge = np.minimum(near(X, 1024), near(Y, 1024)) < 3
P.append((c * (1 - .3 * up)[..., None] * np.where(edge, .35, 1)[..., None], np.dstack([np.clip(q[..., 0] + lean * .5, 0, 1), q[..., 1], q[..., 2]])))
for k, i, q in (('c', 0, 86), ('n', 1, 88)):
    a = np.concatenate([p[i] for p in P]); a = srgb(np.clip(a, 0, 1)) if i == 0 else a
    f = f'{OUT}/lastation_{k}.webp'; Image.fromarray(np.clip(np.rint(a * 255), 0, 255).astype('u1')).save(f, quality=q, method=6); print(f, a.shape, os.path.getsize(f) // 1024, 'KB')
