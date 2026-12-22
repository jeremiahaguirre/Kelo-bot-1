Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins-b (Skins B #1), models at 4e6e630, made from origin/fix/skins 9f6c1da2; neither fix/skins nor main merged since. Jeremiah's words: CLAUDE.md on main, the Skins line. The split and recipe: .claude/handoffs/fix-skins.md. Mine: only <id>.py, <id>.glb and the skin's own block in js/skins.js.

## Done (5 of 14; ids, prices, rarity unchanged)
Draws and triangles from the preview, sizes from the build. Seen on High only.
- titanium_pro Jet Pilot: 69 draws, 35k triangles, 431 KB, all attached
- pacific_surfer Surfer: 62, 39k, 417 KB, all attached
- lake_emerald Diver: 52, 35k, 430 KB, all attached
- autumn_maple Maple Leaf: 67, 36k, 431 KB, all attached
- carbon_stealth Spy: 61, 30k, 364 KB, HALF DONE: the first shoelace is loose in every pose
- tests/skin-attach.test.js: everything passes but the Spy's attach test. Welding hood and hat fit on all five (wear-1.jpg); folded 0.55 to 0.60 m wide, at most 0.44 m deep.
- Pictures: .claude/handoffs/fix-skins-b/sheet-1.jpg (front, side, back, walk, sit, arm up), wear-1.jpg. Jeremiah has not seen them.

## Next
0. FIRST merge origin/fix/skins: its skinlib.py is newer (bury() keeps hidden joints, box() cuts big faces up, save() leaves out shapes only measured on, new helpers). Put clothes.py in tools/blender/kelo/, import it instead of the inlined helpers, rebuild all five and check them again (not done).
1. Spy: carbon_stealth.py, last line before save(): the lace tubes at (0.096, 0.062) do not touch the shoe; lower them or measure the shoe with cling().
2. LA shop jacket over a skin: harness (pilot), breastplate and gauge (diver), leaves (maple), lapels (spy) poke through (wear-1.jpg, third column). `under` names slots, but plain slots are joined into one mesh and cannot be hidden: put those parts on a node (as Race Car's 'nose') and name the node in `under`.
3. Four files are over the aim of about 400 KB (the test allows 560).
4. Look at the five once on Low (level fast), then the sheet to the coordinator for Jeremiah.
5. The other nine: nebula_violet, hollywood_noir, cyber_synth, okanagan_pine, arctic_rescue, then twirl, explorer, kitbot, marshmallow. Ideas: Wizard: bent star hat, robe as cloth(), beard, staff. Detective: trench coat, fedora, magnifying glass. Boombox: his chest is the boombox, cones that pulse. Park Ranger: felt hat, badge, bedroll, lantern. Snow Rescue: puffer jacket, fur hood, beacon. The last four were approved: keep them recognisable, but heads about 0.38 u half wide (now 0.55: arms go into them), slimmer pads.
6. Merge origin/fix/skins; when all 14 stand, the 24 body, skin and glove tests, then READY to Skins #4 and the coordinator.

## Open findings
- Unverified: Low, night, rain, frame times, LA, a real doorway, cab or bed, phone and Windows.
- Skins #4 said yes (after the models were pushed) to a shared tools/blender/kelo/clothes.py, imported only by these 14 scripts. The five scripts still have the helpers inlined.
- For Skins #4: skinlib bury() leaves an object whose faces are ALL buried in the scene; it is exported as "o.017" and keloSkinPutOn throws (js/kelo-model.js:348).

## Commands (tools in .claude/handoffs/fix-skins-b/; they have my scratchpad path in them: change it first)
- clothes.py: source of the helpers; a script may say `from clothes import *` while clothes.py lies in tools/blender/kelo/, then `python3 inline.py <script>` puts in only what it uses.
- setblock.py <id>: puts js/<id>.txt in as the skin's block and keeps its id and price line. b.sh <ids>: builds side by side, then checks what floats.
- `node shotd.cjs 9112 high` in the background (needs _site), then `shot.sh <ids> front,side,back,walk,sit,shoulderup 200 a.jpg`: pictures in seconds, no new site build. Stop it with kill -9.
- Needs apt: blender AND python3-numpy (without numpy nothing is exported and an old file stays).
