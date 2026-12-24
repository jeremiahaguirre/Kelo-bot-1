# python3 scripts/skin-same.py <a.png> <b.png> <out.jpg> <width of a picture> [columns]: two sheets of skin-sheets.cjs (PNG=1) of two builds, a skin a row pair:
# how far each skin's picture differs (0 to 255: mean over him, and the share of his pixels off by more than 24), and a picture: first, second, difference x 4
import sys; from PIL import Image, ImageChops; import numpy as np
a, b = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB'); W = int(sys.argv[4]); H = round(W * 1.3) + 16; C = a.size[0] // W; n = 0; assert a.size == b.size
A, B = np.asarray(a).astype(int), np.asarray(b).astype(int); D = np.abs(A - B).max(2)
for r in range(a.size[1] // H):
    for c in range(C):
        q = D[r * H:r * H + H - 16, c * W:c * W + W]; print(f'{r * C + c:3d} mean {q.mean():.2f}  over 24: {(q > 24).mean() * 100:.2f} %  most {q.max()}')
out = Image.new('RGB', (a.size[0], a.size[1] * 3)); out.paste(a, (0, 0)); out.paste(b, (0, a.size[1])); out.paste(ImageChops.difference(a, b).point(lambda v: min(255, v * 4)), (0, 2 * a.size[1])); out.save(sys.argv[3], quality=90)
