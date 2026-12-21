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

## LA interiors #3 (fix/la-interiors), 2026-12-16
shop.cjs now: camera placed from the subject outward and stopped 0.3 short of the first wall/fixture (raycast; turned round him if blocked), frame drawn straight to the canvas (no post: no bloom); ledger printed newest first (slice 0..3). QA set-up as before (laTripTeleport, walletEarn 300+300, item forced).
- Bright Byte (7f7cede build): bb-drone slots 7 -> 6, 600 -> 471, ledger newest "-129 Pocket camera drone (Bright Byte)". 0 page errors. bb-1-display-after-take.png (inside, table with the gap).
- Casa Luz (7b004e0 build): cl-vase slots 18 -> 17, 600 -> 562, ledger newest "-38 Hand-painted tile vase (Casa Luz)" (Blender ceramic-vase.glb). 0 page errors. cl-1-display-after-take.png.
- Star Lane (7b004e0 build): sl-globe slots 16 -> 15, 600 -> 586, ledger newest "-14 LA snow globe (Star Lane Souvenirs)". 0 page errors. sl-1-display-after-take.png. Seen: right after the take the globe is drawn at his head height, then below his fist while walking (hand-off hold, not investigated).
- Cruiser (sbr, 0d21e20 build): rental 600 -> 588, newest "-12 Beach cruiser rental (Surfside)", rack 4 of 4 after. Spin: r 0.305 m, turned = distance/r exactly, but distance negative (rode it backwards; sbr-ride-side.png). sbr2 (18ab48e): distance +0.49 m, still facing the rear in sbr2-ride-side.png; pelvis below the saddle top by 0.31-0.34 m (lowest point of his upper body; metric not fully trusted). sbr3 (87290e0): see sbr3.log.
- Studio costume (c0f25a1 build, laMakeup called directly with the first role whose costume has 2+ worn pieces): cap and scarf taken off the costume shelves (from: the shelf piece) and put on (to: his head) one by one, stage list grows cap -> cap,scarf(+blush at the mirror); laCostumeReturn: each lifted off his head and laid back, 0 left on, 0 shelf pieces hidden. 0 page errors. st-costume-2-wearing.png (cap, scarf, blush; shelves inside).
- sbr4 (87290e0): faces the front wheel (dot 0.999), rolled +17.67 m, wheels turned 57.93 rad = distance/r, crank 28.97 rad (1/2). Saddle: lowest point of his upper body 0.19 m below the saddle top, 0.21 m behind its middle; legs in the walk stride (sbr4-ride-side.png). Saddle height still open.

## LA interiors #4 (fix/la-interiors), 2026-12-16/21
shop.cjs adds modes makeup (role index, costume index), audition, a 60 ms globe sampler after the take, NOSHOT=1 (the shots block the page ~12 s, so samples taken with shots are frozen frames).
- Ledger reruns (newest line, 0 page errors each): ps-buy -420 "Pacific Surf Co. longboard (Pacific Surf Co.)" slots 4->3; ps-rent -18 "Surfboard rental (Pacific Surf Co.)" 3->3 after return; sb-skate -85 "Surfside skateboard (Surfside Bike & Skate Rental)" 6->5; sb-rent -12 "Beach cruiser rental (Surfside)" 4->4.
- mk-roxy (roxy, top hat/bow-tie/star/blush): star taken off the sticker sheet and put on; brush taken, dipped, on each cheek, put back; after: wipe from the pack over each cheek (blush off), star back on the sheet; costume back; 0 errors.
- mk-ship (starship, visor/badge): both taken off the counter and put on, then laid back; office models all GLB (board, 3 waiting chairs, table, camcorder); 0 errors. mk-ship-mk-face.png.
- au: his notice unpinned (au-au-1-unpinned.png), laid on the casting table: 0.74 m, flat (rot -1.57), in the room group; booked cafe_extra; 0 errors. (That run's chairs were stand-ins; fixed in 3c2747f, seen loaded in mk-ship.)
- bb/cl retakes: front shots no longer blocked (bb -129, cl -38, 0 errors). cl-2-holding-front.png shows the vase beside him at knee height, not in his hands (same hold issue as the globe).
- sl3 (globe, NOSHOT): 0.48 s on the shelf 1.27 m up; 2.25 s attached but still 1.23 m up and 0.71 m from his right hand while he already walks; from 3.6 s centred 3.5 cm from the hand pivot, half below it. -14 ledger line, 0 errors.

## LA interiors #5 (fix/la-interiors 5614c6a..)
- Hold (5614c6a): sl5n (NOSHOT, globe): attached at 1.96 s with walk 0 (he waits); walking samples palm gap 0-0.8 cm (old: walking at 2.25 s with the globe 0.71 m off). sl6 "held" palmGap 0 cm, sl6-3-held-front.png globe in his right fist. cl6 vase "held" palmGap 0 cm, cl6-3-held-front.png. -14 / -38 ledger lines, 0 page errors.
- Cruiser: rb2 full rent/ride/return 0 page errors, bike back on the rack (4 slots), -12. rb3 (after the hip-column seat fix): saddle top 0.800 m above the ground, seatGap 0.0 cm, hips over the saddle middle 0.0 cm, palms 1.5 cm from the grips, feet 0/0 cm at that frame; rb3-ride-side.png. The old gap_m/pelvisFromSaddleXZ fields measure the head tube top (the frame's highest point) and counted the arm-held drill: ignore them, use saddleTop_m/seatGap_cm.
- Kuber night (kuber.cjs, drawn from the canvas: no page UI): light on the car, intensity 900, level 1, 36 lights, beam pool on the road ahead; kuber-night-*.png, 0 page errors.
- shop.cjs: teleport retried until he is free; "held" shots once the pick-up has finished; saddle/seat measure. NOSHOT for clean samples.
- Cruiser with the seat post (f6fbdde + crank-in-pose fix): rb4 (crank turned after his pose) feet worst 16.9 cm at ~3 fps; rb5 after the fix: ride-frames 17 frames over 6 s, feetWorst 0.59 cm, seat gap 0.1 cm, saddle 0.67 m, palms 1.5 cm; full rent/adjust/ride/adjust back/return, rack 4, -12, 0 page errors. rb5-ride-side.png (seated, foot on the low pedal), rb5-adjust-saddle.png (his hand on the saddle not clearly visible: unverified).
- Old save (oldsave.cjs): main build save (wallet 777, LA unlocked, 17 keys) loads on b27cf37 with 0 page errors.
