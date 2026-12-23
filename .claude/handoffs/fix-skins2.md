Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins2 (Skins #10, on fix/skins 020098da). trial/eightythird 1e7c61f3 is merged in; affected tests: 100 files pass. Before this: fix-skins.md. Going live is Jeremiah's own yes.
The sheet for him: fix-skins2/all-30.jpg (all 30, front three quarters, names under them, built game).

## Changed
- js/animations.js: his legs under his hips (keloHipsAt) and the trial's arm fold both work; KELO_FOLD_SKIN: how far each skin holds folded forearms off his body (scripts/arm-body.cjs, cm into his own body, before and after: Ice King 9.1 to 0.1, Park Ranger 6.4 to 0, Diver 3 to 0.1, Detective 3 to 0, Boombox 3.1 to 0.7, Snow Rescue 4.4 to 2.7, Phoenix 4.2 to 3.4, Wizard's beard 4.9 to 4.4, Maple Leaf 5.6 to 6.6 but 4 spots instead of 22).
- css/style.css: with the preview open the messages lie above the window ("Black Hole unlocked" lay over its title on the desktop).
- scripts/skin-play.cjs: he does a thing by the game's own routine and every skin is put on in turn (swim, fish, ladder, stairs, weld with the arc on, bike, walk with Follow and Eyes, pickup, tractor); scripts/skin-windows.cjs: list, previews and short messages, phone and desktop.

## Seen and measured (software GL)
- All 30 looked at in every scene of skin-play.cjs: no flaw left, soles never over 2 cm off Classic's, 0 page errors. Stairs: every skin on the way down, six hidden by a wall on the way up. Nothing of a skin before the lens in Follow and Eyes. BUG-334 found on the way (Solid world's, cured in the trial).
- Welding hood on, up, down, all 30; on its way on it goes deepest into the Black Hole (16.5 cm), Diver 14.4, Sunflower 14.2, Dragon 11.2, Lightning Bot 9.1 (29 before); the five were looked at. There is no welding jacket in the game.
- scripts/solid-check.cjs, ten parts, on trial d99b9e6b: seconds in things Classic 1.7, Galaxy 2.0, Knight 1.8, Ice King 1.8, Wizard 1.7, Dragon 1.3, Lightning Bot 1.2; every step done. Again on 1e7c61f3: Classic 1.9, Galaxy (the widest) 2.0, 0 page errors.
- Whole frame against Classic: High at most 1.7 % (Dragon). Low: Dragon 3.1 % (12 rounds), then 2.9 % (75) and 2.6 % (80): under the 3 % but close to it; Phoenix 2.6, 2.4, 2.1.
- Change: 29 at home, 6 in LA: never without a body (never under 44 parts); longest frame 172 ms at home (nothing drawn; without a change up to 423 ms, in the first second), 217 ms in LA (up to 155 without).
- Old saves of main 796ed2d3 (js/ the same as main 1f44bb09), 30 at home and 30 in LA: all load in their skin, 0 page errors.
- Phone 390 x 844 and desktop: 30 cards, 30 previews, 203 kinds of short messages whole and on top. The "Unlock ...?" window (skinConfirmSheet) is opened by nothing, on main too.

## Not seen
A real graphics card, a real phone, Windows. "The drill's step at the farm": no step he climbs was found in js/farm*.js.
