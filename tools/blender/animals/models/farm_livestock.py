# Kelo-1 — tools/blender/animals/models/farm_livestock.py
# Original CC0 sculpted farm animal models matching js/farm2models.js FARM2_BREEDS:
#   - hen.glb:       ISA Brown laying hen (~0.45 m long, ~0.40 m tall, comb, wattle, fanned tail)
# Built facing +X in Three.js metres, standing on y = 0, with named parts: Body, Head (at shoulder/neck pivot), Leg (at hip pivot).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import animal_lib as al

def build_hen():
    al.reset()
    # ISA Brown laying hen (~0.45 m long, ~0.40 m tall), facing +X, feet on y = 0
    plumage = al.mat('hen_plumage', 0x9b5126, rough=0.88)
    wing_m = al.mat('hen_wing', 0x7d3e1c, rough=0.88)
    tail_m = al.mat('hen_tail', 0x623015, rough=0.88)
    neck_m = al.mat('hen_neck', 0xb25f2d, rough=0.86)
    comb_m = al.mat('hen_comb', 0xcc2222, rough=0.55)
    beak_m = al.mat('hen_beak', 0xe0b240, rough=0.45)
    leg_m = al.mat('hen_leg', 0xd6a036, rough=0.60)
    eye_m = al.mat('hen_eye', 0x100d0a, rough=0.12)

    neck_x, neck_y = 0.10, 0.30
    hip_x, hip_y, hip_z = 0.01, 0.15, 0.045
    leg_l = 0.15

    # --- Plump avian hen body, folded wings & upright fanned tail feathers ---
    body = []
    body.append(al.loft_tube([
        (-0.17, 0.31, 0.0, 0.048, 0.048),  # tail root
        (-0.11, 0.28, 0.0, 0.095, 0.105),  # rear cushion
        ( 0.00, 0.26, 0.0, 0.115, 0.125),  # full body
        ( 0.10, 0.27, 0.0, 0.095, 0.112),  # plump breast
        ( 0.15, 0.29, 0.0, 0.055, 0.068),  # chest front
    ], plumage, seg=12))
    # Folded wing contours hugging both sides
    for sz in (1, -1):
        body.append(al.ellipsoid((-0.01, 0.275, sz * 0.104), (0.125, 0.072, 0.032), wing_m, rot=(0, 0, -0.15), seg=10, rings=6))
    # Upright fanned tail feathers
    for idx, (ang_z, ang_y, scale_h) in enumerate(((0.55, 0.0, 1.0), (0.45, 0.18, 0.92), (0.45, -0.18, 0.92), (0.35, 0.34, 0.82), (0.35, -0.34, 0.82))):
        body.append(al.ellipsoid((-0.175, 0.365, math.sin(ang_y) * 0.055), (0.068 * scale_h, 0.088 * scale_h, 0.014), tail_m, rot=(0, ang_y, ang_z), seg=8, rings=5))

    # --- Neck + Head (origin at (neck_x, neck_y, 0)) ---
    head = []
    head.append(al.loft_tube([
        (neck_x - 0.01, neck_y - 0.01, 0.0, 0.042, 0.044),
        (neck_x + 0.02, neck_y + 0.045, 0.0, 0.034, 0.036),
        (neck_x + 0.04, neck_y + 0.085, 0.0, 0.044, 0.046),
    ], neck_m, seg=10))
    # Sculpted hen skull
    head.append(al.ellipsoid((neck_x + 0.045, neck_y + 0.095, 0.0), (0.054, 0.052, 0.044), neck_m, seg=10, rings=6))
    # Scalloped crimson comb on crown (4 lobes)
    for i, (cx, cy, r) in enumerate(((0.02, 0.145, 0.018), (0.04, 0.156, 0.020), (0.06, 0.150, 0.018), (0.075, 0.138, 0.014))):
        head.append(al.ellipsoid((neck_x + cx, neck_y + cy, 0.0), (r, r * 1.15, 0.008), comb_m, seg=8, rings=5))
    # Wattle under beak
    for sz in (1, -1):
        head.append(al.ellipsoid((neck_x + 0.078, neck_y + 0.056, sz * 0.012), (0.016, 0.022, 0.007), comb_m, seg=6, rings=4))
        head.append(al.ellipsoid((neck_x + 0.068, neck_y + 0.104, sz * 0.038), (0.010, 0.010, 0.007), eye_m, seg=6, rings=4))
    # Curved sharp yellow beak (upper & lower)
    head.append(al.cone_pt((neck_x + 0.090, neck_y + 0.094, 0.0), (neck_x + 0.142, neck_y + 0.080, 0.0), 0.016, 0.003, beak_m, seg=7))
    head.append(al.cone_pt((neck_x + 0.088, neck_y + 0.082, 0.0), (neck_x + 0.130, neck_y + 0.076, 0.0), 0.011, 0.002, beak_m, seg=6))

    # --- Single Leg (origin at (hip_x, hip_y, hip_z) down to 3-toe foot on y = 0) ---
    leg = [
        # Feathered drumstick top
        al.cone_pt((hip_x, hip_y + 0.01, hip_z), (hip_x, hip_y - 0.045, hip_z), 0.028, 0.014, plumage, seg=8),
        # Slender yellow tarsus
        al.cone_pt((hip_x, hip_y - 0.042, hip_z), (hip_x, 0.006, hip_z), 0.011, 0.009, leg_m, seg=6),
        # 3 forward toes + 1 rear spur toe resting flat on y = 0.005
        al.cone_pt((hip_x, 0.006, hip_z), (hip_x + 0.052, 0.005, hip_z), 0.007, 0.004, leg_m, seg=5),
        al.cone_pt((hip_x, 0.006, hip_z), (hip_x + 0.042, 0.005, hip_z + 0.024), 0.006, 0.003, leg_m, seg=5),
        al.cone_pt((hip_x, 0.006, hip_z), (hip_x + 0.042, 0.005, hip_z - 0.024), 0.006, 0.003, leg_m, seg=5),
        al.cone_pt((hip_x, 0.006, hip_z), (hip_x - 0.024, 0.005, hip_z), 0.005, 0.003, leg_m, seg=5),
    ]

    parts = {
        'Body': ((0.0, 0.0, 0.0), body),
        'Head': ((neck_x, neck_y, 0.0), head),
        'Leg':  ((hip_x, hip_y, hip_z), leg),
    }
    al.export_parts('hen', parts, cam_dir=(1.0, -1.3, 0.55))

def build_all_farm():
    build_hen()

if __name__ == '__main__':
    build_all_farm()
