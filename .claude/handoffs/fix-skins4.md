Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins4 (Skins #12, on fix/skins3 12ead159). trial/eightythird a2adc25e is merged in. Going live is Jeremiah's own yes. Sheet for him: fix-skins4-all30.jpg (all 30, front and three quarters, names).

## Changed
- The join clashed in js/shaderwarm.js only: the trial's faster start is kept whole; the skin's file is waited for with the other models (shaderWarmStart `coming`), no longer before the settling. Test in tests/shader-warm-start.test.js.
- js/kelo-model.js keloWearSoon: his file late (he stands in the drawn body): two seconds at most for its shaders. On a loaded machine it was over 40.
- js/skins.js skinLowOver: hats, horns, crests and coils went through the beam of a pallet rack in the Workshop, which Classic just clears. On foot they lie down before something that low (R.low; js/solid.js asked 8 times a second, 0.1 ms at most measured). Test on all 30: no taller than Classic there, nothing loose.
- New: scripts/skin-while.cjs (another skin put on while he walks, carries, drills, drives), scripts/skin-sheet-all.py; skin-play.cjs has `wade` and keeps the poses of scenes in motion; skin-oldsave.cjs has IDS= and money.

## Measured (software GL)
- All 30 in 17 scenes, sheets looked at: soles within 2 cm, hands within 3 cm of Classic's; the one exception, climbing out of the rowboat, is one hand 3.8 cm off (19.9 against 16.1 cm from the boat), the same for all 20 skins of those two runs. 87 live poses: every part attached, nothing over 1 cm deeper into himself than Classic. These ran on the first join (0878af13).
- Head on foot (checker of fix/solid-world8, his head as it is that moment, hidden parts left out): town2 Classic 1.1 s, Maple Leaf 0.6, Lightning Bot 1.1 (Dragon 1.3 with hidden parts still counted). north34 Classic 1.7 s, Lightning Bot 3.3, Dragon 3.9.
- Pickup: all 30 under the roof. The tractor cab was not measured again.
- Old saves: 30 of 30 from home with skin, skins owned and money; from LA 28 of 30 in the first run, the other two (Dancer, Classic) in the second.
- Whole frame over Classic, Low / High %: Dragon 2.7 / 2.1, Phoenix 2.5 / 1.7, Lightning Bot 1.6 / 1.1. Against the drawn body of the trial, worked out from him alone: Classic 7 to 8 ms less, Dragon 8 to 11 ms more of 628 / 985 (about 1.2 and 1.1 %).
- Start: he is dressed 7 to 10 s before the first picture (Dragon, Phoenix), also with the processor held to a quarter.
- Full gates on eaa786720b2b285b5ab46cd776a2d89a939b34fe: 4085 of 4085, site, web, smoke 161 models, 0 page errors. After it only js/postoffice.js of the trial came in: affected tests, site and smoke again.

## Open
- At the drill press and the mitre saw the big heads (Dragon, Lightning Bot) come up to 4 cm deeper into the machine than Classic's, about 2 s; the look is approved, so left.
- Face to a wall: Lightning Bot 8 cm in, Dragon and Knight 3.5.
- The start with a heavy skin against the trial: Faster start #2 was not reachable for the last sha; it had said it would measure.
- A real graphics card, a real phone, Windows: not seen.
