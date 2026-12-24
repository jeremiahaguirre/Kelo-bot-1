# A sheet for Jeremiah: python3 sheet.py <out.jpg> <title> <dir before> <dir now> key:Name ... [-- picture:caption ...]   (pictures of scripts/look-views.cjs, <key>-front.jpg)
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, a, b, *r = sys.argv[1:]; k = r.index('--') if '--' in r else len(r); M, X = r[:k], r[k+1:]
F = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s); W, H, L = 560, 482, 38
rows = -(-len(M)//2); G = Image.new('RGB', (4*W, 42 + rows*(H+L) + (H+L if X else 0)), (24, 27, 34)); d = ImageDraw.Draw(G); d.text((16, 9), title, 'white', F(22))
def put(p, x, y, w=W): i = Image.open(p).convert('RGB'); s = max(w/i.width, H/i.height); i = i.resize((round(i.width*s), round(i.height*s)), Image.LANCZOS); G.paste(i.crop(((i.width-w)//2, (i.height-H)//2, (i.width-w)//2+w, (i.height-H)//2+H)), (x, y))
for n, q in enumerate(M):
    key, name = q.split(':'); x, y = (n % 2)*2*W, 42 + (n//2)*(H+L); d.text((x+12, y+9), name + '     before | now', 'white', F(19)); put(f'{a}/{key}-front.jpg', x, y+L); put(f'{b}/{key}-front.jpg', x+W, y+L)
for n, q in enumerate(X): p, c = q.split(':'); w = 4*W//len(X); y = 42 + rows*(H+L); d.text((n*w+12, y+9), c, 'white', F(19)); put(p, n*w, y+L, w)
G.save(out, quality=90); print(G.size)
