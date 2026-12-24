# pair.py <out.jpg> <width of one> a1.jpg b1.jpg a2.jpg b2.jpg ... : before left, after right, a row each
import sys
from PIL import Image
o, w, L = sys.argv[1], int(sys.argv[2]), [Image.open(f) for f in sys.argv[3:]]; h = round(w * L[0].height / L[0].width)
im = Image.new('RGB', (w * 2 + 6, (h + 6) * ((len(L) + 1) // 2)))
for i, p in enumerate(L): im.paste(p.resize((w, h), Image.LANCZOS), ((w + 6) * (i % 2), (h + 6) * (i // 2)))
im.save(o, quality=88)
