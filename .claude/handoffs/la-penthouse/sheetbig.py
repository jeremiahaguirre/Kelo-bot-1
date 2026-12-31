# sheetbig.py <out.jpg> <title> <picture.jpg> <label> [<picture.jpg> <label> ...] : large pictures (1280 wide) one under the other, the label under each
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, *a = sys.argv[1:]; W, H, T = 1280, 720, 56; f = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n); P = list(zip(a[::2], a[1::2]))
S = Image.new('RGB', (W + 40, 70 + len(P) * (H + T)), '#f7f3ec'); D = ImageDraw.Draw(S); D.text((20, 18), title, '#222', f(28))
for i, (p, t) in enumerate(P): y = 70 + i * (H + T); S.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (20, y)); D.text((22, y + H + 10), t, '#222', f(24))
S.save(out, quality=90); print(S.size)
