# The penthouse's own tiling pictures (sheet A-401): honed travertine, a sedum roof, two marbles and Venetian plaster.
#   python3 tools/blender/penthouse/textures.py [names]          (numpy and Pillow; no Blender needed)
# Original work, CC0. Out: assets/textures/blender/<set>_diff_1k.webp (sRGB) and _nor_gl_1k.webp (OpenGL normal), as js/surfaces.js reads them.
# travertine: 1.5 m across, cut across its beds and honed: clouds and bands, pores 1 to 7 mm, half of them filled.   sedum: 1.2 m across, tufts 2 to 7 cm.
import os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'textures', 'blender'); N = 1024
R = np.random.default_rng(401); Y, X = np.mgrid[0:N, 0:N]
fy, fx = np.fft.fftfreq(N)[:, None] * N, np.fft.fftfreq(N)[None, :] * N
def noise(lo, hi, sx=1.0, sy=1.0):
    """Smooth noise that tiles: waves of lo to hi a picture, stretched along x (sx > 1) or y."""
    f = np.hypot(fx * sx, fy * sy); w = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1), 0); q = np.fft.ifft2(np.fft.fft2(R.normal(size=(N, N))) * w).real; return q / q.std()
def mix(a, b, t): return a + (np.asarray(b, float) - a) * np.clip(t, 0, 1)[..., None]
def save(name, col, h, k):
    Image.fromarray(np.clip(col * 255, 0, 255).astype('uint8')).save(f'{OUT}/{name}_diff_1k.webp', quality=88, method=6)
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1)
    Image.fromarray(np.stack([(-dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255], -1).astype('uint8')).save(f'{OUT}/{name}_nor_gl_1k.webp', quality=72, method=6)
    print(name, 'mean', [round(float(v), 3) for v in col.reshape(-1, 3).mean(0)])
def travertine():
    """Cut across its beds: clouds a hand to an arm wide, fine wavy bands in them, pores in rows, most of them filled."""
    warp = (noise(1, 5) * 26 + noise(4, 14) * 7).astype(int); ix = (X + noise(1, 4) * 14).astype(int) % N; iy = (Y + warp) % N
    cloud = noise(2, 9, 1.7, 1) * .75 + noise(6, 28, 1.5, 1) * .5; band = (.7 * noise(14, 60, 5, 1) + .5 * noise(40, 160, 6, 1))[iy, ix]; band = band * (.35 + .65 * np.clip(.5 + .5 * noise(2, 8), 0, 1)); grain = noise(90, 420)
    col = np.ones((N, N, 3)) * (.80, .742, .648); col = mix(col, (.885, .845, .775), cloud * .34 + .22); col = mix(col, (.715, .625, .50), np.clip(-cloud * .5 - .3, 0, 1) * .55)
    col = mix(col, (.90, .86, .79), np.clip(band, 0, 2) * .20); col = mix(col, (.66, .565, .44), np.clip(-band - .35, 0, 2) * .24); col *= (1 + .014 * grain)[..., None]
    h = np.zeros((N, N)); fill = np.zeros((N, N))
    prob = np.argsort(-(-band - .5 * cloud + .55 * R.normal(size=(N, N))).ravel())[:N * N // 4]
    for i in R.choice(prob, 3400, replace=False):                       # (pores lie in the darker beds, a little long the way the beds run)
        cy, cx = divmod(int(i), N); a = R.choice([1.1, 1.9, 3.2, 5.0], p=[.62, .26, .09, .03]) * R.uniform(.7, 1.3); b = a * R.uniform(.45, .85); m = int(a * 2) + 2; g = np.arange(-m, m + 1)
        gy, gx = np.meshgrid(g, g, indexing='ij'); an = np.arctan2(gy, gx); d = np.clip(1.35 - np.hypot(gx / a, gy / b) * (1 + .22 * np.sin(an * 3 + R.uniform(0, 6))), 0, 1); jy, jx = (cy + gy) % N, (cx + gx) % N
        T = fill if a > 3.6 or R.random() < .5 else h; T[jy, jx] = np.maximum(T[jy, jx], d)
    col = mix(col, (.74, .675, .57), fill * .7); col = mix(col, (.36, .29, .21), h * .85)
    save('travertine', col, -h, .8)
def at(q, x, y):
    """A picture read between its points (it tiles)."""
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - x0, y - y0; g = lambda a, b: q[(y0 + b) % N, (x0 + a) % N]
    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v
def marble(name, viola):
    """One slab 2.6 m wide, polished: white, with veins falling across it. Calacatta Viola: broad soft ones, grey inside and violet at their edges. Arabescato: a net of grey round white islands."""
    s, c = np.sin(np.radians(58)), np.cos(np.radians(58)); wx, wy = noise(1, 4) * 46 + noise(4, 12) * 13 + noise(14, 60) * 2.6, noise(1, 4) * 46 + noise(4, 12) * 13 + noise(14, 60) * 2.6
    x, y = X + wx, Y + wy; u, v = x * c + y * s, -x * s + y * c                            # u: along a vein, v: across
    cloud = noise(1, 7); col = np.ones((N, N, 3)) * ((.935, .922, .905) if viola else (.915, .915, .912)); col = mix(col, (.85, .835, .835) if viola else (.82, .825, .835), np.clip(cloud * .5 + .1, 0, 1) * .5)
    def vein(per, off, wide, wob, seed):
        n = noise(1, 6); n2 = noise(3, 16); d = np.abs(((v + n * wob + off) / per + .5) % 1 - .5) * per                 # (points from the vein's middle)
        w = wide * np.clip(.62 + .42 * at(n2, u * .6 + seed, v * .25), .12, 1.7); return d, w
    if viola:
        for per, off, wide, wob, k in ((430, 60, 34, 34, 1), (610, 300, 21, 52, .85)):                                    # broad ones, 8 to 17 cm
            d, w = vein(per, off, wide, wob, off); body = np.exp(-(d / w) ** 2 * 1.3); edge = np.exp(-((d - w * .92) / (w * .20 + 1.5)) ** 2); mott = np.clip(.6 + .3 * noise(8, 50), 0, 1)
            col = mix(col, (.665, .640, .650), body * .62 * k * mott); col = mix(col, (.455, .330, .375), edge * .50 * k * np.clip(.55 + .45 * noise(3, 16), 0, 1)); col = mix(col, (.90, .885, .875), np.exp(-(d / (w * .28)) ** 2) * .35)
        for per, off, wide, wob in ((205, 90, 5.0, 46), (330, 10, 7.5, 60)):
            d, w = vein(per, off, wide, wob, off + 77); col = mix(col, (.56, .455, .49), np.exp(-(d / w) ** 2) * .42 * np.clip(.35 + .55 * noise(1, 6), 0, 1))
    else:
        for i, (lo, hi, wide, k) in enumerate(((2, 6, .085, .55), (3, 9, .05, .40), (7, 18, .055, .22))):
            n = noise(lo, hi, 1.0, 1.0); n = at(n, u * .8, v * 1.5); w = wide * np.clip(.8 + .5 * noise(3, 14), .2, 2); col = mix(col, (.50, .51, .535), np.exp(-(n / w) ** 2) * k); col = mix(col, (.70, .705, .72), np.exp(-(n / (w * 4)) ** 2) * k * .55)
    col *= (1 + .006 * noise(120, 420))[..., None]
    Image.fromarray(np.clip(col * 255, 0, 255).astype('uint8')).save(f'{OUT}/{name}_diff_1k.webp', quality=90, method=6); print(name, 'mean', [round(float(q), 3) for q in col.reshape(-1, 3).mean(0)])
def venetian():
    """Venetian plaster, 2.4 m across: thin coats pressed on with a steel trowel, each stroke a little lighter or darker and a little higher."""
    tone = noise(1, 6) * .45; H = noise(1, 4) * .2
    for q in range(1500):
        cy, cx = R.integers(0, N, 2); a = R.uniform(0, np.pi); l, w = R.uniform(45, 120), R.uniform(16, 38); bend = R.uniform(-.004, .004); m = int(l) + 4; g = np.arange(-m, m + 1); gy, gx = np.meshgrid(g, g, indexing='ij')
        p, r = gx * np.cos(a) + gy * np.sin(a), -gx * np.sin(a) + gy * np.cos(a); r = r + bend * p * p; e = np.clip(1.15 - (np.abs(p) / l) ** 4 - (np.abs(r) / w) ** 4, 0, 1) * np.clip(.5 + .5 * r / w, 0, 1); jy, jx = (cy + gy) % N, (cx + gx) % N; k = R.normal()
        tone[jy, jx] = tone[jy, jx] * (1 - e * .55) + k * e * .55; H[jy, jx] = H[jy, jx] * (1 - e * .5) + (.4 * k + .5) * e * .5
    col = np.ones((N, N, 3)) * (.915, .895, .858); col = mix(col, (.965, .952, .925), tone * .30); col = mix(col, (.845, .815, .765), np.clip(-tone, 0, 3) * .26); col *= (1 + .004 * noise(100, 400))[..., None]
    save('venetian', col, H, 1.6)
def sedum():
    """Tufts of five plants in drifts: green, yellow-green, blue-grey, red, some in flower."""
    col = np.ones((N, N, 3)) * (.20, .17, .12); H = np.zeros((N, N))
    P = np.array([(.36, .45, .17), (.53, .56, .22), (.45, .54, .46), (.55, .28, .20), (.30, .38, .18)]); drift = np.stack([noise(1, 5) for _ in P]) + np.array([.5, .3, 0, -.35, .1])[:, None, None]
    for q in range(5200):
        cy, cx = R.integers(0, N, 2); k = int(np.argmax(drift[:, cy, cx] + R.normal(size=5) * .35)); r = R.uniform(8, 25); m = int(r) + 1; g = np.arange(-m, m + 1); gy, gx = np.meshgrid(g, g, indexing='ij')
        d = np.hypot(gx, gy) / r; an = np.arctan2(gy, gx); leaf = .5 + .5 * np.cos(an * R.integers(6, 11) + d * 7 + R.uniform(0, 6)); s = np.sqrt(np.clip(1 - d * d, 0, 1)); z = (s * (.62 + .38 * leaf)) * r / 25 + R.uniform(0, .35)
        iy, ix = (cy + gy) % N, (cx + gx) % N; on = (d < .97) & (z > H[iy, ix]) & (leaf > d * .75 - .1); c = P[k] * R.uniform(.8, 1.2) * (1 + R.uniform(-.06, .06, 3)); sh = .45 + .65 * s * (.55 + .45 * leaf)
        if r < 13 and R.random() < .07: c, sh = np.array((.80, .68, .28) if k != 3 else (.78, .45, .50)), sh * 1.05
        H[iy, ix] = np.where(on, z, H[iy, ix]); col[iy, ix] = np.where(on[..., None], c * sh[..., None], col[iy, ix])
    save('sedum', col, H, 5)
import sys
for f in sys.argv[1:] or ('travertine', 'sedum', 'viola', 'arabescato', 'venetian'): marble(f, f == 'viola') if f in ('viola', 'arabescato') else globals()[f]()
