---
name: kelo-blender-model
description: Make or replace any Kelo-1 object as a real-size Blender model (building, vehicle, item, plant, structure, prop, light fixture) with colliders from its bounds and a measuring test. Use whenever an object is added, resized or replaced.
---
# Kelo-1 Blender model (GEMINI.md section 3 "Blender rules")

1. Real size: find a published spec for the real object (state the source; mark estimates "est."). Scale 1.6 game units per metre.
2. Script, not hand edits: `tools/blender/<category>/<name>.py` rebuilds it headless (`blender -b -P <script>`); output GLB to `assets/models/<category>/<name>.glb`. Look at existing scripts in tools/blender/ first and reuse their helpers.
3. Moving parts are named nodes (doors, wheels, arms, buckets, lids). Build stages are modelled when the object is built by Kelo. Doors and openings at real size.
4. Wire it in the way the category already does (e.g. REAL_MODELS in js/realmodels.js, or the category's loader); the old procedural mesh stays only as a fallback if the GLB fails to load.
5. Colliders and footprints come from the loaded model's bounds (or an exported collision mesh), never a separately typed rectangle. Walk/drive grids, obstacles and door spots move with it.
6. It rests on the rendered surface: measure base/wheel/foot height vs the drawn ground; the gap must be about 0.
7. License: own work recorded as CC0 in assets/LICENSES.md. Outside assets only if permissively licensed and shipped locally.
8. Test (fails without the change): size vs spec, collider vs model bounds, ground gap, clearances (Kelo through doors, seats, cabs). Old saves still load (positions inside changed buildings migrate).
9. Show it: one screenshot at deviceScaleFactor 1 for yourself; for Jeremiah, before/after shots at 2.
