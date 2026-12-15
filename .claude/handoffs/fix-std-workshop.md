Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 7; main merged at 9929fbc: plant + town lights)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs -> qa-results-workshop (round 7: qa/workshop-audit/visit-r7-2026-12-15, README has the numbers).

## Done this round
- 01c8a79 + 3260f0c Visit the Workshop (js/shopvisit.js, css/style.css): SV_BLDS + SV_AREAS grouped by building;
  north building floors are visit floors 11-14 (SV_NB + n; svFloorY/svFloorOfY(y,x,z)/svGeoNorth); its stair zones
  (landing west half up, east half down), the 20 t lift landing + panel (svRenderLift), machines (svMachineSite,
  wnModels boxes), a 'nlift' card; cutaway (svNorthCutaway: decks above see-through, upper machines hidden, lamp).
  Hall/big hangar entries moved here from workshopnorth.js (were pushed there). Notes from registries (svAreaNote).
  Fixed old visit bugs: floor-2 walkway bridge and floor-3 stair landing were fenced by Kelo's edge circles (visitor
  crossings only); f3 start was on the drying rack; one big step per slow frame stalled at walls (now <= 0.2 u steps);
  vehicles outside the walls blocked you. Phone: chooser below the stats card, scrolls.
- 8d98ff8 heavy parts (js/machines.js wsKeepHeavyInPlace, wsMadeSince, wsPalletAtEnd): a heavy upper-floor part
  leaves state.unstoredItems at once -> workshopState().kept (+ .upstairs while on the P/D pallet); never on the
  hand-carried Storehouse run. wsCollectCycle: SLS (heavy by its PA12 powder) gets the pallet line and forklift down.
  PolyJet is not heavy (cartridges): its part goes down the stair in his hands, as before.
- Tests: shopvisit-areas 5/5 (0/5 old), north-heavy-keep 2/2 (0/2 old); test:affected 29/29 files.

## Live (built site, SwiftShader ~1-2 fps)
- Every option lands on its floor and area, eye 1.55, free spot; lists match; north stair up 11->12 and down,
  lift panel "1234" on the N1 landing, ride to N4; Workshop f3 stair down to f2; Laguna card; phone 390 px chooser
  and HUD fit (doc width 390); 0 page errors desktop and phone. Old save: not checked (no saved-state change).

## Not done (queue items 4-5)
- 4: addWalkSurface is not in main or this branch (fix/world-integrity). Not measured whether he walks on the
  Workshop floor1/plinth (~503-505), hangar (~1208), garage wing (~1091) outside indoorTrip; hangar item (59.5,-22)
  22 cm up and floor markings 13 cm: not done.
- 5: dock line and lift walk surface: not measured.
- Old downWait parts from saves before 8d98ff8 may still sit in unstoredItems (no migration).
- MAIN BUG (not my files): storehouse.js:469 GLB roof in cutawayRoofMeshes -> basements.js opacity TypeError.
## Commands
npm ci; npm run test:affected; npm run build:site
live: KELO_ROOT=$PWD/_site node <qa>/visit-r7-2026-12-15/visit.cjs <outdir>  (ONLY=1: stairs and lift only)
