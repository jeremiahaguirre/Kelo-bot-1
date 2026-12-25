# The surf's foam (assets/textures/seafoam.webp), made here from noise, no outside picture: python3 scripts/foam-texture.py
#   red    the lace: high on the walls between the holes, low in their middles. Foam of cover c shows where red > 1 - c, so as
#          c falls the holes open, grow together and leave threads (js/lasurf.js)
#   green  the clumps and bubbles of thick white water, for its light and shade
#   blue   how the clumps lean along the picture's upright (0.5: level), for light from the side
# It repeats without a seam (every noise here is laid on a ring in both directions).
import os
import numpy as np
from PIL import Image
N = 512
rng = np.random.default_rng(20261224)
yy, xx = np.meshgrid(np.arange(N) / N, np.arange(N) / N, indexing='ij')

def soft(freq, power=1.0):                       # tiling noise of about freq features across, 0..1
    f = np.fft.fft2(rng.standard_normal((N, N)))
    k = np.fft.fftfreq(N) * N
    r = np.hypot(*np.meshgrid(k, k, indexing='ij'))
    a = np.fft.ifft2(f * np.exp(-((r / freq) ** 2) * power)).real
    a = (a - a.mean()) / a.std()
    return np.clip(a * 0.22 + 0.5, 0, 1)

def cells(n, x, y):                              # distance to the nearest and the next of n x n jittered points
    p = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1) + rng.random((n, n, 2))) / n
    p = p.reshape(-1, 2)
    d1 = np.full((N, N), 9.0); d2 = np.full((N, N), 9.0)
    for py, px in p:
        dx = np.abs(x - px) % 1; dx = np.minimum(dx, 1 - dx)
        dy = np.abs(y - py) % 1; dy = np.minimum(dy, 1 - dy)
        d = np.hypot(dx, dy)
        n2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d); d2 = n2
    return d1 * n, d2 * n

def fbm(f, o=4):
    s = 0; w = 0
    for i in range(o): s = s + soft(f * 2 ** i) * 0.5 ** i; w += 0.5 ** i
    return s / w

wx = xx + (fbm(5) - 0.5) * 0.16; wy = yy + (fbm(5) - 0.5) * 0.16
lace = 0
for n, k in ((7, 0.55), (15, 0.3), (31, 0.15)):
    a, b = cells(n, wx, wy)
    lace = lace + k * (1 - np.clip((b - a) * 1.25, 0, 1)) ** 1.3
patch = fbm(3, 3)
lace = lace * 0.72 + 0.28 * fbm(9) + (patch - 0.5) * 0.35
def level(a):                                    # every value as common as any other: cover c then covers a share c
    r = np.argsort(np.argsort(a.ravel())).reshape(a.shape)
    return r / (a.size - 1)
a, b = cells(22, wx, wy); c, d = cells(48, xx, yy)
clump = 0.5 * (1 - np.clip(a, 0, 1) ** 1.5) + 0.25 * (1 - np.clip(c, 0, 1)) + 0.35 * fbm(12)
lean = np.roll(clump, 1, 0) - np.roll(clump, -1, 0)
im = np.stack([level(lace), level(clump) * 0.6 + 0.4 * (clump - clump.min()) / np.ptp(clump), np.clip(0.5 + lean / lean.std() * 0.16, 0, 1)], -1)
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'textures', 'seafoam.webp')
Image.fromarray((im * 255).round().astype('uint8')).save(out, lossless=True, method=6)   # (the three are numbers, not a colour: no rounding of one by another)
print(out, os.path.getsize(out))
