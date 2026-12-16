Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/la-interiors (LA interiors #3) — handoff
Head: see `git log -1 origin/fix/la-interiors` (87290e0 + this handoff). main cf69653 merged at ed80ebc (GEMINI.md only). Proofs/scripts: branch qa-results-la-interiors (qa/la-interiors/, README section "LA interiors #3", e400716).

## Done (live runs: QA laTripTeleport into LA, walletEarn 300+300, item forced; he walked/Kubered and did the rest; newest ledger line printed)
- Bright Byte live (7f7cede build): bb-drone 7 -> 6, 600 -> 471, newest "-129 Pocket camera drone (Bright Byte)", 0 page errors.
- 29e0348: Blender ceramic-vase.glb 0.164x0.160x0.260 m (est. 10 in Talavera vase), CC0, in REAL_MODELS ahead of the vase of flowers; realmodels test 190/190.
- 7b004e0: Casa Luz real stock (pottery tables 3x3 each: vase/lantern/planter; throws on 4 shelf boards; 4 rugs on a 0.45 m plinth, own browse spot); Star Lane real stock (3 shelf boards on each centre-aisle gondola face: globes/magnets/mugs left, clapperboards/postcards right; 42 hanger tees flat on each end wall; sl-tee reach lowered 1.6 -> 1.1 m). tests/la-shop-stock.test.js 14/14.
- Casa Luz live: cl-vase 18 -> 17, 600 -> 562, newest "-38 Hand-painted tile vase (Casa Luz)". Star Lane live: sl-globe 16 -> 15, 600 -> 586, newest "-14 LA snow globe (Star Lane Souvenirs)". Both 0 page errors.
- 0d21e20: cruiser FrontWheel/RearWheel/Crank turn with ground covered (laBikeSpinner, js/lacoast.js; crank at 1/2.0 est. gear); laGarmentParts/laGarmentModel keep moving parts on named pivot groups. tests/la-bike-spin.test.js 2/2. Live: r 0.305 m, turned = distance/r exactly.
- 18ab48e + 87290e0: he was riding it backwards (live distance -1.3 m); now gets on after turning to face its front wheel (laBikeForward), waits until facing within ~5 deg.
- c0f25a1: Studio Costume & Make-up: 38 costume pieces on 3 shelf levels (0.5/0.9/1.3 m), laCostumeOn takes each off (from: the shelf piece) and puts it on (to: his head), laCostumeReturn lays them back after the shoot (laShoot keeps the costume unless aborted). tests/la-costume-table.test.js 3/3. Live: cap + scarf on, stage list cap -> cap,scarf(+blush), returned: 0 on, 0 shelf pieces hidden, 0 page errors.
- QA shop.cjs: indoor camera from the subject outward, stopped before the first wall (raycast, turned round him if blocked), drawn straight to the canvas (no bloom). Inside shots now show the fixtures (bb/cl/sl -1-display-after-take.png).
- Gates on 87290e0: syntax loop ok, duplicate names none, npm test 1249 tests 1241 pass 0 fail 8 skipped, build:site ok, build:web ok, smoke 104 models 0 page errors 0 local 4xx; old save from main cf69653 build (wallet 777, LA unlocked) loads on the branch: same, 0 errors, 0 local 4xx.

## Next
1. DONE in sbr4 (87290e0): faces the front wheel (dot 0.999), +17.67 m rolled, wheels 57.93 rad = distance/r, crank half (sbr4-ride-side.png).
2. Saddle height: sbr4: his upper body's lowest point 0.19 m below the saddle top and 0.21 m behind its middle, legs in the walk stride while riding (the drive pose does not show on the move). Fix needs him lifted while riding; his height on the route is set by laWalkLocal (LA life owns walking) - coordinate with fix/la-life.
3. Make-up still appears at once at the mirror (blush/star/badge/visor); costume pieces no longer do.
4. Studio offices: casting board/chairs/audition room untouched (js/lastudio.js ~594-620); only Costume & Make-up done.
0. (Coordinator, item 0) Rerun with newest ledger lines: Pacific Surf longboard buy (`ps-board pacificSurf visit`), Pacific Surf rental (`ps-rental pacificSurf rent`), Bike & Skate board buy (`sb-skate bikeRental visit`). The cruiser rental is already shown: newest "-12 Beach cruiser rental (Surfside)", 600 -> 588, rack 4 of 4 after (sbr.log).
## Open findings
- Star Lane: right after the take, the snow globe was drawn at his head height (front shot), then just below his fist while walking (hand-off hold, js/kelo-handoff.js, kelo machine) - not investigated.
- Bright Byte/Casa Luz front shots: some still blocked by the table he faces (camera turns round him now, first-run shots before that fix).
Commands: npm run test:affected; node --test tests/la-shop-stock.test.js tests/la-bike-spin.test.js tests/la-costume-table.test.js tests/realmodels.test.js; npm run build:site; node qa/la-interiors/shop.cjs $PWD/_site <tag> <port> balanced <item> <shop> visit|rentbike|studio (from qa-results-la-interiors); blender needs apt-get install -y python3-numpy.
