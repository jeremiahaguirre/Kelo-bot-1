Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 3; main f6379602 merged at 9864a2d5)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to coordinator session_014qc4kKzQXFKHik55Z8pNjP.
Proofs -> branch qa-results-workshop (qa/workshop-audit/north-lift-stair-2026-12-15, db75b9c4).

## Done this round
- 18f146e1 lift 20,000 kg (Jeremiah: "The lift should take 20tons"), Lödige OLYMPUS class (lodige.com via search:
  loads to 20,000 kg, 0.15-0.6 m/s, cabin widths 2-8 m; car sizes not published, ours). NORTH_BUILDING.lift
  { x -9.5, z -15.9, w 6.6, d 7.4, mps 0.4, carH 3.0, cw 0.5 }: car 3.75 m deep (forklift 2.01 m + 1.2 m pallet
  drives straight in) x 4.5 m x 3.0 m clear. Rails N/S, drive on top + counterweight are an assumption (no sheet).
  GM-2-5AX does NOT fit (3.48 m tall > 3.0 m; 5.74 m > 4.5 m); stays on floor 1. Lift aisle now x -2.075 w 8.25.
  Deck check: decks assumed to EN 1991-1-1 FL3 (Qk 63 kN/axle, from a secondary copy); worst case whole forklift
  + rated 2 t + Kelo on one axle = 53 kN < 63 kN (tests/north-rows.test.js).
- a95dcb56 NW stair floors 1-4 (northStairGeom/northStairPath/buildNorthStair, js/workshopnorth.js): stair d 7.2 -> 7.6;
  risers 0.221 m (2x10, floor 1's 4.43 m) / 0.222 m (2x9), treads 0.28, 1.1 m flights and landings; decks open over
  it; colliders northStairCircles (world + indoor walk). wnChangeFloor: stair for one floor (wnTakeStair), lift for
  more (wnRideLift). tests/north-stair.test.js 5/5 (walk 1->4 and 4->1 on the treads, 2.0 m headroom, clear of all).
- 214e3d41 Blender model tools/blender/workshop/north_building.py -> assets/models/workshop/north_building.glb
  (130 KB, 1944 tris, 16.66 x 16.5 x 25.1 m): walls with door/window openings, decks 2-4, columns, lift__* parts,
  moving lift_car (platform/posts/roof), stair. Sizes from the game (north_building_spec.cjs -> .json).
  northApplyGlb swaps it in (game materials per wall side and deck, so fades work); roof, glazing, signs stay drawn.
  Colliders from "_solid" bounds (northGlbColliders) replace the drawn ones (walls padded to 0.6). Test
  tests/north-building-glb.test.js 6/6. Live: applied, 29/29 colliders from the model, 0 page errors.
- Old save from main (f6379602) loads: wallet, pallets (A1, old lift landing), forklift kept; 0 page errors.
- npm run test:affected: 19/19 files pass at 214e3d41. build:site OK (54.1 MB). Full npm test not run.

## Next
1. Forklift up the lift to a floor-4 router P/D through door 4 (one live proof): js/forklift.js
   forkliftNorthBuildingPlan (~line 905) refuses floor != 1. Add legs: floor-1 lift aisle -> into the car (heading
   west, x car.x0..x1) -> ride (cab, js/workshopnorth.js wnRideCab) -> out onto floor 4's lift aisle -> R1..R5 P/D;
   floor-4 hit test needs floor-4 obstacles (northMachinesOn(4) circles, columns, shaft walls, stair), not
   forkliftWorldHit (floor-1 world). Then one live floor-4 job (e.g. SLS) via harness north-jobs-2026-12-15/slsrun3.js.
2. Live stair walk in the game (wnTakeStair), only unit-tested so far. 3. GEMINI.md/tasks.md paperwork after 1.
## Open findings
- Lift drive type, car sizes, deck FL3 rating: assumptions (marked in code). Lödige pages blocked (DNS) here.
- Stair stringer/handrail look checked only in one night screenshot (glb-lift-stair.png); no daylight shot.
- Blender export needs numpy for Blender's Python 3.12 (README there). Earlier: router sizes est.; A4 false not traced.

## Commands: git fetch origin && git merge origin/main; npm ci; npm run test:affected
node --test tests/north-{rows,stair,building-glb}.test.js; live: qa-results-workshop .../north-lift-stair-2026-12-15/{glblook,oldsave}.js
