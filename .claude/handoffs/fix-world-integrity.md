Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/world-integrity (draft PR #153); main 2ac3cc4-merge (main incl. perf-camera c28db7b) merged in
## Done this round (pushed)
- 4fa9d3d Ground as drawn: js/scene.js groundDrawnAt(x,z) = island mesh/floors, ground tiles, north patch read from its
  own 1.5 u cells (groundGridHeightAt; was the curve, up to 10.5 cm off), addWalkSurface floors (north sheds' floor 12 cm
  + plinth 8 cm, js/workshopnorth.js wnShed), roads. keloFloorAt = it + ice; vehicles.js vehicleGroundY, riding y, pitch
  use it. Live gap (2 u grid, 7678 pts): >5 cm 14 -> 2. tests/ground-drawn.test.js 3/3.
- ef258a8 Street lamps (js/roads.js updateValleyStreetLights): lamp keeps its light, 0.5 s eased fade, 8 u hysteresis,
  never moved while lit. tests/street-light-jitter.test.js (old 394/s & 172/s, now <64/s). Live night: 30/s max, 0 moves.
- e6ccdd8 Seams: outer tiles' seam band >= one vertex step (outerLandsHeightAt); far-level trench along the north patch
  east edge 6.25 u deep (live) -> within 0.4. tests/ground-seams.test.js (old 6.33).
- Seams scan (0.5 u grid x -80..140, z -190..50): no holes inside the valley ground (only past the map edge z=40.5), so
  the black block is not a ground hole. Floating-object part flagged 152, almost all parts on posts (noisy, not a result).
- No-snap soak ONCE, local trial (main 97f718d + vehicles2 a19e8eb + no-snap 5b49a2a; conflicts in farm/roadworks/
  vehicles/welding resolved locally, driveVehicle hunk kept vehicles2's), 60 min WARP 10, 2 game days, 0 page errors:
  Kelo set-jumps 27 (max 16.6 u, driveVehicle mount at start), per-frame kelo-jump 1 (5.4 u); vehicle set-jumps 9
  (max 58.6 u: e-scooter, driveVehicle via practiseSkill). Main baseline was 376.9 u.
## Next (in order)
1. Island mesh 22 cm under the analytical ground at (1,-37) (2 pts): find why the mesh lags (refreshTerrainAround?).
2. Shop-front concrete step at (-1.8,5.61): 0.178 top over road -0.014 (front__bld_concrete) - buildings machine's model;
   ask coordinator whether to register it with addWalkSurface. Crane rail by geometry: not done.
3. Floating-object scan needs a better rule (whole placed objects, not parts): scratchpad script was seams.cjs (lost).
4. Pre-existing failure on this branch (fails without my commits): tests/station-platform-walk.test.js ramp.hd (kelo/buildings).
## Open / unverified
- Vehicles now step 13 cm onto curbs in one frame (they follow groundDrawnAt like Kelo); not seen live.
- Far levels within 25 u of an island/patch edge sink only 0.4 under the cover; a pit near an edge seen from 120+ u unchecked.
- North-shed corner boxes at 0.25/0.182 (items on the floor) not walk surfaces.
## Commands
- `node --test tests/ground-drawn.test.js tests/ground-seams.test.js tests/street-light-jitter.test.js tests/kelo-feet-surface.test.js`
- Soak: `ROOT=<site> PORT=8970 SEED=42 REAL_MIN=60 HIDE_EVERY_MIN=12 HIDE_MIN=3 OUT=x.json node scripts/soak/soak-world.cjs`
- Live scripts on scripts/soak/boot.cjs; `npm ci` first (three 0.187).
