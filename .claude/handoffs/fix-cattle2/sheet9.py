# python3 sheet.py <folder>/<prefix> out.jpg name:label ...   nine pictures of game.cjs on one sheet, 2560 x 1600
import sys; from PIL import Image, ImageDraw, ImageFont
o = Image.new('RGB', (2560, 1600)); d = ImageDraw.Draw(o); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
for i, a in enumerate(sys.argv[3:]):
    n, t = a.split(':', 1); x, y = i % 3 * 854, i // 3 * 534; o.paste(Image.open(f'{sys.argv[1]}-{n}.jpg').resize((853, 533), Image.LANCZOS), (x, y)); w = d.textlength(t, f); d.rectangle((x, y, x + w + 24, y + 46), fill=(0, 0, 0)); d.text((x + 12, y + 5), t, (255, 255, 255), f)
o.save(sys.argv[2], quality=86)
