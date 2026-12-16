# Vehicle and machinery models (Blender)

Each `<name>.py` here builds `assets/models/vehicles/<name>.glb` in headless Blender 4.0:

    blender -b --python tools/blender/vehicles/<name>.py

`vkit.py` is the shared kit (game frame: x forward, y up, z right, in metres; 1.6 game units a metre).
`js/vehicleglb.js` shows each file over the game's drawn model; the comment at the top of each script says
which drawn model it matches, its pivots, and where its real sizes come from. Everything here is original
work, CC0 (see `assets/LICENSES.md`).

## The ultralight (staged build)

`ultralight.py` reads `ultralight_parts.json`: every piece of the drawn airplane (js/buildmodels.js
ultralightModel), per sub-assembly in build order, with its transform and geometry. When the drawn model
changes, read it again with the game served locally (`python3 -m http.server 8765` in the repository) and
Playwright installed:

    node tools/blender/vehicles/dump_ultralight.js tools/blender/vehicles/ultralight_parts.json

then run `ultralight.py`. js/vehicleglb.js refuses the file (and keeps the drawn airplane) if any
sub-assembly's piece count or any piece's position no longer matches.

## The snowmobile: how Kelo-1 mounts it (straddling, no cab)
Marks in `snowmobile.py` (metres, game frame: +x forward, +y up, +z the driver's right):
- `mark_step_1` (-0.35, 0.3125, -0.40): the left running board, beside the saddle: the one step he gets on by. It is
  on -z of `mark_hpoint`, so js/kelo-cab.js (`C.side`) boards him from the left, as riders do.
- `mark_hpoint` (-0.30, 0.79, 0): on the saddle's centreline, 0.10 m over the cushion (0.69 m), 0.48 m over the boards.
- `mark_foot_L` / `mark_foot_R` (0.05, 0.3125, -/+0.40): the running boards' foot wells, 0.80 m apart, either side of
  the 0.46-0.48 m saddle and tunnel: he sits astride, one foot on each board. They stand in for pedals (js/kelo-cab.js
  `foot_*`: the left and right foot targets; there is no throttle or brake pedal).
- `mark_grip_L` / `mark_grip_R` (z -/+0.33), `mark_throttle` (right thumb) and `mark_brake` (left lever): under
  `ctl_handlebar` (pivot 0.22, 1.02, 0), so the hands turn with the bars.
- `mark_eye` (-0.23, 1.51, 0).
So the mount is: stand on the left board at `step_1`, sit down to `hpoint` with the right leg over the saddle, the
right foot to `foot_R`, the left to `foot_L`, hands to the grips. Whether the boarding clip swings the leg over the
saddle (rather than through it) is fix/std-blender-kelo's to check; the marks were not changed here.
