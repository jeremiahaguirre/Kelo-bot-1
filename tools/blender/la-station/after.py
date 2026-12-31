# What the bake leaves behind on the bronze, put right in its two light pictures and in the model (inside.py runs it last; by hand: python3 -I after.py <folder of the two .npy> [--car]):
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
# 3) (only for the bake of 31 December 2026: a lift's car stood just inside the front door, see `around` in inside.py) its walls' black lines on the dark border of the floor: the light there is filled in from round about
def ghost(P, U, I):
    for t in I:
        q = P[t]
        if abs(q[0, 1] - .302) > .002 or q[:, 0].max() > 3 or not q[:, 2].min() < 0 < q[:, 2].max(): continue
        M = np.linalg.solve(np.c_[q[:, [0, 2]].astype('f8'), np.ones(3)], U[t] / 65535 * S - .5); at = lambda x, z: np.array([x, z, 1]) @ M; c = np.array([at(x, z) for x in (.27, 1.72) for z in (-1.9, 1.9)]); lo, hi = np.floor(c.min(0)).astype(int), np.ceil(c.max(0)).astype(int)
        for a in L.values():
            y0, y1, x0, x1 = lo[1], hi[1] + 1, lo[0], hi[0] + 1; w = a[y0 - 3:y1 + 3, x0 - 3:x1 + 3].copy(); hole = np.zeros(w.shape[:2], bool); hole[3:-3, 3:-3] = True; front = int(np.argmin([abs(at(.27, 0)[1] - lo[1]), abs(at(.27, 0)[1] - hi[1])])); (hole[:3], hole[-3:])[front][:, 3:-3] = True
            ok = (~hole).astype('f'); w[hole] = w[~hole].mean(0)
            for _ in range(6000): p = np.pad(w, ((1, 1), (1, 1), (0, 0)), 'edge'); w[hole] = ((p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)[hole]   # (evened out from its rim; toward the glass, where the floor ends, nothing comes in)
            a[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = w
        return print('the ghost of the car', lo, hi)
# 4) the benches' backs lean into each other at the top and the legs run through them: a black band and black marks a few points wide, seen as burnt patches on the top slat. Narrow dark things are closed: the lightest within four points either way, and of that the darkest again
def backs(P, N, U):
    move = lambda a, f, ax, r=4: np.array(f.reduce([np.roll(a, k, ax) for k in range(-r, r + 1)]))
    for r in range(3):
        for s in (-1, 1):
            zc = (4.6 + r * 3.4) * 1.6; own = (P[:, 1] > 1.05) & (P[:, 1] < 1.7) & (P[:, 0] > 7) & (P[:, 0] < 23) & (np.abs(P[:, 2] - zc) < .3) & (N[:, 2].astype('f') * s > 80) & (N[:, 1] > 15) & (N[:, 1] < 45);   # (the front of a back looks a little up, its rear a little down, an arm's end neither)
            u = U[own] / 65535 * S - .5; lo, hi = np.floor(u.min(0)).astype(int), np.ceil(u.max(0)).astype(int); wide = hi - lo; assert min(wide) < 40 and max(wide) < 420, ('a back is not one sheet', lo, hi)
            for a in L.values():
                w = np.pad(a[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1], ((6, 6), (6, 6), (0, 0)), 'edge')
                for ax in (0, 1): w = move(move(w, np.maximum, ax), np.minimum, ax)
                a[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1] = w[6:-6, 6:-6]
    print('the benches\' backs')
pic = Image.new('L', (S, S)); draw = ImageDraw.Draw(pic); ends = 0
for m in G['meshes']:
    for p in m['primitives']:
        if G['materials'][p['material']]['name'].startswith('st:dark') and '--car' in sys.argv: ghost(view(p['attributes']['POSITION']) * 1.6, view(p['attributes']['TEXCOORD_1']), view(p['indices']).reshape(-1, 3))
        if G['materials'][p['material']]['name'].startswith('st:seat'): backs(view(p['attributes']['POSITION']) * 1.6, view(p['attributes']['NORMAL']), view(p['attributes']['TEXCOORD_1']))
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
