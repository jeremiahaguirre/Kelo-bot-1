Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins, from trial/fortyfourth 9743b9a; origin/main NOT merged since. Skins #4. Jeremiah's words: CLAUDE.md, the Skins line, and this file at 77e895a (also the review of all 30 old looks).

## Two machines
- Skins #4: the legendary skins, and tools/blender/kelo/skinlib.py, js/kelo-model.js, js/kelo-body.js, js/skinsui.js, tests/skin-attach*, scripts/skin-*.
- Skins B #1 (fix/skins-b, from 9f6c1da2; also its own tools/blender/kelo/clothes.py): the 14 not legendary skins (Classic is done): explorer, twirl, kitbot, marshmallow, titanium_pro, carbon_stealth, arctic_rescue, okanagan_pine, autumn_maple, lake_emerald, hollywood_noir, pacific_surfer, cyber_synth, nebula_violet. For each only: tools/blender/kelo/skins/<id>.py, assets/models/kelo/skins/<id>.glb and its own block in js/skins.js. A helper it needs stays in the skin's own .py, or is asked for. A .glb never conflicts if nobody else builds it.

## Done
- The path: `model: true` on a skin = <id>.glb holds every solid part. Code keeps bones, eyes, mouth, fingers, tools, materials (`stuff(M)`) and motion (`update(R, dt)`, R.parts.<name>). A change waits for the file; a failed file -> Classic; Classic's failing -> the drawn body.
- Files (KB): classic 302, cobalt_racer 405, solar_flare 449, copper_foundry 504, aurora_borealis 299, sunflower_field 351, glacial_frost 371, sunset_studio 410. save() leaves out triangles nobody can see (`bury`), rounds thin rings, packs the shade into the normals.
- On loading, plain slots (no picture, not see-through) are joined to one mesh a bone (`keloSkinJoin`). Classic 67 draws, 30k triangles (drawn body 78, 24k).
- Frame time (scripts/skin-frames.cjs, him alone, software GL, wide spread between turns): Fast (Low in talk) Classic 39.7 ms, drawn Classic 46.7, Race Car 57, Phoenix 87; Balanced 43.1, 43.3, 46, 73; High 38.9, 38.4, 45, 69. Classic is no dearer than the drawn body on any level. The level names are fast, balanced, high: `low` silently measured Balanced (an earlier report called those numbers Low); the scripts now refuse it.
- Start (scripts/skin-start.cjs): from the hold to the warm-up 1.2 to 1.4 s with the file, 1.3 to 2.0 s without: not longer. The rest of the start varies by seconds in this container either way.
- Shared by every skin (js/skins.js skinFrame): R.tight (0 open, 1 folded: indoors, doorway, vehicle, saddle, seat, lying), R.seat (the sitting part of it), R.hat (something on his head: lay crests down). `hood: [across, up, deep]` sizes the welding hood, hats and glasses fit themselves, `under: [parts or slots]` go away under a shop's tee or jacket.
- Cloth from the file: `cloth(name, slot, nu, nv, f, gap=, legs=, swing=, closed=)`; its rows hold together now.

## Recipe for one skin
1. Read its sketch in js/skins.js (`shape`, `parts`, `update`). 2. Write tools/blender/kelo/skins/<id>.py. Robot body: trunk, shoulders, arms, legs, boots, patch. Grown body: sculpt, cling. Small things: rivets, hoop, disc, dome, tube, lathe, plate. Moving: node, pair (both sides, mirrored); a thing on a moving part is a node of that part. Slots are palette names or `stuff` names; `save(id, real=(slots with a real surface), clear=(see-through slots))`. Examples: classic (simple), copper_foundry (mechanical, cloth), solar_flare (organic).
3. In js/skins.js replace `parts` by `model: true`, `stuff`, `update` on R.parts. Keep `shape` (eyes, gloves, LA tops read its sizes; the eyes' `lift` must clear your glass). Floating effects: `effects: [slot or part names]`. A material that `update` changes: a MeshBasicMaterial, or its slot in `live: []`.
4. Plain slots cost nothing extra; every slot with a real surface is one more draw on each bone: two or three a skin at most.
5. Build and check: `apt-get install -y blender python3-numpy`, `blender -b --python tools/blender/kelo/skins/<id>.py`, `node tests/skin-attach.js <id>` (0.3 s: "all attached"), `npm run build:site`, `SIZE=300 COLS=1 VIEWS=face,angle,back,shoulderup,sit,walk node scripts/skin-sheets.cjs _site <out> high <id>`, `node scripts/skin-wear.cjs _site <out.jpg> <id>` (hood, hat, jacket, gloves, tools, folded), `node --test tests/skin-attach.test.js` (limits: 90 draws, 45k triangles, 560 KB, 0.68 m wide and 0.45 m deep folded). Aim: 400 KB, 35k triangles.

## Next
aegis, nebula, clockwork, and Ice King's ice again (coordinator: reads as flat blue paint; clear edges, darker inside, frost on the ridges, wet shine, no see-through layers); Phoenix once live at a real door, in a cab, on the bike, in bed; a sheet after every five. Then: `parts` helpers no longer used go; merge the newest trial, full gates, old save with three skins, LA, both builds, READY. The adult trial (?keloadult=1) and its files stay, switched off.

## Open findings
- Unverified: phone and Windows builds with the files, frame times in play on a real graphics card, a skin change while in LA, wings in a real doorway, cab and bed (only their size is measured).
- One picture run showed all metal and the trees black (sky light not there); rerun before blaming a model.
