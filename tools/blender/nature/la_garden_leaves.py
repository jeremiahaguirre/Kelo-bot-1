# The sprigs of the boulevard's planters (tools/blender/nature/la_garden.py), our own drawing, CC0:
#   python3 tools/blender/nature/la_garden_leaves.py
# 1024 x 1024, four squares: lavender (top left), dusty miller (top right), dwarf pittosporum (bottom left), an agave's leaf (bottom right:
# across it from left to right, its foot below; no clear part). A sprig grows from the middle of its square's lower edge.
import math, os, random
from PIL import Image, ImageDraw
N, K = 512, 3
mix = lambda a, b, t: tuple(round(x + (y - x) * max(0, min(1, t))) for x, y in zip(a, b))
def square(paint, ground, seed):
    im = Image.new('RGBA', (N * K, N * K), (*ground, 0)); d = ImageDraw.Draw(im); R = random.Random(seed); s = N * K / 512
    def poly(x, y, a, pts, c):
        ca, sa = math.cos(a), math.sin(a); d.polygon([((x + ca * u - sa * v) * s, (y + sa * u + ca * v) * s) for u, v in pts], fill=(*c, 255))
    def stem(x, y, a, l, bend, w, c, n=26):
        pts = []
        for i in range(n + 1): pts.append((x, y, a)); x += math.cos(a) * l / n; y += math.sin(a) * l / n; a += bend / n
        for i in range(n): d.line([(pts[i][0] * s, pts[i][1] * s), (pts[i + 1][0] * s, pts[i + 1][1] * s)], fill=(*c, 255), width=max(1, round(w * s * (1 - .6 * i / n))))
        return pts
    paint(R, poly, stem, d, s); im = im.resize((N, N), Image.LANCZOS); a = im.getchannel('A'); solid = Image.new('RGBA', (N, N), (*ground, 255)); solid.alpha_composite(im); solid.putalpha(a); return solid
def blade(l, w): return [(0, 0), (l * .3, w * .8), (l * .6, w), (l * .85, w * .6), (l, 0), (l * .85, -w * .6), (l * .6, -w), (l * .3, -w * .8)]
def lavender(R, poly, stem, d, s):
    order = list(range(26)); R.shuffle(order)
    for k in order:   # the grey-green cushion of narrow leaves
        t = k / 25 * 2 - 1; pts = stem(256 + t * 44, 511, -math.pi / 2 + t * 1.05 + R.uniform(-.08, .08), (250 - abs(t) * 40) * R.uniform(.75, 1), -t * .35, 4, (120, 122, 96), 16); sh = R.uniform(.82, 1.08)
        for i, (x, y, a) in enumerate(pts):
            for sd in (-1, 1): c = mix((112, 126, 100), (170, 182, 152), i / 16 * R.uniform(.6, 1.3)); poly(x, y, a + sd * R.uniform(.25, .7), blade(R.uniform(30, 48), 3.0), tuple(min(255, round(v * sh)) for v in c))
    order = list(range(21)); R.shuffle(order)
    for k in order:   # its flower spikes on bare stalks
        t = k / 20 * 2 - 1; pts = stem(256 + t * 40, 505, -math.pi / 2 + t * .62 + R.uniform(-.05, .05), (490 - abs(t) * 95) * R.uniform(.80, 1), -t * .12 + R.uniform(-.08, .08), 3, (140, 150, 116), 40); sh = R.uniform(.82, 1.14)
        for i in range(29, 41):
            x, y, a = pts[i]; w = 6.5 * math.sin((i - 28) / 13 * math.pi) + 2.5
            if i in (31, 34): continue   # (whorls, with gaps between the lowest)
            for sd in (-1, 0, 1): c = mix(R.choice([(108, 88, 158), (126, 102, 178), (96, 78, 148)]), (170, 150, 212), R.random() * .5); poly(x + math.sin(a) * sd * w * .5, y - math.cos(a) * sd * w * .5, a + sd * .5, blade(13, w * .55), tuple(min(255, round(v * sh)) for v in c))
def miller(R, poly, stem, d, s):
    for ring, (n, l, y0) in enumerate(((13, 380, 505), (9, 330, 495), (5, 250, 470))):
        for k in R.sample(range(n), n):
            t = (k / (n - 1) * 2 - 1); L = (l - abs(t) * 90) * R.uniform(.86, 1); sh = .74 + ring * .10 + R.uniform(-.05, .05); base = tuple(round(v * sh) for v in (206, 214, 208)); hi = tuple(min(255, round(v * sh * 1.12)) for v in (214, 221, 216))
            pts = stem(256 + t * 26, y0, -math.pi / 2 + t * 1.25, L, -t * .5 + R.uniform(-.15, .15), 9, base, 18)
            for i in range(5, 19):   # deep round lobes, longest two thirds up
                x, y, a = pts[i]; q = (.35 + .65 * math.sin((i - 4) / 15 * math.pi)) * L * .20
                if i % 2: 
                    for sd in (-1, 1):
                        poly(x, y, a + sd * .85, [(0, -7), (q * .55, -11), (q, -9), (q * 1.12, 0), (q, 9), (q * .55, 11), (0, 7)], base); poly(x, y, a + sd * .85, [(q * .1, -2), (q * .95, -5), (q * .95, 0), (q * .1, 1)], hi)
            x, y, a = pts[-1]; poly(x, y, a, [(-8, -9), (10, -12), (22, 0), (10, 12), (-8, 9)], hi)
def pittosporum(R, poly, stem, d, s):
    for k in R.sample(range(17), 17):
        t = k / 16 * 2 - 1; pts = stem(256 + t * 30, 508, -math.pi / 2 + t * 1.12, (420 - abs(t) * 120) * R.uniform(.74, 1), -t * .45, 5, (96, 86, 62), 18)
        for i, (x, y, a) in enumerate(pts):
            if i < 3: continue
            for sd in (-1, 1): sh = R.uniform(.84, 1.1); c = mix((62, 92, 42), R.choice([(126, 160, 74), (108, 146, 64), (146, 174, 92)]), (i / 18) ** 1.3 * R.uniform(.5, 1.3)); poly(x, y, a + sd * R.uniform(.45, 1.25), blade(R.uniform(27, 38), 8.5), tuple(min(255, round(v * sh)) for v in c))
def agave():
    im = Image.new('RGBA', (N, N)); p = im.load(); R = random.Random(5); grain = [R.uniform(-5, 5) for _ in range(N)]
    for y in range(N):
        v = 1 - y / N
        for x in range(N):
            u = abs(x / N - .5) * 2; c = mix((150, 170, 142), (118, 146, 134), v * 2.2); c = mix(c, (92, 124, 116), (1 - u) * .45); c = tuple(q + grain[x] + 5 * math.sin(v * 9 + u * 3) for q in c)
            if u > .93: c = mix(c, (206, 200, 140), (u - .93) / .05)          # the pale yellow edge
            if v > .955: c = mix(c, (74, 52, 40), (v - .955) / .02)           # the dark spine
            p[x, y] = (*(max(0, min(255, round(q))) for q in c), 255)
    return im
out = Image.new('RGBA', (N * 2, N * 2)); out.paste(square(lavender, (138, 142, 128), 3), (0, 0)); out.paste(square(miller, (184, 192, 186), 6), (N, 0)); out.paste(square(pittosporum, (100, 132, 62), 2), (0, N)); out.paste(agave(), (N, N))
at = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'textures', 'blender', 'la_garden_leaves.webp')
out.save(at, quality=84, exact=True, method=6); print('LEAVES', os.path.getsize(at))
if os.environ.get('SHOW'): v = Image.new('RGBA', out.size, (90, 110, 140, 255)); v.alpha_composite(out); v.convert('RGB').save(os.environ['SHOW'], 'JPEG')
