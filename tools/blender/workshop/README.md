# Workshop models (Blender)

`north_building.py` (the building and its one-storey bay at the back) builds `assets/models/workshop/north_building.glb` in headless Blender 4.x from the game's own
sizes (`north_building.json`, written by `north_building_spec.cjs` from js/workshopbuilding.js and js/workshopnorth.js):

    node tools/blender/workshop/north_building_spec.cjs
    blender -b --python tools/blender/workshop/north_building.py

The glTF exporter needs numpy in Blender's Python; if it is missing, install it outside the repo for that Python
version (e.g. `pip install --target=<scratch>/bpylib --python-version 3.12 --only-binary=:all: "numpy<2.1"`) and run
Blender with `PYTHONPATH=<scratch>/bpylib`.

Pieces are top-level Empties `<group>__<name>`; `_solid` pieces are colliders (js/workshopnorth.js northGlbColliders).
The lift car is the Empty `lift_car`. tests/north-building-glb.test.js measures the file against the game. Original
work, CC0 (see `assets/LICENSES.md`).
