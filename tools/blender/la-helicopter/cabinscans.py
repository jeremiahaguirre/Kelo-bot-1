# The surfaces of the helicopter's cabin out of photo scans, the way of tools/blender/bake/scans.py (.claude/plans/la-realism.md):
#   python3 -I tools/blender/la-helicopter/cabinscans.py <folder with leather_red_02, scuba_suede, Marble002, Carpet012: c.jpg n.png r.jpg each>
# hide: leather with its grain (scanned at 0.6 m, laid at 0.3: the finer grain of aircraft hide; light, so that a tint makes it ivory, navy or tan); quilt: the same leather quilted, diamonds of 60 x 80 mm, stuffed, puckered at their
# stitches, 0.3 x 0.32 m; suede: 0.285 m; pile: carpet, 0.5 m (est.); portoro: black marble with gold veins, 1.0 m (est.).
# Poly Haven leather_red_02, scuba_suede; ambientCG Marble002, Carpet012: all CC0. The quilting is original work, CC0.
import sys, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, '../bake/scans.py')).read(); sys.argv = [sys.argv[0], sys.argv[1], '-']
G = {'__file__': os.path.join(HERE, '../bake/scans.py'), '__name__': 'scans'}; exec(src[:src.index('\ndef save(')] + src[src.index('\ndef save('):].split('\ndef ', 2)[0] + '\ndef ' + src[src.index('\ndef save('):].split('\ndef ', 2)[1].split('\n\n')[0], G)
load, size, even, tone, save, lin = (G[k] for k in ('load', 'size', 'even', 'tone', 'save', 'lin'))
def full(a, w, h=None): n = min(a.shape[:2]); return size(a[:n, :n], w, h)
def slope(H, mm):
    """Leaning of a relief H (mm) whose points lie mm apart; it repeats."""
    return (np.roll(H, 1, 1) - np.roll(H, -1, 1)) / (2 * mm), -(np.roll(H, 1, 0) - np.roll(H, -1, 0)) / (2 * mm)
hide = even(full(load('leather_red_02'), 640), .95); save('hide', tone(size(hide, 512), 0xe9dfcc, .8, .12), (.46, .8), 1.25)
# --- quilted: 5 x 4 diamonds ---
N = 640; W, H = 300.0, 320.0; q = hide.copy(); y, x = np.mgrid[0:N, 0:N]; X, Y = (x + .5) / N * W, (y + .5) / N * H; u, v = X / 60 + Y / 80, X / 60 - Y / 80   # (seams where u or v is whole)
du, dv = np.abs(u - np.rint(u)), np.abs(v - np.rint(v)); L = 60 * 80 / np.hypot(60, 80); a, b = du * L, dv * L; d = np.minimum(a, b)   # (mm from the seams)
puff = 5.2 * (1 - (1 - np.clip(a / (L / 2), 0, 1)) ** 2.6) * (1 - (1 - np.clip(b / (L / 2), 0, 1)) ** 2.6)
rng = np.random.default_rng(5); cell = (np.floor(u).astype(int) * 7 + np.floor(v).astype(int) * 13) % 20; ph = rng.uniform(0, 6.28, 20)[cell]; f = rng.uniform(.75, 1.25, 20)[cell]
along_a, along_b = (v - np.floor(v)) * L * 1.04, (u - np.floor(u)) * L * 1.04      # (how far along the seam)
pk = lambda s, dist: np.sin(s * f * .95 + ph) * np.sin(s * f * .41 + 2 * ph) * np.exp(-((dist - 3.2) / 3.4) ** 2)
puff += .42 * (pk(along_a, a) + pk(along_b, b)); seam = np.exp(-(d / 1.0) ** 2); puff -= .8 * seam
st = lambda s, dist: (np.abs(((s / 4.2) % 1) - .5) < .36) * np.clip(1 - (dist / .75) ** 2, 0, 1)
thread = np.maximum(st(along_a, a), st(along_b, b)); puff += .7 * thread; lx, ly = slope(puff, W / N)
q[..., 3] += np.clip(lx, -1.4, 1.4) * .62 / 1.5; q[..., 4] += np.clip(ly, -1.4, 1.4) * .62 / 1.5
q = tone(q, 0xe9dfcc, .8, .12); q[..., :3] *= (1 - .50 * np.exp(-(d / 2.4) ** 2) * (1 - thread * .9))[..., None]; save('quilt', q, (.46, .8), 1.25, 84)
s = tone(even(full(load('scuba_suede'), 384), .95), 0xeee7d9, 1.5, .2); save('suede', s, (.86, .5), 1.0, 70)
c = even(full(load('Carpet012'), 512), .85); save('pile', tone(c, 0x1b2540, 1.2, .8), (.95, .3), 1.3, 60)
# --- Portoro: the light veins become gold, the clouds between them brown-black ---
m = even(full(load('Marble002'), 768), .4); g = m[..., :3].mean(2); lo, hi = np.quantile(g, .90), np.quantile(g, .997); t = np.clip((g - lo) / (hi - lo), 0, 1) ** .9 + .035 * np.clip(g / g.mean() - 1, 0, 1); k = np.stack([t, t * .72, t * .36], 2)
m[..., :3] = lin(np.array([0x0c, 0x0b, 0x0b]) / 255) * (.7 + .3 * g[..., None] / g.mean()) + k * lin(np.array([0xe6, 0xbe, 0x74]) / 255)[None, None] / np.array([1, .72, .36]) ** .0; save('portoro', m, (.10, .1), .15, 84)
