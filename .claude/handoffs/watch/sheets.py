# sheets.py <day dir> <out dir> : 36 pictures a sheet, each with its second and card; a picture that is the same as the last one kept (mean difference
# under 1.2 of 255) is left out, at most 9 in a row; done as far as the day has come. Goes on where it stopped
import sys, os, re, json
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageStat
D, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True); st = O + '/state.json'; s = json.load(open(st)) if os.path.exists(st) else {'n': 0, 'sheet': 0, 'pend': []}
L = [l.rstrip() for l in open(D + '/log.txt', errors='replace') if re.match(r'^[\d.]+s \d+:\d\d ', l)]
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 10); W, H = 196, 122
def write(p):
    im = Image.new('RGB', (8 * (W + 3), 6 * (H + 29)), 'white'); d = ImageDraw.Draw(im)
    for i, (n, t, k) in enumerate(p):
        x, y = i % 8 * (W + 3), i // 8 * (H + 29); im.paste(Image.open(f'{D}/p-{n:04d}.jpg').resize((W, H), Image.LANCZOS), (x, y))
        m = re.match(r'([\d.]+)s (\S+) (\S+) ?(.*)', t); a = f'{m[1]}s {m[2]} {m[3]}' + (f' ({k} same)' if k else ''); d.text((x + 2, y + H + 1), a, fill='black', font=F); d.text((x + 2, y + H + 13), m[4][:33], fill='#900', font=F)
    s['sheet'] += 1; im.save(f"{O}/s-{s['sheet']:03d}.jpg", quality=84); print(O, s['sheet'], p[0][1][:9], p[-1][1][:9])
last = Image.open(f"{D}/p-{s['pend'][-1][0]:04d}.jpg").convert('RGB').resize((96, 60)) if s['pend'] else None
for n in range(s['n'] + 1, len(L)):
    f = f'{D}/p-{n:04d}.jpg'
    if not os.path.exists(f): break
    a = Image.open(f).convert('RGB').resize((96, 60)); s['n'] = n
    card = lambda t: t.split(' ', 3)[-1]
    if last and s['pend'] and sum(ImageStat.Stat(ImageChops.difference(a, last)).mean) / 3 < 1.2 and s['pend'][-1][2] < 14 and card(L[n - 1]) == card(s['pend'][-1][1]): s['pend'][-1][2] += 1; continue
    s['pend'].append([n, L[n - 1], 0]); last = a
    if len(s['pend']) > 48: write(s['pend'][:48]); s['pend'] = s['pend'][48:]
if len(sys.argv) > 3 and s['pend']: write(s['pend'][:48]); s['pend'] = []
json.dump(s, open(st, 'w'))
