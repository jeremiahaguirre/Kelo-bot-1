Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins (Skins #9). trial/seventyseventh is merged in. Draft PR 169. Jeremiah's words: CLAUDE.md, the Skins line.

## Jeremiah (through the coordinator)
- "and the skins look good, just make sure they are perfect". No new designs, only flaws out. Going live is a separate yes.

## Done by #9 (the close look before: close-look-before-after.jpg)
- Frame cost against Classic, all 29, whole frame, software GL: High at most 2.6 % (Dragon), Low 2.5 % (Movie Camera), 13 and 14 rounds. The steadier measure of Solid world #3 was not there; this one sets each skin between two Classics.
- Old saves: made on main fd5f2029 in each of the 30 skins, at home and in LA: 30 and 30 load in their skin, 0 page errors.
- Change: all 30 at home, 6 in LA: never without a body; longest frame 96 ms, but for one of 125 ms in the first second after the start (323 ms just before it, without a change). Nothing drawn, so without the graphics card's share.
- Phone size (412 x 839, Low): the Skins list fits, 0 page errors. The big preview was not seen there.
- All 30 waving, the Diver's bubbles: seen. By a wall (0.29 m from his middle): wings, capes, tails fold, but horns, hats, cuffs go up to 10 cm in, a hand up to 25.
- Flaw found and cured: capes, robe, coat, apron bunched up in play (js/surfaces.js surfaceFitMesh sorted their corners anew; now userData.ownUVs in js/kelo-model.js; test in tests/skin-clean.test.js).
- Flaw found and cured: hats, horns, plumes, coils came through the roof of a cab: they fold, and what is still too high is away until he gets out (skinUnderRoof). Pickup and row-crop tractor, all 30 measured: 0 above the roof.
- BUG-269 and Black Hole (hips-and-stone-before-after.jpg): standing with his weight on one leg his hips went up to 4 cm aside while both legs stayed (live and on main too, Classic too): now the hip joints go with them and the legs lean back to his feet (js/animations.js keloHipsAt, tests/hips-carry.test.js; skin-poses.json taken anew). Black Hole: splinters and feet are chipped, heel and toe closed (the white heel was the flat sole seen through an open heel).
- Phoenix: hips in the red of his thighs (they were closed, but nearly black, and read as a hole).
- Welding hood of fix/weld-look d6187d9e, tried on a local merge: SKIN_WELD_HOOD [across, up, deep, height of the knobs] fits it to every head, SKIN_UNDER_HOOD hides what stands up. The Dragon's horns are a part of their own now, the Taxi's aerial hangs on its sign. weld-hood.jpg. It sets WELD_HOOD.ear. Workshop #25 knows.

- After the first READY: trial/seventyseventh merged (BUG-256, the broom). hips-carry, long-tools, indoor-corner-feet pass; arm-jumps alike on Classic, Wizard, Lightning Bot.
- Cured: the cloth called updateMatrix on his joints in the middle of a frame, js/matrixfast.js took that for true and drew his foot up to 22 cm off for a frame. Never call updateMatrix on his joints from outside.
- Cured, on main too: index.html line 1209 </form> for </div>: preview, unlock window and all toasts were inside the hidden settings window (tests/page-windows.test.js). preview-phone.jpg: 390 x 844, day and night.
- In low cabs a tall head sinks up to 6 cm, the Lightning Bot is also up to 15 % lower (skinUnderRoof): in the row-crop tractor he just touches the ceiling (0.1 cm). By a wall: horns, hat, crest reach less far; where js/solid.js of trial/seventyseventh lets him stand (0.72 m from the house) six skins are clear of it, all four ways.
- Cost again: Classic's file against the drawn body of main 0.1 % (High), 0.2 % (Low); Dragon 1.9 % High, 2.3 % Low (34 rounds; 3.3 in a run of 13); two builds in turns, three browsers each, trial/seventyfifth against here, JS of a frame: High -5.9, -6.9, -0.6 %, Low +1.5, -3.7, +3.1 %.
- First READY: gates on a clean checkout of d042a075 (trial/seventyfifth in it): npm test 3793 pass, 0 fail, 0 skipped; build:site, build:web; smoke 161 models, 0 page errors; a save from main 1a1996ea at home and in LA loads, 0 page errors. Files: 30, together 13.2 MB, the largest 558 KB.

## Next
1. The coordinator's trial. Joining fix/weld-look: only GEMINI.md and .claude/tasks.md conflicted; take the line with weldHoodFitAll, WELD_HOOD and weldHoodMove out of KNOWN in tests/guard-names.test.js then (it fails until that is done).
2. BUG-268 is Solid world #4's (session_014qc4kGK4KeevXpYdg5X3HU): the hips do not change it (foot 39.4 cm walking, 22.5 stopping).
3. With Workshop #25: Lightning Bot putting the hood on: it goes 29 cm into his head while it is turned in his hand, hands 24 cm off (js/weldhood.js, theirs; numbers sent). Surfer, Dancer, Dragon, Astronaut on the way on: not run.

## Open findings
- Near their limits: Clockwork from afar (28500 triangles), Furnace (558 of 560 KB).
- js/lashops.js laTopMeshes changed for square chests: Solid LA and farm #2 told.
- Not seen: a real graphics card, a real phone, Windows.

## Commands
- `npm ci`; `apt-get install -y blender python3-numpy python3-pil`. `scripts/skin-build.sh <ids>` (all 30 about 100 s), then `npm run build:site`.
- Pictures: `FLOOR=1 PNG=1 SIZE=460 PORT=8122 node scripts/skin-sheets.cjs _site <dir> high &`, then curl as in the script's head. LATER=2600 for the bubbles.
- `node tests/skin-clean.js [ids]`, `node tests/skin-attach.js [ids]`. Worn: `SHOTS=hood,torch,hat,tee,jacket node scripts/skin-wear.cjs _site <out.jpg> <ids>`. Hood on every head: `node scripts/skin-hood.cjs <site with weldhood.js> [ids]`. Cab: `node scripts/skin-cab.cjs _site <out.jpg> [ids] ["Pickup Truck"]`. Wall: scripts/skin-wall.cjs. Cost: `MS=130000 node scripts/skin-wholeframe.cjs _site fast|high`. Change: scripts/skin-change.cjs. Old saves: scripts/skin-oldsave.cjs <old site> <new site>.
