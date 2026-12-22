# The natural ground's pictures (js/realism.js terrain shader). Original work, CC0; all tile, and none has slow light and
# dark of its own (that shows as blotches and repeats: the shader lays the wide changes itself, wider than any picture).
#   python3 scripts/ground-textures.py assets/textures/terrain        (needs numpy, pillow; prints each picture's average for TERRAIN_TEXTURE_MEANS)
import sys, os, numpy as np
from PIL import Image
out = sys.argv[1]; N = 512
R = np.random.default_rng
def fft_noise(N, beta, seed, lo=0, hi=1e9):
    f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :]) * N; f[0, 0] = 1
    k = f ** -beta; k[(f < lo) | (f > hi)] = 0; k[0, 0] = 0
    n = np.real(np.fft.ifft2(np.fft.fft2(R(seed).standard_normal((N, N))) * k)); return n / n.std()
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
def flat(a): # the slow part out
    L = lin(np.clip(a, 0, 1)); m = L.mean(2); f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :]) * N
    slow = np.real(np.fft.ifft2(np.fft.fft2(m) * np.exp(-(f / 5) ** 2))); return srgb(L * (m.mean() / slow)[..., None])
def save(name, a, q):
    p = f'{out}/{name}'; Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)).save(p, quality=q)
    print(name, os.path.getsize(p) // 1024, 'KB', '' if '_n.' in name else srgb(lin(np.asarray(Image.open(p).convert('RGB')) / 255).reshape(-1, 3).mean(0)).round(3).tolist())
def normal(h, k):
    n = np.dstack([-(np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5
def stones(seed, count, power=1.0): # a floor of stones, edge to edge: each pixel's nearest and second nearest middle (wraps)
    r = R(seed); P = r.uniform(0, N, (count, 2)); W = r.uniform(0, 1, count) ** power; Y, X = np.mgrid[0:N, 0:N]; d1 = np.full((N, N), 1e9); d2 = d1.copy(); who = np.zeros((N, N), int)
    s = N / count ** 0.5
    for i, (px, py) in enumerate(P):
        c = int(s * 2.6); ys = (np.arange(int(py) - c, int(py) + c + 1)); xs = (np.arange(int(px) - c, int(px) + c + 1)); a = r.uniform(0, np.pi); y, x = np.meshgrid(ys - py, xs - px, indexing='ij')
        u, v = x * np.cos(a) + y * np.sin(a), (-x * np.sin(a) + y * np.cos(a)) * 1.35; d = (np.maximum(np.abs(u), np.abs(v)) * 0.55 + np.hypot(u, v) * 0.45) * (1.35 - 0.6 * W[i])
        I = np.ix_(ys % N, xs % N); o1, o2 = d1[I], d2[I]; near = d < o1
        d2[I] = np.where(near, o1, np.minimum(o2, d)); d1[I] = np.where(near, d, o1); w = who[I]; w[near] = i; who[I] = w
    return d1, d2, who, r
# sand, 1.25 m: grains, a few dark and shell-white ones
r = R(1); g = 0.55 * fft_noise(N, 0.2, 2) + 0.45 * fft_noise(N, 0.9, 3, 14, 200); a = np.array([.80, .73, .60]) + 0.042 * g[..., None]
s = r.uniform(0, 1, (N, N)); a[s > 0.994] *= 0.72; a[s < 0.004] = [.93, .90, .84]
save('sand.jpg', flat(a), 80); save('../cc0/ground_sand_diff_512.webp', flat(a), 80) # (the second for floors of sand: js/surfaces.js)
# the dents in dry, walked sand, 3.2 m: hollows 12 to 40 cm across, soft rims, one over the other
r = R(5); h = np.zeros((N, N)); px = N / 3.2
for _ in range(520):
    rad = r.uniform(.06, .2) * px; cx, cy = r.integers(0, N, 2); c = int(rad * 1.7); y, x = np.mgrid[-c:c + 1, -c:c + 1]; t = r.uniform(0, np.pi); u, v = x * np.cos(t) + y * np.sin(t), (y * np.cos(t) - x * np.sin(t)) * r.uniform(1, 1.7); d = np.hypot(u, v) / rad
    I = np.ix_((y[:, 0] + cy) % N, (x[0] + cx) % N); h[I] += (-np.exp(-(d * 1.5) ** 2) + 0.42 * np.exp(-((d - 1.05) / 0.28) ** 2)) * rad * r.uniform(.05, .13)
save('sand_n.webp', normal(h + 0.05 * fft_noise(N, 1.2, 6, 20, 200), 1.0), 88)
# soil, 1.7 m: crumbs and clods, small stones in it
d1, d2, who, r = stones(7, 5200, 2.0); tone = r.uniform(-1, 1, 5200)[who]; e = np.clip((d2 - d1) / 3.0, 0, 1)
a = np.array([.47, .365, .265]) * (0.80 + 0.17 * e + 0.05 * tone + 0.10 * fft_noise(N, 0.9, 8, 10, 250) + 0.035 * fft_noise(N, 0.1, 17))[..., None]
st = r.uniform(0, 1, 5200)[who] > 0.972; a[st] = (np.array([.56, .52, .46]) * (0.62 + 0.42 * e + 0.12 * tone)[..., None])[st]
save('dirt.jpg', flat(a), 78)
# crushed stone, 1.6 m: broken edges, 8 to 60 mm, grey
d1, d2, who, r = stones(9, 1500, 0.8); tone = r.uniform(-1, 1, 1500)[who]; warm = r.uniform(-1, 1, 1500)[who]; tilt = r.uniform(-1, 1, (1500, 2))[who]; Y, X = np.mgrid[0:N, 0:N]; e = np.clip((d2 - d1) / 4.0, 0, 1)
v = 0.60 * (0.38 + 0.62 * e ** 0.7) * (1 + 0.20 * tone + 0.12 * tilt[..., 0]) + 0.02 * fft_noise(N, 0.6, 10)
save('crushed.jpg', flat(np.dstack([v * (1 + 0.035 * warm), v, v * (0.97 - 0.045 * warm)])), 76)
# what lies under conifers, 1.5 m: brown needles every way, some older and greyer, twigs, crumbs of dark humus between
r = R(11); a = np.array([.20, .145, .10]) * (1 + 0.16 * fft_noise(N, 0.8, 12, 6, 200))[..., None]
def strokes(n, l0, l1, wide, cols, lift):
    for _ in range(n):
        l = r.uniform(l0, l1); t = r.uniform(0, np.pi); x0, y0 = r.uniform(0, N, 2); b = r.uniform(-.25, .25); k = np.arange(0, l, 0.6); th = t + b * k / l; x, y = x0 + np.cos(th) * k, y0 + np.sin(th) * k; c = np.array(cols[r.integers(len(cols))]) * r.uniform(.78, 1.15)
        for o in np.arange(-(wide - 1) / 2, (wide - 1) / 2 + .01, 1): a[(y + o * np.cos(t)).astype(int) % N, (x - o * np.sin(t)).astype(int) % N] = c * (1 - 0.12 * abs(o)) 
        if lift: a[(y + wide / 2 + .6).astype(int) % N, (x + .6).astype(int) % N] *= 0.6
needle = [[.42, .29, .17], [.36, .25, .15], [.50, .36, .22], [.33, .27, .20], [.30, .21, .13]]
strokes(9000, 10, 24, 1, needle, False); strokes(70, 24, 90, 3, [[.27, .21, .16], [.34, .28, .22]], True); strokes(7000, 10, 24, 1, needle, False); strokes(500, 8, 16, 1, [[.33, .40, .16], [.62, .47, .28]], False)
save('litter.jpg', flat(a), 76)
# snow, 2 m: settled crystals
g = 0.5 * fft_noise(N, 0.3, 14) + 0.5 * fft_noise(N, 1.4, 15, 6, 120); a = np.array([.915, .93, .952]) + 0.013 * g[..., None]; s = R(16).uniform(0, 1, (N, N)); a[s > .9985] = 1
save('snow.jpg', flat(a), 80)
