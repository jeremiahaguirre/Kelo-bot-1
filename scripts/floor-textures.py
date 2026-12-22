# The floor pictures of js/floors.js (assets/textures/cc0). Usage: python3 scripts/floor-textures.py <folder with Poly Haven 1k jpgs> assets/textures/cc0
#   photos (Poly Haven, CC0): <name>_diff.jpg and <name>_nor.jpg (nor_gl) of brushed_concrete, worn_asphalt, gravel_floor, dense_sand
#   made here (original work, CC0): marble_slab, terrazzo_fine, carpet_loop. All tile. Prints each colour map's average (sRGB of the linear average).
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
def fft_noise(N, beta, seed, lo=0, hi=1e9):
    f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :]) * N; f[0, 0] = 1
    k = f ** -beta; k[(f < lo) | (f > hi)] = 0; k[0, 0] = 0
    n = np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N))) * k))
    return n / n.std()
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
def save(name, a, q):
    p = f'{out}/{name}.webp'; Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)).save(p, quality=q, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB', srgb(lin(np.asarray(Image.open(p).convert('RGB')) / 255).reshape(-1, 3).mean(0)).round(3).tolist() if 'diff' in name else '')
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5
def warp(img, u, v): # wraps
    N = img.shape[0]; y, x = np.mgrid[0:N, 0:N]; x = x + u; y = y + v; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    g = lambda a, b: img[a % N, b % N]
    return (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy
# --- photos ---
for name, grey, q in [('brushed_concrete', 0.75, 72), ('worn_asphalt', 0.8, 60), ('gravel_floor', 0, 62), ('dense_sand', 0, 66)]:
    a = np.asarray(Image.open(f'{src}/{name}_diff.jpg').convert('RGB')) / 255
    l = a.mean(2, keepdims=True); a = a * (1 - grey) + l * grey
    # take out the slow light and dark (it would show as a repeat); the shader lays its own, wider than the picture
    L = lin(a).mean(2); f = np.hypot(np.fft.fftfreq(L.shape[0])[:, None], np.fft.fftfreq(L.shape[1])[None, :]) * L.shape[0]
    slow = np.real(np.fft.ifft2(np.fft.fft2(L) * np.exp(-(f / 2.2) ** 2))); a = srgb(lin(a) * (L.mean() / slow)[..., None] ** 0.85)
    if name == 'dense_sand': # its light and dark crust would look like camouflage from a few metres off: only the grain stays (under about 3 cm)
        blur = np.dstack([np.real(np.fft.ifft2(np.fft.fft2(a[..., c]) * np.exp(-(f / 60) ** 2))) for c in range(3)]); m = a.reshape(-1, 3).mean(0); a = m + (blur - m) * 0.12 + (a - blur) * 1.5
    save(f'{name}_diff_1k', a, q)
    n = Image.open(f'{src}/{name}_nor.jpg').convert('RGB').resize((512, 512), Image.LANCZOS); save(f'{name}_nor_gl_512', np.asarray(n) / 255, 82)
# --- marble: white ground, soft grey clouds, long thin veins that fork; 2.4 m ---
N = 1024
wu, wv = fft_noise(N, 2.1, 1) * 18, fft_noise(N, 2.1, 2) * 18
Y, X = np.mgrid[0:N, 0:N] / N
def veins(seed, width, waves, wild): # many veins one way across the block, none of them one you would know again: lines of a slanted, bent wave
    n = warp(fft_noise(N, 2.1, seed, 1, 26) + 0.05 * fft_noise(N, 1.2, seed + 60, 20, 90), wu, wv); h = np.sin(2 * np.pi * (waves[0] * X + waves[1] * Y) + n * wild)
    g = np.hypot(np.roll(h, -1, 0) - h, np.roll(h, -1, 1) - h) + 0.004
    return np.exp(-(np.abs(h) / g / width) ** 1.2)
fade = lambda seed, b=1.6: np.clip(0.42 + 0.5 * fft_noise(N, b, seed, 2, 40), 0, 1)
main = veins(11, 1.9, (2, 1), 1.5) * fade(21) ** 1.6; thin = veins(12, 1.0, (4, 3), 2.2) * fade(22) ** 2; hair = veins(13, 0.7, (5, -3), 2.6) * fade(23) ** 2.2
blur = lambda a, k: np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-(np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :]) * k) ** 2)))
halo = blur(main, 50) * 1.2 + blur(thin, 30) * 0.4; cloud = warp(fft_noise(N, 1.7, 31, 2, 200), wu, wv)
v = 0.90 + 0.020 * cloud - 0.24 * main - 0.14 * thin - 0.07 * hair - 0.30 * halo + 0.006 * fft_noise(N, 0.3, 33)
warm = np.clip(main * 0.6 + thin * 0.3, 0, 1) * np.clip(fft_noise(N, 1.8, 35), 0, 2) * 0.022
save('marble_slab_diff_1k', np.dstack([v + warm, v, v + 0.006 - warm]), 80)
# --- terrazzo: chips of marble 2 to 14 mm in a light cement; 0.6 m ---
M = 1024; rng = np.random.default_rng(5); img = np.full((M, M, 3), 0.80) + 0.012 * fft_noise(M, 0.5, 40)[..., None]
PAL = np.array([[.93, .92, .89], [.86, .83, .77], [.62, .60, .57], [.40, .39, .38], [.74, .64, .54], [.95, .95, .94], [.25, .25, .26]]); P = [.27, .22, .17, .1, .1, .1, .04]
taken = np.zeros((M, M), bool); pxmm = M / 600
for lo, hi, n in [(4.5, 7.5, 420), (2.4, 4.5, 2300), (1.1, 2.4, 7000)]:
    for _ in range(n):
        r = rng.uniform(lo, hi) * pxmm; cx, cy = rng.uniform(0, M, 2); c = int(r * 1.5) + 2; k = rng.integers(5, 8); t = np.sort(rng.uniform(0, 2 * np.pi, k)); d = r * rng.uniform(0.62, 1.0, k)
        Y, X = np.mgrid[-c:c + 1, -c:c + 1]; m = np.ones(X.shape, bool)
        for a, b in zip(t, d): m &= X * np.cos(a) + Y * np.sin(a) * 1.25 < b
        m &= np.hypot(X, Y) < r * 1.35
        yy, xx = (Y + int(cy)) % M, (X + int(cx)) % M
        if taken[yy[m], xx[m]].any() or m.sum() < 4: continue
        col = PAL[rng.choice(7, p=P)] * rng.uniform(0.94, 1.05); taken[yy[m], xx[m]] = True; img[yy[m], xx[m]] = col + rng.normal(0, 0.012, (m.sum(), 1))
save('terrazzo_fine_diff_1k', img, 74)
# --- carpet: rows of loops, 4 mm, office broadloom; 0.5 m ---
C = 512; y, x = np.mgrid[0:C, 0:C]; g = 128; rng = np.random.default_rng(9)
col = (x * g // C); off = rng.integers(0, 4, g)[col] * C / g / 4; row = ((y + off) * g / C).astype(int) % g
fx = (x * g / C) % 1 - 0.5; fy = ((y + off) * g / C) % 1 - 0.5; h = np.sqrt(np.clip(1 - (fx * 2) ** 2 * 0.9 - (fy * 2) ** 2 * 0.8, 0, 1))
shade = rng.normal(0, 1, (g, g))[row, col]; v = 0.34 + 0.36 * h + 0.05 * shade + 0.02 * fft_noise(C, 0.6, 50)
save('carpet_loop_diff_512', np.dstack([v, v, v]), 70); save('carpet_loop_nor_gl_512', normal(h + 0.12 * shade, 1.1), 70)
