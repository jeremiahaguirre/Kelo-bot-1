Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/la-interiors (LA interiors #2) — handoff
main 28bf23d4 merged at e0aa11d. Proof shots and scripts: branch qa-results-la-interiors (qa/la-interiors/, README lists every run).

## Done (all live runs: QA teleport into LA, QA money via walletEarn, item forced; he walked/Kubered and did the rest; 0 page errors)
- Clothing on the current build: laStockTake live (1 take logged), jacket bought 300->236, daylight front shot of it worn (152e69e on qa).
- Pacific Surf live: longboard off the plinth (slots 4->3, 600->180); rental board off the rack, surfed, back (3->3, 600->582) (3abaa5ed on qa).
- c83f2a7: la-clothes/la-shop-stock read Kelo's classic arm sizes (main's KELO_ADULT switch broke the regex).
- 2fc33fe: Blender skateboard (0.80x0.203 m), youth bike helmet, 24in beach cruiser 1.67 m (nodes FrontWheel/RearWheel/Steer/Crank/Frame, pivots as origins); CC0 in assets/LICENSES.md. numpy needed for the glTF exporter: apt-get install -y python3-numpy.
- f96b09e: Surfside Bike & Skate: 4 real cruisers on the outside rack (shop.rackStock in the front group), 6 boards on the wall, 4 helmets on a shelf (new sb-helmet); laRentBike lifts the rack bike (laStockTake), sets it down, walks onto the saddle, keloGroup.attach rides it, gets off, lifts it back (laStockReturn). LA_STOCK_SITS in lahollywood.js for things that sit.
- Bike & Skate live: skateboard k3 off the wall (6->5, 600->515); cruiser rental 600->588, ridden ~190 s, back on the rack (4 of 4) (d48f2e5d on qa).
- 7f7cedef: Bright Byte: real drone/console/watch/speaker/headphones on the demo tables as stock (LA_BB_ID/laBBTableGoods); browse spots moved to the table edge (were 2 m from the reach point); phones now on a table, not the wall. NOT yet live-proven.
- tests/la-shop-stock.test.js 9/9 (Bike & Skate and Bright Byte cases fail on the old code); test:affected 11 files passed.

## Next
1. Bright Byte live proof (qa shop.cjs: `node shop.cjs <_site> bb 8978 balanced bb-drone brightByte visit`), then Casa Luz and Star Lane the same way (models exist: lantern, terracotta-planter, throw-blanket, rug, snow-globe, star-magnet, mug, clapperboard, postcards, hanger-tee; a ceramic vase for cl-vase must be made).
2. Studio offices/costume (js/lastudio.js).
3. Old-save check on the final branch (kelo-live-check), report, wait.

## Open
- Ledger lines not printed in these runs (shop.cjs printed the two OLDEST entries; ledger is newest first; fixed in the qa copy to slice(0,3)); balances prove the wallet spend.
- Indoor front-camera shots land behind fixtures/walls (blank or washed by sun bloom); outdoor ones are fine.
- Cruiser wheels are named nodes but not turned while riding; riding pose vs the 0.80 m saddle (seatY 0.77*U) not checked in a close shot.
- "Practising riding the bike" runs during LA trips after laTripTeleport (LA life machine).
- Kuber car headlight: LA life machine.
Commands: npm run test:affected; node --test tests/la-shop-stock.test.js tests/la-clothes.test.js tests/la-car-lights.test.js; npm run build:site; qa scripts on qa-results-la-interiors (shop.cjs, run2.sh, tryon.cjs).
