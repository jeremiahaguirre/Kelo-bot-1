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

## Next: cranes (coordinator 19:17, Jeremiah verbatim: "the heavy-lift cranes in the workshop should have controls
## and only move when Kelo is using them. Also the crane slide bars slide out past the walls") - before items 4-5
- workshopbuilding.js:746-770 (10 T high bay): wsFrameHook moves the bridge on sin*2.2 when isBuilding or any job
  runs; bridge travels across its own runways, girders poke through end walls. :1372-1396 hangar 20 T same. Also
  workshopnorth.js:382 big hangar crane. Do: bridge ALONG runways, trolley along bridge, hook up/down, all clamped to
  end stops inside the inner walls; pendant/radio control (named mesh, parked at a holder); moves only while Kelo
  operates it in a job that uses it (walks to the control, real load positions, parks, returns it). Kelo pose changes:
  existing hold/carry API, or send the exact diff to the coordinator. Fail-first tests: still when not operated;
  travel within rails/walls. Live shots on qa-results-workshop. Not started.
- world-integrity clip scan (fix/world-integrity 3523442, scripts/soak/clip-scan.cjs) heights over drawn ground:
  crane rail 0x8f8f8a 19.4x0.3x0.3 x23.5-42.8 z0-0.3: 0.10; floor slab 0xb9bab5 42.9x0.35x33.6 x22-45.8 z-29.8..-4:
  0.12; floor 18.4x0.16x28.13 x45-60.5 z-25.8..-15.3: 0.12; 0xb9bab5 32.4x13.61x39.8 x51-56.5 z-48..-40: 0.03-0.05;
  0x8f8f8a 24.6x0.38x17.6 x39.3-44.3 z-25.3..-25: 0.067. Feeds item 4.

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
