# sheet4.py <dir of the pictures> <his drawing> <out>: the drawing over the game's pictures, rows = views, columns = hours (p-0004.. noon, p-0011.. evening, p-0018.. night)
import sys; from PIL import Image, ImageDraw, ImageFont
d, dr, out = sys.argv[1:4]; w, h = 640, 361; F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17); D = Image.open(dr).convert('RGB'); W0, H0 = D.size; D = D.crop((0, H0 // 2, W0, H0)); D = D.resize((3 * w, D.height * 3 * w // W0))
names = ['The lot, over the gate', 'The gate from the boulevard', 'Casting offices', 'Stages 2 and 1 (they look north)']; T = 24; S = Image.new('RGB', (3 * w, D.height + T + 4 * (h + T)), 'white'); S.paste(D, (0, 0)); X = ImageDraw.Draw(S); X.text((8, D.height + 2), 'HIS DRAWING. Below: the game, High', fill='black', font=F)
for r in range(4):
    for c, (p, t) in enumerate(((4, '12:00'), (11, '19:18, the light of the drawing'), (18, '22:00'))): y = D.height + T + r * (h + T); S.paste(Image.open(f'{d}/p-{p + r:04d}.jpg').convert('RGB').resize((w - 4, h)), (c * w + 2, y)); X.text((c * w + 8, y + h + 1), f'{names[r]}, {t}', fill='black', font=F)
S.save(out, quality=88); print(S.size)
