# The dirt on the machine shed's floor, 30 x 16 m, as one picture laid over the slab (js/farmsheds.js): dust and chaff along the walls and in the corners, the machines' tracks in from
# the two doors, worn yellow lines, oil under where they stand and at the repair bay, dirt in the saw cuts. Own work, CC0. blender -b --python tools/blender/farm/shed_floor.py
import bpy, numpy as np, os
W, H = 2048, 1092; r = np.random.default_rng(11); X = (np.arange(W) + .5) / W * 30 - 15; Z = (np.arange(H) + .5) / H * 16 - 8; x, z = np.meshgrid(X, Z)
def up(a, h, w):
    """a small grid drawn large, smooth"""
    gy = np.linspace(0, a.shape[0] - 1.001, h); gx = np.linspace(0, a.shape[1] - 1.001, w); i, j = gy.astype(int), gx.astype(int); fy, fx = gy - i, gx - j; fy = (fy * fy * (3 - 2 * fy))[:, None]; fx = (fx * fx * (3 - 2 * fx))[None]
    return (a[i][:, j] * (1 - fx) + a[i][:, j + 1] * fx) * (1 - fy) + (a[i + 1][:, j] * (1 - fx) + a[i + 1][:, j + 1] * fx) * fy
def noise(m, n=4):
    """0 to 1, its largest spots m metres"""
    o = 0; t = 0
    for k in range(n): g = r.random((max(3, int(16 / m * 2 ** k)), max(3, int(30 / m * 2 ** k)))); o = o + up(g, H, W) * .55 ** k; t += .55 ** k
    return np.clip((o / t - .5) * 1.9 + .5, 0, 1)
C = np.zeros((H, W, 3)); A = np.zeros((H, W))
def lay(rgb, a):
    global C, A
    a = np.clip(a, 0, 1); c = np.array([(rgb >> 16) / 255, (rgb >> 8 & 255) / 255, (rgb & 255) / 255]); n = a + A * (1 - a); C = np.where(n[..., None] > 1e-6, (c * a[..., None] + C * (A * (1 - a))[..., None]) / np.maximum(n, 1e-6)[..., None], C); A = n
n1, n2, n3, fine = noise(3.2), noise(1.1), noise(.45), noise(.12, 3); wall = np.minimum(15 - np.abs(x), 8 - np.abs(z)); bay = np.minimum(np.abs(x + 7.5), np.abs(x - 7.5))
lay(0x5f4e38, .07 + .13 * n1 * n2 + .05 * fine)                                                       # what a floor is after ten years
for q in (0.95, -.95):                                                                                   # the lanes: a darker, trodden and driven way in
    for d, end in ((-7.5, -4.9), (7.5, -3.9)):
        for k, (o, s) in enumerate(((0, .22), (.13, .0), (-.17, -.1))):
            line = d + q + o + .10 * np.sin(z * .33 + k * 2 + q) + s * (z / 8) ** 2; on = np.clip((z - end - k * .7) / 2.2, 0, 1); e = np.clip((.23 - np.abs(x - line)) / .05, 0, 1); lug = np.clip(np.sin((z + np.abs(x - line) * .8 * (1 if k else -1)) * 2 * np.pi / .2) * 3, 0, 1)
            lay(0x40342a, e * on * (.06 + .10 * n2) * (.55 + .45 * (z + 8) / 16)); lay(0x4a3b2a, e * on * lug * np.clip(n3 * 2.2 - .9 + .25 * (z / 8), 0, 1) * (.20 if k == 0 else .10))
lay(0x4b3d2c, np.clip(1 - (8 - z) / 2.6, 0, 1) * np.clip((3.2 - bay) / .5, 0, 1) * (.10 + .32 * n2 * n3))         # mud that falls off at the doors
for i in range(5): lay(0x352d24, np.clip(1 - np.abs(x + 9.88 - i * 4.94) / .035, 0, 1) * (.35 + .4 * n3))    # the saw cuts, full of it
for i in range(3): lay(0x352d24, np.clip(1 - np.abs(z + 3.98 - i * 3.98) / .035, 0, 1) * (.35 + .4 * n3))
for l in (-10.75, -4.25, 4.25, 10.75): lay(0xf2cf55, ((np.abs(x - l) < .045) & (z < 7.6) & (z > -5.6)) * np.clip((n3 * .6 + fine * .6 - .33) * 4, 0, .8))   # the lines, worn through in places
def spot(cx, cz, rad, a, seed):
    d = np.hypot(x - cx, z - cz) / rad; t = np.arctan2(z - cz, x - cx); e = d * (1 + .16 * np.sin(t * 3 + seed) + .10 * np.sin(t * 5 + seed * 2) + .5 * (n3 - .5)); lay(0x1b1712, np.clip((1 - e) * 3, 0, 1) * a); lay(0x2b241c, np.clip((1.7 - e) * 1.1, 0, 1) * a * .33)
for k, q in enumerate(((-7.4, -1.6, .30, .6), (-7.1, 1.2, .16, .5), (-8.0, 2.9, .11, .5), (7.6, 1.4, .26, .6), (7.2, -1.3, .18, .5), (-10.1, -6.5, .26, .6), (-11.3, -6.4, .13, .6), (9.2, -5.6, .15, .5), (6.1, -5.9, .11, .5), (-3.05, -1.55, .2, .65), (-2.5, .4, .12, .5), (-1.5, 1.6, .1, .5), (11.6, -6.3, .16, .4))): spot(*q, k)
for k in range(70): a, b, c = ((-7.4, 0), (7.4, 0), (-2.2, -.4), (7.5, -5.9), (-10.6, -6.2))[k % 5] + (1.0,); spot(a + r.normal() * 1.1, b + r.normal() * (1.6 if k % 5 < 2 else .7), r.uniform(.012, .04), .6, k)
corner = np.exp(-wall / .34); lay(0x6e5839, corner * (.30 + .45 * n2) * (bay > 3.1)); lay(0x6e5839, corner * (.30 + .45 * n2) * ((bay <= 3.1) & (z < 0)))                    # dust along the walls
dust = np.exp(-wall / .55) * (.35 + .65 * n2)
lay(0xa88d5a, dust * .22 * fine)
def save(name, px, q):
    i = bpy.data.images.new(name, px.shape[1], px.shape[0], alpha=True); i.pixels.foreach_set(px[::-1].astype(np.float32).ravel()); i.file_format = 'WEBP'
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/textures/farm/', name + '.webp'); os.makedirs(os.path.dirname(out), exist_ok=True); i.filepath_raw = out; i.save(quality=q); print(name, os.path.getsize(out) // 1024, 'KB')
save('shed_floor_2k', np.dstack([C, A]), 60); print('mean alpha', round(float(A.mean()), 3))
# The chaff and straw: one tile of 2 m, blades 3 to 7 mm wide, laid over the slab again and again by js/farmsheds.js farmShedDirt. Red: how light a blade is; green: its number, 0 to 1, and only
# those below the place's own share are drawn (thick by the walls and the mills, next to none where the machines drive); alpha: the blade
N, K = 1024, 9000; T = np.zeros((N, N, 4)); T[..., 0] = .8; T[..., 1] = .5
for k in range(K):
    cx, cy, a = r.random() * N, r.random() * N, r.random() * np.pi; l = min(60, 8 + r.exponential(15)); w = r.uniform(1.6, 3.4); m = int(l / 2 + 4); u, v = np.meshgrid(np.arange(-m, m + 1), np.arange(-m, m + 1)); bend = r.normal() * .006
    t = u * np.cos(a) + v * np.sin(a); e = -u * np.sin(a) + v * np.cos(a) + bend * t * t; c = np.clip(w / 2 + .5 - np.abs(e), 0, 1) * np.clip(l / 2 + .5 - np.abs(t), 0, 1); ii, jj = (v + int(cy)) % N, (u + int(cx)) % N; on = c > .02
    q = T[ii, jj]; c = c[..., None]; new = np.array([r.uniform(.62, 1), (K - k) / K]); q[..., :2] = np.where(on[..., None], np.where(c > .3, new, q[..., :2] * (1 - c) + new * c), q[..., :2]); q[..., 3] = np.maximum(q[..., 3], c[..., 0]); T[ii, jj] = q   # (laid from the last to the first: the first ones, drawn everywhere, lie on top)
save('straw_tile', T, 35)
