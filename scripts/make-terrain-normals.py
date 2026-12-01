# Makes assets/textures/terrain/rock_n.webp and ground_n.webp (original, no outside assets): python3 scripts/make-terrain-normals.py assets/textures/terrain
# Original tileable normal maps for the terrain (made here, no outside assets). FFT noise wraps by construction.
import numpy as np, sys
from PIL import Image
N = 512
rng = np.random.default_rng(2026)
fx = np.fft.fftfreq(N)[None, :]; fy = np.fft.fftfreq(N)[:, None]
f = np.sqrt(fx**2 + fy**2); f[0, 0] = 1
def noise(power, lo=0, hi=1, aniso=(1, 1)):
    ff = np.sqrt((fx * aniso[0])**2 + (fy * aniso[1])**2); ff[0, 0] = 1
    spec = (rng.normal(size=(N, N)) + 1j * rng.normal(size=(N, N))) / ff**power
    spec[(f < lo) | (f > hi)] = 0
    h = np.real(np.fft.ifft2(spec)); h -= h.min(); return h / h.max()
def normal_map(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * strength
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))
# rock: big cracked blocks (ridged noise), layered strata, fine grit
big = noise(1.8, hi=0.08); ridge = 1 - np.abs(noise(1.6, hi=0.2) * 2 - 1)
strata = noise(1.4, hi=0.25, aniso=(0.15, 1.0)); grit = noise(0.9, lo=0.1)
rock = big * 1.0 + ridge**3 * 0.6 + strata * 0.45 + grit * 0.05
normal_map(rock, 38).save(sys.argv[1] + '/rock_n.webp', quality=90)
# ground: pebbles and clods (for dirt, sand, grass soil)
peb = noise(1.2, lo=0.02, hi=0.35); grit2 = noise(0.8, lo=0.15)
ground = peb ** 2 * 0.8 + grit2 * 0.2
normal_map(ground, 30).save(sys.argv[1] + '/ground_n.webp', quality=90)
print('ok')
