Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/la-interiors (LA interiors #1) — handoff
Branch from origin/main 97e9355. Proof shots: branch qa-results-la-interiors (qa/la-interiors/).

## Done
- f2c6d2e, 485b913: car lights (js/latraffic.js laCarSpotPool/laCarSpotPlan/laCarLightsTick): no ConeGeometry beams; a fixed pool of SpotLights (LA_CAR_SPOTS fast 1 / balanced 3 / high 5) parented to the nearest cars, faded out before moving (margin 1.2x+12 u, no swap-back), road light pools + red tail glow (additive ground decals) on the rest, brake lens brighter at night. tests/la-car-lights.test.js 6/6 (0/6 on main). Live night: car behind lights the car ahead; lights in view 9->12, traffic cones 18->0, shader programs +6 vs +5 over 15 s (no rebuilds from hand-over), SwiftShader frame 549 vs 534 ms (noise). Real-GPU frame time NOT measured.
- 5d0766b, d2c7f2f: Sunset Threads (js/lahollywood.js laSunsetLayout, laGarmentStock, ST_TOPS; js/lashops.js laShopTryOn, laTopMeshes, laTrying). Blender: tools/blender/items/models/hanger-tee.py, hanger-jacket.py (+ garment_lib.py), youth L on 14 in hangers, CC0. Booths: 1.3 m doorways, curtains (named curtain-k), mirror, hook at 1.3 m. Wear slot 'top' built on keloBody/keloLeftArm/keloLeftElbow from lashops.js (no rig file edited). tests/la-clothes.test.js 6/6. Live (Kelo walked/Kubered there himself; item and buy/put-back forced by the script; QA money via walletEarn): buy 300->236, ledger "Blue denim jacket (Sunset Threads) -64", wearing.top set; put-back: no charge, "Back on the rack"; 0 page errors.
- fb0e4a9: Pacific Surf (js/lacoast.js laBeachSurf): surfboard/boogie/wetsuit/tee/wax real models as stock; generic laStockTake/laStockReturn (lahollywood.js) used by laShopVisit (takes the very one on show) and the surfboard rental (rack right of counter). tests/la-shop-stock.test.js 3/3 (buildShop() runs any shop builder in the harness). NOT yet proven live.

## Next (coordinator-approved order)
1. Live proof of Pacific Surf buy + rental (qa script: scratchpad tryon.cjs pattern: ensureLaLoaded, laSetUnlocked, laLife=async()=>{}, laTripTeleport, laGoTo, laShopVisit(id, want)).
2. Surfside Bike & Skate (js/lacoast.js:~1330 laBeachBike): near-empty; real bikes/helmets/skateboards (items/ has none for bikes: make in Blender), stock + test case in tests/la-shop-stock.test.js.
3. Bright Byte, Casa Luz, Star Lane (js/lahollywood.js): replace laProducts/laShelfWallM boxes with real item GLBs (tools/blender/items/models has headphones, smartwatch, game-console, mug, snow-globe, postcards, terracotta-planter, rug, lantern...), stock slots per catalog id.
4. Studio offices/costume (js/lastudio.js) after the shops.
5. Old-save check on the final branch (kelo-live-check), report, wait.

## Open
- The live clothing proofs ran on a build from before laStockTake; the shared take (laStockTake, laShopVisit) is unit-tested only, not yet live.
- Live: 3 runs (jacket buy, tee put-back, cream tee buy 300->278) all 0 page errors; shots on qa-results-la-interiors. A clear FRONT shot of the garment on his body is still missing (camera placement in tryon.cjs failed: black/lamp-washed); fix the camera and retake.
- Kuber car (js/lalife.js, LA life machine) has no headlight light; not touched.
- "Practising riding the bike" status during an LA walk after laTripTeleport: passed to the LA life machine.
Commands: npm run test:affected; node --test tests/la-car-lights.test.js tests/la-clothes.test.js tests/la-shop-stock.test.js; npm run build:site && npm run smoke.
