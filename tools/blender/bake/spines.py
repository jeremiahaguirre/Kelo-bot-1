# 84 book spines on one picture, out of the scanned book cloth and leather (Poly Haven, CC0): python3 -I tools/blender/bake/spines.py <scans' folder>
# 42 across (48 px) and 2 up (480 px); the 64 px at the foot are the edges of the pages. Titles are plain words, no real books. books_c / books_n as in scans.py.
import sys, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/textures/scans'); rn = random.Random(21); W, H = 2048, 1024; C, R = 48, 480
def grey(n, box, w):
    a = Image.open(f'{SRC}/{n}/c.jpg').convert('L').crop(box); a = a.resize((w, int(w * a.height / a.width)), Image.LANCZOS); f = np.asarray(a).astype('f'); return f / np.asarray(a.filter(ImageFilter.GaussianBlur(40))).astype('f')
cloth, hide = grey('book_pattern', (100, 100, 1900, 1900), 1400), grey('fabric_leather_02', (900, 0, 2000, 2000), 900)
F = {k: next(p for p in ps if os.path.exists(p)) for k, ps in {'s': ('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'), 'n': ('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')}.items()}
T = 'BRIDGES|ATLAS OF THE COAST|STARS AND TIDES|THE GARDEN|MODERN HOUSES|TIMBER|LIGHT|STONE AND WATER|A HISTORY OF FLIGHT|DESERT PLANTS|HARBOURS|THE WORKSHOP|MACHINES|CLOCKS|PAINTING|THE LONG ROAD|MAPS|CANYONS|ORCHARDS|WINE|ARCHITECTURE|CERAMICS|THE SEA|TRAINS|PALMS|JOURNEYS|WINTER|COLOUR|FORM|PIANO WORKS|FILM|CHAIRS|ESSAYS|LETTERS|NIGHT SKY|RIVERS|GLASS|IRON|WEATHER|BIRDS'.split('|')
hide_c = [(150, 82, 46), (126, 52, 36), (172, 112, 60), (92, 96, 62), (158, 96, 52), (178, 128, 72), (116, 74, 50)]; cloth_c = [(112, 116, 84), (160, 66, 50), (84, 98, 118), (188, 156, 112), (206, 186, 148), (150, 106, 66), (186, 120, 58), (170, 82, 50), (98, 70, 52), (198, 158, 92)]; paper_c = [(226, 212, 184), (214, 196, 164), (232, 220, 196), (206, 126, 70), (118, 82, 58), (184, 92, 58), (208, 178, 118), (150, 146, 108), (178, 70, 48), (222, 204, 170)]   # (as on sheet A-401: brown, red, ochre, a little green and blue)
c = np.zeros((H, W, 3), 'f'); n = np.zeros((H, W, 3), 'f'); n[..., :2] = .5; n[..., 2] = .7
for i in range(84):
    x, y = (i % 42) * C, (i // 42) * R; kind = 'hide' if i % 5 in (0, 3) else 'cloth' if i % 5 in (1, 4) else 'paper'; col = rn.choice({'hide': hide_c, 'cloth': cloth_c, 'paper': paper_c}[kind]); im = Image.new('RGB', (C, R), col); d = ImageDraw.Draw(im); gold = Image.new('L', (C, R), 0); g = ImageDraw.Draw(gold); ink = (222, 184, 110) if kind != 'paper' and sum(col) < 400 else ((40, 34, 30) if sum(col) > 380 else (232, 226, 212)); bands = []; t = rn.choice(T)
    if kind == 'hide':
        k = rn.choice((4, 5)); bands = [int(R * (q + .62) / (k + .55)) for q in range(k)]
        for b in bands: g.line((0, b - 8, C, b - 8), 255); g.line((0, b + 8, C, b + 8), 255)
        q = rn.randrange(1, len(bands)); lab = (bands[q - 1] + 11, bands[q] - 11); d.rectangle((0, lab[0], C, lab[1]), fill=rn.choice([(74, 22, 20), (28, 30, 34), (40, 52, 36)])); ws = t.split(); f = ImageFont.truetype(F['s'], 9); yy = (lab[0] + lab[1]) / 2 - len(ws) * 5.5
        for w in ws: l = g.textlength(w, font=f); f2 = f if l < C - 6 else ImageFont.truetype(F['s'], max(5, int(9 * (C - 6) / l))); l = g.textlength(w, font=f2); g.text(((C - l) / 2, yy), w, fill=255, font=f2); yy += 11
        g.line((0, 6, C, 6), 255); g.line((0, R - 7, C, R - 7), 255)
    else:
        f = ImageFont.truetype(F[rn.choice('sn')], rn.choice((17, 20, 24))); s = Image.new('L', (R, C), 0); q = ImageDraw.Draw(s); l = q.textlength(t, font=f)
        if l > R - 110: f = ImageFont.truetype(F['n'], int(17 * (R - 110) / l * f.size / 17)); l = q.textlength(t, font=f)
        x0 = rn.choice((40, (R - l) / 2)); q.text((x0, C / 2 - f.size * .62), t, fill=255, font=f); q.rectangle((R - 44, C / 2 - 5, R - 34, C / 2 + 5), fill=200)
        if rn.random() < .45: yb = rn.randrange(50, 120); d.rectangle((0, R - yb, C, R), fill=tuple(int(v * .6) for v in col))
        if kind == 'cloth' and rn.random() < .6: q.line((16, 0, 16, C), 255); q.line((20, 0, 20, C), 255); q.line((R - 18, 0, R - 18, C), 255)
        gold = s.rotate(-90, expand=True)
    a = np.asarray(im).astype('f'); G = np.asarray(gold).astype('f')[..., None] / 255 * (.9 if kind == 'paper' else .8); tex = {'hide': hide, 'cloth': cloth}.get(kind); u, v = rn.randrange(0, 400), rn.randrange(0, 600)
    m = np.ones((R, C), 'f') if tex is None else tex[v:v + R, u:u + C]; h = m.copy() * (1.2 if kind != 'paper' else 0)
    if rn.random() < .5: G = G * (.55 + .45 * np.clip(rn.uniform(.6, 1.3) * m, 0, 1))[..., None]   # (gold rubbed off in places)
    wear = np.ones((R, C), 'f'); e = np.minimum(np.arange(R), R - 1 - np.arange(R))[:, None]; wear += .25 * np.exp(-e / 5) * (kind != 'paper')
    for b in bands: yy = np.arange(R)[:, None] - b; h += 2.2 * np.exp(-(yy / 3.6) ** 2); wear += .22 * np.exp(-(yy / 2.4) ** 2)
    a = a * (m ** .42 * wear)[..., None]; a = a * (1 - G) + np.array(ink, 'f') * G; edge = np.minimum(np.arange(C), C - 1 - np.arange(C)) / 3; a *= np.clip(.55 + .45 * edge, 0, 1)[None, :, None]
    c[y:y + R, x:x + C] = a; gy, gx = np.gradient(h); n[y:y + R, x:x + C, 0] = .5 - gx * .35; n[y:y + R, x:x + C, 1] = .5 + gy * .35; n[y:y + R, x:x + C, 2] = {'hide': .48, 'cloth': .78, 'paper': .55}[kind] - .2 * G[..., 0] * (kind != 'paper')
r = np.random.default_rng(4); lines = np.repeat(r.normal(1, .07, (1, W)), 64, 0) * r.normal(1, .02, (64, W)); c[960:] = np.array([222, 208, 180]) * lines[..., None]; n[960:, :, 0] = .5 + np.gradient(lines, axis=1) * .8; n[960:, :, 2] = .92
Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(OUT + '/books_c.webp', quality=88, method=6); Image.fromarray(np.clip(n * 255, 0, 255).astype('u1')).save(OUT + '/books_n.webp', quality=88, method=6); print([os.path.getsize(f'{OUT}/books_{k}.webp') // 1024 for k in 'cn'], 'KB')
