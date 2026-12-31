# The hall's four scanned surfaces in one stack (1024 x 4096, top to bottom: terrazzo, dark terrazzo, travertine, oak), so that the whole inside is one material:
#   python3 -I tools/blender/la-station/surfaces.py <folder of unzipped ambientCG 1K-JPG sets>     -> assets/textures/scans/lastation_c.webp, _n.webp
# Colour; and leaning (red, green) with roughness (blue). ambientCG (CC0): Terrazzo005, Terrazzo003, Travertine009. Oak: ours from Poly Haven's oak_veneer_01 (tools/blender/bake/scans.py)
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
for k, i, q in (('c', 0, 86), ('n', 1, 88)):
    a = np.concatenate([p[i] for p in P]); a = srgb(np.clip(a, 0, 1)) if i == 0 else a
    f = f'{OUT}/lastation_{k}.webp'; Image.fromarray(np.clip(np.rint(a * 255), 0, 255).astype('u1')).save(f, quality=q, method=6); print(f, a.shape, os.path.getsize(f) // 1024, 'KB')
