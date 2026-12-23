# Before beside after, one flaw a row, readable on a phone: two folders of scripts/skin-sheets.cjs pictures (PNG=1), one picture a skin.
#   python3 scripts/skin-flaws.py <before dir> <after dir> <out.jpg> <size> <cols> <ids> "<title>|<camera>|<id>" ...
import sys
from PIL import Image, ImageDraw, ImageFont
b, a, out, size, cols, ids, *rows = sys.argv[1:]; W, H, cols, ids = int(size), round(int(size) * 1.3), int(cols), ids.split(',')
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24)
per = 2; n = -(-len(rows) // per); top = 40; o = Image.new('RGB', ((W * 2 + 30) * per, (H + top + 16) * n), 'white'); d = ImageDraw.Draw(o)
for i, r in enumerate(rows):
    t, cam, id = r.split('|'); k = ids.index(id); x0, y0 = (i % per) * (W * 2 + 30), (i // per) * (H + top + 16); d.text((x0 + 6, y0 + 6), t + ': before, after', 'black', font)
    for j, f in enumerate((b, a)): x, y = (k % cols) * W, (k // cols) * (H + 16); o.paste(Image.open(f'{f}/day-{cam}.png').convert('RGB').crop((x, y, x + W, y + H)), (x0 + j * (W + 6), y0 + top))
o.save(out, quality=86)
