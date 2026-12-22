# What is burnt out in a picture (scripts/weld-look.cjs): the share of near-white pixels (every channel over 235), and how wide the largest
# all-white square is, as a share of the picture's height; also the mean brightness and how much of it is nearly black.
import sys, os
import numpy as np
from PIL import Image
d = sys.argv[1]
for f in sys.argv[2:]:
    a = np.asarray(Image.open(os.path.join(d, f)).convert('RGB')).astype(int); w = (a.min(axis=2) > 235); h = a.shape[0]
    lo, hi = 0, h; s = np.pad(w.astype(np.int64).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    while lo < hi:
        n = (lo + hi + 1) // 2; q = s[n:, n:] - s[:-n, n:] - s[n:, :-n] + s[:-n, :-n]
        if (q == n * n).any(): lo = n
        else: hi = n - 1
    m = a.mean(axis=2); print('%-44s white %6.2f %%  patch %5.1f %% of the height  mean %3d  black %4.1f %%' % (f, w.mean() * 100, lo / h * 100, m.mean(), (m < 12).mean() * 100))
