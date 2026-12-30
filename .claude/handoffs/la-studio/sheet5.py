# sheet5.py <his drawing> <out> <panorama 12:00, 19:36, 22:00> <small pictures...>: his drawing beside the game from its own viewpoint, by day, evening and night; below, single places. name=file for the small ones
import sys; from PIL import Image, ImageDraw, ImageFont
dr, out, *f = sys.argv[1:]; W, T = 1920, 26; F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18); D = Image.open(dr).convert('RGB'); w0, h0 = D.size; D = D.crop((20, h0 // 2 + 12, w0 - 20, h0 - 55)); D = D.resize((W, D.height * W // D.width))
rows = [([D], ['HIS DRAWING'])] + [([Image.open(p).convert('RGB').resize((W, W * 500 // 1440))], [t]) for p, t in zip(f[:3], ('THE GAME, from the same viewpoint, 12:00', '19:36, the light of the drawing', '22:00'))]
s = [a.split('=', 1) for a in f[3:]]
for i in range(0, len(s), 3): q = s[i:i + 3]; w = W // 3; rows.append(([Image.open(p).convert('RGB').resize((w - 4, w * 9 // 16)) for _, p in q], [n for n, _ in q]))
H = sum(r[0][0].height + T for r in rows); S = Image.new('RGB', (W, H), 'white'); X = ImageDraw.Draw(S); y = 0
for ims, ts in rows:
    for i, (im, t) in enumerate(zip(ims, ts)): S.paste(im, (i * W // 3 if len(rows) and im.width < W else 0, y)); X.text((i * W // 3 + 8, y + im.height + 2), t, fill='black', font=F)
    y += ims[0].height + T
S.save(out, quality=88); print(S.size)
