# What the bake leaves behind on the bronze, put right in its two light pictures and in the model (inside.py runs it last; by hand: python3 -I after.py <folder of the two .npy>):
# 1) specks: a narrow slanting side (the mezzanine stair's string) came out of the denoiser spotted. The light on every bronze piece is made even over a hand's breadth, within its own place in the picture;
# 2) the ends of the platform stair's handrails: two points wide, half beneath the rail's own post, they were nearly black: they take the light of the rail's upper side beside them.
# In: station-day.npy, station-night.npy (the light as numbers). Out: inside-day.webp, inside-night.webp, inside.glb
import json, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/la-station'); F = OUT + '/inside.glb'; B = bytearray(open(F, 'rb').read()); n = struct.unpack('<I', B[12:16])[0]; G = json.loads(B[20:20 + n]); K = json.loads(G['scenes'][0]['extras']['kelo'])
KIND = {5120: ('i1', 1), 5122: ('<i2', 2), 5123: ('<u2', 2), 5125: ('<u4', 4), 5126: ('<f4', 4)}
def view(i):   # an accessor as an array that writes through to B
    a = G['accessors'][i]; v = G['bufferViews'][a['bufferView']]; t, w = KIND[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.ndarray((a['count'], c), t, B, 28 + n + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or w * c, w))
L = {k: np.load(os.path.join(sys.argv[1], f'station-{k}.npy')).astype('f')[::-1].copy() for k in ('day', 'night')}   # (top row first, as the model's places count)
S = L['day'].shape[0]; plan = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plan.json')))['up']
pic = Image.new('L', (S, S)); draw = ImageDraw.Draw(pic); ends = 0
for m in G['meshes']:
    for p in m['primitives']:
        if not G['materials'][p['material']]['name'].startswith('st:bronze'): continue
        P, N, U, I = view(p['attributes']['POSITION']) * 1.6, view(p['attributes']['NORMAL']), view(p['attributes']['TEXCOORD_1']), view(p['indices']).reshape(-1, 3); T, Q = P[I], N[I].astype('f').mean(1) / 127
        for z in (plan['foot'] + .5, plan['head'] - .5):
            cap = (np.abs(T[:, :, 2] - z) < .004).all(1) & (np.abs(Q[:, 2]) > .9); top = (np.abs(T[:, :, 2] - z) < .004).any(1) & (Q[:, 1] > .5) & ~cap
            for t in I[cap]:
                for i in t: V = I[top].ravel(); V = V[np.abs(P[V][:, 2] - z) < .004]; j = V[np.argmin(np.linalg.norm(P[V] - P[i], axis=1))]; U[i] = U[j]
                ends += 1
        for t in U[I] / 65535 * S - .5: draw.polygon([tuple(q) for q in t], fill=255, outline=255)
on = np.asarray(pic) > 0; R = 6; g = np.exp(-np.arange(-R, R + 1) ** 2 / (2 * 2.6 ** 2)); g /= g.sum()
def soft(a):
    for ax in (0, 1): a = sum(w * np.roll(a, k, ax) for k, w in zip(range(-R, R + 1), g))
    return a
w = soft(on.astype('f')); ring = on.copy()   # (and two points round each piece: the game mixes them in at its edge)
for _ in range(2): ring |= np.roll(ring, 1, 0) | np.roll(ring, -1, 0) | np.roll(ring, 1, 1) | np.roll(ring, -1, 1)
for k, a in L.items():
    e = np.dstack([soft(a[..., c] * on) for c in range(3)]) / np.maximum(w, 1e-4)[..., None]; a[ring] = e[ring]; r = K[k]
    v = np.sqrt(np.clip(a / r, 0, 1)) * 255 + (np.random.default_rng(3).random(on.shape)[..., None] - .5) * .9; f = f'{OUT}/inside-{k}.webp'; Image.fromarray(np.clip(np.rint(v), 0, 255).astype('u1')).save(f, 'WEBP', quality=95, method=5); print(f, os.path.getsize(f) // 1024, 'KB')
open(F, 'wb').write(B); print('bronze points', int(on.sum()), 'rail ends', ends)
