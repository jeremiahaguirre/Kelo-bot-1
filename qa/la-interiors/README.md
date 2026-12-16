# LA interiors live proofs (fix/la-interiors)
- before-behind.png / after-behind.png: night, a car behind another (main: camera inside a cone beam; branch: headlights light the road and the back of the car ahead, red tail glow). Counts in runs.log (lights 9->12, traffic cones 18->0).
- buy-1-carry.png: real denim jackets on a round rack. buy-2-trying.png: Kelo in a booth, hanger on the hook, mirror, denim sleeve on his arm. buy-3-paid.png: wearing it out (from behind).
- runs.log: buy (jacket, 300->236, ledger line), back (tee hung back, no charge), tee (cream tee, 300->278), all 0 page errors. Item and buy/put-back chosen by the script; he walked/took a Kuber there himself.
- Missing: a clear front shot of the garment on his body (camera placement failed in the last run).

## Clothing on the current build (fix/la-interiors e0aa11d = main 28bf23d4 merged), 2026-12-16
- tryon.cjs cl2 (QA: laTripTeleport into LA, he took a Kuber and walked to Sunset Threads himself; item forced to st-jacket-denim; QA money 300 via walletEarn).
- laStockTake ran live (wrapped and logged): 1 take, st-jacket-denim, the hanger jacket model lifted from the rack.
- Tried on in the booth, bought: 300 -> 236, ledger "Blue denim jacket (Sunset Threads) -64", worn out. 0 page errors.
- clothes-current-front-wearing.png: front, daylight, outside the shop, jacket on his body. clothes-current-carry.png: carrying it off the rack.
- Not fixed: indoor front camera shots still land behind fixtures/walls (black/blank); the outdoor front shot is the proof.

## Pacific Surf Co. live (fix/la-interiors f96b09e build), 2026-12-16
- shop.cjs (QA: laTripTeleport into LA, walletEarn 300+300 QA money, laGoTo then laShopVisit('pacificSurf','ps-board'); laRentSurfboard for the rental). Free will was not fully paused: "Practising riding the bike" ran on the way (known, LA life machine).
- Buy: he took the pink longboard (slot k 2) off the plinth through laStockTake; free ps-board slots 4 -> 3; balance 600 -> 180 (420). ps-buy-1-display-after-take.png shows the gap on the plinth. 0 page errors.
- Rental: board k 5 off the rental rack (ps-rent-1/-2 show 2 of 3 left), balance 600 -> 582 (18), paddled out, surfed, brought it back: free ps-rental slots 3 before, 3 after. 0 page errors.
- Not verified in these runs: the ledger lines (the script printed the two oldest entries; the ledger is newest first). Indoor shots of him holding the board came out blank/washed (camera); not fixed.

## Surfside Bike & Skate live (fix/la-interiors f96b09e build), 2026-12-16
- shop.cjs, same QA set-up as Pacific Surf (teleport into LA, QA money 600, laGoTo/laShopVisit('bikeRental','sb-skate'); laRentBike for the rental).
- Skateboard: he took board k 3 off the board wall (laStockTake), free sb-skate 6 -> 5, balance 600 -> 515 (85). sb-skate-1 shows the boards on the wall (wheels out) and the helmet shelf. 0 page errors.
- Cruiser rental: paid 600 -> 588 (12), lifted rack bike k 2 out (sb-rent-1: the gap on the rack), set it down, rode it on the bike path (~190 s, the bike a child of Kelo), got off, lifted it back: free sb-rental 4 after (of 4). 0 page errors.
- Not verified: ledger lines (balances only), wheel spin (the wheels are named nodes but not turned yet), the riding pose against the new 0.80 m saddle (no close shot of him on the bike).
