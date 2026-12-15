# Kelo-1 — tools/blender/animals/models/farm_livestock.py
# Original CC0 sculpted farm animal models matching js/farm2models.js FARM2_BREEDS:
#   - dairy-cow.glb: Jersey dairy cow (~1.25 m withers, lean refined dairy frame, fawn coat, udder & teats)
#   - beef-cow.glb:  Black Angus cow (~1.30 m withers, deep muscular barrel, broad brisket)
#   - hen.glb:       ISA Brown laying hen (~0.45 m long, ~0.40 m tall, comb, wattle, fanned tail)
# Built facing +X in Three.js metres, standing on y = 0, with named parts: Body, Head (at shoulder/neck pivot), Leg (at hip pivot).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import animal_lib as al

def _build_cow(file_base, spec):
    al.reset()
    coat = al.mat(file_base + '_coat', spec['coat'], rough=0.86)
    coat_dk = al.mat(file_base + '_dk', spec['coat_dk'], rough=0.88)
    belly_m = al.mat(file_base + '_belly', spec['belly'], rough=0.88) if spec.get('belly') else coat
    udder_m = al.mat(file_base + '_udder', spec['udder'], rough=0.72) if spec.get('udder') else None
    muzzle_m = al.mat(file_base + '_muzzle', spec['muzzle'], rough=0.55)
    hoof_m = al.mat(file_base + '_hoof', 0x26201c, rough=0.50)
    eye_m = al.mat(file_base + '_eye', 0x100e0c, rough=0.14)
    tail_tip = al.mat(file_base + '_tailtip', 0x241f1b, rough=0.90)

    W = spec['width']    # half-width across ribs
    H = spec['body_y']   # body center Y
    RY = spec['ry']      # body vertical half-height
    L = spec['half_len'] # half body length
    neck_x, neck_y = spec['neck']
    poll_x, poll_y = spec['poll']
    hip_y = spec['hip_y']
    leg_l = spec['leg_l']
    leg_w = spec['leg_w']

    # --- Body (facing +X, feet on y = 0) ---
    body = []
    # Main sculpted bovine barrel: pin bones -> rump -> loin -> deep barrel -> brisket/withers
    body.append(al.loft_tube([
        (-L * 1.04, H + 0.06, 0.0, W * 0.58, RY * 0.64),  # rear pin bones
        (-L * 0.72, H + 0.06, 0.0, W * 0.92, RY * 0.96),  # pelvis / rump
        (-L * 0.24, H + 0.01, 0.0, W * 1.02, RY * 1.04),  # deep belly / ribs
        ( L * 0.26, H + 0.02, 0.0, W * 0.96, RY * 1.02),  # heart girth
        ( L * 0.66, H + 0.06, 0.0, W * 0.86, RY * 0.96),  # shoulders / withers
        ( L * 0.86, H + 0.04, 0.0, W * 0.64, RY * 0.74),  # chest / neck root
    ], coat, seg=16, name=file_base + '_torso'))
    # Dewlap & lighter belly under-curve
    if spec.get('belly'):
        body.append(al.loft_tube([
            (-L * 0.35, H - RY * 0.78, 0.0, W * 0.65, 0.08),
            ( L * 0.20, H - RY * 0.82, 0.0, W * 0.68, 0.09),
            ( L * 0.65, H - RY * 0.55, 0.0, W * 0.44, 0.10),
        ], belly_m, seg=10))
    # Brisket dewlap fold
    body.append(al.ellipsoid((L * 0.72, H - RY * 0.48, 0.0), (0.20, 0.14, W * 0.34), coat, seg=10, rings=6))
    # Upper leg musculature sockets at the 4 hips
    for hx, hz in spec['hips']:
        body.append(al.ellipsoid((hx, hip_y + 0.04, hz), (0.13, 0.18, 0.10), coat, seg=10, rings=6))
    # Dairy udder + 4 sculpted teats
    if udder_m is not None:
        uy = H - RY - 0.02
        body.append(al.ellipsoid((-0.44, uy, 0.0), (0.20, 0.13, 0.16), udder_m, seg=12, rings=7))
        for tx, tz in ((-0.37, 0.065), (-0.37, -0.065), (-0.51, 0.065), (-0.51, -0.065)):
            body.append(al.cone_pt((tx, uy - 0.09, tz), (tx, uy - 0.18, tz), 0.022, 0.014, udder_m, seg=6))
    # Natural hanging tail with tufted dark switch
    tx0 = spec['tail_x']
    body.append(al.loft_tube([
        (tx0 + 0.06, H + 0.16, 0.0, 0.042, 0.042),
        (tx0 - 0.01, H + 0.02, 0.0, 0.028, 0.028),
        (tx0 - 0.04, H - 0.25, 0.0, 0.020, 0.020),
        (tx0 - 0.06, H - 0.44, 0.0, 0.018, 0.018),
    ], coat, seg=8))
    body.append(al.ellipsoid((tx0 - 0.065, H - 0.51, 0.0), (0.042, 0.105, 0.042), tail_tip, seg=8, rings=6))

    # --- Deep Bovine Neck + Broad Cow Head (pivot at (neck_x, neck_y, 0) matching FARM2_BREEDS) ---
    # Real cow extends its neck ~0.55 m forward + ~0.48 m head so total reach from shoulder >= 1.00 m,
    # letting farm2SolvePoses() place the broad muzzle cleanly on the grass (y = 0.03 m) when grazing.
    px = poll_x + 0.15
    py = poll_y - 0.02
    head = []
    # Deep muscular neck connecting cleanly from withers/chest to poll
    head.append(al.loft_tube([
        (neck_x - 0.10, neck_y - 0.05, 0.0, 0.18, 0.25),
        ((neck_x + px) * 0.48, (neck_y + py) * 0.50 - 0.04, 0.0, 0.155, 0.22),
        (px - 0.02, py - 0.03, 0.0, 0.135, 0.165),
    ], coat, seg=14))
    # Broad bovine cranium, jowl cheeks, wide nasal bridge, and broad boxy-rounded cow muzzle
    head.append(al.loft_tube([
        (px - 0.04, py + 0.06, 0.0, 0.135, 0.125),  # broad flat poll/crown
        (px + 0.10, py + 0.01, 0.0, 0.148, 0.148),  # wide forehead & heavy cheek/jowl
        (px + 0.25, py - 0.11, 0.0, 0.118, 0.128),  # broad cow nose bridge & jaw
        (px + 0.39, py - 0.22, 0.0, 0.108, 0.105),  # broad flared muzzle
    ], coat, seg=14))
    # Heavy lower jowl/cheekbone fullness
    head.append(al.ellipsoid((px + 0.08, py - 0.07, 0.0), (0.14, 0.13, 0.135), coat, rot=(0, 0, -0.55), seg=10, rings=6))
    # Broad rectangular-rounded wet bovine muzzle pad
    head.append(al.ellipsoid((px + 0.44, py - 0.26, 0.0), (0.065, 0.095, 0.112), muzzle_m, rot=(0, 0, -0.62), seg=12, rings=6))
    # Wide horizontal leaf-shaped cow ears extending out from sides of poll
    for sz in (1, -1):
        head.append(al.loft_tube([
            (px + 0.01, py + 0.03, sz * 0.10, 0.022, 0.046),
            (px + 0.01, py + 0.02, sz * 0.21, 0.018, 0.064),
            (px + 0.02, py + 0.00, sz * 0.30, 0.010, 0.030),
        ], coat_dk, seg=8))
        # Dark expressive cow eyes set wide under brow ridges
        head.append(al.ellipsoid((px + 0.15, py - 0.01, sz * 0.136), (0.028, 0.026, 0.018), eye_m, seg=8, rings=5))
        head.append(al.ellipsoid((px + 0.14, py + 0.02, sz * 0.130), (0.045, 0.018, 0.026), coat, seg=6, rings=4))

    # --- Single Leg (origin at hip (0, 0, 0), hanging down to y = -leg_l with cloven hoof) ---
    # Placed at world (0, leg_l, 0) before export? Wait: leg pivot is (0, 0, 0) in local geometry,
    # so for the Cycles preview to look whole we place the preview leg at front-right? No, we export
    # Leg at pivot (0, hip_y, 0) — wait: farm2Instanced uses Leg geometry directly with hip at (0,0,0)
    # down to y = -leg_l! Since _join_group subtracts pivot from vertices, placing Leg at front-left hip
    # (spec['hips'][0][0], hip_y, spec['hips'][0][1]) puts Leg in-place in Blender AND centers its local
    # origin at (0, 0, 0) down to y = -leg_l in the GLB!
    lx, lz = spec['hips'][0]
    r_top = leg_w * 0.62
    r_mid = leg_w * 0.42
    r_ank = leg_w * 0.36
    leg = [
        al.loft_tube([
            (lx, hip_y + 0.02,         lz, 0.088, 0.078),
            (lx, hip_y - leg_l * 0.42, lz, r_top, r_top * 0.92),
            (lx, hip_y - leg_l * 0.52, lz, r_mid * 1.15, r_mid * 1.12),  # knee joint
            (lx, hip_y - leg_l * 0.86, lz, r_ank, r_ank),                # cannon bone
            (lx, hip_y - leg_l + 0.07, lz, r_ank * 1.18, r_ank * 1.12),  # fetlock
        ], coat_dk, seg=10),
        # Cloven dark hoof resting flush on y = 0 (accounting for rounded cap depth)
        al.loft_tube([
            (lx,         hip_y - leg_l + 0.075, lz, r_ank * 1.12, r_ank * 1.08),
            (lx + 0.015, hip_y - leg_l + 0.022, lz, r_ank * 1.35, r_ank * 1.25),
        ], hoof_m, seg=10),
    ]

    parts = {
        'Body': ((0.0, 0.0, 0.0), body),
        'Head': ((neck_x, neck_y, 0.0), head),
        'Leg':  ((lx, hip_y, lz), leg),
    }
    al.export_parts(file_base, parts, cam_dir=(1.0, -1.35, 0.55))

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
    _build_cow('dairy-cow', {
        'coat': 0xb57d4a, 'coat_dk': 0x8d5b32, 'belly': 0xdcb892, 'udder': 0xeab4a4, 'muzzle': 0x2a2420,
        'width': 0.28, 'body_y': 0.92, 'ry': 0.34, 'half_len': 0.78,
        'neck': (0.50, 0.98), 'poll': (0.90, 1.12),
        'hips': [(0.52, 0.16), (0.52, -0.16), (-0.58, 0.16), (-0.58, -0.16)],
        'hip_y': 0.80, 'leg_l': 0.80, 'leg_w': 0.12, 'tail_x': -0.86,
    })
    _build_cow('beef-cow', {
        'coat': 0x1e1c1c, 'coat_dk': 0x141212, 'belly': None, 'udder': None, 'muzzle': 0x2c2828,
        'width': 0.36, 'body_y': 0.93, 'ry': 0.38, 'half_len': 0.85,
        'neck': (0.52, 0.98), 'poll': (0.92, 1.10),
        'hips': [(0.56, 0.20), (0.56, -0.20), (-0.62, 0.20), (-0.62, -0.20)],
        'hip_y': 0.78, 'leg_l': 0.78, 'leg_w': 0.14, 'tail_x': -0.94,
    })
    build_hen()

if __name__ == '__main__':
    build_all_farm()
