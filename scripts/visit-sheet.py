# Contact sheets of scripts/visit-views.cjs: python3 scripts/visit-sheet.py <outDir> <desk|phone|side> [columns] [rows]
import sys, json, glob, os
from PIL import Image, ImageDraw
D, L = sys.argv[1], sys.argv[2]
W = {'desk': 400, 'phone': 200, 'side': 400}[L]
C = int(sys.argv[3]) if len(sys.argv) > 3 else {'desk': 4, 'phone': 8, 'side': 4}[L]
R = int(sys.argv[4]) if len(sys.argv) > 4 else {'desk': 6, 'phone': 3, 'side': 8}[L]
rows = [r for f in sorted(glob.glob(f'{D}/{L}-[0-9].json')) for r in json.load(open(f)) if not r.get('err')]
for n in range(0, len(rows), C * R):
    part = rows[n:n + C * R]
    ims = [Image.open(f"{D}/{L}-{r['k']}.jpg") for r in part]
    h = round(W * ims[0].height / ims[0].width)
    sheet = Image.new('RGB', (C * W, ((len(part) + C - 1) // C) * (h + 14)), (15, 23, 42)); d = ImageDraw.Draw(sheet)
    for i, (r, im) in enumerate(zip(part, ims)):
        x, y = i % C * W, i // C * (h + 14)
        sheet.paste(im.resize((W - 4, h)), (x, y + 14))
        bad = r['free'] < 90 or not r['inView']
        d.text((x + 3, y + 1), f"{r['k']} {r['free']:.0f}%{'' if r['inView'] else ' CUT'}", fill=(255, 90, 90) if bad else (200, 210, 225))
    out = f'{D}/sheet-{L}-{n // (C * R) + 1}.jpg'
    sheet.save(out, quality=72); print(out, sheet.size)
