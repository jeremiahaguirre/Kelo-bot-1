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
