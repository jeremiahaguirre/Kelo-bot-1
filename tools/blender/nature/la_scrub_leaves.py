# The sprigs on the leaf cards of LA's dry plants (tools/blender/nature/la_scrub.py), our own drawing, CC0:
#   python3 tools/blender/nature/la_scrub_leaves.py
# 1024 x 1024, four squares: sage (top left), buckwheat (top right), live oak (bottom left), dry wild oats (bottom right, with a plain white
# patch in its upper right corner: bark, stone).
# Each sprig grows from the middle of its square's lower edge. The colour runs on under the clear part, so no dark hem shows from far.
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
N, K = 512, 3
out = Image.new('RGBA', (N * 2, N * 2), (255, 255, 255, 255))
mix = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def square(paint, ground, seed):
    im = Image.new('RGBA', (N * K, N * K), (*ground, 0)); d = ImageDraw.Draw(im); R = random.Random(seed); s = N * K / 512
    def leaf(x, y, a, l, w, c):   # a pointed leaf from x, y along a
        ca, sa = math.cos(a), math.sin(a); p = [(0, 0), (.3, .8), (.6, 1), (.85, .6), (1, 0), (.85, -.6), (.6, -1), (.3, -.8)]
        d.polygon([((x + ca * u * l - sa * v * w) * s, (y + sa * u * l + ca * v * w) * s) for u, v in p], fill=(*c, 255))
    def stem(x, y, a, l, bend, w, c, n=26):   # points along a curved stem, drawn as it goes
        pts = []
        for i in range(n + 1): pts.append((x, y, a)); x += math.cos(a) * l / n; y += math.sin(a) * l / n; a += bend / n
        for i in range(n): d.line([(pts[i][0] * s, pts[i][1] * s), (pts[i + 1][0] * s, pts[i + 1][1] * s)], fill=(*c, 255), width=max(1, round(w * s * (1 - .7 * i / n))))
        return pts
    paint(R, leaf, stem, d, s)
    im = im.resize((N, N), Image.LANCZOS); a = im.getchannel('A'); solid = Image.new('RGBA', (N, N), (*ground, 255)); solid.alpha_composite(im); solid.putalpha(a); return solid
def sage(R, leaf, stem, d, s):
    order = list(range(17)); R.shuffle(order)
    for k in order:
        t = k / 16 * 2 - 1; pts = stem(256 + t * 30, 511, -math.pi / 2 + t * .95 + R.uniform(-.08, .08), (470 - abs(t) * 90) * R.uniform(.8, 1), -t * .5 + R.uniform(-.2, .2), 5, (112, 104, 84)); shade = R.uniform(.72, 1.06)
        for i, (x, y, a) in enumerate(pts):
            if i < 5: continue
            for sd in (-1, 1):   # soft threads of leaves, thicker toward the tip
                c = mix((126, 130, 104), (186, 188, 162), min(1, i / 26 * R.uniform(.6, 1.3))); c = tuple(min(255, round(v * shade)) for v in c)
                leaf(x, y, a + sd * R.uniform(.35, .85), R.uniform(26, 44) * (1.1 - i / 60), 3.4, c)
def buck(R, leaf, stem, d, s):
    order = list(range(15)); R.shuffle(order)
    for k in order:
        t = k / 14 * 2 - 1; pts = stem(256 + t * 34, 511, -math.pi / 2 + t * .85 + R.uniform(-.1, .1), (440 - abs(t) * 80) * R.uniform(.66, 1), -t * .4, 4, (128, 100, 70)); shade = R.uniform(.76, 1.05)
        for i, (x, y, a) in enumerate(pts[:20]):
            if i < 3: continue
            for sd in (-1, 1): leaf(x, y, a + sd * R.uniform(.4, 1.0), R.uniform(20, 32), 4.2, tuple(round(v * shade) for v in R.choice([(138, 134, 92), (120, 118, 78), (152, 146, 104)])))
        x, y, _ = pts[-1]
        for _ in range(26):   # the dry flower head
            q, w, r = x + R.gauss(0, 13), y + R.gauss(0, 7), R.uniform(3, 6); d.ellipse([(q - r) * s, (w - r) * s, (q + r) * s, (w + r) * s], fill=(*R.choice([(150, 106, 78), (172, 130, 98), (128, 88, 64), (190, 156, 122)]), 255))
def oak(R, leaf, stem, d, s):
    for k in range(11):
        t = k / 10 * 2 - 1; pts = stem(256, 500, -math.pi / 2 + t * 1.15, (400 - abs(t) * 190) * R.uniform(.8, 1), -t * .5, 5, (92, 82, 66), 16)
        for i, (x, y, a) in enumerate(pts):
            if i < 3: continue
            for sd in (-1, 1): leaf(x, y, a + sd * R.uniform(.4, 1.2), R.uniform(40, 56), 11, mix((92, 104, 62), R.choice([(146, 156, 100), (130, 144, 90), (164, 168, 118)]), R.uniform(.3, 1)))
def oats(R, leaf, stem, d, s):
    for k in R.sample(range(64), 64):
        t = k / 63 * 2 - 1; h = R.uniform(.45, 1) * (1 - abs(t) * .3); c = tuple(round(v * R.uniform(.74, 1.08)) for v in R.choice([(206, 184, 130), (190, 164, 106), (216, 198, 148), (174, 160, 108)]))
        pts = stem(256 + t * 70 + R.uniform(-8, 8), 511, -math.pi / 2 + t * .62 + R.uniform(-.1, .1), 440 * h, t * R.uniform(.1, .9), 6, c, 18)
        if h > .7 and k % 3 == 0:   # an ear, nodding
            for x, y, a in pts[-6:]: leaf(x, y, a + R.uniform(-.7, .7), 24, 3.6, c)
out.paste(square(oats, (190, 168, 114), 9), (N, N)); out.paste((255, 255, 255, 255), (N * 2 - 64, N, N * 2, N + 64))
out.paste(square(sage, (140, 142, 116), 4), (0, 0)); out.paste(square(buck, (134, 124, 86), 7), (N, 0)); out.paste(square(oak, (124, 136, 84), 2), (0, N))
at = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'textures', 'blender', 'la_scrub_leaves.webp')
out.save(at, quality=88, exact=True, method=6); print('LEAVES', os.path.getsize(at))
v = Image.new('RGBA', out.size, (90, 120, 170, 255)); v.alpha_composite(out); v.convert('RGB').save(os.environ.get('SHOW', '/dev/null') if os.environ.get('SHOW') else os.devnull, 'JPEG')
