# The depot's towed 1,000 L fuel bowser (js/fueldepot.js FUEL_BOWSER, buildFuelBowser3D): a bunded steel tank on a
# twin-axle trailer with an A-frame drawbar, a jockey wheel, mudguards over the wheels and the pump cabinet with its
# hose reel at the back. Original work, CC0. Run: blender -b --python tools/blender/buildings/fuel_bowser.py
#
# Metres; origin between the two axles on the ground; +x toward the coupling (the game turns it so +x points at
# the hitch), y up. Overall 3.175 m long (coupling tip at +1.975, back at -1.20), 1.76 m wide over the
# mudguards, 1.568 m high: a dealer listing's figures for a 1,000 L twin-axle highway-tow bowser (approximate,
# not from a manufacturer's sheet). Tyres 0.53 m across (a 155/70 R12 trailer tyre, est.); the bunded tank
# 1.75 x 1.30 x 0.98 m outside (1,000 L inner tank and its 110% bund, est.).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
L_BACK, L_TIP, W, H = -1.20, 1.975, 1.76, 1.568
TR, TW, AX, TZ = 0.265, 0.155, 0.36, 0.7425         # tyre radius, width; axles at +-AX; wheel centres at z +-TZ
FR_Y = 0.48                                         # chassis rails' top
yellow = kb.mat('bowser_tank', 0xfacc15, 0.5)
frame = kb.mat('bowser_frame', 0x1f2937, 0.55, 0.4)
rubber = kb.mat('bowser_tyre', 0x111827, 0.92)
rim = kb.mat('bowser_rim', 0x9ca3af, 0.4, 0.6)
hose = kb.mat('bowser_hose', 0x0b0f17, 0.9)
lamp = kb.mat('bowser_lamp', 0xdc2626, 0.3)

# chassis: two rails, cross members, the A-frame drawbar to the coupling head
for s in (-1, 1):
    kb.box('bowser', L_TIP - 0.55 - L_BACK, 0.1, 0.08, (L_BACK + L_TIP - 0.55) / 2, FR_Y - 0.05, s * 0.48, frame)
for x in (-1.1, -0.36, 0.36, 1.0):
    kb.box('bowser', 0.08, 0.08, 1.04, x, FR_Y - 0.05, 0, frame)
for s in (-1, 1):
    a = (1.42, 0.48 * s); b = (L_TIP - 0.18, 0.0)
    ln = math.hypot(b[0] - a[0], b[1] - a[1]); ang = math.atan2(b[1] - a[1], b[0] - a[0])
    kb.box('bowser', ln, 0.08, 0.07, (a[0] + b[0]) / 2, FR_Y - 0.05, (a[1] + b[1]) / 2, frame, ry=-ang)
kb.box('bowser', 0.2, 0.09, 0.11, L_TIP - 0.1, FR_Y - 0.05, 0, frame)            # coupling head
kb.cyl('bowser', 0.05, 0.06, L_TIP - 0.06, FR_Y - 0.1, 0, frame, verts=12)        # the cup over the ball
# axles, wheels, mudguards
for x in (-AX, AX):   # (springs between axle and rails)
    for s in (-1, 1): kb.box('bowser', 0.36, 0.12, 0.06, x, 0.335, s * 0.48, frame)
    kb.cyl('bowser', 0.03, 2 * TZ, x, TR, 0, frame, verts=10, axis='z')
    for s in (-1, 1):
        kb.cyl('bowser', TR, TW, x, TR, s * TZ, rubber, verts=24, axis='z')
        kb.cyl('bowser', TR * 0.55, TW + 0.01, x, TR, s * TZ, rim, verts=16, axis='z')
for s in (-1, 1):
    kb.box('bowser', 2 * AX + 2 * TR + 0.12, 0.03, TW + 0.12, 0, 2 * TR + 0.07, s * TZ, frame)
    kb.box('bowser', 0.03, 0.18, TW + 0.12, -(AX + TR + 0.06), 2 * TR - 0.02, s * TZ, frame)
    kb.box('bowser', 0.03, 0.18, TW + 0.12, AX + TR + 0.06, 2 * TR - 0.02, s * TZ, frame)
# the jockey wheel by the drawbar (its own part)
kb.cyl('jockey', 0.03, 0.45, 1.55, 0.36, 0.0, frame, verts=10)
kb.cyl('jockey', 0.1, 0.06, 1.55, 0.1, 0.0, rubber, verts=16, axis='z')
# the bunded tank: body, lid ridge, fill cap and the pump cabinet at the back with its hose reel
TX0, TX1 = -1.20, 0.55
kb.box('bowser', TX1 - TX0, 0.98, 1.30, (TX0 + TX1) / 2, FR_Y + 0.49, 0, yellow)
kb.box('bowser', TX1 - TX0 - 0.1, 0.05, 1.2, (TX0 + TX1) / 2, FR_Y + 0.98 + 0.025, 0, yellow)
kb.cyl('bowser', 0.09, H - (FR_Y + 1.03), 0.2, (FR_Y + 1.03 + H) / 2, 0.3, frame, verts=14)
kb.box('bowser', 0.04, 0.5, 0.9, TX0 - 0.02, FR_Y + 0.6, 0, frame)                 # pump cabinet door
kb.cyl('bowser', 0.15, 0.12, TX0 + 0.3, H - 0.16, -0.42, hose, verts=18, axis='x')   # (recessed in the lid)
kb.box('bowser', 0.05, 0.06, 1.34, L_BACK + 0.04, FR_Y - 0.09, 0, frame)           # the lamp bar
for s in (-1, 1):
    kb.box('bowser', 0.03, 0.06, 0.12, L_BACK + 0.01, FR_Y - 0.1, s * 0.6, lamp)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'fuel-bowser.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'fuel_bowser', 'units_per_model': 1.0, 'hitch_m': L_TIP})
