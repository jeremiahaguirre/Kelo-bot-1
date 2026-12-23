Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins (Skins #8 -> #9). trial/sixtysixth a8861772 is merged in. Draft PR 169. Jeremiah's words: CLAUDE.md, the Skins line.

## Jeremiah (through the coordinator)
- "and the skins look good, just make sure they are perfect". No new designs, only flaws out. Going live is a separate yes.

## Done (sheet: .claude/handoffs/fix-skins/close-look-before-after.jpg)
- The coordinator's remarks a to e: Snow Rescue fur (rows of drawn strands, js/skins.js skinFur) and round hood; Surfer's necklace; Wizard's brim; Detective's collar, black band, speck, buttons; shoulder rings; Space Cat's belt; Lightning Bot's blush.
- Shared causes, all 30 rebuilt: a sleeve is one piece with the ball of its joint (clothes.py sleeve top=); hems are shut; shade on hanging cloth is taken from its outer side, no black blot round a button (skinlib.py shade); trimming keeps open edges (far.py bend_: it had closed the Wizard's sleeve with a plate); hidden links between parts stay (skinlib.py bury); a tube that meets itself or a part doubled on the other arm stops the build.
- Found and cured in the close look: Galaxy (blue world inside the red one, line on his chin, notched ring), Spy's stamp, Clockwork's dials, Lightning Bot's coils, Jet Pilot, Race Car (two surfaces at one depth); Taxi's neck foot; capes, robe and coat went through a seat, now lie on it (skinClothFrame); Knight's cape came through his shield; Taxi, Roller Disco, Boombox: an LA shirt was a bare box with parts coming through (js/lashops.js laTopMeshes, square chests).
- Seen, all 30: walking, arms up, sitting from behind, crouching, from below, night, rain, Low; hood, torch, drill, hat, gloves with jacket, tee. Series of eight steps: Surfer, Detective, Diver, Knight. Three steps and a wave: Knight, Jet Pilot, Roller Disco, Dancer, Galaxy, Phoenix.
- Tests: tests/skin-clean.test.js new (depth, neck foot, cloth on a seat, build guards). skin-attach 186, skin-face + skin-clean 66, la-jacket-fit 31 pass.

## Next
1. Read the affected run: it was started on the last model commit and had not ended when this was written; run `npm run test:affected` again.
2. The coordinator's or Jeremiah's remarks on the sheet.
3. Last checks, none of them done yet: frame cost Low, Medium, High against Classic (2.9 % at most before); an old save with a worn skin; a skin change at home and in LA; phone size; folding beside a wall; Wizard in a cab; full gates on a clean checkout, both builds; then READY with the sha.
4. The new welding hood stands (Workshop #25, fix/weld-look ad678c48; coordinator's order 2026-12-23): js/skins.js skinHeadwear uses `weldHoodFitAll(skin.hood || [1, 1, 1])` when that function exists, else the hood.scale.set of now. scripts/skin-wear.cjs: after waiting for hood.userData.shell set weldRig.hoodAngle (WELD_HOOD.up or 0) and hoodDown, then weldHoodFrame(0), not hood.rotation.x. Seen by them: the band hangs free on Furnace, Ice King, Sunflower, Northern Lights, Taxi, Black Hole (give each a skin.hood that makes it sit); Lightning Bot's coils and Dragon's horns go through the shell (hide or fold them while it is worn; the head's outline otherwise unchanged). Agree the numbers with session_014qc4kG9z7fu7E5NCXXYeVk. Nothing of this is done yet.

## Open findings
- Not looked at: kneel and run sheets, hands in a cab, the other 20 skins waving, Diver's bubbles in a picture.
- Under an LA hat Snow Rescue's lamp shows behind the crown. One pale dot on Roller Disco's tee was seen before the last rebuild, not looked at since.
- Near their limits: Clockwork from afar (28500 triangles), Furnace (558 of 560 KB).
- js/lashops.js was changed here for square chests only; the coordinator should tell its owner.
- Not seen: a real graphics card, phone, Windows.

## Commands
- `npm ci`; `apt-get install -y blender python3-numpy python3-pil`. `scripts/skin-build.sh <ids>` (all 30 about 100 s), then `npm run build:site`.
- Pictures in seconds: `FLOOR=1 PNG=1 SIZE=460 PORT=8122 node scripts/skin-sheets.cjs _site <dir> high &`, then curl as in the script's head ("fresh" reads rebuilt models). Poses stand walk run sit crouch kneel up reach, walk0-7, wave0-7. A change in js/ needs a new build and start.
- `node tests/skin-clean.js [ids]` (WHERE=1 says where), `node tests/skin-attach.js [ids]`. Before beside after: scripts/skin-flaws.py.
- Worn: `SHOTS=hood,torch,hat,tee,jacket node scripts/skin-wear.cjs _site <out.jpg> <ids>`. Cab: `MS=200000 node scripts/skin-live.cjs _site <out.jpg> cab spark`. Cost: `MS=45000 node scripts/skin-wholeframe.cjs _site fast|balanced|high`. Change: scripts/skin-change.cjs.
