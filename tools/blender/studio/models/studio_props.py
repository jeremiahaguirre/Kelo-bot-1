# tools/blender/studio/models/studio_props.py
# Original CC0 sculpted LA Studio Lot & Film-Set equipment GLBs matching js/lastudio.js (LA_U = 1.6 u/m):
#   1. cinema-camera.glb   (ARRI/Panavision cinema camera rig on fluid head: matte box, French flag, lens, mag, follow-focus, SDI monitor)
#   2. fresnel-light.glb   (Studio Fresnel lamp head + U-yoke + ribbed housing + cooling fins + 4 barn doors, on C-stand)
#   3. directors-chair.glb (Classic folding wood X-frame Hollywood director's chair with canvas seat/backrest)
#   4. boom-mic.glb        (Telescoping carbon boom pole, shockmount lyres & fuzzy zeppelin blimp windscreen)
#   5. clapperboard.glb    (Classic Hollywood production slate with hinged striped ClapArm pivot)
#   6. grip-truck.glb      (5-ton studio grip & generator truck: 8.6 m L x 2.45 m W x 3.45 m H)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import studio_lib as sl

def build_cinema_camera():
    sl.reset()
    # Matches js/lastudio.js Stage 2 camera body (pivot at fluid head center y = 0, facing -Z toward set!)
    # Dimensions in real metres (in JS scaled by LA_U = 1.6):
    # body ~0.30 W x 0.29 H x 0.54 L, lens pointing -Z to -0.60 m, fluid head below at y = -0.16 m
    dark = sl.mat('CamDark', 0x16191f, metal=0.45, rough=0.38)
    matte = sl.mat('CamMatte', 0x0f1216, metal=0.15, rough=0.72)
    steel = sl.mat('CamSteel', 0xc4ccd6, metal=0.86, rough=0.22)
    red_acc = sl.mat('CamAccent', 0xb91c1c, metal=0.45, rough=0.35)
    lens_g = sl.mat('CamLensGlass', 0x1e3a5f, metal=0.80, rough=0.05)
    sdi_m = sl.mat('CamSDI', 0x0b1220, metal=0.1, rough=0.2, emissive=0x60a5fa)

    body = [
        # Geared fluid tripod head & quick-release dovetail plate
        sl.cyl_axis((0, -0.22, 0), (0, -0.12, 0), 0.13, 0.12, steel, seg=14),
        sl.box((0, -0.11, 0), (0.24, 0.05, 0.34), dark, bevel=0.01),
        # Pan bar handle extending back (+Z) and right (+X)
        sl.cyl_axis((0.12, -0.14, 0.05), (0.16, -0.12, 0.42), 0.014, 0.012, steel, seg=8),
        sl.cyl_axis((0.15, -0.12, 0.32), (0.16, -0.11, 0.45), 0.020, 0.020, matte, seg=8),
        # Main ARRI-style cinema camera body with sculpted bevels & side cooling vents
        sl.box((0, 0.02, 0.02), (0.29, 0.27, 0.52), dark, bevel=0.025),
        sl.box((0, 0.04, 0.28), (0.24, 0.22, 0.06), matte, bevel=0.01),  # V-mount battery pack on rear
        # Top carry handle arch + accessory cheese-plate
        sl.box((0, 0.20, 0.00), (0.06, 0.04, 0.32), dark, bevel=0.008),
        sl.box((0, 0.17, -0.14), (0.06, 0.06, 0.05), steel),
        sl.box((0, 0.17,  0.14), (0.06, 0.06, 0.05), steel),
        # Classic dual coaxial 35mm film magazine / top recorder dome
        sl.cyl_axis((-0.06, 0.22, 0.14), (0.06, 0.22, 0.14), 0.13, 0.13, dark, seg=16),
        sl.cyl_axis((-0.07, 0.22, 0.14), (0.07, 0.22, 0.14), 0.06, 0.06, steel, seg=12),
        # Cinema prime lens barrel pointing -Z with focus/iris gear rings & coated glass element
        sl.cyl_axis((0, 0.02, -0.24), (0, 0.02, -0.52), 0.085, 0.095, matte, seg=16),
        sl.cyl_axis((0, 0.02, -0.34), (0, 0.02, -0.38), 0.102, 0.102, steel, seg=16),
        sl.cyl_axis((0, 0.02, -0.43), (0, 0.02, -0.45), 0.100, 0.100, red_acc, seg=16),
        sl.cyl_axis((0, 0.02, -0.51), (0, 0.02, -0.53), 0.078, 0.078, lens_g, seg=14),
        # Dual 15mm carbon support rods under lens
        sl.cyl_axis((-0.05, -0.09, -0.18), (-0.05, -0.09, -0.60), 0.010, 0.010, steel, seg=8),
        sl.cyl_axis(( 0.05, -0.09, -0.18), ( 0.05, -0.09, -0.60), 0.010, 0.010, steel, seg=8),
        # Open 4-walled flared cinema matte box + top French flag eyebrow (keeps coated prime lens visible inside)
        sl.box((0,  0.125, -0.58), (0.30, 0.022, 0.11), matte, bevel=0.004),  # top wall
        sl.box((0, -0.085, -0.58), (0.30, 0.022, 0.11), matte, bevel=0.004),  # bottom wall
        sl.box((-0.14, 0.02, -0.58), (0.022, 0.22, 0.11), matte, bevel=0.004), # left wall
        sl.box(( 0.14, 0.02, -0.58), (0.022, 0.22, 0.11), matte, bevel=0.004), # right wall
        sl.box((0, 0.15, -0.62), (0.31, 0.016, 0.16), matte, rot=(0.35, 0, 0)),
        # Geared follow-focus wheel on operator side (-X)
        sl.cyl_axis((-0.14, -0.02, -0.36), (-0.20, -0.02, -0.36), 0.068, 0.068, steel, seg=14),
        sl.cyl_axis((-0.20, -0.02, -0.36), (-0.22, -0.02, -0.36), 0.045, 0.045, matte, seg=12),
        # Articulated SDI field monitor on +X side
        sl.box((0.21, 0.08, 0.14), (0.03, 0.16, 0.24), dark, bevel=0.008),
        sl.box((0.226, 0.08, 0.14), (0.01, 0.13, 0.21), sdi_m),
    ]
    sl.export_prop('cinema-camera', {'Body': ((0, 0, 0), body)}, cam_dir=(1.2, -1.25, 0.55))

def build_fresnel_light():
    sl.reset()
    # Studio Fresnel light head + U-yoke + 4 barn doors (origin at head center y = 0, facing +Z like js/lastudio.js!)
    # Plus separate Stand node (origin at ground y = 0, top meets U-yoke receiver cleanly at y = 2.09 m)
    dark = sl.mat('FresnelDark', 0x161a20, metal=0.50, rough=0.45)
    blue = sl.mat('FresnelBlue', 0x1e40af, metal=0.45, rough=0.38)
    steel = sl.mat('FresnelSteel', 0xcbd5e1, metal=0.85, rough=0.22)
    barn = sl.mat('FresnelBarn', 0x0e1014, metal=0.35, rough=0.65)

    # Stand (y = 0 to 2.09 m, stopping cleanly at the U-yoke stirrup receiver)
    stand = [
        sl.cyl_axis((0, 0.10, 0), (0, 2.09, 0), 0.032, 0.024, steel, seg=10),
        sl.cyl_axis((0, 0.85, 0), (0, 0.96, 0), 0.048, 0.048, dark, seg=10),
        sl.cyl_axis((0, 1.55, 0), (0, 1.65, 0), 0.042, 0.042, dark, seg=10),
        # Tightening T-knobs on riser collars
        sl.cyl_axis((0.04, 0.90, 0), (0.11, 0.90, 0), 0.012, 0.016, dark, seg=8),
        sl.cyl_axis((0.04, 1.60, 0), (0.10, 1.60, 0), 0.012, 0.016, dark, seg=8),
    ]
    # 3 staggered C-stand legs grounded flush on y = 0 with vertical rubber foot pads
    for idx, a in enumerate((0.0, 2.094, 4.188)):
        hy = 0.09 + idx * 0.035
        fx, fz = math.cos(a) * 0.56, math.sin(a) * 0.56
        stand.append(sl.cyl_axis((0, hy, 0), (fx, 0.030, fz), 0.020, 0.018, steel, seg=8))
        stand.append(sl.cyl_axis((fx, 0.000, fz), (fx, 0.038, fz), 0.024, 0.022, dark, seg=8))

    # Head (pivot at (0, 2.34, 0), pointing +Z; front housing stops at z = 0.20 m = 0.32 u so JS glowing lens at 0.37 u sits proudly in front)
    hy = 2.34
    head = [
        # Heavy steel U-yoke stirrup & tilt lock knobs
        sl.box((0, hy - 0.24, 0), (0.58, 0.04, 0.06), steel, bevel=0.006),
        sl.box((-0.28, hy - 0.08, 0), (0.04, 0.34, 0.06), steel, bevel=0.006),
        sl.box(( 0.28, hy - 0.08, 0), (0.04, 0.34, 0.06), steel, bevel=0.006),
        sl.cyl_axis((0.29, hy + 0.03, 0), (0.35, hy + 0.03, 0), 0.038, 0.038, dark, seg=10),
        # Ribbed ARRI-blue & black cylindrical Fresnel lamp housing (front stops at z = 0.20 m = 0.32 u)
        sl.cyl_axis((0, hy + 0.03, -0.24), (0, hy + 0.03, 0.19), 0.23, 0.21, blue, seg=16),
        sl.cyl_axis((0, hy + 0.03, -0.26), (0, hy + 0.03, -0.18), 0.20, 0.22, dark, seg=16),
        # Cooling fin rings + rear focusing knob + front bezel ring (recessed behind JS glowing lens at z = 0.23 m = 0.37 u)
        sl.cyl_axis((0, hy + 0.03, -0.10), (0, hy + 0.03, -0.06), 0.245, 0.245, dark, seg=16),
        sl.cyl_axis((0, hy + 0.03,  0.04), (0, hy + 0.03,  0.08), 0.245, 0.245, dark, seg=16),
        sl.cyl_axis((0, hy + 0.03,  0.16), (0, hy + 0.03,  0.205), 0.235, 0.235, dark, seg=16),
        sl.cyl_axis((0, hy + 0.03, -0.26), (0, hy + 0.03, -0.32), 0.045, 0.038, steel, seg=10),
        # 4 sculpted hinged black barn doors framing the lens
        sl.box((0, hy + 0.27, 0.31), (0.42, 0.18, 0.016), barn, rot=(-0.48, 0, 0)),
        sl.box((0, hy - 0.21, 0.31), (0.42, 0.18, 0.016), barn, rot=( 0.48, 0, 0)),
        sl.box((-0.27, hy + 0.03, 0.31), (0.18, 0.40, 0.016), barn, rot=(0,  0.48, 0)),
        sl.box(( 0.27, hy + 0.03, 0.31), (0.18, 0.40, 0.016), barn, rot=(0, -0.48, 0)),
    ]
    sl.export_prop('fresnel-light', {'Stand': ((0, 0, 0), stand), 'Head': ((0, hy, 0), head)}, cam_dir=(1.15, -1.35, 0.42))

def build_directors_chair():
    sl.reset()
    # Classic folding tall Hollywood director's chair (matches js/lastudio.js: seat y = 0.72 m = 1.15 u, back top 1.18 m)
    wood = sl.mat('ChairWood', 0x7a5430, metal=0.0, rough=0.72)
    canvas = sl.mat('ChairCanvas', 0x1b222c, metal=0.0, rough=0.92)
    brass = sl.mat('ChairBrass', 0xd4a644, metal=0.82, rough=0.28)

    body = [
        # Canvas seat sling & backrest band (front face at z = -0.233 m = -0.373 u so Stage 2 "DIRECTOR" sign at -0.352 u sits cleanly proud)
        sl.box((0, 0.72, 0.0), (0.54, 0.04, 0.46), canvas, bevel=0.01),
        sl.box((0, 1.02, -0.245), (0.53, 0.30, 0.024), canvas, bevel=0.006),
        # Front footrest rung
        sl.box((0, 0.24, 0.21), (0.54, 0.035, 0.055), wood, bevel=0.006),
    ]
    # Left & right X-folding legs, armrests, back uprights & brass pivot rivets
    for sx in (-1, 1):
        x = sx * 0.265
        # Crossed X legs grounded at y = 0
        body.append(sl.cyl_axis((x, 0.01, -0.23), (x, 0.72,  0.22), 0.022, 0.022, wood, seg=8))
        body.append(sl.cyl_axis((x, 0.01,  0.23), (x, 0.72, -0.22), 0.022, 0.022, wood, seg=8))
        body.append(sl.cyl_axis((x - sx * 0.025, 0.36, 0), (x + sx * 0.025, 0.36, 0), 0.012, 0.012, brass, seg=8))
        # Seat side rails, upright backrest posts & sculpted armrests
        body.append(sl.box((x, 0.72, 0.0), (0.042, 0.048, 0.48), wood, bevel=0.008))
        body.append(sl.cyl_axis((x, 0.72, -0.245), (x, 1.18, -0.245), 0.020, 0.019, wood, seg=8))
        body.append(sl.cyl_axis((x, 0.72,  0.21), (x, 0.94,  0.21), 0.020, 0.020, wood, seg=8))
        body.append(sl.box((x, 0.94, -0.01), (0.055, 0.035, 0.50), wood, bevel=0.01))
    sl.export_prop('directors-chair', {'Body': ((0, 0, 0), body)}, cam_dir=(1.1, -1.25, 0.55))

def build_boom_mic():
    sl.reset()
    # Telescoping carbon boom pole + coiled XLR + Rycote shockmount + fuzzy blimp windscreen
    # Matches js/lastudio.js boomArm local space (pole angled up and -Z toward actor marks)
    carbon = sl.mat('BoomCarbon', 0x1b1e24, metal=0.25, rough=0.42)
    steel = sl.mat('BoomSteel', 0xb8c0ca, metal=0.80, rough=0.26)
    blimp = sl.mat('BoomBlimp', 0x4b5563, metal=0.0, rough=0.96)
    dark = sl.mat('BoomDark', 0x111318, metal=0.20, rough=0.65)

    p0 = (0.0, 0.02, 0.42)
    p1 = (0.0, 1.34, -2.35)
    body = [
        # 3 telescoping boom pole sections with locking twist collars
        sl.cyl_axis(p0, (0.0, 0.48, -0.54), 0.022, 0.020, carbon, seg=10),
        sl.cyl_axis((0.0, 0.48, -0.54), (0.0, 0.92, -1.46), 0.018, 0.016, carbon, seg=10),
        sl.cyl_axis((0.0, 0.92, -1.46), p1, 0.014, 0.013, carbon, seg=10),
        sl.cyl_axis((0.0, 0.46, -0.50), (0.0, 0.50, -0.58), 0.026, 0.026, steel, seg=10),
        sl.cyl_axis((0.0, 0.90, -1.42), (0.0, 0.94, -1.50), 0.022, 0.022, steel, seg=10),
        # Pistol grip & Rycote shockmount bracket at tip
        sl.cyl_axis(p1, (0.0, 1.34, -2.52), 0.028, 0.022, dark, seg=10),
        sl.cyl_axis((0.0, 1.34, -2.42), (0.0, 1.34, -2.76), 0.068, 0.068, blimp, seg=14),
        # Rounded zeppelin blimp nose & tail caps
        sl.ellipsoid((0.0, 1.34, -2.76), (0.068, 0.068, 0.065), blimp, seg=12, rings=6),
        sl.ellipsoid((0.0, 1.34, -2.42), (0.066, 0.066, 0.045), dark, seg=12, rings=6),
    ]
    sl.export_prop('boom-mic', {'Body': ((0, 0, 0), body)}, cam_dir=(1.2, -1.0, 0.45))

def build_clapperboard():
    sl.reset()
    # Classic Hollywood production slate (0.35 m W x 0.26 m H) with hinged ClapArm pivot at (-0.175, 0.1375, 0)
    black = sl.mat('SlateBlack', 0x14171c, metal=0.10, rough=0.45)
    white = sl.mat('SlateWhite', 0xf4f5f7, metal=0.0, rough=0.45)
    hinge = sl.mat('SlateHinge', 0xb8c0ca, metal=0.85, rough=0.25)

    piv = (-0.175, 0.1375, 0.0)
    board = [
        sl.box((0.0, 0.0, 0.0), (0.35, 0.26, 0.022), black, bevel=0.004),
        # Printed scene/take white dry-erase grid panel
        sl.box((0.0, -0.03, 0.012), (0.31, 0.17, 0.004), white),
        sl.box((0.0,  0.02, 0.015), (0.31, 0.008, 0.003), black),
        sl.box((0.0, -0.04, 0.015), (0.31, 0.008, 0.003), black),
        sl.box((-0.05, -0.075, 0.015), (0.008, 0.07, 0.003), black),
        sl.box(( 0.06, -0.075, 0.015), (0.008, 0.07, 0.003), black),
        # Lower fixed striped bar + brass hinge plate
        sl.box((0.0, 0.115, 0.0), (0.35, 0.032, 0.026), white),
        sl.box((-0.17, 0.135, 0.0), (0.032, 0.045, 0.032), hinge),
    ]
    for s in range(4):
        board.append(sl.box((-0.13 + s * 0.088, 0.115, 0.0), (0.044, 0.034, 0.028), black))

    arm = [
        sl.box((0.0, 0.165, 0.0), (0.35, 0.048, 0.026), white, bevel=0.003),
    ]
    for s in range(4):
        arm.append(sl.box((-0.13 + s * 0.088, 0.165, 0.0), (0.044, 0.050, 0.028), black))

    sl.export_prop('clapperboard', {'Board': ((0, 0, 0), board), 'ClapArm': (piv, arm)}, cam_dir=(0.75, -1.5, 0.40))

def build_grip_truck():
    sl.reset()
    # 5-ton Studio Grip & Generator Truck (8.6 m L x 2.45 m W x 3.45 m H, facing +X, wheels on y = 0)
    # Named CabPaint & StripePaint materials so js/lastudio.js tints each truck's cab/livery dynamically!
    cab = sl.mat('CabPaint', 0x1e293b, metal=0.25, rough=0.38)
    box_m = sl.mat('BoxWhite', 0xf1f5f9, metal=0.15, rough=0.45)
    stripe = sl.mat('StripePaint', 0x1e3a5f, metal=0.20, rough=0.42)
    steel = sl.mat('TruckSteel', 0xcbd5e1, metal=0.80, rough=0.26)
    dark = sl.mat('TruckDark', 0x15181e, metal=0.25, rough=0.65)
    glass = sl.mat('TruckGlass', 0x1a2633, metal=0.45, rough=0.06)
    tyre = sl.mat('TruckTyre', 0x14161a, metal=0.0, rough=0.90)
    head_m = sl.mat('TruckHead', 0xfefce8, metal=0.0, rough=0.2, emissive=0xfef08a)
    tail_m = sl.mat('TruckTail', 0x991b1b, metal=0.0, rough=0.3, emissive=0xef4444)
    amber = sl.mat('TruckAmber', 0xd97706, metal=0.0, rough=0.3, emissive=0xf59e0b)

    R, W = 0.49, 2.45
    hw = W * 0.5
    body = [
        # Heavy ladder chassis rails & axles
        sl.box((-0.10, 0.86,  0.45), (8.2, 0.24, 0.14), dark),
        sl.box((-0.10, 0.86, -0.45), (8.2, 0.24, 0.14), dark),
        sl.cyl_axis(( 2.75, R, -1.02), ( 2.75, R, 1.02), 0.08, 0.08, dark, seg=8),
        sl.cyl_axis((-2.45, R, -1.02), (-2.45, R, 1.02), 0.08, 0.08, dark, seg=8),
        # 6.0 m sculpted aluminum grip equipment box + lower jockey storage cabinets + rub rail
        sl.box((-1.25, 2.24, 0.0), (6.00, 2.42, W), box_m, bevel=0.05),
        sl.box((-1.25, 1.12, 0.0), (6.04, 0.16, W + 0.04), steel),
        sl.box((-1.25, 1.58, 0.0), (6.04, 0.22, W + 0.04), stripe),
        # Under-body grip jockey boxes & generator louver bay
        sl.box((-0.25, 0.72,  hw - 0.22), (2.20, 0.54, 0.44), dark, bevel=0.02),
        sl.box((-0.25, 0.72, -hw + 0.22), (2.20, 0.54, 0.44), dark, bevel=0.02),
        # Rear hydraulic liftgate platform, roll-up shutter door & ICC bumper
        sl.box((-4.27, 2.24, 0.0), (0.06, 2.12, W - 0.28), steel),
        sl.box((-4.42, 1.01, 0.0), (0.36, 0.10, W - 0.14), steel, bevel=0.015),
        sl.box((-4.34, 0.55, 0.0), (0.14, 0.14, W - 0.30), steel),
        # Sculpted commercial truck cab (+X) with aerodynamic roof wind deflector & sloped hood
        sl.box((2.52, 1.78, 0.0), (1.62, 1.48, W - 0.18), cab, bevel=0.06),
        sl.box((3.62, 1.49, 0.0), (1.18, 0.96, W - 0.32), cab, bevel=0.06),
        sl.box((2.46, 2.66, 0.0), (1.50, 0.30, W - 0.28), cab, rot=(0, 0, -0.10), bevel=0.04),
        sl.box((4.22, 1.44, 0.0), (0.08, 0.74, W - 0.74), steel, bevel=0.02),  # chrome grille
        sl.box((4.26, 0.68, 0.0), (0.22, 0.30, W + 0.04), steel, bevel=0.02),  # front bumper
        sl.box((3.34, 2.18, 0.0), (0.06, 0.56, W - 0.34), glass, rot=(0, 0, 0.06)),
    ]
    # Vertical box panel ribs
    for k in range(-2, 3):
        for sz in (-1, 1):
            body.append(sl.box((-1.25 + k * 1.15, 2.24, sz * (hw + 0.01)), (0.05, 2.20, 0.03), steel))
    # Side windows, West Coast mirrors with upper/lower steel mounting arms, anchored steps & mudflaps, headlamps, tail & clearance lamps
    for sz in (-1, 1):
        body.append(sl.box((2.55, 2.12, sz * (hw - 0.08)), (1.05, 0.66, 0.05), glass))
        body.append(sl.box((3.00, 2.05, sz * (hw + 0.16)), (0.08, 0.36, 0.10), dark, bevel=0.015))
        body.append(sl.cyl_axis((3.00, 2.24, sz * (hw - 0.11)), (3.00, 2.20, sz * (hw + 0.16)), 0.016, 0.016, steel, seg=8))
        body.append(sl.cyl_axis((3.00, 1.84, sz * (hw - 0.11)), (3.00, 1.90, sz * (hw + 0.16)), 0.016, 0.016, steel, seg=8))
        body.append(sl.box((1.95, 0.54, sz * (hw - 0.12)), (0.55, 0.06, 0.26), steel))
        body.append(sl.box((1.72, 0.80, sz * (hw - 0.16)), (0.05, 0.52, 0.05), steel))
        body.append(sl.box((2.18, 0.80, sz * (hw - 0.16)), (0.05, 0.52, 0.05), steel))
        body.append(sl.box((-3.15, 0.68, sz * (hw - 0.32)), (0.05, 0.72, 0.60), dark))
        body.append(sl.box((4.22, 1.02, sz * (hw - 0.38)), (0.07, 0.18, 0.28), head_m))
        body.append(sl.box((-4.29, 0.90, sz * (hw - 0.34)), (0.07, 0.16, 0.30), tail_m))
        body.append(sl.box((-4.28, 3.36, sz * (hw - 0.18)), (0.07, 0.08, 0.12), amber))
        body.append(sl.box((3.24, 2.66, sz * (hw - 0.45)), (0.08, 0.08, 0.12), amber))
    # 6 grounded commercial tires (2 front singles + 4 rear duals resting at y = 0)
    for wx, wz, tw in (
        (2.75, -hw + 0.18, 0.28), (2.75, hw - 0.18, 0.28),
        (-2.45, -hw + 0.18, 0.26), (-2.45, -hw + 0.48, 0.26),
        (-2.45,  hw - 0.18, 0.26), (-2.45,  hw - 0.48, 0.26),
    ):
        body.extend(sl.wheel_mesh(wx, R, wz, R, tw, tyre, steel, dark, seg=16))

    sl.export_prop('grip-truck', {'Body': ((0, 0, 0), body)}, cam_dir=(1.4, -1.25, 0.48))

def build_all():
    build_cinema_camera()
    build_fresnel_light()
    build_directors_chair()
    build_boom_mic()
    build_clapperboard()
    build_grip_truck()

if __name__ == '__main__':
    build_all()
