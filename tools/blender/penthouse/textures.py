# The penthouse's own tiling pictures (sheet A-401): honed travertine with its beds and fine pores, and a sedum roof of several plants.
#   python3 tools/blender/penthouse/textures.py          (numpy and Pillow; no Blender needed)
# Original work, CC0. Out: assets/textures/blender/<set>_diff_1k.webp (sRGB) and _nor_gl_1k.webp (OpenGL normal), as js/surfaces.js reads them.
# travertine: 1.5 m across, cut across its beds and honed: bands 2 to 8 cm, pores 1 to 5 mm, most of them filled.   sedum: 1.2 m across, tufts 2 to 7 cm.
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
    beds = .8 * noise(4, 30, 9, 1) + .6 * noise(20, 120, 12, 1) + .35 * noise(60, 300, 8, 1); beds = beds * (.65 + .35 * np.tanh(noise(1, 5))) / 1.1; cloud = noise(2, 14, 1.6, 1)
    col = np.ones((N, N, 3)) * (.80, .745, .655); col = mix(col, (.87, .83, .755), beds * .3 + .2); col = mix(col, (.70, .625, .52), np.tanh(-beds * .5 - .35) * .55); col = mix(col, (.84, .78, .70), cloud * .35)
    col *= (1 + .012 * noise(60, 400))[..., None]
    h = np.zeros((N, N)); fill = np.zeros((N, N))
    prob = np.argsort(-(-beds + .5 * R.normal(size=(N, N))).ravel())[:N * N // 3]
    for i in R.choice(prob, 1500, replace=False):                       # (pores lie in the darker beds, long the way the beds run)
        cy, cx = divmod(int(i), N); a = R.choice([1.2, 2.0, 3.4], p=[.72, .23, .05]) * R.uniform(.7, 1.3); b = a * R.uniform(.35, .7); m = int(a * 2) + 2; g = np.arange(-m, m + 1)
        gy, gx = np.meshgrid(g, g, indexing='ij'); d = np.clip(1.3 - np.hypot(gx / a, gy / b), 0, 1); iy, ix = (cy + gy) % N, (cx + gx) % N
        T = fill if a > 2.2 or R.random() < .45 else h; T[iy, ix] = np.maximum(T[iy, ix], d)
    col = mix(col, (.76, .70, .60), fill * .55); col = mix(col, (.40, .33, .25), h * .8)
    save('travertine', col, -h, .8)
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
travertine(); sedum()
