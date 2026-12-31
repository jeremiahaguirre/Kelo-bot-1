# Photo-scanned surfaces (Poly Haven, CC0) made ready for the game's rooms: python3 -I tools/blender/bake/scans.py <folder with <name>/c.jpg n.png r.jpg> [names]
# Two pictures each in assets/textures/scans: <name>_c.webp (colour, moved to the middle colour asked for, its own pattern kept) and <name>_n.webp
# (red, green: how the surface leans; blue: roughness). The grain runs up the picture. Real sizes are Poly Haven's own (api.polyhaven.com/info/<name>).
import sys, os, random
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1]; WANT = sys.argv[2:]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/textures/scans'); os.makedirs(OUT, exist_ok=True)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
hexa = lambda h: lin(np.array([(h >> s & 255) / 255 for s in (16, 8, 0)]))
def load(n):
    c, q, r = (Image.open(f'{SRC}/{n}/{f}') for f in ('c.jpg', 'n.png', 'r.jpg')); c = c.convert('RGB'); a = np.asarray(q); q = (a[..., :3].astype('f') / (65535 if a.dtype == np.uint16 else 255)); r = np.asarray(r.convert('L')).astype('f') / 255
    c = lin(np.asarray(c).astype('f') / 255); on = c.sum(2) > 1e-4; h, w = (on.mean(1) > .5).sum(), (on.mean(0) > .5).sum(); h, w = min(h, *(k.shape[0] for k in (c, q, r))), min(w, *(k.shape[1] for k in (c, q, r))); return np.dstack([k[:h, :w] for k in (c, q[..., :2] * 2 - 1, r)])   # (cloth scans stand on black: cut off)
def turn(a):   # grain across -> up: x = old y, y = -old x
    b = np.rot90(a).copy(); b[..., 3], b[..., 4] = -a_(a, 4), a_(a, 3); return b
a_ = lambda a, k: np.rot90(a[..., k])
def seamless(a, x0, x1, blend):
    """The columns x0 to x1 only, their ends run into each other over blend."""
    b = a[:, x0:x1]; t = np.linspace(0, 1, blend)[None, :, None]; t = t * t * (3 - 2 * t); m = b[:, blend:].copy(); m[:, -blend:] = b[:, -blend:] * (1 - t) + b[:, :blend] * t; return m
def size(a, w, h=None):
    h = h or w; return np.dstack([np.asarray(Image.fromarray(a[..., k].astype('f')).resize((w, h), Image.LANCZOS)) for k in range(6)])
def even(a, much=1.0):
    """Take off slow changes of brightness, which would show as a repeat."""
    h, w = a.shape[:2]; f = np.fft.rfft2(a[..., :3].mean(2)); y = np.fft.fftfreq(h)[:, None] * h; x = np.fft.rfftfreq(w)[None] * w; low = np.fft.irfft2(f * (np.hypot(x, y) < 2.6), (h, w)); a[..., :3] *= (1 - much + much * low.mean() / low)[..., None]; return a
def tone(a, to, contrast=1.0, colour=1.0):
    c = a[..., :3]; m = c.mean((0, 1)); r = c / m; g = r.mean(2, keepdims=True); r = g + (r - g) * colour; a[..., :3] = hexa(to) * np.clip(1 + (r - 1) * contrast, .02, 6); return a
def save(n, a, rough=None, lean=1.0, q=88):
    c = np.clip(np.rint(srgb(np.clip(a[..., :3], 0, 1)) * 255), 0, 255).astype('u1'); v = a[..., 5]
    if rough: v = np.clip(rough[0] + (v - v.mean()) * rough[1], .05, 1)
    b = np.dstack([np.clip(a[..., 3:5] * lean, -1, 1) * .5 + .5, v]); b = np.clip(np.rint(b * 255), 0, 255).astype('u1')
    Image.fromarray(c).save(f'{OUT}/{n}_c.webp', quality=q, method=6); Image.fromarray(b).save(f'{OUT}/{n}_n.webp', quality=q + 2, method=6); print(n, a.shape[1], 'x', a.shape[0], *(os.path.getsize(f'{OUT}/{n}_{k}.webp') // 1024 for k in 'cn'), 'KB')

def boards():
    """64 oak boards, each 0.6 x 0.1 m from its own place in the scan, 16 across and 4 up, with a fine rounded edge and a dark joint: the herringbone floor picks one for each of its blocks."""
    a = even(load('oak_veneer_01'), .6); H, W = a.shape[:2]; pm = W / 1.83; bw, bl = int(pm * .1), int(pm * .6); rn = random.Random(5); w, h = 128, 512; out = np.zeros((4 * h, 16 * w, 6), 'f')
    for i in range(64):
        x, y = rn.randrange(0, W - bw), rn.randrange(0, H - bl); b = size(a[y:y + bl, x:x + bw], w, h); c = b[..., :3]; k = max(.8, min(1.2, rn.gauss(1, .09))); m = c.mean((0, 1)); c *= (m.mean() / m * a[..., :3].mean((0, 1)) / a[..., :3].mean()) * .92 + .08; c *= k * np.array([1, rn.gauss(.985, .006), rn.gauss(1, .02)])
        mm_x = np.minimum(np.arange(w), w - 1 - np.arange(w))[None] / w * 100; mm_y = np.minimum(np.arange(h), h - 1 - np.arange(h))[:, None] / h * 600; e = np.minimum(np.broadcast_to(mm_x, (h, w)), np.broadcast_to(mm_y, (h, w)))
        c *= (1 - .72 * np.clip(1 - e / 1.0, 0, 1) ** 1.5 - .06 * np.clip(1 - e / 4, 0, 1))[..., None]; s = np.clip(1 - mm_x / 1.8, 0, 1) * .5; b[..., 3] += np.where(np.arange(w) < w / 2, -s, s); s = np.clip(1 - mm_y / 1.8, 0, 1) * .5; b[..., 4] += np.where(np.arange(h)[:, None] < h / 2, s, -s)
        out[(i // 16) * h:(i // 16 + 1) * h, (i % 16) * w:(i % 16 + 1) * w] = b
    save('oakboards', tone(out, 0xa27a4d, 1.0, .9), (.40, 1.0), .8)
def fold(n, src, wide_px, to, contrast=1, colour=1, rough=None, lean=1.0, grain=False, flat=1.0):
    a = load(src); a = turn(a) if grain else a; save(n, tone(even(size(a, wide_px), flat), to, contrast, colour), rough, lean)
def leather():
    a = load('fabric_leather_02'); w = a.shape[1]; a = seamless(a, int(w * .43), int(w * .99), int(w * .14)); h = a.shape[0]; a = size(a, 448, 1024); save('cognac', tone(even(a, .5), 0xa56f42, .9, .75), (.46, .9), 1.0)   # (without its seam: 0.21 x 0.5 m are left)
def viola():
    """Calacatta Viola: no scan has its broad vein, so the stone, its fine structure and polish are ambientCG's Marble001, the course of the vein is ours (tools/blender/penthouse/textures.py) and what fills it the violet-grey breccia of Marble012."""
    stone, fill = size(even(load('Marble001'), .8), 1024), size(load('Marble012'), 1024); v = np.asarray(Image.open(os.path.join(OUT, '../blender/viola_diff_1k.webp')).convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype('f') / 255; g = v.mean(2); m = np.clip((np.quantile(g, .8) - g) / .30, 0, 1) ** .8
    w = 2048; stone, fill = np.tile(stone, (2, 2, 1)), np.tile(fill, (2, 2, 1)); f = fill[..., :3].mean(2); f = f / f.mean(); m = np.clip(m * (.75 + 1.1 * np.clip(1.15 - f, 0, 1)), 0, 1)
    a = tone(stone, 0xece7e0, .9, .8); col = hexa(0x7d6670) * np.clip(f, .35, 1.6)[..., None]; a[..., :3] = a[..., :3] * (1 - m[..., None]) + col * m[..., None]; a[..., 3:5] *= .25; a[..., 5] = .10 + .10 * m + .5 * (a[..., 5] - a[..., 5].mean()); a[..., 5] = np.clip(a[..., 5], .06, .4); save('viola', a)
def arabescato(): a = size(even(load('Marble005'), .5), 1024); a = tone(a, 0xe6e5e1, .95, .25); a[..., 3:5] *= .3; save('arabescato', a, (.30, .6))   # (honed)
ALL = {'cognac': leather, 'oakboards': boards, 'viola': viola, 'arabescato': arabescato,
  'oak': lambda: fold('oak', 'oak_veneer_01', 1024, 0xb08a5c, 1, .9, (.48, 1)), 'walnut': lambda: fold('walnut', 'black_walnut_veneer_02', 1024, 0x7c5338, 1.15, .9, (.42, 1), .8, True),
  'linen': lambda: fold('linen', 'rough_linen', 512, 0xe2dacb, 1.5, .5, (.92, .6), 1.3), 'boucle': lambda: fold('boucle', 'curly_teddy_natural', 512, 0xe0d6c5, 1.0, .8, (.95, .4), 1.0), 'velvet': lambda: fold('velvet', 'velour_velvet', 512, 0xc8c8c8, 1.2, .1, (.78, 1)),
  'plaster': lambda: fold('plaster', 'clay_plaster', 1024, 0xeee9df, .28, .5, (.72, .7), .6), 'bookcloth': lambda: fold('bookcloth', 'book_pattern', 512, 0xc0c0c0, .8, .25, (.70, .8))}
for n in WANT or ALL: ALL[n]()
