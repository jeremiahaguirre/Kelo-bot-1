# Blender LA Vehicle Models (`assets/models/la-vehicles/`)

All `.glb` models in `assets/models/la-vehicles/` and their Blender generator scripts in `tools/blender/la-vehicles/` are original work created for Kelo-bot-1 and released under **CC0 1.0 Universal (Public Domain)**.

## Coordinate & Material Convention
- Built in **real-world metres** (`1.0 m` in GLB = `1.6` world units in-game via `LA_U`), facing `+X`, standing on `y = 0`.
- Paintable body materials use canonical names (`CarPaint`, `BusPaint`, `BusStripe`, `TruckPaint`, `ServingGlow`) so `js/lamotors.js` binds each vehicle's real runtime paint + `hvGrime` weathering and night-lit serving window material dynamically.
- Street sedans & pickups keep `js/lamotors.js` spinning/steering wheels (`laCarWheels`) and live brake/indicator lamps (`laCarLamps`).

## Regenerating
```bash
PYTHONDONTWRITEBYTECODE=1 blender -b --python tools/blender/la-vehicles/build_all.py
```
