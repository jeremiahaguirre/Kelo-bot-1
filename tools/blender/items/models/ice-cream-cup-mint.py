# Mint chip ice cream in a paper cup: Choice 8 oz food cup, 3 7/8 in across the top, 3 1/8 in the foot, 2 1/4 in high (webstaurantstore.com), two 62 mm scoops and a 95 mm wooden spoon (est.).
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
ice = mat('mint', (0.66, 0.92, 0.8), rough=0.55); bit = mat('chip', (0.16, 0.08, 0.04), rough=0.6)
paper = mat('cup-paper', (0.97, 0.95, 0.9), rough=0.75); band = mat('cup-stripe', (0.92, 0.36, 0.5), rough=0.75); wood = mat('spoon-wood', (0.8, 0.62, 0.4), rough=0.8)
T, B, H, W = 0.0984 / 2, 0.0794 / 2, 0.05715, 0.0006
wall = lambda z: B + (T - 0.0015 - B) * z / H
lathe([(0.0, 0.004), (B - 0.002, 0.004), (B - 0.002, 0.0), (B, 0.0), (wall(H - 0.002), H - 0.002), (T, H - 0.0015), (T, H), (T - 0.0025, H), (wall(H - 0.003) - W, H - 0.003), (wall(0.006) - W, 0.006), (0.0, 0.006)], m=paper, steps=40)
for z in (0.014, 0.041):    # two printed stripes
    lathe([(wall(z) + 0.0002, z), (wall(z + 0.007) + 0.0002, z + 0.007)], m=band, steps=40)
random.seed(8)
lathe([(0.0, H - 0.012), (wall(H - 0.012) - 0.0008, H - 0.012), (wall(H - 0.016) - 0.0008, H - 0.016)], m=ice, steps=32)    # melted down into the cup
for x, y, z in ((-0.0165, 0.004, H + 0.001), (0.0165, -0.004, H + 0.006)):
    r = 0.029; o = sphere(r, loc=(0, 0, 0), m=ice, seg=22, rings=14)
    for v in o.data.vertices: v.co *= 1 + random.uniform(-0.03, 0.03)
    o.location = (x, y, z)
    for i in range(14):
        a, b = random.random() * 6.28, random.uniform(0.1, 1.3); c = r * 0.995
        box((0.005, 0.0035, 0.002), loc=(x + c * math.sin(b) * math.cos(a), y + c * math.sin(b) * math.sin(a), z + c * math.cos(b)), m=bit, rot=(random.random() * 3, b, a))
strut((0.006, 0.024, H - 0.012), (0.024, 0.052, H + 0.045), 0.0028, wood, verts=8)    # the spoon stuck in it
export('ice-cream-cup-mint')
