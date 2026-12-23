Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins (Skins #7 -> #8), work at 826e83db plus this note. trial/sixtyfifth 4770c749 is merged in. Draft PR 169. Jeremiah's words: CLAUDE.md, the Skins line.

## Jeremiah (through the coordinator)
- "and the skins look good, just make sure they are perfect". No new designs, only flaws out, until a close look finds nothing. Going live is a separate yes.

## Done
- The typeof failure (solidRoom, solidAround) went with the merge: tests/guard-names.test.js passes.
- The nine flaws: .claude/handoffs/fix-skins/nine-flaws-before-after.jpg. The coordinator looks first, then Jeremiah. Their word is not in yet.
- Shared causes, all 30 rebuilt except where noted: `patch` in skinlib.py lies on the rounded head (rims looked torn); `neck0` in clothes.py was wider than the chest (black plate at the collar); WEIGHTED_NORMAL in `save` keeps flat sides flat; `loop` = a ring without a notch; `snug` = something laid on real folds.
- Eyes, mouth, cheeks are bent to the head (js/kelo-body.js keloLayOnHead; `eyes.flat` for a lens or socket; `cheekOut`). They stood up to 0.066 units off. The Knight's and Northern Lights' eyes, half sunk before, are whole.
- tests/skin-face.js (`node tests/skin-face.js [ids]`) measures them on the real triangles, tests/skin-face.test.js holds all 30: 30 pass; 5 of them fail without the last js/skins.js changes.
- Wizard's hat no longer narrows when he sits (his skull showed beside it).
- `npm run test:affected` before the last commit: 384 files passed. No limit was loosened; Furnace is 558 KB of 560, near the limit.

## Next
1. Coordinator's or Jeremiah's remarks on the sheet.
2. The close look (all 30). Seen by day on High: head front and side (all 30); body front, back and sitting (the 21 not in the sheet; the nine from the sheet's own angles). Not seen yet: walking, arm up, waving, in the cab, tool in hand, hood, night, rain, Low. Then the list per skin "found, cured" to the coordinator.
   Seen and not cured: the joint ring at the shoulder has a ragged edge under cloth sleeves (Detective, Ranger, Snow Rescue, Jet Pilot; skinlib.py `shoulders`); Space Cat's belt ring is uneven where it meets the chest (kitbot.py line 6); strokes hang under Lightning Bot's blush (slot `pink`, perhaps meant).
3. Tests over all 30 still to write: neck foot inside the chest, two faces at one depth, rings with a notch.
4. Last checks: frame cost on Low, Medium, High (NOT measured since the rebuild; the eyes and some skins have more triangles); an old save with a worn skin; a skin change at home and in LA; phone size; folding beside a wall seen live once; Wizard in a cab (his brim is now full width there); full gates on a clean checkout, both builds; READY with the sha.

## Open findings
- Surfboard flicker: not reproduced in still pictures. It was drawn two-sided and shaded itself; now one-sided. Look at it moving.
- Detective's coat edge at the back: level in the picture from behind, nothing changed. Look while he walks.
- Diver's bubbles: three small ones every six seconds, set in code, not seen in a picture yet.
- Not seen: a real graphics card, phone, Windows.

## Commands
- `npm ci`; `apt-get install -y blender python3-numpy python3-pil` (numpy even when Blender is there). `scripts/skin-build.sh <ids>` (nine skins 37 s), then `npm run build:site`.
- Any close camera: `FLOOR=1 SIZE=460 COLS=7 CAMS=name:pose:yaw:elev:joint:dy:distance,... node scripts/skin-sheets.cjs _site <dir> high <ids>`; poses stand walk run sit crouch kneel up reach; `LIGHTS=day,night`.
- Before beside after: PNG=1 for both builds, then `scripts/skin-flaws.py`.
- Worn things: `SHOTS=hood,torch,glove,jacket,jacketup,jacketglove,tee node scripts/skin-wear.cjs _site <out.jpg> <ids>`. Cab: `MS=200000 node scripts/skin-live.cjs _site <out.jpg> cab spark`. Cost: `MS=45000 node scripts/skin-wholeframe.cjs _site fast|balanced|high`.
- A `#` comment in the middle of a skin script's line swallows the parts after it.
