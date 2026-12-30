# Blender LA Studio Film-Set Equipment Models (`assets/models/studio/`)

Original sculpted low-poly 3D film-production equipment built in headless Blender 4.0 and exported to glTF 2.0 (`.glb`) for the LA Studio Lot (`js/lastudio.js`).

## Licence
All scripts in `tools/blender/studio/` and exported binary models in `assets/models/studio/*.glb` are original project work released under **CC0-1.0** (public domain).

## Models (real-world metres, scaled by `LA_U = 1.6 u/m` in-game)
- `cinema-camera.glb` — Studio cinema camera package (`Body` pivoted at the fluid head): ARRI-style body, matte box, French flag, cinema prime lens with focus gears, dual top magazines, follow-focus wheel, and SDI monitor.
- `fresnel-light.glb` — Studio Fresnel tungsten lamp (`Stand` grounded at `y = 0` and articulated `Head` pivoted at `y = 2.34 m`) with 4 hinged barn doors, U-yoke, and cooling fins.
- `directors-chair.glb` — Classic folding tall Hollywood director's chair (`Body`) with crossed wooden X-legs, brass pivot rivets, canvas seat/backrest, and armrests (`1.18 m` tall).
- `boom-mic.glb` — Telescoping carbon boom pole (`Body`) with locking collars, shockmount bracket, and furry zeppelin blimp windscreen.
- `clapperboard.glb` — Production slate (`Board`, `0.35 m × 0.26 m` with dry-erase grid) and hinged striped clapstick (`ClapArm`, pivoted at the hinge) for animated takes.
- `grip-truck.glb` — 5-ton Hollywood grip & generator truck (`Body`, `8.6 m L × 2.45 m W × 3.45 m H`, grounded on 6 commercial tires at `y = 0`) with paintable `CabPaint` and `StripePaint` materials, jockey boxes, and rear liftgate.

## Rebuilding
```bash
PYTHONDONTWRITEBYTECODE=1 blender -b --python tools/blender/studio/build_all.py
```
Set `KELO_SHOTS=/path/to/dir` to also render Cycles 3/4 preview PNGs.

## Film sets and the hall (`set_*.py`, helpers in `set_lib.py`)
`set_hall.py` -> `hall-stage.glb`, `set_kitchen.py` -> `set-kitchen.glb`, and one each for `set_diner`, `set_forest`, `set_noir`, `set_roxy`, `set_starship`, `set_vault`, `set_indie_star` (-> `set-indie.glb`; boughs and grass: `set_plants.py`); the export runs `shrink.mjs` (16-bit places, 8-bit normals) by itself. Blender's python needs apt `python3-numpy` and `PYTHONPATH=/usr/lib/python3/dist-packages`.
```bash
PYTHONPATH=/usr/lib/python3/dist-packages blender -b -P tools/blender/studio/set_hall.py
```

The backlot's street (helpers in `set_street.py`): `set_coffee`, `set_saloon`, `set_palace`; the rooms for every job: `set_rooms.py -- casting|costume`. A front is 22 m wide, its wall at z = 0 or behind; class `pane` is glass one sees through, `mirror` a mirror.
