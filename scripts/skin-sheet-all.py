# python3 scripts/skin-sheet-all.py <dir of skin-sheets.cjs, FLOOR=1 SIZE=400 COLS=6 VIEWS=front,angle LIGHTS=day> <out.jpg>: all 30 on one sheet, front and three quarters, the name under each (needs Pillow)
import re, sys
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1:3]
N = [m[1].replace("\\'", "'") for m in re.finditer(r"^\s+id: '[a-z_0-9]+', name: '((?:\\'|[^'])*)'", open('js/skins.js').read(), re.M)]
A = [Image.open(f'{d}/day-{v}.jpg') for v in ('front', 'angle')]; COLS = 6; W = A[0].width // COLS; H = A[0].height // -(-len(N) // COLS); L = 16   # (a line with its id under each picture)
C, B, K = 372, 44, 5; x0 = (W - C) // 2; ch = H - L; S = Image.new('RGB', ((2 * C + 12) * K, (ch + B) * -(-len(N) // K)), 'white'); g = ImageDraw.Draw(S)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 28)
for i, n in enumerate(N):
    X, Y = (i % K) * (2 * C + 12), (i // K) * (ch + B)
    for k, m in enumerate(A): S.paste(m.crop((i % COLS * W + x0, i // COLS * H, i % COLS * W + x0 + C, i // COLS * H + ch)), (X + 6 + k * C, Y))
    g.text((X + 6 + C - g.textlength(n, font=f) / 2, Y + ch + 4), n, fill='#111', font=f)
S.save(out, quality=88); print(len(N), S.size)
