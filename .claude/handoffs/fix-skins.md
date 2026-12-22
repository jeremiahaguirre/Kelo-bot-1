Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins (Skins #6 -> #7), work at 3eb50efa plus this note. trial/sixtythird is merged in. Jeremiah's words: CLAUDE.md, the Skins line.

## Jeremiah (through the coordinator)
- The look of all 30 is approved, Boombox included: "and the skins look good, just make sure they are perfect". No new designs, only flaws out. Going live is a separate yes.

## Done
- All 30 are files. BUG-248: LA tops closed at both shoulders, 30 skins, 16 poses (js/lashops.js laTopMeshes, js/skins.js skinUnder; tests/la-jacket-fit.test.js 31 of 31). clothes.py dress(also=...) names small parts that go under a jacket with what they hang on.
- Cloth stays on its own side of his legs (skinClothLegs, skinClothOff); in node a third of the old time.
- Whole frame, most of any skin over Classic: Low 2.8 %, Medium 2.9 %, High 2.4 % (Dragon), software GL, before the glove and cab changes. Trimmed against untrimmed close up: no loss seen in the six that differed most (after/trim-close-before-after.jpg).
- Hood on all 30 with fix/weld-look 9ce75aa4 merged in a throwaway tree: fits. Gloves refit when the sleeve changes (js/weldgloves.js, Workshop's file; BUG-198); parts `cuffL`, `cuffR` (Wizard, Ice King, Lightning Bot) are not drawn under gloves.
- Lightning Bot in the pickup, seen live: nothing through the roof. The folded room is in docs/COLLISION.md.

## Next
1. Coordinator's nine flaws from the sheet (check each close up, some may be the light); pictures of each before and after:
   1. Wizard: stars on the FRONT of the hat half sunk; the hat band breaks when he sits.
   2. Detective: white mouth drawn across the moustache; red and white specks where tie and shirt end above the belt; dark splinters at the collar; the coat's lower edge at the back crooked.
   3. Boombox: a crease in the shading of the flat back panel.
   4. Space Cat: pink rim of the visor jagged. Park Ranger: rough edge round the face; the brown chest strap ends in the air above the belt.
   5. Snow Rescue: the fur round the hood looks like thorns, make it soft; dark flecks on the pack.
   6. Marshmallow: badge and pocket stand off the sweater walking and sitting; he has no mouth: a small friendly one like the others.
   7. Diver: the single bubble beside the helmet looks like a fault: a few clear small ones now and then, or none.
   8. Surfer: the board's back flickers in dots from the side. Astronaut, Dancer: from the side the eyes stand off the head as discs.
   9. Blush on Surfer, Ranger, Detective, Wizard, Snow Rescue lies half over the rim: wholly on the face.
2. The same close look at all 30: 8 sides, near; standing, walking, sitting, arm up, waving, in the cab, tool in hand, welding hood; day and night; Low and High. Sunk or floating parts, jagged edges, flicker, holes, shading creases, cloth through the body, open joints. What can be measured (parts off the body, two faces at one depth, normals) goes into a test over all 30. Send the coordinator a list per skin "found, cured".
3. Merge trial/sixtyfifth (4770c749) or newer; frame cost again on all three levels; an old save with a worn skin; a skin change at home and in LA; phone size; full gates on a clean checkout; both builds; GEMINI.md; READY with the sha.

## Open findings
- `npm run test:affected` at 3eb50efa: one failure, "no typeof guard names something that exists nowhere": solidRoom, solidAround (js/skins.js:225). js/solid.js, which has both, is in trial/sixtyfifth: the merge should cure it. Not proven.
- With solid.js there, `wide` skins fold beside solid things (skinBeside): never seen live.
- Lead for 8 and 9: eyes, mouth and cheeks are made in js/kelo-body.js 583-630 from `shape` (eyes.lift, phi, cheekDy); flat discs on a round head.
- With a tee the shoulder parts of Knight, Galaxy, Phoenix show over the short sleeve: left so on purpose.
- Not seen: a real graphics card, phone, Windows, a skin change in LA, full gates since the merge of the trial.

## Commands
- `npm ci`, `apt-get install -y blender python3-numpy python3-pil`. `scripts/skin-build.sh <ids>` (also says what floats), then `npm run build:site`.
- Pictures: `FLOOR=1 SIZE=640 COLS=6 VIEWS=face,shoulder,feet,hands,sitfront,walkfront,back LIGHTS=day,night node scripts/skin-sheets.cjs _site <dir> high <ids>`; same picture of two builds: PNG=1, then `scripts/skin-same.py a.png b.png out.jpg 640 6`. Jeremiah's sheet: `CROP=0.7 python3 scripts/skin-sheet.py`.
- Worn things: `SHOTS=hood,torch,glove,jacket,jacketup,jacketglove,tee node scripts/skin-wear.cjs _site <out.jpg> <ids>`. Cab: `MS=200000 node scripts/skin-live.cjs _site <out.jpg> cab spark`. Cost: `MS=45000 node scripts/skin-wholeframe.cjs _site fast|balanced|high`.
- A `#` comment in the middle of a skin script's line swallows the parts after it.
