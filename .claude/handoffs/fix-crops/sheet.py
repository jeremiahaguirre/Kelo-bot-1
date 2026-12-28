# python3 sheet.py out.jpg cols cellw file.jpg=label ...   A labelled contact sheet
import sys
from PIL import Image, ImageDraw, ImageFont
o, cols, w, items = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', max(12, w // 45)); th = max(18, w // 28)
im = []
for it in items:
    f, _, l = it.partition('=')
    try: im.append((Image.open(f).convert('RGB'), l or f.split('/')[-1][:-4]))
    except Exception: pass
h = max(int(w * a.height / a.width) for a, _ in im) + th
S = Image.new('RGB', (cols * w, h * -(-len(im) // cols)), (24, 24, 24)); D = ImageDraw.Draw(S)
for i, (a, l) in enumerate(im):
    x, y = i % cols * w, i // cols * h; S.paste(a.resize((w, int(w * a.height / a.width)), Image.LANCZOS), (x, y + th)); D.text((x + 6, y + 2), l, font=F, fill='white')
S.save(o, quality=90); print(o, S.size)
