# Face sticker sheet: an A7 card, 0.105 x 0.074 m, 0.5 mm thick (est., A7 is 105 x 74 mm) with a silver border; the
# stickers themselves (the studio's star make-up) are laid on it in the game, one per shade, so one can be taken off.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
card = mat('backing', (0.96, 0.96, 0.98), rough=0.5)
silver = mat('border', (0.75, 0.77, 0.8), metal=0.8, rough=0.3)
box((0.105, 0.074, 0.0005), loc=(0, 0, 0.00025), m=card)
for (sx, sy, cx, cy) in [(0.105, 0.003, 0, 0.0355), (0.105, 0.003, 0, -0.0355), (0.003, 0.074, 0.051, 0), (0.003, 0.074, -0.051, 0)]:
    box((sx, sy, 0.0002), loc=(cx, cy, 0.0006), m=silver)
export('star-sticker-sheet')
