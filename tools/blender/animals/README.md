# Blender Animal Models (`assets/models/animals/`)

All `.glb` models in `assets/models/animals/` and their Blender generator scripts in `tools/blender/animals/` are original work created for Kelo-bot-1 and released under **CC0 1.0 Universal (Public Domain)**.

## Coordinate & Pivot Convention
- Built in **real-world metres** (`1.0 m` in GLB = `1.6` world units in-game via `COMPANION_U`, `FARM_U`, `WILD_UPM`).
- Standing on `y = 0` in glTF/Three.js space.
- Named articulated part nodes sit at their real anatomical joint pivots so existing walk, trot, gallop, wag, graze, peck, antler, ear-flick, and wing-flap animations stay intact.

## Regenerating
```bash
blender -b --python tools/blender/animals/build_all.py
```
To also render Cycles preview images:
```bash
KELO_SHOTS=/tmp/animal_previews blender -b --python tools/blender/animals/build_all.py
```
