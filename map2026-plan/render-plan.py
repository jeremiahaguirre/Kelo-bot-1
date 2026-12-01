# Map 2026 plan render following the owner's master layout (north up). argv: out.png rail(0/1)
from PIL import Image, ImageDraw, ImageFont
import sys
out, RAIL = sys.argv[1], sys.argv[2] == '1'
EARLY = len(sys.argv) > 3 and sys.argv[3] == 'early'
W, H = 1600, 1400
X0, X1, Z0, Z1 = -340, 360, -560, 180
sx = lambda x: (x - X0) / (X1 - X0) * W
sz = lambda z: (z - Z0) / (Z1 - Z0) * H
im = Image.new('RGB', (W, H), (226, 232, 210)); d = ImageDraw.Draw(im)
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
def rect(x0, z0, x1, z1, fill, outline=(60, 60, 60), label=None, w=2, f=None):
    d.rectangle([sx(x0), sz(z0), sx(x1), sz(z1)], fill=fill, outline=outline, width=w)
    if label: d.multiline_text((sx(x0) + 4, sz(z0) + 3), label, fill=(20, 20, 20), font=f or FB)
def poly(pts, fill, outline=None, w=2): d.polygon([(sx(x), sz(z)) for x, z in pts], fill=fill, outline=outline, width=w)
def line(pts, col, w): d.line([(sx(x), sz(z)) for x, z in pts], fill=col, width=w, joint='curve')
def circ(x, z, r, fill, outline): d.ellipse([sx(x - r), sz(z - r), sx(x + r), sz(z + r)], fill=fill, outline=outline, width=3)
def text(x, z, s, f=None, col=(20, 20, 20)): d.multiline_text((sx(x), sz(z)), s, fill=col, font=f or F)
# terrain
poly([(-340, -560), (360, -560), (360, -470), (200, -470), (40, -505), (-120, -470), (-340, -470)], (150, 140, 128))
poly([(-340, -470), (-120, -470), (-260, -330), (-300, -150), (-340, -120)], (168, 158, 140))
text(-60, -545, 'MOUNTAIN RANGE (foothills, map edge)', FB, (60, 50, 40)); text(-335, -300, 'West range\nfoothills 1:8\nor gentler', F, (60, 50, 40))
for (x0, z0, x1, z1) in [(-205, -403, -77, -285), (210, -439, 360, -276), (-332, -113, -222, 56)]: rect(x0, z0, x1, z1, (110, 155, 100), None)
text(-200, -400, 'FOREST'); text(215, -435, 'FOREST'); text(-328, -110, 'FOREST')
poly([(-340, 60), (-200, 45), (0, 38), (200, 42), (360, 58), (360, 180), (-340, 180)], (140, 190, 220), (90, 140, 170))
line([(-330, 56), (-200, 40), (0, 32), (200, 36), (355, 52)], (230, 210, 160), 6)
text(-40, 110, 'LAKE (south)', FB, (30, 70, 110)); text(150, 44, 'shore promenade, 1-2 m retaining walls', F)
# airstrip, approach, taxiway, north yard
d.rectangle([sx(-30), sz(-560), sx(40), sz(-264)], outline=(200, 40, 40), width=2)
text(-28, -555, 'clear approach zone', F, (170, 40, 40))
rect(-2, -560, 14, -267, (226, 232, 210) if EARLY else (90, 90, 95), (150, 60, 60) if EARLY else (40, 40, 40))
if EARLY: text(-1, -440, 'staked\nout\n(field)', F, (150, 60, 60))
text(-120, -420, 'AIRSTRIP N-S\n>= 640 units (400 m)\nrunning north into\na low gap', FB)
EARLY or line([(14, -460), (34, -460), (34, -280), (14, -280)], (180, 180, 180), 6)
rect(-20, -231, 82, -180, (225, 225, 225), (80, 80, 80), 'NORTH YARD\nbig hangar | garage hall')
# quarry
poly([(-257, -300), (-110, -300), (-110, -190), (-170, -137), (-257, -170)], (205, 192, 168), (110, 90, 60))
EARLY or [line([(-247 + k * 8, -290 + k * 12), (-120 - k * 8, -290 + k * 12)], (140, 120, 90), 3) for k in range(4)]
text(-252, -230, 'STONE QUARRY\nbenches 6-8 m, haul road <= 8%\n(switchbacks in the pit), crusher\n+ screens, stockpiles,\nweighbridge, site office', FB)
# balloon field, roundabout, town
circ(-105, -110, 35, (180, 215, 150), (120, 100, 60)); text(-140, -66, 'BALLOON FIELD')
circ(-150, -13, 9, (240, 220, 170), (150, 120, 70)); text(-185, 0, 'roundabout')
rect(-70, -50, 62, 23, (240, 228, 200), (120, 90, 60), 'TOWN CENTRE (flat)\nhouse, Storehouse, weld studio, museum,\ncafe, NetNode, Post Office, plaza,\ngarden, Trade Counter (LA pack)')
line([(-70, -57), (62, -57)], (130, 110, 90), 4); text(-68, -70, 'low terraces / retaining walls 1-2 m', F)
# campus, helipad, plants, farm
rect(112, -264, 185, -74, (215, 222, 235), (70, 90, 130), 'WORKSHOP\nCAMPUS\nworkshop,\nmachine park,\nvalley truck\nbay, service\npad, turn pads,\nparking')
circ(171, -310, 48, None, (200, 40, 40)); circ(171, -310, 10, (240, 240, 240), (60, 60, 60)); text(150, -365, 'HELIPAD\n30 m clear', F, (170, 40, 40))
rect(197, -282, 327, -158, (232, 215, 215), (140, 60, 60), 'INDUSTRIAL PLANTS\n(real size)\nconcrete batch plant\n+ asphalt plant,\ndrive-under load bays,\nweighbridge, washout,\nbitumen tanks')
line([(197, -150), (327, -150), (327, -60), (197, -60), (197, -150)], (90, 90, 90), 5); text(205, -110, 'one-way truck loop + queue lane', F)
rect(200, -40, 352, 41, (226, 232, 210) if EARLY else (225, 220, 160), (150, 130, 60), 'FARM SITE\n(surveyed plot, stage 0)' if EARLY else 'FARM\nfields, orchard,\nlivestock, hay')
# roads (base map)
for r in [[(-150, -13), (-70, -13), (62, -13), (112, -13), (200, -13), (352, -13)], [(-150, -13), (-120, -140), (-150, -175)],
          [(62, -13), (60, -100), (30, -180)], [(112, -74), (150, -40), (150, -13)], [(185, -100), (197, -100)], [(-150, -13), (-105, -75)]]:
    line(r, (70, 70, 70), 7); line(r, (230, 200, 70), 1)
text(-140, -3, 'main road 7.5 m, R >= 15 m, T-junctions; haul roads 10 m', F)
# reserved rail corridor (always kept free); rails only with the LA pack
corridor = [(75, -560), (85, -470), (95, -300), (95, -60)]
if RAIL:
    line(corridor, (90, 60, 140), 6); rect(92, -270, 105, -185, (230, 215, 160), (90, 60, 140), None)
    text(108, -260, 'TRAIN STATION\n(platform)', FB, (60, 40, 110)); rect(60, -119, 120, -96, (200, 200, 230), (60, 60, 120), 'LA stop', f=F)
    d.rectangle([sx(70), sz(-500), sx(82), sz(-480)], fill=(40, 40, 40)); text(84, -505, 'tunnel portal', F, (60, 40, 110))
    for z in (-13,): d.line([(sx(88), sz(z) - 8), (sx(102), sz(z) + 8)], fill=(200, 40, 40), width=3)
    text(105, -30, 'level crossing', F, (170, 40, 40))
else:
    line(corridor, (190, 180, 210), 2); text(100, -420, 'reserved corridor\n(kept free, no builds)\nrails only with the\nLA expansion', F, (120, 100, 150))
text(X0 + 20, Z0 + 8, 'KELO-1 MAP 2026 - build plan (north up) - LA expansion ' + ('ON: rail, stations, tunnel' if RAIL else 'OFF (base map)') + (' - EARLY save (runway, farm, quarry not built yet)' if EARLY else ' - LATE save (all built)'), FB)
d.line([(40, H - 40), (40 + sx(160) - sx(0), H - 40)], fill=(0, 0, 0), width=4); text(X0 + 30, Z1 - 48, '100 m (160 units)')
im.save(out)
