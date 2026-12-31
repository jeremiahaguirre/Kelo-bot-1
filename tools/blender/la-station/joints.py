# The open joints between the walls' slabs are dark: their narrow sides (1 cm, less than a point of the light's picture) had caught the light of the slabs beside
# them and stood as a dashed white line. They take the darkest place both pictures have. After slim.mjs (inside.py runs it):  python3 -I joints.py <folder of inside.glb and its pictures>
import json, struct, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; im = [np.asarray(Image.open(f'{D}/inside-{k}.webp').convert('L')).astype(int) for k in ('day', 'night')]; S = im[0].shape[0]; q = np.maximum(im[0], im[1]) if im[0].shape == im[1].shape else im[0]
b = q[:S // 8 * 8, :S // 8 * 8].reshape(S // 8, 8, S // 8, 8).max((1, 3)); y, x = np.unravel_index(b.argmin(), b.shape); at = ((x * 8 + 4) / S, (y * 8 + 4) / S)
raw = bytearray(open(D + '/inside.glb', 'rb').read()); n = struct.unpack_from('<I', raw, 12)[0]; G = json.loads(raw[20:20 + n]); o0 = 28 + n; done = 0
def arr(i, t, w): a = G['accessors'][i]; v = G['bufferViews'][a['bufferView']]; return np.ndarray((a['count'], w), t, raw, o0 + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', np.dtype(t).itemsize * w), np.dtype(t).itemsize))
for m in G['meshes']:
    for p in m['primitives']:
        if 'travertine' not in G['materials'][p['material']]['name']: continue
        A = p['attributes']; P = arr(A['POSITION'], '<f4', 3) * 1.6; N = arr(A['NORMAL'], 'i1', 3) / 127.; L = arr(A['TEXCOORD_1'], '<u2', 2); near = lambda v, a, e: (v > a - .004) & (v < e + .004)
        side = near(P[:, 2], -25.24, -25.19) & (N[:, 2] < .4) | near(P[:, 0], 30.37, 30.42) & (N[:, 0] > -.4) | near(P[:, 0], 22.79, 22.84) & (N[:, 0] > -.4) | near(P[:, 2], -.05, 0) & (P[:, 0] > 22.8) & (N[:, 2] > -.4) & (P[:, 1] < 8)
        L[side] = np.round(np.array(at) * 65535).astype('u2'); done += int(side.sum())
open(D + '/inside.glb', 'wb').write(raw); print('joints', done, 'corners take', [round(v, 4) for v in at], 'as dark as', int(b.min()), 'of 255')
