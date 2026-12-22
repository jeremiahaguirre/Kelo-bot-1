Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins, from trial/fortyfourth 9743b9a0 (Skins #1). No game file is changed yet: step 1 (review) is done, steps 2 to 4 are open.

## Jeremiah's own words (2026-12-22, to Skins #2; they lead)
- "make sure the ones taged legendary actually look legendary"; "not just material wise but I want it to be fun, like actually different" with two pictures of cartoon robots of very different builds (egg, TV head, cyclops, glass dome, flared shins) as inspiration, "thats for the legendary ones only". The pictures are stock art: never copy one or put them in the repo.
- So every legendary is its own kind of body, with a big shape, something that moves, and light or a rich material. Rare and epic stay simpler.

- Later the same day, passed on by the coordinator: "make the skin names less ambiguous and ai slop"; "make sure all the skins are actuall blender models"; "the shoulders of all the skins aren't not attached, make sure nothing is floating"; "The loose halos, ice shards and little moons, the aroura and other things like that are allow as special effects".

## The plan now (replaces "Next" below where they differ)
1. Names and blurbs: DONE, own commit (ids, prices, rarity unchanged). Open question to the coordinator: sunset_studio is called Gold Statue but is built as a film camera with reels; Movie Camera fits better. If a skin's look changes, its blurb must change with it.
2. All 30 skins, Classic too, become Blender models: scripts in `tools/blender/kelo/`, files `assets/models/kelo/skins/<id>.glb` (about 300 KB each), parts named per bone, really modelled, CC0 own work in `assets/LICENSES.md`. **The ten legendaries built in code in 5efdcd7 are now only sketches**: take their shapes, sizes, anchors, colours and movements (`update`) from js/skins.js, then remove the code shapes. Particles and light may stay code.
3. Loading: only the skin he wears, others when the picker or shop shows them; the old skin stays on until the file is there; falls back to Classic; no frame over 50 ms; local files offline, Windows and phone. js/kelo-model.js already hangs a Blender Kelo on the same joints (off by default): start there.
4. BUG-214: shoulders, neck, waist, hips, elbows, wrists, knees and ankles closed in EVERY pose (arms down, up, forward, across, carrying, driving, climbing, sitting, asleep). His shoulder joint is at x 0.33 u, chests end near 0.24: the chest needs a socket that reaches the arm; do not move his hands. What he wears must touch and be held. Effects (halos, shards, flakes, moons, rings, aurora, flames, sparks) may float, listed by name per skin, and never pass through head, body or hands.
5. Test over all 30: file and every bone's part there, no geometry made in code for skins, real triangles touch in each pose (red on today's skins), tests/skin-fit.js limits.
6. The skeleton, his height for doors and seats, and where his hands and eyes are stay. A wheel or hover foot must look right walking, on stairs, sitting, cycling and in bed, else choose another shape. The other 15 skins get no new bodies.
7. Order: the whole path right on ONE skin (Blender, loading, bones, walk, sit, change, frame time), then two finished legendaries seen in the game with a close picture of the shoulder, arm down and up, for Jeremiah, before the other 28. Then say whether a second machine should make half.

## Done (Skins #1: review; Skins #2: below)
- `scripts/skin-sheets.cjs` (views now also `feet`), `tests/skin-fit.js` (22 s, a helper, not a test yet), before sheets in `fix-skins/before/`, after sheet of ten legendaries (day, back, walking, night) `fix-skins/after/legendary-1.jpg`. `scripts/skin-cost.cjs <site>`: build time, draws, triangles, update time a skin.
- Shared (js/kelo-body.js): `keloGrid` (sculpted surface), box boots are real boots (`keloBootParts`; heel, instep, toe, shaft, sole), boots wider than his stance stand further out, a rubber waist closes every gap, his neck reaches a box chest, `hose` limbs, a single eye (`eyes.one`, phi or x 0).
- Shared (js/skins.js): real surfaces (`skinStuff`, palette `surface:`; own drawn carbon, ice, scales, hammered, obsidian in `SKIN_DRAWN`; shared pictures survive a skin change), sculpting (`skinBlade`, `skinMerge`, `skinRamp`, `skinPipe`), `skinMoving`, `skinLean` (shoulder parts lean part way with his arm), `skinHang` (cloth that lies on his legs), `skinFlatten` (fixed assemblies join: fewer draws).
- Ten legendaries rebuilt: solar_flare, aurora_borealis, copper_foundry, cobalt_racer, sunflower_field, glacial_frost, sunset_studio, venice_pastel, kuber_vip, obsidian_star. The table below is the state BEFORE.
- Checked: 40 affected test files (561 tests) passed before the last three small edits (flatten, neck, skate wheels); after them 32 tests of 6 files passed. 0 page errors in the sheets. Skin change builds in 16 to 50 ms (before 12 to 25), so near the 50 ms limit.
- Measured, still open: skin parts in his thighs when kneeling: solar_flare 7.2 cm, kuber_vip 5.2, venice_pastel 5.4, copper_foundry 5.1; sunflower_field petals 5.4 in the chest (arms up), glacial_frost shoulders 5.2. Draws are up to 29 more than before (venice 83 to 112 before its wheels were paired; copper 77 to 98; cobalt 82 to 100). Frame time on Low and High and the first draw after a change: NOT measured.

## Review, worst first
Shared faults: (A) box boots are flat slabs wider than his stance (half width 0.13 to 0.18 u, legs 0.12 u from the middle), so both feet join into one plate: titanium_pro, arctic_rescue, cobalt_racer, copper_foundry, lake_emerald, pacific_surfer, explorer, clockwork. (B) the torso starts at y 0.16 u, his hips end at 0.10: the upper body floats, daylight through the waist: titanium_pro, carbon_stealth, cobalt_racer, copper_foundry, autumn_maple. (C) no `belly`/`pack` of their own: Classic's belly plate and backpack show under their parts. (D) plain colour only, no cloth, leather, wood or metal surface (code: none uses js/materials.js).

| Skin | What is wrong |
|---|---|
| solar_flare | "Wings" are two flat yellow boards; crown spikes half sunk in the head; else a red Classic |
| aurora_borealis | Two plastic hoops for an aurora, 19 cm into his head (reach), 4.4 into the arms; else a green Classic |
| copper_foundry | A, B; black block floats before the face and hides the eyes; smokestacks 7.1 cm into the head |
| titanium_pro | A, B; visor bar floats before the eyes, which show round it; shoulder blocks 3 cm into the arms |
| cobalt_racer | A, B; wing on two thin posts behind the neck; fan is a flat star |
| pacific_surfer | A; board is a flat pink plank, 6.8 cm into the head (arms up); shades sink into the face; no surfer look |
| lake_emerald | A; porthole ring buried in the face, no diving helmet to see; tanks sunk in the backpack |
| autumn_maple | B; "leaves" are three plain spikes; "capes" are cones stuck in his sides, 1.7 cm into the arms |
| carbon_stealth | B; forearm fins are bright red planks; black with no carbon to see; fins hidden from the front |
| sunflower_field | Petals are thin spikes, a sun not a flower, 7.7 cm into the torso (arms up); chest ball floats; no vines or seeds |
| sunset_studio | Sash is a stiff slab through the body, ends stick out; halo reads as a paper crown; gold is blotchy |
| nebula_violet | Hoop round the waist cuts the forearms 3.9 cm (run); plain cone hat; name and look close to Nebula |
| glacial_frost | Paper-white shards with no ice look, 4.4 cm into the arms; four flat diamonds are not snowflakes |
| obsidian_star | Almost no shape: a black ball head and black body; shoulder prisms 4.2 cm into the arms; lost at night |
| hollywood_noir | Reads as a top hat, not a fedora; antenna ball sticks out of it; bow tie half sunk; no coat or lapels |
| kuber_vip | Blank yellow block for a sign, no lettering; grille lies on the orange belly; lost at night |
| cyber_synth | Visor is a flat pink bar over the eyes; rings hang free round the arms (4.3 cm into the upper arm) |
| venice_pastel | Skate wheels hidden in the boots; two pairs of headphones in each other, 3.4 cm into the arms; "disco ball" is a grey lump |
| okanagan_pine | Plastic hat with the antenna through it; pack is an upside-down cone; lantern floats at the hip, 1.6 cm into the forearm |
| arctic_rescue | A; lamp looks like a small hat; aerials 6 cm into the head (arms up); pack sits in Classic's pack |
| twirl | Skirt is a stiff cone, splits in a hard gap when he walks, sits or crouches; hair swirls are loose rings; arms 8 cm into the head |
| explorer | A (slab feet); shoulder pads 13.1 cm and gauntlets 13.3 cm into the big head |
| spark | Shoulder caps 13.5, gauntlets 14.9 cm into the head (arms up) |
| kitbot | Shoulder caps 14.2, cuffs 12 cm into the head |
| clockwork | A (slab feet); hat gear small; knee rings 5.3 cm into the thigh; hat is plain dark plastic |
| ember | Smooth: no scales to see; wings 9 cm into the head (arms up); snout is a box |
| aegis | Pauldron rims stand off as loose wires, 6.1 cm into the helm; both eyes run into one bow-tie shape; plume is a comb |
| marshmallow | Sweater hem 7.5 cm into the thighs at every step; flat pink, no knit |
| nebula | Head ring clips the antenna; moons 2.8 cm into the forearms; stars hard to see by day |
| classic | Clear. Keep; finer seams only |

Not reviewed yet: gloves on, welding hood, helmet and tools on each skin (the new builds have other forearms and heads); the picker's pictures; moving parts over time (stills only).

## Next
1. Legendaries of the first ten, which Jeremiah approved: spark, ember, aegis, nebula, clockwork: recognisable, but pushed further (Ember real scales, sculpted snout, wings of skin; Aegis cloth by `skinHang`, pauldrons by `skinLean`; ...).
2. Rare and epic, simpler: titanium_pro, carbon_stealth, arctic_rescue, okanagan_pine, autumn_maple, lake_emerald, hollywood_noir, pacific_surfer, cyber_synth, nebula_violet. Boots and waist are already right there.
3. explorer, twirl, kitbot, marshmallow: fit in the big heads, skirt with `skinHang` (closed), knit; slimmer pads and cuffs.
4. The open clips and draws above; build time under 40 ms; frame time and first draw, Low and High.
5. `weldGloveFore` (js/weldgloves.js:340) forgets the old skin's forearm; gloves, hood, helmet and tools per skin; picker pictures.
6. tests/skin-fit.js as a gate test (limit, feet apart, waist closed, every legendary has moving parts); merge origin/trial/fortyfifth; full gates; old save with three skins; READY.

## Commands
`npm ci && npm run build:site`, copy `_site` aside as the before build. `VIEWS=angle,sit LIGHTS=day node scripts/skin-sheets.cjs _site <out> high [ids]` (about 20 s). `node tests/skin-fit.js [ids]`. `node scripts/skin-cost.cjs _site`.
