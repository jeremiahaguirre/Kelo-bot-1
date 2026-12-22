Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins (Skins #5 -> #6), work at 3191a43. origin/main merged at 54cfb98c only; fix/skins-b eee6315 is merged in. Jeremiah's words: CLAUDE.md, the Skins line.

## Jeremiah
- The look of all 15 legendary skins is approved (Sunflower and sheet 2 "All seven are good", sheet 3 "All three are good"). They must keep looking the same. Going live is a separate yes.
- The 14 others: only better made, not new bodies; the approved ones stay recognisable. He has not seen after/blender-others-1.jpg and -2.jpg yet; he gets one sheet when all 14 stand. Boombox's chest is now the boombox itself: ask the coordinator if that is too much of a new body.
- Coordinator: Phoenix 1.17 and Dragon 1.21 on Low are fine if the whole frame costs at most 3 % more than with Classic; Balanced and High must come down the same way. The missing sky-light rim (js/look.js) stays as it is.

## Done (26 of 30 are files: Classic, the 15 legendary, 10 others)
- Cost. js/kelo-model.js: keloSkinJoin joins lacquer too, keloSkinFar draws a lighter list of triangles under 150 px a unit, keloSkinOnePicture reads one picture once. tools/blender/kelo/far.py (run by save()) trims each file and makes that list: every corner left out stays within 2.8 mm and 6 degrees (14 where matt: MATT, LIT there). Limits on distance alone smoothed ribs away: do not go back to that.
- Low, times the drawn Classic: classic 0.7, obsidian 0.5, racer, taxi, roller, aurora, spark 0.9, frost 1.05, copper 1.1, phoenix 1.17, ember 1.21, aegis 1.22, nebula 0.86, clockwork 1.00, pilot 0.91, surfer 1.00, diver 0.87, maple 1.13, spy 0.86, wizard 1.02, detective 0.87, boombox 1.00, ranger 0.83, rescue 0.88 (spread +-0.15, software GL).
- Before/after at the switching size: at most 1.1 % of pixels off, all edges (after/cost-before-after.jpg).
- BUG-234 (skinlib bury, keloSkinReadFile), tested. Lightning Bot folds to 0.36 m a side; seen live through his door and in bed.
- One room for all skins folded: 0.38 m side, 0.36 behind, 0.43 in front, 1.85 high (tests/skin-attach.test.js ROOM; scripts/skin-size.cjs prints it). Skins with `wide: true` also fold beside something solid outside, through solidRoom/solidAround of js/solid.js once that is there (skinBeside, js/skins.js): not seen live, solid.js is not on this branch.
- tools/blender/kelo/clothes.py: shared cloth helpers; dress() puts what stands proud of the chest on the group 'dress', hidden under an LA jacket (`under: ['dress']`; `shape.torso` is what the jacket is cut to).
- tests/skin-attach.test.js 160 of 160 at 3191a43. test:affected 46 files passed before Knight, not run since.

## Next
1. The last four: twirl (Dancer), explorer (Astronaut), kitbot (Space Cat), marshmallow. Approved: keep them recognisable, heads about 0.38 u half wide (now 0.55: arms go into them), slimmer pads. Read their `shape` and `parts` in js/skins.js; examples of dressed ones: skins/okanagan_pine.py, hollywood_noir.py. `node` for what moves, and a hat or horns that lie down with R.hat.
2. One sheet for Jeremiah of all 14 (command below; "one pose at work" was asked for: view reach).
3. Whole frame in ms, Classic against each legendary skin, normal camera, Low, Balanced, High, in turns: skin-frames.cjs hides the world, so it needs a mode that does not. Then Balanced and High down (last measured before the final trims: Phoenix 1.5, Dragon 1.3 to 1.6).
4. Merge trial/sixtyfirst; write the ROOM numbers into docs/COLLISION.md (it comes with the trial). Welding hood from fix/weld-look (BUG-237): skin-wear.cjs with SHOTS=hood,torch on all.
5. Full gates on a clean checkout, an old save with three skins, a skin change at home and in LA, never without a body, both builds, phone size. READY with the sha. Update GEMINI.md section 5.

## Open findings
- Unverified: a real graphics card, close-up before/after since far.py trims the full models too (compared at play size only), a cab with Lightning Bot, phone and Windows, a skin change in LA.
- LA jacket (js/lashops.js, not ours): the shoulder tops stay bare on every skin, Classic too: its sleeves are open tubes.
- Pictures: run skin-sheets with nothing beside it, both builds at once, or the light differs.

## Commands
- Needs `npm ci`, `apt-get install -y blender python3-numpy`. Build: `scripts/skin-build.sh <ids>` (also says what floats). Then `npm run build:site`.
- Cost: `ROUNDS=9 node scripts/skin-frames.cjs _site fast|balanced|high <ids>`. Same picture: `PNG=1 SIZE=370 COLS=7 VIEWS=angle,back node scripts/skin-sheets.cjs <site> <dir> high <ids>` for both builds, then `scripts/skin-same.py`.
- Sheet: `SIZE=400 COLS=5 VIEWS=angle,side,back,walk,sit,shoulderup node scripts/skin-sheets.cjs _site <dir> high <ids>`, then `scripts/skin-sheet.py <dir> <out.jpg> "<Names>"`. Worn things: `SHOTS=hood,torch,hat,seat node scripts/skin-wear.cjs _site <out.jpg> <ids>`.
