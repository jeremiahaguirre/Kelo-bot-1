# sheet4.py <folder with old/ and new/ (great-views.py pictures)> <drawing A-401> <out.jpg> : the first group beside the drawing, before and now, by day and at 20:00
import sys, glob
from PIL import Image, ImageDraw, ImageFont
d, a401, out = sys.argv[1:4]; W, H, T = 1000, 562, 40; f = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
A = Image.open(a401).convert('RGB'); k = A.width / 2212; crops = [A.crop([int(v * k) for v in c]) for c in ((1270, 380, 1600, 640), (960, 340, 1290, 600))]
R = [('m_bed', 'Master bedroom'), ('m_west', 'Master bedroom, towards the sea'), ('g_hall', 'Upstairs gallery'), ('g_bay', 'Gallery, the sculpture'), ('h_lobby2', 'Lift lobby'), ('k_scul', 'Scullery behind the kitchen')]
top = 560; S = Image.new('RGB', (2 * W + 30, 60 + top + len(R) * 2 * (H + T)), '#f7f3ec'); D = ImageDraw.Draw(S); D.text((12, 14), 'LA penthouse, the first rooms after the great room. Your drawing A-401:', '#222', f(26))
for i, c in enumerate(crops): c = c.resize((int(c.width * (top - 20) / c.height), top - 20)); S.paste(c, (150 + i * (W - 60), 60))
y = 60 + top
for n, name in R:
    for h, when in ((13, 'by day'), (20, 'at 20:00')):
        for i, (s, w) in enumerate((('old', 'before'), ('new', 'now'))): D.text((12 + i * (W + 10), y + 8), f'{name}, {when}: {w}', '#222', f(20)); S.paste(Image.open(sorted(glob.glob(f'{d}/{s}/{n}-{h}*.jpg'))[0]).convert('RGB').resize((W, H), Image.LANCZOS), (10 + i * (W + 10), y + T))
        y += H + T
S.save(out, quality=88); print(S.size)
