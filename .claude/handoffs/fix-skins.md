Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins, code 45c765a, from trial/fortyfourth 9743b9a; origin/main NOT merged since. Skins #3 -> #4. Jeremiah's words and rules: the brief, and this file at 77e895a (also the review table of all 30 old looks, "Review, worst first").

## Done
- Names: 3ff448c, 1b5d2b2 (Furnace, Movie Camera, Taxi replace Blacksmith, Gold Statue, Kuber Driver).
- The path (js/kelo-model.js, "His skins' own files"): `model: true` on a skin = assets/models/kelo/skins/<id>.glb holds every solid part. Code keeps bones, eyes, mouth, cheeks, fingers, tools, materials (`stuff(M)`) and motion (`update(R, dt)`, moving parts are `R.parts.<name>`). A change waits for file and shaders (`keloWearSoon`); a failed file -> Classic; Classic's own file failing -> the drawn body. First picture waits for his file (one line in js/shaderwarm.js, not our file; the coordinator was told).
- Models: solar_flare 627 KB, classic 526 KB, cobalt_racer 737 KB. All attached in 16 poses.
- BUG-214: tests/skin-attach.js + .test.js (real triangles; red on the old drawn Classic). Cure: every joint is a ball on its pivot, seated in the part before it (`shoulders()`, `arms()`, `legs()` in skinlib); the drawn fingers now start inside each other.
- Measured in the built game (scripts/skin-change.cjs): never without a body, longest step 23 ms (reading Phoenix), reload starts in his own skin, 0 page errors. Draws/triangles: Phoenix 74/47k, Racer 96/47k, Classic 84/39k (drawn Classic 78/24k).
- Tests: the 24 files that touch body, skins, gloves: 344 of 348 passed at Classic, the 4 were skin-picker tests, fixed; after Racer only skin-attach, play-freeze-skins, kelo-model were run (25/25). `test:affected` picks nearly the whole suite: never completed.

## Recipe for one skin (about 10 minutes of machine work)
1. Read its sketch in js/skins.js (`shape`, `parts`, `update`): sizes, anchors, colours. 2. Write tools/blender/kelo/skins/<id>.py: `trunk, shoulders, arms, legs, boots, patch` for the robot body, `sculpt` for grown bodies, `cling` to plant things on the real surface, `node`/`pair` for moving parts; slots are palette names or `stuff` names; `save(id, real=(slots with a real surface))`. Examples: solar_flare.py (organic), cobalt_racer.py (mechanical).
3. In js/skins.js replace `parts` by `model: true`, `stuff`, and an `update` on R.parts. Keep `shape` (eyes, gloves and LA shops read its sizes). Floating effects: `effects: [slot or part names]`. A shoulder thing that must not turn with his arm: hang it on 'body' at the shoulder point (Racer's tyres).
4. `blender -b --python tools/blender/kelo/skins/<id>.py` (python3-numpy must be installed: apt-get), `node tests/skin-attach.js <id>` (0.3 s), then pictures.

## Newer orders (coordinator, 2026-12-22; they come before "Next")
- Jeremiah has seen Phoenix: "Yes, go on like this" (passed on by the coordinator; a yes to the look, not to going live). Phoenix is the measure for the other legendaries. No yes per skin any more; a sheet after every five.
- FIRST, before more skins: frame time Low and High; gloves, hood, helmet and tools on Phoenix; his wings in doorways, a cab, on the bike, in bed and with something on his back. They fold only when his thighs are raised (`update` of solar_flare): NOT for doors, bed or a load yet.
- Size: 400 KB or less on average, same look. Positions (16 bit) and normals (8 bit) are packed already and left limbs are mirrored; still open: one feather repeated instead of baked copies, fewer triangles where the outline does not need them, a lighter version for far away.
- The start may not get longer: ask for his skin's file as early as the game knows the skin (today only when his body is built), and measure the time to the first picture, new against old. Not measured yet.

## Next
1. The other eight rebuilt legendaries: aurora_borealis, copper_foundry, sunflower_field, glacial_frost, sunset_studio, venice_pastel, kuber_vip, obsidian_star. Cloth (Furnace apron, Movie Camera cape) uses `skinHang` in code: needs a cloth part from the file (grid with nu, nv) in keloSkinPutOn; not built yet.
2. spark, ember, aegis, nebula, clockwork (Jeremiah approved the idea: keep it, much bolder); then the other 14, simpler. Aim under 500 KB and under 35k triangles: fewer lathe segments, `sub=1`.
3. Two machines: after 1's cloth part is in, split by skin. Each owns only its tools/blender/kelo/skins/<id>.py, <id>.glb and its own block in js/skins.js; skinlib.py, kelo-model.js, kelo-body.js stay with #4 (a helper is asked for, or kept in the skin's own script). Proposal: #4 takes the legendaries, the second machine the 14 others.
4. When all 30 are files: remove `parts` helpers no longer used, the old ?kelomodel path (keloModelDress, kelo.glb, kelo-adult.glb, build_kelo.py, its test) after asking about the adult trial (KELO_ADULT keeps the drawn body and would lose the skins' shapes), and make the "no shape in code" test cover every id.
5. Open points of the brief (step 5), none started: parts in the thighs when kneeling (tests/skin-fit.js reads drawn parts, needs the files), draws and triangles no dearer than before (Classic is dearer now), frame time Low and High, first draw after a change, weldGloveFore (js/weldgloves.js:340), gloves, hood, helmet and tools on every skin, picker pictures looked at, LA, his own-eyes view (feathers near the eyes).
6. Merge origin/trial/fortyninth (or newer), full gates on a clean checkout, old save with three skins, READY.

## Open findings
- One picture run showed all metal and the trees black (sky light of scripts/skin-sheets.cjs not there); the rerun was fine. Rerun before blaming a model.
- Unverified: phone and Windows builds with the new files, frame times in play, a skin change while in LA.

## Commands
`npm ci && npm run build:site`; `SIZE=300 COLS=8 VIEWS=front,back,face,walk,sit,shoulder,shoulderup LIGHTS=day node scripts/skin-sheets.cjs _site <out> high <ids>` (15 s); `node scripts/skin-change.cjs _site <ids>`; `node --test tests/skin-attach.test.js`. Sheet for Jeremiah: fix-skins/after/phoenix-blender.jpg.
