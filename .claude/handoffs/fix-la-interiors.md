Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/la-interiors (LA interiors #5) — handoff
Head: 4cda1ba + this handoff. origin/main merged at b27cf37. Reported "ready" to the coordinator. Proofs: qa-results-la-interiors e8267a6 (qa/la-interiors/, README "LA interiors #5").

## Done
- 5614c6a hold: js/kelo-handoff.js keloHandoffBusy holds him until the pick-up ease ends; js/animations.js keloHoldInHands small branch puts the thing against his right palm, level with it. tests/kelo-hold-grip.test.js palm gap max 0.47 cm over 551 walking frames (old code 9.9 cm). Live: globe 0-0.8 cm walking (was 0.71 m), vase 0 cm, sl6/cl6-3-held-front.png, 0 errors.
- Cruiser (coordinator option a): beach-cruiser.py SeatPost node (0.67-0.86 m est., exported 0.80, seat tube ends 0.56 m); js/lahollywood.js LA_MOVING_NODE has SeatPost; js/lacoast.js laCruiseSetPost/laCruiseAdjust (he lowers to LA_CRUISE.fit 0.67 before riding, back to 0.80 before the rack), laCruiseMount/laCruisePose (after keloClipEndFrame: seat, grips, pedal IK, crank turned inside the pose), laCruiseRide (bike carries him, not tripWalk).
- tests/la-cruiser-ride.test.js 4/4: feet worst 0.94 cm (60 and 3 fps), seat gap 0.03 cm, palms 1.5 cm, at 0.80 m feet 15.1 cm; la-shop-stock seat post node/tube/range. Live rb5: saddle 0.67, seat 0.1 cm, feet 0.59 cm, palms 1.5, rent/ride/return 0 errors, -12, rack 4.
- Kuber night: kuber.cjs draws from the canvas (no UI): light on the car (900), beam ahead; kuber-night-*.png.
- Gates on b27cf37: syntax ok, no dup names, npm test 1597/0 fail/8 skipped (1605), build:site/web ok, smoke 0 errors, old save from main loads (wallet 777, LA unlocked, 0 errors).

## Next
1. Wait for the coordinator's merge decision; nothing else assigned.
2. Optional: prove his right hand is on the saddle while it slides (js/lacoast.js laCruiseAdjust uses setKeloReach; measure palm-to-laCruiseSaddle during "Setting the saddle to my height").

## Open findings
- Hand on the saddle during the adjust: not measured; rb5-adjust-saddle.png does not show it clearly.
- The 0.67-0.86 m post range and the 0.56 m seat tube top are estimates (no published min saddle height found; Electra 24 in seat tube 45.3 cm per Calgary Cycle listing).
- Old save had no builds, so builds carrying over was not checked.
- Free will still runs during QA (teleport waits up to 10 min for him to be free).

Commands: npm run test:affected; node --test tests/la-cruiser-ride.test.js tests/kelo-hold-grip.test.js tests/la-shop-stock.test.js; blender -b -P tools/blender/items/models/beach-cruiser.py (needs apt-get install -y python3-numpy); KELO_SITE_DIR=<dir> npm run build:site; node qa/la-interiors/shop.cjs <site> <tag> <port> balanced sb-rental bikeRental rentbike (qa branch; prints ride-frames); node qa/la-interiors/kuber.cjs <site> (PORT env); node qa/la-interiors/oldsave.cjs <mainSite> <ourSite>.
