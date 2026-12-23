Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins3 (Skins #11, on fix/skins2 a3ad0171). trial/eightythird 3c44fd44 is merged in, no conflicts. Before this: fix-skins2.md. Going live is Jeremiah's own yes.

## Changed
- Jet Pilot (tools/blender/kelo/skins/titanium_pro.py): his neck did not touch his chest, only the helmet held it (loose in 7 of 72 head positions). It reaches into the collar now, inside it. The other 29 hold in all 72. Head position added to tests/skin-attach.js.
- js/kelo-model.js: the file of the skin he wore before goes after a change (all 30 stayed, about 72 MB); a change takes its steps in frames of their own (keloSkinPause, only in play, not while the game starts). tests/skin-files.test.js.
- scripts/skin-play.cjs: cafe, bed, drill, mower, rowboat (in, rowing, out): one stopped moment for all skins, hands against the nearest thing; POSES=<file> for scripts/skin-poses-check.cjs (floating, joints, own body). scripts/skin-memory.cjs (IDLE=1 beside it).

## Measured (software GL)
- All 30, each round's sheets looked at: soles within 2 cm, hands within 3 cm of Classic's. Nine live poses: all attached, nothing over 1 cm deeper into his own body than Classic. Five skins hidden by a wall on the way up the stairs.
- 90 changes: arrays 93.8 to 94.8 MB, one file kept. Longest frame of nine changes at home 91 before, 51 after (35 of it the game's); LA: Dragon 77 and 83, the others at most 56; never without a body (never under 58 parts).
- solid-check life, day, shop1, seconds in things: Classic 0.1, Phoenix 0.7, Dragon 0.5, Lightning Bot 0.5; every step done. The scooter touch (5 cm, 0.5 s) is one and the same for the three; the Phoenix alone 4.2 cm, 0.1 s at the house.
- Whole frame over Classic, High / Low %: Dragon 1.9 / 2.8, Phoenix 1.5 / 2.2, Lightning Bot 1.0 / 1.7. (Before the last trial merge.)

## Not seen, open
- A real graphics card, a real phone, Windows. The Dragon's change in LA is over 50 ms.
- Through his eyes in the pickup some skins show a hand without its forearm: js/eyecam.js leaves out what is within 25 cm of the lens. Not changed.
